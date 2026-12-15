<script setup lang="ts">
// Vue port of Aceternity UI "Background Beams".
// Reference: https://ui.aceternity.com/components/background-beams
</script>

<template>
  <div class="ambient__grid" aria-hidden="true"></div>
  <div class="ambient__beams" aria-hidden="true">
    <span v-for="index in 4" :key="index"></span>
  </div>
  <div class="ambient__grain" aria-hidden="true"></div>
</template>
