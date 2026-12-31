import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (f) => fs.readFileSync(f, 'utf8')
const load = (f) => JSON.parse(read(f))
const languages = load('src/locales/languages.json')
const en = load('src/locales/en.json')
const examples = load('examples/react/labels.json')
const vars = (v) => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
assert.deepEqual(Object.keys(examples).sort(), Object.keys(languages).sort())
for (const [tag, boot] of Object.entries(languages)) {
  const messages = load('src/locales/' + tag + '.json')
  assert.deepEqual(Object.keys(en).sort(), Object.keys(messages).sort(), tag + ' keys')
  assert.deepEqual(Object.keys(examples[tag]).sort(), Object.keys(examples.en).sort())
  assert.equal(boot.retry, messages.retry)
  for (const key of Object.keys(en)) {
    const value = messages[key]
    const label = tag + '.' + key
    assert.ok(typeof value === 'string' && value.trim(), label + ' must have text')
    if (tag === 'en' || tag === 'ko') assert.doesNotMatch(value, /\p{Script=Han}/u, label)
    if (tag !== 'en' && key.startsWith('action_')) assert.notEqual(value, en[key], label)
    assert.deepEqual(vars(en[key]), vars(value), label + ' interpolation mismatch')
  }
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
  'keys per locale across',
  Object.keys(languages).join(', '),
)
