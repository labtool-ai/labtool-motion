import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'))
assert.equal(manifest.private, true)
assert.equal(manifest.name, '@labtool/motion')
assert.ok(fs.existsSync('dist/studio/index.html'), 'Run npm test before packaging')
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { encoding: 'utf8' })

const host = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-consumer-'))
try {
  const [pack] = JSON.parse(npm('pack', '--ignore-scripts', '--json', '--pack-destination', host))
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
       if (Motion !== LabToolMotion || !html.includes('<iframe')) throw Error('Invalid React export')`,
    ],
    { cwd: host, stdio: 'inherit' },
  )

  const installed = path.join(host, 'node_modules', manifest.name)
  for (const file of [manifest.types, 'README.md', 'README.zh-CN.md', 'LICENSE', 'licenses/CLIPS.txt']) {
    assert.ok(fs.statSync(path.join(installed, file)).size > 0, file)
  }
  for (const name of fs.readdirSync('dist', { recursive: true })) {
    const file = path.join('dist', name)
    if (!fs.statSync(file).isFile()) continue
    assert.ok(fs.readFileSync(file).equals(fs.readFileSync(path.join(installed, file))), file)
  }

  const commit = process.env.GITHUB_SHA?.match(/^[a-f0-9]{12}/)?.[0]
  const filename = commit ? pack.filename.replace(/\.tgz$/, '-' + commit + '.tgz') : pack.filename
  const output = path.join('artifacts/npm', filename)
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.copyFileSync(tarball, output)
  console.log('Verified', output, pack.size, 'bytes', pack.integrity)
} finally {
  fs.rmSync(host, { recursive: true, force: true })
}
