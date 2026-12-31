import { Vector3, MathUtils } from 'three'
import { timing, trajectory } from './bezier'

const yAxis = new Vector3(0, 1, 0)
const { clamp, degToRad: rad } = MathUtils
// Scene moves keep their own length. Subject moves use the available performance.
export const sceneSeconds = { rise: 4, fall: 4, up: 3, down: 3, lift: 3, lower: 3, sky: 5 }
export const followAngles = { rear: 180, side: 90, front: 0 }
export function motionLength(type, performanceSeconds) {
  return sceneSeconds[type] ?? (type === 'fixed' ? 2 : performanceSeconds || 8)
}
export function cameraMotion(base, motions, time, subjectAt) {
  const eye = new Vector3(...base.eye),
    target = new Vector3(...base.target),
    up = new Vector3(...base.up)
  let start = 0
  for (const m of motions) {
    const u = clamp((time - start) / m.seconds, 0, 1),
      w = timing(m.easing || 'smooth', u)
    const frame = m.subject && subjectAt(m.subject, start + u * m.seconds)
    const offset = eye.clone().sub(target),
      r = offset.length(),
      right = up.clone().cross(offset).normalize()
    if (frame) {
      target.copy(frame.center)
      eye.copy(target).add(offset)
    }
    const shift = (v) => {
      eye.add(v)
      target.add(v)
    }
    switch (m.type) {
      case 'draw': {
        const curve = trajectory(eye, m)
        if (curve) eye.copy(curve.getPointAt(w))
        break
      }
      case 'in':
      case 'out':
        eye.addScaledVector(offset, w * (m.type === 'in' ? -0.42 : 0.6))
        break
      case 'rise':
      case 'fall':
      case 'orbit':
        eye
          .copy(target)
          .add(offset.applyAxisAngle(yAxis, w * (m.type === 'orbit' ? Math.PI * 2 : Math.PI * 0.65)))
        if (m.type !== 'orbit') eye.y += w * r * 0.38 * (m.type === 'rise' ? 1 : -1)
        break
      case 'up':
      case 'down':
      case 'left':
      case 'right': {
        const axis = ['up', 'down'].includes(m.type) ? right : yAxis
        target
          .copy(eye)
          .sub(offset.applyAxisAngle(axis, w * rad(['up', 'left'].includes(m.type) ? 16 : -16)))
        break
      }
      case 'truckL':
      case 'truckR':
        shift(right.multiplyScalar(w * r * (m.type === 'truckL' ? -0.32 : 0.32)))
        break
      case 'lift':
      case 'lower':
        shift(yAxis.clone().multiplyScalar(w * r * (m.type === 'lift' ? 0.26 : -0.26)))
        break
      case 'sky':
        eye.lerp(target.clone().add(new Vector3(0, 2 * r, 0.12 * r)), w)
        break
      case 'side':
      case 'rear':
      case 'front': {
        const heading = frame?.heading ?? subjectAt(base.actor, 0)?.heading ?? 0
        const dir = new Vector3().setFromSphericalCoords(r, rad(83), rad(followAngles[m.type]) + heading)
        eye.copy(target).add(dir)
        break
      }
    }
    start += m.seconds
    if (time < start) break
  }
  return { ...base, eye: eye.toArray(), target: target.toArray() }
}
