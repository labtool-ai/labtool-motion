import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

// Accept stable versions and SemVer prereleases. Build metadata is not a release tag.
const number = '0|[1-9][0-9]*'
const identifier = `(?:${number}|[0-9]*[A-Za-z-][0-9A-Za-z-]*)`
const tagPattern = new RegExp(
  `^v(?:${number})(?:\\.(?:${number})){2}(?:-${identifier}(?:\\.${identifier})*)?$`,
)

export function releaseVersion(tag) {
  assert.match(tag, tagPattern, 'Expected a tag like v1.0.0 or v1.0.0-beta.1')
  return tag.slice(1)
}

export function releaseNotes(tag, manifest, lock, changelog) {
  assert.equal(releaseVersion(tag), manifest.version, 'Tag does not match package.json')
  assert.equal(lock.version, manifest.version, 'Lockfile version mismatch')
  assert.equal(lock.packages[''].version, manifest.version, 'Lockfile root version mismatch')
  const heading = `[${manifest.version}]`
  const sections = changelog.replaceAll('\r\n', '\n').split(/^## /m).slice(1)
  const matches = sections.filter((section) => section.split('\n', 1)[0] === heading)
  assert.equal(matches.length, 1, `Expected one CHANGELOG.md heading for ${tag}`)
  const notes = matches[0].slice(heading.length).trim()
  assert.ok(notes, `Empty release notes for ${tag}`)
  return notes + '\n'
}

export function writeReleaseFiles(directory, tarball, notes) {
  const filename = path.basename(tarball)
  const digest = createHash('sha256').update(fs.readFileSync(tarball)).digest('hex')
  fs.mkdirSync(directory, { recursive: true })
  fs.copyFileSync(tarball, path.join(directory, filename))
  fs.writeFileSync(path.join(directory, 'SHA256SUMS'), `${digest}  ${filename}\n`)
  fs.writeFileSync(path.join(directory, 'release-notes.md'), notes)
}
