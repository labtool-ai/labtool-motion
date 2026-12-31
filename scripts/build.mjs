import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = (f) => fs.readFileSync(f, 'utf8')
const write = (name, value) => fs.writeFileSync(name, value)
const copy = (a, b) => fs.cpSync(a, b, { recursive: true })
const out = 'dist/studio'
fs.rmSync('dist', { recursive: true, force: true })
for (const d of [out, 'dist/react', 'dist/examples/react']) fs.mkdirSync(d, { recursive: true })
copy('assets', out + '/assets')
copy('licenses', out + '/licenses')
copy('LICENSE', out + '/LICENSE.txt')
const notices = fs
  .readdirSync('licenses')
  .filter((f) => /\.(md|txt)$/.test(f))
  .sort()
write(
  out + '/THIRD_PARTY_NOTICES.txt',
  notices.map((f) => f + '\n\n' + read('licenses/' + f)).join('\n\n'),
)

for (const locale of Object.keys(JSON.parse(read('src/locales/languages.json')))) {
  const catalog = { ...JSON.parse(read('src/locales/' + locale + '.json')), lang: locale }
  const html = read('src/index.html').replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (typeof catalog[k] !== 'string') throw Error('Missing template translation ' + k)
    return catalog[k].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
  })
  write(out + '/' + (locale === 'en' ? 'index' : locale) + '.html', html)
}
const css = ['studio', 'typography', 'action-library', 'camera-inspector', 'onboarding', 'adapt']
  .map((name) => read('src/styles/' + name + '.css'))
  .join('\n')
write(out + '/studio.css', css)
// The embedded editor has its own shadow tree and uses the size of its host.
const embeddedCSS = css
  .replace(/:root|\bhtml\b/g, 'motion-page')
  .replace(/\bbody\b/g, 'motion-body')
  .replace(/@media (?=\((?:min|max)-(?:width|height):)/g, '@container motion ')
  .replace(/(\d)(?:d|s)?v([wh])\b/g, '$1cq$2')
write(out + '/embed.css', read('src/styles/embed.css') + '\n' + embeddedCSS)
const shared = {
  loader: { '.html': 'text' },
  format: 'esm',
  bundle: true,
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"', 'import.meta.hot': 'undefined' },
}
const stats = await build({
  ...shared,
  entryPoints: ['src/start.ts', 'src/embed.tsx'],
  outdir: out + '/modules',
  splitting: true,
  chunkNames: '[name]-[hash]',
  metafile: true,
})
await build({
  ...shared,
  entryPoints: ['src/react/index.tsx'],
  external: ['react', 'react-dom'],
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  outdir: 'dist/react',
})
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.types.json'], {
  stdio: 'inherit',
})
copy('artifacts/declarations/react/index.d.ts', 'dist/react/index.d.ts')
copy('examples/index.html', 'dist/index.html')
copy('examples/vanilla', 'dist/examples/vanilla')
copy('examples/react/index.html', 'dist/examples/react/index.html')
copy('docs/images/labtool.svg', 'dist/examples/react/labtool.svg')
await build({
  ...shared,
  entryPoints: ['examples/react/index.tsx'],
  outdir: 'dist/examples/react',
  entryNames: 'example',
  chunkNames: 'chunks/[name]-[hash]',
  splitting: true,
})
const dependencies = [
  ...new Set(
    Object.keys(stats.metafile.inputs)
      .map((f) => f.match(/node_modules\/([^/]+)/)?.[1])
      .filter(Boolean),
  ),
]
for (const pkg of dependencies)
  if (!fs.existsSync('licenses/' + pkg + '-MIT.txt')) throw Error('Review new dependency ' + pkg)
console.log('Built studio, React package and examples. Browser dependencies:', dependencies.join(', '))
