import type {
  AgentMode,
  Artifact,
  ChatError,
  ChatMessage,
  ChatSession,
  ChatTransportKind,
  DoneReason,
  DraftMap,
  LastSessionMap,
  MissionState,
  PersistedChatState,
  PlanItem,
  PlanStatus,
  RawStep,
  RunStatus,
  ToolCall,
  ToolRisk,
} from '@/types/chat'
import { readStorageText, writeStorageText } from '@/utils/storage'
import { detectLegacyArtifacts } from '@/utils/legacyArtifacts'

export const CHAT_STORAGE_KEY = 'sun.chat.v2'
export const CHAT_SCHEMA_VERSION = 2

type Dict = Record<string, unknown>

function isRecord(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function readTimestamp(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

function asMode(value: unknown): AgentMode | null {
  return value === 'normal' || value === 'manus' ? value : null
}

function asRunStatus(value: unknown): RunStatus | null {
  switch (value) {
    case 'idle':
    case 'connecting':
    case 'streaming':
    case 'completed':
    case 'stopped':
    case 'error':
      return value
    default:
      return null
  }
}

function asPlanStatus(value: unknown): PlanStatus {
  switch (value) {
    case 'running':
    case 'done':
    case 'failed':
    case 'skipped':
    case 'pending':
      return value
    default:
      return 'pending'
  }
}

function asDoneReason(value: unknown): DoneReason | undefined {
  switch (value) {
    case 'completed':
    case 'stopped':
    case 'max_steps':
      return value
    default:
      return undefined
  }
}

function asTransport(value: unknown): ChatTransportKind {
  switch (value) {
    case 'unified':
    case 'mock':
    case 'legacy':
      return value
    default:
      return 'legacy'
  }
}

function asToolRisk(value: unknown): ToolRisk | undefined {
  switch (value) {
    case 'read':
    case 'write':
    case 'irreversible':
      return value
    default:
      return undefined
  }
}

function sanitizeError(value: unknown): ChatError | undefined {
  if (!isRecord(value)) return undefined
  const code = readString(value.code)
  const message = readString(value.message)
  if (!code || !message) return undefined
  return { code, message, retryable: value.retryable !== false }
}

function sanitizePlanItem(value: unknown, fallbackIndex: number): PlanItem | null {
  if (!isRecord(value)) return null
  const title = readString(value.title) ?? readString(value.name)
  if (!title) return null
  const item: PlanItem = {
    id: readString(value.id) ?? `plan-${fallbackIndex + 1}`,
    title,
    status: asPlanStatus(value.status),
  }
  const detail = readString(value.detail)
  const index = readNumber(value.index)
  if (detail) item.detail = detail
  if (index !== undefined) item.index = index
  return item
}

function sanitizeRawStep(value: unknown): RawStep | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const text = readString(value.text)
  if (!id || !text) return null
  const step: RawStep = { id, text }
  const index = readNumber(value.index)
  if (index !== undefined) step.index = index
  return step
}

function sanitizeTool(value: unknown): ToolCall | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const name = readString(value.name)
  if (!id || !name) return null
  const status =
    value.status === 'ok' || value.status === 'failed' || value.status === 'cancelled' || value.status === 'running'
      ? value.status
      : 'failed'
  const tool: ToolCall = { id, name, status }
  const stepId = readString(value.stepId)
  const summary = readString(value.summary)
  const durationMs = readNumber(value.durationMs)
  const risk = asToolRisk(value.risk)
  if (stepId) tool.stepId = stepId
  if (summary) tool.summary = summary
  if (durationMs !== undefined) tool.durationMs = durationMs
  if (risk) tool.risk = risk
  if (isRecord(value.arguments)) tool.arguments = value.arguments
  return tool
}

