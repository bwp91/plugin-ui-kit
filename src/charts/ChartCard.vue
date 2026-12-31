<script setup lang="ts">
/** A box with a title around a chart or a table, with the meaning of the colours above it. */
defineProps<{
  title: string
  text?: string
  legend?: { label: string, color: string, dashed?: boolean, block?: boolean }[]
}>()
</script>

<template>
  <section class="uk-card">
    <h6>{{ title }}</h6>
    <div v-if="text" class="uk-muted uk-chart-text">
      {{ text }}
    </div>
    <div v-if="legend" class="uk-legend">
      <span v-for="item in legend" :key="item.label">
        <i v-if="item.block" class="uk-key-block" :style="{ background: item.color }" />
        <i v-else class="uk-key-line" :class="{ 'uk-dashed': item.dashed }" :style="{ borderColor: item.color }" />
        {{ item.label }}
      </span>
    </div>
    <slot />
  </section>
</template>
