import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { AdapterCapabilities, ChatAdapter } from '@/api/adapters/types'
import type {
  AgentMode,
  Artifact,
  ChatError,
  ChatMessage,
  ChatSession,
  ChatTransportKind,
  MissionState,
  PlanItem,
  RunStatus,
} from '@/types/chat'
import type {
  ChatHandlers,
  DonePayload,
  MetaPayload,
  StepPayload,
  ToolCallPayload,
  ToolResultPayload,
} from '@/types/sse'
import { createId } from '@/utils/id'
import { truncate } from '@/utils/labels'
import { CHAT_SCHEMA_VERSION, loadChatState, saveChatState } from './chatPersistence'

export interface ChatStreamInfo {
  sessionId: string
  messageId: string
  mode: AgentMode
  label: string
  demo: boolean
  plainTextManus: boolean
  serverCancel: boolean
}

export interface StopResult {
  serverCancel: boolean
  mode: AgentMode
}

interface ActiveRun {
  token: number
  adapter: ChatAdapter
  sessionId: string
  messageId: string
  mode: AgentMode
  capabilities: AdapterCapabilities
  connected: boolean
  draftSnapshot: string | null
  flushTextNow: () => void
  cancelFrame: () => void
}

type FrameHandle = { kind: 'raf'; id: number } | { kind: 'timeout'; id: ReturnType<typeof setTimeout> }

function demoLabelFor(transport: ChatTransportKind): string {
  switch (transport) {
    case 'unified':
      return '统一 SSE'
    case 'mock':
      return '演示数据'
    case 'legacy':
    default:
      return '旧接口 SSE'
  }
}

function createMission(mode: AgentMode, goal: string, capabilities: AdapterCapabilities): MissionState | undefined {
  if (mode !== 'manus') return undefined
  return {
    goal,
    status: 'connecting',
    plan: [],
    steps: [],
    tools: [],
    artifacts: [],
    rawSteps: [],
    transport: capabilities.kind,
    structured: false,
  }
}

