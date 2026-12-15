import { describe, expect, it } from 'vitest'
import { detectLegacyArtifacts } from './legacyArtifacts'

describe('detectLegacyArtifacts', () => {
  it('recognises a generated PDF from a legacy Manus tool result', () => {
    const line =
      '工具 generatePDF 返回的结果："PDF generated successfully to: E:\\code\\idea_code\\ai\\ai-sun-agent\\tmp\\pdf\\7_day_sleep_restart_plan.pdf"'

    expect(detectLegacyArtifacts(line)).toEqual([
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

  it('recognises a written markdown file and encodes its name', () => {
    const line =
      '工具 writeFile 返回的结果："File written successfully to: E:\\code\\idea_code\\ai\\ai-sun-agent\\tmp\\file\\早睡 计划.md"'

    expect(detectLegacyArtifacts(line)).toEqual([
      {
        id: 'legacy-file-早睡 计划.md',
        name: '早睡 计划.md',
        type: 'md',
        mime: 'text/markdown',
        url: '/api/ai/files/file/%E6%97%A9%E7%9D%A1%20%E8%AE%A1%E5%88%92.md',
        source: 'tool',
      },
    ])
  })

  it('ignores ordinary step text and error results', () => {
    expect(detectLegacyArtifacts('工具 writeFile 返回的结果："Error writing to file: permission denied"')).toEqual([])
    expect(detectLegacyArtifacts('Step 2: 整理计划')).toEqual([])
  })
})
