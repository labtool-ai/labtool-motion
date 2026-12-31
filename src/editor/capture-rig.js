import { Vector3 as V, Quaternion as Q } from 'three'

// Landmark coordinates are hip-relative in the character's local, Y-up space.
// Keep the original limb lengths and let the separate scene path supply travel.
export function applyCapture({ frames, f }, root, spine, head, base, rig) {
  const cursor = f * (frames.length - 1),
    index = Math.floor(cursor),
    a = frames[index],
    b = frames[index + 1] || a
  const point = (k) => new V().fromArray(a, k * 3).lerp(new V().fromArray(b, k * 3), cursor - index)
  const axis = (i, j) => point(j).sub(point(i)).normalize()
  const up = new V(0, 1, 0),
    across = axis(8, 7)
  root.position.copy(base)
  root.quaternion.setFromAxisAngle(up, Math.atan2(-across.z, across.x))
  const pelvis = root.quaternion.clone(),
    torso = axis(8, 2).add(axis(7, 1)).normalize()
  const shoulders = axis(2, 1)
  const worldSpine = new Q()
    .setFromUnitVectors(up, torso)
    .multiply(new Q().setFromAxisAngle(up, Math.atan2(-shoulders.z, shoulders.x)))
  spine.quaternion.copy(pelvis).invert().multiply(worldSpine)
  const neck = point(0)
    .sub(point(1).lerp(point(2), 0.5))
    .normalize()
  head.quaternion
    .setFromUnitVectors(up, neck.applyQuaternion(worldSpine.clone().invert()))
    .slerp(new Q(), 0.65)
  function aim(bone, rest, dir, parent) {
    const local = dir.applyQuaternion(parent.clone().invert())
    bone.quaternion.setFromUnitVectors(rest.clone().normalize(), local)
    return parent.clone().multiply(bone.quaternion)
  }
  let clearance = Infinity
  rig.forEach((r, i) => {
    const arm = aim(r.arm, r.armAxis, axis(1 + i, 3 + i), worldSpine)
    aim(r.elbow, r.forearm, axis(3 + i, 5 + i), arm)
    r.wrist.quaternion.identity()
    const thigh = aim(r.thigh, r.upper, axis(7 + i, 9 + i), pelvis)
    const shin = aim(r.shin, r.lower, axis(9 + i, 11 + i), thigh)
    r.foot.quaternion.copy(shin).invert().multiply(pelvis)
    const ankle = r.u
      .clone()
      .sub(base)
      .applyQuaternion(pelvis)
      .add(base)
      .add(r.upper.clone().applyQuaternion(thigh))
      .add(r.lower.clone().applyQuaternion(shin))
    clearance = Math.min(clearance, ankle.y - r.f.y)
  })
  root.position.y -= clearance
}
