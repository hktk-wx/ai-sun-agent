<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  ArrowRight,
  Check,
  CircleAlert,
  Copy,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-vue-next'
import { useUiStore } from '@/stores/ui'
import BorderBeam from '@/components/aceternity/BorderBeam.vue'
import type { ChatMessage } from '@/types/chat'
import { extractCodeForCopy, renderMarkdown } from '@/utils/markdown'
import { copyText } from '@/utils/clipboard'
import { formatClock, runStatusLabel } from '@/utils/labels'

const props = defineProps<{
  message: ChatMessage
  divider: string | null
  canRetry: boolean
}>()
const emit = defineEmits<{ retry: [messageId: string] }>()
const ui = useUiStore()
const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null

const isAssistant = computed(() => props.message.role === 'assistant')
const isManus = computed(() => props.message.mode === 'manus')
const html = computed(() => (isAssistant.value ? renderMarkdown(props.message.content) : ''))
const mission = computed(() => props.message.mission ?? null)
const plan = computed(() => mission.value?.plan ?? [])
const tools = computed(() => mission.value?.tools ?? [])
const artifacts = computed(() => mission.value?.artifacts ?? [])
const rawSteps = computed(() => mission.value?.rawSteps ?? [])
const isRunning = computed(
  () => props.message.status === 'connecting' || props.message.status === 'streaming',
)
const doneCount = computed(
  () => plan.value.filter((item) => item.status === 'done' || item.status === 'skipped').length,
)
const percent = computed(() => {
  if (plan.value.length === 0) return 0
  if (props.message.status === 'completed') return 100
  return Math.round((doneCount.value / plan.value.length) * 100)
})
const currentOrdinal = computed(() => {
  if (plan.value.length === 0) return 0
  const running = plan.value.findIndex((item) => item.status === 'running')
  if (running >= 0) return running + 1
  return Math.min(doneCount.value + 1, plan.value.length)
})
const showPending = computed(
  () => isAssistant.value && isRunning.value && !props.message.content && plan.value.length === 0,
)
const runStepLabel = computed(() => {
  if (plan.value.length > 0) {
    if (props.message.status === 'completed') return `${plan.value.length} / ${plan.value.length} 步`
    return `第 ${currentOrdinal.value} / ${plan.value.length} 步`
  }
  if (rawSteps.value.length > 0) return `${rawSteps.value.length} 条文本步骤`
  return ''
})
const runMeta = computed(() => {
  if (plan.value.length > 0) {
    return `${doneCount.value} 步已完成 · ${runStatusLabel(props.message.status)}`
  }
  if (rawSteps.value.length > 0) return `已收到 ${rawSteps.value.length} 条文本步骤`
  return runStatusLabel(props.message.status)
})
const isEmptyDone = computed(
  () =>
    isAssistant.value &&
    props.message.status === 'completed' &&
    !props.message.content &&
    !mission.value,
)

async function copyResponse(): Promise<void> {
  const ok = await copyText(props.message.content)
  if (!ok) {
    ui.toast('复制失败，请手动选择文本。', 'error')
    return
  }
  copied.value = true
  ui.toast('已复制这条回复。', 'success')
  if (copiedTimer) clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copied.value = false
    copiedTimer = null
  }, 1600)
}

async function onContentClick(event: MouseEvent): Promise<void> {
  const code = extractCodeForCopy(event.target)
  if (code === null) return
  const ok = await copyText(code)
  ui.toast(ok ? '代码已复制。' : '复制失败，请手动选择代码。', ok ? 'success' : 'error')
}

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer)
})
</script>

