import DOMPurify from 'dompurify'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  typographer: false,
})

function safeLanguage(info: string): string {
  const first = info.trim().split(/\s+/)[0] ?? ''
  return /^[a-zA-Z0-9+#._-]{1,24}$/.test(first) ? first.toLowerCase() : 'text'
}

md.renderer.rules.fence = (tokens, idx): string => {
  const token = tokens[idx]
  if (!token) return ''
  const lang = safeLanguage(token.info)
  const code = md.utils.escapeHtml(token.content)
  return [
    '<div class="md-code">',
    '<div class="md-code__bar">',
    `<span class="md-code__lang">${lang}</span>`,
    `<button type="button" class="md-code__copy" data-copy-code aria-label="复制 ${lang} 代码">复制</button>`,
    '</div>',
    `<pre><code class="language-${lang}">${code}</code></pre>`,
    '</div>',
  ].join('')
}

md.renderer.rules.link_open = (tokens, idx, options, _env, self): string => {
  const token = tokens[idx]
  if (token) {
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener noreferrer nofollow')
  }
  return self.renderToken(tokens, idx, options)
}

/**
 * 模型输出 → 安全 HTML。
 * markdown-it 关闭原始 HTML，再由 DOMPurify 二次清洗；只额外放行只读展示所需的属性。
 */
export function renderMarkdown(source: string): string {
  if (!source) return ''
  const html = md.render(source)
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target', 'rel', 'data-copy-code', 'aria-label'],
    FORBID_TAGS: ['style', 'form', 'input', 'textarea', 'select', 'iframe', 'object', 'embed'],
  })
}

export function extractCodeForCopy(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null
  const button = target.closest('[data-copy-code]')
  if (!button) return null
  const code = button.closest('.md-code')?.querySelector('code')
  return code?.textContent ?? null
}
