/**
 * The link to the Homebridge UI. It puts `window.homebridge` on the page before our code runs.
 */

import type { IHomebridgePluginUi } from '@homebridge/plugin-ui-utils/ui.interface'

export function getHost(): IHomebridgePluginUi {
  return window.homebridge
}

/** The text of anything that can be thrown. A failed request rejects with a plain object, not with an Error. */
export function errorText(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && message
    ? message
    : String(error)
}

export function showError(error: unknown, title = 'Error'): void {
  console.error(error)
  getHost().toast.error(errorText(error), title)
}

/** Shows the spinner while the work runs, and always takes it away again. */
export async function withSpinner<T>(work: () => Promise<T> | T): Promise<T> {
  getHost().showSpinner()
  try {
    return await work()
  } finally {
    getHost().hideSpinner()
  }
}

/** Ask the plugin's own `server.js` something. */
export async function request<T = any>(path: string, body?: unknown): Promise<T> {
  return await getHost().request(path, body)
}

/**
 * Copy a text. The modern way only works on https pages, and many Homebridge UIs run on plain http, so there is a second way.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Try the second way
  }
  const field = document.createElement('textarea')
  field.value = text
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.append(field)
  field.select()
  const copied = document.execCommand('copy')
  field.remove()
  return copied
}
