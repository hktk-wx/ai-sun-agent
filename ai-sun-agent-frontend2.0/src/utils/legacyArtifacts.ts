import type { Artifact } from '@/types/chat'
import { apiUrl } from '@/api/config'

/**
 * 旧 Manus 接口只返回 "Step N: 工具 xxx 返回的结果：..." 纯文本。
 * 这里只识别工具结果里明确写出的本机生成路径，不根据文件名猜测产物。
 */
interface LegacyArtifactRule {
  pattern: RegExp
  dir: 'pdf' | 'file' | 'download'
  fallbackType: string
}

const RULES: LegacyArtifactRule[] = [
  {
    pattern: /PDF generated successfully to:\s*([^\r\n"”]+)/i,
    dir: 'pdf',
    fallbackType: 'pdf',
  },
  {
    pattern: /File written successfully to:\s*([^\r\n"”]+)/i,
    dir: 'file',
    fallbackType: 'file',
  },
  {
    pattern: /Resource downloaded successfully to:\s*([^\r\n"”]+)/i,
    dir: 'download',
    fallbackType: 'file',
  },
]

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  if (dot <= 0 || dot === name.length - 1) return ''
  return name.slice(dot + 1).toLowerCase()
}

function mimeOf(name: string): string {
  switch (extensionOf(name)) {
    case 'pdf':
      return 'application/pdf'
    case 'md':
      return 'text/markdown'
    case 'txt':
      return 'text/plain'
    case 'json':
      return 'application/json'
    case 'csv':
      return 'text/csv'
    case 'png':
      return 'image/png'
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    default:
      return 'application/octet-stream'
  }
}

function fileNameOf(path: string): string {
  const parts = path
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim()
    .split(/[\\/]+/)
    .filter(Boolean)
  return parts[parts.length - 1] ?? ''
}

export function detectLegacyArtifacts(text: string): Artifact[] {
  const artifacts: Artifact[] = []
  for (const rule of RULES) {
    const match = rule.pattern.exec(text)
    if (!match) continue
    const name = fileNameOf(match[1] ?? '')
    if (!name || name === '.' || name === '..') continue
    const type = extensionOf(name) || rule.fallbackType
    artifacts.push({
      id: `legacy-${rule.dir}-${name}`,
      name,
      type,
      mime: mimeOf(name),
      url: apiUrl(`/ai/files/${rule.dir}/${encodeURIComponent(name)}`),
      source: 'tool',
    })
  }
  return artifacts
}
