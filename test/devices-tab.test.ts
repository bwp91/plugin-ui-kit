import type { PluginUi } from '../src/ui.js'
import type { Sample } from '../testing/index.js'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import { ActionRow, basicFields, definePluginUi, devicesTab, settingsTab, supportTab } from '../src/index.js'
import { openPage } from '../testing/index.js'

const accessories = [
  {
    UUID: '1',
    displayName: 'kettle',
    context: {
      serial: 'AB:12',
      type: 'plug',
      online: true,
      ip: '192.0.2.1',
    },
  },
  {
    UUID: '2',
    displayName: 'Desk Lamp',
    context: { serial: 'CD:34', type: 'light', online: false },
  },
  {
    UUID: '3',
    displayName: 'Strange Thing',
    context: { serial: 'EF:56', type: 'unknown' },
  },
]

function example(options: Record<string, unknown> = {}): PluginUi {
  return definePluginUi({
    name: 'homebridge-example',
    logo: { src: 'logo.svg', width: '40%' },
    firstConfig: { name: 'Example' },
    tabs: [
      settingsTab(),
      devicesTab({
        fields: [
          {
            label: 'Online',
            status: device => device.context.online,
          },
          {
            label: 'Serial Number',
            value: device => device.context.serial,
          },
          {
            label: 'IP Address',
            value: device => device.context.ip,
          },
          {
            label: 'Page',
            link: ({ context: { ip } }) => ip
              ? { text: 'Open', url: `http://${ip}/` }
              : null,
          },
          {
            label: 'Icon',
            picture: ({ context: { ip } }) => ip
              ? `http://${ip}/icon.png`
              : null,
          },
          {
            label: 'Only Lights',
            show: device => device.context.type === 'light',
            value: () => 'yes',
          },
        ],
        config: {
          lists: ['plugs', 'lights'],
          idKey: 'serial',
          idOf: device => device.context.serial,
          newEntry: device => ({ label: device.displayName, serial: device.context.serial }),
          listFor: async device => ({ light: 'lights', plug: 'plugs' })[device.context.type as string] ?? null,
          hideKey: 'ignore',
          ...options,
        },
      }),
      supportTab(),
    ],
  })
}

const sample: Sample = {
  accessories,
  config: {
    name: 'Example',
    plugs: [
      { label: 'Kettle', serial: 'ab12', color: 'red' },
    ],
    other: 1,
  },
}

