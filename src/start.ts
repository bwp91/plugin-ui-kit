import type { App } from 'vue'

import type { PluginUi } from './ui.js'

import { createApp } from 'vue'

import { showError } from './host.js'
import Page from './Page.vue'

import './style.css'

/** Puts the settings page of a plugin on the screen. The build calls this, a plugin does not have to. */
export function startPluginUi(ui: PluginUi, element: Element | string): App {
  const app = createApp(Page, { ui })
  // An error in any tab tells the user, and does not leave a half drawn page without a word
  app.config.errorHandler = error => showError(error)
  app.mount(element)
  return app
}
