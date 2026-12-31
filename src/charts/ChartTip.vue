<script setup lang="ts">
/** The small box next to the mouse with the numbers of that moment. It stays inside the chart. */
import type { Tip } from './scales.js'

import { nextTick, ref, watch } from 'vue'

const props = defineProps<{ tip: Tip | null, width: number }>()

const box = ref<HTMLElement | null>(null)
const left = ref(0)

watch(() => props.tip, async (tip) => {
  if (!tip) {
    return
  }
  await nextTick()
  const size = box.value?.offsetWidth ?? 0
  left.value = Math.max(0, tip.x + 12 + size > props.width
    ? tip.x - size - 12
    : tip.x + 12)
})
</script>

<template>
  <div v-if="tip" ref="box" class="uk-tip" role="tooltip" :style="{ left: `${left}px`, top: `${tip.y + 12}px` }">
    <div class="uk-muted">
      {{ tip.title }}
    </div>
    <div v-for="(row, index) in tip.rows" :key="index" class="uk-tip-row">
      <i v-if="row.color" class="uk-key-line" :class="{ 'uk-dashed': row.dashed }" :style="{ borderColor: row.color }" />
      <strong>{{ row.value }}</strong>
      <span v-if="row.label" class="uk-muted">{{ row.label }}</span>
    </div>
  </div>
</template>
