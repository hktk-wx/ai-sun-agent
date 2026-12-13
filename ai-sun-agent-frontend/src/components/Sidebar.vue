<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useChatStore } from '@/stores/chat'
import { useSettingsStore } from '@/stores/settings'

const chat = useChatStore()
const settings = useSettingsStore()
const route = useRoute()

const navItems = [
  { name: 'chat', path: '/', label: '对话', icon: '💬' },
  { name: 'prompts', path: '/prompts', label: '提示词', icon: '📝' },
  { name: 'settings', path: '/settings', label: '设置', icon: '⚙️' },
]

const sortedSessions = computed(() =>
  [...chat.sessions].sort((a, b) => b.updatedAt - a.updatedAt),
)

function onSelectSession(id: string) {
  chat.selectSession(id)
}

function onDeleteSession(id: string) {
  chat.removeSession(id)
}
</script>

<template>
  <aside class="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
    <!-- Logo -->
    <div class="flex items-center gap-2 px-5 py-4">
      <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">☀</div>
      <div>
        <div class="text-sm font-semibold text-slate-800">AI Sun Agent</div>
        <div class="text-xs text-slate-400">自律陪伴 · 超级智能体</div>
      </div>
    </div>

    <!-- 模式切换 -->
    <div class="px-4">
      <div class="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        <button
          class="rounded-lg px-2 py-1.5 text-xs font-medium transition"
          :class="chat.mode === 'normal' ? 'bg-white text-slate-800 shadow' : 'text-slate-500 hover:text-slate-700'"
          @click="chat.switchMode('normal')"
        >
          普通 Agent
        </button>
        <button
          class="rounded-lg px-2 py-1.5 text-xs font-medium transition"
          :class="chat.mode === 'manus' ? 'bg-white text-slate-800 shadow' : 'text-slate-500 hover:text-slate-700'"
          @click="chat.switchMode('manus')"
        >
          Manus
        </button>
      </div>
    </div>

    <!-- 新建对话 -->
    <div class="px-4 pt-3">
      <router-link
        to="/"
        class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        @click="chat.newChat()"
      >
        <span class="text-lg leading-none">+</span> 新建对话
      </router-link>
    </div>

    <!-- 会话列表 -->
    <div class="mt-4 flex-1 overflow-y-auto px-3">
      <div class="px-2 pb-1 text-xs font-medium uppercase tracking-wide text-slate-400">会话</div>
      <div v-if="!sortedSessions.length" class="px-2 py-6 text-center text-xs text-slate-400">暂无会话</div>
      <div
        v-for="s in sortedSessions"
        :key="s.id"
        class="group mb-1 flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm transition"
        :class="s.id === chat.activeId ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'"
        @click="onSelectSession(s.id)"
      >
        <span class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium" :class="s.mode === 'manus' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'">
          {{ s.mode === 'manus' ? 'M' : 'A' }}
        </span>
        <span class="min-w-0 flex-1 truncate">{{ s.title }}</span>
        <button
          class="hidden shrink-0 text-slate-400 hover:text-rose-500 group-hover:block"
          title="删除会话"
          @click.stop="onDeleteSession(s.id)"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- 导航 + 演示提示 -->
    <div class="border-t border-slate-200 p-3">
      <nav class="space-y-1">
        <router-link
          v-for="item in navItems"
          :key="item.name"
          :to="item.path"
          class="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition"
          :class="route.name === item.name ? 'bg-slate-100 font-medium text-slate-800' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'"
        >
          <span>{{ item.icon }}</span> {{ item.label }}
        </router-link>
      </nav>
      <div v-if="settings.demoMode" class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
        演示模式已开启，回复为模拟数据
      </div>
    </div>
  </aside>
</template>
