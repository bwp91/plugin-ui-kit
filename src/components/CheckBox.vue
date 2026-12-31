<script setup lang="ts">
/** A check box with the look of the ones in the settings form. */
defineProps<{ label: string, text?: string, disabled?: boolean }>()
const model = defineModel<boolean>()
</script>

<template>
  <label class="hb-uix-switch uk-check">
    <input v-model="model" type="checkbox" :disabled="disabled">
    <span class="hb-uix-slider hb-uix-round" />
    <span>
      {{ label }}
      <span v-if="text" class="uk-hint d-block">{{ text }}</span>
      <slot />
    </span>
  </label>
</template>
