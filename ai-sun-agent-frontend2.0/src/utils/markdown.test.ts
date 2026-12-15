import { describe, expect, it } from 'vitest'
import { extractCodeForCopy, renderMarkdown } from './markdown'

function renderToElement(source: string): HTMLDivElement {
  const host = document.createElement('div')
  host.innerHTML = renderMarkdown(source)
  return host
}

describe('renderMarkdown', () => {
  it('renders fenced code with a copy button and escapes the code body', () => {
    const host = renderToElement('```ts\nconst a = 1 < 2\n```')
    const button = host.querySelector<HTMLButtonElement>('[data-copy-code]')
    const code = host.querySelector('pre code')

    expect(host.querySelector('.md-code__lang')?.textContent).toBe('ts')
    expect(button).not.toBeNull()
    expect(code?.textContent).toBe('const a = 1 < 2\n')
    expect(extractCodeForCopy(button)).toBe('const a = 1 < 2\n')
    expect(extractCodeForCopy(host)).toBeNull()
    expect(extractCodeForCopy(null)).toBeNull()
  })

  it('falls back to the text language for unusual fence info strings', () => {
    const host = renderToElement('```js"><img src=x onerror=alert(1)>\ncode\n```')

    expect(host.querySelector('.md-code__lang')?.textContent).toBe('text')
    expect(host.querySelector('img')).toBeNull()
  })

  it('removes scripts and javascript links, and opens external links safely', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\n[bad](javascript:alert(1))\n\n[good](https://example.com)',
    )
    const host = document.createElement('div')
    host.innerHTML = html
    const good = host.querySelector<HTMLAnchorElement>('a[href="https://example.com"]')

    expect(host.querySelector('script')).toBeNull()
    expect(host.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(host.querySelector('a[href^="data:"]')).toBeNull()
    // 非法链接会被 markdown-it 降级为普通文本，不会生成可点击的锚点。
    expect(html).toContain('[bad](javascript:alert(1))')
    expect(good?.getAttribute('target')).toBe('_blank')
    expect(good?.getAttribute('rel')).toContain('noopener')
    expect(good?.getAttribute('rel')).toContain('noreferrer')
  })
})
