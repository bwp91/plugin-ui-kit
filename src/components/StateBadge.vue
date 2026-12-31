<script setup lang="ts">
/** One or two words on a coloured ground, such as "Paired". */
defineProps<{ kind?: 'bad' | 'good' | 'plain' | 'warning' }>()

const COLOURS = {
  bad: 'text-bg-danger',
  good: 'text-bg-success',
  plain: 'text-bg-secondary',
  warning: 'text-bg-warning',
}
</script>

<template>
  <span class="badge rounded-pill" :class="COLOURS[kind ?? 'plain']"><slot /></span>
</template>
