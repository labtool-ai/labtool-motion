// The study and the editor share a MakeHuman skeleton. Transfer the editor's
// shape deltas to the welded surface and drive it with live joint matrices.
import * as T from 'three'

const read = (s, type = Int16Array) => new type(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer)
export function createFigures({ resources, i18n: { tr } }) {
  let table
  function assets() {
    if (table) return table
    const packed = resources.study
    const { presets } = packed
    table = {
      indices: read(packed.index, Uint16Array),
      joints: Uint16Array.from(read(packed.joints, Uint8Array)),
      weights: Float32Array.from(read(packed.weights, Uint8Array), (w) => w / 255),
      map: read(packed.map, Uint16Array),
      factor: read(packed.mapW, Uint8Array),
      original: read(packed.original),
      rest: read(packed.rest),
      neutral: read(packed.neutral),
      size: read(packed.size),
      guide: read(packed.guide),
      presets,
    }
    return table
  }
  function presetFor(id) {
    const p = assets().presets[id]
    if (p && !p.displacement) {
      p.displacement = read(p.correct)
      p.cavity = read(p.ao, Uint8Array)
      p.bindNormal = read(p.normals, Int8Array)
      p.shapeIds = read(p.mask, Uint16Array)
      p.chest = read(p.shapes)
    }
    return p
  }
  function applyFigurePose(p, bones, height) {
    for (const [index, values] of Object.entries(p.local))
      bones[index].quaternion.fromArray(values).normalize()
    const shift = new T.Vector3()
    for (const [index, values] of Object.entries(p.shift))
      bones[index].position.addScaledVector(shift.fromArray(values), height / 1.68)
  }
  function figureShape(position, size, rounded, height, preset) {
    // Keep this immutable. Compiled tracks may still use an earlier bind.
    return { position, size, rounded, height, preset }
  }
  function geometryFor(shape, editing) {
    const { position, size, rounded, height, preset } = shape
    const t = assets(),
      p = editing ? presetFor(preset) : null
    const g = new T.BufferGeometry(),
      count = t.neutral.length / 3
    const result = new Float32Array(count * 3),
      guide = new Float32Array(count * 3),
      shade = new Float32Array(count)
    const delta = new Float32Array(t.rest.length)
    for (let j = 0; j < delta.length; j++) delta[j] = position.array[j] - t.rest[j] / 16000
    for (let i = 0; i < count; i++) {
      const start = i * 4
      shade[i] = p ? Math.max(0.12, (1 - p.cavity[i] / 255) ** 1.95) : 1
      for (let k = 0; k < 3; k++) {
        const j = 3 * i + k
        let change = 0
        for (let n = start; n < start + 4; n++) change += t.factor[n] * delta[3 * t.map[n] + k]
        guide[j] = t.guide[j] / 16000
        const chest = p ? 0 : (rounded ? (size / 100) * t.size[j] : t.original[j]) / 16000
        const fix = p ? p.displacement[j] / 10000 : 0
        result[j] = t.neutral[j] / 16000 + change / 255 + ((chest + fix) * height) / 1.68
      }
    }
    if (p) {
      for (let k = 0; k < p.shapeIds.length; k++) {
        for (let axis = 0; axis < 3; axis++) {
          const j = 9 * k + 3 * axis
          const adjustment = rounded
            ? (p.chest[j] * size) / 100
            : p.chest[j + 1] + (p.chest[j + 2] * size) / 100
          result[p.shapeIds[k] * 3 + axis] += ((adjustment / 10000) * height) / 1.68
        }
      }
    }
    g.setIndex(new T.BufferAttribute(t.indices, 1))
    g.setAttribute('position', new T.BufferAttribute(result, 3))
    g.setAttribute('skinIndex', new T.BufferAttribute(t.joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(t.weights, 4))
    g.setAttribute('referencePoint', new T.BufferAttribute(guide, 3))
    g.setAttribute('cavity', new T.BufferAttribute(shade, 1))
    g.computeVertexNormals()
    if (p) {
      const normal = g.getAttribute('normal')
      // Prefer the calibrated joint normals, retaining fresh normals on
      // reshaped areas at custom body settings.
      for (let i = 0; i < count; i++) {
        const j = 3 * i
        let displacement = 0
        for (let k = j; k < j + 3; k++) {
          const diff = result[k] - t.neutral[k] / 16000 - ((p.displacement[k] / 10000) * height) / 1.68
          displacement += diff * diff
        }
        const blend = Math.min(1, Math.sqrt(displacement) * 110)
        for (let k = j; k < j + 3; k++)
          normal.array[k] = T.MathUtils.lerp(p.bindNormal[k] / 127, normal.array[k], blend)
      }
      g.normalizeNormals()
    }
    return g
  }
  function materialFor(base) {
    const mat = new T.MeshStandardMaterial({ roughness: 0.72, metalness: 0.02 })
    mat.color = base.color
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_physical_pars_fragment>',
        T.ShaderChunk.lights_physical_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          'float lobe=dot(geometryNormal,directLight.direction); float energy=lobe>.32?lobe:pow(max(lobe+.32,0.),2.)/1.28; vec3 irradiance=energy*directLight.color;',
        ),
      )
      shader.vertexShader =
        'attribute vec3 referencePoint;attribute float cavity;varying vec3 refPoint;varying float aoFactor;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nrefPoint=referencePoint;aoFactor=cavity;',
        )
      shader.fragmentShader =
        'varying vec3 refPoint;varying float aoFactor;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
   vec3 q=refPoint;
   float x=abs(q.x);
   float v=1.-smoothstep(.00052,.00148+fwidth(q.x),x);
   float h=1.-smoothstep(.00052,.00148+fwidth(q.y),abs(q.y-1.577));
   float head=max(v,h)*smoothstep(1.488,1.513,q.y)*smoothstep(.026,.07,q.z)*(1.-smoothstep(.08,.097,x));
   float cut=min(abs(q.y-.473),abs(q.y-.836-.112*pow(min(1.,x/.2),2.)))*(1.+x);
   float seam=1.-smoothstep(.0007,.0013+fwidth(cut),cut);
   float elbow=abs(.634*(x-.329)-.756*(q.y-1.155));
   seam=max(seam,(1.-smoothstep(.00075,.001+fwidth(elbow),elbow))*smoothstep(.225,.25,x));
   diffuseColor.rgb*=aoFactor*(1.-.24*seam*(1.-smoothstep(.25,.41,x))-.57*head);
  `,
        )
    }
    return mat
  }
  function surface(shape, base, editing) {
    const body = new T.SkinnedMesh(geometryFor(shape, editing), materialFor(base))
    body.name = tr('labtoolMotionStudyFigure')
    body.frustumCulled = false
    body.castShadow = true
    return body
  }
  function removeFigure(a) {
    if (!a.figure) return
    const m = a.figure
    m.removeFromParent()
    m.skeleton.dispose()
    m.geometry.dispose()
    m.material.dispose()
    a.figure = null
    a.object.visible = true
  }
  function syncFigure(a, driver) {
    const shape = a.bind.figure
    if (a.figure?.shape !== shape) removeFigure(a)
    if (!shape) return
    if (!a.figure) {
      const m = surface(shape, a.object.material, true)
      const bones = driver.bones.map((b) => Object.assign(new T.Bone(), { name: b.name }))
      const links = new Map(driver.bones.map((b, i) => [b, bones[i]]))
      driver.bones.forEach((b, i) => (links.get(b.parent) || m).add(bones[i]))
      m.bind(
        new T.Skeleton(
          bones,
          driver.boneInverses.map((b) => b.clone()),
        ),
        new T.Matrix4(),
      )
      m.shape = shape
      a.group.add(m)
      a.figure = m
      a.object.visible = false
    }
    const m = a.figure
    for (let i = 0; i < driver.bones.length; i++) {
      const b = driver.bones[i],
        out = m.skeleton.bones[i]
      out.position.copy(b.position)
      out.quaternion.copy(b.quaternion)
      out.scale.copy(b.scale)
    }
    m.boundingSphere = null
    m.boundingBox = null
    m.updateWorldMatrix(true, true)
  }
  // Animated rigs retain their low-resolution FK and foot probes. The visible
  // surface reads the very same skeleton, in its bind space, for every frame.
  function playbackFigure(a, driver) {
    if (!a.bind.figure) return
    const m = surface(a.bind.figure, a.object.material, false)
    m.bind(driver.skeleton, new T.Matrix4())
    driver.layers.disableAll()
    driver.add(m)
    return () => {
      m.removeFromParent()
      m.geometry.dispose()
      m.material.dispose()
    }
  }

  return { presetFor, applyFigurePose, figureShape, syncFigure, removeFigure, playbackFigure }
}
