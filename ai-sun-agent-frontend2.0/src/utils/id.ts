let fallbackCounter = 0

/** 生成带前缀的本地 id；不依赖后端。 */
export function createId(prefix: string): string {
  fallbackCounter += 1
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${fallbackCounter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  return `${prefix}_${random}`
}
