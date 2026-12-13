import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import type { ChatMessage, ManusStep, Mode, Session } from '@/types'
import { uid } from '@/utils/id'
import { load, save } from '@/utils/storage'
import { streamNormal, streamManus, type StreamHandle } from '@/api/chat'
import { demoManus, demoNormal } from '@/api/demo'
import { useSettingsStore } from './settings'

/** 解析后端 SSE 的原始步骤字符串，如 "Step 1: 工具 WebSearchTool 返回的结果：..." */
export function parseStep(raw: string, fallbackNumber: number): ManusStep {
  const m = raw.match(/^Step\s+(\d+):?\s*(.*)$/s)
  const n = m ? Number(m[1]) : fallbackNumber
  const body = m ? m[2] : raw

  let kind: ManusStep['kind'] = 'plain'
  let toolName: string | undefined
  let toolResult: string | undefined

  if (body.includes('思考完成')) {
    kind = 'think'
  } else if (/步骤执行失败|执行错误|^错误\s*[:：]/.test(body)) {
    kind = 'error'
  } else {
    const tm = body.match(/^工具\s+(.+?)\s+返回的结果\s*[:：]\s*(.*)$/s)
    if (tm) {
      kind = 'tool'
      toolName = tm[1].trim()
      toolResult = tm[2].trim()
    }
  }

  return { id: uid('st_'), stepNumber: n, raw, kind, toolName, toolResult }
}

/** 从 FileOperationTool 的 writeFile 结果里提取文件名（取最后一个路径段） */
export function extractFileName(toolResult: string | undefined): string | null {
  if (!toolResult || !toolResult.includes('File written successfully')) return null
  const m = toolResult.match(/[^\\/]+$/)
  if (!m) return null
  // 去掉首尾引号（框架 JSON 序列化 / 模型可能在文件名上包了引号）
  const name = m[0].trim().replace(/^["'“”「」]+|["'“”「」]+$/g, '')
  return name.length > 0 && name.length < 200 ? name : null
}

export const useChatStore = defineStore('chat', () => {
  const settings = useSettingsStore()

  const mode = ref<Mode>((load('chat-mode', 'normal') as Mode) || 'normal')
  const sessions = ref<Session[]>(load('sessions', []))
  const activeId = ref<string | null>(load('activeId', null))
  const busy = ref(false)

  const activeSession = computed(() => sessions.value.find((s) => s.id === activeId.value) ?? null)

  function createSession(m: Mode): Session {
    return {
      id: uid('s_'),
      title: m === 'manus' ? 'Manus 自主任务' : '新对话',
      mode: m,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
    }
  }

  function ensureActive(): void {
    if (!activeSession.value) {
      const s = createSession(mode.value)
      sessions.value.unshift(s)
      activeId.value = s.id
    }
  }

  function switchMode(m: Mode): void {
    mode.value = m
    const existing = sessions.value
      .filter((s) => s.mode === m)
      .sort((a, b) => b.updatedAt - a.updatedAt)[0]
    if (existing) {
      activeId.value = existing.id
    } else {
      const s = createSession(m)
      sessions.value.unshift(s)
      activeId.value = s.id
    }
  }

  function newChat(): void {
    const s = createSession(mode.value)
    sessions.value.unshift(s)
    activeId.value = s.id
  }

  function selectSession(id: string): void {
    activeId.value = id
  }

  function removeSession(id: string): void {
    sessions.value = sessions.value.filter((s) => s.id !== id)
    if (activeId.value === id) {
      const next = sessions.value[0]
      if (next) {
        activeId.value = next.id
      } else {
        const s = createSession(mode.value)
        sessions.value.unshift(s)
        activeId.value = s.id
      }
    }
  }

  let activeStream: StreamHandle | null = null

  async function send(text: string): Promise<void> {
    const s = activeSession.value
    const trimmed = text.trim()
    if (!s || busy.value || !trimmed) return

    s.messages.push({ id: uid('m_'), role: 'user', content: trimmed })
    if (s.messages.filter((m) => m.role === 'user').length === 1) {
      s.title = trimmed.length > 18 ? trimmed.slice(0, 18) + '…' : trimmed
    }
    s.updatedAt = Date.now()

    const assistant = reactive<ChatMessage>({
      id: uid('m_'),
      role: 'assistant',
      content: '',
      steps: s.mode === 'manus' ? [] : undefined,
      files: s.mode === 'manus' ? [] : undefined,
      status: 'streaming',
    })
    s.messages.push(assistant)
    busy.value = true

    try {
      if (settings.demoMode) {
        if (s.mode === 'manus') await demoManus(trimmed, assistant)
        else await demoNormal(trimmed, assistant)
      } else if (s.mode === 'manus') {
        await new Promise<void>((resolve, reject) => {
          let stepIdx = 0
          activeStream = streamManus(trimmed, settings.apiBase, {
            onData: (data, event) => {
              if (event === 'final') {
                assistant.content = data
                return
              }
              stepIdx++
              let step: ManusStep
              if (event === 'thought') {
                step = { id: uid('st_'), stepNumber: stepIdx, raw: data, kind: 'think' }
              } else if (event === 'tool_call') {
                step = { id: uid('st_'), stepNumber: stepIdx, raw: data, kind: 'tool' }
              } else if (event === 'tool_result') {
                step = { id: uid('st_'), stepNumber: stepIdx, raw: data, kind: 'result' }
              } else {
                step = parseStep(data, stepIdx)
              }
              assistant.steps!.push(step)
              // 收集 FileOperationTool 写入的文件名，用于「生成的文件」卡片
              if (step.toolName === 'writeFile' || step.toolName === 'FileOperationTool') {
                const name = extractFileName(step.toolResult)
                if (name && !assistant.files!.includes(name)) {
                  assistant.files!.push(name)
                }
              }
            },
            onDone: () => resolve(),
            onError: (err) => reject(new Error(err)),
          })
        })
      } else {
        await new Promise<void>((resolve, reject) => {
          activeStream = streamNormal(trimmed, s.id, settings.apiBase, {
            onData: (data) => {
              assistant.content += data
            },
            onDone: () => resolve(),
            onError: (err) => reject(new Error(err)),
          })
        })
      }
      assistant.status = 'done'
    } catch (e) {
      assistant.status = 'error'
      assistant.error = e instanceof Error ? e.message : String(e)
    } finally {
      busy.value = false
      activeStream = null
    }
  }

  function cancel(): void {
    if (activeStream) {
      activeStream.close()
      activeStream = null
      busy.value = false
    }
  }

  watch(
    [sessions, activeId, mode],
    () => {
      save('sessions', sessions.value)
      save('activeId', activeId.value)
      save('chat-mode', mode.value)
    },
    { deep: true },
  )

  ensureActive()

  return {
    mode,
    sessions,
    activeId,
    activeSession,
    busy,
    switchMode,
    newChat,
    selectSession,
    removeSession,
    send,
    cancel,
  }
})
