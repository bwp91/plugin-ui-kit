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
  /** Extra content for the welcome page, which a user sees once. */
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

/** The rows that most plugins have. */
export const basicFields: DeviceField[] = [
  {
    label: 'Serial Number',
    value: device => device.context.serialNumber ?? deviceInfo(device, 'Serial Number'),
  },
  {
    label: 'Model',
    value: device => device.context.model ?? deviceInfo(device, 'Model'),
  },
  {
    label: 'Firmware Version',
    value: device => device.context.firmwareRevision ?? deviceInfo(device, 'Firmware Revision'),
  },
]

export interface DevicesTabOptions extends Partial<Pick<Tab, 'id' | 'label'>> {
  fields: DeviceField[]
  /** With this, the tab gets the buttons to add, remove and hide devices. */
  config?: DeviceConfig
  source?: 'hap' | 'matter'
  /** A line below the table. */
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
