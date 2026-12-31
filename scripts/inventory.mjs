import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const read = (json) => JSON.parse(fs.readFileSync(json, 'utf8'))
const bundled = new Set(['react', 'react-dom', 'scheduler', 'three', 'three-mesh-bvh'])
export function inventory() {
  const packages = read('package-lock.json').packages
  const deps = Object.entries(packages)
    .filter(([path]) => path)
    .map(([path, item]) => {
      const name = path.split('node_modules/').at(-1)
      return {
        name,
        version: item.version,
        license: item.license,
        role: bundled.has(name) ? 'editor' : 'tooling',
        optional: !!item.optional,
      }
    })
  return deps.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}
export function assetHashes() {
  const paths = ['assets', 'src/editor'].flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true })
      .map((name) => dir + '/' + name.replaceAll('\\', '/'))
      .filter((name) => fs.statSync(name).isFile() && (dir === 'assets' || name.endsWith('.json'))),
  )
  return Object.fromEntries(
    paths.sort().map((name) => [name, createHash('sha256').update(fs.readFileSync(name)).digest('hex')]),
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const save = (f, value) => fs.writeFileSync(f, JSON.stringify(value, null, 2) + '\n')
  save('licenses/dependencies.json', inventory())
  save('licenses/assets.sha256.json', assetHashes())
}
