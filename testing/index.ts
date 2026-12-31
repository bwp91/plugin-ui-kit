/** Helpers for the tests of a plugin's settings page. They use the page like a user does: by the texts on it. */

import type { DOMWrapper, VueWrapper } from '@vue/test-utils'

import type { PluginUi } from '../src/ui.js'
import type { Sample } from './fake-host.js'

import { flushPromises, mount } from '@vue/test-utils'

import Page from '../src/Page.vue'
import { FakeHost } from './fake-host.js'

export { FakeHost } from './fake-host.js'
export type { Sample, Toast } from './fake-host.js'
/** Waits until everything that was started is done, such as a request. */
export { flushPromises } from '@vue/test-utils'

export interface OpenPage {
  host: FakeHost
  page: VueWrapper
  /** The box, list or check box with this label, or with this name for people who cannot see the page. */
  box: (label: string) => DOMWrapper<HTMLInputElement>
  /** Click the button with this text, or with this name for people who cannot see the page. */
  click: (name: string) => Promise<void>
  /** Choose something in a drop-down list, by the texts that are on the page. */
  choose: (list: string, option: string) => Promise<void>
  text: () => string
}

export async function openPage(ui: PluginUi, sample: Sample = {}, alias = 'Test'): Promise<OpenPage> {
  const host = new FakeHost(sample, alias)
  window.homebridge = host
  const page = mount(Page, {
    attachTo: document.body,
    props: { ui },
  })
  await flushPromises()

  return {
    host,
    page,
    box(name) {
      // The star of a field that has to be filled in is not a part of its name
      const label = page.findAll('label').find(x => x.isVisible() && x.text().replace(/\*$/, '') === name)
      const id = label?.attributes('for')
      const found = id
        ? page.find<HTMLInputElement>(`[id="${id}"]`)
        : label?.find('input') ?? page.findAll<HTMLInputElement>('input, select, textarea').find(x => x.isVisible() && x.attributes('aria-label') === name)
      if (!found?.exists()) {
        throw new Error(`There is no box "${name}"`)
      }
      return found
    },
    async choose(list, option) {
      const select = page.find(`select[aria-label="${list}"]`)
      const found = select.findAll('option').find(x => x.text() === option)
      if (!found) {
        throw new Error(`"${list}" has no choice "${option}"`)
      }
      await found.setValue()
      await flushPromises()
    },
    async click(name) {
      const button = page.findAll('button').find(x => x.isVisible() && (x.text() === name || x.attributes('aria-label') === name))
      if (!button) {
        throw new Error(`There is no button "${name}"`)
      }
      await button.trigger('click')
      await flushPromises()
    },
    text: () => page.text(),
  }
}
