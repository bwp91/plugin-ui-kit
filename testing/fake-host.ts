/**
 * A pretend Homebridge UI, for the tests and for the preview in a browser.
 *
 * It treats the settings like the real one does (checked with Homebridge UI v5.31.0): it hands out copies, it lays new settings
 * over the old ones, and what is saved is JSON, so a setting with the value `undefined` is gone.
 */

import type {
  CachedAccessory,
  CachedMatterAccessory,
  IHomebridgePluginUi,
  IHomebridgeUiFormHelper,
  PluginConfig,
  PluginSchema,
} from '@homebridge/plugin-ui-utils/ui.interface'

export interface Sample {
  /** The settings of the plugin. Without it, the page shows what a new user sees. */
  config?: Record<string, any>
  /** What Homebridge remembers. Only the fields that the page uses are needed. */
  accessories?: (Record<string, any> & { displayName: string })[]
  matterAccessories?: (Record<string, any> & { displayName: string })[]
  /** The content of `config.schema.json`, for a page that makes a form of its own. */
  schema?: Record<string, any>
  /** The answers of the plugin's `server.js`. */
  requests?: Record<string, (body: any) => unknown>
}

export interface Toast {
  type: 'error' | 'info' | 'success' | 'warning'
  message: string
  title?: string
}

export class FakeHost extends EventTarget implements IHomebridgePluginUi {
  /** What the window holds now, with the changes that are not saved yet. */
  public blocks: PluginConfig[]
  /** What is in `config.json`. */
  public saved: PluginConfig[]
  public toasts: Toast[] = []
  public isFormShown = false
  /** The form that the page made with `createForm()`, when it is open. */
  public ownForm: { data: any, schema: any, change: (data: any) => void } | undefined
  public canSave = true
  public spinners = 0
  public lighting: 'dark' | 'light' = 'light'
  public plugin = {} as IHomebridgePluginUi['plugin']
  public serverEnv = {} as IHomebridgePluginUi['serverEnv']

  public toast = {
    error: (message: string, title?: string) => this.addToast('error', message, title),
    info: (message: string, title?: string) => this.addToast('info', message, title),
    success: (message: string, title?: string) => this.addToast('success', message, title),
    warning: (message: string, title?: string) => this.addToast('warning', message, title),
  }

  constructor(private sample: Sample = {}, private alias = 'Test') {
    super()
    this.blocks = sample.config
      ? [
          structuredClone({ platform: alias, ...sample.config }),
        ]
      : []
    this.saved = structuredClone(this.blocks)
  }

  /** The user presses the Save button of the Homebridge UI. */
  public save(): PluginConfig[] {
    this.saved = JSON.parse(JSON.stringify(this.blocks))
    this.changed()
    return this.saved
  }

  /** The user changes something in the settings form of the Homebridge UI. */
  public typeInForm(change: (config: PluginConfig) => void): void {
    change(this.blocks[0])
    this.dispatchEvent(new MessageEvent('configChanged', {
      data: structuredClone(this.blocks),
    }))
    this.changed()
  }

  public async getPluginConfig(): Promise<PluginConfig[]> {
    return structuredClone(this.blocks)
  }

  public async updatePluginConfig(blocks: PluginConfig[]): Promise<PluginConfig[]> {
    structuredClone(blocks).forEach((block, index) => {
      block.platform = this.alias
      this.blocks[index] = Object.assign(this.blocks[index] ?? {}, block)
    })
    this.blocks.length = blocks.length
    this.changed()
    return structuredClone(this.blocks)
  }

  public async savePluginConfig(): Promise<void> {
    this.save()
  }

  public async getCachedAccessories(): Promise<CachedAccessory[]> {
    return structuredClone(this.sample.accessories ?? []) as unknown as CachedAccessory[]
  }

  public async getCachedMatterAccessories(): Promise<CachedMatterAccessory[]> {
    return structuredClone(this.sample.matterAccessories ?? []) as unknown as CachedMatterAccessory[]
  }

  public async request(path: string, body?: any): Promise<any> {
    const answer = this.sample.requests?.[path]
    if (!answer) {
      // The real one rejects with a plain object too
      // eslint-disable-next-line prefer-promise-reject-errors
      return Promise.reject({ message: `Not Found: ${path}` })
    }
    return structuredClone(await answer(structuredClone(body)))
  }

  public showSchemaForm(): void {
    this.isFormShown = true
    this.changed()
  }

  public hideSchemaForm(): void {
    this.isFormShown = false
    this.changed()
  }

  public enableSaveButton(): void {
    this.canSave = true
    this.changed()
  }

  public disableSaveButton(): void {
    this.canSave = false
    this.changed()
  }

  public showSpinner(): void {
    this.spinners += 1
  }

  public hideSpinner(): void {
    this.spinners = 0
  }

  public async getPluginConfigSchema(): Promise<PluginSchema> {
    return structuredClone(this.sample.schema ?? {}) as unknown as PluginSchema
  }

  public async getAccessoryLayout(): ReturnType<IHomebridgePluginUi['getAccessoryLayout']> {
    return []
  }

  public async userCurrentLightingMode(): Promise<'dark' | 'light'> {
    return this.lighting
  }

  public async i18nCurrentLang(): Promise<string> {
    return 'en'
  }

  public async i18nGetTranslation(): Promise<Record<string, string>> {
    return {}
  }

  public createForm(schema: any, data: any): IHomebridgeUiFormHelper {
    const listeners: ((data: any) => void)[] = []
    const form = {
      change: (newData: any) => listeners.forEach(listener => listener(structuredClone(newData))),
      data: structuredClone(data),
      schema: structuredClone(schema),
    }
    this.ownForm = form
    return {
      end: () => {
        if (this.ownForm === form) {
          this.ownForm = undefined
        }
      },
      onCancel: () => {},
      onChange: (listener: (data: any) => void) => {
        listeners.push(listener)
      },
      onSubmit: () => {},
    } as unknown as IHomebridgeUiFormHelper
  }

  public endForm(): void {
    this.ownForm = undefined
  }

  public closeSettings(): void {}
  public fixScrollHeight(): void {}

  private addToast(type: Toast['type'], message: string, title?: string): void {
    this.toasts.push({ message, title, type })
    this.changed()
  }

  /** Only for the preview, which draws all of this again. */
  private changed(): void {
    this.dispatchEvent(new Event('fake-host-changed'))
  }
}
