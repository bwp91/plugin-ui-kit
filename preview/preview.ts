/** The pretend Homebridge around the page in the preview: a few switches, the messages, and what would be saved. */

import type { App } from 'vue'

import type { PluginUi } from '../src/ui.js'
import type { Sample } from '../testing/fake-host.js'

import { startPluginUi } from '../src/start.js'
import { FakeHost } from '../testing/fake-host.js'

import 'bootstrap/dist/css/bootstrap.css'
import '@fortawesome/fontawesome-free/css/all.css'
import './preview.css'

export function showPreview(ui: PluginUi, sample: Sample, alias: string): void {
  document.querySelector('#preview')!.innerHTML = `
    <header>
      <label><input type="checkbox" id="dark"> Dark mode</label>
      <label><input type="checkbox" id="phone"> Phone</label>
      <label><input type="checkbox" id="new"> New user</label>
    </header>
    <main>
      <div class="window">
        <div id="page"></div>
        <div id="form">The Homebridge UI shows the settings form here.</div>
        <footer><button type="button" class="btn btn-primary" id="save">Save</button></footer>
      </div>
      <aside>
        <h6>Messages</h6><ul id="toasts"></ul>
        <h6>Settings now</h6><pre id="now"></pre>
        <h6>Saved</h6><pre id="saved"></pre>
      </aside>
    </main>`

  const find = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!
  let app: App | undefined

  const start = () => {
    app?.unmount()
    const host = new FakeHost(find<HTMLInputElement>('new').checked
      ? { ...sample, config: undefined }
      : sample, alias)
    window.homebridge = host
    const draw = () => {
      find('form').hidden = !host.isFormShown
      find<HTMLButtonElement>('save').disabled = !host.canSave
      find('now').textContent = JSON.stringify(host.blocks[0], null, 2) ?? ''
      find('saved').textContent = JSON.stringify(host.saved[0], null, 2) ?? ''
      find('toasts').replaceChildren(...host.toasts.slice(-4).map(({ message, title, type }) => {
        const item = document.createElement('li')
        item.className = type
        item.textContent = `${title ?? type}: ${message}`
        return item
      }))
    }
    host.addEventListener('fake-host-changed', draw)
    find('save').onclick = () => host.save()
    draw()
    app = startPluginUi(ui, '#page')
  }

  find('dark').onchange = () => document.body.classList.toggle('dark-mode', find<HTMLInputElement>('dark').checked)
  find('phone').onchange = () => document.body.classList.toggle('phone', find<HTMLInputElement>('phone').checked)
  find('new').onchange = start
  start()
}
