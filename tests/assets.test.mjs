import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { buildSync } from 'esbuild'

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
test('all clip samples are complete, normalized and have known target joints', () => {
  const manifest = read('assets/motions/manifest.json'),
    layouts = read('src/editor/motion/layouts.json')
  const names = read('src/editor/skeleton.json').names
  const counts = {}
  for (const [id, clip] of Object.entries(manifest)) {
    counts[clip.source] = (counts[clip.source] || 0) + 1
    const joints = layouts[clip.source]
    for (const joint of joints) assert.ok(names.includes(joint), joint)
    const raw = fs.readFileSync('assets/motions/' + id + '.bin')
    const data = new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
    const stride = 4 * (1 + joints.length)
    assert.equal(data.length, stride * clip.frames)
    for (let i = 0; i < data.length; i += stride) {
      for (let j = i + 4; j < i + stride; j += 4)
        assert.ok(Math.abs(Math.hypot(...data.subarray(j, j + 4)) / 32767 - 1) < 0.0001, id)
    }
  }
  assert.deepEqual(counts, { '100style': 79, quaternius: 65 })
})
test('rig tables and shape byte counts agree', () => {
  const { names, parents, vertexCount, indexCount } = read('src/editor/skeleton.json')
  assert.equal(names.length, parents.length)
  const bytes = fs.readFileSync('assets/actors/mesh.bin')
  assert.equal(bytes.length, indexCount * 2 + vertexCount * 24)
  for (let i = 0; i < indexCount; i++) assert.ok(bytes.readUInt16LE(i * 2) < vertexCount)
  for (let i = 0; i < vertexCount * 4; i++)
    assert.ok(bytes.readUInt16LE(indexCount * 2 + 2 * i) < names.length)
  for (const [body, channels] of [
    ['female', 17],
    ['male', 15],
  ])
    assert.equal(
      fs.statSync('assets/actors/' + body + '.bin').size,
      (vertexCount + names.length) * 3 * 2 * (channels + 1),
    )
})
test('legacy action references preserve user timing', async () => {
  const result = buildSync({
    entryPoints: ['src/editor/motion/catalog.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
  const { normalizeActions } = await import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
  const data = normalizeActions({
    A: [
      { type: 'walk', seconds: 2.5, source: 'confident' },
      { type: 'flip', seconds: 1.2 },
      { type: 'turn', seconds: 1 },
    ],
  })
  assert.deepEqual(data.A, [
    { type: 'proud', seconds: 2.5, source: '100style' },
    { type: 'flip', seconds: 1.2 },
    { type: 'turn', seconds: 1, source: '100style', degrees: 90 },
  ])
})
