/**
 * The test settings for a plugin: the page in a pretend browser, and everything else in Node, as before.
 *
 * `pluginTests` is for a plugin that already had test settings of its own.
 */

import { resolve } from 'node:path'
import process from 'node:process'

import { uiKitFiles, vuePlugin } from './vite-config.js'

const kitFolder = resolve(import.meta.dirname, '..')

export function uiKitTests(pluginTests = {}) {
  const root = process.cwd()
  const exclude = ['**/node_modules/**', '**/dist/**']
  return {
    test: {
      projects: [
        {
          test: {
            exclude: [...exclude, 'ui/**'],
            name: 'plugin',
            ...pluginTests,
          },
        },
        {
          plugins: [
            vuePlugin(),
            uiKitFiles(root),
          ],
          resolve: {
            dedupe: ['vue'],
          },
          server: {
            fs: {
              allow: [root, kitFolder],
            },
          },
          test: {
            environment: 'jsdom',
            include: ['ui/**/*.test.{js,ts}'],
            name: 'ui',
            // These are source files, so Vitest has to translate them
            server: {
              deps: {
                inline: [/ui-kit/],
              },
            },
          },
        },
      ],
    },
  }
}
