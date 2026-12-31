<script setup lang="ts" generic="T extends number | string">
/** A drop-down list with the same look in all plugins. */
defineProps<{
  label: string
  options: { text: string, value: T }[]
  /** What the box says when there is nothing to choose. */
  empty?: string
}>()
const model = defineModel<T>()
</script>

<template>
  <select v-if="options.length" v-model="model" class="form-control uk-select" :aria-label="label">
    <option v-for="option in options" :key="option.value" :value="option.value">
      {{ option.text }}
    </option>
  </select>
  <select v-else class="form-control uk-select" :aria-label="label" disabled>
    <option>{{ empty ?? 'Nothing to choose' }}</option>
  </select>
</template>
