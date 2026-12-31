import skeleton from './skeleton.json'
import layouts from './motion/layouts.json'
import manifest from '../../assets/motions/manifest.json'
import { normalizeActions } from './motion/catalog'
import type { Bridge } from './bridge'

export function createResources(base: URL, storage: Bridge['storage'], signal: AbortSignal) {
  const root = new URL('./assets/', base)
  async function fetchAsset(path: string) {
    const response = await fetch(new URL(path, root), { signal })
    if (!response.ok) throw new Error('Could not load ' + path + ' (' + response.status + ')')
    return response
  }

  // Share pending requests within this editor only. Allow a failed request to retry.
  const pending = new Map<string, Promise<void>>()
  function once(path: string, read: (response: Response) => Promise<void>) {
    let promise = pending.get(path)
    if (!promise) {
      promise = fetchAsset(path)
        .then(read)
        .then(() => signal.throwIfAborted())
        .catch((error) => {
          pending.delete(path)
          throw error
        })
      pending.set(path, promise)
    }
    return promise
  }
  const data = {
    ...skeleton,
    index: [] as number[],
    skin: new Uint16Array(),
    weights: new Float32Array(),
  }
  const forms: Array<Array<Int16Array | Float32Array>> = []
  let study: Record<string, any> | undefined
  const count = skeleton.vertexCount
  function topology() {
    return once('actors/mesh.bin', async (r) => {
      const b = await r.arrayBuffer(),
        end = skeleton.indexCount * 2
      if (b.byteLength !== end + count * 24) throw Error('Unexpected mesh length')
      data.index = Array.from(new Uint16Array(b, 0, skeleton.indexCount))
      data.skin = new Uint16Array(b, end, count * 4)
      data.weights = new Float32Array(b, end + count * 8, count * 4)
    })
  }
  function ensureBody(sex: number) {
    if (sex !== 0 && sex !== 1) throw new Error('Unknown character rig')
    return once(sex ? 'actors/male.bin' : 'actors/female.bin', async (r) => {
      const b = await r.arrayBuffer(),
        length = (count + skeleton.names.length) * 3,
        num = sex ? 15 : 17
      if (b.byteLength !== length * 2 * (num + 1)) throw new Error('Unexpected shape length')
      forms[sex] = [
        new Float32Array(b, 0, length),
        ...Array.from({ length: num - 1 }, (_, i) => new Int16Array(b, length * (i + 2) * 2, length)),
      ]
    })
  }
  function ensureStudy() {
    return once('actors/study.json', async (r) => {
      const asset = await r.json()
      if (!asset.presets) throw Error('Invalid study mesh')
      study = asset
    })
  }
  type Track = { names: string[]; frames: number; data?: Int16Array }
  const tracks: Record<string, Track> = Object.fromEntries(
    Object.entries(manifest).map(([id, m]) => [
      id,
      { ...m, names: layouts[m.source as keyof typeof layouts] },
    ]),
  )
  function loadClip(id: string) {
    if (!Object.hasOwn(tracks, id)) return Promise.reject(Error('Unknown motion: ' + id))
    return once('motions/' + id + '.bin', async (r) => {
      const clip = tracks[id],
        b = await r.arrayBuffer()
      if (b.byteLength !== 8 * (1 + clip.names.length) * clip.frames)
        throw Error('Unexpected motion length: ' + id)
      clip.data = new Int16Array(b)
    })
  }
  function handSource(type: string) {
    return ['run', 'backRun', 'runLeft', 'runRight', 'lowRun', 'robotRun', 'guard', 'punchWalk'].includes(
      type,
    )
      ? 'sprint'
      : 'talk'
  }
  async function ensureMotion(id: string) {
    const clip = manifest[id as keyof typeof manifest]
    await Promise.all([loadClip(id), ...(clip?.source === '100style' ? [loadClip(handSource(id))] : [])])
  }
  async function loadProjectAssets() {
    const load = (key: string) => JSON.parse(storage.getItem(key) || 'null')
    const roster = load('labtool.pose.roster.v1')?.actors ?? []
    const needs = new Set<number>(roster.map((a: any) => a.state.sex))
    if (!needs.size) {
      needs.add(0)
      if (load('labtool.pose.cameras.v1')?.some((c: any) => c.actor === 'B')) needs.add(1)
    }
    const actions = normalizeActions(load('labtool.pose.movement.v1') || {})
    const clips = new Set<string>()
    for (const list of Object.values(actions))
      for (const a of list) if (Object.hasOwn(tracks, a.type)) clips.add(a.type)
    for (const route of Object.values(load('labtool.pose.routes.v2') || {})) {
      if (Array.isArray(route) && route.length) {
        clips.add('walk')
        clips.add('wait')
      }
    }
    const art = roster.some((a: any) => a.state.artMode)
    await Promise.all([
      topology(),
      ...[...needs].map(ensureBody),
      ...(art ? [ensureStudy()] : []),
      ...[...clips].map(ensureMotion),
    ])
  }

  return {
    data,
    forms,
    ensureBody,
    ensureStudy,
    get study() {
      return study
    },
    tracks,
    handSource,
    ensureMotion,
    loadProjectAssets,
  }
}
