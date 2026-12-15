import type { ChatTransportKind } from '@/types/chat'

const rawBase = (import.meta.env.VITE_API_BASE ?? '').trim()

/** 默认 /api，由 Vite 代理到 Spring Boot 8123；也可通过 VITE_API_BASE 指向完整地址。 */
export const API_BASE = (rawBase || '/api').replace(/\/+$/, '')

export function apiUrl(path: string, query?: Record<string, string | undefined>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const params = new URLSearchParams()
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'string') params.set(key, value)
    }
  }
  const search = params.toString()
  return `${API_BASE}${normalizedPath}${search ? `?${search}` : ''}`
}

/** 默认走现有后端接口；显式设置 VITE_CHAT_TRANSPORT=unified 才启用建议中的统一协议。 */
export function resolveTransport(): ChatTransportKind {
  return import.meta.env.VITE_CHAT_TRANSPORT === 'unified' ? 'unified' : 'legacy'
}

export const NORMAL_TIMEOUT_MS = 120_000
export const MANUS_TIMEOUT_MS = 300_000
