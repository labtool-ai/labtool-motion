import { libraryRig, isLibrary, turnProgress } from './motion/library'
import { libraryDuration, librarySource, normalizeActions } from './motion/catalog'
import { applyCapture } from './capture-rig'
import { planMotion } from './locomotion'
import { trajectory, timing } from './bezier'
import * as T from 'three'
const V = T.Vector3,
  Q = T.Quaternion,
  rad = T.MathUtils.degToRad
const ease = (t) => t * t * (3 - 2 * t)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Independent bind poses keep animation out of the editable rig and saved scene.
function puppet(a, data, source, resources, playbackFigure) {
  const bones = data.names.map((name, i) => {
    const bone = new T.Bone()
    bone.name = name
    bone.position.copy(a.bind.joints[i])
    return bone
  })
  const geo = source.clone()
  geo.setAttribute('position', a.bind.position.clone())
  geo.computeVertexNormals()
  const body = new T.SkinnedMesh(geo, a.object.material)
  bones.forEach((b, i) => (bones[data.parents[i]] || body).add(b))
  body.bind(new T.Skeleton(bones))
  body.frustumCulled = false
  body.castShadow = true
  const disposeFigure = playbackFigure(a, body)
  const get = (name) => bones[data.names.indexOf(name)],
    root = get('root'),
    base = root.position.clone()
  const library = libraryRig(body, root, resources)
  const rig = ['.L', '.R'].map((side) => {
    const thigh = get('upperleg01' + side),
      shin = get('lowerleg01' + side),
      foot = get('foot' + side)
    const u = thigh.getWorldPosition(new V()),
      k = shin.getWorldPosition(new V()),
      f = foot.getWorldPosition(new V())
    const wrist = get('wrist' + side),
      elbow = get('lowerarm01' + side)
    const forearm = wrist.getWorldPosition(new V()).sub(elbow.getWorldPosition(new V())).normalize()
    const armAxis = elbow
      .getWorldPosition(new V())
      .sub(get('upperarm01' + side).getWorldPosition(new V()))
      .normalize()
    return {
      forearm,
      wrist,
      thigh,
      shin,
      foot,
      arm: get('upperarm01' + side),
      armAxis,
      elbow,
      u,
      f,
      upper: k.clone().sub(u),
      lower: f.clone().sub(k),
    }
  })
  const original = bones.map((b) => b.position.clone()),
    pose = bones.map(() => new Q()),
    start = new V()
  function single(state) {
    bones.forEach((b, i) => {
      b.position.copy(original[i])
      b.quaternion.identity()
    })
    if (state.type === 'capture' && state.frames?.length)
      applyCapture(state, root, get('spine03'), get('head'), base, rig)
    else if (isLibrary(state)) library.play(state)
  }
  function animate(state) {
    single(state)
    if (!state.mix) return
    const { other, weight } = state.mix
    start.copy(root.position)
    bones.forEach((b, i) => pose[i].copy(b.quaternion))
    single(other)
    root.position.lerpVectors(start, root.position, weight)
    bones.forEach((b, i) => b.quaternion.slerp(pose[i], 1 - weight))
    library.groundBlend(state, other)
  }
  return {
    body,
    animate,
    speed: library.speed,
    dispose() {
      disposeFigure?.()
      body.skeleton.dispose()
      geo.dispose()
    },
  }
}