export const useChatStore = defineStore('chat', () => {
  const initial = loadChatState()
  const mode = ref<AgentMode>(initial.mode)
  const sessions = ref<ChatSession[]>(initial.sessions)
  const activeSessionId = ref<string | null>(initial.activeSessionId)
  const lastSessionByMode = ref<{ normal: string | null; manus: string | null }>({
    ...initial.lastSessionByMode,
  })
  const drafts = ref<{ normal: string; manus: string }>({ ...initial.drafts })
  const runInfo = ref<ChatStreamInfo | null>(null)

  let activeRun: ActiveRun | null = null
  let runToken = 0
  let persistTimer: ReturnType<typeof setTimeout> | null = null
  let lastPersisted = ''

  const activeSession = computed<ChatSession | null>(
    () => sessions.value.find((session) => session.id === activeSessionId.value) ?? null,
  )
  const activeMessages = computed<ChatMessage[]>(() => activeSession.value?.messages ?? [])
  const isStreaming = computed(() => runInfo.value !== null)
  const currentDraft = computed(() => drafts.value[mode.value])
  const sortedSessions = computed(() => [...sessions.value].sort((a, b) => b.updatedAt - a.updatedAt))
  const missionMessage = computed<ChatMessage | null>(() => {
    const session = activeSession.value
    if (!session || session.mode !== 'manus') return null
    for (let index = session.messages.length - 1; index >= 0; index -= 1) {
      const message = session.messages[index]
      if (message?.role === 'assistant' && message.mission) return message
    }
    return null
  })

  function getSession(sessionId: string): ChatSession | null {
    return sessions.value.find((session) => session.id === sessionId) ?? null
  }

  function getMessage(sessionId: string, messageId: string): ChatMessage | null {
    const session = getSession(sessionId)
    return session?.messages.find((message) => message.id === messageId) ?? null
  }

  function snapshot(): { version: number; mode: AgentMode; sessions: ChatSession[]; activeSessionId: string | null; lastSessionByMode: { normal: string | null; manus: string | null }; drafts: { normal: string; manus: string } } {
    return {
      version: CHAT_SCHEMA_VERSION,
      mode: mode.value,
      sessions: sessions.value,
      activeSessionId: activeSessionId.value,
      lastSessionByMode: { ...lastSessionByMode.value },
      drafts: { ...drafts.value },
    }
  }

  function persistNow(): void {
    if (persistTimer) {
      clearTimeout(persistTimer)
      persistTimer = null
    }
    const json = JSON.stringify(snapshot())
    if (json === lastPersisted) return
    lastPersisted = json
    saveChatState(snapshot())
  }

  function schedulePersist(): void {
    if (persistTimer) return
    persistTimer = setTimeout(() => {
      persistTimer = null
      const json = JSON.stringify(snapshot())
      if (json === lastPersisted) return
      lastPersisted = json
      saveChatState(snapshot())
    }, 250)
  }

  function canHandle(token: number, settled: boolean): boolean {
    return !settled && activeRun?.token === token
  }

  async function driveAssistant(
    sessionId: string,
    messageId: string,
    modeOfRun: AgentMode,
    userMessage: string,
    adapter: ChatAdapter,
    draftSnapshot: string | null,
  ): Promise<void> {
    const token = (runToken += 1)
    const capabilities = adapter.capabilities
    let run: ActiveRun | null = null
    let pendingText = ''
    let frame: FrameHandle | null = null
    let settled = false
    let connected = false

    function cancelFrame(): void {
      if (!frame) return
      if (frame.kind === 'raf') cancelAnimationFrame(frame.id)
      else clearTimeout(frame.id)
      frame = null
    }

    function flushTextNow(): void {
      cancelFrame()
      if (!pendingText) return
      const message = getMessage(sessionId, messageId)
      if (message) {
        message.content += pendingText
        message.updatedAt = Date.now()
        schedulePersist()
      }
      pendingText = ''
    }

    function scheduleTextFlush(): void {
      if (frame) return
      if (typeof requestAnimationFrame === 'function') {
        const id = requestAnimationFrame(() => {
          frame = null
          if (activeRun?.token !== token) {
            pendingText = ''
            return
          }
          flushTextNow()
        })
        frame = { kind: 'raf', id }
      } else {
        const id = setTimeout(() => {
          frame = null
          if (activeRun?.token !== token) {
            pendingText = ''
            return
          }
          flushTextNow()
        }, 16)
        frame = { kind: 'timeout', id }
      }
    }

    function markConnected(): void {
      if (connected) return
      connected = true
      if (run) run.connected = true
      const message = getMessage(sessionId, messageId)
      if (!message) return
      if (message.status === 'connecting') message.status = 'streaming'
      if (message.mission?.status === 'connecting') message.mission.status = 'streaming'
      if (draftSnapshot !== null && drafts.value[modeOfRun] === draftSnapshot) {
        drafts.value[modeOfRun] = ''
      }
      const session = getSession(sessionId)
      if (session) session.updatedAt = Date.now()
      schedulePersist()
    }

    function currentMessage(): ChatMessage | null {
      if (!canHandle(token, settled)) return null
      return getMessage(sessionId, messageId)
    }

    function markTerminalError(error: ChatError): void {
      flushTextNow()
      settled = true
      const message = getMessage(sessionId, messageId)
      if (!message) return
      message.status = 'error'
      message.error = { ...error }
      message.doneReason = undefined
      message.updatedAt = Date.now()
      if (message.mission) {
        message.mission.status = 'error'
        message.mission.error = error.message
        message.mission.errorCode = error.code
        message.mission.retryable = error.retryable
      }
      const session = getSession(sessionId)
      if (session) session.updatedAt = Date.now()
      persistNow()
    }

    const handlers: ChatHandlers = {
      onMeta: (_meta: MetaPayload) => {
        if (!canHandle(token, settled)) return
        markConnected()
      },
      onTitle: (title: string) => {
        if (!canHandle(token, settled)) return
        markConnected()
        const clean = title.replace(/\s+/g, ' ').trim().slice(0, 80)
        if (!clean) return
        const session = getSession(sessionId)
        if (!session) return
        session.title = clean
        session.updatedAt = Date.now()
        schedulePersist()
      },
      onPlan: (items: PlanItem[]) => {
        const message = currentMessage()
        if (!message?.mission) return
        markConnected()
        message.mission.plan = items.map((item) => ({ ...item }))
        message.mission.structured = true
        message.updatedAt = Date.now()
        schedulePersist()
      },
      onStep: (step: StepPayload) => {
        const message = currentMessage()
        if (!message?.mission) return
        markConnected()
        const mission = message.mission
        if (step.structured === false) {
          // 旧接口：只把 Step 文本当作可确认的步骤记录，不推断状态、耗时、工具。
          const text = step.detail ?? step.title
          const existing = mission.rawSteps.find((item) => item.id === step.id)
          if (existing) {
            existing.text = text
            if (step.index !== undefined) existing.index = step.index
          } else {
            const rawStep = { id: step.id, text, ...(step.index !== undefined ? { index: step.index } : {}) }
            mission.rawSteps.push(rawStep)
          }
          mission.rawSteps.sort(
            (a, b) => (a.index ?? Number.MAX_SAFE_INTEGER) - (b.index ?? Number.MAX_SAFE_INTEGER),
          )
        } else {
          mission.structured = true
          const existing = mission.steps.find((item) => item.id === step.id)
          if (existing) {
            existing.title = step.title
            if (step.status !== undefined) existing.status = step.status
            if (step.detail !== undefined) existing.detail = step.detail
            if (step.index !== undefined) existing.index = step.index
          } else {
            const item: PlanItem = {
              id: step.id,
              title: step.title,
              status: step.status ?? 'pending',
            }
            if (step.detail !== undefined) item.detail = step.detail
            if (step.index !== undefined) item.index = step.index
            mission.steps.push(item)
          }
          mission.steps.sort(
            (a, b) => (a.index ?? Number.MAX_SAFE_INTEGER) - (b.index ?? Number.MAX_SAFE_INTEGER),
          )
        }
        message.updatedAt = Date.now()
        schedulePersist()
      },
      onText: (delta: string) => {
        if (!canHandle(token, settled)) return
        if (!delta) return
        markConnected()
        pendingText += delta
        scheduleTextFlush()
      },
      onToolCall: (call: ToolCallPayload) => {
        const message = currentMessage()
        if (!message?.mission) return
        markConnected()
        const mission = message.mission
        mission.structured = true
        const existing = mission.tools.find((item) => item.id === call.id)
        if (existing) {
          existing.name = call.name
          if (call.stepId !== undefined) existing.stepId = call.stepId
          if (call.arguments !== undefined) existing.arguments = { ...call.arguments }
          if (call.risk !== undefined) existing.risk = call.risk
        } else {
          const tool = {
            id: call.id,
            name: call.name,
            status: 'running' as const,
            ...(call.stepId !== undefined ? { stepId: call.stepId } : {}),
            ...(call.arguments !== undefined ? { arguments: { ...call.arguments } } : {}),
            ...(call.risk !== undefined ? { risk: call.risk } : {}),
          }
          mission.tools.push(tool)
        }
        message.updatedAt = Date.now()
        schedulePersist()
      },
      onToolResult: (result: ToolResultPayload) => {
        const message = currentMessage()
        if (!message?.mission) return
        markConnected()
        const tool = message.mission.tools.find((item) => item.id === result.id)
        if (!tool) return
        tool.status = result.ok ? 'ok' : 'failed'
        if (result.summary !== undefined) tool.summary = result.summary
        if (result.durationMs !== undefined) tool.durationMs = result.durationMs
        if (result.stepId !== undefined && tool.stepId === undefined) tool.stepId = result.stepId
        message.updatedAt = Date.now()
        schedulePersist()
      },
      onArtifact: (artifact: Artifact) => {
        const message = currentMessage()
        if (!message?.mission) return
        markConnected()
        const mission = message.mission
        // 旧接口没有结构化产物事件；从 Step 文本识别出的文件不改变“仅文本步骤”的通道状态。
        if (capabilities.structured) mission.structured = true
        const existing = mission.artifacts.find((item) => item.id === artifact.id)
        if (existing) Object.assign(existing, artifact)
        else mission.artifacts.push({ ...artifact })
        message.updatedAt = Date.now()
        schedulePersist()
      },
      onDone: (done: DonePayload) => {
        if (!canHandle(token, settled)) return
        markConnected()
        flushTextNow()
        settled = true
        const message = getMessage(sessionId, messageId)
        if (!message) return
        const status: RunStatus = done.reason === 'completed' ? 'completed' : 'stopped'
        message.status = status
        message.doneReason = done.reason
        message.updatedAt = Date.now()
        if (message.mission) message.mission.status = status
        const session = getSession(sessionId)
        if (session) session.updatedAt = Date.now()
        persistNow()
      },
      onError: (error: ChatError) => {
        if (!canHandle(token, settled)) return
        markTerminalError(error)
      },
    }

    // 先挂上 activeRun，再启动请求：同步触发的 handler 也能通过 token 校验。
    const sessionForRun = getSession(sessionId)
    if (!sessionForRun) return
    run = {
      token,
      adapter,
      sessionId,
      messageId,
      mode: modeOfRun,
      capabilities,
      connected: false,
      draftSnapshot,
      flushTextNow,
      cancelFrame,
    }
    activeRun = run
    runInfo.value = {
      sessionId,
      messageId,
      mode: modeOfRun,
      label: capabilities.label,
      demo: capabilities.demo,
      plainTextManus: capabilities.plainTextManus,
      serverCancel: capabilities.serverCancel,
    }

    try {
      const request = { sessionId, clientMessageId: messageId, message: userMessage }
      if (modeOfRun === 'normal') await adapter.sendNormal(request, handlers)
      else await adapter.sendManus(request, handlers)
    } catch {
      if (!settled && activeRun?.token === token) {
        markTerminalError({
          code: 'unexpected',
          message: '请求过程中发生意外错误，已保留当前内容，请重试。',
          retryable: true,
        })
      }
    } finally {
      if (activeRun?.token === token) {
        if (!settled) {
          flushTextNow()
          markTerminalError({
            code: 'interrupted',
            message:
              modeOfRun === 'manus'
                ? 'Manus 连接已结束，但未收到完成事件；任务状态无法确认。已保留收到的内容，可重试。'
                : '连接已结束，但未收到完成事件。已保留收到的内容，可重试。',
            retryable: true,
          })
        }
        cancelFrame()
        activeRun = null
        runInfo.value = null
      }
    }
  }

  function interruptActiveRun(): ActiveRun | null {
    const run = activeRun
    if (!run) return null
    // 先把已收到的文本落进消息，再取消帧回调并断开事件通道。
    run.flushTextNow()
    run.cancelFrame()
    activeRun = null
    runInfo.value = null
    const message = getMessage(run.sessionId, run.messageId)
    if (message && (message.status === 'connecting' || message.status === 'streaming')) {
      message.status = 'stopped'
      message.doneReason = 'stopped'
      message.error = undefined
      message.updatedAt = Date.now()
      if (message.mission) {
        message.mission.status = 'stopped'
        message.mission.error = undefined
        message.mission.retryable = undefined
      }
    }
    const session = getSession(run.sessionId)
    if (session) session.updatedAt = Date.now()
    persistNow()
    run.adapter.stop()
    return run
  }

  /**
   * 用户显式停止：只停止当前会话的生成请求。
   * serverCancel=false（旧接口）时，调用方必须提示“仅停止接收，不保证后端停止”。
   */
  function stop(): StopResult | null {
    const run = activeRun
    if (!run) return null
    const result: StopResult = { serverCancel: run.capabilities.serverCancel, mode: run.mode }
    interruptActiveRun()
    return result
  }

  async function sendMessage(rawText: string, adapter: ChatAdapter): Promise<void> {
    if (activeRun) return
    const text = rawText.trim()
    if (!text) return

    let session = activeSession.value
    if (session && session.mode !== mode.value) mode.value = session.mode
    const targetMode = mode.value
    const now = Date.now()

    if (!session) {
      const created: ChatSession = {
        id: createId('session'),
        title: truncate(text, 28) || '新对话',
        mode: targetMode,
        messages: [],
        createdAt: now,
        updatedAt: now,
      }
      sessions.value.unshift(created)
      activeSessionId.value = created.id
      lastSessionByMode.value[targetMode] = created.id
      session = getSession(created.id)
    }
    if (!session) return
    if (session.messages.length === 0) session.title = truncate(text, 28) || '新对话'
    session.mode = targetMode
    session.updatedAt = now
    lastSessionByMode.value[targetMode] = session.id

    const userMessage: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: text,
      mode: targetMode,
      status: 'completed',
      createdAt: now,
      updatedAt: now,
    }
    const assistantMessage: ChatMessage = {
      id: createId('msg'),
      role: 'assistant',
      content: '',
      mode: targetMode,
      status: 'connecting',
      createdAt: now + 1,
      updatedAt: now + 1,
      mission: createMission(targetMode, text, adapter.capabilities),
      ...(adapter.capabilities.demo ? { demo: true } : {}),
    }
    if (assistantMessage.mission) assistantMessage.mission.transport = adapter.capabilities.kind
    session.messages.push(userMessage, assistantMessage)
    schedulePersist()
    await driveAssistant(session.id, assistantMessage.id, targetMode, text, adapter, rawText)
  }

  async function retryMessage(messageId: string, adapter: ChatAdapter): Promise<void> {
    if (activeRun) return
    const session = activeSession.value
    if (!session) return
    const lastMessage = session.messages[session.messages.length - 1]
    if (!lastMessage || lastMessage.id !== messageId || lastMessage.role !== 'assistant') return
    if (lastMessage.status !== 'error' && lastMessage.status !== 'stopped') return

    let userMessage: ChatMessage | undefined
    for (let index = session.messages.length - 2; index >= 0; index -= 1) {
      const candidate = session.messages[index]
      if (candidate?.role === 'user') {
        userMessage = candidate
        break
      }
    }
    if (!userMessage) return

    const now = Date.now()
    lastMessage.content = ''
    lastMessage.status = 'connecting'
    lastMessage.error = undefined
    lastMessage.doneReason = undefined
    lastMessage.updatedAt = now
    lastMessage.demo = adapter.capabilities.demo ? true : undefined
    lastMessage.mission = createMission(lastMessage.mode, userMessage.content, adapter.capabilities)
    session.updatedAt = now
    session.mode = lastMessage.mode
    mode.value = lastMessage.mode
    lastSessionByMode.value[lastMessage.mode] = session.id
    schedulePersist()
    await driveAssistant(session.id, lastMessage.id, lastMessage.mode, userMessage.content, adapter, null)
  }

  function setMode(next: AgentMode): void {
    if (next === mode.value) return
    interruptActiveRun()

    const previousMode = mode.value
    const previousActive = activeSession.value
    if (activeSessionId.value && previousActive?.mode === previousMode) {
      lastSessionByMode.value[previousMode] = activeSessionId.value
    }

    mode.value = next
    const candidateId = lastSessionByMode.value[next]
    const candidate = candidateId
      ? sessions.value.find((session) => session.id === candidateId && session.mode === next)
      : undefined
    activeSessionId.value = candidate ? candidate.id : null
    lastSessionByMode.value[next] = candidate ? candidate.id : null
    persistNow()
  }

  /** 新建对话：清空当前模式的活动会话与草稿，不删除历史会话。 */
  function startNewChat(): void {
    interruptActiveRun()
    activeSessionId.value = null
    lastSessionByMode.value[mode.value] = null
    drafts.value[mode.value] = ''
    persistNow()
  }

  function selectSession(sessionId: string): boolean {
    const session = sessions.value.find((item) => item.id === sessionId)
    if (!session) return false
    if (activeSessionId.value === sessionId && mode.value === session.mode) return true
    interruptActiveRun()
    mode.value = session.mode
    activeSessionId.value = sessionId
    lastSessionByMode.value[session.mode] = sessionId
    persistNow()
    return true
  }

  /** 路由 /chat 对应空白状态：保留历史与草稿，但不保留活动会话。 */
  function openBlankFromRoute(): void {
    if (activeSessionId.value === null && lastSessionByMode.value[mode.value] === null) return
    interruptActiveRun()
    activeSessionId.value = null
    lastSessionByMode.value[mode.value] = null
    persistNow()
  }

  function deleteSession(sessionId: string): boolean {
    const index = sessions.value.findIndex((item) => item.id === sessionId)
    if (index < 0) return false
    if (activeRun?.sessionId === sessionId) interruptActiveRun()
    sessions.value.splice(index, 1)
    if (activeSessionId.value === sessionId) activeSessionId.value = null
    for (const candidate of ['normal', 'manus'] as const) {
      if (lastSessionByMode.value[candidate] === sessionId) lastSessionByMode.value[candidate] = null
    }
    persistNow()
    return true
  }

  function setDraft(text: string): void {
    if (drafts.value[mode.value] === text) return
    drafts.value[mode.value] = text
    schedulePersist()
  }

  const flushPersistence = persistNow

  return {
    // state
    mode,
    sessions,
    activeSessionId,
    lastSessionByMode,
    drafts,
    runInfo,
    // getters
    activeSession,
    activeMessages,
    isStreaming,
    currentDraft,
    sortedSessions,
    missionMessage,
    // actions
    sendMessage,
    retryMessage,
    stop,
    setMode,
    startNewChat,
    selectSession,
    openBlankFromRoute,
    deleteSession,
    setDraft,
    flushPersistence,
  }
})

export { demoLabelFor }
