<script setup lang="ts">
/** One line per part, such as a pump, with a bar for each time it was on. */
import type { TimelineBar, TimelineLane, Tip } from './scales.js'

import { computed, ref } from 'vue'

import ChartTip from './ChartTip.vue'
import { formatAxisTime, formatClock, formatDuration, formatWhen, thinOut, timeTicks, useWidth } from './scales.js'

const props = defineProps<{
  lanes: TimelineLane[]
  from: number
  to: number
  hours: number
}>()

const LANE = 22
const M = {
  top: 4,
  right: 12,
  bottom: 22,
  left: 118,
}

const box = ref<HTMLElement | null>(null)
const width = useWidth(box)
const tip = ref<Tip | null>(null)

const height = computed(() => M.top + props.lanes.length * LANE + M.bottom)
const ticks = computed(() => thinOut(timeTicks(props.from, props.to, props.hours), width.value - M.left - M.right))

function x(time: number): number {
  return M.left + (time - props.from) / (props.to - props.from) * (width.value - M.left - M.right)
}

function barWidth(bar: TimelineBar): number {
  return Math.max(2, x(bar.to) - x(bar.from))
}

function when(bar: TimelineBar): string {
  return `${props.hours <= 24
    ? formatClock(bar.from)
    : formatWhen(bar.from)} – ${formatClock(bar.to)}`
}

function show(event: FocusEvent | PointerEvent, bar: TimelineBar, lane: number): void {
  const rect = box.value!.getBoundingClientRect()
  const pointer = 'clientX' in event
  tip.value = {
    title: when(bar),
    rows: [
      {
        label: bar.label,
        value: formatDuration(bar.to - bar.from),
      },
    ],
    x: pointer
      ? event.clientX - rect.left
      : x(bar.from),
    y: pointer
      ? event.clientY - rect.top
      : M.top + lane * LANE,
  }
}
</script>

<template>
  <div ref="box" class="uk-chart">
    <svg v-if="lanes.length" :viewBox="`0 0 ${width} ${height}`" :height="height">
      <g class="uk-grid">
        <line v-for="tick in ticks" :key="tick" :x1="x(tick)" :x2="x(tick)" :y1="M.top" :y2="height - M.bottom" />
        <line v-for="(lane, i) in lanes" :key="lane.label" :x1="M.left" :x2="width - M.right" :y1="M.top + (i + 1) * LANE - 1" :y2="M.top + (i + 1) * LANE - 1" />
      </g>
      <g class="uk-axis">
        <text v-for="tick in ticks" :key="tick" :x="x(tick)" :y="height - 6" text-anchor="middle">{{ formatAxisTime(tick, hours) }}</text>
      </g>
      <g v-for="(lane, i) in lanes" :key="lane.label">
        <text x="0" :y="M.top + i * LANE + LANE / 2 + 4">{{ lane.label }}<title v-if="lane.title">{{ lane.title }}</title></text>
        <rect
          v-for="bar in lane.bars"
          :key="bar.from"
          class="uk-mark"
          role="img"
          tabindex="0"
          :x="x(bar.from)"
          :y="M.top + i * LANE + 5"
          :width="barWidth(bar)"
          :height="LANE - 10"
          :rx="Math.min(3, barWidth(bar) / 2)"
          :fill="bar.color"
          :aria-label="`${bar.label}, ${when(bar)}, ${formatDuration(bar.to - bar.from)}`"
          @pointermove="show($event, bar, i)"
          @focus="show($event, bar, i)"
          @pointerleave="tip = null"
          @blur="tip = null"
        />
      </g>
    </svg>
    <p v-else class="uk-hint uk-empty">
      Nothing recorded yet.
    </p>
    <ChartTip :tip="tip" :width="width" />
  </div>
</template>
