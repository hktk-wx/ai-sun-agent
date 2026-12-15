<script setup lang="ts">
import type { Component } from 'vue'
import { computed, ref } from 'vue'
import {
  Braces,
  CalendarDays,
  ChevronRight,
  Leaf,
  MessageCircle,
  Plus,
  Route,
  Settings,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-vue-next'
import { useChatStore } from '@/stores/chat'
import { usePreferencesStore } from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useMediaQuery } from '@/composables/useMediaQuery'
import type { AgentMode, ChatSession } from '@/types/chat'
import {
  SESSION_GROUP_LABEL,
  formatSessionTime,
  modeDescription,
  modeLabel,
  sessionGroup,
} from '@/utils/labels'
import type { SessionGroup } from '@/utils/labels'

const chat = useChatStore()
const ui = useUiStore()
const preferences = usePreferencesStore()
const isMobile = useMediaQuery('(max-width: 960px)')
const sidebar = ref<HTMLElement | null>(null)

useFocusTrap(sidebar, () => isMobile.value && ui.sidebarOpen)

const groupedSessions = computed(() => {
  const groups = new Map<SessionGroup, ChatSession[]>()
  for (const session of [...chat.sessions].sort((a, b) => b.updatedAt - a.updatedAt)) {
    const group = sessionGroup(session.updatedAt)
    const list = groups.get(group)
    if (list) list.push(session)
    else groups.set(group, [session])
  }
  return (['today', 'week', 'earlier'] as const)
    .filter((group) => groups.has(group))
    .map((group) => ({
      key: group,
      label: SESSION_GROUP_LABEL[group],
      sessions: groups.get(group) ?? [],
    }))
})

const chipTitle = computed(() =>
  preferences.demoEnabled ? '示例数据 · 非真实会话' : '本地会话 · 保存在浏览器',
)

function iconFor(session: ChatSession): Component {
  if (session.mode === 'manus') return Sparkles
  if (/烟|习惯|坚持/.test(session.title)) return Leaf
  if (/复盘|周|计划/.test(session.title)) return CalendarDays
  if (/跑|启动|行动/.test(session.title)) return Route
  return MessageCircle
}

function switchMode(next: AgentMode): void {
  if (chat.mode === next) return
  chat.setMode(next)
  if (isMobile.value) ui.setSidebar(false)
}

function startNew(): void {
  chat.startNewChat()
  if (isMobile.value) ui.setSidebar(false)
}

function openSession(id: string): void {
  chat.selectSession(id)
  if (isMobile.value) ui.setSidebar(false)
}

async function removeSession(session: ChatSession): Promise<void> {
  const confirmed = await ui.askConfirm({
    title: '删除这条会话？',
    message: `「${session.title}」及其中的全部消息也会一起从本机删除，操作不可恢复。`,
    confirmLabel: '删除会话',
    cancelLabel: '保留',
    danger: true,
  })
  if (confirmed) chat.deleteSession(session.id)
}
</script>

<template>
  <aside
    id="sidebar"
    ref="sidebar"
    class="sidebar"
    aria-label="会话导航"
    :inert="isMobile && !ui.sidebarOpen ? true : undefined"
  >
    <div class="brand">
      <button class="brand__mark" type="button" aria-label="回到新对话" @click="startNew">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <defs>
            <linearGradient
              id="brandSun"
              x1="8"
              y1="8"
              x2="32"
              y2="34"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="#F59E0B" />
              <stop offset="1" stop-color="#F97316" />
            </linearGradient>
          </defs>
          <path
            d="M20 7v4M9 12.5l2.8 2.8M31 12.5l-2.8 2.8M5 29h30"
            fill="none"
            stroke="url(#brandSun)"
            stroke-width="2.2"
            stroke-linecap="round"
            opacity=".8"
          />
          <path
            d="M11 29a9 9 0 0 1 18 0"
            fill="none"
            stroke="url(#brandSun)"
            stroke-width="2.6"
            stroke-linecap="round"
          />
          <path d="M15 29a5 5 0 0 1 10 0" fill="url(#brandSun)" />
        </svg>
      </button>
      <div class="brand__text">
        <span class="brand__name">SUN</span>
        <span class="brand__sub">AI 自律教练</span>
      </div>
      <span class="brand__badge">2.0</span>
    </div>

    <button class="new-chat" type="button" @click="startNew">
      <Plus class="ico" :size="16" aria-hidden="true" />
      <span>新对话</span>
    </button>

    <div class="mode-switch" role="group" aria-label="Agent 模式">
      <span class="mode-thumb" aria-hidden="true"></span>
      <button
        class="mode-btn"
        type="button"
        :aria-pressed="chat.mode === 'normal'"
        @click="switchMode('normal')"
      >
        <Sun class="ico" :size="14" aria-hidden="true" />
        <span>普通 Agent</span>
      </button>
      <button
        class="mode-btn"
        type="button"
        :aria-pressed="chat.mode === 'manus'"
        @click="switchMode('manus')"
      >
        <Sparkles class="ico" :size="14" aria-hidden="true" />
        <span>Manus</span>
      </button>
    </div>
    <p class="mode-hint">{{ modeDescription(chat.mode) }}</p>

    <nav class="session-nav" aria-label="会话列表">
      <div v-for="group in groupedSessions" :key="group.key" class="session-group">
        <div class="group-label">{{ group.label }}</div>
        <div v-for="session in group.sessions" :key="session.id" class="session-row">
          <button
            class="session"
            :class="{ 'is-active': chat.activeSessionId === session.id, 'is-manus': session.mode === 'manus' }"
            type="button"
            :aria-current="chat.activeSessionId === session.id ? 'true' : undefined"
            @click="openSession(session.id)"
          >
            <span class="session__icon">
              <component :is="iconFor(session)" :size="14" aria-hidden="true" />
            </span>
            <span class="session__body">
              <span class="session__title">{{ session.title }}</span>
              <span class="session__meta">
                <span v-if="session.mode === 'manus'" class="mini-badge">MANUS</span>
                <span v-if="session.mode === 'manus'">·</span>
                <span v-else>{{ modeLabel(session.mode) }} ·</span>
                <span>{{ formatSessionTime(session.updatedAt) }}</span>
              </span>
            </span>
          </button>
          <button
            class="session__delete"
            type="button"
            :aria-label="`删除会话：${session.title}`"
            @click="removeSession(session)"
          >
            <Trash2 :size="14" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p v-if="groupedSessions.length === 0" class="session-empty">
        还没有会话。<br />从一句「今天想先做哪一小步」开始吧。
      </p>
    </nav>

    <div class="sidebar__footer">
      <button class="side-link" type="button" @click="ui.openSheet('prompt')">
        <Braces class="ico" :size="15" aria-hidden="true" />
        <span>生成提示词</span>
        <ChevronRight class="ico side-link__chev" :size="12" aria-hidden="true" />
      </button>
      <button class="side-link" type="button" @click="ui.openSheet('preferences')">
        <Settings class="ico" :size="15" aria-hidden="true" />
        <span>偏好设置</span>
      </button>
      <div class="user-chip">
        <span class="user-chip__avatar">S</span>
        <span class="user-chip__text">
          <strong>{{ preferences.demoEnabled ? '示例数据' : '本地会话' }}</strong>
          <span>{{ chipTitle }}</span>
        </span>
        <span class="user-chip__online" aria-hidden="true"></span>
      </div>
    </div>
  </aside>
</template>
