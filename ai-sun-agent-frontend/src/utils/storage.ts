export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 忽略隐私模式 / 配额溢出导致的写入失败
  }
}
