<script setup lang="ts">
// Vue port of Aceternity UI "Shimmer Button".
// Reference: https://ui.aceternity.com/components/shimmer-button
withDefaults(defineProps<{ disabled?: boolean; type?: 'button' | 'submit' }>(), {
  disabled: false,
  type: 'button',
})
</script>

<template>
  <button :type="type" class="shimmer-button" :disabled="disabled">
    <span class="shimmer-button__sheen" aria-hidden="true"></span>
    <slot />
  </button>
</template>
