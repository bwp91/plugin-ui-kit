<script setup lang="ts">
/** A few big numbers next to each other. */
import type { StatTile } from './scales.js'

defineProps<{ tiles: StatTile[] }>()
</script>

<template>
  <div class="uk-tiles">
    <div v-for="tile in tiles" :key="tile.label" class="uk-tile">
      <div class="uk-tile-value">
        {{ tile.value }}
      </div>
      <div class="uk-hint">
        {{ tile.label }}
      </div>
    </div>
  </div>
</template>
