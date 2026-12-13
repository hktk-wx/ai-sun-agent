export type Mode = 'normal' | 'manus'

export type MessageStatus = 'streaming' | 'done' | 'error'

export type ManusStepKind = 'think' | 'tool' | 'result' | 'error' | 'plain'

export interface ManusStep {
  id: string
  stepNumber: number
  raw: string
  kind: ManusStepKind
  toolName?: string
  toolResult?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  steps?: ManusStep[]
  files?: string[]
  status?: MessageStatus
  error?: string
}

export interface Session {
  id: string
  title: string
  mode: Mode
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
}