function sanitizeArtifact(value: unknown): Artifact | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const name = readString(value.name) ?? readString(value.filename)
  if (!id || !name) return null
  const artifact: Artifact = { id, name, type: readString(value.type) ?? 'file' }
  const mime = readString(value.mime)
  const size = readNumber(value.size)
  const url = readString(value.url)
  const source = value.source
  if (mime) artifact.mime = mime
  if (size !== undefined) artifact.size = size
  if (url) artifact.url = url
  if (source === 'tool' || source === 'assistant' || source === 'upload') artifact.source = source
  return artifact
}

function sanitizeMission(value: unknown, fallbackStatus: RunStatus): MissionState | null {
  if (!isRecord(value)) return null
  const rawStatus = asRunStatus(value.status) ?? fallbackStatus
  const status: RunStatus = rawStatus === 'connecting' || rawStatus === 'streaming' ? 'stopped' : rawStatus

  const plan = Array.isArray(value.plan)
    ? value.plan.map((item, index) => sanitizePlanItem(item, index)).filter((item): item is PlanItem => item !== null)
    : []
  const steps = Array.isArray(value.steps)
    ? value.steps.map((item, index) => sanitizePlanItem(item, index)).filter((item): item is PlanItem => item !== null)
    : []
  const tools = Array.isArray(value.tools)
    ? value.tools.map(sanitizeTool).filter((item): item is ToolCall => item !== null)
    : []
  const artifacts = Array.isArray(value.artifacts)
    ? value.artifacts.map(sanitizeArtifact).filter((item): item is Artifact => item !== null)
    : []
  const rawSteps = Array.isArray(value.rawSteps)
    ? value.rawSteps.map(sanitizeRawStep).filter((item): item is RawStep => item !== null)
    : []
  rawSteps.sort((a, b) => (a.index ?? Number.MAX_SAFE_INTEGER) - (b.index ?? Number.MAX_SAFE_INTEGER))

  const mission: MissionState = {
    goal: readString(value.goal) ?? '',
    status,
    plan,
    steps,
    tools,
    artifacts,
    rawSteps,
    transport: asTransport(value.transport),
    structured: value.structured === true,
  }
  const error = readString(value.error)
  const errorCode = readString(value.errorCode)
  if (error) mission.error = error
  if (errorCode) mission.errorCode = errorCode
  if (typeof value.retryable === 'boolean') mission.retryable = value.retryable

  // 旧版本保存的纯文本步骤没有产物字段；重新打开时补出文本中明确写出的生成文件。
  if (mission.transport === 'legacy' && mission.rawSteps.length > 0) {
    const seen = new Set(mission.artifacts.map((item) => item.id))
    for (const step of mission.rawSteps) {
      for (const artifact of detectLegacyArtifacts(step.text)) {
        if (seen.has(artifact.id)) continue
        seen.add(artifact.id)
        mission.artifacts.push(artifact)
      }
    }
  }
  return mission
}

function emptyMission(status: RunStatus): MissionState {
  return {
    goal: '',
    status: status === 'connecting' || status === 'streaming' ? 'stopped' : status,
    plan: [],
    steps: [],
    tools: [],
    artifacts: [],
    rawSteps: [],
    transport: 'legacy',
    structured: false,
  }
}

function sanitizeMessage(value: unknown, fallbackNow: number, sessionMode: AgentMode): ChatMessage | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const role = value.role
  if (!id || (role !== 'user' && role !== 'assistant') || typeof value.content !== 'string') return null

  const rawMode = value.mode
  if (rawMode !== undefined && asMode(rawMode) === null) return null
  const mode = asMode(rawMode) ?? sessionMode
  // 一个会话只能属于一种模式，混入的消息直接丢弃，避免把任务步骤误放进普通对话。
  if (mode !== sessionMode) return null

  const rawStatus = asRunStatus(value.status) ?? 'completed'
  const status: RunStatus = rawStatus === 'connecting' || rawStatus === 'streaming' ? 'stopped' : rawStatus
  const createdAt = readTimestamp(value.createdAt, fallbackNow)
  const message: ChatMessage = {
    id,
    role,
    content: value.content,
    mode,
    status: role === 'user' ? 'completed' : status,
    createdAt,
    updatedAt: readTimestamp(value.updatedAt, createdAt),
  }

  if (role === 'assistant') {
    if (value.demo === true) message.demo = true
    const error = sanitizeError(value.error)
    if (error) message.error = error
    const doneReason = asDoneReason(value.doneReason)
    if (doneReason) message.doneReason = doneReason
  }

  if (role === 'assistant' && mode === 'manus') {
    message.mission = sanitizeMission(value.mission, message.status) ?? emptyMission(message.status)
  }

  return message
}

