import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import { niceTicks, thinOut } from '../src/charts/scales.js'
import { BarChart, LineChart } from '../src/index.js'

const HOUR = 3600e3
const from = new Date(2026, 0, 5).getTime()

afterEach(() => {
  document.body.innerHTML = ''
})

describe('a line chart', () => {
  const open = (values: (number | null)[]) => mount(LineChart, {
    attachTo: document.body,
    props: {
      axisText: String,
      from,
      hours: 24,
      label: 'Water chart',
      points: values.map((temp, i) => ({ t: from + i * HOUR, temp })),
      series: [
        { key: 'temp', color: 'blue', label: 'Water' },
      ],
      tipText: (value: number) => `${value} degrees`,
      to: from + 24 * HOUR,
    },
  })

  it('can be read with the arrow keys, and skips moments without a number', async () => {
    const chart = open([20, null, 22, 24])
    const area = chart.find('[role="slider"]')
    const tip = () => chart.find('[role="tooltip"]')
    await area.trigger('focus')
    expect(tip().text()).toContain('24 degrees')
    await area.trigger('keydown', { key: 'ArrowRight' })
    expect(tip().text()).toContain('24 degrees')
    await area.trigger('keydown', { key: 'ArrowLeft' })
    await area.trigger('keydown', { key: 'ArrowLeft' })
    expect(tip().text()).toContain('20 degrees')
    expect(area.attributes('aria-valuetext')).toContain('Water 20 degrees')
    await area.trigger('blur')
    expect(tip().exists()).toBe(false)
  })

  it('says so when there is nothing to draw', () => {
    const chart = open([null, null])
    expect(chart.text()).toBe('No readings in this period')
    expect(chart.find('path').exists()).toBe(false)
  })
})

it('a bar chart says what each bar is', async () => {
  const chart = mount(BarChart, {
    props: {
      bars: [
        { t: from, value: 0 },
        { t: from + HOUR, value: 2 },
      ],
      bucket: 'hour',
      hours: 24,
      tipText: (value: number) => `${value} kWh`,
    },
  })
  const bars = chart.findAll('[role="img"]')
  expect(bars).toHaveLength(2)
  // An hour without use has a place to point at, but no bar
  expect(chart.findAll('path')).toHaveLength(1)
  await bars[1].trigger('focus')
  expect(chart.find('[role="tooltip"]').text()).toContain('2 kWh')
})

it('a bar can be made of parts, which lie on top of each other', async () => {
  const chart = mount(BarChart, {
    props: {
      bars: [
        {
          t: from,
          value: 4,
          parts: [
            { color: 'blue', label: 'Washer', value: 1 },
            { color: 'red', label: 'Oven', value: 0 },
            { color: 'green', label: 'Dryer', value: 3 },
          ],
        },
      ],
      bucket: 'day',
      hours: 336,
      tipText: (value: number) => `${value} kWh`,
    },
  })
  // The highest and lowest point of each part
  const [washer, dryer, ...others] = chart.findAll('path').map((path) => {
    const [, bottom, top] = path.attributes('d')!.match(/^M[\d.]+,([\d.]+)V[\d.]+Q[\d.]+,([\d.]+)/)!.map(Number)
    return {
      bottom,
      color: path.attributes('style'),
      top,
    }
  })
  expect(others).toEqual([])
  expect(washer.color).toContain('blue')
  expect(dryer.color).toContain('green')
  expect(washer.top - dryer.bottom).toBe(2)
  expect(dryer.bottom - dryer.top).toBeCloseTo((washer.bottom - dryer.bottom) * 3)

  const bar = chart.find('[role="img"]')
  expect(bar.attributes('aria-label')).toMatch(/: 4 kWh, Dryer 3 kWh, Washer 1 kWh$/)
  await bar.trigger('focus')
  expect(chart.find('[role="tooltip"]').text()).toMatch(/4 kWh.*3 kWh\s*Dryer.*1 kWh\s*Washer/)
  expect(chart.find('[role="tooltip"]').text()).not.toContain('Oven')
})

it.each([
  [
    0,
    0.1,
    [0, 0.025, 0.05, 0.075, 0.1],
  ],
  [
    96,
    102,
    [96, 98, 100, 102],
  ],
  [
    0,
    2900,
    [0, 1000, 2000, 3000],
  ],
  [
    38,
    38,
    [37, 37.5, 38, 38.5, 39],
  ],
])('the lines of a chart from %d to %d are at round numbers', (min, max, ticks) => {
  expect(niceTicks(min, max)).toEqual(ticks)
})

it('leaves out times that do not fit below a chart', () => {
  expect(thinOut([1, 2, 3, 4, 5, 6], 600)).toEqual([1, 2, 3, 4, 5, 6])
  expect(thinOut([1, 2, 3, 4, 5, 6], 280)).toEqual([1, 3, 5])
})
