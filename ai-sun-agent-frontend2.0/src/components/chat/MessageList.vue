<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import MessageItem from './MessageItem.vue'
import type { ChatMessage } from '@/types/chat'
import { formatClock } from '@/utils/labels'

const props = defineProps<{
  messages: ChatMessage[]
  streaming: boolean
}>()

const emit = defineEmits<{ retry: [messageId: string] }>()
const thread = ref<HTMLElement | null>(null)
const stickToBottom = ref(true)

function dayKey(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

function dividerLabel(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const sameYear = date.getFullYear() === now.getFullYear()
  const day =
    dayKey(timestamp) === dayKey(now.getTime())
      ? '今天'
      : sameYear
        ? `${date.getMonth() + 1} 月 ${date.getDate()} 日`
        : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return `${day} · ${formatClock(timestamp)}`
}

const items = computed(() => {
  const list = props.messages
  return list.map((message, index) => {
    const previous = index > 0 ? list[index - 1] : undefined
    const isLast = index === list.length - 1
    const dayChanged = !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt)
    return {
      message,
      divider: dayChanged ? dividerLabel(message.createdAt) : null,
      canRetry:
        isLast &&
        !props.streaming &&
        message.role === 'assistant' &&
        (message.status === 'error' || message.status === 'stopped'),
    }
  })
})

const lastSignature = computed(() => {
  const last = props.messages[props.messages.length - 1]
  if (!last) return ''
  const mission = last.mission
  return [
    last.id,
    last.content.length,
    last.status,
    mission?.plan.length ?? 0,
    mission?.tools.length ?? 0,
    mission?.artifacts.length ?? 0,
    mission?.rawSteps.length ?? 0,
  ].join(':')
})

function scrollToBottom(behavior: ScrollBehavior = 'auto'): void {
  const element = thread.value
  if (!element) return
  element.scrollTo?.({ top: element.scrollHeight, behavior })
  if (!element.scrollTo) element.scrollTop = element.scrollHeight
}

function onScroll(): void {
  const element = thread.value
  if (!element) return
  stickToBottom.value = element.scrollHeight - element.scrollTop - element.clientHeight < 96
}

watch(
  () => props.messages.length,
  async () => {
    stickToBottom.value = true
    await nextTick()
    scrollToBottom()
  },
)

watch(lastSignature, async () => {
  if (!stickToBottom.value) return
  await nextTick()
  scrollToBottom()
})

onMounted(async () => {
  await nextTick()
  scrollToBottom()
})

defineExpose({ scrollToBottom })
</script>

<template>
  <section
    ref="thread"
    class="thread"
    aria-label="对话内容"
    aria-live="polite"
    @scroll.passive="onScroll"
  >
    <div class="thread__inner">
      <MessageItem
        v-for="item in items"
        :key="item.message.id"
        :message="item.message"
        :divider="item.divider"
        :can-retry="item.canRetry"
        @retry="emit('retry', $event)"
      />
    </div>
  </section>
</template>
