<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useChatStore } from '@/stores/chat'
import { useSettingsStore } from '@/stores/settings'
import ChatMessage from '@/components/ChatMessage.vue'
import ChatInput from '@/components/ChatInput.vue'

const chat = useChatStore()
const settings = useSettingsStore()

const scrollEl = ref<HTMLElement | null>(null)
const messages = computed(() => chat.activeSession?.messages ?? [])

function scrollToBottom(): void {
  void nextTick(() => {
    scrollEl.value?.scrollTo({ top: scrollEl.value.scrollHeight, behavior: 'smooth' })
  })
}

watch(
  () => chat.activeSession?.messages,
  () => scrollToBottom(),
  { deep: true },
)

function send(text: string): void {
  chat.send(text)
}

const suggestions = ['我想培养早睡的习惯', '帮我做一个戒烟计划', '最近总是拖延，怎么办']
const manusSuggestions = ['帮我调研并写一份早睡微习惯计划', '搜索自律相关的 3 个技巧并整理成清单']
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- 顶栏 -->
    <header class="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
      <div class="flex min-w-0 items-center gap-3">
        <h1 class="truncate text-sm font-semibold text-slate-700">{{ chat.activeSession?.title || '对话' }}</h1>
        <span
          class="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium"
          :class="chat.mode === 'manus' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'"
        >
          {{ chat.mode === 'manus' ? 'Manus 自主智能体' : '普通 Agent' }}
        </span>
      </div>
      <div class="flex items-center gap-2 text-xs text-slate-400">
        <span>{{ settings.model }}</span>
        <span v-if="settings.demoMode" class="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">演示模式</span>
      </div>
    </header>

    <!-- 消息区 -->
    <div ref="scrollEl" class="flex-1 overflow-y-auto">
      <div v-if="!messages.length" class="flex h-full flex-col items-center justify-center px-6">
        <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-2xl text-white">☀</div>
        <h2 class="text-lg font-semibold text-slate-700">
          {{ chat.mode === 'manus' ? 'Manus 自主智能体' : '普通 Agent' }}
        </h2>
        <p class="mt-1 max-w-md text-center text-sm text-slate-400">
          {{ chat.mode === 'manus' ? '多工具自主规划与执行，实时展示每一步推理与工具调用结果。' : '温暖的对话式自律教练，帮你制定微习惯、打卡复盘、破戒后重启。' }}
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-2">
          <button
            v-for="s in (chat.mode === 'manus' ? manusSuggestions : suggestions)"
            :key="s"
            class="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
            @click="send(s)"
          >
            {{ s }}
          </button>
        </div>
        <p v-if="settings.demoMode" class="mt-6 text-xs text-amber-600">当前为演示模式，回复为模拟数据。</p>
      </div>

      <div v-else class="mx-auto max-w-3xl space-y-6 px-6 py-6">
        <ChatMessage v-for="m in messages" :key="m.id" :message="m" />
      </div>
    </div>

    <ChatInput :busy="chat.busy" @send="send" />
  </div>
</template>
