import { describe, expect, it } from 'vitest'
import { parseChatState } from './chatPersistence'

describe('parseChatState legacy artifact backfill', () => {
  it('adds the generated PDF from saved raw Manus steps without changing channel status', () => {
    const raw = JSON.stringify({
      version: 2,
      mode: 'manus',
      activeSessionId: 's1',
      lastSessionByMode: { normal: null, manus: 's1' },
      drafts: { normal: '', manus: '' },
      sessions: [
        {
          id: 's1',
          mode: 'manus',
          title: '早睡计划',
          createdAt: 1,
          updatedAt: 2,
          messages: [
            {
              id: 'm1',
              role: 'assistant',
              content: '已完成',
              mode: 'manus',
              status: 'completed',
              createdAt: 1,
              updatedAt: 2,
              mission: {
                goal: '帮我生成一份 7 天早睡重启计划',
                status: 'completed',
                plan: [],
                steps: [],
                tools: [],
                artifacts: [],
                rawSteps: [
                  {
                    id: 'legacy-step-2',
                    index: 2,
                    text: '工具 generatePDF 返回的结果："PDF generated successfully to: E:\\code\\idea_code\\ai\\ai-sun-agent\\tmp\\pdf\\7_day_sleep_restart_plan.pdf"',
                  },
                ],
                transport: 'legacy',
                structured: false,
              },
            },
          ],
        },
      ],
    })

    const state = parseChatState(raw)
    const mission = state.sessions[0]?.messages[0]?.mission

    expect(mission?.structured).toBe(false)
    expect(mission?.rawSteps).toHaveLength(1)
    expect(mission?.artifacts).toEqual([
      {
        id: 'legacy-pdf-7_day_sleep_restart_plan.pdf',
        name: '7_day_sleep_restart_plan.pdf',
        type: 'pdf',
        mime: 'application/pdf',
        url: '/api/ai/files/pdf/7_day_sleep_restart_plan.pdf',
        source: 'tool',
      },
    ])
  })
})
