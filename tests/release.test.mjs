import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { releaseNotes, writeReleaseFiles } from '../scripts/release.mjs'

const read = (file) => fs.readFileSync(file, 'utf8')
const manifest = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const tag = 'v' + manifest.version
const changes = read('CHANGELOG.md')

test('the current release has English notes and registry publication stays disabled', () => {
  assert.equal(manifest.private, true)
  assert.ok(manifest.scripts.prepublishOnly)
  assert.ok(manifest.files.includes('CHANGELOG.md'))
  assert.ok(releaseNotes(tag, manifest, lock, changes).length > 0)
})

test('select exactly one version, preserving nested headings and ignoring adjacent releases', () => {
  for (const version of ['1.2.3', '1.2.3-beta.1']) {
    const log = `# Changelog\n## [Unreleased]\nFuture\n## [${version}]\n\n### Added\nNew\n\n## [1.2.2]\nOld`
    const versions = { version, packages: { '': { version } } }
    assert.equal(
      releaseNotes('v' + version, { version }, versions, log.replaceAll('\n', '\r\n')),
      '### Added\nNew\n',
    )
  }
})

test('reject malformed tags, version drift and missing, empty or duplicate notes', () => {
  for (const invalid of ['v1.2', 'v01.2.3', 'v1.2.3-beta.01', 'v1.2.3/foo', 'v1.2.3-']) {
    assert.throws(() => releaseNotes(invalid, manifest, lock, changes), /Expected a tag/)
  }
  assert.throws(() => releaseNotes(tag + '-other', manifest, lock, changes), /Tag does not match/)
  assert.throws(() => releaseNotes(tag, manifest, { ...lock, version: '0.0.0' }, changes), /Lockfile/)
  assert.throws(() => releaseNotes(tag, manifest, { ...lock, packages: { '': {} } }, changes), /Lockfile/)
  for (const log of ['', `## [${manifest.version}]`, changes + '\n' + changes]) {
    assert.throws(() => releaseNotes(tag, manifest, lock, log), /CHANGELOG|Empty release notes/)
  }
})

test('release assets contain the exact verified bytes and a SHA-256 checksum', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-release-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  const output = path.join(tmp, 'release')
  const filename = 'labtool-motion-1.2.3.tgz'
  const tarball = path.join(tmp, filename)
  fs.writeFileSync(tarball, 'abc')
  writeReleaseFiles(output, tarball, 'Notes\n')
  assert.equal(read(path.join(output, filename)), 'abc')
  assert.equal(read(path.join(output, 'release-notes.md')), 'Notes\n')
  assert.equal(
    read(path.join(output, 'SHA256SUMS')),
    `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  ${filename}\n`,
  )
})
