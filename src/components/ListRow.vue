<script setup lang="ts">
/** A line of a list, with a title, a short text, and something on the right. It goes into an `<ul class="list-group">`. */
defineProps<{ title: string, text?: string }>()
</script>

<template>
  <li class="list-group-item">
    <div class="uk-row">
      <div>
        <div>{{ title }}</div>
        <div v-if="text" class="uk-hint" aria-live="polite">
          {{ text }}
        </div>
        <!-- More text below it, such as what happened after the last click -->
        <slot />
      </div>
      <div class="uk-aside">
        <slot name="aside" />
      </div>
    </div>
  </li>
</template>
