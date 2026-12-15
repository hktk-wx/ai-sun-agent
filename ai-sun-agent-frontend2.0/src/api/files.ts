import { apiUrl } from './config'

/** 既有后端文件列表，返回文件名数组。页面不会把它自动当作某个任务的产物。 */
export async function listFiles(signal?: AbortSignal): Promise<string[]> {
  const response = await fetch(apiUrl('/ai/files'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data: unknown = await response.json()
  if (!Array.isArray(data)) return []
  return data.filter((item): item is string => typeof item === 'string')
}

export function fileUrl(fileName: string): string {
  return apiUrl(`/ai/files/${encodeURIComponent(fileName)}`)
}
