function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function inline(s: string): string {
  return s
    .replace(/`([^`]+)`/g, (_m, c: string) => `<code>${c}</code>`)
    .replace(/\*\*([^*]+)\*\*/g, (_m, c: string) => `<strong>${c}</strong>`)
    .replace(/(^|[^*])\*([^*\n]+)\*/g, (_m, p: string, c: string) => `${p}<em>${c}</em>`)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (_m, t: string, u: string) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`)
}

export function renderMarkdown(src: string): string {
  const lines = src.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let listType: 'ul' | 'ol' | null = null
  let inFence = false
  let fenceBuf: string[] = []

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`)
      listType = null
    }
  }

  for (const raw of lines) {
    if (inFence) {
      if (/^\s*```/.test(raw)) {
        out.push(`<pre><code>${escapeHtml(fenceBuf.join('\n'))}</code></pre>`)
        fenceBuf = []
        inFence = false
      } else {
        fenceBuf.push(raw)
      }
      continue
    }

    if (/^\s*```/.test(raw)) {
      closeList()
      inFence = true
      continue
    }
    if (/^\s*$/.test(raw)) {
      closeList()
      continue
    }

    const h = raw.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      closeList()
      const lv = h[1].length
      out.push(`<h${lv}>${inline(h[2])}</h${lv}>`)
      continue
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(raw)) {
      closeList()
      out.push('<hr/>')
      continue
    }
    if (/^\s*>\s?/.test(raw)) {
      closeList()
      out.push(`<blockquote>${inline(raw.replace(/^\s*>\s?/, ''))}</blockquote>`)
      continue
    }

    const ul = raw.match(/^\s*[-*+]\s+(.*)$/)
    if (ul) {
      if (listType !== 'ul') {
        closeList()
        out.push('<ul>')
        listType = 'ul'
      }
      out.push(`<li>${inline(ul[1])}</li>`)
      continue
    }
    const ol = raw.match(/^\s*\d+[.)]\s+(.*)$/)
    if (ol) {
      if (listType !== 'ol') {
        closeList()
        out.push('<ol>')
        listType = 'ol'
      }
      out.push(`<li>${inline(ol[1])}</li>`)
      continue
    }

    closeList()
    out.push(`<p>${inline(raw)}</p>`)
  }

  if (inFence) {
    out.push(`<pre><code>${escapeHtml(fenceBuf.join('\n'))}</code></pre>`)
  }
  closeList()
  return out.join('')
}