function sanitizeSession(value: unknown, fallbackNow: number): ChatSession | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const mode = asMode(value.mode)
  if (!id || !mode) return null
  const createdAt = readTimestamp(value.createdAt, fallbackNow)
  const messages = Array.isArray(value.messages)
    ? value.messages
        .map((message) => sanitizeMessage(message, fallbackNow, mode))
        .filter((message): message is ChatMessage => message !== null)
    : []
  const title = (typeof value.title === 'string' && value.title.trim() ? value.title.trim() : '新对话').slice(0, 80)
  return {
    id,
    title,
    mode,
    messages,
    createdAt,
    updatedAt: readTimestamp(value.updatedAt, createdAt),
  }
}

export function emptyChatState(): PersistedChatState {
  return {
    version: CHAT_SCHEMA_VERSION,
    mode: 'normal',
    sessions: [],
    activeSessionId: null,
    lastSessionByMode: { normal: null, manus: null },
    drafts: { normal: '', manus: '' },
  }
}

/** 容错解析：JSON 损坏、版本不符或结构不合法时回退为空状态。 */
export function parseChatState(raw: string | null | undefined, now = Date.now()): PersistedChatState {
  if (!raw) return emptyChatState()
  let value: unknown
  try {
    value = JSON.parse(raw) as unknown
  } catch {
    return emptyChatState()
  }
  if (!isRecord(value) || value.version !== CHAT_SCHEMA_VERSION) return emptyChatState()

  const sessions: ChatSession[] = []
  const seen = new Set<string>()
  if (Array.isArray(value.sessions)) {
    for (const rawSession of value.sessions) {
      const session = sanitizeSession(rawSession, now)
      if (!session || seen.has(session.id)) continue
      seen.add(session.id)
      sessions.push(session)
    }
  }

  let mode: AgentMode = asMode(value.mode) ?? 'normal'
  const rawActive = readString(value.activeSessionId)
  const active = rawActive ? sessions.find((session) => session.id === rawActive) : undefined
  const activeSessionId = active ? active.id : null
  if (active) mode = active.mode

  const lastSessionByMode: LastSessionMap = { normal: null, manus: null }
  if (isRecord(value.lastSessionByMode)) {
    for (const candidate of ['normal', 'manus'] as const) {
      const id = readString(value.lastSessionByMode[candidate])
      if (id && sessions.some((session) => session.id === id && session.mode === candidate)) {
        lastSessionByMode[candidate] = id
      }
    }
  }
  if (activeSessionId && lastSessionByMode[mode] === null) lastSessionByMode[mode] = activeSessionId

  const rawDrafts = isRecord(value.drafts) ? value.drafts : {}
  const drafts: DraftMap = {
    normal: typeof rawDrafts.normal === 'string' ? rawDrafts.normal : '',
    manus: typeof rawDrafts.manus === 'string' ? rawDrafts.manus : '',
  }

  return {
    version: CHAT_SCHEMA_VERSION,
    mode,
    sessions,
    activeSessionId,
    lastSessionByMode,
    drafts,
  }
}

export function loadChatState(now = Date.now()): PersistedChatState {
  return parseChatState(readStorageText(CHAT_STORAGE_KEY), now)
}

export function saveChatState(state: PersistedChatState): boolean {
  return writeStorageText(CHAT_STORAGE_KEY, JSON.stringify(state))
}
