import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { releaseNotes, writeReleaseFiles } from './release.mjs'

const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'))
assert.equal(manifest.private, true)
assert.equal(manifest.name, '@labtool/motion')
const tag = process.env.RELEASE_TAG
const notes = releaseNotes(
  tag || 'v' + manifest.version,
  manifest,
  JSON.parse(fs.readFileSync('package-lock.json', 'utf8')),
  fs.readFileSync('CHANGELOG.md', 'utf8'),
)
assert.ok(fs.existsSync('dist/studio/index.html'), 'Run npm test before packaging')
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { encoding: 'utf8' })

const host = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-consumer-'))
try {
  const [pack] = JSON.parse(npm('pack', '--ignore-scripts', '--json', '--pack-destination', host))
  assert.equal(pack.filename, `labtool-motion-${manifest.version}.tgz`)
  for (const { path: entry } of pack.files) {
    assert.doesNotMatch(entry, /(^|\/)(node_modules|artifacts|\.git|\.env[^/]*)(\/|$)|\.tgz$/i)
  }
  const tarball = path.join(host, pack.filename)
  fs.writeFileSync(path.join(host, 'package.json'), JSON.stringify({ private: true }))
  npm(
    'install',
    '--prefix',
    host,
    '--ignore-scripts',
    '--no-fund',
    '--no-audit',
    '--prefer-offline',
    'react@' + manifest.devDependencies.react,
    'react-dom@' + manifest.devDependencies['react-dom'],
    tarball,
  )
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import Motion, { LabToolMotion } from '@labtool/motion'
       import { createElement } from 'react'
       import { renderToStaticMarkup } from 'react-dom/server'
       const html = renderToStaticMarkup(createElement(Motion, { projectId: 'smoke' }))
       if (Motion !== LabToolMotion || !html.includes('data-labtool-motion') || html.includes('<iframe')) throw Error('Invalid React export')`,
    ],
    { cwd: host, stdio: 'inherit' },
  )

  const installed = path.join(host, 'node_modules', manifest.name)
  const locales = Object.keys(JSON.parse(fs.readFileSync('src/locales/languages.json', 'utf8')))
  for (const file of [
    manifest.types,
    ...locales.map((locale) => (locale === 'en' ? 'README.md' : `README.${locale}.md`)),
    'CHANGELOG.md',
    'LICENSE',
    'licenses/CLIPS.txt',
  ]) {
    assert.ok(fs.statSync(path.join(installed, file)).size > 0, file)
  }
  for (const name of fs.readdirSync('dist', { recursive: true })) {
    const file = path.join('dist', name)
    if (!fs.statSync(file).isFile()) continue
    assert.ok(fs.readFileSync(file).equals(fs.readFileSync(path.join(installed, file))), file)
  }

  if (tag) {
    writeReleaseFiles('artifacts/release', tarball, notes)
    console.log('Prepared GitHub Release files in artifacts/release for', tag)
  } else {
    const commit = process.env.GITHUB_SHA?.match(/^[a-f0-9]{12}/)?.[0]
    const filename = commit ? pack.filename.replace(/\.tgz$/, '-' + commit + '.tgz') : pack.filename
    fs.mkdirSync('artifacts/npm', { recursive: true })
    fs.copyFileSync(tarball, path.join('artifacts/npm', filename))
    console.log('Verified', filename, pack.size, 'bytes', pack.integrity)
  }
} finally {
  fs.rmSync(host, { recursive: true, force: true })
}
