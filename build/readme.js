/**
 * Makes the text of the Support tab from the README of the plugin, so the two always say the same.
 *
 * It takes everything from "### Plugin Information" on. HTML in the README is shown as text and is not used.
 */

import MarkdownIt from 'markdown-it'

const markdown = new MarkdownIt({ html: false })

markdown.renderer.rules.heading_open = () => '<h5>'
markdown.renderer.rules.heading_close = () => '</h5>\n'
// The same look as the tables on the other tabs
markdown.renderer.rules.table_open = () => '<div class="uk-table-box"><table class="table uk-table">\n'
markdown.renderer.rules.table_close = () => '</table></div>\n'
markdown.renderer.rules.thead_open = () => '<thead class="table-active">\n'
markdown.renderer.rules.link_open = (tokens, index, options, env, self) => {
  // A link opens in a new window, as this page sits in a small window of the Homebridge UI
  tokens[index].attrSet('target', '_blank')
  tokens[index].attrSet('rel', 'noreferrer noopener')
  return self.renderToken(tokens, index, options)
}
// A picture would come from the internet, so there is only its text
markdown.renderer.rules.image = (tokens, index) => markdown.utils.escapeHtml(tokens[index].content)

export function supportFromReadme(readme) {
  const start = readme.search(/^### Plugin Information$/m)
  if (start === -1) {
    throw new Error('README.md has no line "### Plugin Information", and the Support tab starts there.')
  }
  return markdown.render(readme.slice(start)).trim().replace(/<blockquote>\n<p>\[!([A-Z])([A-Z]+)\]\n?/g, (_, first, rest) =>
    `<blockquote class="uk-note">\n<p><strong>${first}${rest.toLowerCase()}</strong><br>`)
}
