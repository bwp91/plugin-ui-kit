/**
 * Finding, adding, removing and hiding devices in the settings. No page here, so it is easy to test.
 */

import type { CachedAccessory, CachedMatterAccessory } from '@homebridge/plugin-ui-utils/ui.interface'

import type { PluginConfig } from './config.js'

import { getHost } from './host.js'

/** A device that Homebridge remembers for this plugin. `context` holds what the plugin itself stored about it. */
export type Device = Omit<Partial<CachedAccessory> & Partial<CachedMatterAccessory>, 'context'> & {
  context: Record<string, any>
  displayName: string
}

export type ConfigEntry = Record<string, any>

/** Tells the My Devices tab how the devices are kept in the settings of this plugin. */
export interface DeviceConfig {
  /** The lists that hold devices, such as `['wemoLights', 'wemoOutlets']`, or `['options.devices']` for a list inside another setting. */
  lists: string[]
  /** The setting in an entry that says which device it is, such as `serialNumber`. */
  idKey: string
  /** The id of a device. A device without one cannot be added. */
  idOf: (device: Device) => string | undefined
  /** Only when the plugin itself takes an id exactly as it is typed, without spaces. Otherwise capitals and separators make no difference. */
  exactId?: boolean
  /** The entry for a new device. Only settings that are not in here count as "extra settings" when an entry is removed. */
  newEntry: (device: Device) => ConfigEntry
  /** The list a new device goes to. Not needed with one list. Return `null` when the plugin does not know this device. */
  listFor?: (device: Device) => Promise<string | null> | string | null
  /** The setting that hides a device from HomeKit, such as `ignoreDevice`. Without it there is no button to hide a device. */
  hideKey?: string
  /** Only when hiding is more than one switch, such as for the sensors of a hub that share one entry. */
  isHidden?: (entry: ConfigEntry, device: Device) => boolean
  setHidden?: (entry: ConfigEntry, device: Device, hidden: boolean) => void
}

export interface FoundEntry {
  entry: ConfigEntry
  index: number
  list: string
}

/** Ids are compared without capitals and separators, so an id that was typed by hand still counts as the same device. */
export function looseId(id: unknown): string {
  return String(id ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '')
}

/** These names reach the inside of every object in the page, and not a setting. */
function settingName(name: string): string {
  if (name === '__proto__' || name === 'constructor' || name === 'prototype') {
    throw new Error(`"${name}" can not be used as the name of a setting`)
  }
  return name
}

/** The object that holds a list, and the name of the list in it. `options.devices` is `devices` in `config.options`. */
function locate(config: PluginConfig, path: string, create: boolean): { holder: Record<string, any> | undefined, key: string } {
  const parts = path.split('.').map(settingName)
  const key = parts.pop()!
  let holder: Record<string, any> | undefined = config
  for (const part of parts) {
    if (!holder![part] || typeof holder![part] !== 'object') {
      if (!create) {
        return { holder: undefined, key }
      }
      holder![part] = {}
    }
    holder = holder![part]
  }
  return { holder, key }
}

function getList(config: PluginConfig, path: string): ConfigEntry[] {
  const { holder, key } = locate(config, path, false)
  return Array.isArray(holder?.[key])
    ? holder[key]
    : []
}

export function findEntry(config: PluginConfig | undefined, settings: DeviceConfig, device: Device): FoundEntry | null {
  const clean = settings.exactId
    ? (value: unknown) => String(value ?? '').replace(/\s+/g, '')
    : looseId
  const id = clean(settings.idOf(device))
  if (!config || !id) {
    return null
  }
  for (const list of settings.lists) {
    const entries = getList(config, list)
    const index = entries.findIndex(entry => entry && clean(entry[settings.idKey]) === id)
    if (index !== -1) {
      return { entry: entries[index], index, list }
    }
  }
  return null
}

/** Adds a device, and returns `null` when the plugin does not know where it belongs. */
export async function addEntry(config: PluginConfig, settings: DeviceConfig, device: Device): Promise<FoundEntry | null> {
  const list = settings.listFor
    ? await settings.listFor(device)
    : settings.lists[0]
  if (!list) {
    return null
  }
  const { holder, key } = locate(config, list, true)
  if (!Array.isArray(holder![key])) {
    holder![key] = []
  }
  const entry = settings.newEntry(device)
  const index = holder![key].push(entry) - 1
  return { entry, index, list }
}

export function removeEntry(config: PluginConfig, found: FoundEntry): void {
  const { holder, key } = locate(config, found.list, false)
  holder![key].splice(found.index, 1)
  // An empty list has no use, and leaves clutter in the settings
  if (!holder![key].length) {
    delete holder![key]
  }
}

/** Settings of an entry that a user would lose when it is removed. */
export function hasExtraSettings(settings: DeviceConfig, device: Device, entry: ConfigEntry): boolean {
  const own = Object.keys(settings.newEntry(device))
  return Object.keys(entry).some(key => !own.includes(key))
}

export function countEntries(config: PluginConfig | undefined, settings: DeviceConfig): number {
  return config
    ? settings.lists.reduce((total, list) => total + getList(config, list).length, 0)
    : 0
}

export function removeAllEntries(config: PluginConfig, settings: DeviceConfig): void {
  for (const list of settings.lists) {
    const { holder, key } = locate(config, list, false)
    if (holder) {
      delete holder[key]
    }
  }
}

export function isHidden(settings: DeviceConfig, device: Device, entry: ConfigEntry | undefined): boolean {
  if (!entry) {
    return false
  }
  return settings.isHidden
    ? settings.isHidden(entry, device)
    : !!settings.hideKey && !!entry[settings.hideKey]
}

export function setHidden(settings: DeviceConfig, device: Device, entry: ConfigEntry, hidden: boolean): void {
  if (settings.setHidden) {
    settings.setHidden(entry, device, hidden)
  } else if (hidden) {
    entry[settings.hideKey!] = true
  } else {
    // Take the setting out, and do not store `false`, so the entry stays clean
    delete entry[settings.hideKey!]
  }
}

/** The devices Homebridge remembers for this plugin, sorted by name. */
export async function readDevices(source: 'hap' | 'matter' = 'hap'): Promise<Device[]> {
  const host = getHost()
  let devices: Device[]
  if (source === 'matter') {
    devices = typeof host.getCachedMatterAccessories === 'function'
      ? await host.getCachedMatterAccessories() as unknown as Device[]
      : []
  } else {
    // Homebridge UI versions before v4.37.0 (2021) do not have this, so some plugins answer it in their own server.js
    devices = typeof host.getCachedAccessories === 'function'
      ? await host.getCachedAccessories() as unknown as Device[]
      : await host.request('/getCachedAccessories')
  }
  return devices
    .map(device => ({ ...device, context: device.context ?? {}, displayName: device.displayName ?? '' }))
    .sort((a, b) => a.displayName.toLowerCase().localeCompare(b.displayName.toLowerCase()))
}

export type DeviceInfo = 'Firmware Revision' | 'Manufacturer' | 'Model' | 'Serial Number'

/** What Homebridge itself remembers about a device, also when the plugin stored nothing in `context`. */
export function deviceInfo(device: Device, name: DeviceInfo): string | undefined {
  const services: any[] = (device as { services?: any[] }).services ?? []
  return services
    .find(service => service.constructorName === 'AccessoryInformation')
    ?.characteristics
    ?.find((characteristic: any) => characteristic.displayName === name)
    ?.value
}

export function deviceKey(device: Device): string {
  return String(device.UUID ?? device.uuid ?? device.displayName)
}
