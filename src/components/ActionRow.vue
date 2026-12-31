<script setup lang="ts">
/**
 * A line with a title, a short text and an arrow button. With `confirm`, the first click only asks, and the second click within
 * five seconds does it.
 */
import { onBeforeUnmount, ref, watch } from 'vue'

import ListRow from './ListRow.vue'
import StateBadge from './StateBadge.vue'

const props = defineProps<{
  title: string
  text: string
  /** What the button does, for people who cannot see the page. The default is the title. */
  label?: string
  /** The question before it is done, or empty to do it right away. */
  confirm?: string
  /** Words on the button instead of the arrow, for something that happens right away and not at Save. */
  buttonText?: string
  /** Words in place of the button when there is nothing to do any more, such as `Added`. */
  done?: string
  disabled?: boolean
}>()
const emit = defineEmits<{ run: [] }>()

const CONFIRM_MS = 5000
const isAsking = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function reset(): void {
  clearTimeout(timer)
  isAsking.value = false
}

function click(): void {
  if (props.confirm && !isAsking.value) {
    isAsking.value = true
    timer = setTimeout(reset, CONFIRM_MS)
    return
  }
  reset()
  emit('run')
}

// Another device was chosen, or the settings changed: the question was about something else
watch(() => [props.title, props.confirm], reset)
onBeforeUnmount(reset)
</script>

<template>
  <ListRow :title="title" :text="isAsking ? confirm : text">
    <slot />
    <template #aside>
      <StateBadge v-if="done">
        {{ done }}
      </StateBadge>
      <button
        v-else
        type="button"
        class="btn uk-row-button"
        :class="isAsking ? 'btn-danger' : 'btn-primary'"
        :disabled="disabled"
        :aria-label="isAsking ? `Confirm: ${label ?? title}` : label ?? title"
        @click="click"
      >
        <template v-if="buttonText">
          {{ buttonText }}
        </template>
        <i v-else aria-hidden="true" class="fas fa-arrow-right" />
      </button>
    </template>
  </ListRow>
</template>
