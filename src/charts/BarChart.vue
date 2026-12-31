<script setup lang="ts">
/** One bar per hour or per day. Each bar can be reached with the mouse, a finger or the Tab key. */
import type { ChartBar, Tip } from './scales.js'

import { computed, ref } from 'vue'

import ChartTip from './ChartTip.vue'
import { formatClock, formatDay, formatNumber, niceTicks, useWidth } from './scales.js'

const props = defineProps<{
  bars: ChartBar[]
  /** What one bar stands for. */
  bucket: 'day' | 'hour'
  hours: number
  tipText: (value: number) => string
}>()

const HEIGHT = 170
const M = {
  top: 8,
  right: 12,
  bottom: 22,
  left: 46,
}
const INNER_HEIGHT = HEIGHT - M.top - M.bottom
const BASE = M.top + INNER_HEIGHT

const box = ref<HTMLElement | null>(null)
const width = useWidth(box)
const tip = ref<Tip | null>(null)

const yTicks = computed(() => niceTicks(0, Math.max(0.1, ...props.bars.map(bar => bar.value))))
const slot = computed(() => (width.value - M.left - M.right) / props.bars.length)
const labelEvery = computed(() => Math.max(1, Math.ceil(props.bars.length / 8)))

function y(value: number): number {
  return BASE - value / yTicks.value.at(-1)! * INNER_HEIGHT
}

function axisText(time: number): string {
  if (props.bucket === 'hour') {
    return new Date(time).toLocaleTimeString(undefined, { hour: 'numeric' })
  }
  return new Date(time).toLocaleDateString(undefined, props.hours <= 168
    ? { weekday: 'short' }
    : { day: 'numeric', month: 'short' })
}

/** Square at the bottom, and round at the top when `r` is not zero. */
function piecePath(x: number, width: number, bottom: number, top: number, r: number): string {
  return `M${x},${bottom}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${bottom}Z`
}

/** The parts of a bar that say something, the highest one first, as the eye sees them. */
function partsOf(bar: ChartBar): NonNullable<ChartBar['parts']> {
  return (bar.parts ?? []).filter(part => part.value > 0).reverse()
}

function spokenText(bar: ChartBar & { when: string }): string {
  return [
    `${bar.when}: ${props.tipText(bar.value)}`,
    ...partsOf(bar).map(part => `${part.label} ${props.tipText(part.value)}`),
  ].join(', ')
}

const drawn = computed(() => props.bars.map((bar, index) => {
  const barWidth = Math.max(1, slot.value - 2)
  const x = M.left + index * slot.value + 1
  // Only the colours with a size, so that the highest one gets the round top
  const parts = (bar.parts ?? [
    { color: 'var(--uk-series-1)', value: bar.value },
  ]).filter(part => part.value > 0)
  let below = 0
  const pieces = parts.map((part, at) => {
    const bottom = y(below)
    below += part.value
    const top = y(below)
    const isTop = at === parts.length - 1
    // A small gap between two colours, but a thin part must not disappear
    const gap = isTop
      ? 0
      : Math.min(2, (bottom - top) / 2)
    return {
      color: part.color,
      path: piecePath(x, barWidth, bottom, top + gap, isTop
        ? Math.min(4, barWidth / 2, bottom - top)
        : 0),
    }
  })
  return {
    ...bar,
    x,
    center: x + barWidth / 2,
    axis: index % labelEvery.value === 0
      ? axisText(bar.t)
      : '',
    pieces,
    when: props.bucket === 'hour'
      ? `${formatClock(bar.t)}–${formatClock(bar.t + 3600e3)}`
      : formatDay(bar.t),
  }
}))

function show(event: FocusEvent | PointerEvent, bar: ChartBar & { when: string, center: number }): void {
  const rect = box.value!.getBoundingClientRect()
  const pointer = 'clientX' in event
  tip.value = {
    title: bar.when,
    rows: [
      {
        value: props.tipText(bar.value),
      },
      ...partsOf(bar).map(part => ({
        ...part,
        value: props.tipText(part.value),
      })),
    ],
    x: pointer
      ? event.clientX - rect.left
      : bar.center,
    y: pointer
      ? event.clientY - rect.top
      : M.top,
  }
}
</script>

<template>
  <div ref="box" class="uk-chart">
    <svg v-if="bars.length" :viewBox="`0 0 ${width} ${HEIGHT}`" :height="HEIGHT">
      <g class="uk-grid">
        <line v-for="tick in yTicks" :key="tick" :x1="M.left" :x2="width - M.right" :y1="y(tick)" :y2="y(tick)" />
      </g>
      <g class="uk-axis">
        <text v-for="tick in yTicks" :key="tick" :x="M.left - 6" :y="y(tick) + 4" text-anchor="end">{{ formatNumber(tick, tick < 10 && tick % 1 ? 1 : 0) }}</text>
        <template v-for="bar in drawn" :key="bar.t">
          <text v-if="bar.axis" :x="bar.center" :y="HEIGHT - 6" text-anchor="middle">{{ bar.axis }}</text>
        </template>
      </g>
      <template v-for="bar in drawn" :key="bar.t">
        <path v-for="(piece, index) in bar.pieces" :key="index" :d="piece.path" :style="{ fill: piece.color }" />
        <rect
          class="uk-hit"
          role="img"
          tabindex="0"
          :x="bar.x - 1"
          :y="M.top"
          :width="slot"
          :height="INNER_HEIGHT"
          :aria-label="spokenText(bar)"
          @pointermove="show($event, bar)"
          @focus="show($event, bar)"
          @pointerleave="tip = null"
          @blur="tip = null"
        />
      </template>
    </svg>
    <ChartTip :tip="tip" :width="width" />
  </div>
</template>
