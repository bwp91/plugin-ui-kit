/** Looks at the finished page before it can be published. Returns a list of problems. */

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const RULES = [
  // Links that a user can click are fine, but the page has to work without the internet
  [/@import\s+(?:url\()?["']?https?:/i, 'loads a style from the internet'],
  [/\burl\(\s*["']?https?:/i, 'loads a picture or font from the internet'],
  [/<(?:img|link|script)\s[^>]*(?:href|src)=\\?["']https?:/i, 'loads a file from the internet'],
  [/\bsrc:\s*["'`]https?:/i, 'loads a file from the internet'],
  // The rules of the "Certified by Homebridge" program
  [/\beval\s*\(/, 'runs text as code with eval()'],
  [/(?<![\w$.#])Function\s*\(/, 'runs text as code with Function()'],
  [/\b_0x[a-f\d]{4,}\b/, 'has scrambled names'],
]

export function problemsIn(folder) {
  const files = readdirSync(folder)
  const problems = ['index.html', 'app.js', 'app.css']
    .filter(name => !files.includes(name))
    .map(name => `${name} is missing`)
  for (const name of files.filter(file => /\.(?:css|html|js)$/.test(file))) {
    const text = readFileSync(join(folder, name), 'utf8')
    for (const [rule, problem] of RULES) {
      if (rule.test(text)) {
        problems.push(`${name} ${problem}`)
      }
    }
  }
  return problems
}
