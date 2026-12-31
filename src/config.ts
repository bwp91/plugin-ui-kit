/**
 * The only place that reads and writes the settings of the plugin.
 *
 * Two rules keep a user's settings safe:
 *
 * 1. Read the settings again right before each change. The user may have typed something in the settings form since the last time,
 *    and an old copy would undo that.
 * 2. Say it clearly when a setting is removed. The Homebridge UI (since v5.21.0) lays the new settings over the old ones, so a
 *    setting that is only missing stays as it was. A setting with the value `undefined` does go away, on old and new versions.
 */

import type { PluginConfig } from '@homebridge/plugin-ui-utils/ui.interface'
import type { ShallowRef } from 'vue'

import { onScopeDispose, shallowRef } from 'vue'

import { getHost, showError } from './host.js'

export type { PluginConfig }

/** What `change` returns to say: do not write anything. Not simply `false`, as `config => config.on = false` returns that by accident. */
export const NO_CHANGE = Symbol('no change')

let lastChange: Promise<unknown> = Promise.resolve()

/** The parts of the page that want to know about each change. */
const watchers = new Set<(config: PluginConfig) => void>()

/** The first block of settings, or `undefined` when the plugin has none yet. */
export async function readConfig(): Promise<PluginConfig | undefined> {
  const blocks = await getHost().getPluginConfig()
  return blocks[0]
}

/**
 * Change the settings. This does not save them: the user still presses Save.
 *
 * `change` gets the newest settings and changes them directly. When it returns `NO_CHANGE`, nothing is written.
 */
export function changeConfig(change: (config: PluginConfig) => unknown): Promise<PluginConfig> {
  // One change waits for the one before it. Two at the same time would both start from the old settings, and one would get lost
  const next = lastChange.then(() => applyChange(change))
  lastChange = next.catch(() => {})
  return next
}

async function applyChange(change: (config: PluginConfig) => unknown): Promise<PluginConfig> {
  const blocks = await getHost().getPluginConfig()
  if (!blocks.length) {
    blocks.push({} as PluginConfig)
  }
  const config = blocks[0]
  const keysBefore = Object.keys(config)
  if (await change(config) === NO_CHANGE) {
    return config
  }
  for (const key of keysBefore) {
    if (!(key in config)) {
      config[key] = undefined
    }
  }
  await getHost().updatePluginConfig(blocks)
  watchers.forEach(watcher => watcher(config))
  return config
}

/**
 * The settings as they are now, for a part of the page that shows something from them. It follows each change, also what the user
 * types in the settings form. It is empty until the settings are read. Only for reading: use `changeConfig` to change something.
 */
export function useConfig(): Readonly<ShallowRef<PluginConfig | undefined>> {
  const config = shallowRef<PluginConfig>()
  const setConfig = (newConfig: PluginConfig | undefined) => {
    config.value = newConfig
  }
  const onTyped = (event: Event) => setConfig((event as MessageEvent<PluginConfig[]>).data?.[0])
  const host = getHost()
  watchers.add(setConfig)
  host.addEventListener('configChanged', onTyped)
  onScopeDispose(() => {
    watchers.delete(setConfig)
    host.removeEventListener('configChanged', onTyped)
  })
  readConfig().then(setConfig, showError)
  return config
}

/** Save now, without waiting for the user to press Save. Only for things such as a login. */
export async function saveConfig(): Promise<void> {
  await getHost().savePluginConfig()
}
