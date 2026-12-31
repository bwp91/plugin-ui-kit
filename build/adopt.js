/** Prepares a plugin for this package: scripts, dependency, ignore files and test settings. Running it twice changes nothing. */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { outputFolder } from './vite-config.js'

const kitFolder = join(import.meta.dirname, '..')
const { name, version } = JSON.parse(readFileSync(join(kitFolder, 'package.json'), 'utf8'))

function addLine(file, line, comment) {
  const text = existsSync(file)
    ? readFileSync(file, 'utf8')
    : ''
  if (!text.split('\n').includes(line)) {
    writeFileSync(file, `${text.trimEnd()}\n\n# ${comment}\n${line}\n`)
  }
}

export function adopt(root) {
  const file = join(root, 'package.json')
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  const make = 'ui-kit check && ui-kit build'
  const page = relative(root, outputFolder(root)).split('\\').join('/')

  if (page.startsWith('dist/')) {
    // A plugin in TypeScript already has a build, and makes its page in `plugin-ui`
    pkg.scripts['plugin-ui'] = make
  } else {
    // A plugin in JavaScript had no build. The page is made right before publishing, and is not in git
    pkg.scripts.build ??= make
    pkg.scripts.prepublishOnly ??= 'npm run lint && npm run build'
    addLine(join(root, '.gitignore'), page, 'the settings page, made by `npm run build`')
  }
  pkg.scripts['ui:preview'] = 'ui-kit preview'
  pkg.devDependencies = Object.fromEntries(Object.entries({ ...pkg.devDependencies, [name]: `^${version}` })
    .sort(([a], [b]) => a.localeCompare(b, 'en')))
  writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`)

  addLine(join(root, '.npmignore'), '/ui', 'the source of the settings page')

  mkdirSync(join(root, 'ui'), { recursive: true })
  for (const [from, to] of [
    ['tsconfig.json', 'ui/tsconfig.json'],
    ['vitest.config.js', 'vitest.config.js'],
  ]) {
    if (!existsSync(join(root, to)) && !existsSync(join(root, to.replace(/\.js$/, '.ts')))) {
      copyFileSync(join(kitFolder, 'build/templates', from), join(root, to))
    }
  }
}
