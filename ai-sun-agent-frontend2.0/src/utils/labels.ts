import type { AgentMode, PlanStatus, RunStatus, ToolRisk } from '@/types/chat'

export function modeLabel(mode: AgentMode): string {
  return mode === 'normal' ? '普通 Agent' : 'Manus'
}

export function modeEyebrow(mode: AgentMode): string {
  return mode === 'normal' ? '普通 AGENT · 教练式陪伴' : 'MANUS · MISSION CONTROL'
}

export function modeDescription(mode: AgentMode): string {
  return mode === 'normal'
    ? '随时可聊，Sun 会记得这场对话里发生的事。'
    : '任务开始后，计划、工具调用和产物会出现在任务控制台。'
}

export function runStatusLabel(status: RunStatus): string {
  switch (status) {
    case 'connecting':
      return '连接中'
    case 'streaming':
      return '执行中'
    case 'completed':
      return '已完成'
    case 'stopped':
      return '已停止'
    case 'error':
      return '出错'
    case 'idle':
    default:
      return '等待中'
  }
}

export function planStatusLabel(status: PlanStatus): string {
  switch (status) {
    case 'running':
      return '进行中'
    case 'done':
      return '已完成'
    case 'failed':
      return '失败'
    case 'skipped':
      return '已跳过'
    case 'pending':
    default:
      return '待执行'
  }
}

export function toolStatusLabel(status: 'running' | 'ok' | 'failed' | 'cancelled'): string {
  switch (status) {
    case 'running':
      return '运行中'
    case 'ok':
      return '成功'
    case 'failed':
      return '失败'
    case 'cancelled':
      return '已取消'
    default:
      return '未知'
  }
}

export function toolRiskLabel(risk: ToolRisk | undefined): string {
  switch (risk) {
    case 'write':
      return '写入'
    case 'irreversible':
      return '不可逆'
    case 'read':
      return '只读'
    default:
      return '风险未标注'
  }
}

export function formatDuration(ms: number | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return ''
  if (ms < 1000) return `${Math.round(ms)}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`
  const minutes = Math.floor(ms / 60_000)
  const seconds = Math.round((ms % 60_000) / 1000)
  return `${minutes}m ${seconds}s`
}

export function formatBytes(bytes: number | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

export function formatClock(timestamp: number): string {
  const date = new Date(timestamp)
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 侧栏时间：今天 HH:mm / 昨天 / M 月 D 日 / YYYY-MM-DD。 */
export function formatSessionTime(timestamp: number, now = Date.now()): string {
  const date = new Date(timestamp)
  const today = new Date(now)
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  if (timestamp >= startOfToday) return formatClock(timestamp)
  if (timestamp >= startOfToday - 86_400_000) return '昨天'
  if (date.getFullYear() === today.getFullYear()) return `${date.getMonth() + 1} 月 ${date.getDate()} 日`
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export type SessionGroup = 'today' | 'week' | 'earlier'

export function sessionGroup(timestamp: number, now = Date.now()): SessionGroup {
  const today = new Date(now)
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  if (timestamp >= startOfToday) return 'today'
  if (timestamp >= startOfToday - 6 * 86_400_000) return 'week'
  return 'earlier'
}

export const SESSION_GROUP_LABEL: Record<SessionGroup, string> = {
  today: '今天',
  week: '近 7 天',
  earlier: '更早',
}

export function truncate(text: string, maxLength: number): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > maxLength ? `${flat.slice(0, maxLength)}…` : flat
}
