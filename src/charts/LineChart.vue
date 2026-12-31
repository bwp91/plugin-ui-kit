<script setup lang="ts">
/** Lines over time. The mouse, a finger or the arrow keys show the numbers of one moment. */
import type { LineSeries, Tip } from './scales.js'

import { computed, ref, shallowRef } from 'vue'

import ChartTip from './ChartTip.vue'
import { formatAxisTime, formatClock, formatWhen, niceTicks, thinOut, timeTicks, useWidth } from './scales.js'

type Point = Record<string, any> & { t: number }

const props = defineProps<{
  /** What the chart shows, for people who cannot see it. */
  label: string
  /** One object per moment: `t` is the time, and each series has its number under its own `key`. No number is `null`. */
  points: Point[]
  series: LineSeries[]
  from: number
  to: number
  hours: number
  /** Colour the space below the line, and start at zero. */
  area?: boolean
  /** The least difference between the bottom and the top, so that a small change does not look like a big one. */
  minSpan?: number
  axisText: (value: number) => string
  tipText: (value: number) => string
}>()

const HEIGHT = 190
const M = {
  top: 8,
  right: 12,
  bottom: 22,
  left: 46,
}
const INNER_HEIGHT = HEIGHT - M.top - M.bottom

const box = ref<HTMLElement | null>(null)
const width = useWidth(box)
const nearest = shallowRef<Point | null>(null)
const tip = ref<Tip | null>(null)

const isNumber = (value: unknown): value is number => typeof value === 'number'

const values = computed(() => props.points.flatMap(point => props.series.map(s => point[s.key])).filter(isNumber))

const yTicks = computed(() => {
  let low = props.area
    ? 0
    : Math.min(...values.value)
  let high = Math.max(...values.value)
  const span = props.minSpan ?? 0
  if (high - low < span) {
    const middle = (high + low) / 2
    low = props.area
      ? 0
      : middle - span / 2
    high = props.area
      ? span
      : middle + span / 2
  }
  return niceTicks(low, high)
})

function x(time: number): number {
  return M.left + (time - props.from) / (props.to - props.from) * (width.value - M.left - M.right)
}

function y(value: number): number {
  const first = yTicks.value[0]
  return M.top + INNER_HEIGHT - (value - first) / (yTicks.value.at(-1)! - first) * INNER_HEIGHT
}

const xTicks = computed(() => thinOut(timeTicks(props.from, props.to, props.hours)
  .filter(time => x(time) >= M.left && x(time) <= width.value - M.right), width.value - M.left - M.right))

/** The line of one series, with a gap where there is no number. */
const paths = computed(() => props.series.map((s) => {
  const runs: Point[][] = [[]]
  for (const point of props.points) {
    if (isNumber(point[s.key])) {
      runs.at(-1)!.push(point)
    } else if (runs.at(-1)!.length) {
      runs.push([])
    }
  }
  const at = (point: Point) => `${x(point.t).toFixed(1)},${y(point[s.key]).toFixed(1)}`
  const filled = runs.filter(run => run.length)
  const bottom = y(yTicks.value[0]).toFixed(1)
  return {
    ...s,
    line: filled.map(run => `M${run.map(at).join('L')}`).join(''),
    fill: props.area
      ? filled.map(run => `M${x(run[0].t).toFixed(1)},${bottom}L${run.map(at).join('L')}L${x(run.at(-1)!.t).toFixed(1)},${bottom}Z`).join('')
      : '',
  }
}))

/** The moments that have at least one number. */
const readings = computed(() => props.points.filter(point => props.series.some(s => isNumber(point[s.key]))))

function show(point: Point, tipX: number, tipY: number): void {
  nearest.value = point
  tip.value = {
    title: props.hours <= 24
      ? formatClock(point.t)
      : formatWhen(point.t),
    rows: props.series.filter(s => isNumber(point[s.key])).map(s => ({
      ...s,
      value: props.tipText(point[s.key]),
    })),
    x: tipX,
    y: tipY,
  }
}

