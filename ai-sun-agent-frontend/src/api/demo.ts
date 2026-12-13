import type { ChatMessage, ManusStep } from '@/types'
import { uid } from '@/utils/id'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function demoNormal(text: string, assistant: ChatMessage): Promise<void> {
  await delay(900)
  assistant.content = `这是**演示模式**的普通 Agent 回复（关闭「设置 → 演示模式」即可连接真实后端）。\n\n你刚才说：${text}\n\n### 建议\n- 最小动作：把目标缩小到「2 分钟就能完成」的程度\n- 触发点：接到一个你已有的习惯之后\n- 记录方式：完成后只记一句话\n\n> 我可以再给一个很小的调整建议吗？`
}

export async function demoManus(text: string, assistant: ChatMessage): Promise<void> {
  const steps: ManusStep[] = [
    {
      id: uid('st_'),
      stepNumber: 1,
      raw: 'Step 1: 思考完成 - 无需行动',
      kind: 'think',
    },
    {
      id: uid('st_'),
      stepNumber: 2,
      raw: 'Step 2: 工具 WebSearchTool 返回的结果：检索到 3 条与「早睡」相关的建议',
      kind: 'tool',
      toolName: 'WebSearchTool',
      toolResult: '检索到 3 条与「早睡」相关的建议：固定睡前仪式、降低屏幕亮度、把手机放远。',
    },
    {
      id: uid('st_'),
      stepNumber: 3,
      raw: 'Step 3: 工具 FileOperationTool 返回的结果：已生成《早睡微习惯计划.md》',
      kind: 'tool',
      toolName: 'FileOperationTool',
      toolResult: '已生成《早睡微习惯计划.md》：最小动作「睡前把手机放客厅」，触发点「刷牙后」，信心分 7。',
    },
    {
      id: uid('st_'),
      stepNumber: 4,
      raw: 'Step 4: 工具 doTerminate 返回的结果：任务结束',
      kind: 'tool',
      toolName: 'doTerminate',
      toolResult: '任务结束',
    },
  ]

  for (const step of steps) {
    await delay(650)
    assistant.steps!.push(step)
  }

  await delay(300)
  assistant.content = `### 任务完成\n\n已按「${text}」的诉求完成（演示模式）。\n\n1. 检索了相关建议\n2. 生成《早睡微习惯计划.md》\n3. 已通过 doTerminate 正常结束\n\n> 关闭「演示模式」后，这里会展示真实后端的 SSE 步骤流。`
}
