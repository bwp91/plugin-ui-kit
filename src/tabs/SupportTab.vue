<script setup lang="ts">
import support from 'virtual:ui-kit/support'

defineProps<{ active: boolean, pluginName: string }>()
</script>

<template>
  <p class="text-center lead">
    Thank you for using <strong>{{ pluginName }}</strong>
  </p>
  <!-- Made from the README of the plugin while building, so no text from a user or a device can get in here -->
  <div class="uk-support" v-html="support" />
</template>
