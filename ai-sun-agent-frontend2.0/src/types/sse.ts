import type {
  AgentMode,
  Artifact,
  ChatError,
  DoneReason,
  PlanItem,
  PlanStatus,
  ToolRisk,
} from './chat'

/** 解析器输出的原始 SSE 帧。 */
export interface SseFrame {
  event: string
  data: string
  id?: string
}

export interface MetaPayload {
  sessionId?: string
  messageId?: string
  mode?: AgentMode
}

export interface StepPayload {
  id: string
  index?: number
  title: string
  status?: PlanStatus
  detail?: string
  /** false = 旧接口的纯文本步骤，只做原样展示。 */
  structured?: boolean
}

export interface ToolCallPayload {
  id: string
  stepId?: string
  name: string
  arguments?: Record<string, unknown>
  risk?: ToolRisk
}

export interface ToolResultPayload {
  id: string
  stepId?: string
  ok: boolean
  summary?: string
  durationMs?: number
  artifactIds?: string[]
}

export interface DonePayload {
  reason: DoneReason
  usage?: Record<string, unknown>
}

export type PlanHandler = (items: PlanItem[]) => void

export interface ChatHandlers {
  onMeta?: (meta: MetaPayload) => void
  onTitle?: (title: string) => void
  onPlan?: PlanHandler
  onStep?: (step: StepPayload) => void
  onText?: (delta: string) => void
  onToolCall?: (call: ToolCallPayload) => void
  onToolResult?: (result: ToolResultPayload) => void
  onArtifact?: (artifact: Artifact) => void
  onDone?: (done: DonePayload) => void
  onError?: (error: ChatError) => void
}
