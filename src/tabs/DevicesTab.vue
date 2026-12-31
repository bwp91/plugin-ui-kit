<script setup lang="ts">
import type { Component } from 'vue'

import type { PluginConfig } from '../config.js'
import type { Device, DeviceConfig } from '../devices.js'
import type { DeviceField } from '../ui.js'

import { computed, onMounted, ref } from 'vue'

import ActionRow from '../components/ActionRow.vue'
import SelectBox from '../components/SelectBox.vue'
import StatusDot from '../components/StatusDot.vue'
import { changeConfig, NO_CHANGE, readConfig } from '../config.js'
import {
  addEntry,
  countEntries,
  deviceKey,
  findEntry,
  hasExtraSettings,
  isHidden,
  readDevices,
  removeAllEntries,
  removeEntry,
  setHidden,
} from '../devices.js'
import { getHost, showError, withSpinner } from '../host.js'

const props = defineProps<{
  actions?: Component
  active: boolean
  config?: DeviceConfig
  fields: DeviceField[]
  filter?: (device: Device) => boolean
  header?: Component
  note?: string
  pluginName: string
  source?: 'hap' | 'matter'
}>()

const devices = ref<Device[]>([])
const selectedKey = ref<string>()
const pluginConfig = ref<PluginConfig>()
const isLoaded = ref(false)

const device = computed(() => devices.value.find(x => deviceKey(x) === selectedKey.value))
const options = computed(() => devices.value.map(x => ({
  text: x.displayName,
  value: deviceKey(x),
})))
const rows = computed(() => props.fields.filter(field => !field.picture && device.value && (!field.show || field.show(device.value))))
const pictures = computed(() => props.fields.flatMap(field => (device.value && field.picture?.(device.value)) || []))

const found = computed(() => props.config && device.value
  ? findEntry(pluginConfig.value, props.config, device.value)
  : null)
const hidden = computed(() => !!props.config && !!device.value && isHidden(props.config, device.value, found.value?.entry))
const canHide = computed(() => !!(props.config?.hideKey || props.config?.setHidden))
const total = computed(() => props.config
  ? countEntries(pluginConfig.value, props.config)
  : 0)
const removeWarning = computed(() => found.value && hasExtraSettings(props.config!, device.value!, found.value.entry)
  ? 'This entry has extra settings which will be lost. Click again to remove it.'
  : undefined)
const removeAllWarning = computed(() => total.value
  ? `Any settings on these entries will be lost. Click again to remove all ${total.value} ${total.value === 1
    ? 'entry'
    : 'entries'}.`
  : undefined)

function textOf(field: DeviceField): string {
  const value = field.value?.(device.value!)
  return value === undefined || value === null || value === ''
    ? 'N/A'
    : String(value)
}

/** Does one change to the settings, and shows the newest settings after it, also when nothing was changed. */
async function change(work: (config: PluginConfig) => unknown): Promise<void> {
  try {
    await changeConfig(work)
    pluginConfig.value = await readConfig()
  } catch (error) {
    showError(error)
  }
}

const { toast } = getHost()

async function addDevice(): Promise<void> {
  const chosen = device.value!
  await change(async (newest) => {
    // Look again: the settings can have changed since the button was drawn
    if (findEntry(newest, props.config!, chosen)) {
      toast.info(`${chosen.displayName} is already in the config.`, 'Not Added')
      return NO_CHANGE
    }
    if (!await addEntry(newest, props.config!, chosen)) {
      toast.error(`Unsupported device: ${chosen.displayName}`, 'Cannot Add Device')
      return NO_CHANGE
    }
    toast.success(`${chosen.displayName} added - press Save to apply.`, 'Added To Config')
  })
}

async function removeDevice(): Promise<void> {
  const chosen = device.value!
  await change((newest) => {
    const entry = findEntry(newest, props.config!, chosen)
    if (!entry) {
      toast.info(`${chosen.displayName} is not in the config.`, 'Not Removed')
      return NO_CHANGE
    }
    removeEntry(newest, entry)
    toast.success(`${chosen.displayName} removed - press Save to apply.`, 'Removed From Config')
  })
}

async function toggleHidden(): Promise<void> {
  const chosen = device.value!
  const hide = !hidden.value
  await change(async (newest) => {
    // The setting to hide a device lives in its entry, so a device that has none gets one
    const entry = findEntry(newest, props.config!, chosen) ?? (hide
      ? await addEntry(newest, props.config!, chosen)
      : null)
    if (!entry) {
      if (hide) {
        toast.error(`Unsupported device: ${chosen.displayName}`, 'Cannot Hide Device')
      }
      return NO_CHANGE
    }
    setHidden(props.config!, chosen, entry.entry, hide)
    toast.success(
      `${chosen.displayName} will be ${hide ? 'hidden from' : 'shown in'} HomeKit - press Save to apply.`,
      hide ? 'Device Hidden' : 'Device Unhidden',
    )
  })
}

