/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** legacy（默认）走现有 GET SSE；unified 走建议中的 POST /api/ai/chat/stream */
  readonly VITE_CHAT_TRANSPORT?: 'legacy' | 'unified'
  /** 默认 /api；如需直连可填 http://localhost:8123/api */
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}
