#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import process from 'node:process'

import { build } from 'vite'

import { problemsIn } from '../build/verify.js'
import { outputFolder, viteConfig } from '../build/vite-config.js'

const root = process.cwd()

const commands = {
  async adopt() {
    const { adopt } = await import('../build/adopt.js')
    adopt(root)
  },

  async build() {
    await build(viteConfig(root))
    const folder = outputFolder(root)
    const problems = problemsIn(folder)
    if (problems.length) {
      throw new Error(problems.join('\n'))
    }
    const files = readdirSync(folder).map(name => `${name} (${Math.ceil(statSync(join(folder, name)).size / 1024)} kB)`)
    process.stdout.write(`Settings page made in ${relative(root, folder)}: ${files.join(', ')}\n`)
  },

  check() {
    if (!existsSync(join(root, 'ui/tsconfig.json'))) {
      throw new Error('There is no ui/tsconfig.json in this plugin')
    }
    // Our own vue-tsc and TypeScript, so a plugin does not need them
    const vueTsc = join(dirname(createRequire(import.meta.url).resolve('vue-tsc/package.json')), 'bin/vue-tsc.js')
    process.exitCode = spawnSync(process.execPath, [vueTsc, '--noEmit', '-p', 'ui'], { cwd: root, stdio: 'inherit' }).status ?? 1
  },

  async preview() {
    const { startPreview } = await import('../build/preview.js')
    await startPreview(root)
  },
}

async function run() {
  const command = commands[process.argv[2]]
  if (!command) {
    throw new Error(`Use one of these in the folder of a plugin:
  ui-kit build     make the settings page
  ui-kit check     look for type errors in the ui folder
  ui-kit adopt     prepare a plugin that does not use this package yet
  ui-kit preview   show the settings page in a browser, without Homebridge`)
  }
  await command()
}

run().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
