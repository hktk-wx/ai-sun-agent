<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ busy: boolean }>()
const emit = defineEmits<{ (e: 'send', text: string): void }>()

const text = ref('')

function submit(): void {
  const t = text.value.trim()
  if (!t || props.busy) return
  emit('send', t)
  text.value = ''
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submit()
  }
}
</script>

<template>
  <div class="border-t border-slate-200 bg-white p-4">
    <div class="mx-auto max-w-3xl">
      <div class="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 focus-within:border-indigo-400">
        <textarea
          v-model="text"
          rows="1"
          class="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none"
          placeholder="输入消息，Enter 发送，Shift+Enter 换行"
          @keydown="onKeydown"
        />
        <button
          class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="busy || !text.trim()"
          @click="submit"
        >
          发送
        </button>
      </div>
      <p class="mt-2 text-center text-xs text-slate-400">AI 回复可能不准确，请谨慎参考</p>
    </div>
  </div>
</template>
