import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = (file) => fs.readFileSync(file, 'utf8')
const withoutExamples = (text) => text.replace(/^```[^\n]*\n[\s\S]*?^```$/gm, '')

function links(text) {
  return [
    ...Array.from(text.matchAll(/\[[^\]\n]*\]\(([^)\s]+)\)/g), (match) => match[1]),
    ...Array.from(text.matchAll(/<(?:a|img)\b[^>]*?\b(?:href|src)="([^"]+)"/g), (match) => match[1]),
  ]
}

const languages = JSON.parse(read('src/locales/languages.json'))
const hosts = JSON.parse(read('examples/react/labels.json'))
const readme = (locale) => (locale === 'en' ? 'README.md' : `README.${locale}.md`)

for (const locale of Object.keys(languages)) {
  const file = readme(locale)
  test(`${file} links the no-login install command to the current release`, () => {
    const { version } = JSON.parse(read('package.json'))
    const releases = 'https://github.com/labtool-ai/labtool-motion/releases'
    const archive = `${releases}/download/v${version}/labtool-motion-${version}.tgz`
    const text = read(file)
    assert.ok(text.includes(`${releases}/tag/v${version}`), 'Missing release link')
    assert.ok(
      text.includes(`npm install "@labtool-ai/motion@${archive}"`),
      'Check the no-login install command',
    )
  })

  test(`${file} separates README languages from live editor links`, () => {
    const text = withoutExamples(read(file))
    const header = text.split(/^## /m)[0]
    const footer = text.trim().split(/\n\n+/).at(-1)
    for (const [tag, { name }] of Object.entries(languages)) {
      const link = `<a href="./${readme(tag)}" lang="${tag}">${name}</a>`
      for (const section of [header, footer]) {
        if (locale === tag) {
          assert.ok(section.includes(`<strong>${name}</strong>`), 'Highlight the current language')
          assert.ok(!links(section).includes(`./${file}`), 'Avoid linking to the current README')
        } else {
          assert.ok(section.includes(link), `Missing README switch for ${tag}`)
        }
      }
      const url = `https://labtool.ai${hosts[tag].path}motion/`
      assert.ok(header.includes(`<a href="${url}" lang="${tag}">${name}</a>`), url)
    }
  })

  test(`${file} links to its screenshots and local documentation`, () => {
    const text = withoutExamples(read(file))
    const header = text.split(/^## /m)[0]
    assert.ok(links(header).includes('./docs/images/labtool.svg'))
    for (const link of links(text)) {
      if (/^https?:/.test(link)) continue
      const [target, anchor] = link.split('#')
      const path = target || file
      let dir = '.'
      for (const part of path.replace(/^\.\//, '').split('/')) {
        assert.ok(fs.readdirSync(dir).includes(part), link)
        dir += '/' + part
      }
      assert.ok(fs.statSync(path).isFile(), link)
      if (!anchor) continue
      const document = withoutExamples(read(path))
      const headings = Array.from(document.matchAll(/^#{1,6} (.+)$/gm), ([, title]) =>
        title
          .trim()
          .toLowerCase()
          .replace(/[^\p{L}\p{N} _-]/gu, '')
          .replaceAll(' ', '-'),
      )
      assert.ok(headings.includes(anchor) || document.includes(`<a name="${anchor}">`), link)
    }
  })
}
