<script setup lang="ts">
/** A message on the page that stays, such as a warning. For "that worked", use a toast of the Homebridge UI. */
defineProps<{ kind: 'error' | 'info' | 'success' | 'warning' }>()
</script>

<template>
  <div class="alert uk-notice" :class="`uk-${kind}`" :role="kind === 'error' || kind === 'warning' ? 'alert' : 'status'">
    <slot />
  </div>
</template>