async function openDevices(data: Sample = sample, ui = example()) {
  const opened = await openPage(ui, data, 'Example')
  await opened.click('My Devices')
  return opened
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout'],
  })
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('the details of a device', () => {
  it('sorts the devices by name, and shows the first one', async () => {
    const { page } = await openDevices()
    expect(page.findAll('option').map(option => option.text())).toEqual(['Desk Lamp', 'kettle', 'Strange Thing'])
    expect(page.find('thead').text()).toContain('Desk Lamp')
  })

  it('shows another device after a choice', async () => {
    const { choose, page } = await openDevices()
    expect(page.findAll('tbody tr').map(row => row.text())).toEqual([
      'OnlineNo',
      'Serial NumberCD:34',
      'IP AddressN/A',
      'PageN/A',
      'Only Lightsyes',
    ])
    await choose('Device', 'kettle')
    expect(page.findAll('tbody tr').map(row => row.text())).toEqual([
      'OnlineYes',
      'Serial NumberAB:12',
      'IP Address192.0.2.1',
      'PageOpen',
      '',
    ])
    expect(page.find('tbody a').attributes('href')).toBe('http://192.0.2.1/')
    expect(page.find('tbody img').attributes('src')).toBe('http://192.0.2.1/icon.png')
  })

  it('shows what a device says about itself as text, and never as html', async () => {
    const mark = '"><img src=x onerror=alert(1)>'
    const { page } = await openDevices({
      accessories: [
        {
          UUID: '1',
          displayName: mark,
          context: { serial: mark },
        },
      ],
      config: {},
    })
    expect(page.find('thead').text()).toContain(mark)
    expect(page.find('tbody').text()).toContain(mark)
    expect(page.findAll('img[src="x"]')).toHaveLength(0)
  })

  it('takes the basic details from Homebridge when the plugin did not store them', async () => {
    const services = [
      {
        constructorName: 'Switch',
        characteristics: [
          { displayName: 'Model', value: 'wrong' },
        ],
      },
      {
        constructorName: 'AccessoryInformation',
        characteristics: [
          { displayName: 'Model', value: 'X1' },
          { displayName: 'Firmware Revision', value: '1.2' },
        ],
      },
    ]
    const { page } = await openDevices(
      {
        accessories: [
          {
            UUID: '1',
            displayName: 'A',
            context: { firmwareRevision: '2.0' },
            services,
          },
        ],
        config: {},
      },
      definePluginUi({
        ...example(),
        tabs: [
          settingsTab(),
          devicesTab({ fields: basicFields }),
        ],
      }),
    )
    expect(page.findAll('tbody tr').slice(0, 3).map(row => row.text())).toEqual(['Serial NumberN/A', 'ModelX1', 'Firmware Version2.0'])
  })

  it('leaves a row out when its rule gives nothing at all', async () => {
    const { page } = await openDevices(
      {
        accessories: [
          { UUID: '1', displayName: 'Lamp', context: {} },
        ],
        config: {},
      },
      definePluginUi({
        ...example(),
        tabs: [
          settingsTab(),
          devicesTab({
            fields: [
              {
                label: 'Address',
                show: device => device.context.hasAddress,
                value: () => 'x',
              },
              { label: 'Model' },
            ],
          }),
        ],
      }),
    )
    expect(page.findAll('tbody th').map(cell => cell.text())).toEqual(['Model'])
  })

  it('leaves out what is not a device, and shows the extra parts of a plugin', async () => {
    const header = defineComponent({
      props: ['devices'],
      setup: props => () => h('p', `${props.devices.length} devices`),
    })
    const actions = defineComponent({
      props: ['device'],
      setup: props => () => h(ActionRow, {
        buttonText: 'Go',
        disabled: props.device.context.on,
        onRun: () => props.device.context.on = true,
        text: '',
        title: 'Turn On',
      }, () => `done: ${!!props.device.context.on}`),
    })
    const { click, page } = await openDevices(
      {
        accessories: [
          { UUID: '1', displayName: 'Lamp', context: {} },
          {
            UUID: '2',
            displayName: 'Scene',
            context: { isScene: true },
          },
        ],
        config: {},
      },
      definePluginUi({
        ...example(),
        tabs: [
          settingsTab(),
          devicesTab({
            actions,
            fields: [
              {
                label: 'On',
                status: device => device.context.on,
              },
            ],
            filter: device => !device.context.isScene,
            header,
          }),
        ],
      }),
    )
    expect(page.text()).toContain('1 devices')
    expect(page.findAll('option').map(option => option.text())).toEqual(['Lamp'])
    expect(page.find('tbody').text()).toBe('OnNo')
    await click('Turn On')
    expect(page.find('tbody').text()).toBe('OnYes')
    expect(page.text()).toContain('done: true')
    expect(page.find('li button').attributes('disabled')).toBeDefined()
  })

  it('says so when there are no devices', async () => {
    const { page, text } = await openDevices({ config: {} })
    expect(text()).toContain('No Devices')
    expect(page.find('table').exists()).toBe(false)
    expect(page.find('li').exists()).toBe(false)
  })
})

