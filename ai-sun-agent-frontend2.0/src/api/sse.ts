import type { SseFrame } from '@/types/sse'

/**
 * 增量 SSE 解析器。
 * 支持 CRLF / LF / CR 换行、跨 chunk 帧、多行 data、注释心跳、命名事件与 id。
 * 注意：允许 event 字段跨行前出现；空行只派发带 data 的帧（符合 EventSource 行为）。
 */
export class SseParser {
  private buffer = ''
  private eventName = ''
  private dataLines: string[] = []
  private lastEventId = ''
  private started = false

  constructor(private readonly onFrame: (frame: SseFrame) => void) {}

  push(chunk: string): void {
    if (!chunk) return
    if (!this.started) {
      this.started = true
      chunk = chunk.replace(/^\uFEFF/, '')
    }
    this.buffer += chunk
    this.drain()
  }

  /** 流结束时调用：处理没有以空行结尾的最后一帧。 */
  flush(): void {
    if (this.buffer.length > 0) {
      const line = this.buffer.replace(/\r$/, '')
      this.buffer = ''
      this.processLine(line)
    }
    this.dispatch()
  }

  private drain(): void {
    let cursor = 0
    while (cursor < this.buffer.length) {
      const ch = this.buffer[cursor]
      if (ch === '\n') {
        const line = this.buffer.slice(0, cursor)
        this.buffer = this.buffer.slice(cursor + 1)
        this.processLine(line)
        cursor = 0
        continue
      }
      if (ch === '\r') {
        if (cursor === this.buffer.length - 1) break
        const next = this.buffer[cursor + 1]
        const line = this.buffer.slice(0, cursor)
        this.buffer = this.buffer.slice(cursor + (next === '\n' ? 2 : 1))
        this.processLine(line)
        cursor = 0
        continue
      }
      cursor += 1
    }
  }

  private processLine(line: string): void {
    if (line === '') {
      this.dispatch()
      return
    }
    if (line.startsWith(':')) return
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)

    if (field === 'event') {
      this.eventName = value
    } else if (field === 'data') {
      this.dataLines.push(value)
    } else if (field === 'id') {
      if (!value.includes('\0')) this.lastEventId = value
    }
    // retry 字段与未知字段按规范忽略
  }

  private dispatch(): void {
    if (this.dataLines.length === 0) {
      this.eventName = ''
      return
    }
    const frame: SseFrame = {
      event: this.eventName || 'message',
      data: this.dataLines.join('\n'),
    }
    if (this.lastEventId) frame.id = this.lastEventId
    this.eventName = ''
    this.dataLines = []
    this.onFrame(frame)
  }
}

/**
 * 用 fetch + ReadableStream 消费 SSE 响应体。
 * 取消由上层 AbortController 负责；中止时 reader.read() 会 reject。
 */
export async function consumeSse(
  body: ReadableStream<Uint8Array>,
  onFrame: (frame: SseFrame) => void,
  signal?: AbortSignal,
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  const parser = new SseParser(onFrame)

  const cancelOnAbort = (): void => {
    void reader.cancel().catch(() => undefined)
  }
  if (signal) {
    if (signal.aborted) cancelOnAbort()
    else signal.addEventListener('abort', cancelOnAbort, { once: true })
  }

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) parser.push(decoder.decode(value, { stream: true }))
    }
    const tail = decoder.decode()
    if (tail) parser.push(tail)
    parser.flush()
  } finally {
    signal?.removeEventListener('abort', cancelOnAbort)
    try {
      reader.releaseLock()
    } catch {
      // reader 已关闭时忽略
    }
  }
}
