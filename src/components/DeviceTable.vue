<script setup lang="ts">
/** The table with the details of one device. */
import type { Device } from '../devices.js'
import type { DeviceField } from '../ui.js'

import { computed } from 'vue'

import StatusDot from './StatusDot.vue'

const props = defineProps<{ device: Device, fields: DeviceField[] }>()

const rows = computed(() => props.fields.filter(field => !field.picture && (!field.show || field.show(props.device))))
const pictures = computed(() => props.fields.flatMap(field => field.picture?.(props.device) || []))

function textOf(field: DeviceField): string {
  const value = field.value?.(props.device)
  return value === undefined || value === null || value === ''
    ? 'N/A'
    : String(value)
}
</script>

<template>
  <table class="table uk-table uk-details">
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