<template>
  <template v-if="divider">
    <div class="day-divider" role="separator" :aria-label="divider">
      <span>{{ divider }}</span>
    </div>
  </template>

  <article v-if="!isAssistant" class="msg msg--user">
    <div class="msg__body">
      <div class="msg__meta">
        <span>你</span>
        <time :datetime="new Date(message.createdAt).toISOString()">
          {{ formatClock(message.createdAt) }}
        </time>
      </div>
      <div class="user-bubble">{{ message.content }}</div>
    </div>
  </article>

  <article v-else class="msg msg--assistant">
    <span class="avatar" aria-hidden="true">
      <Sun v-if="message.mode === 'normal'" :size="17" />
      <Sparkles v-else :size="17" />
    </span>
    <div class="msg__body">
      <div class="msg__meta">
        <span class="msg__name">{{ isManus ? 'Manus' : 'Sun 教练' }}</span>
        <span class="tag">{{ isManus ? '多步执行' : '普通 Agent' }}</span>
        <span v-if="message.demo" class="tag">示例</span>
        <span v-if="message.status === 'error'" class="tag tag--error">出错</span>
        <span v-else-if="message.status === 'stopped'" class="tag">已停止</span>
        <time :datetime="new Date(message.createdAt).toISOString()">
          {{ formatClock(message.createdAt) }}
        </time>
      </div>

      <div class="msg__content">
        <div
          v-if="html"
          class="markdown"
          :class="{ 'markdown--streaming': message.status === 'streaming' }"
          @click="onContentClick"
          v-html="html"
        ></div>

        <p v-if="showPending" class="stream-line">
          {{ message.status === 'connecting' ? '正在连接服务' : '正在组织回复' }}
          <span class="typing" aria-hidden="true"><i></i><i></i><i></i></span>
        </p>
        <p v-if="isEmptyDone" class="stream-line">这次没有返回文本内容，可以再试一次，或换个说法。</p>
        <p v-if="message.status === 'stopped'" class="stream-line">
          已停止生成，上面保留的是停止前已收到的内容。
        </p>

        <div
          v-if="isManus && mission"
          class="run-card"
          :class="{ 'run-card--done': !isRunning }"
        >
          <BorderBeam :active="isRunning" />
          <div class="run-card__head">
            <span v-if="isRunning" class="live-dot" aria-hidden="true"></span>
            <span
              v-else
              class="status-dot"
              :class="`status-dot--${message.status}`"
              aria-hidden="true"
            ></span>
            <span>{{ isRunning ? '任务执行中' : runStatusLabel(message.status) }}</span>
            <span v-if="runStepLabel" class="run-card__step">{{ runStepLabel }}</span>
          </div>
          <div class="run-card__title">{{ mission.goal }}</div>
          <div class="run-card__meta">
            <span>{{ runMeta }}</span>
            <template v-if="tools.length > 0">
              <span>·</span>
              <span>{{ tools.length }} 次工具调用</span>
            </template>
            <template v-if="artifacts.length > 0">
              <span>·</span>
              <span>{{ artifacts.length }} 个产物</span>
            </template>
          </div>
          <template v-if="plan.length > 0">
            <div
              class="run-card__progress"
              role="progressbar"
              aria-label="任务进度"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="percent"
            >
              <span :style="{ width: `${percent}%` }"></span>
            </div>
          </template>
          <button class="run-card__link" type="button" @click="ui.setMissionOpen(true)">
            在任务控制台查看
            <ArrowRight :size="12" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div v-if="message.error" class="msg-error" role="alert">
        <CircleAlert :size="15" aria-hidden="true" />
        <div class="msg-error__text">
          <strong>{{ message.error.message }}</strong>
          <span v-if="message.error.retryable && canRetry">
            当前内容已保留，可以重试这一条。
          </span>
        </div>
        <button
          v-if="canRetry"
          class="btn-secondary btn-secondary--small"
          type="button"
          @click="emit('retry', message.id)"
        >
          <RefreshCw :size="13" aria-hidden="true" />
          重试
        </button>
      </div>

      <div v-if="html || canRetry" class="msg__actions" aria-label="消息操作">
        <button
          v-if="html"
          class="msg-action"
          type="button"
          :aria-label="copied ? '已复制回复' : '复制回复'"
          :data-tip="copied ? '已复制' : '复制'"
          @click="copyResponse"
        >
          <Check v-if="copied" :size="14" aria-hidden="true" />
          <Copy v-else :size="14" aria-hidden="true" />
        </button>
        <button
          v-if="canRetry"
          class="msg-action"
          type="button"
          aria-label="重试这条回复"
          data-tip="重试"
          @click="emit('retry', message.id)"
        >
          <RefreshCw :size="14" aria-hidden="true" />
        </button>
      </div>
    </div>
  </article>
</template>
