/**
 * 生成文件查询接口
 *
 * 对应后端 FileController：
 *   GET /api/ai/files            列出文件名
 *   GET /api/ai/files/{fileName} 读取文件内容
 */

/** 清洗文件名：去首尾空白与引号（兼容历史 localStorage 里残留的带引号文件名） */
export function cleanFileName(name: string): string {
  return name.trim().replace(/^["'“”「」]+|["'“”「」]+$/g, '')
}

export async function listFiles(apiBase: string): Promise<string[]> {
  const res = await fetch(`${apiBase}/ai/files`)
  if (!res.ok) throw new Error(`列出文件失败（${res.status}）`)
  const list: string[] = await res.json()
  return list.map(cleanFileName)
}

export async function readFileContent(apiBase: string, name: string): Promise<string> {
  const res = await fetch(`${apiBase}/ai/files/${encodeURIComponent(cleanFileName(name))}`)
  if (!res.ok) throw new Error(`读取文件失败（${res.status}）`)
  return res.text()
}
