<script setup lang="ts">
// Vue port of Aceternity UI "Text Generate Effect" (runs once on the hero only).
// Reference: https://ui.aceternity.com/components/text-generate-effect
withDefaults(
  defineProps<{ lines: string[]; gradientLast?: boolean; stagger?: number; id?: string }>(),
  { gradientLast: true, stagger: 0.12 },
)
</script>

<template>
  <h2 :id="id" class="hero__title text-generate" :aria-label="lines.join(' ')">
    <span
      v-for="(line, index) in lines"
      :key="index"
      class="text-generate__line"
      :class="{ grad: gradientLast && index === lines.length - 1 }"
      :style="{ animationDelay: `${index * stagger}s` }"
      aria-hidden="true"
    >
      {{ line }}
    </span>
  </h2>
</template>
