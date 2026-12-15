import type {
  AgentMode,
  Artifact,
  ChatError,
  ChatTransportKind,
  DoneReason,
  PlanItem,
  PlanStatus,
  ToolRisk,
} from '@/types/chat'
import type {
  ChatHandlers,
  DonePayload,
  MetaPayload,
  StepPayload,
  ToolCallPayload,
  ToolResultPayload,
} from '@/types/sse'
import { consumeSse } from '../sse'
import { apiUrl, MANUS_TIMEOUT_MS, NORMAL_TIMEOUT_MS } from '../config'
import type { AdapterCapabilities, ChatAdapter, ChatRequest } from './types'
import { detectLegacyArtifacts } from '@/utils/legacyArtifacts'

type JsonRecord = Record<string, unknown>

interface RunContext {
  controller: AbortController
  timer: ReturnType<typeof setTimeout>
  stopped: boolean
  timedOut: boolean
  cleanup: () => void
}

interface RunSession {
  ctx: RunContext
  isTerminal: () => boolean
  finish: (payload: DonePayload) => void
  fail: (error: ChatError) => void
  handleException: (error: unknown) => void
}

const NETWORK_ERROR_MESSAGE = '无法连接到 AI 服务，请检查后端是否已启动、地址是否正确后重试。'

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function readJson(data: string): unknown {
  try {
    return JSON.parse(data) as unknown
  } catch {
    return null
  }
}

function readRecord(data: string): JsonRecord | null {
  const value = readJson(data)
  return isRecord(value) ? value : null
}

function toPlanStatus(value: unknown): PlanStatus {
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

function toRisk(value: unknown): ToolRisk | undefined {
  switch (value) {
    case 'read':
    case 'write':
    case 'irreversible':
      return value
    default:
      return undefined
  }
}

function toArtifactSource(value: unknown): Artifact['source'] | undefined {
  switch (value) {
    case 'tool':
    case 'assistant':
    case 'upload':
      return value
    default:
      return undefined
  }
}

function toDoneReason(value: unknown): DoneReason {
  switch (value) {
    case 'stopped':
    case 'max_steps':
    case 'completed':
      return value
    default:
      return 'completed'
  }
}

/** plan.items 也兼容直接传数组；字段缺失的条目跳过，不推断。 */
function toPlanItems(value: unknown): PlanItem[] | null {
  const rawItems = Array.isArray(value) ? value : isRecord(value) && Array.isArray(value.items) ? value.items : null
  if (!rawItems) return null
  const items: PlanItem[] = []
  rawItems.forEach((raw, index) => {
    if (!isRecord(raw)) return
    const title = readString(raw.title) ?? readString(raw.name)
    if (!title) return
    const item: PlanItem = {
      id: readString(raw.id) ?? `plan-${index + 1}`,
      title,
      status: toPlanStatus(raw.status),
    }
    const detail = readString(raw.detail)
    if (detail) item.detail = detail
    items.push(item)
  })
  return items.length > 0 ? items : null
}

function isAbortError(error: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError') ||
    (isRecord(error) && error.name === 'AbortError')
  )
}

function timeoutError(message: string): ChatError {
  return { code: 'timeout', message, retryable: true }
}

function interruptedError(mode: AgentMode): ChatError {
  return mode === 'normal'
    ? { code: 'interrupted', message: '连接提前结束，回答可能不完整。已收到的内容已保留，请重试。', retryable: true }
    : { code: 'interrupted', message: 'Manus 连接提前结束，任务是否完成无法确认。已收到的内容已保留，请重试。', retryable: true }
}

function emptyStreamError(mode: AgentMode): ChatError {
  return mode === 'normal'
    ? { code: 'empty_stream', message: 'AI 服务已结束连接，但没有返回文本。请确认后端模型配置后重试。', retryable: true }
    : { code: 'empty_stream', message: 'Manus 已结束连接，但没有返回任何步骤或文本。请检查后端日志后重试。', retryable: true }
}

