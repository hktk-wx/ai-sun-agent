import type { ChatTransportKind } from '@/types/chat'
import type { ChatHandlers } from '@/types/sse'

export interface ChatRequest {
  sessionId: string
  clientMessageId: string
  message: string
}

export interface AdapterCapabilities {
  kind: ChatTransportKind
  label: string
  demo: boolean
  /** 是否可能返回结构化的 plan / step / tool / artifact 事件。 */
  structured: boolean
  /** 旧 Manus 只返回纯文本 Step 行。 */
  plainTextManus: boolean
  /** 停止是否等于后端已确认取消。 */
  serverCancel: boolean
}

/**
 * 页面与网络协议之间唯一的适配层。
 * 组件不关心后端是旧 SSE 还是建议的统一协议，也不直接操作 EventSource。
 */
export interface ChatAdapter {
  readonly capabilities: AdapterCapabilities
  sendNormal(req: ChatRequest, handlers: ChatHandlers): Promise<void>
  sendManus(req: ChatRequest, handlers: ChatHandlers): Promise<void>
  stop(): void
}
