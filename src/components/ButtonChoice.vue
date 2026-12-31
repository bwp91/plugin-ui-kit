<script setup lang="ts" generic="T extends number | string">
/** A few buttons in a row, of which one is chosen, such as "24 hours", "7 days" and "30 days". */
defineProps<{
  label: string
  options: { text: string, value: T }[]
}>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <div class="btn-group" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="btn uk-choice"
      :class="option.value === model ? 'btn-elegant' : 'btn-primary'"
      :aria-pressed="option.value === model"
      @click="model = option.value"
    >
      {{ option.text }}
    </button>
  </div>
</template>
