import { Vector3 as V, Quaternion as Q, MathUtils } from 'three'
const { clamp } = MathUtils
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x))
const smooth = (x) => x * x * x * (10 + x * (-15 + 6 * x))
const dt = 1 / 60

// Precompute a continuous clearance correction in project time. This makes
// seeking, reverse scrubbing and offline rendering use exactly the same path.
export function planMotion(plans, cast) {
  const active = [...cast.values()].filter((a) => a.group.visible)
  const duration = Math.max(0, ...Array.from(plans.values(), (p) => p.duration))
  if (!duration) return
  const samples = Math.ceil(duration / dt)
  const people = active.map((a) => {
    const plan = plans.get(a.id)
    const positions = [],
      poses = [],
      arc = [0]
    let width = 0.32
    if (a.bind?.position) {
      const v = a.bind.position
      for (let i = 0; i < v.count; i++) {
        const h = v.getY(i) / a.height
        if (h > 0.43 && h < 0.5 && Math.abs(v.getX(i)) < 0.22 * a.height)
          width = Math.max(width, Math.abs(v.getX(i)) + 0.115)
      }
    }
    for (let j = 0; j <= samples; j++) {
      const s = plan?.at(j * dt)
      const p = s?.p || a.group.position
      positions.push(p.clone())
      poses.push(s?.direction ?? a.group.rotation.y)
      if (j) arc.push(arc[j - 1] + p.distanceTo(positions[j - 1]))
    }
    return { a, plan, positions, poses, arc, radius: (width + 0.105) * a.group.scale.x }
  })
  const velocity = (p, k) =>
    p.positions[Math.min(samples, k + 3)]
      .clone()
      .sub(p.positions[Math.max(0, k - 3)])
      .setY(0)
  for (let pass = 0; pass < 8; pass++) {
    let applied = false
    for (let i = 0; i < people.length; i++)
      for (let j = i + 1; j < people.length; j++) {
        const a = people[i],
          b = people[j]
        if (a.arc[samples] + b.arc[samples] < 0.01) continue
        const limit = a.radius + b.radius
        let k = -1,
          min = limit
        for (let f = 0; f <= samples; f++) {
          const p = a.positions[f],
            q = b.positions[f]
          if (Math.abs(p.y - q.y) > 1.65) continue
          const d = Math.hypot(p.x - q.x, p.z - q.z)
          if (d < min) {
            min = d
            k = f
          }
        }
        if (k < 0) continue
        const rel = velocity(a, k).sub(velocity(b, k))
        const diff = a.positions[k].clone().sub(b.positions[k]).setY(0)
        const normal =
          rel.lengthSq() > 1e-9 ? new V(-rel.z, 0, rel.x).normalize() : diff.clone().normalize()
        if (!normal.lengthSq()) normal.set(1, 0, 0)
        if (normal.dot(diff) < -1e-6) normal.negate()
        const freedom = (p) => clamp(Math.min(p.arc[k], p.arc[samples] - p.arc[k]) / 0.65, 0, 1)
        const free = freedom(a) + freedom(b)
        if (!free) continue
        for (const p of [a, b]) {
          const share = freedom(p) / free
          if (!share) continue
          const distance = (limit + 0.03 - normal.dot(diff)) * share * (p === a ? 1 : -1)
          const span = Math.max(1.65, limit * 2.25)
          for (let f = 1; f < samples; f++) {
            const d = Math.abs(p.arc[f] - p.arc[k])
            if (d >= span) continue
            const weight =
              smooth(1 - d / span) *
              smooth(Math.min(1, p.arc[f] / 0.65, (p.arc[samples] - p.arc[f]) / 0.65))
            p.positions[f].addScaledVector(normal, weight * distance)
          }
          applied = true
        }
      }
    if (!applied) break
  }
  for (const person of people) {
    const { plan } = person
    if (!plan) continue
    steer(person, samples)
  }
}

function steer({ plan, positions, poses, arc }, n) {
  const raw = plan.at
  const yaw = []
  // Steer through the adjusted path, keeping deliberately authored rotations.
  for (let k = 0; k <= n; k++) {
    const lo = Math.max(0, k - 7),
      hi = Math.min(n, k + 7)
    let correction = 0
    if (arc[hi] - arc[lo] > 0.002) {
      const u = positions[hi].clone().sub(positions[lo]),
        v = raw(hi * dt).p.sub(raw(lo * dt).p)
      correction = angle(Math.atan2(u.x, u.z) - Math.atan2(v.x, v.z))
    }
    const y = poses[k] + correction
    yaw.push(k ? yaw[k - 1] + angle(y - yaw[k - 1]) : y)
  }
  const facing = yaw.map((y, k) => {
    let sum = 0,
      total = 0
    for (let i = -6; i <= 6; i++) {
      const w = 7 - Math.abs(i)
      sum += yaw[clamp(k + i, 0, n)] * w
      total += w
    }
    return sum / total
  })
  plan.adjusted = positions
  plan.at = (t) => {
    const state = raw(t),
      tick = clamp(t / dt, 0, n),
      i = Math.min(n - 1, Math.floor(tick)),
      u = tick - i
    state.p = positions[i].clone().lerp(positions[i + 1], u)
    // Smooth steering on a path only. Recorded in-place turns retain their exact heading.
    if (arc[Math.min(n, i + 2)] - arc[Math.max(0, i - 1)] > 0.00001)
      state.direction = MathUtils.lerp(facing[i], facing[i + 1], u)
    return state
  }
}
