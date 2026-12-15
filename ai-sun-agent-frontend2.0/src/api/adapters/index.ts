import { resolveTransport } from '../config'
import { LiveChatAdapter } from './live'
import { MockChatAdapter } from './mock'
import type { ChatAdapter } from './types'

export type { AdapterCapabilities, ChatAdapter, ChatRequest } from './types'
export { LiveChatAdapter } from './live'
export { MockChatAdapter } from './mock'

export interface CreateAdapterOptions {
  demo: boolean
  transport?: 'legacy' | 'unified'
}

export function createChatAdapter(options: CreateAdapterOptions): ChatAdapter {
  if (options.demo) return new MockChatAdapter()
  const transport = options.transport ?? resolveTransport()
  return new LiveChatAdapter(transport)
}
