import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = (file) => fs.readFileSync(file, 'utf8')

for (const [file, translation] of [
  ['README.md', 'README.zh-CN.md'],
  ['README.zh-CN.md', 'README.md'],
]) {
  test(`${file} links to its translation, screenshots and local documentation`, () => {
    const text = read(file)
    const sections = text.trim().split(/\n\n+/)
    for (const section of [sections[1], sections.at(-1)]) {
      assert.ok(section.includes(`](./${translation})`), 'Missing language switch')
    }
    for (const [, link] of text.matchAll(/\[[^\]\n]*\]\(([^)\s]+)\)/g)) {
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
      const headings = Array.from(read(path).matchAll(/^#{1,6} (.+)$/gm), ([, title]) =>
        title
          .trim()
          .toLowerCase()
          .replace(/[^\p{L}\p{N} _-]/gu, '')
          .replaceAll(' ', '-'),
      )
      assert.ok(headings.includes(anchor), link)
    }
  })
}
