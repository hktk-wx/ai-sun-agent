import type { ChatError, PlanItem, PlanStatus } from '@/types/chat'
import type { ChatHandlers } from '@/types/sse'
import type { AdapterCapabilities, ChatAdapter, ChatRequest } from './types'

export interface MockAdapterOptions {
  firstDelayMs?: number
  stepDelayMs?: number
  toolDelayMs?: number
  tokenDelayMs?: number
}

interface DemoStep {
  title: string
  tool?: {
    id: string
    name: string
    arguments: Record<string, unknown>
    summary: string
    durationMs: number
  }
}

const DEMO_STEPS: DemoStep[] = [
  { title: '理解目标与约束' },
  {
    title: '检索睡眠与习惯资料',
    tool: {
      id: 'demo-tool-websearch',
      name: 'WebSearchTool',
      arguments: { query: 'shift workers sleep hygiene habit formation' },
      summary: '检索到 3 个与轮班工作者睡眠和习惯养成相关的来源，已加入任务上下文。',
      durationMs: 3800,
    },
  },
  { title: '生成 7 天行动计划' },
  {
    title: '导出 PDF 计划书',
    tool: {
      id: 'demo-tool-pdf',
      name: 'PDFGeneration',
      arguments: { title: '7 天早睡重启计划', format: 'pdf' },
      summary: '已导出演示文件 7_day_early_sleep_plan.pdf。',
      durationMs: 2400,
    },
  },
  { title: '交付结果与复盘提醒' },
]

const DEMO_ARTIFACT_ID = 'demo-artifact-pdf'

function demoNormalReply(): string {
  return [
    '这是**演示模式**下的示例回复，用来展示对话和流式渲染；它不是真实模型的回答。',
    '',
    '先不着急给自己下结论。你愿意把今天最难的那个时刻说具体一点吗：当时在做什么、身体是什么感觉、脑子里闪过的第一句话是什么？',
    '',
    '如果只想先做一件小事，可以试试把手机放到够不到的地方 10 分钟。回来告诉我卡在哪里，我们再把它改小一点。',
    '',
    '**我们可以从三个方向聊：**',
    '- 最近一次熬夜前，你在做什么？',
    '- 第二天最想保住的是哪件事？',
    '- 有没有一个 2 分钟就能完成的替代动作？',
    '',
    '```text',
    '例如：23:30 把手机放到客厅充电',
    '```',
  ].join('\n')
}

function demoManusReply(): string {
  return [
    '已完成「7 天早睡重启计划」**演示任务**。',
    '',
    '- 计划共 5 步，覆盖目标澄清、资料检索、计划生成与导出。',
    '- 产物：`7_day_early_sleep_plan.pdf`（演示文件，可在任务控制台下载）。',
    '- 这是演示数据，不代表真实执行结果。',
    '',
    '下一步可以回到真实模式，把同样的目标交给 Manus；真实步骤、工具与产物只会在后端返回对应事件时出现。',
  ].join('\n')
}

function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError())
      return
    }
    const onAbort = (): void => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      reject(abortError())
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

async function streamText(
  text: string,
  handlers: ChatHandlers,
  signal: AbortSignal,
  delayMs: number,
  size = 8,
): Promise<void> {
  for (let index = 0; index < text.length; index += size) {
    if (signal.aborted) throw abortError()
    await wait(delayMs, signal)
    handlers.onText?.(text.slice(index, index + size))
  }
}

/**
 * 只有用户显式开启演示模式时才会实例化。
 * 所有事件都带 demo 标记（由 store 写入消息），界面必须展示“演示数据”徽标。
 */
export class MockChatAdapter implements ChatAdapter {
  readonly capabilities: AdapterCapabilities = {
    kind: 'mock',
    label: '演示数据',
    demo: true,
    structured: true,
    plainTextManus: false,
    serverCancel: true,
  }

  private controller: AbortController | null = null
  private readonly firstDelayMs: number
  private readonly stepDelayMs: number
  private readonly toolDelayMs: number
  private readonly tokenDelayMs: number

  constructor(options: MockAdapterOptions = {}) {
    this.firstDelayMs = options.firstDelayMs ?? 240
    this.stepDelayMs = options.stepDelayMs ?? 320
    this.toolDelayMs = options.toolDelayMs ?? 360
    this.tokenDelayMs = options.tokenDelayMs ?? 16
  }

