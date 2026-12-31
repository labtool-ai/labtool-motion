import { Vector3, CurvePath, CubicBezierCurve3, CatmullRomCurve3 } from 'three'

// Offsets stay relative to anchors, including the implicit start inherited from the preceding clip.
export function anchors(start, item) {
  return [start.clone(), ...item.points.map(([x, z, y]) => new Vector3(x, y ?? start.y, z))]
}
export function handles(points, stored = []) {
  const n = points.length - 1
  const legacy = n ? new CatmullRomCurve3(points) : null
  return points.map((p, i) => {
    if (stored[i]) return structuredClone(stored[i])
    const delta = n
      ? legacy
          .getPoint(Math.min(1, (i + 0.0001) / n))
          .sub(legacy.getPoint(Math.max(0, (i - 0.0001) / n)))
          .multiplyScalar(1 / ((i === 0 || i === n ? 1 : 2) * 0.0001 * 3))
      : new Vector3()
    return { mode: 'symmetric', in: delta.clone().negate().toArray(), out: delta.toArray() }
  })
}
export function trajectory(start, item) {
  const pts = anchors(start, item)
  if (pts.length < 2) return null
  if (!item.handles) return new CatmullRomCurve3(pts)
  const path = new CurvePath()
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      l = item.handles[i - 1],
      r = item.handles[i]
    if (a.distanceToSquared(b) < 1e-10) continue
    const point = (p, h, side) => (h ? p.clone().add(new Vector3(...h[side])) : p.clone())
    path.add(new CubicBezierCurve3(a, point(a, l, 'out'), point(b, r, 'in'), b))
  }
  return path.curves.length ? path : null
}
export function setHandle(node, side, vector, independent) {
  if (independent) node.mode = 'free'
  node[side] = vector.toArray()
  if (node.mode === 'symmetric') node[side === 'in' ? 'out' : 'in'] = vector.clone().negate().toArray()
}
export function setMode(points, nodes, i, mode) {
  const h = nodes[i]
  h.mode = mode
  if (mode === 'corner') {
    h.in = [0, 0, 0]
    h.out = [0, 0, 0]
  } else if (mode === 'symmetric') {
    const v = new Vector3(...(i === points.length - 1 ? h.in : h.out))
    if (v.length() < 0.0001) Object.assign(h, handles(points)[i])
    else setHandle(h, i === points.length - 1 ? 'in' : 'out', v)
  }
}
export function timing(mode, u) {
  if (mode === 'linear') return u
  if (mode === 'in') return u * u
  if (mode === 'out') return u * (2 - u)
  if (mode === 'smooth') return u * u * (3 - 2 * u)
  return u < 0.1 ? (u * u) / 0.18 : u > 0.9 ? 1 - (1 - u) ** 2 / 0.18 : (u - 0.05) / 0.9
}
