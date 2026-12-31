// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

import { beforeAll, describe, expect, it } from 'vitest'

import { supportFromReadme } from '../build/readme.js'
import { problemsIn } from '../build/verify.js'

const kit = join(import.meta.dirname, '..')
const plugin = join(import.meta.dirname, 'fixtures/plugin')
const page = join(plugin, 'dist/homebridge-ui/public')

describe('the finished page', () => {
  beforeAll(() => {
    execFileSync(process.execPath, [
      join(kit, 'bin/ui-kit.js'),
      'build',
    ], { cwd: plugin })
  }, 60000)

  it('is where the Homebridge UI looks for it', () => {
    expect(readdirSync(page).sort()).toEqual([
      'app.css',
      'app.js',
      'index.html',
      'logo.svg',
    ])
  })

  it('has a part of a page only, as the Homebridge UI puts it in its own page', () => {
    const html = readFileSync(join(page, 'index.html'), 'utf8')
    expect(html).not.toMatch(/<(?:html|head|body)/)
    expect(html).toContain('./app.js?v=1.2.3')
  })

  it('can be read by anyone, and has the text of the README', () => {
    const code = readFileSync(join(page, 'app.js'), 'utf8')
    expect(code).toContain('function openTab(')
    expect(code.split('\n').length).toBeGreaterThan(2000)
    expect(code).toContain('Plugin Information')
    expect(problemsIn(page)).toEqual([])
  })
})

describe('the look at the finished page', () => {
  it.each([
    ['app.css', '@import "https://example.com/a.css";', 'loads a style'],
    ['app.css', 'a { background: url(https://example.com/a.png) }', 'loads a picture or font'],
    ['app.js', 'const x = { src: "https://example.com/a.png" }', 'loads a file'],
    ['index.html', '<script src="https://example.com/a.js"></script>', 'loads a file'],
    ['app.js', 'eval (x)', 'eval()'],
    ['app.js', 'new Function("x")', 'Function()'],
  ])('finds a problem in %s: %s', (name, text, problem) => {
    const folder = mkdtempSync(join(tmpdir(), 'ui-kit-'))
    for (const file of ['app.css', 'app.js', 'index.html']) {
      writeFileSync(join(folder, file), file === name
        ? text
        : '')
    }
    expect(problemsIn(folder)).toEqual([
      expect.stringContaining(problem),
    ])
  })
})

describe('the text of the Support tab', () => {
  it('starts at "Plugin Information", and keeps lists, links and code', () => {
    const html = supportFromReadme(readFileSync(join(plugin, 'README.md'), 'utf8'))
    expect(html).toMatch(/^<h5>Plugin Information<\/h5>/)
    expect(html).toContain('<li>needs an <a href="https://example.com/?a=1&amp;b=2" target="_blank" rel="noreferrer noopener">account</a></li>')
    expect(html).toContain('<li>reads <code>config.json</code></li>')
    expect(html).toContain('<strong>Example</strong> devices &lt;b&gt;and&lt;/b&gt; more')
    expect(html).not.toContain('is not on the Support tab')
  })

  it('shows a note and a table', () => {
    const html = supportFromReadme(readFileSync(join(plugin, 'README.md'), 'utf8'))
    expect(html).toContain('<blockquote class="uk-note">\n<p><strong>Note</strong><br>This works at home.</p>')
    expect(html).toContain('<table class="table table-sm">')
    expect(html).toContain('<td>200</td>')
  })

  it('takes no html and no pictures', () => {
    const html = supportFromReadme(readFileSync(join(plugin, 'README.md'), 'utf8'))
    expect(html).toContain('&lt;b&gt;Not html&lt;/b&gt;, and a picture.')
  })

  it('stops the build when that part is missing', () => {
    expect(() => supportFromReadme('# Hello')).toThrow('Plugin Information')
  })
})