  stop(): void {
    this.controller?.abort()
  }

  async sendNormal(req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    const controller = this.beginRun()
    try {
      await wait(this.firstDelayMs, controller.signal)
      handlers.onMeta?.({ mode: 'normal', sessionId: req.sessionId, messageId: req.clientMessageId })
      await streamText(demoNormalReply(), handlers, controller.signal, this.tokenDelayMs)
      handlers.onDone?.({ reason: 'completed' })
    } catch (error) {
      if (!isAbortError(error)) throw error
    } finally {
      this.endRun(controller)
    }
  }

  async sendManus(req: ChatRequest, handlers: ChatHandlers): Promise<void> {
    const controller = this.beginRun()
    try {
      await wait(this.firstDelayMs, controller.signal)
      handlers.onMeta?.({ mode: 'manus', sessionId: req.sessionId, messageId: req.clientMessageId })
      handlers.onTitle?.('7 天早睡重启计划')

      const plan: PlanItem[] = DEMO_STEPS.map((step, index) => ({
        // 与下面 onStep / onToolCall 的 stepId 保持一致，
        // 这样任务控制台才能把工具调用挂到对应步骤上。
        id: `demo-step-${index + 1}`,
        title: step.title,
        status: 'pending',
      }))
      const emitPlan = (runningIndex: number, finished = false): void => {
        handlers.onPlan?.(
          plan.map((item, index) => {
            let status: PlanStatus = 'pending'
            if (finished || index < runningIndex) status = 'done'
            else if (index === runningIndex) status = 'running'
            return { ...item, status }
          }),
        )
      }

      await wait(this.stepDelayMs, controller.signal)
      emitPlan(-1)

      for (let index = 0; index < DEMO_STEPS.length; index += 1) {
        const demoStep = DEMO_STEPS[index]
        if (!demoStep) continue
        await wait(this.stepDelayMs, controller.signal)
        emitPlan(index)
        const stepId = `demo-step-${index + 1}`
        handlers.onStep?.({
          id: stepId,
          index: index + 1,
          title: demoStep.title,
          status: 'running',
          structured: true,
        })

        if (demoStep.tool) {
          await wait(this.toolDelayMs, controller.signal)
          handlers.onToolCall?.({
            id: demoStep.tool.id,
            stepId,
            name: demoStep.tool.name,
            arguments: demoStep.tool.arguments,
            risk: 'read',
          })
          await wait(this.toolDelayMs, controller.signal)
          if (demoStep.tool.name === 'PDFGeneration') {
            handlers.onArtifact?.({
              id: DEMO_ARTIFACT_ID,
              name: '7_day_early_sleep_plan.pdf',
              type: 'pdf',
              mime: 'application/pdf',
              size: 3_390,
              url: '/demo/7_day_early_sleep_plan.pdf',
              source: 'tool',
            })
          }
          handlers.onToolResult?.({
            id: demoStep.tool.id,
            stepId,
            ok: true,
            summary: demoStep.tool.summary,
            durationMs: demoStep.tool.durationMs,
            artifactIds: demoStep.tool.name === 'PDFGeneration' ? [DEMO_ARTIFACT_ID] : [],
          })
        }

        await wait(this.stepDelayMs, controller.signal)
        handlers.onStep?.({
          id: stepId,
          index: index + 1,
          title: demoStep.title,
          status: 'done',
          structured: true,
        })
        emitPlan(index + 1, index === DEMO_STEPS.length - 1)
      }

      await wait(this.stepDelayMs, controller.signal)
      await streamText(demoManusReply(), handlers, controller.signal, this.tokenDelayMs)
      handlers.onDone?.({ reason: 'completed' })
    } catch (error) {
      if (!isAbortError(error)) throw error
    } finally {
      this.endRun(controller)
    }
  }

  private beginRun(): AbortController {
    this.controller?.abort()
    const controller = new AbortController()
    this.controller = controller
    return controller
  }

  private endRun(controller: AbortController): void {
    if (this.controller === controller) this.controller = null
  }
}

export function demoError(code: string, message: string): ChatError {
  return { code, message, retryable: true }
}
