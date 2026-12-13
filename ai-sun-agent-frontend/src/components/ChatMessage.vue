<script setup lang="ts">
import { computed, reactive } from 'vue'
import type { ChatMessage } from '@/types'
import { renderMarkdown } from '@/utils/markdown'
import { useSettingsStore } from '@/stores/settings'
import { readFileContent, cleanFileName } from '@/api/files'

const props = defineProps<{ message: ChatMessage }>()
const settings = useSettingsStore()

const html = computed(() => renderMarkdown(props.message.content))
const files = computed(() => props.message.files ?? [])

const stepKindLabel: Record<string, string> = {
  think: '思考',
  tool: '工具结果',
  result: '工具结果',
  error: '异常',
  plain: '步骤',
}

interface PreviewState {
  open: boolean
  loading: boolean
  content: string
  error: string
}
const preview = reactive<Record<string, PreviewState>>({})

async function togglePreview(name: string): Promise<void> {
  if (!preview[name]) {
    preview[name] = { open: false, loading: false, content: '', error: '' }
  }
  const p = preview[name]   // 赋值后再读一次，拿到的才是响应式代理
  if (p.open) {
    p.open = false
    return
  }
  p.open = true
  if (p.content || p.loading) return
  p.loading = true
  p.error = ''
  try {
    p.content = await readFileContent(settings.apiBase, name)
  } catch (e) {
    p.error = e instanceof Error ? e.message : String(e)
  } finally {
    p.loading = false
  }
}

function download(name: string): void {
  readFileContent(settings.apiBase, name)
    .then((content) => {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = cleanFileName[name]
      a.click()
      URL.revokeObjectURL(url)
    })
    .catch((e) => {
      window.alert(e instanceof Error ? e.message : String(e))
    })
}
</script>

<template>
  <!-- 用户消息 -->
  <div v-if="message.role === 'user'" class="msg-enter flex justify-end">
    <div class="max-w-[75%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-2.5 text-white">
      {{ message.content }}
    </div>
  </div>

  <!-- 助手消息 -->
  <div v-else class="msg-enter flex gap-3">
    <div class="mt-1 flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-600">
      AI
    </div>
    <div class="min-w-0 flex-1 space-y-3">
      <!-- Manus 步骤流 -->
      <div v-if="message.steps && message.steps.length" class="space-y-2">
        <div
          v-for="step in message.steps"
          :key="step.id"
          class="rounded-xl border border-slate-200 bg-white p-3 text-sm"
        >
          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-400">#{{ step.stepNumber }}</span>
            <span class="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-500">
              {{ stepKindLabel[step.kind] ?? '步骤' }}
            </span>
            <span v-if="step.toolName" class="truncate font-mono text-xs text-indigo-600">{{ step.toolName }}</span>
          </div>
          <p v-if="step.toolResult" class="mt-1.5 whitespace-pre-wrap text-slate-600">{{ step.toolResult }}</p>
          <p v-else-if="step.kind === 'think'" class="mt-1.5 text-slate-500">已完成思考，无需调用工具。</p>
          <p v-else-if="step.kind === 'error'" class="mt-1.5 text-rose-600">{{ step.raw }}</p>
          <p v-else class="mt-1.5 whitespace-pre-wrap text-slate-600">{{ step.raw }}</p>
        </div>
      </div>

      <!-- 生成的文件 -->
      <div v-if="files.length" class="space-y-2">
        <div class="text-xs font-medium text-slate-400">生成的文件</div>
        <div
          v-for="name in files"
          :key="name"
          class="rounded-xl border border-slate-200 bg-white p-3 text-sm"
        >
          <div class="flex items-center gap-2">
            <span class="text-base">📄</span>
            <span class="min-w-0 flex-1 truncate font-mono text-xs text-slate-700">{{ cleanFileName(name) }}</span>
            <button
              class="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition hover:bg-slate-50"
              @click="togglePreview(name)"
            >
              {{ preview[name]?.open ? '收起' : '查看' }}
            </button>
            <button
              class="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-700"
              @click="download(name)"
            >
              下载
            </button>
          </div>
          <div v-if="preview[name]?.open" class="mt-2">
            <div v-if="preview[name]?.loading" class="text-xs text-slate-400">加载中…</div>
            <div v-else-if="preview[name]?.error" class="text-xs text-rose-600">{{ preview[name]?.error }}</div>
            <pre v-else class="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-xs text-slate-700">{{ preview[name]?.content }}</pre>
          </div>
        </div>
      </div>

      <!-- 正文（Markdown） -->
      <div
        v-if="message.content"
        class="md-body rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-slate-700"
        v-html="html"
      />

      <!-- 流式指示 -->
      <div v-if="message.status === 'streaming'" class="flex items-center gap-1.5 text-xs text-slate-400">
        <span class="dot">●</span><span class="dot">●</span><span class="dot">●</span>
        <span>{{ message.steps && message.steps.length ? '正在执行…' : '正在思考…' }}</span>
      </div>

      <!-- 错误 -->
      <div v-if="message.status === 'error'" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
        {{ message.error }}
      </div>
    </div>
  </div>
</template>
