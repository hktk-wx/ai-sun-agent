<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import AuroraBackground from '@/components/aceternity/AuroraBackground.vue'
import BackgroundBeams from '@/components/aceternity/BackgroundBeams.vue'
import Spotlight from '@/components/aceternity/Spotlight.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import ToastStack from '@/components/common/ToastStack.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import Topbar from '@/components/layout/Topbar.vue'
import MissionPanel from '@/components/mission/MissionPanel.vue'
import PreferencesSheet from '@/components/sheets/PreferencesSheet.vue'
import PromptSheet from '@/components/sheets/PromptSheet.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'
import ChatView from '@/views/ChatView.vue'

const chat = useChatStore()
const ui = useUiStore()
const isMobile = useMediaQuery('(max-width: 960px)')
const isNarrowPanel = useMediaQuery('(max-width: 1180px)')

const isEmpty = computed(() => chat.activeMessages.length === 0)

// 手机抽屉状态不能跨断点残留：回到桌面宽度时复位。
watch(isMobile, (mobile) => {
  if (!mobile) ui.setSidebar(false)
})

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  if (ui.activeSheet || ui.confirmState) return
  if (ui.sidebarOpen) {
    ui.setSidebar(false)
    return
  }
  if (ui.missionOpen && isNarrowPanel.value) ui.setMissionOpen(false)
}

function flushBeforeLeave(): void {
  chat.flushPersistence()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('beforeunload', flushBeforeLeave)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('beforeunload', flushBeforeLeave)
})
</script>

<template>
  <div
    class="app"
    :data-mode="chat.mode"
    :data-panel="ui.missionOpen ? 'open' : 'closed'"
    :data-sidebar="ui.sidebarOpen ? 'open' : 'closed'"
    :data-empty="isEmpty ? 'true' : 'false'"
  >
    <div class="ambient" aria-hidden="true">
      <AuroraBackground />
      <BackgroundBeams />
      <Spotlight color="#ffd166" />
    </div>

    <AppSidebar />

    <div class="workspace">
      <Topbar />
      <div class="content">
        <ChatView />
        <MissionPanel />
      </div>
    </div>

    <button
      class="scrim scrim--sidebar"
      type="button"
      tabindex="-1"
      aria-label="关闭会话列表"
      @click="ui.setSidebar(false)"
    ></button>
    <button
      class="scrim scrim--panel"
      type="button"
      tabindex="-1"
      aria-label="关闭任务控制台"
      @click="ui.setMissionOpen(false)"
    ></button>

    <PromptSheet />
    <PreferencesSheet />
    <ConfirmDialog />
    <ToastStack />
  </div>
</template>
