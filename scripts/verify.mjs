import fs from 'node:fs'
import assert from 'node:assert/strict'
import { inventory, assetHashes } from './inventory.mjs'
const load = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const manifest = load('assets/motions/manifest.json')
const layouts = load('src/editor/motion/layouts.json')
const licenseList = inventory()
assert.deepEqual(
  load('licenses/dependencies.json'),
  licenseList,
  'Dependency metadata changed. Review licenses first.',
)
assert.deepEqual(
  load('licenses/assets.sha256.json'),
  assetHashes(),
  'Assets changed. Check their provenance before updating the inventory.',
)
for (const dep of licenseList) {
  assert.ok(
    ['MIT', 'ISC', 'Apache-2.0', '0BSD', 'BSD-2-Clause', 'BSD-3-Clause'].includes(dep.license),
    dep.name,
  )
  if (dep.role === 'editor') assert.equal(dep.license, 'MIT')
}
for (const pkg of [
  'react',
  'react-dom',
  'three',
  'three-mesh-bvh',
  'scheduler',
  'loose-envify',
  'js-tokens',
]) {
  const from = (f) => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n').trim()
  assert.equal(
    from('licenses/' + pkg + '-MIT.txt'),
    from('node_modules/' + pkg + '/LICENSE'),
    pkg + ' license changed',
  )
}
const sources = fs.readFileSync('licenses/CLIPS.txt', 'utf8').replaceAll('\r\n', '\n')
const studio = 'dist/studio/'
for (const [id, item] of Object.entries(manifest)) {
  assert.match(id, /^[a-zA-Z][a-zA-Z0-9]*$/)
  assert.ok(
    sources.includes('\t' + id + '\t' + item.source + '\t' + item.credit + '\n'),
    'Missing attribution for ' + id,
  )
  assert.equal(
    fs.statSync(studio + 'assets/motions/' + id + '.bin').size,
    8 * (layouts[item.source].length + 1) * item.frames,
  )
  assert.ok(item.duration > 0 && item.frames > 1)
}
for (const f of Object.keys(assetHashes()).filter((f) => f.startsWith('assets/'))) {
  assert.deepEqual(fs.readFileSync(f), fs.readFileSync(studio + f))
}
for (const tag of Object.keys(load('src/locales/languages.json'))) {
  const file = studio + (tag === 'en' ? 'index' : tag) + '.html'
  const page = fs.readFileSync(file, 'utf8')
  assert.ok(page.includes('<html lang="' + tag + '">'), file + ' language')
  assert.ok(page.includes(load('src/locales/' + tag + '.json').loadingEditor), file + ' loading state')
}
for (const f of [
  'dist/react/index.js',
  'dist/react/index.d.ts',
  'dist/studio/THIRD_PARTY_NOTICES.txt',
  'dist/studio/modules/embed.js',
  'dist/studio/embed.css',
  'dist/examples/react/example.js',
  'dist/examples/vanilla/index.html',
])
  assert.ok(fs.existsSync(f), f)
assert.equal(load('package.json').private, true)
assert.ok(!fs.lstatSync('node_modules').isSymbolicLink())
for (const file of fs.readdirSync('dist', { recursive: true })) {
  const f = 'dist/' + file
  assert.ok(!fs.lstatSync(f).isSymbolicLink(), f)
  if (!/\.(js|html|css|md|txt|json)$/.test(file)) continue
  const text = fs.readFileSync(f, 'utf8')
  assert.doesNotMatch(
    text,
    /\/Users\/|\/private\/var\/|app-tests\/pose-base|file:\/\/|\.\.\/web\/node_modules|https?:\/\/localhost:/,
    file,
  )
  if (file.endsWith('.js')) assert.doesNotMatch(text, /import\.meta\.hot\b/, file)
  if (file.endsWith('.html'))
    assert.doesNotMatch(text, /\{\{\w+\}\}|<script[^>]*src=["']https?:|\sonclick=/, file)
}
console.log(
  'Verified package boundary, notices,',
  licenseList.length,
  'lock entries and',
  Object.keys(manifest).length,
  'binary motion tracks.',
)
