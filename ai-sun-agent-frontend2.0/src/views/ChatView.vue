<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ChatComposer from '@/components/chat/ChatComposer.vue'
import EmptyState from '@/components/chat/EmptyState.vue'
import MessageList from '@/components/chat/MessageList.vue'
import { useChatStream } from '@/composables/useChatStream'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'

const chat = useChatStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()
const stream = useChatStream()
const composer = ref<InstanceType<typeof ChatComposer> | null>(null)

const isEmpty = computed(() => chat.activeMessages.length === 0)

function routeSessionId(): string | null {
  const value = route.params.sessionId
  if (typeof value === 'string' && value) return value
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0]) return value[0]
  return null
}

function applyRoute(): void {
  const id = routeSessionId()
  if (!id) {
    chat.openBlankFromRoute()
    return
  }
  if (chat.selectSession(id)) return
  chat.openBlankFromRoute()
  ui.toast('这个会话不在这台设备上，已回到新对话。', 'info')
  void router.replace({ name: 'chat' })
}

applyRoute()
watch(() => route.params.sessionId, applyRoute)

// store 是会话状态的唯一来源；路由只镜像 activeSessionId。
watch(
  () => chat.activeSessionId,
  (id) => {
    const current = routeSessionId()
    if (id && current !== id) {
      void router.replace({ name: 'chat-session', params: { sessionId: id } })
    } else if (!id && current) {
      void router.replace({ name: 'chat' })
    }
  },
  { flush: 'post' },
)

// Manus 进入时默认展开控制台，普通模式不显示；用户仍可手动收起。
watch(
  () => chat.mode,
  (mode, previous) => {
    if (mode === 'manus') {
      if (previous !== 'manus') ui.setMissionOpen(true)
    } else {
      ui.setMissionOpen(false)
    }
  },
  { immediate: true },
)

function onFill(prompt: string): void {
  chat.setDraft(prompt)
  composer.value?.focus()
}

function onFocus(): void {
  composer.value?.focus()
}

function onSend(text: string): void {
  void stream.send(text)
}
</script>

<template>
  <main class="stage" aria-label="对话工作区">
    <EmptyState v-if="isEmpty" :mode="chat.mode" @fill="onFill" @focus="onFocus" />
    <MessageList
      v-else
      :messages="chat.activeMessages"
      :streaming="chat.isStreaming"
      @retry="stream.retry"
    />
    <ChatComposer
      ref="composer"
      :streaming="chat.isStreaming"
      @send="onSend"
      @stop="stream.stop"
    />
  </main>
</template>