async function readHttpError(response: Response): Promise<ChatError> {
  let detail = ''
  try {
    const text = await response.text()
    if (text.length > 0 && text.length <= 24_000) {
      const data = readJson(text)
      if (isRecord(data)) {
        detail = readString(data.message) ?? readString(data.detail) ?? readString(data.error) ?? ''
      }
    }
  } catch {
    // 响应体不可读时只展示状态码
  }
  detail = detail.replace(/\s+/g, ' ').trim().slice(0, 180)

  let hint = '请稍后重试。'
  if (response.status === 401 || response.status === 403) hint = '请检查后端鉴权配置。'
  else if (response.status === 404) hint = '请确认后端接口地址与 Vite 代理配置。'
  else if (response.status === 408 || response.status === 504) hint = '后端处理超时，请稍后重试。'
  else if (response.status === 429) hint = '请求过于频繁，请稍后重试。'
  else if (response.status >= 500) hint = '后端服务暂时不可用，请查看后端日志后重试。'

  return {
    code: `http_${response.status}`,
    message: `请求失败（HTTP ${response.status}）${detail ? `：${detail}` : ''}。${hint}`,
    retryable: response.status >= 500 || response.status === 408 || response.status === 429,
  }
}

/** 后端错误文本只保留短句，界面不会展示后端堆栈或整个 HTML 错误页。 */
function legacyErrorText(line: string): string {
  return line
    .replace(/^(执行)?错误\s*[:：]\s*/u, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240)
}

export class LiveChatAdapter implements ChatAdapter {
  readonly capabilities: AdapterCapabilities
  private readonly transport: 'legacy' | 'unified'
  private active: RunContext | null = null

  constructor(transport: ChatTransportKind = 'legacy') {
    this.transport = transport === 'unified' ? 'unified' : 'legacy'
    this.capabilities =
      this.transport === 'unified'
        ? {
            kind: 'unified',
            label: '统一 SSE',
            demo: false,
            structured: true,
            plainTextManus: false,
            serverCancel: true,
          }
        : {
            kind: 'legacy',
            label: '旧接口 SSE',
            demo: false,
            structured: false,
            plainTextManus: true,
            serverCancel: false,
          }
  }

  stop(): void {
    const ctx = this.active
    if (!ctx) return
    ctx.stopped = true
    ctx.controller.abort()
  }

  sendNormal(req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    if (this.transport === 'unified') return this.sendUnified('normal', req, handlers)
    return this.sendLegacyNormal(req, handlers)
  }

  sendManus(req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    if (this.transport === 'unified') return this.sendUnified('manus', req, handlers)
    return this.sendLegacyManus(req, handlers)
  }

  private startRun(handlers: ChatHandlers, timeoutMs: number, timeoutMessage: string): RunSession {
    const previous = this.active
    if (previous) {
      previous.stopped = true
      previous.controller.abort()
    }

    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | null = null
    const ctx: RunContext = {
      controller,
      timer: setTimeout(() => undefined, 0),
      stopped: false,
      timedOut: false,
      cleanup: () => {
        if (timer) {
          clearTimeout(timer)
          timer = null
        }
        if (this.active === ctx) this.active = null
      },
    }
    timer = setTimeout(() => {
      ctx.timedOut = true
      controller.abort()
    }, timeoutMs)
    ctx.timer = timer
    this.active = ctx

    let terminal = false
    const finish = (payload: DonePayload): void => {
      if (terminal) return
      terminal = true
      handlers.onDone?.(payload)
    }
    const fail = (error: ChatError): void => {
      if (terminal) return
      terminal = true
      handlers.onError?.(error)
    }
    const handleException = (error: unknown): void => {
      if (terminal || ctx.stopped) return
      if (ctx.timedOut) {
        fail(timeoutError(timeoutMessage))
        return
      }
      if (isAbortError(error)) {
        fail({ code: 'aborted', message: '请求已中断，回答可能不完整。请重试。', retryable: true })
        return
      }
      fail({ code: 'network', message: NETWORK_ERROR_MESSAGE, retryable: true })
    }

    return { ctx, isTerminal: () => terminal, finish, fail, handleException }
  }

