import { Vector3 as V, Quaternion as Q, Matrix4, MathUtils } from 'three'
import { tracks, handSource } from '../resources'
import { librarySource } from './catalog'

const { lerp, clamp } = MathUtils

function basis(x, ref) {
  const u = x.clone().normalize(),
    z = ref.clone().projectOnPlane(u).normalize()
  return new Q().setFromRotationMatrix(new Matrix4().makeBasis(u, z.clone().cross(u), z))
}
function corrections(pos, side) {
  const axis = (a, b) =>
    pos[b + side]
      .clone()
      .sub(pos[a + side])
      .normalize()
  const out = {},
    X = new V(side === '.L' ? 1 : -1, 0, 0),
    Z = new V(0, 0, 1),
    Y = new V(0, 1, 0)
  const upper = axis('upperarm01', 'lowerarm01'),
    lower = axis('lowerarm01', 'wrist')
  const hinge = upper.clone().cross(lower).normalize(),
    arm = basis(X, X.clone().cross(Z))
  for (const [part, dir] of [
    ['upperarm01', upper],
    ['lowerarm01', lower],
  ])
    out[part + side] = arm.clone().multiply(basis(dir, hinge).invert())
  // Match both the palm normal and thumb side. A shortest-arc alignment alone
  // can rotate a fist edge-on, even though the wrist and elbow are in place.
  const hand = basis(X, Z).multiply(
    basis(axis('wrist', 'finger3-1'), axis('finger5-1', 'finger2-1')).invert(),
  )
  out['wrist' + side] = hand
  for (let i = 1; i <= 5; i++) for (let k = 1; k <= 3; k++) out['finger' + i + '-' + k + side] = hand
  for (const [a, b] of [
    ['upperleg01', 'lowerleg01'],
    ['lowerleg01', 'foot'],
  ]) {
    out[a + side] = new Q().setFromUnitVectors(axis(a, b), Y.clone().negate())
  }
  return out
}