function followPointer(event: PointerEvent): void {
  const rect = box.value!.getBoundingClientRect()
  const pointerX = event.clientX - rect.left
  const time = props.from + (pointerX - M.left) / (width.value - M.left - M.right) * (props.to - props.from)
  const distance = (point: Point) => Math.abs(point.t - time)
  const best = readings.value.reduce((a, b) => distance(b) < distance(a)
    ? b
    : a)
  show(best, pointerX, event.clientY - rect.top)
}

function followKeys(event: KeyboardEvent): void {
  const last = readings.value.length - 1
  const now = nearest.value
    ? readings.value.indexOf(nearest.value)
    : last
  const next = {
    ArrowLeft: now - 1,
    ArrowRight: now + 1,
    End: last,
    Home: 0,
  }[event.key]
  if (next === undefined) {
    return
  }
  // The arrow keys would also scroll the page
  event.preventDefault()
  showReading(Math.min(last, Math.max(0, next)))
}

function showReading(index: number): void {
  const point = readings.value[index]
  show(point, x(point.t), M.top)
}

const spoken = computed(() => tip.value
  ? [
      tip.value.title,
      ...tip.value.rows.map(row => `${row.label} ${row.value}`),
    ].join(', ')
  : '')

function hide(): void {
  nearest.value = null
  tip.value = null
}
</script>

<template>
  <div ref="box" class="uk-chart">
    <svg :viewBox="`0 0 ${width} ${HEIGHT}`" :height="HEIGHT">
      <text v-if="!values.length" :x="width / 2" :y="HEIGHT / 2" text-anchor="middle" class="uk-muted">
        No readings in this period
      </text>
      <template v-else>
        <g class="uk-grid">
          <line v-for="tick in yTicks" :key="tick" :x1="M.left" :x2="width - M.right" :y1="y(tick)" :y2="y(tick)" />
        </g>
        <g class="uk-axis">
          <text v-for="tick in yTicks" :key="tick" :x="M.left - 6" :y="y(tick) + 4" text-anchor="end">{{ axisText(tick) }}</text>
          <text v-for="tick in xTicks" :key="tick" :x="x(tick)" :y="HEIGHT - 6" text-anchor="middle">{{ formatAxisTime(tick, hours) }}</text>
        </g>
        <template v-for="path in paths" :key="path.key">
          <path v-if="path.fill" :d="path.fill" :fill="path.color" fill-opacity="0.15" />
          <path
            :d="path.line"
            :stroke="path.color"
            :stroke-dasharray="path.dashed ? '5 4' : 'none'"
            fill="none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </template>
        <template v-if="nearest">
          <line :x1="x(nearest.t)" :x2="x(nearest.t)" :y1="M.top" :y2="M.top + INNER_HEIGHT" stroke="currentColor" stroke-opacity="0.35" />
          <template v-for="s in series" :key="s.key">
            <circle v-if="isNumber(nearest[s.key])" :cx="x(nearest.t)" :cy="y(nearest[s.key])" r="4" :fill="s.color" class="uk-dot" />
          </template>
        </template>
        <rect
          class="uk-hit"
          role="slider"
          tabindex="0"
          :aria-label="label"
          :aria-valuemin="0"
          :aria-valuemax="readings.length - 1"
          :aria-valuenow="nearest ? readings.indexOf(nearest) : readings.length - 1"
          :aria-valuetext="spoken"
          :x="M.left"
          :y="M.top"
          :width="width - M.left - M.right"
          :height="INNER_HEIGHT"
          @pointermove="followPointer"
          @pointerleave="hide"
          @focus="showReading(readings.length - 1)"
          @keydown="followKeys"
          @blur="hide"
        />
      </template>
    </svg>
    <ChartTip :tip="tip" :width="width" />
  </div>
</template>
