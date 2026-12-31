import type { Device } from '../src/index.js'

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'

import {
  ActionRow,
  CheckBox,
  DataTable,
  definePluginUi,
  deviceFields,
  DeviceTable,
  FormField,
  NoticeBox,
  onlineField,
  SelectBox,
  settingsTab,
  StateBadge,
  UiCard,
} from '../src/index.js'
import { openPage } from '../testing/index.js'

afterEach(() => {
  document.body.innerHTML = ''
})

const device = {
  UUID: '1',
  displayName: 'Lamp',
  context: {
    id: 'L1',
    isOnline: true,
    model: 'M2',
    port: 80,
  },
} as unknown as Device

function rowsOf(fields: ReturnType<typeof deviceFields>) {
  return mount(DeviceTable, {
    props: { device, fields },
  }).findAll('tbody tr').map(row => row.text())
}

describe('the rows of a device', () => {
  it('have the same order and names, whatever order the plugin has', () => {
    expect(rowsOf(deviceFields({
      more: [
        {
          label: 'Port',
          value: ({ context }) => context.port,
        },
      ],
      model: ({ context }) => context.model,
      ipAddress: ({ context }) => context.ip,
      id: ({ context }) => context.id,
      online: ({ context }) => context.isOnline,
    }))).toEqual([
      'Status Online',
      'Device IDL1',
      'ModelM2',
      'IP AddressN/A',
      'Port80',
    ].map(row => expect.stringMatching(new RegExp(`^${row.replace(' Online', '\\s*Online')}$`))))
  })

  it('can have another name for the id, and two connections', () => {
    const rows = rowsOf(deviceFields({
      idLabel: 'Lock ID',
      id: ({ context }) => context.id,
      online: [
        onlineField('Cloud Status', ({ context }) => context.isOnline),
        onlineField('LAN Status', () => false),
      ],
    }))
    expect(rows[0]).toMatch(/^Cloud Status\s*Online$/)
    expect(rows[1]).toMatch(/^LAN Status\s*Offline$/)
    expect(rows[2]).toBe('Lock IDL1')
  })
})

describe('a field', () => {
  const Fields = defineComponent({
    components: { CheckBox, FormField, SelectBox },
    setup: () => ({
      isOn: ref(false),
      name: ref('a'),
      size: ref('s'),
    }),
    template: `
      <FormField v-slot="{ id }" label="Name" hint="Any name." required><input :id="id" v-model="name"></FormField>
      <FormField v-slot="{ id }" label="Size">
        <SelectBox :id="id" v-model="size" label="Size of it" :options="[{ text: 'Small', value: 's' }, { text: 'Large', value: 'l' }]" />
      </FormField>
      <CheckBox v-model="isOn" label="Use it" />
      <output>{{ name }} {{ size }} {{ isOn }}</output>`,
  })
  const open = () => openPage(definePluginUi({
    name: 'homebridge-example',
    logo: { src: 'logo.svg', width: '40%' },
    firstConfig: { name: 'Example' },
    opens: 'own',
    tabs: [
      settingsTab(),
      { id: 'own', label: 'Own', component: Fields },
    ],
  }), {
    config: { name: 'Example' },
  })

  it('belongs to its label, so a click on the label goes to the box', async () => {
    const { box, page, text } = await open()
    await box('Name').setValue('b')
    await box('Size').setValue('l')
    await box('Use it').setValue(true)
    expect(page.find('output').text()).toBe('b l true')
    expect(text()).toContain('Any name.')
    expect(new Set(page.findAll('[id]').map(each => each.attributes('id'))).size).toBe(page.findAll('[id]').length)
  })

  it('is not found by the test helper with a name that is not on the page', async () => {
    const { box } = await open()
    expect(() => box('Colour')).toThrow('There is no box "Colour"')
  })
})

describe('a line with a button', () => {
  it('shows words in place of the button when it is done', async () => {
    const row = mount(ActionRow, {
      props: { title: 'Lamp', text: 'L1', buttonText: 'Add' },
    })
    await row.find('button').trigger('click')
    expect(row.emitted('run')).toHaveLength(1)
    await row.setProps({ done: 'Added' })
    expect(row.find('button').exists()).toBe(false)
    expect(row.find('.badge').text()).toBe('Added')
  })
})

describe('the other parts', () => {
  it('have titles in a table, with numbers on the right', () => {
    const table = mount(DataTable, {
      props: {
        columns: [
          'Day',
          { text: 'kWh', end: true },
        ],
      },
    })
    expect(table.findAll('th').map(title => [
      title.text(),
      title.classes('text-end'),
    ])).toEqual([
      ['Day', false],
      ['kWh', true],
    ])
  })

  it('tell people who cannot see the page what a box is, and when something is wrong', () => {
    expect(mount(UiCard, {
      props: { title: 'Find Printers' },
    }).attributes('aria-label')).toBe('Find Printers')
    expect(mount(NoticeBox, {
      props: { kind: 'error' },
    }).attributes('role')).toBe('alert')
    expect(mount(NoticeBox, {
      props: { kind: 'info' },
    }).attributes('role')).toBe('status')
  })

  it('have a colour for each kind of badge', () => {
    const colourOf = (kind?: 'bad' | 'good' | 'warning') => mount(StateBadge, {
      props: { kind },
    }).classes().find(name => name.startsWith('text-bg'))
    expect([
      colourOf(),
      colourOf('good'),
      colourOf('bad'),
      colourOf('warning'),
    ])
      .toEqual([
        'text-bg-secondary',
        'text-bg-success',
        'text-bg-danger',
        'text-bg-warning',
      ])
  })
})
