import type { DeviceConfig } from '../src/index.js'

import { afterEach, describe, expect, it } from 'vitest'

import { addEntry, findEntry, removeEntry } from '../src/index.js'

const device = {
  displayName: 'kettle',
  context: { serial: 'AB:12' },
}

function settings(list: string): DeviceConfig {
  return {
    lists: [list],
    idKey: 'serialNumber',
    idOf: ({ context }) => context.serial,
    newEntry: ({ context }) => ({ serialNumber: context.serial }),
  }
}

describe('the name of a list', () => {
  afterEach(() => {
    delete (Object.prototype as Record<string, unknown>).devices
  })

  it.each([
    '__proto__.devices',
    'constructor.prototype.devices',
    'options.__proto__',
    'prototype',
  ])('can not be %s, as that is not a setting', async (list) => {
    const config = { platform: 'Example', options: {} }
    await expect(addEntry(config, settings(list), device)).rejects.toThrow('can not be used as the name of a setting')
    expect(() => findEntry(config, settings(list), device)).toThrow('can not be used as the name of a setting')
    expect(() => removeEntry(config, { entry: {}, index: 0, list })).toThrow('can not be used as the name of a setting')
    expect(({} as Record<string, unknown>).devices).toBeUndefined()
  })

  it('can still be a list inside another setting', async () => {
    const config = { platform: 'Example' }
    await addEntry(config, settings('options.devices'), device)
    expect(config).toEqual({
      platform: 'Example',
      options: {
        devices: [
          { serialNumber: 'AB:12' },
        ],
      },
    })
  })
})
