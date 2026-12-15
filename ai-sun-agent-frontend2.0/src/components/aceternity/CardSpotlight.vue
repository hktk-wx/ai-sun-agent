<script setup lang="ts">
// Vue port of Aceternity UI "Card Spotlight" (hover/focus radial highlight).
// Reference: https://ui.aceternity.com/components/card-spotlight
import { ref } from 'vue'

withDefaults(defineProps<{ radius?: number; color?: string }>(), {
  radius: 350,
  color: '#ffd166',
})

const spotX = ref('50%')
const spotY = ref('50%')
let frame = 0
let pending: { x: number; y: number } | null = null

function update(): void {
  frame = 0
  if (!pending) return
  spotX.value = `${pending.x}px`
  spotY.value = `${pending.y}px`
}

function onPointerMove(event: PointerEvent): void {
  const target = event.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  pending = { x: event.clientX - rect.left, y: event.clientY - rect.top }
  if (!frame) frame = requestAnimationFrame(update)
}

function onFocus(): void {
  spotX.value = '50%'
  spotY.value = '35%'
}
</script>

<template>
  <button
    type="button"
    class="card-spotlight"
    :style="{
      '--spot-x': spotX,
      '--spot-y': spotY,
      '--spot-radius': `${radius}px`,
      '--spot-color': color,
    }"
    @pointermove="onPointerMove"
    @focus="onFocus"
  >
    <span class="card-spotlight__glow" aria-hidden="true"></span>
    <slot />
  </button>
</template>
