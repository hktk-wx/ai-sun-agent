import { describe, expect, it } from 'vitest'
import type { SseFrame } from '@/types/sse'
import { consumeSse, SseParser } from './sse'

describe('SseParser', () => {
  it('parses frames split across chunks and strips a leading BOM', () => {
    const frames: SseFrame[] = []
    const parser = new SseParser((frame) => frames.push(frame))

    parser.push('\uFEFFdata: hel')
    parser.push('lo\r\n\r\nevent: step\r\ndata: {"index":1}\r\n\r\n')
    parser.flush()

    expect(frames).toEqual([
      { event: 'message', data: 'hello' },
      { event: 'step', data: '{"index":1}' },
    ])
  })

  it('supports multi-line data, comments, ids and a final frame without a blank line', () => {
    const frames: SseFrame[] = []
    const parser = new SseParser((frame) => frames.push(frame))

    parser.push(': keep-alive\nid: 7\nevent: text\ndata: a\ndata: b\n\n')
    parser.push('data: tail')
    parser.flush()

    expect(frames).toEqual([
      { event: 'text', data: 'a\nb', id: '7' },
      { event: 'message', data: 'tail', id: '7' },
    ])
  })

  it('does not dispatch comment-only blocks or empty data', () => {
    const frames: SseFrame[] = []
    const parser = new SseParser((frame) => frames.push(frame))

    parser.push(': ping\n\nevent: empty\n\n')
    parser.flush()

    expect(frames).toEqual([])
  })
})

describe('consumeSse', () => {
  it('decodes a byte stream and flushes the last frame', async () => {
    const encoder = new TextEncoder()
    const payload = 'data: 你好\n\nid: 2\ndata: done'
    const bytes = encoder.encode(payload)
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        // 故意把多字节字符拆到两个 chunk 中，验证 TextDecoder 的流式解码。
        controller.enqueue(bytes.slice(0, 8))
        controller.enqueue(bytes.slice(8))
        controller.close()
      },
    })
    const frames: SseFrame[] = []

    await consumeSse(body, (frame) => frames.push(frame))

    expect(frames).toEqual([
      { event: 'message', data: '你好' },
      { event: 'message', data: 'done', id: '2' },
    ])
  })
})
