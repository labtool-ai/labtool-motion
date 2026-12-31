import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { buffer } from 'node:stream/consumers'
import test from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import tar from 'tar-stream'
import { npmCandidate } from '../scripts/npm-candidate.mjs'

const fixtures = [
  'dist/react/index.js',
  'dist/react/index.d.ts',
  'dist/studio/index.html',
  'dist/studio/zh-CN.html',
  'dist/studio/assets/motions/walk.bin',
  'LICENSE',
  'licenses/CLIPS.txt',
]

async function release(version, overrides = {}, files = fixtures) {
  const pack = tar.pack()
  const data = buffer(pack)
  const pkg = {
    name: '@labtool/motion',
    version,
    private: true,
    repository: { type: 'git', url: 'git+https://github.com/labtool-ai/labtool-motion.git' },
    scripts: { prepublishOnly: 'exit 1' },
    devDependencies: { test: '1.0.0' },
    peerDependencies: { react: '^19.0.0' },
    ...overrides,
  }
  pack.entry({ name: 'package/package.json' }, JSON.stringify(pkg))
  for (const name of files) pack.entry({ name: 'package/' + name }, Buffer.from(name))
  pack.finalize()
  const bytes = gzipSync(await data)
  const digest = createHash('sha256').update(bytes).digest('hex')
  return [`v${version}`, bytes, `${digest}  labtool-motion-${version}.tgz\n`]
}

test('only the registry manifest changes and prereleases cannot use latest', async () => {
  for (const [version, channel] of [
    ['0.1.0-beta.1', 'beta'],
    ['1.0.0-rc.2', 'beta'],
    ['1.0.0', 'latest'],
  ]) {
    const candidate = await npmCandidate(...(await release(version)))
    assert.equal(candidate.channel, channel)
    assert.equal(candidate.filename, `labtool-motion-${version}.tgz`)
    const input = tar.extract()
    input.end(gunzipSync(candidate.bytes))
    const files = new Map()
    for await (const entry of input) files.set(entry.header.name, await buffer(entry))
    assert.equal(files.size, fixtures.length + 1)
    for (const file of fixtures) assert.deepEqual(files.get('package/' + file), Buffer.from(file))
    const manifest = JSON.parse(files.get('package/package.json'))
    assert.equal(manifest.name, '@labtool/motion')
    assert.equal(manifest.version, version)
    assert.deepEqual(manifest.peerDependencies, { react: '^19.0.0' })
    for (const key of ['private', 'scripts', 'devDependencies']) assert.ok(!Object.hasOwn(manifest, key))
  }
})

test('reject corrupt, incomplete or misdirected npm candidates before publication', async () => {
  const [tag, archive, checksum] = await release('1.0.0')
  await assert.rejects(npmCandidate(tag, archive, checksum.slice(1)), /checksum mismatch/)
  await assert.rejects(npmCandidate('v1.0.1', archive, checksum), /checksum mismatch/)
  await assert.rejects(npmCandidate('v1.0.0/other', archive, checksum), /Expected a tag/)
  for (const overrides of [
    { name: '@other/motion' },
    { version: '2.0.0' },
    { private: false },
    { repository: { url: 'https://example.org' } },
    { publishConfig: { registry: 'https://example.org' } },
  ]) {
    await assert.rejects(npmCandidate(...(await release('1.0.0', overrides))), assert.AssertionError)
  }
  for (const files of [fixtures.slice(1), [...fixtures, 'LICENSE'], [...fixtures, '../escape']]) {
    await assert.rejects(npmCandidate(...(await release('1.0.0', {}, files))), assert.AssertionError)
  }
})
