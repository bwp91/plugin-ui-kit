<script setup lang="ts">
/** A box around a chart, with the meaning of the colours above it. */
import UiCard from '../components/UiCard.vue'

defineProps<{
  title: string
  text?: string
  legend?: { label: string, color: string, dashed?: boolean, block?: boolean }[]
}>()
</script>

<template>
  <UiCard :title="title" :text="text">
    <div v-if="legend" class="uk-legend">
      <span v-for="item in legend" :key="item.label">
        <i v-if="item.block" class="uk-key-block" :style="{ background: item.color }" />
        <i v-else class="uk-key-line" :class="{ 'uk-dashed': item.dashed }" :style="{ borderColor: item.color }" />
        {{ item.label }}
      </span>
    </div>
    <slot />
  </UiCard>
</template>
