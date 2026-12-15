<script setup lang="ts">
import { computed } from 'vue'
import { Braces, Menu, MessageCircle, PanelRight } from 'lucide-vue-next'
import AnimatedTooltip from '@/components/aceternity/AnimatedTooltip.vue'
import { useChatStore } from '@/stores/chat'
import { usePreferencesStore } from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'
import { modeLabel } from '@/utils/labels'

const chat = useChatStore()
const ui = useUiStore()
const preferences = usePreferencesStore()

const title = computed(() => chat.activeSession?.title ?? '新对话')
const eyebrow = computed(() => modeLabel(chat.mode).toUpperCase())
const panelLabel = computed(() => (ui.missionOpen ? '收起任务控制台' : '打开任务控制台'))
</script>

<template>
  <header class="topbar">
    <button
      class="icon-btn topbar__menu"
      type="button"
      aria-label="打开会话列表"
      aria-controls="sidebar"
      :aria-expanded="ui.sidebarOpen"
      @click="ui.setSidebar(true)"
    >
      <Menu class="ico" :size="19" aria-hidden="true" />
    </button>

    <div class="topbar__heading">
      <span class="topbar__eyebrow">{{ eyebrow }}</span>
      <h1>{{ title }}</h1>
    </div>

    <div class="topbar__actions">
      <span v-if="preferences.demoEnabled" class="chip chip--demo">
        <span class="dot" aria-hidden="true"></span>
        示例数据
      </span>
      <span class="chip chip--tech" title="消息通过 SSE 按事件流式返回">
        <MessageCircle class="ico" :size="12" aria-hidden="true" />
        SSE 流式
      </span>
      <button class="ghost-btn" type="button" @click="ui.openSheet('prompt')">
        <Braces class="ico" :size="14" aria-hidden="true" />
        <span>提示词</span>
      </button>
      <AnimatedTooltip
        v-if="chat.mode === 'manus'"
        :label="ui.missionOpen ? '收起' : '任务控制台'"
        side="bottom"
      >
        <button
          class="icon-btn panel-toggle"
          :class="{ 'is-active': ui.missionOpen }"
          type="button"
          :aria-label="panelLabel"
          aria-controls="missionPanel"
          :aria-expanded="ui.missionOpen"
          @click="ui.toggleMission()"
        >
          <PanelRight class="ico" :size="17" aria-hidden="true" />
        </button>
      </AnimatedTooltip>
    </div>
  </header>
</template>