  private async sendLegacyNormal(req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    const run = this.startRun(
      handlers,
      NORMAL_TIMEOUT_MS,
      `请求超时：后端在 ${NORMAL_TIMEOUT_MS / 1000} 秒内没有完成响应。请稍后重试。`,
    )
    try {
      const url = apiUrl('/ai/love_app/chat/sse', { message: req.message, chatId: req.sessionId })
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'text/event-stream' },
        signal: run.ctx.controller.signal,
        cache: 'no-store',
      })
      if (!response.ok) {
        run.fail(await readHttpError(response))
        return
      }
      if (!response.body) {
        run.fail({ code: 'no_body', message: '后端响应没有可读取的流。', retryable: true })
        return
      }
      handlers.onMeta?.({ mode: 'normal', sessionId: req.sessionId, messageId: req.clientMessageId })

      let receivedText = false
      await consumeSse(
        response.body,
        (frame) => {
          if (run.isTerminal() || run.ctx.stopped) return
          if (frame.event !== 'message') return
          if (frame.data.trim() === '[DONE]' || frame.data.length === 0) return
          receivedText = true
          handlers.onText?.(frame.data)
        },
        run.ctx.controller.signal,
      )

      if (run.isTerminal() || run.ctx.stopped) return
      if (!receivedText) {
        run.fail(emptyStreamError('normal'))
        return
      }
      run.finish({ reason: 'completed' })
    } catch (error) {
      run.handleException(error)
    } finally {
      run.ctx.cleanup()
    }
  }

  private async sendLegacyManus(req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    const run = this.startRun(
      handlers,
      MANUS_TIMEOUT_MS,
      'Manus 执行超时：后端在 5 分钟内没有完成任务。已收到的内容已保留，请稍后重试。',
    )
    try {
      const url = apiUrl('/ai/manus/chat', { message: req.message })
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'text/event-stream' },
        signal: run.ctx.controller.signal,
        cache: 'no-store',
      })
      if (!response.ok) {
        run.fail(await readHttpError(response))
        return
      }
      if (!response.body) {
        run.fail({ code: 'no_body', message: '后端响应没有可读取的流。', retryable: true })
        return
      }
      handlers.onMeta?.({ mode: 'manus', sessionId: req.sessionId, messageId: req.clientMessageId })

      let sawContent = false
      await consumeSse(
        response.body,
        (frame) => {
          if (run.isTerminal() || run.ctx.stopped) return
          if (frame.event === 'error') {
            run.fail({
              code: 'backend_error',
              message: `Manus 后端返回错误${frame.data ? `：${legacyErrorText(frame.data)}` : ''}。请查看后端日志后重试。`,
              retryable: true,
            })
            return
          }
          if (frame.event !== 'message') return
          if (frame.data.trim() === '[DONE]') return

          const lines = frame.data.split(/\r?\n|\r/)
          for (const rawLine of lines) {
            const line = rawLine.trim()
            if (!line) continue
            // 旧接口把工具结果也写在 Step 文本里；识别真实生成的产物，但保持计划/工具结构化状态不变。
            for (const artifact of detectLegacyArtifacts(line)) {
              handlers.onArtifact?.(artifact)
            }
            if (/^(执行)?错误\s*[:：]/u.test(line)) {
              run.fail({
                code: 'backend_error',
                message: `Manus 执行出错：${legacyErrorText(line) || '后端未提供具体原因'}。已收到的步骤已保留，请重试。`,
                retryable: true,
              })
              return
            }
            const stepMatch = /^Step\s+(\d+)\s*[:：]\s*(.*)$/i.exec(line)
            if (stepMatch) {
              const index = Number(stepMatch[1])
              const detail = (stepMatch[2] ?? '').trim()
              if (!Number.isFinite(index)) continue
              sawContent = true
              const step: StepPayload = {
                id: `legacy-step-${index}`,
                index,
                title: `Step ${index}`,
                detail: detail || line,
                status: 'pending',
                structured: false,
              }
              handlers.onStep?.(step)
              continue
            }
            sawContent = true
            handlers.onText?.(`${rawLine}\n`)
          }
        },
        run.ctx.controller.signal,
      )

      if (run.isTerminal() || run.ctx.stopped) return
      if (!sawContent) {
        run.fail(emptyStreamError('manus'))
        return
      }
      run.finish({ reason: 'completed' })
    } catch (error) {
      run.handleException(error)
    } finally {
      run.ctx.cleanup()
    }
  }

  private async sendUnified(mode: AgentMode, req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    const run = this.startRun(
      handlers,
      mode === 'manus' ? MANUS_TIMEOUT_MS : NORMAL_TIMEOUT_MS,
      mode === 'manus'
        ? 'Manus 执行超时：后端在 5 分钟内没有完成任务。已收到的内容已保留，请稍后重试。'
        : `请求超时：后端在 ${NORMAL_TIMEOUT_MS / 1000} 秒内没有完成响应。请稍后重试。`,
    )
    try {
      const response = await fetch(apiUrl('/ai/chat/stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          sessionId: req.sessionId,
          mode,
          message: req.message,
          clientMessageId: req.clientMessageId,
        }),
        signal: run.ctx.controller.signal,
        cache: 'no-store',
      })
      if (!response.ok) {
        run.fail(await readHttpError(response))
        return
      }
      if (!response.body) {
        run.fail({ code: 'no_body', message: '后端响应没有可读取的流。', retryable: true })
        return
      }
      handlers.onMeta?.({ mode, sessionId: req.sessionId, messageId: req.clientMessageId })

      await consumeSse(
        response.body,
        (frame) => {
          if (run.isTerminal() || run.ctx.stopped) return
          switch (frame.event) {
            case 'meta': {
              const data = readRecord(frame.data)
              if (!data) return
              const meta: MetaPayload = {}
              const sessionId = readString(data.sessionId)
              const messageId = readString(data.messageId)
              if (sessionId) meta.sessionId = sessionId
              if (messageId) meta.messageId = messageId
              if (data.mode === 'normal' || data.mode === 'manus') meta.mode = data.mode
              handlers.onMeta?.(meta)
              return
            }
            case 'title': {
              const data = readRecord(frame.data)
              const title = data ? readString(data.title) : undefined
              if (title) handlers.onTitle?.(title)
              return
            }
            case 'plan': {
              const data = readRecord(frame.data)
              const items = data ? toPlanItems(data.items ?? data.plan ?? data) : null
              if (items) handlers.onPlan?.(items)
              return
            }
            case 'step': {
              const data = readRecord(frame.data)
              if (!data) return
              const title = readString(data.title) ?? readString(data.name) ?? readString(data.text)
              if (!title) return
              const index = readNumber(data.index)
              const step: StepPayload = {
                id: readString(data.id) ?? `step-${index ?? Date.now()}`,
                title,
                status: toPlanStatus(data.status),
                structured: true,
              }
              if (index !== undefined) step.index = index
              const detail = readString(data.detail) ?? readString(data.text)
              if (detail) step.detail = detail
              handlers.onStep?.(step)
              return
            }
            case 'text': {
              const data = readRecord(frame.data)
              const delta = data ? readString(data.delta) ?? readString(data.text) : undefined
              if (delta) handlers.onText?.(delta)
              return
            }
            case 'tool_call': {
              const data = readRecord(frame.data)
              if (!data) return
              const name = readString(data.name)
              if (!name) return
              const call: ToolCallPayload = {
                id: readString(data.id) ?? `tool-${Date.now()}`,
                name,
              }
              const stepId = readString(data.stepId)
              if (stepId) call.stepId = stepId
              const args = isRecord(data.arguments) ? data.arguments : undefined
              if (args) call.arguments = args
              const risk = toRisk(data.risk)
              if (risk) call.risk = risk
              handlers.onToolCall?.(call)
              return
            }
            case 'tool_result': {
              const data = readRecord(frame.data)
              if (!data) return
              const id = readString(data.id)
              if (!id) return
              const result: ToolResultPayload = { id, ok: data.ok === true }
              const stepId = readString(data.stepId)
              const summary = readString(data.summary)
              const durationMs = readNumber(data.durationMs)
              if (stepId) result.stepId = stepId
              if (summary) result.summary = summary
              if (durationMs !== undefined) result.durationMs = durationMs
              if (Array.isArray(data.artifactIds)) {
                result.artifactIds = data.artifactIds.filter((item): item is string => typeof item === 'string')
              }
              handlers.onToolResult?.(result)
              return
            }
            case 'artifact': {
              const data = readRecord(frame.data)
              if (!data) return
              const id = readString(data.id)
              const name = readString(data.name) ?? readString(data.filename)
              if (!id || !name) return
              const artifact: Artifact = { id, name, type: readString(data.type) ?? 'file' }
              const mime = readString(data.mime)
              const size = readNumber(data.size)
              const url = readString(data.url)
              const source = toArtifactSource(data.source)
              if (mime) artifact.mime = mime
              if (size !== undefined) artifact.size = size
              if (url) artifact.url = url
              if (source) artifact.source = source
              handlers.onArtifact?.(artifact)
              return
            }
            case 'done': {
              const data = readRecord(frame.data)
              const done: DonePayload = {
                reason: toDoneReason(data?.reason),
                usage: data && isRecord(data.usage) ? data.usage : undefined,
              }
              run.finish(done)
              return
            }
            case 'error': {
              const data = readRecord(frame.data)
              run.fail({
                code: (data ? readString(data.code) : undefined) ?? 'backend_error',
                message:
                  (data ? readString(data.message) : undefined) ??
                  '后端返回了错误，但没有提供具体原因。请稍后重试。',
                retryable: typeof data?.retryable === 'boolean' ? data.retryable : true,
              })
              return
            }
            default:
              // 未知事件、心跳注释均忽略
              return
          }
        },
        run.ctx.controller.signal,
      )

      if (run.isTerminal() || run.ctx.stopped) return
      run.fail(interruptedError(mode))
    } catch (error) {
      run.handleException(error)
    } finally {
      run.ctx.cleanup()
    }
  }
}
