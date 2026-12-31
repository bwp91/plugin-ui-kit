import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'

import { changeConfig, NO_CHANGE, readConfig, saveConfig, useConfig } from '../src/config.js'
import { FakeHost } from '../testing/index.js'

let host: FakeHost

beforeEach(() => {
  host = new FakeHost({
    config: {
      name: 'Wemo',
      lights: [
        { id: 'a' },
      ],
      unknown: { keep: true },
    },
  }, 'Wemo')
  window.homebridge = host
})

describe('changing the settings', () => {
  it('leaves all other settings as they were, also ones it does not know', async () => {
    await changeConfig(config => config.name = 'New')
    expect(host.save()).toEqual([
      {
        platform: 'Wemo',
        name: 'New',
        lights: [
          { id: 'a' },
        ],
        unknown: { keep: true },
      },
    ])
  })

  // The Homebridge UI lays the new settings over the old ones, so a setting that was only left out came back
  it('really removes a setting', async () => {
    await changeConfig((config) => {
      delete config.lights
    })
    expect(host.save()).toEqual([
      {
        platform: 'Wemo',
        name: 'Wemo',
        unknown: { keep: true },
      },
    ])
  })

  it('keeps what the user typed in the settings form a moment ago', async () => {
    await readConfig()
    host.typeInForm(config => config.name = 'Typed')
    await changeConfig(config => config.isOn = false)
    expect(host.save()[0]).toMatchObject({ name: 'Typed', isOn: false })
  })

  it('writes nothing when the change says so', async () => {
    await changeConfig((config) => {
      config.name = 'Not this'
      return NO_CHANGE
    })
    expect(host.blocks[0].name).toBe('Wemo')
  })

  it('does not save by itself', async () => {
    await changeConfig(config => config.name = 'New')
    expect(host.saved[0].name).toBe('Wemo')
    await saveConfig()
    expect(host.saved[0].name).toBe('New')
  })

  it('makes the first block for a new user', async () => {
    host = new FakeHost({}, 'Wemo')
    window.homebridge = host
    expect(await readConfig()).toBeUndefined()
    await changeConfig(config => config.name = 'Wemo')
    expect(host.save()).toEqual([
      { platform: 'Wemo', name: 'Wemo' },
    ])
  })

  it('keeps both of two changes at the same time', async () => {
    await Promise.all([
      changeConfig(config => config.name = 'New'),
      changeConfig(config => config.lights.push({ id: 'b' })),
    ])
    expect(host.save()[0]).toMatchObject({
      name: 'New',
      lights: [
        { id: 'a' },
        { id: 'b' },
      ],
    })
  })

  it('works again after a change that failed', async () => {
    const update = vi.spyOn(host, 'updatePluginConfig').mockRejectedValueOnce(new Error('Disconnected'))
    await expect(changeConfig(config => config.name = 'New')).rejects.toThrow('Disconnected')
    await changeConfig(config => config.name = 'Newer')
    expect(update).toHaveBeenCalledTimes(2)
    expect(host.blocks[0].name).toBe('Newer')
  })
})

describe('showing something from the settings', () => {
  it('follows a change by the page and by the settings form, until that part of the page is gone', async () => {
    const scope = effectScope()
    const config = scope.run(useConfig)!
    expect(config.value).toBeUndefined()
    await flushPromises()
    expect(config.value?.name).toBe('Wemo')

    await changeConfig(settings => settings.name = 'By the page')
    expect(config.value?.name).toBe('By the page')
    host.typeInForm(settings => settings.name = 'Typed')
    expect(config.value?.name).toBe('Typed')

    scope.stop()
    host.typeInForm(settings => settings.name = 'Too late')
    await changeConfig(settings => settings.name = 'Too late')
    expect(config.value?.name).toBe('Typed')
  })
})
