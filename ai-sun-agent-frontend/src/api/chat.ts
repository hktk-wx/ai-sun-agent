export interface StreamHandlers {
  onData: (data: string, event: string | null) => void
  onDone: () => void
  onError: (message: string) => void
}

export interface StreamHandle {
  close: () => void
}

/**
 * 流式调用 Manus 超级智能体（SSE）。
 *
 * 当前后端 GET /api/ai/manus/chat?message=xxx 通过 SseEmitter.send(String)
 * 输出「未命名事件」，浏览器端统一走 EventSource 的 onmessage。
 * 数据形如："Step 1: 工具 WebSearchTool 返回的结果：..."
 *
 * 同时预埋了对命名事件（thought / tool_call / tool_result / final）的监听，
 * 后端若升级为结构化 SSE，前端无需改动即可解析。
 */
export function streamManus(
  message: string,
  apiBase: string,
  handlers: StreamHandlers,
): StreamHandle {
  const url = `${apiBase}/ai/manus/chat?message=${encodeURIComponent(message)}`
  const es = new EventSource(url)
  let received = false
  let closed = false

  es.onmessage = (e) => {
    received = true
    handlers.onData(String(e.data), null)
  }

  const namedEvents = ['thought', 'tool_call', 'tool_result', 'final', 'step']
  for (const name of namedEvents) {
    es.addEventListener(name, ((e: MessageEvent) => {
      received = true
      handlers.onData(String(e.data), name)
    }) as EventListener)
  }

  // 后端 complete() 关闭连接时浏览器会触发 onerror（readyState 回到 CONNECTING），
  // 这里关闭 EventSource 防止自动重连，并把「已收到数据后的关闭」判定为正常完成。
  es.onerror = () => {
    es.close()
    if (closed) return
    closed = true
    if (received) {
      handlers.onDone()
    } else {
      handlers.onError('无法连接到后端服务（请确认 Spring Boot 已启动，或到设置里开启演示模式）')
    }
  }

  return {
    close: () => {
      if (closed) return
      closed = true
      es.close()
      handlers.onDone()
    },
  }
}

/**
 * 普通 Agent 对话（流式 SSE，参照 LoveMaster.vue 逻辑）。
 *
 * 后端 GET /api/ai/love_app/chat/sse?message=xxx&chatId=xxx
 * 返回 Flux<String>（produces = text/event-stream），每个 data 是内容分片，
 * 前端逐片累加到 AI 消息；收到 [DONE] 或连接正常关闭时结束。
 */
export function streamNormal(
  message: string,
  chatId: string,
  apiBase: string,
  handlers: StreamHandlers,
): StreamHandle {
  const url = `${apiBase}/ai/love_app/chat/sse?message=${encodeURIComponent(message)}&chatId=${encodeURIComponent(chatId)}`
  const es = new EventSource(url)
  let received = false
  let closed = false

  es.onmessage = (e) => {
    const data = String(e.data)
    if (data === '[DONE]') {
      closed = true
      es.close()
      handlers.onDone()
      return
    }
    received = true
    handlers.onData(data, null)
  }

  es.onerror = () => {
    es.close()
    if (closed) return
    closed = true
    if (received) {
      handlers.onDone()
    } else {
      handlers.onError('无法连接到后端服务（请确认 Spring Boot 已启动，或到设置里开启演示模式）')
    }
  }

  return {
    close: () => {
      if (closed) return
      closed = true
      es.close()
      handlers.onDone()
    },
  }
}