async function addAll(): Promise<void> {
  await change(async (newest) => {
    const count = { added: 0, known: 0, unsupported: 0 }
    for (const each of devices.value) {
      if (!props.config!.idOf(each)) {
        continue
      }
      if (findEntry(newest, props.config!, each)) {
        count.known += 1
      } else if (await addEntry(newest, props.config!, each)) {
        count.added += 1
      } else {
        count.unsupported += 1
      }
    }
    if (!count.added) {
      toast.info('All devices are already in the config.', 'Nothing To Add')
      return NO_CHANGE
    }
    toast.success([
      `${count.added} device(s) added`,
      `${count.known} already in the config`,
      ...(count.unsupported
        ? [`${count.unsupported} unsupported`]
        : []),
    ].join(', ').concat(' - press Save to apply.'), 'Added To Config')
  })
}

async function removeAll(): Promise<void> {
  await change((newest) => {
    const count = countEntries(newest, props.config!)
    if (!count) {
      toast.info('There are no devices in the config.', 'Nothing To Remove')
      return NO_CHANGE
    }
    removeAllEntries(newest, props.config!)
    toast.success(`${count} device ${count === 1
      ? 'entry'
      : 'entries'} removed - press Save to apply.`, 'Removed From Config')
  })
}

onMounted(async () => {
  try {
    await withSpinner(async () => {
      devices.value = (await readDevices(props.source)).filter(props.filter ?? (() => true))
      pluginConfig.value = await readConfig()
      selectedKey.value = devices.value.length
        ? deviceKey(devices.value[0])
        : undefined
    })
  } catch (error) {
    showError(error)
  }
  isLoaded.value = true
})
</script>

<template>
  <div v-if="isLoaded">
    <component :is="header" v-if="header && devices.length" :devices="devices" />
    <SelectBox v-model="selectedKey" label="Device" :options="options" empty="No Devices" />

    <template v-if="device">
      <ul v-if="config || actions" class="list-group mt-4 mx-0">
        <template v-if="config">
          <ActionRow
            title="Add All Devices"
            text="Add all devices to the config that are not already in the config."
            label="Add all devices to the config"
            @run="addAll"
          />
          <ActionRow
            title="Remove All Devices"
            text="Remove every device from the plugin config."
            label="Remove all devices from the config"
            :confirm="removeAllWarning"
            @run="removeAll"
          />
          <ActionRow
            v-if="found"
            :key="`remove-${selectedKey}`"
            title="Remove This Device"
            text="Remove this device from the plugin config."
            label="Remove this device from the config"
            :confirm="removeWarning"
            @run="removeDevice"
          />
          <ActionRow
            v-else
            title="Add This Device"
            text="Add this device to the plugin config."
            label="Add this device to the config"
            @run="addDevice"
          />
          <ActionRow
            v-if="canHide"
            :title="hidden ? 'Show This Device' : 'Hide This Device'"
            :text="hidden
              ? 'Show this device in HomeKit again. The config entry is kept.'
              : 'Hide this device from HomeKit. This adds the device to the config if needed.'"
            :label="hidden ? 'Show this device in HomeKit' : 'Hide this device from HomeKit'"
            @run="toggleHidden"
          />
        </template>
        <component
          :is="actions"
          v-if="actions"
          :device="device"
        />
      </ul>

      <table class="table w-100 mt-4 uk-table">
        <thead>
          <tr class="table-active">
            <th scope="col">
              Device Name
            </th>
            <th scope="col">
              {{ device.displayName }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="field in rows" :key="field.label">
            <th scope="row">
              {{ field.label }}
            </th>
            <td>
              <StatusDot v-if="field.status" :good="!!field.status(device)">
                {{ (field.statusText ?? ['Yes', 'No'])[field.status(device) ? 0 : 1] }}
              </StatusDot>
              <a
                v-else-if="field.link?.(device)"
                :href="field.link(device)!.url"
                target="_blank"
                rel="noreferrer noopener"
                class="primary-text"
              >{{ field.link(device)!.text }}</a>
              <template v-else>
                {{ textOf(field) }}
              </template>
            </td>
          </tr>
          <tr v-for="picture in pictures" :key="picture">
            <td colspan="2" class="text-center">
              <img :src="picture" alt="" class="uk-picture">
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <p v-if="note" class="text-center mt-3">
      {{ note }}
    </p>
  </div>
</template>
