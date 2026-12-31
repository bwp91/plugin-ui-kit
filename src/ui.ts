/**
 * What a plugin fills in to get its settings page.
 */

import type { Component } from 'vue'

import type { PluginConfig } from './config.js'
import type { Device, DeviceConfig } from './devices.js'

import { markRaw } from 'vue'

import { deviceInfo } from './devices.js'
import DevicesTab from './tabs/DevicesTab.vue'
import SupportTab from './tabs/SupportTab.vue'

export interface Tab {
  /** A short name for the code, such as `devices`. */
  id: string
  /** What the button says, such as `My Devices`. */
  label: string
  /** What the tab shows. It gets `active`: is this tab open now? The Settings tab has none, as the Homebridge UI draws that form. */
  component?: Component
  props?: Record<string, unknown>
  /** Show the settings form of the Homebridge UI, made from `config.schema.json`, below the page. */
  settingsForm?: boolean
  /** Can the user press Save here? The default is yes. */
  canSave?: boolean
  /** Keep what the user chose or typed in this tab when they go to another tab. The default is to start again. */
  keep?: boolean
}

export interface PluginUi {
  /** The name of the plugin as users know it, such as `homebridge-wemo`. */
  name: string
  logo: {
    src: string
    /** How wide the logo is, such as `60%`. */
    width: string
  }
  /** The settings of a user who opens the page for the first time. */
  firstConfig: Omit<PluginConfig, 'platform'>
  /**
   * Changes settings from an older version of the plugin to how they look now, before the user sees them. It works like the function
   * for `changeConfig`: return `NO_CHANGE` when there is nothing to do.
   */
  prepare?: (config: PluginConfig) => unknown
  /**
   * What a new user has to know or do first, on the welcome page. A `<p>` is for a sentence, and a `UiCard` with an
   * `<ol class="uk-steps">` for steps. Without it, the page only says that the settings come next.
   */
  intro?: Component
  /** The tab that opens after the welcome page. The default is the first tab. */
  introOpens?: string
  /** The tab that opens for a user who has settings. The default is the first tab. */
  opens?: ((config: PluginConfig) => string) | string
  /** Extra content above every tab, such as a warning. */
  banner?: Component
  tabs: Tab[]
}

/** Gives the editor and the type check the right types, and changes nothing. */
export function definePluginUi(ui: PluginUi): PluginUi {
  return {
    ...ui,
    banner: ui.banner && markRaw(ui.banner),
    intro: ui.intro && markRaw(ui.intro),
    tabs: ui.tabs.map(tab => ({ ...tab, component: tab.component && markRaw(tab.component) })),
  }
}

export function settingsTab(options: Partial<Tab> = {}): Tab {
  return {
    id: 'settings',
    label: 'Settings',
    settingsForm: true,
    ...options,
  }
}

/** One row of the table with the details of a device. */
export interface DeviceField {
  label: string
  /** The text to show. An empty value shows `N/A`. */
  value?: (device: Device) => unknown
  /** A green dot for `true` and a red one for `false`. */
  status?: (device: Device) => unknown
  /** The words next to the dots. The default is `Yes` and `No`. */
  statusText?: [good: string, bad: string]
  link?: (device: Device) => { text: string, url: string } | null
  /** A picture over the whole width. No row when there is none. */
  picture?: (device: Device) => string | null
  /** Leave the row out for some devices. */
  show?: (device: Device) => unknown
}

/** A row with a green dot for "Online", and a red one for "Offline". */
export function onlineField(label: string, status: (device: Device) => unknown): DeviceField {
  return {
    label,
    status,
    statusText: ['Online', 'Offline'],
  }
}

type Read = (device: Device) => unknown

export interface DeviceDetails {
  /** Is the device online? For more than one connection, use a list of `onlineField`. */
  online?: DeviceField[] | Read
  id?: Read
  /** Only when the settings form has another name for the id, such as `Lock ID`. */
  idLabel?: string
  serialNumber?: Read
  manufacturer?: Read
  model?: Read
  firmware?: Read
  hardware?: Read
  ipAddress?: Read
  macAddress?: Read
  /** The rows that only this plugin has. */
  more?: DeviceField[]
  picture?: (device: Device) => string | null
}

/** The rows of the table with the details of a device. All plugins have the same names, in the same order. */
export function deviceFields({ online, idLabel = 'Device ID', more = [], picture, ...details }: DeviceDetails): DeviceField[] {
  const names = {
    id: idLabel,
    serialNumber: 'Serial Number',
    manufacturer: 'Manufacturer',
    model: 'Model',
    firmware: 'Firmware Version',
    hardware: 'Hardware Version',
    ipAddress: 'IP Address',
    macAddress: 'MAC Address',
  }
  return [
    ...(typeof online === 'function'
      ? [
          onlineField('Status', online),
        ]
      : online ?? []),
    ...Object.entries(names).flatMap(([key, label]) => {
      const value = details[key as keyof typeof names]
      return value
        ? [
            { label, value },
          ]
        : []
    }),
    ...more,
    ...(picture
      ? [
          { label: 'Picture', picture },
        ]
      : []),
  ]
}

/** The rows for a plugin that keeps the normal details in `context`, or leaves them to Homebridge. */
export const basicFields: DeviceField[] = deviceFields({
  serialNumber: device => device.context.serialNumber ?? deviceInfo(device, 'Serial Number'),
  model: device => device.context.model ?? deviceInfo(device, 'Model'),
  firmware: device => device.context.firmwareRevision ?? deviceInfo(device, 'Firmware Revision'),
})

/** The `note` for a plugin with devices that are added to the Home app on their own. Homebridge does not list those. */
export const EXTERNAL_NOTE = 'Devices that you add to the Home app one by one (external accessories) are not listed here.'

export interface DevicesTabOptions extends Partial<Pick<Tab, 'id' | 'label'>> {
  fields: DeviceField[]
  /** With this, the tab gets the buttons to add, remove and hide devices. */
  config?: DeviceConfig
  source?: 'hap' | 'matter'
  /** A line below the table, such as `EXTERNAL_NOTE`. */
  note?: string
  /** Leave out what is not a device, such as a switch that the plugin made itself. */
  filter?: (device: Device) => boolean
  /** Something above the list, about all devices. It gets `devices`. */
  header?: Component
  /**
   * More `ActionRow`s for the chosen device, below the ones to add, remove and hide it. It gets `device`, and can
   * change `device.context` when it did something to the device. The table then shows that.
   */
  actions?: Component
}

export function devicesTab({ id = 'devices', label = 'My Devices', actions, header, ...props }: DevicesTabOptions): Tab {
  return {
    id,
    label,
    component: DevicesTab,
    props: {
      ...props,
      actions: actions && markRaw(actions),
      header: header && markRaw(header),
    },
  }
}

/** The Support tab. Its text is the README of the plugin, from "Plugin Information" on, taken in at each build. */
export function supportTab(options: Partial<Tab> = {}): Tab {
  return {
    id: 'support',
    label: 'Support',
    canSave: false,
    component: SupportTab,
    ...options,
  }
}
