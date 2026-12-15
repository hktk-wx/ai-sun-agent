import { describe, expect, it } from 'vitest'
import type { Artifact, PlanItem } from '@/types/chat'
import { MockChatAdapter } from './mock'

const request = {
  sessionId: 'session-test',
  clientMessageId: 'client-message-test',
  message: '帮我生成 7 天早睡重启计划',
}

function fastAdapter(): MockChatAdapter {
  return new MockChatAdapter({
    firstDelayMs: 0,
    stepDelayMs: 0,
    toolDelayMs: 0,
    tokenDelayMs: 0,
  })
}

describe('MockChatAdapter', () => {
  it('streams an explicitly labelled normal-mode reply', async () => {
    const adapter = fastAdapter()
    let text = ''
    let done = ''
    let metaMode = ''

    await adapter.sendNormal(request, {
      onMeta: (meta) => {
        metaMode = meta.mode ?? ''
      },
      onText: (delta) => {
        text += delta
      },
      onDone: (payload) => {
        done = payload.reason
      },
    })

    expect(adapter.capabilities.demo).toBe(true)
    expect(metaMode).toBe('normal')
    expect(text).toContain('演示模式')
    expect(text).toContain('2 分钟')
    expect(done).toBe('completed')
  })

  it('attaches tool calls to the same ids used by the plan steps', async () => {
    const adapter = fastAdapter()
    const planIds = new Set<string>()
    const stepIds = new Set<string>()
    const toolStepIds: string[] = []
    const artifacts: Artifact[] = []
    let done = ''

    await adapter.sendManus(request, {
      onPlan: (items: PlanItem[]) => {
        planIds.clear()
        for (const item of items) planIds.add(item.id)
      },
      onStep: (step) => {
        stepIds.add(step.id)
      },
      onToolCall: (call) => {
        if (call.stepId) toolStepIds.push(call.stepId)
      },
      onArtifact: (artifact) => {
        artifacts.push(artifact)
      },
      onDone: (payload) => {
        done = payload.reason
      },
    })

    expect([...planIds]).toHaveLength(5)
    expect(toolStepIds).toHaveLength(2)
    expect(toolStepIds.every((id) => planIds.has(id))).toBe(true)
    expect([...stepIds].every((id) => planIds.has(id))).toBe(true)
    expect(artifacts).toHaveLength(1)
    expect(artifacts[0]).toMatchObject({
      name: '7_day_early_sleep_plan.pdf',
      url: '/demo/7_day_early_sleep_plan.pdf',
      size: 3_390,
    })
    expect(done).toBe('completed')
  })

  it('stops a running task without emitting onDone', async () => {
    const adapter = fastAdapter()
    let done = false
    const run = adapter.sendManus(request, {
      onDone: () => {
        done = true
      },
    })

    adapter.stop()
    await run

    expect(done).toBe(false)
  })
})
