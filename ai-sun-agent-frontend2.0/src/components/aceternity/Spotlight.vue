<script setup lang="ts">
// Vue port of Aceternity UI "Spotlight New" (pointer-driven light, rAF throttled).
// Reference: https://ui.aceternity.com/components/spotlight-new
import { onBeforeUnmount, onMounted, ref } from 'vue'

withDefaults(defineProps<{ color?: string }>(), { color: '#ffd166' })

const root = ref<HTMLElement | null>(null)
let frame = 0
let lastEvent: PointerEvent | null = null

function paint(): void {
  frame = 0
  if (!root.value || !lastEvent) return
  const rect = root.value.getBoundingClientRect()
  root.value.style.setProperty('--spot-x', `${lastEvent.clientX - rect.left}px`)
  root.value.style.setProperty('--spot-y', `${lastEvent.clientY - rect.top}px`)
  root.value.style.setProperty('--spot-on', '1')
}

function onPointerMove(event: PointerEvent): void {
  lastEvent = event
  if (!frame) frame = requestAnimationFrame(paint)
}

function onPointerLeave(): void {
  root.value?.style.setProperty('--spot-on', '0')
}

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('pointerleave', onPointerLeave)
})

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  window.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerleave', onPointerLeave)
})
</script>

<template>
  <div
    ref="root"
    class="spotlight-layer"
    aria-hidden="true"
    :style="{ '--spot-color': color }"
  ></div>
</template>
