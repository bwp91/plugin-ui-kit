# plugin-ui-kit

The shared settings page for the plugins of `@homebridge-plugins`.

A plugin only describes what is different about it. The page itself, the tabs, the buttons and the look come from here.

## How it works

- A plugin has a folder `ui`:
  - `main.ts` describes the page: name, logo, tabs, and which details a device has.
  - `*.vue` files are only for things that no other plugin has, such as a dashboard.
  - `sample.ts` has made-up data, for the preview and the tests.
  - `page.test.ts` has the tests.
- `ui-kit build` makes one normal web page out of that. It goes to the `public` folder that the Homebridge UI opens.
- Users get only that finished page. This package is a **dev** dependency: a plugin needs it to be built, and not to run.
- The page is not made smaller, so anyone can read the published code. It loads nothing from the internet.

## The smallest page

```ts
import { basicFields, definePluginUi, devicesTab, settingsTab, supportTab } from '@bwp91/plugin-ui-kit'

import logo from '../branding/logo.png'

export default definePluginUi({
  name: 'homebridge-example',
  logo: { src: logo, width: '60%' },
  firstConfig: { name: 'Example' },
  tabs: [
    settingsTab(),
    devicesTab({
      fields: [
        {
          label: 'Serial Number',
          value: device => device.context.serialNumber
        },
        {
          label: 'Online',
          status: device => device.context.isOnline
        },
      ],
    }),
    supportTab(),
  ],
})
```

`basicFields` are the serial number, model and firmware version. They come from `context`, or else from what Homebridge itself remembers.

The text of the Support tab is the README of the plugin, from `### Plugin Information` on. There is no second copy to keep up to date.

### Buttons to add, remove and hide devices

Give `devicesTab` a `config` that says how the plugin keeps its devices. See `DeviceConfig` in [`src/devices.ts`](src/devices.ts) for all choices.

```ts
devicesTab({
  fields: [],
  config: {
    lists: ['options.devices'],
    idKey: 'deviceId',
    idOf: device => device.context.id,
    newEntry: device => ({ deviceId: device.context.id, name: device.displayName }),
    hideKey: 'ignoreDevice',
  },
})
```

### More in the My Devices tab

- `filter` leaves out what is not a device
- `header` is a component above the list, about all devices
- `actions` is a component with more `ActionRow`s for the chosen device

### An own tab

```ts
{ id: 'energy', label: 'Energy', component: Energy }
```

`Energy.vue` can use these parts, so it looks like the other plugins:

- `ActionRow`: a text with a button behind it, which can ask "are you sure?" first
- `SelectBox`, `ButtonChoice`, `StatusDot`
- `ChartCard`, `StatTiles`, `LineChart`, `BarChart`, `TimelineChart`
  - A bar in `BarChart` can have `parts`, each with its own colour. The colours are `var(--uk-series-1)` to `var(--uk-series-8)`, always from 1 on
- the style `uk-small-table` for a small table, and `uk-muted` for less important text

And these functions:

- `readConfig()` reads the settings, with changes that are not saved yet
- `changeConfig(config => { … })` changes them. All other settings stay as they are, and the user still has to press Save
- `useConfig()` gives the settings as they are right now, to show something from them. It follows what the user types in the form
- `request('/path', data)` asks the plugin's own `server.js` something
- `withSpinner`, `showError`, `copyText`

### Settings from an older version

`prepare` in `definePluginUi` changes old settings to how they look now, before the page opens. It works like the function for `changeConfig`.

## Commands

Run these in the folder of a plugin.

| Command | What it does |
| --- | --- |
| `npx ui-kit adopt` | prepares a plugin that does not use this package yet |
| `npx ui-kit preview` | shows the page in a browser, without Homebridge |
| `npx ui-kit check` | looks for type errors |
| `npx ui-kit build` | makes the page, and stops when it breaks one of our rules |

## Tests

```ts
import { openPage } from '@bwp91/plugin-ui-kit/testing'

const { click, host, text } = await openPage(ui, sample, 'Example')
await click('My Devices')
await click('Add this device to the config')
expect(host.save()).toEqual([/* what is in config.json now */])
```

`host` is a pretend Homebridge UI. It treats settings like the real one: new settings are laid over the old ones, so a setting that is only left out stays. `changeConfig` takes care of that.

## A change for all plugins

1. Change it here, with a test, and publish a new version.
2. Each plugin takes it with a normal dependency update, `npm update @bwp91/plugin-ui-kit`, and its next release has it.
