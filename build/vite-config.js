/**
 * The settings for Vite, the tool that makes the page out of the `ui` folder of a plugin. Plugins have no settings of their own.
 */

import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'

import { supportFromReadme } from './readme.js'

const kitFolder = resolve(import.meta.dirname, '..')
const ENTRY = 'virtual:ui-kit/entry'
const SUPPORT = 'virtual:ui-kit/support'

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

/** Where the Homebridge UI looks for the page: the folder in `config.schema.json`, and `public` in it. */
export function outputFolder(root) {
  const { customUi, customUiPath } = readJson(join(root, 'config.schema.json'))
  if (!customUi) {
    throw new Error('config.schema.json has no "customUi": true')
  }
  return resolve(root, customUiPath ?? './homebridge-ui', 'public')
}

/** The two made-up files: one starts the page of the plugin, the other has the text of the Support tab. */
export function uiKitFiles(root) {
  return {
    name: 'ui-kit:files',
    resolveId: id => id === ENTRY || id === SUPPORT
      ? `\0${id}`
      : undefined,
    load(id) {
      if (id === `\0${ENTRY}`) {
        return `import { startPluginUi } from ${JSON.stringify(join(kitFolder, 'src/index.ts'))}
import ui from ${JSON.stringify(join(root, 'ui/main.ts'))}
startPluginUi(ui, '#app')`
      }
      if (id === `\0${SUPPORT}`) {
        const file = join(root, 'README.md')
        this.addWatchFile(file)
        return `export default ${JSON.stringify(supportFromReadme(readFileSync(file, 'utf8')))}`
      }
    },
  }
}

/** Writes `index.html`. The Homebridge UI puts it inside its own page, so it has no <html>, <head> or <body>. */
function writePage(version) {
  return {
    name: 'ui-kit:page',
    generateBundle() {
      // The version makes a browser take the new files after an update, also with an older Homebridge UI
      this.emitFile({
        type: 'asset',
        fileName: 'index.html',
        source: `<link rel="stylesheet" href="./app.css?v=${version}">
<div id="app"></div>
<script type="module" src="./app.js?v=${version}"></script>
`,
      })
    },
  }
}

export function vuePlugin() {
  return vue()
}

export function viteConfig(root) {
  const { version } = readJson(join(root, 'package.json'))
  if (!existsSync(join(root, 'ui/main.ts'))) {
    throw new Error('There is no ui/main.ts in this plugin')
  }
  return {
    base: './',
    configFile: false,
    define: {
      __VUE_OPTIONS_API__: 'false',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
    logLevel: 'warn',
    plugins: [
      vuePlugin(),
      uiKitFiles(root),
      writePage(version),
    ],
    publicDir: false,
    // Two copies of Vue on one page do not work together
    resolve: {
      dedupe: ['vue'],
    },
    root,
    build: {
      assetsInlineLimit: 0,
      cssCodeSplit: false,
      cssMinify: false,
      emptyOutDir: true,
      // Anyone can read the published code. This is also a rule of the "Certified by Homebridge" program
      minify: false,
      modulePreload: false,
      outDir: outputFolder(root),
      target: 'es2022',
      rollupOptions: {
        input: ENTRY,
        output: {
          assetFileNames: asset => asset.names?.some(name => name.endsWith('.css'))
            ? 'app.css'
            : '[name][extname]',
          entryFileNames: 'app.js',
        },
      },
    },
  }
}
