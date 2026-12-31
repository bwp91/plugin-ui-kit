/** Shows the settings page of a plugin in a browser, with a pretend Homebridge around it and the data from `ui/sample.ts`. */

import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import process from 'node:process'

import { createServer } from 'vite'

import { viteConfig } from './vite-config.js'

const kitFolder = resolve(import.meta.dirname, '..')

function previewPage(root) {
  const page = readFileSync(join(kitFolder, 'preview/index.html'), 'utf8')
    .replace('__SAMPLE__', existsSync(join(root, 'ui/sample.ts'))
      ? `/@fs/${join(root, 'ui/sample.ts')}`
      : `/@fs/${join(kitFolder, 'preview/no-sample.ts')}`)
    .replace('__ALIAS__', JSON.parse(readFileSync(join(root, 'config.schema.json'), 'utf8')).pluginAlias)
    .replaceAll('__KIT__', `/@fs/${kitFolder}`)
    .replace('__UI__', `/@fs/${join(root, 'ui/main.ts')}`)
  return {
    name: 'ui-kit:preview',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/') {
          return next()
        }
        res.setHeader('Content-Type', 'text/html')
        res.end(await server.transformIndexHtml('/', page))
      })
    },
  }
}

export async function startPreview(root) {
  const config = viteConfig(root)
  const server = await createServer({
    ...config,
    appType: 'custom',
    base: '/',
    build: undefined,
    logLevel: 'info',
    // Otherwise Vite packs this package a second time, with its own copy of Vue, and the page stays empty
    optimizeDeps: {
      exclude: ['@bwp91/plugin-ui-kit'],
      include: ['vue'],
    },
    plugins: [
      ...config.plugins.filter(plugin => plugin.name !== 'ui-kit:page'),
      previewPage(root),
    ],
    server: {
      fs: { strict: false },
      host: '127.0.0.1',
      open: process.env.CI ? false : '/',
      port: 4300,
    },
  })
  await server.listen()
  server.printUrls()
}
