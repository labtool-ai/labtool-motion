import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (f) => fs.readFileSync(f, 'utf8')
const load = (f) => JSON.parse(read(f))
const en = load('src/locales/en.json'),
  zh = load('src/locales/zh-CN.json')
const vars = (v) => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort(), 'Locale key mismatch')
for (const key of Object.keys(en)) {
  assert.ok(en[key].trim() && zh[key].trim(), key + ' must have text')
  assert.doesNotMatch(en[key], /\p{Script=Han}/u, key + ' has untranslated text')
  assert.deepEqual(vars(en[key]), vars(zh[key]), key + ' interpolation mismatch')
}
const check = (key) => assert.ok(typeof en[key] === 'string', 'Missing key ' + key)
for (const [id, clip] of Object.entries(load('assets/motions/manifest.json'))) {
  check('action_' + id)
  check(clip.group)
}
for (const [, key] of read('src/index.html').matchAll(/\{\{(\w+)\}\}/g)) if (key !== 'lang') check(key)
for (const path of fs
  .readdirSync('src/editor', { recursive: true })
  .filter((n) => /\.[jt]sx?$/.test(n))) {
  const text = read('src/editor/' + path)
  for (const [, key] of text.matchAll(/\btr\(\s*['"]([A-Za-z0-9_]+)['"]\s*[,)]/g)) check(key)
  assert.doesNotMatch(text, /\p{Script=Han}/u, 'Use the locale catalogs in ' + path)
}
console.log(
  'Translation parity, templates and motion labels passed:',
  Object.keys(en).length,
  'keys per locale',
)
