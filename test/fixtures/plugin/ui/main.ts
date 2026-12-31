import { definePluginUi, settingsTab, supportTab } from '../../../../src/index.js'
import logo from './logo.svg'

export default definePluginUi({
  name: 'homebridge-example',
  logo: { src: logo, width: '40%' },
  firstConfig: { name: 'Example' },
  tabs: [
    settingsTab(),
    supportTab(),
  ],
})
