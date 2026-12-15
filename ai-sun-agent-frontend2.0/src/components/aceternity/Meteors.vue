<script setup lang="ts">
// Vue port of Aceternity UI "Meteors" (<= 6 slow particles, running state only).
// Reference: https://ui.aceternity.com/components/meteors
const particles = [
  { left: '8%', top: '0%', delay: '0s', duration: '3.4s' },
  { left: '26%', top: '16%', delay: '0.9s', duration: '4.1s' },
  { left: '47%', top: '4%', delay: '1.8s', duration: '3.8s' },
  { left: '65%', top: '20%', delay: '0.4s', duration: '4.4s' },
  { left: '82%', top: '8%', delay: '2.3s', duration: '3.2s' },
  { left: '92%', top: '28%', delay: '1.2s', duration: '4.8s' },
]
</script>

<template>
  <span class="meteors" aria-hidden="true">
    <i
      v-for="(particle, index) in particles"
      :key="index"
      :style="{
        left: particle.left,
        top: particle.top,
        animationDelay: particle.delay,
        animationDuration: particle.duration,
      }"
    ></i>
  </span>
</template>
