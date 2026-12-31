<script setup lang="ts">
defineProps<{ good: boolean }>()
</script>

<template>
  <i aria-hidden="true" class="fas fa-circle me-1" :class="good ? 'green-text' : 'red-text'" />
  <slot />
</template>
