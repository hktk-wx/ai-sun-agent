<script setup lang="ts">
import { useId, watch, ref } from 'vue'
import { X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    overline?: string
    size?: 'sheet' | 'dialog'
  }>(),
  { size: 'sheet' },
)

const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

function sync(open: boolean): void {
  const element = dialog.value
  if (!element) return
  if (open) {
    if (element.open) return
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  } else if (element.open) {
    if (typeof element.close === 'function') element.close()
    else element.removeAttribute('open')
  }
}

watch(() => props.open, sync, { flush: 'post' })
watch(dialog, (element) => {
  if (element) sync(props.open)
})

function onCancel(event: Event): void {
  event.preventDefault()
  emit('close')
}

function onBackdrop(event: MouseEvent): void {
  if (event.target === dialog.value) emit('close')
}

function onNativeClose(): void {
  if (props.open) emit('close')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="sheet"
    :class="{ 'sheet--dialog': size === 'dialog' }"
    :aria-labelledby="titleId"
    @cancel="onCancel"
    @click="onBackdrop"
    @close="onNativeClose"
  >
    <div class="sheet__inner">
      <header class="sheet__head">
        <div>
          <span v-if="overline" class="overline">{{ overline }}</span>
          <h2 :id="titleId">{{ title }}</h2>
        </div>
        <button class="icon-btn" type="button" aria-label="关闭" @click="emit('close')">
          <X :size="18" aria-hidden="true" />
        </button>
      </header>
      <div class="sheet__body">
        <slot />
      </div>
    </div>
  </dialog>
</template>
