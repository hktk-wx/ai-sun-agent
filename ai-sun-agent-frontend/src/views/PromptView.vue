<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePromptsStore } from '@/stores/prompts'

const store = usePromptsStore()
const active = ref('normal')
const copiedId = ref<string | null>(null)

const tabs = [
  { id: 'normal', label: '普通 Agent', hint: 'SunApp.SYSTEM_PROMPT' },
  { id: 'manus', label: 'Manus 系统提示词', hint: 'WxManus.systemPrompt' },
  { id: 'next', label: 'Manus 下一步提示词', hint: 'WxManus.NEXT_STEP_PROMPT' },
]

const current = computed(() => store.prompts[active.value])

function copy(): void {
  const content = current.value?.content ?? ''
  navigator.clipboard?.writeText(content)
  copiedId.value = active.value
  setTimeout(() => {
    if (copiedId.value === active.value) copiedId.value = null
  }, 1500)
}
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
      <div>
        <h1 class="text-sm font-semibold text-slate-700">提示词管理</h1>
        <p class="text-xs text-slate-400">在此编辑三份提示词，修改保存在浏览器本地（localStorage）。</p>
      </div>
      <div class="flex items-center gap-2">
        <button
          class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition hover:bg-slate-50"
          @click="store.resetAll()"
        >
          全部恢复默认
        </button>
      </div>
    </header>

    <div class="flex-1 overflow-y-auto p-6">
      <div class="mx-auto max-w-4xl">
        <!-- 标签页 -->
        <div class="flex gap-1 rounded-xl bg-slate-100 p-1">
          <button
            v-for="t in tabs"
            :key="t.id"
            class="flex-1 rounded-lg px-3 py-2 text-sm font-medium transition"
            :class="active === t.id ? 'bg-white text-slate-800 shadow' : 'text-slate-500 hover:text-slate-700'"
            @click="active = t.id"
          >
            {{ t.label }}
          </button>
        </div>

        <!-- 编辑区 -->
        <div v-if="current" class="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div class="mb-3 flex items-center justify-between">
            <div class="text-xs text-slate-400">
              接入位置：<code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-indigo-600">{{ current.hint }}</code>
            </div>
            <div class="flex items-center gap-2">
              <button
                class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition hover:bg-slate-50"
                @click="store.reset(active)"
              >
                恢复默认
              </button>
              <button
                class="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                @click="copy"
              >
                {{ copiedId === active ? '已复制 ✓' : '复制' }}
              </button>
            </div>
          </div>
          <textarea
            v-model="current.content"
            class="h-[60vh] w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm leading-relaxed outline-none focus:border-indigo-300"
            spellcheck="false"
          />
        </div>
      </div>
    </div>
  </div>
</template>
