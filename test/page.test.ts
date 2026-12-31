import type { PluginUi } from '../src/ui.js'

import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { definePluginUi, NO_CHANGE, settingsTab, supportTab } from '../src/index.js'
import { openPage } from '../testing/index.js'

const Notes = defineComponent({
  setup() {
    const text = ref('')
    return () => h('input', {
      'aria-label': 'Notes',
      'value': text.value,
      'onInput': (event: any) => text.value = event.target.value,
    })
  },
})

function example(options: Partial<PluginUi> = {}): PluginUi {
  return definePluginUi({
    name: 'homebridge-example',
    logo: { src: 'logo.svg', width: '40%' },
    firstConfig: { name: 'Example' },
    tabs: [
      settingsTab(),
      { id: 'notes', component: Notes, label: 'Notes' },
      supportTab(),
    ],
    ...options,
  })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('the page', () => {
  it('opens the settings, and changes nothing by doing so', async () => {
    const config = {
      name: 'Mine',
      other: {
        deep: [1, 2],
      },
    }
    const { click, host } = await openPage(example(), { config }, 'Example')
    expect(host.isFormShown).toBe(true)
    await click('Notes')
    await click('Support')
    await click('Settings')
    expect(host.save()).toEqual([
      { platform: 'Example', ...config },
    ])
  })

  it('shows the welcome page once, with the first settings ready to save', async () => {
    const { click, host, text } = await openPage(example({
      intro: defineComponent(() => () => h('p', 'Get a key first')),
    }), {}, 'Example')
    expect(text()).toContain('Thank you for installing homebridge-example')
    expect(text()).toContain('Get a key first')
    expect(host.canSave).toBe(false)
    expect(host.isFormShown).toBe(false)
    await click('Continue →')
    expect(host.isFormShown).toBe(true)
    expect(host.canSave).toBe(true)
    expect(host.save()).toEqual([
      { platform: 'Example', name: 'Example' },
    ])
  })

  it('shows the settings form only on its own tab, and Save not on Support', async () => {
    const { click, host, page, text } = await openPage(example(), { config: {} })
    await click('Support')
    expect(host).toMatchObject({ canSave: false, isFormShown: false })
    expect(page.find('[aria-current="page"]').text()).toBe('Support')
    expect(text()).toContain('Thank you for using homebridge-example')
    expect(text()).toContain('Plugin Information')
    await click('Notes')
    expect(host).toMatchObject({ canSave: true, isFormShown: false })
  })

  it('starts a tab again, or keeps what is in it when it says so', async () => {
    for (const keep of [false, true]) {
      const { click, page } = await openPage(example({
        tabs: [
          settingsTab(),
          {
            id: 'notes',
            component: Notes,
            keep,
            label: 'Notes',
          },
        ],
      }), { config: {} })
      await click('Notes')
      await page.find('input').setValue('hello')
      await click('Settings')
      await click('Notes')
      expect(page.find('input').element.value).toBe(keep
        ? 'hello'
        : '')
    }
  })

  it('works with a Homebridge UI that cannot turn off Save', async () => {
    const ui = example()
    const { host } = await openPage(ui, { config: {} })
    Object.assign(host, { disableSaveButton: undefined, enableSaveButton: undefined })
    const { click } = await openPage(ui, { config: {} })
    await click('Support')
    expect(host.toasts).toEqual([])
  })

  it('tells the user when the settings cannot be read', async () => {
    const { FakeHost } = await import('../testing/index.js')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken = vi.spyOn(FakeHost.prototype, 'getPluginConfig').mockImplementation(() =>
      // eslint-disable-next-line prefer-promise-reject-errors
      Promise.reject({ message: 'The UI is offline' }))
    const { host } = await openPage(example(), {})
    expect(host.toasts).toEqual([
      { message: 'The UI is offline', title: 'Error', type: 'error' },
    ])
    broken.mockRestore()
  })
})

describe('settings from an older version of a plugin', () => {
  const ui = example({
    opens: config => config.items ? 'settings' : 'notes',
    prepare: (config) => {
      if (config.items) {
        return NO_CHANGE
      }
      config.items = config.item
      delete config.item
    },
  })

  it('are changed before the page opens', async () => {
    const { host } = await openPage(ui, {
      config: {
        name: 'Mine',
        item: [1],
      },
    }, 'Example')
    expect(host.isFormShown).toBe(true)
    expect(host.save()).toEqual([
      {
        platform: 'Example',
        name: 'Mine',
        items: [1],
      },
    ])
  })

  it('are left alone when there is nothing to do, and for a new user', async () => {
    const { host } = await openPage(ui, {
      config: {
        items: [2],
      },
    }, 'Example')
    expect(host.save()).toEqual([
      {
        platform: 'Example',
        items: [2],
      },
    ])
    const { host: newHost } = await openPage(ui, {}, 'Example')
    expect(newHost.save()).toEqual([
      { platform: 'Example', name: 'Example' },
    ])
  })
})
