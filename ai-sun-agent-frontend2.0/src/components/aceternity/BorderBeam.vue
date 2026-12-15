<script setup lang="ts">
// Vue port of Aceternity UI "Border Beam" (single active card only).
// Reference: https://ui.aceternity.com/components/border-beam
withDefaults(defineProps<{ active?: boolean; duration?: number }>(), {
  active: false,
  duration: 3.2,
})
</script>

<template>
  <span v-if="active" class="border-beam" aria-hidden="true">
    <span class="border-beam__line" :style="{ animationDuration: `${duration}s` }"></span>
  </span>
</template>