export function choreography({ cast, scene, data, source, studio, playbackFigure }) {
  const {
    resources,
    bridge: { storage },
    catalog: { presets },
  } = studio
  const key = 'labtool.pose.movement.v1'
  let tracks = {}
  try {
    tracks = JSON.parse(storage.getItem(key)) || {}
  } catch {}
  normalizeActions(tracks)
  // Reading a project never overwrites the saved source scene.
  if (storage.getItem(key)) storage.hydrate(key, JSON.stringify(tracks))
  const routesKey = 'labtool.pose.routes.v2'
  let routes = {}
  try {
    routes = JSON.parse(storage.getItem(routesKey)) || {}
  } catch {}
  const total = (arr) => arr.reduce((n, x) => n + x.seconds, 0)
  const routesFor = (id) => (routes[id] ??= [])
  for (const [id, items] of Object.entries(tracks)) {
    if (routes[id]) continue
    const list = routesFor(id)
    for (const item of items) {
      list.push({
        type: item.points?.length ? 'walk' : 'wait',
        points: item.points || [],
        seconds: item.seconds,
      })
    }
    if (!list.some((x) => x.points.length)) routes[id] = []
  }
  const save = () => {
    try {
      storage.setItem(key, JSON.stringify(tracks))
      storage.setItem(routesKey, JSON.stringify(routes))
    } catch {}
  }
  const rigs = new Map()
  function rig(a) {
    let r = rigs.get(a.id)
    if (!r || r.bind !== a.bind) {
      if (r) {
        scene.remove(r.body)
        r.dispose()
      }
      r = puppet(a, data, source, resources, playbackFigure)
      r.bind = a.bind
      scene.add(r.body)
      r.body.visible = false
      rigs.set(a.id, r)
    }
    return r
  }
  function prune() {
    for (const id of new Set([...Object.keys(routes), ...Object.keys(tracks)]))
      if (!cast.has(id)) {
        delete tracks[id]
        delete routes[id]
        const r = rigs.get(id)
        if (r) {
          scene.remove(r.body)
          r.dispose()
          rigs.delete(id)
        }
      }
    save()
  }
  function plan(a, items) {
    let time = 0,
      at = a.group.position.clone(),
      yaw = a.group.rotation.y
    const steps = []
    let travel = 0
    for (const item of items) {
      const curve = item.type === 'walk' ? trajectory(at, item) : null
      const length = curve?.getLength() || 0
      const start = at.clone(),
        ori = yaw
      if (curve && length > 0.001) {
        at = curve.getPointAt(1)
        const end = curve.getTangentAt(1)
        yaw = Math.atan2(end.x, end.z)
      } else if (item.type === 'turn') yaw += rad(item.degrees)
      steps.push({ item, time, start, ori, curve, length, travel, end: at.clone(), yaw })
      travel += length
      time += item.seconds
    }
    const pos = a.group.position.clone()
    return {
      id: a.id,
      duration: time,
      steps,
      start: pos,
      travel,
      at(t) {
        if (!steps.length) return { p: pos.clone(), direction: a.group.rotation.y, dist: 0 }
        const m = steps.find((m) => t < m.time + m.item.seconds) || steps.at(-1)
        const f = T.MathUtils.clamp((t - m.time) / m.item.seconds, 0, 1)
        const p = m.start.clone()
        let direction = m.ori,
          dist = m.travel
        if (m.curve && m.length > 0.001) {
          const u = timing(m.item.easing, f)
          p.copy(m.curve.getPointAt(u))
          const v = m.curve.getTangentAt(u)
          direction += wrap(Math.atan2(v.x, v.z) - direction) * ease(Math.min(f * 6, 1))
          dist += u * m.length
        } else if (m.item.type === 'turn') {
          direction += rad(m.item.degrees) * turnProgress(f, resources.tracks)
        }
        return { p, direction, dist }
      },
    }
  }
  function compile() {
    const plans = new Map()
    for (const a of cast.values()) {
      if (!a.group.visible) continue
      const actions = tracks[a.id] || [],
        routes = routesFor(a.id)
      if (!actions.length && !routes.length) continue
      const path = plan(a, routes),
        duration = Math.max(path.duration, total(actions))
      const ends = []
      // A path without an action uses an actual library walk, never a generated gait.
      const clips = actions.length
        ? actions
        : [{ type: path.travel ? 'walk' : 'wait', seconds: duration }]
      let clock = 0,
        turn = 0
      for (const action of clips) {
        ends.push({
          action,
          begin: clock,
          end: clock + action.seconds,
          turn,
          startDistance: path.at(clock).dist,
        })
        if (action.type === 'turn') turn += rad(action.degrees)
        clock += action.seconds
      }
      const p = {
        id: a.id,
        rig: rig(a),
        start: a.group.position.clone(),
        duration,
        at(t) {
          const state = path.at(t)
          function sample(index) {
            const { action, begin, turn, startDistance } = ends[index]
            const local = T.MathUtils.clamp(t - begin, 0, action.seconds),
              f = local / action.seconds
            const { type, frames, degrees } = action
            const source = librarySource[type]
            const bearing = path.travel ? presets[type]?.bearing || 0 : 0
            const direction =
              state.direction -
              bearing +
              turn +
              (type === 'turn' ? rad(degrees ?? 90) * turnProgress(f, resources.tracks) : 0)
            const dist = state.dist - startDistance
            return {
              p: state.p,
              direction,
              type,
              source,
              local,
              f,
              degrees,
              frames,
              libraryDistance: path.travel ? Math.max(0, dist) / a.group.scale.x : undefined,
              missing: !source && !(type === 'capture' && frames?.length),
            }
          }
          let i = ends.findIndex((m) => t < m.end)
          if (i < 0) i = ends.length - 1
          // Blend inside the incoming clip. Appending a clip must not change any
          // frame before its start, including the preceding turn and rest pose.
          if (i > 0) {
            const next = ends[i],
              prev = ends[i - 1]
            const span = Math.min(next.action.blend ?? 0.3, next.action.seconds, prev.action.seconds)
            const elapsed = t - next.begin
            if (span > 0 && elapsed < span) {
              const left = sample(i - 1),
                other = sample(i)
              if (!left.missing && !other.missing) {
                const weight = ease(elapsed / span)
                left.direction += weight * wrap(other.direction - left.direction)
                left.mix = { other, weight }
                return left
              }
            }
          }
          return sample(i)
        },
      }
      plans.set(a.id, p)
    }
    planMotion(plans, cast)
    return { plans, duration: Math.max(0, ...Array.from(plans.values(), (x) => x.duration)) }
  }
  function render(seq, t, paint) {
    if (!seq) return paint()
    const reset = []
    try {
      for (const p of seq.plans.values()) {
        const a = cast.get(p.id)
        if (!a?.group.visible) continue
        const state = p.at(t),
          r = p.rig
        if (state.missing) continue
        a.group.visible = false
        r.body.visible = true
        reset.push([a, r])
        r.body.position.copy(state.p)
        r.body.rotation.y = state.direction
        r.body.scale.copy(a.group.scale)
        r.animate(state)
      }
      paint()
    } finally {
      for (const [a, r] of reset) {
        a.group.visible = true
        r.body.visible = false
      }
    }
  }
  function preview(a, type, at = 0.42) {
    if (!librarySource[type]) return null
    const period = libraryDuration[type],
      local = at % period,
      f = local / period
    const direction =
      a.group.rotation.y + (type === 'turn' ? rad(145) * turnProgress(f, resources.tracks) : 0)
    const state = {
      type,
      source: librarySource[type],
      local,
      f,
      direction,
      degrees: 145,
      p: a.group.position.clone(),
      thumbnail: true,
    }
    return { plans: new Map([[a.id, { id: a.id, rig: rig(a), at: () => state }]]) }
  }
  return { preview, tracks, routesFor, save, plan, compile, render, prune }
}