describe('the devices in the settings', () => {
  it('adds a device to the list where it belongs', async () => {
    const { click, host, text } = await openDevices()
    await click('Add this device to the config')
    expect(host.save()[0]).toEqual({
      platform: 'Example',
      name: 'Example',
      plugs: [
        { label: 'Kettle', serial: 'ab12', color: 'red' },
      ],
      lights: [
        { label: 'Desk Lamp', serial: 'CD:34' },
      ],
      other: 1,
    })
    expect(text()).toContain('Remove This Device')
    expect(host.toasts.at(-1)).toMatchObject({ title: 'Added To Config', type: 'success' })
  })

  it('knows a device in the settings with an id that was typed in another way', async () => {
    const { choose, text } = await openDevices()
    await choose('Device', 'kettle')
    expect(text()).toContain('Remove This Device')
  })

  it('takes an id exactly as it is when the plugin does so too', async () => {
    const { choose, text } = await openDevices(sample, example({ exactId: true }))
    await choose('Device', 'kettle')
    expect(text()).toContain('Add This Device')
  })

  it('takes spaces out of an exact id', async () => {
    const { choose, click, host } = await openDevices(sample, example({ exactId: true }))
    await choose('Device', 'Strange Thing')
    host.typeInForm(config => config.lights = [
      { serial: ' EF: 56 ' },
    ])
    await click('Add this device to the config')
    expect(host.toasts.at(-1)).toMatchObject({ title: 'Not Added', type: 'info' })
  })

  it('does not add a device twice when the settings changed in the meantime', async () => {
    const { click, host } = await openDevices()
    host.typeInForm(config => config.lights = [
      { serial: 'CD:34' },
    ])
    await click('Add this device to the config')
    expect(host.blocks[0].lights).toHaveLength(1)
    expect(host.toasts.at(-1)).toMatchObject({ title: 'Not Added', type: 'info' })
  })

  it('does not add a device that the plugin does not know', async () => {
    const { choose, click, host } = await openDevices()
    await choose('Device', 'Strange Thing')
    await click('Add this device to the config')
    expect(host.toasts.at(-1)).toMatchObject({ title: 'Cannot Add Device', type: 'error' })
    expect(host.save()).toEqual(host.saved)
    expect(host.blocks[0]).toEqual({ platform: 'Example', ...sample.config })
  })

  it('asks before settings of an entry get lost, and forgets the question after five seconds', async () => {
    const { choose, click, host, page, text } = await openDevices()
    await choose('Device', 'kettle')
    await click('Remove this device from the config')
    expect(text()).toContain('This entry has extra settings which will be lost.')
    vi.advanceTimersByTime(5000)
    await page.vm.$nextTick()
    expect(text()).not.toContain('extra settings')
    expect(host.blocks[0].plugs).toHaveLength(1)

    await click('Remove this device from the config')
    await click('Confirm: Remove this device from the config')
    expect(host.save()[0]).toEqual({ platform: 'Example', name: 'Example', other: 1 })
  })

  it('forgets the question when another device is chosen', async () => {
    const { choose, click, host, text } = await openDevices({
      ...sample,
      config: {
        lights: [
          { serial: 'CD:34', extra: 1 },
        ],
        plugs: [
          { serial: 'AB:12', extra: 1 },
        ],
      },
    })
    await click('Remove this device from the config')
    await choose('Device', 'kettle')
    expect(text()).not.toContain('extra settings')
    await click('Remove this device from the config')
    expect(host.blocks[0].plugs).toHaveLength(1)
  })

  it('removes an entry without extra settings right away', async () => {
    const { click, host } = await openDevices()
    await click('Add this device to the config')
    await click('Remove this device from the config')
    expect(host.save()[0]).toEqual({ platform: 'Example', ...sample.config })
  })

  it('hides a device and makes an entry for it, and shows it again', async () => {
    const { click, host } = await openDevices()
    await click('Hide this device from Apple Home')
    expect(host.save()[0].lights).toEqual([
      { label: 'Desk Lamp', serial: 'CD:34', ignore: true },
    ])
    await click('Show this device in Apple Home')
    expect(host.save()[0].lights).toEqual([
      { label: 'Desk Lamp', serial: 'CD:34' },
    ])
  })

  it('adds all devices that are not there yet', async () => {
    const { click, host } = await openDevices()
    await click('Add all devices to the config')
    expect(host.save()[0]).toMatchObject({
      lights: [
        { serial: 'CD:34' },
      ],
      plugs: [
        { serial: 'ab12', color: 'red' },
      ],
    })
    expect(host.toasts.at(-1)!.message).toBe('1 device(s) added, 1 already in the config, 1 unsupported - press Save to apply.')
  })

  it('removes all devices, also after Save', async () => {
    const { click, host } = await openDevices({
      ...sample,
      config: {
        ...sample.config,
        lights: [
          { serial: 'CD:34' },
        ],
      },
    })
    await click('Remove all devices from the config')
    expect(host.blocks[0].plugs).toHaveLength(1)
    await click('Confirm: Remove all devices from the config')
    expect(host.save()[0]).toEqual({ platform: 'Example', name: 'Example', other: 1 })
    expect(host.toasts.at(-1)!.message).toBe('2 device entries removed - press Save to apply.')
  })

  it('works with a list inside another setting', async () => {
    const { click, host } = await openDevices(
      {
        accessories,
        config: {
          options: { rate: 60 },
        },
      },
      example({
        listFor: undefined,
        lists: ['options.devices'],
      }),
    )
    await click('Hide this device from Apple Home')
    expect(host.save()[0].options).toEqual({
      rate: 60,
      devices: [
        { label: 'Desk Lamp', serial: 'CD:34', ignore: true },
      ],
    })
    await click('Remove all devices from the config')
    await click('Confirm: Remove all devices from the config')
    expect(host.save()[0].options).toEqual({ rate: 60 })
  })
})
