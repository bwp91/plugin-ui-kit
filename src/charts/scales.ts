/** The sums behind the charts, and how dates and numbers are written on them. */

import type { Ref } from 'vue'

import { onBeforeUnmount, onMounted, ref } from 'vue'

export interface LineSeries {
  key: string
  label: string
  color: string
  dashed?: boolean
}

export interface StatTile {
  label: string
  value: string
}

export interface TimelineBar {
  from: number
  to: number
  color: string
  /** What was on, such as `Pump 1 high`. */
  label: string
}

export interface TimelineLane {
  label: string
  title?: string
  bars: TimelineBar[]
}

export interface ChartBar {
  t: number
  value: number
  /** What the bar is made of, from the bottom to the top. Without it, the bar has one colour. */
  parts?: { label: string, value: number, color: string }[]
}

export interface TipRow {
  value: string
  label?: string
  color?: string
  dashed?: boolean
}

export interface Tip {
  title: string
  rows: TipRow[]
  x: number
  y: number
}

const HOUR = 3600e3

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits })
}

export function formatClock(time: number): string {
  return new Date(time).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function formatDay(time: number): string {
  return new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', weekday: 'short' })
}

export function formatWhen(time: number): string {
  return `${formatDay(time)}, ${formatClock(time)}`
}

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000)
  if (minutes < 60) {
    return `${minutes} min`
  }
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)} h${rest
    ? ` ${rest} min`
    : ''}`
}

/** The text below the chart: the time for one day, the day of the week for one week, and else the date. */
export function formatAxisTime(time: number, hours: number): string {
  if (hours <= 24) {
    return formatClock(time)
  }
  return new Date(time).toLocaleDateString(undefined, hours <= 168
    ? { weekday: 'short' }
    : { day: 'numeric', month: 'short' })
}

/** Round numbers for the lines of the chart, from at most `min` to at least `max`. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    min -= 1
    max += 1
  }
  const raw = (max - min) / count
  const size = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map(m => m * size).find(s => s >= raw) ?? raw
  const ticks: number[] = []
  for (let value = Math.floor(min / step) * step; value <= max + step * 0.001; value += step) {
    ticks.push(Math.round(value * 1000) / 1000)
  }
  if (ticks.at(-1)! < max) {
    ticks.push(ticks.at(-1)! + step)
  }
  return ticks
}

/** Moments for the texts below the chart, on whole hours or at midnight. */
export function timeTicks(from: number, to: number, hours: number): number[] {
  const step = hours <= 24
    ? 4 * HOUR
    : hours <= 168
      ? 24 * HOUR
      : 5 * 24 * HOUR
  const start = new Date(from)
  if (hours <= 24) {
    start.setMinutes(0, 0, 0)
    start.setHours(Math.ceil(start.getHours() / 4) * 4)
  } else {
    start.setHours(24, 0, 0, 0)
  }
  const ticks: number[] = []
  for (let time = start.getTime(); time <= to; time += step) {
    ticks.push(time)
  }
  return ticks
}

/** Leaves out texts when there is no room for all of them, such as on a phone. `perText` is the space that one needs. */
export function thinOut(ticks: number[], width: number, perText = 62): number[] {
  const every = Math.max(1, Math.ceil(ticks.length * perText / width))
  return ticks.filter((_, index) => index % every === 0)
}

/** How wide a chart can be. It follows the size of the window. */
export function useWidth(box: Ref<HTMLElement | null>): Ref<number> {
  const width = ref(600)
  const measure = () => {
    width.value = Math.max(280, box.value?.clientWidth || 600)
  }
  let observer: ResizeObserver | undefined
  onMounted(() => {
    measure()
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(measure)
      observer.observe(box.value!)
    }
  })
  onBeforeUnmount(() => observer?.disconnect())
  return width
}
