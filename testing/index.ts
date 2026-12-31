/** Helpers for the tests of a plugin's settings page. They use the page like a user does: by the texts on it. */

import type { VueWrapper } from '@vue/test-utils'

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
