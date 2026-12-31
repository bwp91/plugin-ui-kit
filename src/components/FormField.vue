<script setup lang="ts">
/** A label, a box to type or choose in, and a hint below it, like in the settings form. The box takes the `id` of the slot. */
import { useId } from 'vue'

defineProps<{ label: string, hint?: string, required?: boolean }>()
const id = useId()
</script>

<template>
  <div class="uk-field">
    <label :for="id">{{ label }}<span v-if="required" class="text-danger" aria-hidden="true">*</span></label>
    <slot :id="id" />
    <p v-if="hint" class="uk-hint">
      {{ hint }}
    </p>
  </div>
</template>
