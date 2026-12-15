<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ArrowUp, Paperclip, Sparkles, Square, Sun } from 'lucide-vue-next'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'

const props = defineProps<{ streaming: boolean }>()
const emit = defineEmits<{ send: [text: string]; stop: [] }>()

const chat = useChatStore()
const ui = useUiStore()
const textarea = ref<HTMLTextAreaElement | null>(null)
const composing = ref(false)

const draft = computed({
  get: () => chat.currentDraft,
  set: (value: string) => chat.setDraft(value),
})
const isManus = computed(() => chat.mode === 'manus')
const placeholder = computed(() =>
  isManus.value ? '交给 Manus 一个需要多步完成的任务…' : '说说今天发生了什么，或者你现在最想做的一小步…',
)
const canSend = computed(() => draft.value.trim().length > 0 && !props.streaming)

function resize(): void {
  const element = textarea.value
  if (!element) return
  element.style.height = 'auto'
  element.style.height = `${Math.min(element.scrollHeight, 160)}px`
}

function focus(): void {
  void nextTick(() => textarea.value?.focus())
}

function submit(): void {
  if (props.streaming) return
  const text = draft.value.trim()
  if (!text) return
  emit('send', text)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.shiftKey) return
  if (composing.value || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  submit()
}

function onCompositionStart(): void {
  composing.value = true
}

function onCompositionEnd(): void {
  composing.value = false
}

function onAttach(): void {
  ui.toast('当前版本暂不支持附件上传，可以直接把内容粘贴到输入框。', 'info')
  focus()
}

function toggleMode(): void {
  if (props.streaming) return
  chat.setMode(isManus.value ? 'normal' : 'manus')
  focus()
}

watch(draft, async () => {
  await nextTick()
  resize()
})

onMounted(resize)
defineExpose({ focus })
</script>

<template>
  <footer class="composer-wrap">
    <form class="composer" @submit.prevent="submit">
      <div class="composer__top">
        <button
          class="composer__attach"
          type="button"
          aria-label="添加附件（暂不支持）"
          data-tip="附件（暂未接入）"
          @click="onAttach"
        >
          <Paperclip class="ico" :size="15" aria-hidden="true" />
        </button>
        <label class="sr-only" for="composerInput">输入消息</label>
        <textarea
          id="composerInput"
          ref="textarea"
          v-model="draft"
          rows="1"
          :placeholder="placeholder"
          autocomplete="off"
          aria-describedby="composerHint"
          @keydown="onKeydown"
          @compositionstart="onCompositionStart"
          @compositionend="onCompositionEnd"
        ></textarea>
      </div>
      <div class="composer__bottom">
        <div class="composer__context">
          <button
            class="mode-pill composer__mode"
            type="button"
            :disabled="streaming"
            :aria-label="`当前为${isManus ? 'Manus' : '普通 Agent'} 模式，点击切换`"
            :title="streaming ? '回复进行中，暂不能切换模式' : '切换模式'"
            @click="toggleMode"
          >
            <Sparkles v-if="isManus" class="ico" :size="12" aria-hidden="true" />
            <Sun v-else class="ico" :size="12" aria-hidden="true" />
            <span>{{ isManus ? 'Manus' : '普通 Agent' }}</span>
          </button>
          <span id="composerHint" class="composer__hint">
            <template v-if="streaming">正在生成，可点击右侧按钮停止</template>
            <template v-else>Enter 发送 · Shift+Enter 换行</template>
          </span>
        </div>
        <button
          v-if="streaming"
          class="send-btn send-btn--stop"
          type="button"
          aria-label="停止生成"
          data-tip="停止"
          @click="emit('stop')"
        >
          <Square class="ico" :size="14" fill="currentColor" aria-hidden="true" />
        </button>
        <button
          v-else
          class="send-btn"
          type="submit"
          :disabled="!canSend"
          aria-label="发送消息"
          data-tip="发送"
        >
          <ArrowUp class="ico" :size="17" aria-hidden="true" />
        </button>
      </div>
    </form>
    <p class="composer__legal">
      Sun 是 AI 自律教练，回答只是陪伴与参考，<strong>不能替代医疗或心理专业建议</strong>。
    </p>
  </footer>
</template>