export function libraryRig(body, root) {
  const bones = body.skeleton.bones
  body.updateMatrixWorld(true)
  const pos = Object.fromEntries(bones.map((b) => [b.name, b.getWorldPosition(new V())]))
  const hip = pos['upperleg01.L'].clone().lerp(pos['upperleg01.R'], 0.5)
  const length = hip.y - pos['foot.L'].y
  const offset = hip.clone().sub(root.position)
  const adjust = { ...corrections(pos, '.L'), ...corrections(pos, '.R') }
  // 100STYLE has a straight reference neck and the neutral capture holds
  // the head sensor about 18° below horizontal. Preserve the relative turns.
  const headAlign = new Q().setFromAxisAngle(new V(1, 0, 0), -Math.PI / 10)
  const neckAlign = new Q().setFromUnitVectors(
    pos.head.clone().sub(pos.neck01).normalize(),
    new V(0, 1, 0),
  )
  // BVH ends at the wrists. Use a fixed, authored Quaternius hand pose
  // for missing finger channels, leaving the recorded wrist transforms intact.
  const hands = new Map()
  function handPose(type) {
    const source = handSource(type)
    if (hands.has(source)) return hands.get(source)
    const clip = tracks[source],
      map = maps.get(clip) || prepare(clip),
      data = clip.data
    const frame = source === 'talk' ? 4 : 0,
      base = frame * (clip.names.length + 1) * 4
    const rotation = (link) =>
      new Q()
        .fromArray(data, base + 4 + link.index * 4)
        .normalize()
        .multiply(link.adjust)
    const values = map
      .filter((l) => l.bone.name.startsWith('finger'))
      .map((l) => ({
        bone: l.bone,
        q: rotation(l.parent).invert().multiply(rotation(l)),
      }))
    hands.set(source, values)
    return values
  }
  const vertices = body.geometry.attributes.position
  const sole = [],
    contact = []
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) < 0.06) sole.push(i)
    if (i % 4 === 0) contact.push(i)
  }
  const maps = new Map()
  function prepare(clip) {
    const links = [],
      mapped = new Map()
    for (const [index, name] of clip.names.entries()) {
      const bone = body.skeleton.getBoneByName(name)
      if (!bone) throw Error('Missing rig bone ' + name)
      let p = bone.parent
      while (p !== body && !mapped.has(p)) p = p.parent
      let correction = adjust[name]
      if (clip.fps === 60) {
        if (name === 'head') correction = headAlign
        if (name === 'neck01') correction = neckAlign
      }
      const opposite = name.replace(/\.([LR])$/, (_, side) => (side === 'L' ? '.R' : '.L'))
      const entry = {
        bone,
        index,
        mirror: clip.names.indexOf(opposite),
        parent: mapped.get(p),
        global: new Q(),
        adjust: correction,
      }
      links.push(entry)
      mapped.set(bone, entry)
    }
    maps.set(clip, links)
    return links
  }
  const tmp = new Q(),
    v = new V()
  const correctionsByClip = new Map()
  // Estimate horizontal foot drift once per bind pose from the same sole vertices
  // on adjacent frames. Close the correction over the cycle during the flight
  // phase, leaving all of the original joint angles and step lengths intact.
  function stabilize(clip, map) {
    const steps = clip.frames - 1,
      travel = (clip.stride * length) / clip.leg / steps
    const dx = travel * Math.sin(clip.bearing),
      dz = travel * Math.cos(clip.bearing)
    const deltas = [],
      uncertain = [],
      sum = new V()
    let last,
      slack = 0
    for (let i = 0; i <= steps; i++) {
      apply(clip, map, i)
      body.updateMatrixWorld(true)
      const foot = sole.map((k) => body.getVertexPosition(k, new V()))
      if (last) {
        const diff = new V()
        let count = 0
        for (let j = 0; j < foot.length; j++) {
          const w = Math.max(0, 1 - Math.max(foot[j].y, last[j].y) / 0.012) ** 2
          if (w <= 0) continue
          count += w
          diff.x += (last[j].x - foot[j].x - dx) * w
          diff.z += (last[j].z - foot[j].z - dz) * w
        }
        diff.divideScalar(Math.max(count, 1)).clampLength(0, 0.013)
        const free = 0.07 + 1 / (1 + count)
        uncertain.push(free)
        slack += free
        sum.add(diff)
        deltas.push(diff)
      }
      last = foot
    }
    const raw = [],
      total = new V(),
      mean = new V()
    for (let i = 0; i < steps; i++) {
      raw.push(total.clone())
      mean.add(total)
      total.add(deltas[i]).addScaledVector(sum, -uncertain[i] / slack)
    }
    mean.divideScalar(steps)
    const values = raw.map((_, i) => {
      const result = new V()
      for (let k = -2; k <= 2; k++)
        result.addScaledVector(raw[(i + k + steps) % steps], (3 - Math.abs(k)) / 9)
      return result.sub(mean).clampLength(0, 0.048)
    })
    values.push(values[0])
    correctionsByClip.set(clip, values)
  }
  function play(state) {
    const clip = tracks[state.type]
    const map = maps.get(clip) || prepare(clip)
    const scale = length / clip.leg
    const last = clip.frames - 1
    // Time stays native for free-standing actions. When a drawn path controls
    // travel, sample the gait by distance so planted feet match world speed.
    let cursor = state.local * clip.fps
    if (clip.loop) {
      if (clip.stride && state.libraryDistance != null)
        cursor = (state.libraryDistance / (clip.stride * scale)) * last
      cursor %= last
    } else cursor = clamp(state.f, 0, 1) * last
    if (clip.stride && !state.thumbnail && !correctionsByClip.has(clip)) stabilize(clip, map)
    apply(
      clip,
      map,
      cursor,
      clip.turn && state.degrees > 0,
      bodyContact.has(state.type),
      water.has(state.type),
    )
    if (state.source === '100style') {
      for (const { bone, q } of handPose(state.type)) bone.quaternion.copy(q)
    }
  }
  function apply(clip, map, cursor, mirror = false, wholeBody = false, aquatic = false) {
    const last = clip.frames - 1,
      data = clip.data,
      scale = length / clip.leg
    const i = Math.min(last - 1, Math.floor(cursor)),
      f = cursor - i
    const step = (clip.names.length + 1) * 4,
      base = i * step
    const channel = (k) => (lerp(data[base + k], data[base + step + k], f) * scale) / 10000
    for (const b of bones) b.quaternion.identity()
    for (const link of map) {
      const at = base + 4 + (mirror ? link.mirror : link.index) * 4
      const q = link.global
        .fromArray(data, at)
        .normalize()
        .slerp(tmp.fromArray(data, at + step).normalize(), f)
      if (mirror) {
        q.y *= -1
        q.z *= -1
      }
      if (link.adjust) q.multiply(link.adjust)
      link.bone.quaternion.copy(q)
      if (link.parent) link.bone.quaternion.premultiply(tmp.copy(link.parent.global).invert())
      if (link.bone.name.startsWith('toe1-1.')) {
        for (let k = 2; k <= 5; k++)
          body.skeleton
            .getBoneByName('toe' + k + '-1' + link.bone.name.slice(-2))
            .quaternion.copy(link.bone.quaternion)
      }
    }
    root.position.set(
      hip.x + (mirror ? -1 : 1) * channel(0),
      hip.y + channel(1) - (data[1] * scale) / 10000,
      hip.z + channel(2),
    )
    root.position.sub(v.copy(offset).applyQuaternion(root.quaternion))
    // Correct only translation, never re-solve the captured knees or ankles.
    // The source's airborne intervals are retained for running.
    if (!aquatic) ground(channel(3), wholeBody)
    else if (clip === tracks.tread) root.position.y += (0.18 * length) / clip.leg
    const drift = correctionsByClip.get(clip)
    if (drift) root.position.add(v.lerpVectors(drift[i], drift[i + 1], f))
  }
  function ground(floor, wholeBody) {
    body.updateMatrixWorld(true)
    let low = Infinity
    for (const k of wholeBody ? contact : sole) low = Math.min(low, body.getVertexPosition(k, v).y)
    root.position.y += floor - low
  }
  function groundBlend(a, b) {
    if ([a, b].some((s) => tracks[s.type]?.airborne || water.has(s.type) || s.type === 'capture')) return
    ground(0, bodyContact.has(a.type) || bodyContact.has(b.type))
  }
  return {
    play,
    groundBlend,
    speed: (type) =>
      (((tracks[type].stride * length) / tracks[type].leg) * tracks[type].fps) /
      (tracks[type].frames - 1),
  }
}
const bodyContact = new Set(['getUp', 'roll', 'repair', 'plant', 'knock', 'fall', 'slide'])
const water = new Set(['swim', 'tread'])
export function turnProgress(f) {
  const samples = tracks.turn.turn,
    t = clamp(f, 0, 1) * (samples.length - 1),
    lo = Math.min(Math.floor(t), samples.length - 2)
  return lerp(samples[lo], samples[lo + 1], t - lo)
}
export const isLibrary = (state) =>
  !!state && !!state.source && state.source === librarySource[state.type]
