<script setup lang="ts">
// Vue port of Aceternity UI "Animated Tooltip". The child keeps its own aria-label;
// this bubble is visual only so assistive tech is not double-announced.
// Reference: https://ui.aceternity.com/components/animated-tooltip
withDefaults(defineProps<{ label: string; side?: 'top' | 'bottom' }>(), { side: 'top' })
</script>

<template>
  <span class="animated-tooltip" :class="`animated-tooltip--${side}`">
    <slot />
    <span class="animated-tooltip__bubble" aria-hidden="true">{{ label }}</span>
  </span>
</template>
