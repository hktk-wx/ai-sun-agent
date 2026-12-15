export type AgentMode = 'normal' | 'manus'

export type RunStatus =
  | 'idle'
  | 'connecting'
  | 'streaming'
  | 'completed'
  | 'stopped'
  | 'error'

export type PlanStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped'

export type ToolRisk = 'read' | 'write' | 'irreversible'

export type ChatTransportKind = 'legacy' | 'unified' | 'mock'

export type DoneReason = 'completed' | 'stopped' | 'max_steps'

export interface PlanItem {
  id: string
  title: string
  status: PlanStatus
  detail?: string
  index?: number
}

export interface RawStep {
  id: string
  index?: number
  text: string
}

export interface ToolCall {
  id: string
  stepId?: string
  name: string
  arguments?: Record<string, unknown>
  risk?: ToolRisk
  status: 'running' | 'ok' | 'failed' | 'cancelled'
  summary?: string
  durationMs?: number
}

export interface Artifact {
  id: string
  name: string
  type: string
  mime?: string
  size?: number
  url?: string
  source?: 'tool' | 'assistant' | 'upload'
}

export interface ChatError {
  code: string
  message: string
  retryable: boolean
}

export interface MissionState {
  goal: string
  status: RunStatus
  plan: PlanItem[]
  steps: PlanItem[]
  tools: ToolCall[]
  artifacts: Artifact[]
  /** 旧 Manus 接口只返回 "Step N: ..." 纯文本，原样记录，不推断状态与工具。 */
  rawSteps: RawStep[]
  transport: ChatTransportKind
  /** 是否收到过真正的结构化事件（plan / step / tool / artifact）。 */
  structured: boolean
  error?: string
  errorCode?: string
  retryable?: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  mode: AgentMode
  status: RunStatus
  createdAt: number
  updatedAt: number
  /** 仅 Manus 助手消息携带。 */
  mission?: MissionState
  error?: ChatError
  demo?: boolean
  doneReason?: DoneReason
}

export interface ChatSession {
  id: string
  title: string
  mode: AgentMode
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export type DraftMap = Record<AgentMode, string>

export type LastSessionMap = Record<AgentMode, string | null>

export interface PersistedChatState {
  version: number
  mode: AgentMode
  sessions: ChatSession[]
  activeSessionId: string | null
  lastSessionByMode: LastSessionMap
  drafts: DraftMap
}
