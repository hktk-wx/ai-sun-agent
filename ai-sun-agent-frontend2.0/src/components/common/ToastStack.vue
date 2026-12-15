<script setup lang="ts">
import { CircleCheck, CircleAlert, Info } from 'lucide-vue-next'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
</script>

<template>
  <div class="toast-stack" role="status" aria-live="polite">
    <TransitionGroup name="toast-list">
      <div
        v-for="item in ui.toasts"
        :key="item.id"
        class="toast-item"
        :class="`toast-item--${item.tone}`"
      >
        <CircleCheck v-if="item.tone === 'success'" :size="15" aria-hidden="true" />
        <CircleAlert v-else-if="item.tone === 'error'" :size="15" aria-hidden="true" />
        <Info v-else :size="15" aria-hidden="true" />
        <span>{{ item.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>
