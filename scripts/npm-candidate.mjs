import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { buffer } from 'node:stream/consumers'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import tar from 'tar-stream'
import { releaseVersion } from './release.mjs'

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

// Work on the verified release in memory. Never extract or execute files from it.
export async function npmCandidate(tag, archive, checksum, registry = 'npmjs') {
  assert.ok(registry === 'npmjs' || registry === 'github', 'Unknown package registry')
  const version = releaseVersion(tag)
  const source = `labtool-motion-${version}.tgz`
  assert.equal(checksum.trimEnd(), `${sha256(archive)}  ${source}`, 'Release checksum mismatch')
  const input = tar.extract()
  const output = tar.pack()
  const result = buffer(output)
  const files = new Set()
  input.end(gunzipSync(archive, { maxOutputLength: 128 * 1024 * 1024 }))
  for await (const entry of input) {
    const { name, type, mode, mtime } = entry.header
    assert.equal(type, 'file', 'Only regular files are accepted')
    assert.ok(name.startsWith('package/') && !files.has(name), `Unexpected entry: ${name}`)
    assert.ok(
      !name.includes('\\') && name.split('/').every((part) => part && !part.startsWith('.')),
      name,
    )
    files.add(name)
    let bytes = await buffer(entry)
    if (name === 'package/package.json') {
      const pkg = JSON.parse(bytes)
      assert.equal(pkg.name, '@labtool/motion')
      assert.equal(pkg.version, version)
      assert.equal(pkg.repository?.url, 'git+https://github.com/labtool-ai/labtool-motion.git')
      assert.equal(pkg.private, true)
      assert.equal(pkg.publishConfig, undefined, 'Registry overrides are not allowed')
      // Only the candidate can be published. Keep the source and GitHub tarball private.
      delete pkg.private
      delete pkg.scripts
      delete pkg.devDependencies
      if (registry === 'github') {
        pkg.name = '@labtool-ai/motion'
        pkg.publishConfig = { registry: 'https://npm.pkg.github.com', access: 'restricted' }
      }
      bytes = Buffer.from(JSON.stringify(pkg, null, 2) + '\n')
    }
    output.entry({ name, mode, mtime }, bytes)
  }
  for (const file of [
    'package.json',
    'dist/react/index.js',
    'dist/react/index.d.ts',
    'dist/studio/index.html',
    'dist/studio/zh-CN.html',
    'LICENSE',
    'licenses/CLIPS.txt',
  ]) {
    assert.ok(files.has('package/' + file), `Missing ${file}`)
  }
  output.finalize()
  const filename = registry === 'github' ? `labtool-ai-motion-${version}.tgz` : source
  return { filename, bytes: gzipSync(await result), channel: version.includes('-') ? 'beta' : 'latest' }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2]
  const version = releaseVersion(tag)
  const candidate = await npmCandidate(
    tag,
    fs.readFileSync(`artifacts/release/labtool-motion-${version}.tgz`),
    fs.readFileSync('artifacts/release/SHA256SUMS', 'utf8'),
    process.argv[3],
  )
  fs.mkdirSync('artifacts/npm-candidate', { recursive: true })
  fs.writeFileSync('artifacts/npm-candidate/' + candidate.filename, candidate.bytes)
  const metadata = `channel=${candidate.channel}\nsha256=${sha256(candidate.bytes)}\n`
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, metadata)
  console.log(candidate.filename, metadata)
}
