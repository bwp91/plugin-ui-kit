<script setup lang="ts">
/** A box with a title and a short text, for everything that belongs together. It looks like the box around the settings form. */
defineProps<{ title?: string, text?: string }>()
</script>

<template>
  <section class="uk-card" :aria-label="title">
    <div v-if="title || $slots.aside" class="uk-card-head">
      <h6 v-if="title">
        {{ title }}
      </h6>
      <!-- On the right of the title, such as a badge -->
      <slot name="aside" />
    </div>
    <p v-if="text" class="uk-hint">
      {{ text }}
    </p>
    <slot />
  </section>
</template>
