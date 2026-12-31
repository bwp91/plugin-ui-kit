import { join } from 'node:path'

import { defineConfig } from 'vitest/config'

import { uiKitFiles, vuePlugin } from './build/vite-config.js'

export default defineConfig({
  plugins: [
    vuePlugin(),
    uiKitFiles(join(import.meta.dirname, 'test/fixtures/plugin')),
  ],
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
  },
})
