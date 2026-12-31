import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import chestTarget from './chest-target.json'
import { cameraMotion, sceneSeconds, motionLength, followAngles } from './camera-motions'
import { choreography as choreographyInit } from './choreography.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MeshBVH } from 'three-mesh-bvh'
import icons from './workspace-icons.json'

import { cameraInspector } from './camera-inspector'
import { tourTools } from './onboarding'
import { createFigures } from './figure'
import { routeTools } from './route-editor'
import { createControls } from './Controls'
import { createTimeline } from './Timeline'
import { decorTools } from './decor'

export function mountViewer(studio) {
  const { tr, plural } = studio.i18n
  const { storage, deliver } = studio.bridge
  const { data, forms, ensureBody, ensureStudy, ensureMotion } = studio.resources
  const { lensDrawer, focalRuler, scrubNumber, showShotMenu } = cameraInspector(studio)
  const { presetFor, applyFigurePose, figureShape, syncFigure, removeFigure, playbackFigure } =
    createFigures(studio)
  const setupTour = tourTools(studio)
  const createRouteEditor = routeTools(studio)
  const widgets = createControls(studio)
  const { setupControls, confirmAction } = widgets
  const { mountTimeline, pans } = createTimeline(studio, widgets)
  const createDecor = decorTools(studio)
  function newRenderer(opts) {
    const device = new T.WebGLRenderer(opts)
    studio.onDispose(() => {
      device.setAnimationLoop(null)
      device.dispose()
      device.forceContextLoss()
      device.domElement.remove()
    })
    return device
  }
  function newScene() {
    const world = new T.Scene()
    studio.onDispose(() => {
      const objects = new Set()
      world.traverse((o) => {
        if (o.geometry) objects.add(o.geometry)
        if (o.skeleton) objects.add(o.skeleton)
        for (const m of [o.material].flat()) {
          if (!m) continue
          objects.add(m)
          for (const v of Object.values(m)) if (v?.isTexture) objects.add(v)
        }
        if (o.shadow) objects.add(o.shadow)
      })
      if (world.background?.isTexture) objects.add(world.background)
      for (const obj of objects) obj.dispose?.()
      world.clear()
    })
    return world
  }
  let workspaceSync = null,
    panMode = false,
    gallerySink = null
  let director = null
  const $ = (s) => studio.root.querySelector(s),
    main = $('#stage'),
    scene = newScene(),
    cam = new T.PerspectiveCamera(30, 1, 0.01, 50),
    renderer = newRenderer({ antialias: true, alpha: true })
  main.append(renderer.domElement)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  cam.position.set(0.8, 1.12, 4.5)
  const orbit = new OrbitControls(cam, renderer.domElement)
  studio.onDispose(() => orbit.dispose())
  orbit.mouseButtons.LEFT = null
  orbit.rotateSpeed = 0.48
  orbit.target.y = 1
  orbit.update()
  scene.add(new T.HemisphereLight(0xffffff, 0xc9c9c9, 1.45))
  for (let [x, y, z, i] of [
    [4, 6, 3, 2.4],
    [-3, 2, -2, 2],
  ]) {
    let l = new T.DirectionalLight(0xffffff, i)
    l.position.set(x, y, z)
    scene.add(l)
  }
  const grid = new T.GridHelper(16, 160, 0xc9c9c9, 0xdedede)
  grid.material.transparent = true
  grid.material.opacity = 0.55
  scene.add(grid)
  const g = new T.BufferGeometry(),
    n = data.skin.length / 4,
    pos = new T.BufferAttribute(new Float32Array(n * 3), 3)
  g.setIndex(data.index)
  g.setAttribute('position', pos)
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(data.skin, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(data.weights, 4))
  const mesh = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ color: 0xaeaeae, roughness: 0.76 })),
    bones = data.names.map((name) => Object.assign(new T.Bone(), { name }))
  bones.forEach((b, i) => (bones[data.parents[i]] || mesh).add(b))
  const skeleton = new T.Skeleton(bones)
  mesh.bind(skeleton)
  mesh.normalizeSkinWeights()
  mesh.frustumCulled = false
  scene.add(mesh)
  const helper = new T.SkeletonHelper(mesh)
  helper.visible = false
  helper.material.depthTest = false
  helper.renderOrder = 2
  scene.add(helper)
  const walkingDemo = !!studio.config.walkingDemo
  let assetRequest = 0
  async function withAssets(load, apply) {
    const actor = editing
    const request = ++assetRequest
    try {
      await load
      if (studio.signal.aborted) return
      if (!studio.signal.aborted && actor === editing && request === assetRequest) apply()
    } catch (error) {
      if (studio.signal.aborted) return
      console.error(error)
      notifyUser(tr('assetError'))
    }
  }
  let sex = 0,
    stance = 0,
    artMode = false,
    artPose = 0
  const inputs = [
    tr('height'),
    tr('build'),
    tr('muscle'),
    tr('proportions'),
    tr('shoulderWidth'),
    tr('waist'),
    tr('hips'),
    tr('headTurn'),
    tr('leftUpperArm'),
    tr('rightUpperArm'),
    tr('leftElbowFlex'),
    tr('rightElbowFlex'),
    tr('leftKneeFlex'),
    tr('rightKneeFlex'),
  ].map((name, i) => {
    let label = document.createElement('label')
    label.innerHTML =
      name +
      '<output></output><input type=range min="' +
      (!i ? 145 : i < 7 ? -100 : i === 7 ? -65 : i < 10 ? -20 : 0) +
      '" max="' +
      (!i ? 205 : i < 7 ? 100 : i === 7 ? 65 : 105) +
      '">'
    $(i < 7 ? '#shape' : 'article').append(label)
    let el = label.lastChild
    el.oninput = () => {
      if (i >= 8) {
        adjust(i, +el.value)
        mark('#poses', -1)
        draw()
        refresh()
        return
      }
      if (i >= 7) mark('#poses', -1)
      update()
    }
    return el
  })

  let chestShape = 'rounded'
  const contour = document.createElement('div')
  contour.className = 'chest-contour'
  contour.innerHTML = `<span>${tr('contour')}</span><button type="button" data-shape="base">${tr('base')}</button><button type="button" data-shape="rounded">${tr('rounded')}</button>`
  $('#shape').append(contour)
  for (const button of contour.querySelectorAll('button'))
    button.onclick = () => {
      if (chestShape === button.dataset.shape) return
      remember()
      chestShape = button.dataset.shape
      update()
    }
  const bust = document.createElement('label')
  bust.innerHTML = `${tr('bustSize')}<output></output><input id="bust" aria-label="${tr('bustSize')}" type="range" min="-100" max="100" value="0">`
  $('#shape').append(bust)
  const bustSlider = bust.lastChild
  bustSlider.oninput = () => update()
  bustSlider.onpointerdown = remember
  bustSlider.onkeydown = (e) => {
    if (!e.repeat) remember()
  }
  function update() {
    const v = inputs.map((el, i) => {
      el.previousSibling.textContent = el.value + (i > 6 ? '°' : i ? '' : ' cm')
      return +el.value
    })
    const a = forms[sex],
      p = a[0].slice()
    const isArt = artMode && sex === 0
    $('#figureModes').hidden = !!sex
    $('#poses').lastElementChild.hidden = !isArt
    for (const [id, on] of [
      ['artFigure', isArt],
      ['standardFigure', !isArt],
    ]) {
      $('#' + id).classList.toggle('active', on)
      $('#' + id).setAttribute('aria-pressed', String(on))
    }
    const art = isArt ? presetFor(artPose) : null
    for (let k = 1; k <= 6; k++) {
      let d = a[2 * k - (v[k] < 0 ? 1 : 0)],
        w = Math.abs(v[k]) / 1e7
      for (let j = 0; j < p.length; j++) p[j] += d[j] * w
    }
    bust.style.display = sex ? 'none' : ''
    bustSlider.disabled = !!sex
    const size = +bustSlider.value
    bustSlider.previousSibling.textContent = String(size)
    contour.hidden = !!sex
    for (const b of contour.querySelectorAll('button')) {
      b.classList.toggle('active', b.dataset.shape === chestShape)
      b.setAttribute('aria-pressed', String(b.dataset.shape === chestShape))
    }
    const rounded = chestShape === 'rounded'
    if (!sex && rounded && !isArt) {
      // Precomputed on the same female bind vertices, in original model units.
      const w = Math.abs(size) / 100,
        offset = size < 0 ? 7 : 4
      for (const row of chestTarget) {
        for (let j = 0; j < 3; j++) p[3 * row[0] + j] += (row[1 + j] + w * row[offset + j]) / 1e5
      }
    } else if (!sex && size && !rounded && (!isArt || !art)) {
      const d = a[size < 0 ? 15 : 16],
        weight = Math.abs(size) / 1e7
      for (let j = 0; j < n * 3; j++) p[j] += d[j] * weight
    }
    // Resolve the requested stature against the MakeHuman height targets, including joint centres.
    const extent = (delta, w) => {
      let lo = Infinity,
        hi = -Infinity
      for (let j = 1; j < 3 * n; j += 3) {
        let y = p[j] + delta[j] * w
        lo = Math.min(lo, y)
        hi = Math.max(hi, y)
      }
      return hi - lo
    }
    const goal = v[0] / 100,
      base = extent(a[13], 0),
      delta = a[goal < base ? 13 : 14]
    const mix = T.MathUtils.clamp((goal - base) / (extent(delta, 0.0001) - base), 0, 1)
    for (let j = 0; j < p.length; j++) p[j] += delta[j] * mix * 0.0001
    let low = Infinity,
      high = -Infinity
    for (let j = 1; j < 3 * n; j += 3) {
      low = Math.min(low, p[j])
      high = Math.max(high, p[j])
    }
    const scale = v[0] / 100 / (high - low)
    for (let j = 0; j < p.length; j++) p[j] = (p[j] - (j % 3 === 1 ? low : 0)) * scale
    pos.array.set(p.subarray(0, n * 3))
    pos.needsUpdate = true
    g.computeVertexNormals()
    g.computeBoundingSphere()
    bones.forEach((b, i) => {
      b.rotation.set(0, 0, 0)
      b.position.fromArray(p, 3 * (n + i))
      if (data.parents[i] >= 0) b.position.sub(new T.Vector3().fromArray(p, 3 * (n + data.parents[i])))
    })
    mesh.updateMatrixWorld(true)
    skeleton.calculateInverses()
    const bind = { sex, joints: bones.map((b) => b.position.clone()), position: pos.clone() }
    if (isArt) bind.figure = figureShape(bind.position, size, rounded, goal, artPose)
    current().bind = bind
    for (const l of limbs) {
      l.upper = world(l.b).sub(world(l.a)).normalize()
      l.lower = world(l.c).sub(world(l.b)).normalize()
      l.flex = new V(0, 0, l.leg ? -1 : 1).projectOnPlane(l.upper).normalize()
    }
    flexBody()

    if (art) {
      applyFigurePose(art, bones, goal)
      if (artPose === 9) {
        const depth = (0.39933655 * goal) / 1.68
        bone('root').position.y -= depth
        seat.scale.set(0.53, 0.3849, 0.34).multiplyScalar(goal / 1.68)
        seat.position.set(0, 0.19245, 0.015).multiplyScalar(goal / 1.68)
      }
    } else if (stance >= 9) placeBody()
    for (const l of limbs)
      if (l.rot) {
        const base = joints(l)
        apply(l, l.rot)
        if (!art && stance >= 9 && blocked(limbs.indexOf(l))) clearPath(l, base, null)
      }
    mesh.updateMatrixWorld(true)
    skeleton.update()
    draw()
    refresh()
  }
  function reset(s) {
    artPose = 0
    chestShape = 'rounded'
    bustSlider.value = 0
    spine.forEach((a) => (a.value = [0, 0, 0]))
    stance = 0
    seat.visible = false
    limbs.forEach((l) => (l.rot = null))
    mark('#poses', 0)
    sex = s
    inputs.forEach((e, i) => (e.value = i ? 0 : s ? 180 : 168))
    $('#female').classList.toggle('active', !s)
    $('#male').classList.toggle('active', !!s)
    update()
  }
  $('#rig').onclick = (e) => {
    helper.visible = !helper.visible
    e.currentTarget.classList.toggle('active', helper.visible)
    draw()
  }
  const exportModel = async () => {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
    const active = current().figure
    if (!active) return new GLTFExporter().parseAsync(mesh, { binary: true })
    const rig = cloneRig(active)
    rig.updateMatrixWorld(true)
    try {
      return await new GLTFExporter().parseAsync(rig, { binary: true })
    } finally {
      rig.skeleton.dispose()
    }
  }
  $('#save').onclick = async () =>
    deliver(current().id + '.glb', new Blob([await exportModel()], { type: 'model/gltf-binary' }))
  const V = T.Vector3,
    Q = T.Quaternion,
    world = (b) => b.getWorldPosition(new V()),
    bone = (name) => bones[data.names.indexOf(name)]
  const limbs = [tr('leftHand'), tr('rightHand'), tr('leftFoot'), tr('rightFoot')].map((name, i) => {
    const side = i % 2 ? '.R' : '.L',
      type = i < 2 ? 'arm' : 'leg',
      pin = document.createElement('button')
    pin.title = name
    pin.setAttribute('aria-label', name)
    pin.className = 'pin'
    main.append(pin)
    return {
      pin,
      leg: i >= 2,
      sign: i % 2 ? -1 : 1,
      a: bone('upper' + type + '01' + side),
      b: bone('lower' + type + '01' + side),
      c: bone((i < 2 ? 'wrist' : 'foot') + side),
    }
  })
  function angles(l) {
    const u = l.upper.clone().applyQuaternion(l.a.quaternion)
    const v = l.lower.clone().applyQuaternion(l.b.quaternion).applyQuaternion(l.a.quaternion)
    return { u, bend: v.clone().projectOnPlane(u), flex: u.angleTo(v) }
  }
  function adjust(i, value) {
    const l = limbs[(i >= 12 ? 2 : 0) + (i % 2)],
      { u, bend, flex } = angles(l)
    if (i < 10) {
      const pitch = Math.atan2(u.z, -u.y),
        a = rad(value)
      u.set(l.sign * Math.sin(a), -Math.cos(a) * Math.cos(pitch), Math.cos(a) * Math.sin(pitch))
    }
    const from = joints(l),
      old = l.rot
    constrain(l, u, bend, i < 10 ? flex : rad(value))
    clearPath(l, from, old)
  }
  function renderCamera(target, camera, movement = null) {
    const visible = grid.visible
    try {
      grid.visible = visible && camera.position.y >= 0
      choreography?.render(movement?.seq, movement?.t, () => target.render(scene, camera))
    } finally {
      grid.visible = visible
    }
  }
  function draw(cameraOnly = false) {
    if (cameraOnly !== true) surfaceDirty = true
    if (ready && surfaceDirty) {
      syncSurface()
      queueSave()
      surfaceDirty = false
    }
    renderCamera(renderer, cam, director?.motionView())
    if (ready) {
      drawAxes()
      director?.draw()
      workspaceSync?.()
    }
    inputs.slice(8).forEach((e, i) => {
      let l = limbs[(i >= 4 ? 2 : 0) + (i % 2)],
        { u, flex } = angles(l)
      e.max = i < 2 ? 90 : i < 4 ? 145 : 135
      e.min = i < 2 ? -28 : 0
      e.value = Math.round(T.MathUtils.radToDeg(i < 2 ? Math.asin(clamp(u.x * l.sign, -1, 1)) : flex))
      e.previousSibling.textContent = e.value + '°'
    })
    for (const { joint, pin, anchor } of controls) {
      let p = current()
        .group.localToWorld(anchor ? anchor() : world(joint))
        .project(cam)
      pin.hidden = selectedActor !== editing || Math.abs(p.z) > 1
      pin.style.left = (1 + p.x) * 50 + '%'
      pin.style.top = (1 - p.y) * 50 + '%'
    }
  }
  function apply(l, r) {
    ;[l.a, l.b, l.c].forEach((b, i) => b.quaternion.copy(r[i]))
  }
  // Capture the limb in world space once. Solve from the same initial frame on every move.
  function capture(l) {
    const a = world(l.a),
      b = world(l.b),
      c = world(l.c),
      u = b.clone().sub(a),
      v = c.clone().sub(b)
    const dir = c.clone().sub(a).normalize(),
      pole = u.clone().addScaledVector(dir, -dir.dot(u))
    if (pole.length() < 0.005)
      pole
        .set(l.leg ? 0 : l.sign * 0.5, 0, l.leg ? 1 : -1)
        .applyQuaternion(l.a.parent.getWorldQuaternion(new Q()))
        .projectOnPlane(dir)
    return { a, c, u, v, pole: pole.normalize(), qa: l.a.quaternion.clone(), qb: l.b.quaternion.clone() }
  }
  function solve(l, f, target, pole = f.pole) {
    let { a, u, v } = f,
      A = u.length(),
      B = v.length(),
      axis = target.clone().sub(a)
    if (axis.length() < 0.001) return
    let d = T.MathUtils.clamp(
      axis.length(),
      Math.sqrt(A * A + B * B - 2 * A * B * Math.cos(0.64)),
      A + B - 0.00001,
    )
    axis.normalize()
    let normal = pole.clone().projectOnPlane(axis)
    if (normal.lengthSq() < 0.00001) normal.set(0, -1, 0).projectOnPlane(axis)
    if (normal.lengthSq() < 0.00001) normal.set(1, 0, 0).projectOnPlane(axis)
    let x = (A * A - B * B + d * d) / (2 * d)
    let upper = normal
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, A * A - x * x)))
      .addScaledVector(axis, x)
    let lower = axis.multiplyScalar(d).sub(upper)
    const inv = l.a.parent.getWorldQuaternion(new Q()).invert()
    const U = upper.normalize().applyQuaternion(inv),
      L = lower.normalize().applyQuaternion(inv)
    const flex = U.angleTo(L)
    const bend = L.clone().projectOnPlane(U)
    constrain(l, U, bend, flex)
  }
  const rad = T.MathUtils.degToRad,
    clamp = T.MathUtils.clamp
  // Local anatomical frame: swing the upper segment, twist its hinge plane,
  // then flex the lower segment in one direction only.
  function constrain(l, U, bend, flex) {
    const leg = l.leg
    let spread = Math.asin(clamp(U.x * l.sign, -1, 1))
    let pitch = Math.atan2(U.z, -U.y)
    if (!leg && pitch < -Math.PI / 2) pitch += Math.PI * 2
    pitch = clamp(pitch, rad(leg ? -25 : -48), rad(leg ? 127 : 177))
    spread = clamp(spread, rad(leg ? -16 : -28), rad(leg ? 50 : 90))
    U.set(
      l.sign * Math.sin(spread),
      -Math.cos(spread) * Math.cos(pitch),
      Math.cos(spread) * Math.sin(pitch),
    )
    const swing = new Q().setFromUnitVectors(l.upper, U)
    const neutral = l.flex.clone().applyQuaternion(swing)
    bend.projectOnPlane(U).normalize()
    const twist = Math.atan2(U.dot(neutral.clone().cross(bend)), neutral.dot(bend))
    const limit = rad(leg ? 28 : 85)
    const q1 = new Q().setFromAxisAngle(U, clamp(twist, -limit, limit)).multiply(swing)
    flex = clamp(flex, 0, rad(leg ? 135 : 145))
    const local = l.upper.clone().multiplyScalar(Math.cos(flex)).addScaledVector(l.flex, Math.sin(flex))
    const hinge = new Q().setFromUnitVectors(l.lower, local)
    const ankle = new Q()
    if (leg) {
      const counter = q1.clone().multiply(hinge).invert()
      ankle.rotateTowards(counter, rad(42))
    }
    l.rot = [q1, hinge, ankle]
    apply(l, l.rot)
  }
  let history = [],
    drag
  function remember() {
    history.push({
      axial: spine.map((a) => a.value.slice()),
      camera: snapshot(),
      sex,
      stance,
      angle,
      artMode,
      artPose,
      chestShape,
      bust: +bustSlider.value,
      values: inputs.map((e) => e.value),
      rot: limbs.map((l) => l.rot),
      preset: [...$('#poses').children].findIndex((e) => e.classList.contains('active')),
    })
    if (history.length > 40) history.shift()
  }
  $('#undo').onclick = () => {
    let s = history.pop()
    if (!s) return
    reset(s.sex)
    stance = s.stance
    spine.forEach((a, i) => (a.value = s.axial[i]))
    seat.visible = stance === 9
    artMode = s.artMode ?? false
    artPose = s.artPose ?? 0
    chestShape = s.chestShape === 'rounded' ? 'rounded' : 'base'
    bustSlider.value = s.bust ?? 0
    inputs.forEach((e, i) => (e.value = s.values[i]))
    limbs.forEach((l, i) => (l.rot = s.rot[i]))
    mark('#poses', s.preset)
    update()
    configure(cam, s.camera)
    orbit.target.fromArray(s.camera.target)
    orbit.update()
    select(s.angle)
    draw()
  }
  inputs.forEach((e) => {
    e.onpointerdown = remember
    e.onkeydown = (e) => {
      if (!e.repeat) remember()
    }
  })
  const ray = new T.Raycaster()
  function hit(e, plane) {
    let r = main.getBoundingClientRect()
    ray.setFromCamera(
      { x: (2 * (e.clientX - r.left)) / r.width - 1, y: 1 - (2 * (e.clientY - r.top)) / r.height },
      cam,
    )
    return ray.ray.intersectPlane(plane, new V())
  }
  const controls = limbs.map((l) => ({ l, pin: l.pin, joint: l.c }))
  for (let [j, l] of limbs.entries()) {
    const pin = document.createElement('button')
    pin.title = [tr('leftElbow'), tr('rightElbow'), tr('leftKnee'), tr('rightKnee')][j]
    pin.className = 'pin elbow'
    pin.setAttribute('aria-label', pin.title)
    main.append(pin)
    controls.push({ l, pin, joint: l.b })
  }
  function joints(l) {
    return [l.a, l.b, l.c].map((b) => b.quaternion.clone())
  }
  function blocked(j) {
    const collisions = contacts(j),
      moving = groups[j]
    return (
      minY(moving) < -0.00025 ||
      (seat.visible && minY(moving, true) < seat.scale.y - 0.00025) ||
      collisions.length > 0
    )
  }
  function clearPath(l, from, old) {
    const j = limbs.indexOf(l),
      to = joints(l),
      set = (t) =>
        apply(
          l,
          from.map((q, i) => q.clone().slerp(to[i], t)),
        )
    const count = Math.min(
      12,
      Math.max(1, Math.ceil(Math.max(...to.map((q, i) => q.angleTo(from[i]))) / 0.18)),
    )
    for (let step = 1; step <= count; step++) {
      set(step / count)
      if (!blocked(j)) continue
      let lo = (step - 1) / count,
        hi = step / count
      for (let k = 0; k < 5; k++) {
        let mid = (lo + hi) / 2
        set(mid)
        if (blocked(j)) hi = mid
        else lo = mid
      }
      set(lo)
      l.rot = lo ? joints(l) : old
      return
    }
  }
  for (const { l, pin, joint } of controls) {
    pin.onpointerdown = (e) => {
      if (drag) return
      stopMotion()
      remember()
      orbit.enabled = false
      pin.setPointerCapture(e.pointerId)
      const f = capture(l),
        pos = current().group.localToWorld(world(joint)),
        plane = new T.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new V()), pos)
      drag = { id: e.pointerId, f, plane, offset: pos.sub(hit(e, plane)), angles: angles(l) }
    }
    pin.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return
      let target = hit(e, drag.plane)
      if (!target) return
      current().group.worldToLocal(target.add(drag.offset))
      target.y = Math.max(target.y, 0)
      const from = joints(l),
        old = l.rot
      const knee = l.leg && joint === l.b
      const arm = limbs[l.sign > 0 ? 0 : 1],
        armBase = joints(arm),
        armOld = arm.rot
      if (knee && stance === 9 && !arm.rot) {
        arm.a.rotateOnWorldAxis(X, rad(-17))
        arm.rot = joints(arm)
        if (blocked(l.sign > 0 ? 0 : 1)) {
          apply(arm, armBase)
          arm.rot = armOld
        }
      }
      if (joint === l.b) {
        const direction = target
          .sub(drag.f.a)
          .applyQuaternion(l.a.parent.getWorldQuaternion(new Q()).invert())
          .normalize()
        if (!direction.lengthSq()) return
        const { u, bend, flex } = drag.angles
        if (knee) {
          const pitch = clamp(Math.atan2(direction.z, -direction.y), rad(-25), rad(127))
          const side = clamp(Math.asin(clamp(direction.x * l.sign, -1, 1)), rad(-16), rad(50))
          direction.set(
            l.sign * Math.sin(side),
            -Math.cos(side) * Math.cos(pitch),
            Math.cos(side) * Math.sin(pitch),
          )
          const swing = new Q().setFromUnitVectors(u, direction)
          const thigh = swing.clone().multiply(drag.f.qa)
          const ankle = new Q().rotateTowards(thigh.clone().multiply(drag.f.qb).invert(), rad(42))
          l.rot = [thigh, drag.f.qb.clone(), ankle]
          apply(l, l.rot)
        } else
          constrain(
            l,
            direction,
            bend.clone().applyQuaternion(new Q().setFromUnitVectors(u, direction)),
            flex,
          )
      } else solve(l, drag.f, target)
      clearPath(l, from, old)
      if (knee && armOld !== arm.rot && from[0].angleTo(l.a.quaternion) < 0.001) {
        apply(arm, armBase)
        arm.rot = armOld
      }
      mark('#poses', -1)
      draw()
      refresh()
    }
    pin.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) {
        drag = null
        orbit.enabled = true
      }
    }
  }

  function mark(id, i) {
    ;[...$(id).children].forEach((el, j) => el.classList.toggle('active', i === j))
  }
  function buttons(id, names, fn) {
    names.forEach((name, i) => {
      let b = document.createElement('button')
      b.textContent = name
      b.onclick = () => fn(i)
      $(id).append(b)
    })
  }
  // Wrist and ankle offsets in metres from the shoulder or hip of a 168 cm figure.
  const down = [0.095, -0.451, 0.065],
    hip = [0.08, -0.305, 0.11],
    wave = [0.325, 0.156, 0.128],
    up = [0.132, 0.432, 0.08],
    out = [0.465, 0, 0.03]
  const poses = [
    [],
    [down, down],
    [wave, down],
    [hip, hip],
    [out, out],
    [up, up],
    [down, [0.075, -0.35, 0.28], [0.025, -0.68, -0.25], null],
    [down, down, [0.015, -0.42, 0.32], null],
    [
      [0.18, -0.08, 0.335],
      [0.18, -0.08, 0.335],
    ],
  ]
  const seat = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ color: 0xcccccc, transparent: true, opacity: 0.62 }),
  )
  scene.add(seat)
  renderer.shadowMap.enabled = true
  const key = scene.children.find((o) => o.isDirectionalLight)
  key.castShadow = true
  key.position.set(1, 6, 1)
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 10 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.002
  mesh.castShadow = true
  seat.receiveShadow = true
  seat.castShadow = true
  const floorPlane = new T.Mesh(
    new T.PlaneGeometry(20, 20),
    new T.ShadowMaterial({ opacity: 0.15, depthWrite: false }),
  )
  floorPlane.rotation.x = -Math.PI / 2
  floorPlane.receiveShadow = true
  scene.add(floorPlane)
  function placeBody() {
    const root = bone('root'),
      s = inputs[0].value / 168
    const sit = stance === 9,
      floor = stance === 10 || stance === 11,
      side = stance === 14
    if (stance === 12 || stance === 13) root.rotation.x = -Math.PI / 2
    if (side) root.rotation.z = Math.PI / 2
    if (floor) bone('spine05').rotation.x = -0.16
    for (let [j, l] of limbs.entries()) {
      if (!l.leg) {
        // Rotate arms toward the torso, bend elbows for lap and side support.
        l.a.rotation.z = l.sign * rad(side ? -46 : sit ? -44 : floor ? -26 : -27)
        l.a.rotation.x = T.MathUtils.degToRad(side ? -40 : sit ? -14 : floor ? 18 : 0)
        l.b.rotation.x = rad(side ? -62 : sit ? -47 : floor ? -10 : 8)
        if (stance === 11) {
          l.a.rotation.set(rad(17), 0, rad(-24 * l.sign))
          l.b.rotation.x = rad(8)
        } else {
          const f = capture(l)
          const old = l.rot
          const local = side
            ? j === 1
              ? new V(0.045, 0.36, 0.238)
              : new V(-0.15, -0.22, 0.24)
            : sit
              ? new V(0.01 * l.sign, -0.288, 0.27)
              : floor
                ? new V(0.018 * l.sign, -0.24, 0.3)
                : new V(0.18 * l.sign, -0.425, -0.032)
          const pole = side ? new V(0.4, 0, 1) : new V(0.6 * l.sign, -1, -0.55)
          solve(
            l,
            f,
            f.a.clone().add(local.multiplyScalar(s).applyQuaternion(root.quaternion)),
            pole.applyQuaternion(root.quaternion),
          )
          l.rot = old
        }
      } else {
        const [thigh, knee] = sit
          ? [-86, 86]
          : stance === 10
            ? [-90, 6]
            : stance === 11
              ? [-120, 68]
              : stance === 13
                ? [-55, 108]
                : side
                  ? j === 2
                    ? [-44, 57]
                    : [-12, 19]
                  : [0, 0]
        l.a.rotation.x = T.MathUtils.degToRad(thigh)
        l.b.rotation.x = T.MathUtils.degToRad(knee)
        if (stance === 13) l.c.rotation.x = rad(-37)
        if (stance === 11) l.c.rotation.x = rad(38)
        if (side) l.a.rotation.z = -l.sign * 0.1
      }
    }
    ground()
    // Seek the first forearm or hand contact on the lap, without crossing it.
    if (sit || stance === 10) {
      for (let j = 0; j < 2; j++) {
        const l = limbs[j],
          base = l.a.quaternion.clone()
        function hits(angle) {
          l.a.quaternion.copy(base).premultiply(new Q().setFromAxisAngle(X, rad(angle)))
          return contacts(j).length > 0
        }
        let safe = 0
        while (safe > -30 && hits(safe)) safe -= 5
        let stop = safe + 5
        while (stop < 36 && !hits(stop)) {
          safe = stop
          stop += 5
        }
        if (stop < 36) {
          for (let k = 0; k < 7; k++) {
            const mid = (safe + stop) / 2
            if (hits(mid)) stop = mid
            else safe = mid
          }
          hits(safe - 0.25)
        } else hits(0)
      }
    }
  }
  function pose(i) {
    spine.forEach((a) => (a.value = [0, 0, 0]))
    artPose = artMode && !sex && presetFor(i) ? i : 0
    stance = i === 15 ? 0 : i
    seat.visible = i === 9

    limbs.forEach((l) => (l.rot = null))
    inputs.slice(7).forEach((e) => (e.value = 0))
    update()
    if (!artPose)
      poses[i]?.forEach((xyz, j) => {
        if (!xyz) return
        let l = limbs[j],
          f = capture(l),
          target = new V(...xyz)
        target.x *= l.sign
        target.multiplyScalar(inputs[0].value / 168).add(f.a)
        solve(l, f, target, l.leg ? new V(0, 0, 1) : new V(l.sign * 0.7, -0.65, -0.65))
      })
    mark('#poses', i)
    draw()
    if (ready && visibleCast().length === 1 && angle < shots.length)
      view(i === 15 ? 0 : i >= 12 ? 4 : i >= 9 ? 1 : angle >= 0 ? angle : 1)
    refresh()
  }
  buttons(
    '#poses',
    [
      tr('restPose'),
      tr('standing'),
      tr('wave'),
      tr('handsOnHips'),
      tr('tPose'),
      tr('armsUp'),
      tr('heelCurl'),
      tr('kneeLift'),
      tr('reachForward'),
      tr('seated'),
      tr('legsExtended'),
      tr('kneesBent'),
      tr('lyingBack'),
      tr('kneesRaised'),
      tr('sideLying'),
      tr('handsOnHead'),
    ],
    (i) => {
      remember()
      pose(i)
    },
  )
  function setArtMode(next) {
    if (artMode === next) return
    remember()
    const id = [...$('#poses').children].findIndex((b) => b.classList.contains('active'))
    artMode = next
    if ((id === 15 || artPose === 15) && !next) pose(1)
    else if (id >= 0) pose(id)
    else {
      artPose = 0
      update()
    }
    saveScene()
  }
  $('#artFigure').onclick = () => withAssets(ensureStudy(), () => setArtMode(true))
  $('#standardFigure').onclick = () => {
    assetRequest++
    setArtMode(false)
  }
  function switchBody(s) {
    remember()
    sex = s
    $('#female').classList.toggle('active', !s)
    $('#male').classList.toggle('active', !!s)
    if (s && artPose) pose(artPose === 15 ? 1 : artPose)
    else update()
  }
  $('#female').onclick = () => withAssets(ensureBody(0), () => switchBody(0))
  $('#male').onclick = () => withAssets(ensureBody(1), () => switchBody(1))
  $('#reset').onclick = () => {
    remember()
    reset(sex)
    if (visibleCast().length === 1) view(1)
  }
  const shots = [
    [tr('frontWide'), 0, 0],
    [tr('threeQuarter'), 35, 6],
    [tr('sideWide'), 90, 5],
    [tr('rearWide'), 180, 0],
    [tr('highAngle'), 25, 48],
    [tr('lowAngle'), 10, -21, 39],
    [tr('closeUp'), 0, 0, 23, 0.255],
    [tr('profile'), 90, 2, 27, 0.39],
    [tr('rearMedium'), 180, 2, 31, 0.65],
    [tr('value45Overhead'), 0, 45, 42, 0.73],
    [tr('medium'), 0, 1, 30, 0.62],
    [tr('lowWide'), 24, -29, 70],
    [tr('overShoulder'), 145, 6, 38, 0.39],
    [tr('topDown'), 0, 87, 45],
    [tr('dutchAngle'), 13, 4, 32, 0, -17],
  ]
  const storeKey = 'labtool.pose.cameras.v1'
  let angle = 1,
    custom = [],
    timer,
    frame = 0,
    thumbRenderer,
    revision = 0
  try {
    custom = JSON.parse(storage.getItem(storeKey) || '[]')
    for (const camera of custom) {
      if (walkingDemo && camera.demoName && camera.demoName === camera.name) {
        camera.name = camera.demoName = tr('twoShot')
      }
    }
  } catch {}
  function snapshot() {
    return {
      eye: cam.position.toArray(),
      target: orbit.target.toArray(),
      up: cam.up.toArray(),
      fov: cam.fov,
    }
  }
  function compose(i, aspect, body) {
    if (i >= shots.length) return resolveShot(custom[i - shots.length])
    const [, az, el, fov = 30, crop, roll = 0] = shots[i]
    const { center, head, axis, scale } = body
    // Build the optical frame locally, then rotate the complete frame once.
    const dir = new V().setFromSphericalCoords(1, rad(90 - el), rad(az))
    const overhead = body.stance >= 12 && (i === 4 || i === 13)
    if (overhead && i === 4) dir.setFromSphericalCoords(1, rad(34), rad(body.stance === 14 ? 10 : 83))
    const right = new V().crossVectors(worldY, dir).normalize().applyAxisAngle(dir, rad(roll))
    const orientation = overhead ? body.heading : body.rotation
    dir.applyQuaternion(orientation)
    right.applyQuaternion(orientation)
    const up = new V().crossVectors(dir, right),
      target = center.clone(),
      f = 1 / Math.tan(rad(fov / 2))
    let distance = 0
    if (crop) {
      target.copy(head).addScaledVector(axis, scale * (0.104 - crop / 2))
      if (i === 12) target.addScaledVector(right, -scale * 0.115)
      distance = scale * crop * f * 0.54 * Math.max(1, 0.72 / aspect)
    } else {
      const p = new V()
      for (let j = 0; j < n; j++) {
        p.fromBufferAttribute(body.points, j).sub(target)
        distance = Math.max(
          distance,
          p.dot(dir) + 1.25 * f * Math.max(Math.abs(p.dot(right)) / aspect, Math.abs(p.dot(up))),
        )
      }
    }
    return {
      eye: dir.multiplyScalar(distance).add(target).toArray(),
      target: target.toArray(),
      up: up.toArray(),
      fov,
    }
  }
  function configure(camera, s) {
    camera.position.fromArray(s.eye)
    camera.up.fromArray(s.up)
    camera.fov = s.fov
    camera.lookAt(...s.target)
    camera.updateProjectionMatrix()
  }
  function select(i) {
    angle = i
    overview = false
    document
      .querySelectorAll('[data-shot]')
      .forEach((b) => b.classList.toggle('active', Number(b.dataset.shot) === i))
    rows()
    $('#openViews').textContent =
      shots[i]?.[0] || (i >= shots.length ? tr('customCamera') : tr('cameraPresets'))
  }
  function view(i) {
    director?.leave()
    stopMotion()
    const previousFocus = focus
    const actor = custom[i - shots.length]?.actor
    if (actor) {
      focus = actor
      cast.get(actor).group.visible = true
      $('#subject').textContent = `${tr('subject')} ` + actor
    }
    const s = compose(i, cam.aspect, subject()) || compose(1, cam.aspect, subject())
    configure(cam, s)
    orbit.target.fromArray(s.target)
    orbit.update()
    select(i)
    draw()
    if (focus !== previousFocus) refresh()
  }
  function tile(name, parent) {
    const b = document.createElement('button')
    b.className = 'tile'
    b.title = name
    const caption = document.createElement('span')
    caption.textContent = name
    b.append(document.createElement('canvas'), caption)
    $(parent).append(b)
    return b
  }
  function addShot(i, parent) {
    const b = tile(
      shots[i]?.[0] || custom[i - shots.length]?.name || `${tr('camera')} ` + (i - shots.length + 1),
      parent,
    )
    b.dataset.shot = i
    b.onclick = () => {
      if (i < shots.length) startPick(i)
      else {
        panel(false)
        director.enter(i - shots.length)
      }
    }
    return b
  }
  function saveLocal() {
    director?.invalidate()
    saveScene()
    try {
      storage.setItem(storeKey, JSON.stringify(custom))
      $('#status').textContent = tr('cameraSavedInThisBrowser')
    } catch {
      $('#status').textContent = tr('changesWillLastForThisSession')
    }
  }
  function saved() {
    rows()
    $('#saved').replaceChildren()
    custom.forEach((s, j) => {
      const box = document.createElement('section')
      box.id = 'slot' + j
      $('#saved').append(box)
      addShot(j + shots.length, '#' + box.id)
      const del = document.createElement('button')
      del.textContent = '×'
      del.title = tr('deleteCamera')
      del.onclick = () => {
        const i = shots.length + j
        inputsAB.forEach((el) => {
          if (+el.value >= i) el.value = String(+el.value === i ? 0 : +el.value - 1)
        })
        custom.splice(j, 1)
        director?.removed(j)
        saveLocal()
        saved()
        select(angle === i ? -1 : angle > i ? angle - 1 : angle)
        refresh()
      }
      box.append(del)
    })
  }
  const plus = tile(tr('addShot'), '#views')
  plus.firstChild.replaceWith(Object.assign(document.createElement('b'), { textContent: '＋' }))
  const cast = new Map(),
    worldY = new V(0, 1, 0)
  let focus = 'A',
    picking = false,
    picked = null,
    previous
  let editing = 'A',
    ready = false,
    surfaceDirty = true
  function actor(id, color, x, z) {
    const group = new T.Group()
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
    geo.setIndex(data.index)
    const object = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.76 }))
    object.castShadow = true
    object.frustumCulled = false
    const stool = seat.clone()
    stool.visible = false
    group.add(object, stool)
    scene.add(group)
    group.position.set(x, 0, z)
    const entry = {
      id,
      group,
      object,
      stool,
      name: `${tr('actor')} ` + id,
      home: [x, 0, z],
      history: [],
      state: null,
    }
    entry.read = () => {
      if (id === editing) syncSurface()
      const points = geo.attributes.position.clone().applyMatrix4(group.matrixWorld)
      return {
        points,
        heading: group.quaternion.clone(),
        center: new T.Box3()
          .setFromBufferAttribute(geo.attributes.position)
          .getCenter(new V())
          .applyMatrix4(group.matrixWorld),
        head: entry.head.clone().applyMatrix4(group.matrixWorld),
        scale: entry.height * group.scale.x,
        rotation: group.quaternion.clone().multiply(entry.rotation),
        stance: entry.stance,
      }
    }
    cast.set(id, entry)
  }
  const current = () => cast.get(editing)
  function syncSurface() {
    const a = current()
    scan()
    syncFigure(a, skeleton)
    const geo = a.object.geometry
    geo.attributes.position.array.set(coords.array)
    geo.attributes.position.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    a.head = world(bone('head'))
    a.rotation = bone('root').quaternion.clone()
    a.height = +inputs[0].value / 100
    a.stance = stance
    a.stool.visible = seat.visible
    a.stool.position.copy(seat.position)
    a.stool.scale.copy(seat.scale)
    a.group.updateMatrixWorld(true)
    helper.matrix = a.group.matrixWorld
  }
  const rosterKey = 'labtool.pose.roster.v1'
  let serial = 0,
    saveTimer,
    overview = false
  function nextId() {
    let id = '',
      v = ++serial
    while (v) {
      v--
      id = String.fromCharCode(65 + (v % 26)) + id
      v = Math.floor(v / 26)
    }
    return id
  }
  function visibleCast() {
    return [...cast.values()].filter((a) => a.group.visible)
  }
  function saveScene() {
    if (!ready) return
    studio.cancelDelay(saveTimer)
    current().state = bodyState()
    const actors = Array.from(cast.values(), (a) => ({
      id: a.id,
      name: a.name,
      color: a.object.material.color.getHex(),
      home: a.home,
      position: a.group.position.toArray(),
      yaw: a.group.rotation.y,
      scale: a.group.scale.x,
      visible: a.group.visible,
      state: a.state,
    }))
    try {
      storage.setItem(
        rosterKey,
        JSON.stringify({
          actors,
          editing,
          focus,
          serial,
          ...(walkingDemo ? { classicDefaults: true } : {}),
        }),
      )
    } catch {
      $('#sceneWarning').hidden = false
    }
  }
  function queueSave() {
    if (!ready) return
    studio.cancelDelay(saveTimer)
    saveTimer = studio.delay(saveScene, 350)
  }
  window.addEventListener('pagehide', saveScene, { signal: studio.signal })
  function initCast() {
    mesh.removeFromParent()
    seat.removeFromParent()
    let savedScene
    try {
      savedScene = JSON.parse(storage.getItem(rosterKey))
    } catch {}
    if (savedScene?.actors?.length) {
      serial = savedScene.serial
      for (const item of savedScene.actors) {
        editing = item.id
        actor(editing, item.color, item.home[0], item.home[2])
        const a = current()
        a.name = item.name
        a.group.position.fromArray(item.position)
        a.group.rotation.y = item.yaw
        a.group.scale.setScalar(item.scale ?? 1)
        a.group.visible = item.visible
        a.state = item.state
        // Upgrade only the old sample's default actor, keeping user edits and tracks.
        if (
          walkingDemo &&
          !savedScene.classicDefaults &&
          item.id === 'A' &&
          a.state.artMode &&
          a.state.artPose === 1 &&
          a.state.preset === 1
        ) {
          Object.assign(a.state, { artMode: false, artPose: 0, chestShape: 'base' })
        }
        a.state.rot = a.state.rot.map((chain) => chain?.map((q) => new Q().fromArray(q)) || null)
        restoreBody(a.state)
        syncSurface()
      }
      editing = savedScene.editing
      focus = savedScene.focus
      restoreBody(current().state)
    } else {
      actor(nextId(), 0xd4d3ce, 0, 0)
      reset(0)
      pose(2)
      syncSurface()
      current().state = bodyState()
      // Support the previous demo's locally saved B shots.
      if (custom.some((s) => s.actor === 'B')) {
        editing = nextId()
        actor(editing, 0x909090, 1.18, -0.12)
        reset(1)
        pose(1)
        syncSurface()
        current().state = bodyState()
        editing = 'A'
        restoreBody(current().state)
      }
    }
    custom = custom.filter((s) => !s.actor || cast.has(s.actor))
    history = current().history
    ready = true
    fields()
    saved()
    choices()
    if (visibleCast().length > 1) wide()
    else view(artPose && artPose !== 9 ? 0 : stance >= 12 ? 4 : 1)
    reveal()
  }
  function reveal() {
    const list = $('#actors'),
      row = list.querySelector('[aria-pressed="true"]')
    if (!row) return
    const r = row.getBoundingClientRect(),
      b = list.getBoundingClientRect()
    if (r.bottom > b.bottom) list.scrollTop += r.bottom - b.bottom
    if (r.top < b.top) list.scrollTop -= b.top - r.top
  }
  function freeSlot() {
    const occupied = [...cast.values()].map((a) => a.group.position)
    for (let k = 0; ; k++) {
      const row = Math.floor(k / 5),
        x = [0, 1, -1, 2, -2][k % 5] * 1.25 + (row % 2) * 0.6,
        z = -row * 1.65
      if (occupied.every((p) => Math.hypot(x - p.x, z - p.z) > 1.05)) return [x, z]
    }
  }
  function appendActor(copy, gender = serial % 2) {
    director?.clearSelected()
    $('#propSettings').hidden = true
    if (picking || drag) return
    current().state = bodyState()
    current().history = history
    const src = current(),
      id = nextId(),
      [x, z] = freeSlot()
    if (!copy) artMode = false
    actor(
      id,
      copy
        ? src.object.material.color.getHex()
        : [0xaeaeae, 0x909090, 0xbbafa2, 0x979fa9][(serial - 1) % 4],
      x,
      z,
    )
    editing = id
    history = current().history
    if (copy) {
      current().group.rotation.y = src.group.rotation.y
      current().group.scale.copy(src.group.scale)
      current().name = src.name.slice(0, 21) + ` ${tr('copy')} ` + id
      restoreBody(src.state)
    } else {
      reset(gender)
      pose(1)
    }
    current().state = bodyState()
    fields()
    wide()
    showControls(editing)
    refresh()
    reveal()
    saveScene()
  }
  function toggleActor(id) {
    const a = cast.get(id)
    if (a.group.visible && visibleCast().length === 1) return
    a.group.visible = !a.group.visible
    if (selectedActor === id) showControls(null)
    const fallback = visibleCast()[0].id
    if (!a.group.visible && editing === id) edit(fallback)
    if (!a.group.visible && focus === id) focus = fallback
    wide()
    refresh()
    saveScene()
  }
  function removeCurrent() {
    if (cast.size === 1) return
    const id = editing,
      a = current()
    showControls(null)
    const fallback =
      visibleCast().find((other) => other !== a) || [...cast.values()].find((other) => other !== a)
    fallback.group.visible = true
    if (focus === id) focus = fallback.id
    edit(fallback.id)
    removeFigure(a)
    scene.remove(a.group)
    a.object.geometry.dispose()
    a.object.material.dispose()
    cast.delete(id)
    choreography.prune()
    // Preserve saved compositions as fixed cameras if their subject is removed.
    for (const s of [...custom, ...captureAB]) {
      if (s?.actor === id) {
        delete s.actor
        delete s.anchor
        s.fixed = true
        s.lookAt = false
        s.follow = false
      }
      for (const m of s?.motions || [])
        if (m.subject === id) {
          delete m.subject
          m.type = 'fixed'
        }
    }
    saveLocal()
    saved()
    choices()
    wide()
    refresh()
    reveal()
    saveScene()
  }
  function wide() {
    const box = new T.Box3()
    for (const a of visibleCast()) {
      a.object.geometry.computeBoundingBox()
      a.group.updateMatrixWorld(true)
      box.union(a.object.geometry.boundingBox.clone().applyMatrix4(a.group.matrixWorld))
    }
    const size = box.getSize(new V()),
      center = box.getCenter(new V())
    cam.up.copy(worldY)
    cam.fov = 32
    const distance = size.z * 0.5 + Math.max(size.y + 0.22 * size.z, size.x / cam.aspect) * 2.24
    cam.far = Math.max(50, distance + size.length() + 10)
    cam.updateProjectionMatrix()
    cam.position.copy(center).add(new V(0, 0.21, 1).normalize().multiplyScalar(distance))
    orbit.target.copy(center)
    orbit.update()
    select(-1)
    overview = true
    draw()
  }
  $('#addActor').onclick = () => {
    const next = serial % 2
    return withAssets(ensureBody(next), () => appendActor(false, next))
  }
  $('#duplicateActor').onclick = () => appendActor(true)
  $('#allActors').onclick = wide
  $('#removeActor').onclick = () => {
    $('#confirmName').textContent = tr('confirmRemove', { name: current().name })
    $('#removeDialog').showModal()
  }
  $('#yesRemove').onclick = () => {
    $('#removeDialog').close()
    removeCurrent()
  }
  function bodyState() {
    return {
      axial: spine.map((a) => a.value.slice()),
      sex,
      stance,
      artMode,
      artPose,
      chestShape,
      bust: +bustSlider.value,
      values: inputs.map((e) => e.value),
      rot: limbs.map((l) => l.rot),
      preset: [...$('#poses').children].findIndex((e) => e.classList.contains('active')),
    }
  }
  function restoreBody(s) {
    sex = s.sex
    stance = s.stance
    $('#female').classList.toggle('active', !sex)
    $('#male').classList.toggle('active', !!sex)
    spine.forEach((a, i) => (a.value = s.axial[i]))
    seat.visible = stance === 9
    artMode = s.artMode ?? false
    artPose = s.artPose ?? 0
    chestShape = s.chestShape === 'rounded' ? 'rounded' : 'base'
    bustSlider.value = s.bust ?? 0
    inputs.forEach((e, i) => (e.value = s.values[i]))
    limbs.forEach((l, i) => (l.rot = s.rot[i]))
    mark('#poses', s.preset)
    update()
  }
  function edit(id) {
    $('#propSettings').hidden = true
    if (editing === id || picking || drag) return
    current().state = bodyState()
    current().history = history
    editing = id
    history = current().history
    restoreBody(current().state)
    fields()
    rows()
    reveal()
  }
  function tab(isCamera, keepSelection = false) {
    if (isCamera) studio.body.classList.remove('foldSide')
    director?.tab(isCamera, keepSelection)
    if (isCamera) showControls(null)
    $('#scenePanel').hidden = isCamera
    $('#cameraPanel').hidden = !isCamera
    $('#camTab').setAttribute('aria-pressed', isCamera)
    $('#sceneTab').setAttribute('aria-pressed', !isCamera)
    if (!isCamera) panel(false)
    rows()
  }
  $('#sceneTab').onclick = () => tab(false, true)
  $('#camTab').onclick = () => tab(true)
  $('#fold').onclick = () => {
    const closed = $('#inspector').classList.toggle('folded')
    $('#props').hidden = closed
    $('#fold').textContent = closed ? '⌃' : '⌄'
    $('#fold').setAttribute('aria-expanded', !closed)
  }
  function rows() {
    if (!ready) return
    const visibleCount = visibleCast().length
    $('#count').textContent = `${tr('actorsLabel')} ` + cast.size
    $('#removeActor').disabled = cast.size === 1
    const scroll = $('#actors').scrollTop
    $('#actors').replaceChildren()
    $('#subjects').replaceChildren()
    for (const [id, a] of cast) {
      const btn = document.createElement('button')
      btn.dataset.actor = id
      btn.innerHTML = '<i></i><span></span><small></small>'
      btn.children[0].style.background = '#' + a.object.material.color.getHexString()
      btn.children[1].textContent = a.name
      btn.children[2].textContent = focus === id ? tr('subject') : ''
      btn.setAttribute('aria-pressed', editing === id && !director?.hasSelected())
      btn.onclick = () => {
        director?.clearSelected()
        if (!a.group.visible) toggleActor(id)
        edit(id)
        rows()
        showControls(id)
      }
      const row = document.createElement('section'),
        eye = document.createElement('button')
      row.classList.toggle('muted', !a.group.visible)
      eye.className = 'eye'
      eye.title = (a.group.visible ? tr('hide') : tr('show')) + ' ' + a.name
      eye.disabled = a.group.visible && visibleCount === 1
      eye.innerHTML =
        '<svg viewBox="0 0 24 24"><path d="M2 12 Q12 -4 22 12 Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>' +
        (a.group.visible ? '' : '<path d="M3 3L21 21"/>') +
        '</svg>'
      eye.onclick = () => toggleActor(id)
      row.append(btn, eye)
      $('#actors').append(row)
      if (!a.group.visible) continue
      const subjectBtn = document.createElement('button')
      subjectBtn.textContent = a.name
      subjectBtn.classList.toggle('active', id === focus)
      subjectBtn.onclick = () => {
        focus = id
        view(1)
        rows()
        refresh()
      }
      $('#subjects').append(subjectBtn)
    }
    custom.forEach((s, j) => {
      const row = document.createElement('section'),
        b = document.createElement('button')
      b.innerHTML = `<svg viewBox="0 0 24 24"><rect x="2" y="5" width="13" height="14" rx="3"/><path d="M15 10L22 6V18L15 14Z"/></svg><span></span><small>${tr('cameraBadge')}</small>`
      b.querySelector('span').textContent = s.name || `${tr('camera')} ` + (j + 1)
      b.setAttribute('aria-pressed', director?.selectedIndex() === j)
      b.onclick = () => director.chosen(j, true)
      row.append(b)
      $('#actors').append(row)
    })
    $('#actors').scrollTop = scroll
    $('#subject').textContent = tr('chooseSubject')
    if (director) {
      director.list()
      return
    }
    $('#shotList').replaceChildren()
    custom.forEach((s, j) => {
      let b = document.createElement('button'),
        i = j + shots.length
      b.innerHTML = '<span></span><small></small>'
      b.firstChild.textContent = `${tr('camera')} ` + (j + 1)
      b.lastChild.textContent = s.actor ? cast.get(s.actor).name : tr('fixedView')
      b.setAttribute('aria-pressed', i === angle)
      b.onclick = () => {
        view(i)
        rows()
        refresh()
      }
      $('#shotList').append(b)
    })
    if (!custom.length) $('#shotList').innerHTML = `<small>${tr('cameraHelp')}</small>`
  }
  const colors = ['#ffffff', '#252525', '#315aff', '#24bc57', '#ffda23', '#ff4141']
  for (const color of colors) {
    const b = document.createElement('button')
    b.style.background = color
    b.title = color
    b.onclick = () => paintActor(color)
    $('#palette').append(b)
  }
  const wheel = document.createElement('input')
  wheel.type = 'color'
  wheel.title = tr('customColor')
  wheel.oninput = () => paintActor(wheel.value)
  $('#palette').append(wheel)
  function paintActor(color) {
    current().object.material.color.set(color)
    mesh.material.color.set(color)
    fields()
    rows()
    draw()
    refresh()
  }
  $('#actorName').oninput = (e) => {
    queueSave()
    current().name = e.target.value.trim() || `${tr('actor')} ` + editing
    rows()
  }
  $('#actorName').onblur = () => ($('#actorName').value = current().name)
  const axes = ['X', 'Y', 'Z'].map((name, i) => {
    const label = document.createElement('label')
    label.innerHTML =
      name + '<input type="number" step="0.05" min="' + (i === 1 ? 0 : -1000) + '" max="1000">'
    $('.axes').append(label)
    const el = label.lastChild
    el.setAttribute('aria-label', `${tr('actorPosition')} ` + name)
    const move = (value) => {
      current().group.position.setComponent(i, clamp(value, +el.min, 1000))
      transform()
    }
    el.oninput = () => {
      if (el.value !== '') move(+el.value)
    }
    el.onchange = fields
    scrubNumber(el, {
      step: 0.01,
      precision: 3,
      begin: () => current().group.position.getComponent(i),
      preview: move,
      finish: (start, cancel) => {
        if (cancel) move(start)
        fields()
      },
    })
    return el
  })
  function transform() {
    const a = current()
    a.group.updateMatrixWorld(true)
    // Let the user see the turn from the current camera while manipulating the object.
    if (editing === focus && angle >= 0) select(-1)
    draw()
    refresh()
    $('#yawLabel').value = $('#yaw').value + '°'
    $('#sizeLabel').value = $('#size').value + '%'
  }
  $('#size').oninput = (e) => {
    current().group.scale.setScalar(+e.target.value / 100)
    transform()
  }
  $('#yaw').oninput = (e) => {
    current().group.rotation.y = rad(+e.target.value)
    transform()
  }
  $('#origin').onclick = () => {
    const a = current()
    a.group.position.fromArray(a.home)
    a.group.rotation.y = 0
    a.group.scale.setScalar(1)
    fields()
    transform()
  }
  function fields() {
    const a = current()
    $('#actorName').value = a.name
    const color = '#' + a.object.material.color.getHexString()
    mesh.material.color.set(color)
    wheel.value = color
    wheel.classList.toggle('selected', !colors.includes(color))
    colors.forEach((c, i) => $('#palette').children[i].setAttribute('aria-pressed', c === color))
    axes.forEach((el, i) => (el.value = a.group.position.getComponent(i).toFixed(3)))
    $('#yaw').value = Math.round(T.MathUtils.radToDeg(a.group.rotation.y))
    $('#size').value = Math.round(a.group.scale.x * 100)
    $('#yawLabel').value = $('#yaw').value + '°'
    $('#sizeLabel').value = $('#size').value + '%'
  }
  function subject(id = focus) {
    const body = cast.get(id).read()
    body.axis = worldY.clone().applyQuaternion(body.rotation)
    return body
  }
  function tagged(id = focus) {
    const body = subject(id)
    return { ...snapshot(), actor: id, anchor: body.center.toArray(), heading: body.heading.toArray() }
  }
  function resolveShot(s) {
    if (!s?.actor) return s
    const body = subject(s.actor),
      anchor = new V(...s.anchor)
    if (s.lookAt && !s.follow) return { ...s, target: body.center.toArray() }
    // Legacy shots stored only a world-space offset. Preserve their original direction.
    const rotation = s.heading
      ? body.heading.clone().multiply(new Q().fromArray(s.heading).invert())
      : new Q()
    const follow = (v) => new V(...v).sub(anchor).applyQuaternion(rotation).add(body.center).toArray()
    return {
      ...s,
      eye: follow(s.eye),
      target: follow(s.target),
      up: new V(...s.up).applyQuaternion(rotation).toArray(),
    }
  }
  let requestedPreset = -1,
    requestedMotion = null,
    motionTarget = null
  function startPick(index = -1, motion = null) {
    if (!$('#pathTools').hidden) return
    director?.stopProgram()
    requestedMotion = motion
    requestedPreset = typeof index === 'number' ? index : -1
    director?.leave()
    if (picking) return
    previous = { camera: snapshot(), focus, angle }
    picking = true
    picked = null
    panel(false)
    $('main').classList.add('picking')
    $('#picker').hidden = false
    $('#confirm').disabled = true
    $('#confirm').style.display = motion || requestedPreset >= 0 ? 'none' : ''
    $('#hint').textContent = motion
      ? tr('chooseFollow', { name: pans[motion.type] })
      : requestedPreset >= 0
        ? tr('chooseTarget', { name: shots[requestedPreset][0] })
        : tr('clickAnActorThenAddA')
    if (motion || visibleCast().length > 1) wide()
    else draw()
  }
  plus.onclick = $('#subject').onclick = startPick
  function finishPick(ok) {
    if (!picking) return
    picking = false
    requestedMotion = null
    $('#picker').hidden = true
    $('main').classList.remove('picking')
    if (ok && picked) {
      custom.push(tagged(picked))
      saveLocal()
      saved()
      choices()
      select(shots.length + custom.length - 1)
    } else {
      focus = previous.focus
      configure(cam, previous.camera)
      orbit.target.fromArray(previous.camera.target)
      orbit.update()
      select(previous.angle)
    }
    rows()
    draw()
    if (ok) {
      director?.chosen(custom.length - 1)
      director.locate()
    }
  }
  $('#cancelPick').onclick = () => finishPick(false)
  $('#confirm').onclick = () => finishPick(true)
  let downPoint
  renderer.domElement.addEventListener('pointerdown', (e) => {
    downPoint = [e.clientX, e.clientY]
  })
  renderer.domElement.addEventListener(
    'pointerup',
    (e) => {
      if (
        e.button !== 0 ||
        !downPoint ||
        Math.hypot(e.clientX - downPoint[0], e.clientY - downPoint[1]) > 5
      )
        return
      const r = renderer.domElement.getBoundingClientRect()
      ray.setFromCamera(
        { x: ((e.clientX - r.left) * 2) / r.width - 1, y: 1 - ((e.clientY - r.top) * 2) / r.height },
        cam,
      )
      scene.updateMatrixWorld(true)
      const entries = [...cast].filter(([, a]) => a.group.visible)
      const hit = ray.intersectObjects(
        entries.map(([, a]) => a.figure || a.object),
        false,
      )[0]
      if (!picking) {
        if (director?.pick(ray)) return
        if (hit) {
          const id = entries.find(([, a]) => (a.figure || a.object) === hit.object)[0]
          edit(id)
          tab(false)
          showControls(id)
        } else showControls(null)
        return
      }
      if (!hit) {
        $('#hint').textContent = picked ? tr('actorPicked', { id: picked }) : tr('clickAnActorInTheScene')
        return
      }
      picked = entries.find(([, a]) => (a.figure || a.object) === hit.object)[0]
      focus = picked
      $('#hint').textContent = tr('actorPicked', { id: picked })
      $('#confirm').disabled = false
      if (requestedMotion) {
        const motion = requestedMotion,
          id = picked
        finishPick(false)
        director.applyMotion(motion.type, motion.camera, id)
        return
      }
      if (requestedPreset >= 0) {
        const [width, height] = dimensions()
        const s = compose(requestedPreset, width / height, subject(picked))
        custom.push({ ...tagged(picked), ...s, follow: true, name: shots[requestedPreset][0] })
        picking = false
        $('#picker').hidden = true
        $('main').classList.remove('picking')
        configure(cam, previous.camera)
        orbit.target.fromArray(previous.camera.target)
        orbit.update()
        select(previous.angle)
        saved()
        saveLocal()
        choices()
        director.chosen(custom.length - 1)
        director.locate()
        return
      }
      if (visibleCast().length > 1) view(0)
    },
    true,
  )
  for (let i of [6, 0, 2, 7, 8, 4, 9, 5, 10, 11, 12, 13, 14, 1, 3]) addShot(i, '#views')
  saved()
  function refresh() {
    director?.invalidate()
    const id = ++revision
    studio.cancelDelay(timer)
    if ($('#panel').hidden) return
    timer = studio.delay(() => {
      if (!thumbRenderer) {
        thumbRenderer = newRenderer({ antialias: true })
        thumbRenderer.setSize(184, 184)
        thumbRenderer.setClearColor(0xeeeeee)
      }
      const body = subject(),
        c = new T.PerspectiveCamera(30, 1, 0.01, 50)
      const list = [...studio.root.querySelectorAll('#panel .tile canvas')].filter(
        (el) => el.getClientRects().length,
      )
      function next() {
        if (id !== revision || !list.length) return
        const el = list.shift(),
          data = el.parentElement.dataset
        if (data.move) {
          if (el !== motionHover) paintMotionThumb(el, body, 0.4)
          studio.frame(next)
          return
        }
        configure(c, compose(+data.shot, 1, body))
        const visible = helper.visible
        helper.visible = false
        renderCamera(thumbRenderer, c)
        helper.visible = visible
        el.width = el.height = 184
        el.getContext('2d').drawImage(thumbRenderer.domElement, 0, 0)
        studio.frame(next)
      }
      next()
    }, 110)
  }
  function panel(open, motion = false, target = null, customView = false) {
    motionTarget = open && motion ? target : null
    stopMotionThumb()
    $('#motionScope').hidden = !motion
    $('#motionScope').textContent = motionTarget
      ? `${tr('addTo')} ` + (motionTarget.name || tr('currentCamera'))
      : tr('selectAMoveToCreateA')
    $('#movie').open = customView
    if (open && director) {
      director.leave()
      tab(true)
    }
    $('#panel').hidden = !open
    $('main').classList.toggle('open', open)
    $('#camera').classList.toggle('active', open)
    $('#fixed').classList.toggle('active', !motion)
    $('#motion').classList.toggle('active', motion)
    $('#movie').hidden = !motion
    if (motion) choices()
    $('#views').hidden = $('#saved').hidden = motion
    $('#moves').hidden = !motion
    $('#status').textContent = motion
      ? tr('hoverToPreviewAMoveFollow')
      : tr('dragEmptySpaceToOrbitScroll')
    $('#scroll').scrollTop = customView ? $('#scroll').scrollHeight : 0
    refresh()
    draw(true)
  }
  $('#camera').onclick = () => panel($('#panel').hidden)
  $('#close').onclick = () => panel(false)
  $('#fit').onclick = () => {
    focus = editing
    view(stance >= 12 ? 4 : 1)
    refresh()
  }
  $('#fixed').onclick = $('#openViews').onclick = () => panel(true)
  $('#motion').onclick = $('#play').onclick = () => panel(true, true)

  const dialog = $('#screen'),
    progress = $('#progress'),
    info = $('#time')
  const inputsAB = [$('#startShot'), $('#endShot')]
  let captureAB = [null, null],
    filmRenderer,
    clip,
    job
  const movieCam = new T.PerspectiveCamera(30, 1, 0.01, 50)
  function dimensions() {
    const ratio = $('#ratio').value
    if (ratio !== 'auto') return ratio.split(',').map(Number)
    const even = (x) => Math.max(2, Math.round(x / 2) * 2)
    return cam.aspect >= 1 ? [1280, even(1280 / cam.aspect)] : [even(1280 * cam.aspect), 1280]
  }
  function specs() {
    const [w, h] = dimensions()
    $('#secs').value = $('#duration').value + ` ${tr('secondsSuffix')}`
    $('#spec').textContent = w + ' × ' + h + `　${tr('value30FpsSilentMP4')}`
  }
  function choices() {
    inputsAB.forEach((el, j) => {
      const v = el.value
      el.replaceChildren()
      shots.forEach(([label], i) => el.add(new Option(label, i)))
      custom.forEach((_, i) =>
        el.add(
          new Option(
            (custom[i].actor || tr('fixed')) + ` ${tr('cameraLabel')} ` + (i + 1),
            i + shots.length,
          ),
        ),
      )
      if (captureAB[j]) el.add(new Option(tr('capturedView'), 'manual'))
      el.value = v || String(j ? 2 : 0)
      if (el.selectedIndex < 0) el.value = String(j ? 2 : 0)
    })
    specs()
  }
  inputsAB.forEach((el, j) => {
    $(j ? '#setEnd' : '#setStart').onclick = () => {
      captureAB[j] = tagged()
      choices()
      el.value = 'manual'
      $('#status').textContent = tr('viewRecorded', { end: j ? tr('end') : tr('start') })
    }
  })
  $('#swap').onclick = () => {
    const [a, b] = inputsAB.map((el) => el.value)
    captureAB.reverse()
    choices()
    inputsAB[0].value = b
    inputsAB[1].value = a
  }
  $('#duration').oninput = $('#ratio').onchange = () => {
    specs()
    director?.invalidate()
  }
  function makeClip() {
    const [width, height] = dimensions(),
      aspect = width / height
    for (const [j, el] of inputsAB.entries()) {
      const id = (el.value === 'manual' ? captureAB[j] : custom[+el.value - shots.length])?.actor
      if (id) cast.get(id).group.visible = true
    }
    rows()
    draw()
    const body = subject()
    const [a, b] = inputsAB.map((el, j) =>
      el.value === 'manual'
        ? resolveShot(captureAB[j])
        : { actor: focus, ...compose(+el.value, aspect, body) },
    )
    return transition(a, b, width, height, +$('#duration').value)
  }
  function transition(a, b, width, height, duration) {
    const aspect = width / height
    const cross = !a.fixed && !b.fixed && a.actor && b.actor && a.actor !== b.actor
    const decode = (s) => {
      const center = new V(...s.target),
        offset = new V(...s.eye).sub(center)
      const polar = new T.Spherical().setFromVector3(offset)
      const back = offset.normalize(),
        right = new V().crossVectors(new V(0, 1, 0), back).normalize()
      const up = back.clone().cross(right),
        actual = new V(...s.up)
      return { center, polar, roll: Math.atan2(-actual.dot(right), actual.dot(up)) }
    }
    const A = decode(a),
      B = decode(b)
    const shortest = (x) => Math.atan2(Math.sin(x), Math.cos(x))
    let pullback = 0
    if (cross) {
      const mid = A.center.clone().lerp(B.center, 0.5)
      const back = new V().setFromSphericalCoords(
        1,
        (A.polar.phi + B.polar.phi) / 2,
        A.polar.theta + 0.5 * shortest(B.polar.theta - A.polar.theta),
      )
      const right = new V()
        .crossVectors(worldY, back)
        .normalize()
        .applyAxisAngle(back, A.roll + shortest(B.roll - A.roll) * 0.5)
      const up = back.clone().cross(right),
        p = new V(),
        factor = 1.13 / Math.tan(rad((a.fov + b.fov) * 0.25))
      for (const actor of [a.actor, b.actor]) {
        const points = subject(actor).points
        for (let i = 0; i < points.count; i++) {
          p.fromBufferAttribute(points, i).sub(mid)
          pullback = Math.max(
            pullback,
            p.dot(back) + factor * Math.max(Math.abs(p.dot(right)) / aspect, Math.abs(p.dot(up))),
          )
        }
      }
      pullback = Math.max(0, pullback - (A.polar.radius + B.polar.radius) / 2)
    }
    const path = (t) => {
      const w = t * t * (3 - 2 * t),
        lerp = (x, y) => x + (y - x) * w
      const target = A.center.clone().lerp(B.center, w)
      const offset = new V().setFromSphericalCoords(
        lerp(A.polar.radius, B.polar.radius) + pullback * 4 * w * (1 - w),
        lerp(A.polar.phi, B.polar.phi),
        A.polar.theta + w * shortest(B.polar.theta - A.polar.theta),
      )
      const eye = target.clone().add(offset),
        back = offset.normalize()
      const up = new V(0, 1, 0)
        .projectOnPlane(back)
        .normalize()
        .applyAxisAngle(back, A.roll + w * shortest(B.roll - A.roll))
      return { eye: eye.toArray(), target: target.toArray(), up: up.toArray(), fov: lerp(a.fov, b.fov) }
    }
    return { width, height, duration, path }
  }
  function paint(t) {
    configure(movieCam, clip.path(t))
    const visible = helper.visible
    try {
      helper.visible = false
      renderCamera(filmRenderer, movieCam, { seq: clip.seq, t: t * clip.duration })
    } finally {
      helper.visible = visible
    }
  }
  function prepare() {
    if (!filmRenderer) {
      filmRenderer = newRenderer({ antialias: true, preserveDrawingBuffer: true })
      filmRenderer.setClearColor(0xf3f3f3)
      filmRenderer.shadowMap.enabled = true
      $('#film').append(filmRenderer.domElement)
    }
    filmRenderer.setSize(clip.width, clip.height, false)
    movieCam.aspect = clip.width / clip.height
    if (!dialog.open) dialog.showModal()
    progress.value = 0
  }
  function stopMotion() {
    studio.cancelFrame(frame)
    frame = 0
  }
  function preview() {
    stopMotion()
    prepare()
    const origin = performance.now()
    function tick(now) {
      const t = clamp((now - origin) / 1000 / clip.duration, 0, 1)
      paint(t)
      progress.value = t
      info.textContent =
        (clip.duration * t).toFixed(1) + ' / ' + clip.duration + ` ${tr('secondsSuffix')}`
      if (t < 1) frame = studio.frame(tick)
    }
    tick(origin)
  }
  async function exportClip() {
    if (job) return
    stopMotion()
    prepare()
    job = new AbortController()
    $('#exit').textContent = tr('cancelExport')
    $('#download').hidden = $('#replay').hidden = true
    info.textContent = tr('preparingEncoder')
    try {
      const { encode } = await import('./video')
      if (studio.signal.aborted) return
      const blob = await encode(
        filmRenderer.domElement,
        clip.duration,
        paint,
        job.signal,
        (t) => {
          progress.value = t
          info.textContent = `${tr('exporting')} ` + Math.round(t * 100) + '%'
        },
        clip.fps || 30,
      )
      deliver('LabTool-camera-' + clip.duration + 's-' + Date.now() + '.mp4', blob)
      info.textContent = `${tr('mp4Ready')} ` + (blob.size / 1048576).toFixed(2) + ' MB'
      progress.value = 1
    } catch (err) {
      if (studio.signal.aborted) return
      info.textContent = job.signal.aborted
        ? tr('exportCanceled')
        : err.message === 'UNSUPPORTED'
          ? tr('h264EncodingIsUnavailableTry')
          : tr('exportFailedTryAgainOrChange')
      if (!job.signal.aborted) console.error(err)
    } finally {
      job = null
      if (!studio.signal.aborted) {
        $('#exit').textContent = tr('close')
        $('#download').hidden = $('#replay').hidden = false
      }
    }
  }
  $('#exit').onclick = () => (job ? job.abort() : dialog.close())
  dialog.oncancel = (e) => {
    if (job) {
      e.preventDefault()
      job.abort()
    }
  }
  dialog.onclose = stopMotion
  $('#preview').onclick = () => {
    clip = makeClip()
    preview()
  }
  $('#mp4').onclick = () => {
    clip = makeClip()
    exportClip()
  }
  $('#replay').onclick = preview
  $('#download').onclick = exportClip
  let motionHover = null,
    hoverFrame = 0
  function stopMotionThumb() {
    studio.cancelFrame(hoverFrame)
    motionHover = null
  }
  function paintMotionThumb(canvas, body, t) {
    const type = canvas.parentElement.dataset.move
    const base = compose(
      { rear: 3, side: 2, front: 0, sky: 4, down: 5, fall: 4, out: 10 }[type] ?? 1,
      1,
      body,
    )
    const shot = cameraMotion({ ...base, up: [0, 1, 0] }, [{ type, seconds: 1 }], t, () => ({
      heading: cast.get(focus).group.rotation.y,
    }))
    director.paintThumb(canvas, shot)
  }
  for (const [type, name] of Object.entries(pans)) {
    if (type === 'fixed' || type === 'draw') continue
    const button = tile(name, '#moves'),
      canvas = button.firstChild
    button.dataset.move = type
    button.title = sceneSeconds[type]
      ? `${tr('frameEntireScene')} ` + sceneSeconds[type] + ` ${tr('secondsSuffix')}`
      : tr('selectAnActorMatchActionDuration')
    button.onmouseenter = button.onfocus = () => {
      stopMotionThumb()
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const body = subject(),
        start = performance.now()
      motionHover = canvas
      let last = 0
      function tick(now) {
        if (motionHover !== canvas || !canvas.getClientRects().length) return
        if (now - last >= 60) {
          paintMotionThumb(canvas, body, ((now - start) % 2400) / 2400)
          last = now
        }
        hoverFrame = studio.frame(tick)
      }
      hoverFrame = studio.frame(tick)
    }
    button.onmouseleave = button.onblur = () => {
      if (motionHover !== canvas) return
      stopMotionThumb()
      paintMotionThumb(canvas, subject(), 0.4)
    }
    button.onclick = () => {
      if (sceneSeconds[type]) director.applyMotion(type, motionTarget)
      else startPick(-1, { type, camera: motionTarget })
    }
  }
  choices()
  studio.events.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dialog.open && !e.defaultPrevented) {
      if (picking) finishPick(false)
      else {
        stopMotion()
        panel(false)
      }
    }
  })
  orbit.addEventListener('start', () => {
    stopMotion()
    select(-1)
  })
  orbit.addEventListener('change', () => draw(true))
  const viewportObserver = new ResizeObserver(() => {
    if (studio.signal.aborted || !main.clientWidth || !main.clientHeight) return
    cam.aspect = main.clientWidth / main.clientHeight
    specs()
    cam.updateProjectionMatrix()
    renderer.setSize(main.clientWidth, main.clientHeight)
    if (overview) wide()
    else if (angle >= 0) view(angle)
    else draw()
  })
  viewportObserver.observe(main)
  studio.onDispose(() => viewportObserver.disconnect())
  // Bake the current skinned surface, then rasterize linear camera-space depth without overlays.
  function depthPNG() {
    mesh.updateMatrixWorld(true)
    cam.updateMatrixWorld()
    const source = current().figure || mesh,
      count = source.geometry.attributes.position.count
    source.updateMatrixWorld(true)
    let p = new Float32Array(count * 3),
      v = new V(),
      near = Infinity,
      far = -Infinity
    for (let i = 0; i < count; i++) {
      source
        .getVertexPosition(i, v)
        .applyMatrix4(current().group.matrixWorld)
        .applyMatrix4(cam.matrixWorldInverse)
        .toArray(p, i * 3)
      near = Math.min(near, -v.z)
      far = Math.max(far, -v.z)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(p, 3))
    geo.setIndex(source.geometry.index.clone())
    const mat = new T.ShaderMaterial({
      uniforms: { lo: { value: near }, hi: { value: far } },
      vertexShader:
        'varying float z; void main(){z=-position.z;gl_Position=projectionMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform float lo,hi;varying float z;void main(){gl_FragColor=vec4(vec3(.1+.9*(hi-z)/(hi-lo)),1.);}',
    })
    let w = Math.round(2048 * Math.min(cam.aspect, 1)),
      h = Math.round(2048 / Math.max(1, cam.aspect))
    let target = new T.WebGLRenderTarget(w, h),
      pixels = new Uint8Array(w * h * 4),
      out = document.createElement('canvas')
    out.width = w
    out.height = h
    const surface = new T.Mesh(geo, mat)
    surface.frustumCulled = false
    try {
      renderer.setRenderTarget(target)
      renderer.setClearColor(0, 1)
      renderer.render(surface, cam)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels)
    } finally {
      renderer.setRenderTarget(null)
      renderer.setClearColor(0, 0)
      target.dispose()
      mat.dispose()
      geo.dispose()
      draw()
    }
    let ctx = out.getContext('2d'),
      img = ctx.createImageData(w, h)
    for (let j = 0; j < h; j++)
      img.data.set(pixels.subarray(j * w * 4, (j + 1) * w * 4), (h - 1 - j) * w * 4)
    ctx.putImageData(img, 0, 0)
    return out.toDataURL()
  }
  $('#depth').onclick = () => deliver('pose-depth.png', pngBlob(depthPNG()))

  const id = new T.Matrix4(),
    point = new V()
  const parts = [
    'core',
    'armL',
    'armR',
    'legL',
    'legR',
    'palmL',
    'palmR',
    'soleL',
    'soleR',
    'thighL',
    'thighR',
    'upperL',
    'upperR',
  ]
  const ids = Array.from({ length: n }, (_, i) => {
    let k = i * 4
    for (let j = k + 1; j < i * 4 + 4; j++) if (data.weights[j] > data.weights[k]) k = j
    const name = data.names[data.skin[k]],
      side = Number(name.endsWith('.R'))
    const group = /finger|wrist|metacarpal/.test(name)
      ? 5
      : /toe|foot/.test(name)
        ? 7
        : /upperleg/.test(name)
          ? 9
          : /lowerleg/.test(name)
            ? 3
            : /lowerarm/.test(name)
              ? 1
              : /upperarm/.test(name)
                ? 11
                : 0
    return group ? group + side : 0
  })
  const vertices = parts.map(() => []),
    faces = parts.map(() => []),
    coords = new T.BufferAttribute(new Float32Array(n * 3), 3)
  ids.forEach((id, i) => vertices[id].push(i))
  for (let i = 0; i < data.index.length; i += 3) {
    const [a, b, c] = data.index.slice(i, i + 3)
    faces[ids[b] === ids[c] ? ids[b] : ids[a]].push(a, b, c)
  }
  pos.array.set((forms[0] || forms[1])[0].subarray(0, n * 3))
  coords.array.set(pos.array)
  const trees = faces.map((index) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', coords)
    geo.setIndex(index)
    geo.boundsTree = new MeshBVH(geo, { maxLeafSize: 6 })
    return geo.boundsTree
  })
  const groups = [
    [1, 5, 11],
    [2, 6, 12],
    [3, 7, 9],
    [4, 8, 10],
  ]
  function scan(list = parts.map((_, i) => i)) {
    mesh.updateMatrixWorld(true)
    for (const part of list)
      for (const i of vertices[part]) {
        mesh.getVertexPosition(i, point)
        coords.setXYZ(i, point.x, point.y, point.z)
      }
  }
  function minY(list, inside = false) {
    let y = Infinity
    for (const part of list)
      for (const i of vertices[part]) {
        if (
          inside &&
          (Math.abs(coords.getX(i)) > seat.scale.x / 2 ||
            Math.abs(coords.getZ(i) - seat.position.z) > seat.scale.z / 2)
        )
          continue
        y = Math.min(y, coords.getY(i))
      }
    return y
  }
  function contacts(which = -1) {
    scan()
    for (let t of trees) {
      t.refit()
      t.getBoundingBox(t.geometry.boundingBox)
    }
    const issues = []
    for (let j = 0; j < 4; j++) {
      if (which !== -1 && which !== j) continue
      for (let a of groups[j]) {
        for (let b = 0; b < parts.length; b++) {
          if (groups[j].includes(b) || (!b && a >= 9) || (!b && a === 0)) continue
          if (which < 0 && b > a) continue
          if (
            trees[a].geometry.boundingBox.intersectsBox(trees[b].geometry.boundingBox) &&
            trees[a].intersectsGeometry(trees[b].geometry, id)
          )
            issues.push(parts[a] + '-' + parts[b])
        }
      }
    }
    return issues
  }
  // Tilt only the free chain until the lowest skinned vertex touches the support.
  function restOn(l, b, parts, axis, lo, hi) {
    const q = b.quaternion.clone(),
      turn = new Q()
    function distance(a) {
      b.quaternion.copy(q).premultiply(turn.setFromAxisAngle(axis, rad(a)))
      scan(parts)
      return minY(parts)
    }
    let left = distance(lo),
      right = distance(hi)
    if (left > right) [hi, lo] = [lo, hi]
    if (Math.min(left, right) > 0) {
      distance(lo)
      return
    }
    if (Math.max(left, right) < 0) {
      distance(hi)
      return
    }
    for (let i = 0; i < 11; i++) {
      let mid = (lo + hi) * 0.5
      if (distance(mid) < 0) lo = mid
      else hi = mid
    }
    distance(hi)
  }
  const all = parts.map((_, i) => i),
    X = new V(1, 0, 0),
    Z = new V(0, 0, 1)
  function ground() {
    const root = bone('root'),
      s = +inputs[0].value / 168
    if (stance === 14) {
      for (let k = 0; k < 4; k++) {
        scan([0, 10, 12])
        const gap = minY([0, 10]) - minY([12])
        root.rotation.z -= Math.atan2(gap, 0.49 * s)
      }
    }
    scan()
    root.position.y -= minY(stance === 9 ? [7, 8] : stance === 14 ? [0, 9, 10, 11, 12] : [0, 9, 10])
    if (stance === 10 || stance === 11 || stance === 12 || stance === 13) {
      for (const [i, l] of limbs.entries()) {
        if (l.leg) {
          const bent = stance === 11 || stance === 13
          restOn(l, bent ? l.b : l.a, [i + 5, i + 1], X, -22, 22)
        } else if (stance >= 12) restOn(l, l.a, [i + 1, i + 5], X, -30, 30)
      }
    }
    if (stance === 11)
      for (let j = 0; j < 2; j++) restOn(limbs[j], limbs[j].a, [j + 1, j + 5], X, -24, 24)
    if (stance === 14) {
      restOn(limbs[3], limbs[3].a, [4, 8], Z, -20, 20)
      restOn(limbs[1], limbs[1].a, [2, 6], Z, -35, 35)
    }
    scan()
    root.position.y -= minY(all)
    scan()
    if (stance === 9) {
      seat.scale.set(0.53 * s, 1, 0.34 * s)
      seat.position.z = 0.015 * s
      const y = minY([0, 9, 10], true)
      seat.scale.y = y
      seat.position.y = y / 2
    }
  }

  const spine = [
    { name: tr('head'), joint: bone('head'), bones: ['head'], limits: [35, 65, 25], value: [0, 0, 0] },
    {
      name: tr('neck'),
      joint: bone('neck01'),
      bones: ['neck01', 'neck02', 'neck03'],
      limits: [22, 22, 22],
      value: [0, 0, 0],
    },
    {
      name: tr('waistLabel'),
      joint: bone('spine03'),
      bones: ['spine04', 'spine03', 'spine02'],
      limits: [35, 38, 29],
      value: [0, 0, 0],
    },
  ]
  function flexBody() {
    for (const a of spine) {
      for (let name of a.bones)
        bone(name).rotation.set(...a.value.map((v) => rad(v / a.bones.length)), 'YXZ')
      a.sliders.forEach((e, k) => {
        e.value = a.value[k]
        e.previousSibling.textContent = e.value + '°'
      })
    }
    mesh.updateMatrixWorld(true)
  }
  function setFlex(a, next) {
    const from = a.value
    next = next.map((v, k) => clamp(Math.round(v), -a.limits[k], a.limits[k]))
    const steps = Math.ceil(Math.max(...next.map((v, k) => Math.abs(v - from[k]))) / 6)
    for (let j = 1; j <= steps; j++) {
      const old = a.value
      a.value = next.map((v, k) => Math.round(from[k] + ((v - from[k]) * j) / steps))
      flexBody()
      if (
        contacts().length ||
        minY(all) < -0.0005 ||
        (seat.visible && minY([1, 2, 5, 6, 11, 12], true) < seat.scale.y)
      ) {
        a.value = old
        flexBody()
        break
      }
    }
    flexBody()
    mark('#poses', -1)
    draw()
    refresh()
  }
  inputs[7].parentElement.hidden = true
  for (const [i, a] of spine.entries()) {
    a.sliders = a.limits.map((limit, k) => {
      const label = document.createElement('label')
      label.innerHTML =
        a.name +
        ' ' +
        [tr('pitch'), tr('yaw'), tr('roll')][k] +
        '<output>0°</output><input type="range" min="-' +
        limit +
        '" max="' +
        limit +
        '" value="0">'
      $('article').append(label)
      const el = label.lastChild
      el.onpointerdown = remember
      el.onkeydown = (e) => {
        if (!e.repeat) remember()
      }
      el.oninput = () =>
        setFlex(
          a,
          a.value.map((v, j) => (j === k ? +el.value : v)),
        )
      return el
    })
    const pin = document.createElement('button')
    pin.title = a.name
    pin.setAttribute('aria-label', a.name)
    pin.className = 'pin axial'
    main.append(pin)
    controls.push({
      pin,
      joint: a.joint,
      anchor: () =>
        a.joint.localToWorld(
          new V(
            0,
            i === 0 ? 0.109 : i === 1 ? 0.034 : 0.064,
            i === 0 ? 0.073 : i === 1 ? 0.03 : 0.042,
          ).multiplyScalar(inputs[0].value / 168),
        ),
    })
    pin.onpointerdown = (e) => {
      if (drag) return
      stopMotion()
      remember()
      orbit.enabled = false
      pin.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: a.value.slice() }
    }
    pin.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return
      const v = drag.start.slice()
      v[0] += (e.clientY - drag.y) * 0.45
      v[i === 0 ? 1 : 2] += (e.clientX - drag.x) * (i === 0 ? 0.55 : -0.4)
      setFlex(a, v)
    }
    pin.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) {
        drag = null
        orbit.enabled = true
      }
    }
  }

  // Keep the current framing center and distance across consecutive drags and pans.
  // A change in timeline height must not change the horizontal rotation rate.
  const surface = renderer.domElement
  let orbitDrag = null
  surface.addEventListener(
    'pointerdown',
    (e) => {
      if (!orbit.enabled || panMode || e.pointerType === 'touch' || e.button !== 0 || drag) return
      const offset = cam.position.clone().sub(orbit.target)
      const right = new V(1, 0, 0).applyQuaternion(cam.quaternion),
        up = new V(0, 1, 0).applyQuaternion(cam.quaternion)
      orbitDrag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        target: orbit.target.clone(),
        roll: Math.atan2(right.y, up.y),
        rate: Math.PI / clamp(main.clientWidth * 0.8, 740, 1200),
        polar: new T.Spherical().setFromVector3(offset),
      }
      surface.setPointerCapture(e.pointerId)
    },
    true,
  )
  surface.addEventListener('pointermove', (e) => {
    const d = orbitDrag
    if (!d || d.id !== e.pointerId || !surface.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (Math.hypot(dx, dy) <= 5 && !d.moving) return
    downPoint = null
    if (!d.moving) {
      stopMotion()
      select(-1)
      d.moving = true
    }
    const theta = d.polar.theta - dx * d.rate,
      phi = clamp(d.polar.phi - dy * d.rate, 0.025, Math.PI - 0.025)
    const back = new V().setFromSphericalCoords(1, phi, theta)
    orbit.target.copy(d.target)
    cam.position.copy(d.target).addScaledVector(back, d.polar.radius)
    cam.up.copy(worldY).projectOnPlane(back).normalize().applyAxisAngle(back, d.roll)
    orbit.update()
  })
  surface.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === orbitDrag?.id) orbitDrag = null
  })
  const gizmo = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  gizmo.id = 'gizmo'
  main.append(gizmo)
  const axisDirections = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)]
  function ringAngle(x, y, ring) {
    const box = main.getBoundingClientRect()
    return Math.atan2((y - box.top - ring.y) / ring.ry, (x - box.left - ring.x) / ring.rx)
  }
  const handles = ['X', 'Y', 'Z', tr('yaw')].map((name, i) => {
    const group = document.createElementNS(gizmo.namespaceURI, 'g')
    group.innerHTML =
      '<title>' +
      name +
      '</title><path fill="none" stroke="transparent" stroke-width="16"/><path fill="none" stroke="' +
      ['#df4949', '#19ab6a', '#3576ef', '#19ab6a'][i] +
      '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    group.dataset.axis = name
    gizmo.append(group)
    group.onpointerdown = (e) => {
      if (drag || picking) return
      if (i !== 3 && group.scalePx < 2) return
      group.setPointerCapture(e.pointerId)
      orbit.enabled = false
      const cameraShot = director?.editable()
      const a = current().group
      drag = {
        cameraShot,
        id: e.pointerId,
        axis: i,
        x: e.clientX,
        y: e.clientY,
        origin: cameraShot ? new V(...cameraShot.eye) : a.position.clone(),
        yaw: a.rotation.y,
        direction: group.direction,
        vector: group.vector,
        scale: group.scalePx,
      }
      if (i === 3) {
        drag.ring = group.ring
        drag.last = ringAngle(e.clientX, e.clientY, drag.ring)
        drag.turn = 0
      }
    }
    group.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id || drag.axis !== i) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y,
        a = current().group
      if (i === 3) {
        const angle = ringAngle(e.clientX, e.clientY, drag.ring),
          diff = drag.last - angle
        drag.turn += Math.atan2(Math.sin(diff), Math.cos(diff))
        drag.last = angle
      }
      if (drag.cameraShot) {
        const s = drag.cameraShot,
          eye = drag.origin.clone(),
          target = new V(...s.target)
        if (i === 3) target.sub(eye).applyAxisAngle(worldY, drag.turn).add(eye)
        else {
          eye.setComponent(
            i,
            eye.getComponent(i) + (dx * drag.vector.x + dy * drag.vector.y) / drag.scale,
          )
          if (!s.actor) target.add(eye).sub(drag.origin)
        }
        if (eye.distanceTo(target) > 0.04)
          director.move({
            ...s,
            ...(i === 3 && s.lookAt ? { actor: null, lookAt: false, follow: false, fixed: true } : {}),
            eye: eye.toArray(),
            target: target.toArray(),
          })
        return
      }
      if (i === 3) {
        const yaw = Math.round(T.MathUtils.radToDeg(drag.yaw + drag.turn))
        $('#yaw').value = ((((yaw + 180) % 360) + 360) % 360) - 180
        a.rotation.y = rad(+$('#yaw').value)
      } else {
        const delta = (dx * drag.vector.x + dy * drag.vector.y) / drag.scale
        const next = clamp(
          Math.round((drag.origin.getComponent(i) + delta) * 100) / 100,
          i === 1 ? 0 : -1000,
          1000,
        )
        a.position.setComponent(i, next)
        axes[i].value = next.toFixed(3)
      }
      transform()
    }
    group.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) {
        drag = null
        orbit.enabled = true
        saveScene()
        drawAxes()
      }
    }
    return group
  })
  let selectedActor = null
  function showControls(id) {
    selectedActor = id
    draw(true)
  }
  function drawAxes() {
    const w = main.clientWidth,
      h = main.clientHeight,
      cameraShot = director?.editable(),
      base = cameraShot ? new V(...cameraShot.eye) : current().group.position.clone()
    const screen = (p) => {
      const q = p.clone().project(cam)
      return new T.Vector2(((q.x + 1) * w) / 2, ((1 - q.y) * h) / 2)
    }
    const origin = screen(base)
    gizmo.style.display =
      (cameraShot || selectedActor === editing) && Math.abs(base.clone().project(cam).z) < 1
        ? 'block'
        : 'none'
    if (gizmo.style.display === 'none') return
    const radius = Math.min(103, w * 0.19, h * 0.145)
    const length = (cam.position.distanceTo(base) * 2 * Math.tan(rad(cam.fov / 2)) * radius) / h
    const projection = axisDirections.map((d) =>
      screen(base.clone().addScaledVector(d, length)).sub(origin),
    )
    const flipZ = projection[0].dot(projection[2]) > 0 ? -1 : 1
    const pair = (p) => p.x.toFixed(2) + ',' + p.y.toFixed(2)
    handles.forEach((group, i) => {
      let path
      if (i === 3) {
        path = ''
        const lower = origin.y + radius * 0.5 > h - 8 ? -1 : 1
        group.ring = { x: origin.x, y: origin.y, rx: radius * 0.76, ry: lower * radius * 0.5 }
        for (let k = 0; k <= 48; k++) {
          const a = Math.PI * (0.14 + (0.72 * k) / 48)
          const v = origin
            .clone()
            .add(new T.Vector2(Math.cos(a) * radius * 0.76, lower * Math.sin(a) * radius * 0.5))
          path += (k ? 'L' : 'M') + pair(v)
        }
      } else {
        const vec = projection[i],
          sign = i === 2 ? flipZ : 1
        group.scalePx = Math.max(vec.length(), radius * 0.55) / length
        let dir = vec.clone().normalize().multiplyScalar(sign)
        if (i === 1) dir.set(0, -1)
        else {
          const side = i === 0 ? (projection[0].x >= 0 ? 1 : -1) : projection[0].x >= 0 ? -1 : 1
          const y = clamp(dir.y, -0.57, 0.2)
          dir.set(side * Math.sqrt(1 - y * y), y)
        }
        if (drag?.axis === i) dir.copy(drag.direction)
        group.direction = dir.clone()
        group.vector = dir.clone().multiplyScalar(sign)
        const tip = origin.clone().addScaledVector(dir, radius)
        const side = new T.Vector2(-dir.y, dir.x)
        const back = tip.clone().addScaledVector(dir, -11)
        path =
          'M' +
          pair(origin) +
          'L' +
          pair(tip) +
          'L' +
          pair(back.clone().addScaledVector(side, 4)) +
          'L' +
          pair(back.addScaledVector(side, -4)) +
          'L' +
          pair(tip)
      }
      group.querySelectorAll('path').forEach((p) => p.setAttribute('d', path))
    })
  }
  gizmo.append(handles[3])

  const pathsSVG = document.createElementNS(gizmo.namespaceURI, 'svg')
  pathsSVG.id = 'paths'
  main.append(pathsSVG)
  const choreography = choreographyInit({ cast, scene, data, source: g, studio, playbackFigure })
  initCast()
  const split = $('#split')
  function adjustSplit(size) {
    const height = $('#scenePanel').clientHeight
    const h = clamp(size, Math.min(124, height * 0.38), Math.max(124, height - 170))
    $('#outliner').style.flex = '0 0 ' + h + 'px'
    $('#inspector').style.flex = '1 1 0'
    split.setAttribute('aria-valuenow', Math.round((h / height) * 100))
  }
  split.onpointerdown = (e) => split.setPointerCapture(e.pointerId)
  split.onpointermove = (e) => {
    if (split.hasPointerCapture(e.pointerId))
      adjustSplit(e.clientY - $('#scenePanel').getBoundingClientRect().top)
  }
  split.onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    adjustSplit($('#outliner').offsetHeight + (e.key === 'ArrowUp' ? -25 : 25))
  }

  // The orbit camera is the editor. Shot cameras have their own transforms and render pass.
  director = (() => {
    const overlay = newScene(),
      mCam = new T.PerspectiveCamera(30, 1, 0.01, 500)
    const monitor = newRenderer({ antialias: true, preserveDrawingBuffer: true })
    monitor.setClearColor(0xf3f3f3)
    const stage = $('#cameraPanel'),
      ratio = $('#ratio')
    const trackKey = 'labtool.pose.edit.v1'
    const frameGeo = new T.BufferGeometry(),
      housing = new T.BoxGeometry(0.16, 0.11, 0.11)
    const outline = new T.LineSegments(
      frameGeo,
      new T.LineBasicMaterial({ color: 0xe78a24, transparent: true, opacity: 0.84, depthTest: false }),
    )
    overlay.add(outline)
    let selected = -1,
      live = null,
      queued = 0,
      hidden = false,
      track = [],
      playing = 0,
      activePath = null,
      time = 0,
      thumbJob = 0
    let program = false,
      book = null
    try {
      track = JSON.parse(storage.getItem(trackKey) || '[]').filter((x) => custom[x.i])
    } catch {}
    const drawer = lensDrawer()
    const menu = $('#shotMenu')
    const closeMenu = () => {
      menu.hidden = true
    }
    studio.events.addEventListener('pointerdown', (e) => {
      if (!menu.contains(e.target)) closeMenu()
    })
    studio.events.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && !menu.hidden) {
          e.preventDefault()
          e.stopImmediatePropagation()
          closeMenu()
        }
      },
      true,
    )
    $('#dropAdd').onclick = () => {
      if (!custom.length) {
        panel(true)
        return
      }
      showShotMenu(
        $('#dropAdd'),
        custom.map((s, i) =>
          action(title(i), () => {
            closeMenu()
            append(i)
          }),
        ),
        tr('chooseACameraToAddTo'),
      )
    }
    const title = (i) => custom[i]?.name || `${tr('camera')} ` + (i + 1)
    const active = () => !!custom[selected]
    const lens = () => (live ? snapshot() : active() ? resolveShot(custom[selected]) : snapshot())
    const action = (name, fn) => {
      const b = document.createElement('button')
      b.textContent = name
      b.title = name
      b.onclick = fn
      return b
    }
    function shot(s) {
      if (s.actor && cast.has(s.actor)) {
        const a = subject(s.actor)
        return { ...s, anchor: a.center.toArray(), heading: a.heading.toArray() }
      }
      return s
    }
    function storeTrack() {
      try {
        storage.setItem(trackKey, JSON.stringify(track))
      } catch {}
    }
    function still(s) {
      const [width, height] = dimensions()
      renderTo(s, width, height)
      gallerySink({
        name: $('#project').value + '-' + Date.now() + '.png',
        url: monitor.domElement.toDataURL(),
      })
      invalidate()
    }
    function renderTo(s, w, h, editing = false, movement = motionView()) {
      mCam.aspect = w / h
      configure(mCam, s)
      if (monitor.domElement.width !== w || monitor.domElement.height !== h) monitor.setSize(w, h, false)
      const was = helper.visible
      helper.visible = false
      try {
        renderCamera(monitor, mCam, editing ? null : movement)
      } finally {
        helper.visible = was
      }
    }
    function paintCanvas(c, s, w, square = false) {
      const [a, b] = dimensions(),
        h = square === 'action' ? Math.round(w * 0.75) : square ? w : Math.round((w * b) / a)
      renderTo(s, w, h, true)
      c.width = w
      c.height = h
      c.getContext('2d').drawImage(monitor.domElement, 0, 0)
    }
    // The monitor only shows the shot sequence. The editor camera and the
    // selected camera can change independently without filling the empty cut.
    let previewPath = null
    function monitorPath() {
      if (program && activePath) return activePath
      if (!previewPath) {
        previewPath = sequence()
        if (activePath) activePath = previewPath
      }
      return previewPath
    }
    function feed() {
      queued = 0
      if ((stage.hidden && $('#cut').hidden) || $('#director').classList.contains('compact')) return
      const empty = !track.length
      $('#monitor').classList.toggle('empty', empty)
      $('#dropText').hidden = !empty
      $('#large').hidden = empty
      $('#liveName').hidden = empty
      if (empty) return
      const seq = monitorPath(),
        t = clamp(time, 0, seq.duration)
      const canvas = $('#feed'),
        [fw, fh] = dimensions()
      const w = 460,
        h = Math.round((460 * fh) / fw)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      renderTo(seq.path(t / seq.duration), w, h, false, { seq: seq.seq, t })
      canvas.getContext('2d').drawImage(monitor.domElement, 0, 0)
      $('#liveName').textContent = tr('sequencePreview')
    }
    function requestFeed() {
      if (!queued) queued = studio.frame(feed)
    }
    function invalidate() {
      previewPath = null
      requestFeed()
      studio.cancelDelay(thumbJob)
      if (stage.hidden) return
      thumbJob = studio.delay(() => {
        for (const c of studio.root.querySelectorAll('#shotList canvas')) {
          const s = custom[+c.dataset.index]
          if (s) paintCanvas(c, resolveShot(s), 250)
        }
      }, 120)
    }
    function list() {
      const box = $('#shotList')
      box.replaceChildren()
      if (!custom.length) box.innerHTML = `<small>${tr('cameraEmpty')}</small>`
      custom.forEach((s, i) => {
        const tile = document.createElement('section'),
          c = document.createElement('canvas')
        tile.className = 'shot' + (selected === i ? ' selected' : '')
        c.dataset.index = i
        const b = action(title(i), () => enter(i))
        b.setAttribute('aria-label', title(i))
        b.setAttribute('aria-pressed', selected === i)
        if (live && selected === i) tile.classList.add('live')
        b.dataset.hint = live && selected === i ? tr('exitCamera') : tr('enterCamera')
        b.replaceChildren(c)
        const line = document.createElement('section'),
          name = document.createElement('span')
        line.className = 'dline'
        name.textContent = title(i)
        name.title = name.textContent
        name.onclick = () => chosen(i)
        const more = action('•••', () => {
          const entries = [
            [tr('addToSequence'), () => append(i)],
            [
              tr('rename'),
              () => {
                chosen(i)
                drawer.edit()
              },
            ],
            [
              tr('updateFromCurrentView'),
              () => {
                const view = snapshot()
                if (selected !== i) chosen(i)
                replace(view)
              },
            ],
            [
              tr('duplicate'),
              () => newShot({ ...structuredClone(custom[i]), name: title(i) + ` ${tr('copy')}` }),
            ],
            [tr('deleteLabel'), () => $('#slot' + i + ' button:last-child').click()],
          ]
          showShotMenu(
            more,
            entries.map(([label, fn]) =>
              action(label, () => {
                closeMenu()
                fn()
              }),
            ),
          )
        })
        more.title = tr('moreLabel')
        line.append(
          name,
          action(tr('capture'), () => still(resolveShot(custom[i]))),
          action(tr('locate'), () => {
            chosen(i)
            locate()
          }),
          more,
        )
        const tools = line.querySelectorAll('button')
        ;['Camera01', 'Target01', 'MoreHorizontal'].forEach((icon, k) => decorate(tools[k], icon, ''))
        tile.append(b, line)
        tile.draggable = true
        tile.ondragstart = (e) => {
          e.dataTransfer.effectAllowed = 'copy'
          e.dataTransfer.setData('text/plain', 'shot:' + i)
          e.dataTransfer.setData('application/x-labtool-shot', String(i))
        }
        tile.ondragend = () => $('#monitor').classList.remove('dragOver')
        box.append(tile)
      })
      invalidate()
    }
    function syncCameras() {
      const viewAt = (i) => (program && activePath?.cameraAt(i, time)) || resolveShot(custom[i])
      while (overlay.children.length - 1 > custom.length) {
        const m = overlay.children.at(-1)
        m.material.dispose()
        for (const part of m.children) {
          part.geometry.dispose()
          part.material.dispose()
        }
        overlay.remove(m)
      }
      for (let i = 0; i < custom.length; i++) {
        let m = overlay.children[i + 1]
        if (!m) {
          m = new T.Mesh(housing, new T.MeshBasicMaterial())
          overlay.add(m)
        }
        m.userData.index = i
        m.material.color.set(i === selected ? 0xf59a31 : 0x555555)
        const s = viewAt(i)
        configure(mCam, s)
        m.position.copy(mCam.position)
        m.quaternion.copy(mCam.quaternion)
        m.visible = m.position.distanceTo(cam.position) > 0.25
        if (!m.children.length) {
          const lens = new T.Mesh(
            new T.CylinderGeometry(0.046, 0.042, 0.085, 24),
            new T.MeshBasicMaterial({ color: 0x292929 }),
          )
          const detail = (geo, color, x, y, z) => {
            const part = new T.Mesh(geo, new T.MeshBasicMaterial({ color }))
            part.position.set(x, y, z)
            m.add(part)
            return part
          }
          detail(new T.BoxGeometry(0.066, 0.024, 0.049), 0x454545, 0, 0.062, 0.015)
          detail(new T.BoxGeometry(0.021, 0.012, 0.017), 0x353535, 0.055, 0.06, -0.015)
          detail(new T.BoxGeometry(0.119, 0.072, 0.004), 0x343638, 0, 0, 0.056)
          detail(new T.BoxGeometry(0.105, 0.059, 0.004), 0x66737e, 0, 0, 0.059)
          detail(new T.TorusGeometry(0.034, 0.004, 8, 28), 0xaaaeb1, 0, 0, -0.128)
          detail(new T.CircleGeometry(0.029, 24), 0x3b5765, 0, 0, -0.129).rotation.y = Math.PI
          lens.rotation.x = Math.PI / 2
          lens.position.z = -0.085
          m.add(lens)
        }
      }
      outline.visible = active() && overlay.children[selected + 1].visible
      if (!active()) return
      const s = viewAt(selected),
        [w, h] = dimensions()
      mCam.aspect = w / h
      configure(mCam, s)
      mCam.updateMatrixWorld()
      const start = mCam.position,
        distance = Math.min(1.1, start.distanceTo(new V(...s.target)) * 0.66)
      const edges = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, y]) => {
        const p = new V(x, y, 0.5).unproject(mCam).sub(start)
        return p.multiplyScalar(distance / p.dot(mCam.getWorldDirection(new V()))).add(start)
      })
      const points = []
      edges.forEach((p, i) => points.push(start, p, p, edges[(i + 1) % 4]))
      frameGeo.setFromPoints(points)
      frameGeo.computeBoundingSphere()
    }
    function display() {
      if (!$('#frustumCheck').checked || route || picking || live || hidden || !$('#panel').hidden) return
      syncCameras()
      const auto = renderer.autoClear
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(overlay, cam)
      renderer.autoClear = auto
    }
    function pick(r) {
      if (live || playing) return true
      if (program) stopProgram()
      if (!$('#frustumCheck').checked || route || hidden || !$('#panel').hidden) return false
      const hit = r.intersectObjects(
        overlay.children.slice(1).filter((o) => o.visible),
        true,
      )[0]
      if (!hit) return false
      chosen(hit.object.userData.index ?? hit.object.parent.userData.index)
      return true
    }
    function setCamera(s) {
      configure(cam, s)
      orbit.target.fromArray(s.target)
      orbit.update()
      select(-1)
      draw(true)
    }
    function leave() {
      if (!live) return
      const old = live
      live = null
      $('#liveBar').hidden = true
      setCamera(old)
      details()
      list()
      requestFeed()
    }
    $('#liveSwitch').onchange = (e) => enter(+e.target.value)
    function enter(i) {
      if (!custom[i]) return
      if (live && i === selected) {
        leave()
        return
      }
      chosen(i)
      panel(false)
      live = snapshot()
      $('#liveSwitch').replaceChildren(...custom.map((s, j) => new Option(title(j), j)))
      $('#liveSwitch').value = i
      $('#liveBar').hidden = false
      $('#liveTitle').textContent = tr('liveCamera')
      setCamera(resolveShot(custom[i]))
      list()
    }
    function stopProgram() {
      pause()
      program = false
      draw(true)
    }
    function clearSelected() {
      leave()
      pause()
      program = false
      selected = -1
      details()
      draw(true)
    }
    function chosen(i, keepTab = false) {
      leave()
      pause()
      program = false
      selected = custom[i] ? i : -1
      if (active() && custom[i].actor) {
        focus = custom[i].actor
        cast.get(focus).group.visible = true
      }
      drawer.open()
      if (api && !$('#cut').hidden && api.names.length !== custom.length) {
        activePath = sequence()
        displayTracks()
        cursor()
      }
      if (!keepTab) tab(true)
      else {
        showControls(null)
        rows()
      }
      details()
      draw(true)
    }
    function preset(i) {
      chosen(i - shots.length)
    }
    function updateShot(s, preview = false) {
      if (!active()) return
      if (program) {
        pause()
        program = false
      }
      custom[selected] = shot({ ...custom[selected], ...s })
      if (preview) previewPath = null
      else saveLocal()
      if (live) setCamera(resolveShot(custom[selected]))
      else draw(true)
    }
    const xyz = [],
      angles = []
    const currentMM = (s) => Math.round(12 / Math.tan(rad(s.fov / 2)))
    function changeFocal(value) {
      if (!active()) return
      const s = live ? { ...resolveShot(custom[selected]), ...snapshot() } : resolveShot(custom[selected])
      updateShot({ ...s, fov: 2 * T.MathUtils.radToDeg(Math.atan(12 / value)) })
      setFocal(value)
      setLiveFocal(value)
    }
    const setFocal = focalRuler('focal', changeFocal),
      setLiveFocal = focalRuler('liveFocal', changeFocal)
    function rememberTransform(s) {
      const camera = custom[selected]
      if (!camera.original)
        camera.original = { eye: s.eye.slice(), target: s.target.slice(), up: s.up.slice() }
      return camera.original
    }
    function resetTransform(position) {
      if (!active()) return
      const s = resolveShot(custom[selected]),
        start = rememberTransform(s)
      const from = position ? s : start
      const direction = new V(...from.target).sub(new V(...from.eye))
      const eye = position ? start.eye.slice() : s.eye
      const target = position && s.actor ? s.target : direction.add(new V(...eye)).toArray()
      if (new V(...eye).distanceTo(new V(...target)) < 0.02) return
      updateShot({ ...s, eye, target, up: from.up.slice() })
      details()
    }
    $('#resetPosition').onclick = () => resetTransform(true)
    $('#resetAngles').onclick = () => resetTransform(false)
    function axisValues(s) {
      configure(mCam, s)
      const e = new T.Euler().setFromQuaternion(mCam.quaternion, 'YXZ')
      return [e.x, e.y, e.z].map(T.MathUtils.radToDeg)
    }
    function showAxes(s) {
      const rotation = axisValues(s)
      xyz.forEach((el, j) => {
        el.value = s.eye[j].toFixed(3)
        angles[j].value = rotation[j].toFixed(1)
      })
    }
    function applyAxis(original, position, index, value, preview) {
      const s = { ...original },
        pos = new V(...s.eye),
        target = new V(...s.target)
      if (position) {
        pos.setComponent(index, clamp(value, -1000, 1000))
        if (!s.actor)
          s.target = target
            .add(pos)
            .sub(new V(...s.eye))
            .toArray()
        else if (pos.distanceTo(target) < 0.02) return
        s.eye = pos.toArray()
      } else {
        const rotation = axisValues(s)
        rotation[index] = value
        const q = new Q().setFromEuler(new T.Euler(...rotation.map(rad), 'YXZ'))
        s.target = new V(0, 0, -pos.distanceTo(target)).applyQuaternion(q).add(pos).toArray()
        s.up = new V(0, 1, 0).applyQuaternion(q).toArray()
        if (s.lookAt) Object.assign(s, { actor: null, fixed: true, follow: false, lookAt: false })
      }
      updateShot(s, preview)
      if (preview && position && s.actor) showAxes(s)
    }
    for (const [index, key] of ['X', 'Y', 'Z'].entries()) {
      for (const kind of ['camXYZ', 'camAngles']) {
        const position = kind === 'camXYZ'
        const l = document.createElement('label')
        l.className = 'axisField'
        l.innerHTML =
          key +
          '<input aria-label="' +
          (kind === 'camXYZ' ? `${tr('positionLabel')} ` : `${tr('rotation')} `) +
          key +
          '" type="number" step="' +
          (kind === 'camXYZ' ? 0.05 : 1) +
          '">'
        $('#' + kind).append(l)
        const el = l.lastChild
        ;(position ? xyz : angles).push(el)
        if (position) {
          el.min = -1000
          el.max = 1000
        }
        scrubNumber(el, {
          step: position ? 0.01 : 0.5,
          precision: position ? 3 : 1,
          begin: () => ({ stored: custom[selected], view: resolveShot(custom[selected]) }),
          preview: (value, start) => applyAxis(start.view, position, index, value, true),
          finish: (start, cancel) => {
            if (cancel) {
              custom[selected] = start.stored
              previewPath = null
              if (live) setCamera(start.view)
              else draw(true)
            } else saveLocal()
            details()
          },
        })
        el.onchange = () => {
          if (!active() || !el.value || !Number.isFinite(+el.value)) {
            details()
            return
          }
          applyAxis(resolveShot(custom[selected]), position, index, +el.value, false)
          details()
        }
      }
    }
    function details() {
      $('#lens').hidden = !active()
      $('#previewLens').hidden = !active() || !shotLength(custom[selected])
      if (!active()) return
      const s = resolveShot(custom[selected])
      $('#lensName').value = title(selected)
      rememberTransform(s)
      setFocal(currentMM(s))
      setLiveFocal(currentMM(s))
      $('#followField').hidden = !s.actor
      $('#follow').checked = !!s.follow
      $('#follow').disabled = !s.actor
      const aim = $('#aim')
      aim.replaceChildren(new Option(tr('freeRotation'), ''))
      for (const a of visibleCast()) aim.add(new Option(a.name, a.id))
      aim.value = s.actor || ''
      showAxes(s)
    }
    $('#lensName').onchange = (e) => {
      delete custom[selected].demoName
      custom[selected].name = e.target.value.trim()
      saved()
      saveLocal()
      choices()
      details()
      if (live) $('#liveSwitch').options[selected].text = title(selected)
      if (!$('#cut').hidden) {
        displayTracks()
        cursor()
      }
    }
    $('#follow').onchange = (e) => {
      updateShot({ ...resolveShot(custom[selected]), follow: e.target.checked })
      details()
    }
    $('#aim').onchange = (e) => {
      const s = { ...resolveShot(custom[selected]) }
      s.actor = e.target.value || null
      s.fixed = !s.actor
      s.lookAt = !!s.actor
      if (s.actor) {
        focus = s.actor
        s.target = subject(focus).center.toArray()
      } else s.follow = false
      updateShot(s)
      rows()
      details()
    }
    function newShot(s) {
      custom.push({ ...s, name: s.name || `${tr('camera')} ` + (custom.length + 1) })
      saveLocal()
      saved()
      choices()
      chosen(custom.length - 1)
    }
    $('#saveView').onclick = () => newShot(tagged())
    $('#copyLens').onclick = () =>
      newShot({ ...structuredClone(custom[selected]), name: title(selected) + ` ${tr('copy')}` })
    $('#delLens').onclick = () => $('#slot' + selected + ' button:last-child').click()
    function removed(i) {
      if (live) leave()
      track = track.filter((x) => x.i !== i).map((x) => ({ ...x, i: x.i > i ? x.i - 1 : x.i }))
      selected = selected === i ? -1 : selected > i ? selected - 1 : selected
      timeline()
      details()
      storeTrack()
      draw(true)
    }
    function replace(view) {
      if (active()) {
        updateShot({ ...view, actor: custom[selected].actor })
        details()
      }
    }
    $('#applyLive').onclick = () => {
      replace(snapshot())
      leave()
    }
    $('#leave').onclick = leave
    $('#findLens').onclick = locate
    function locate() {
      leave()
      const s = lens(),
        eye = new V(...s.eye),
        target = new V(...s.target)
      const center = eye.clone().lerp(target, 0.5),
        offset = new V(1, 0.62, 0.85).multiplyScalar(Math.max(2, eye.distanceTo(target)))
      setCamera({ target: center.toArray(), eye: center.add(offset).toArray(), up: [0, 1, 0], fov: 38 })
    }
    $('#collapseMonitor').onclick = (e) => {
      const folded = $('#director').classList.toggle('compact')
      const b = e.currentTarget
      b.textContent = folded ? '⌄' : '⌃'
      b.setAttribute('aria-expanded', String(!folded))
      b.setAttribute('aria-label', folded ? tr('showPreview') : tr('hidePreview'))
      requestFeed()
    }
    ratio
      .querySelectorAll('option')
      .forEach((o) =>
        $('#outputRatio').append(
          new Option(o.value === 'auto' ? tr('autoFormat') : o.text.split(' ').pop(), o.value),
        ),
      )
    $('#outputRatio').onchange = (e) => {
      ratio.value = e.target.value
      specs()
      invalidate()
      draw(true)
      storeTrack()
    }
    ratio.addEventListener('change', () => {
      $('#outputRatio').value = ratio.value
      invalidate()
    })
    $('#still').onclick = () => {
      if (!track.length) {
        still(lens())
        return
      }
      const plan = monitorPath()
      still(plan.path(time / plan.duration))
    }
    const paths = $('#paths')
    const laneColors = ['#1d7563', '#5366ba', '#b2692f', '#904770']
    let route = null
    function motionView() {
      if (!program || !activePath) return null
      return { seq: activePath.seq, t: time }
    }
    function changed() {
      repaint()
    }
    function projectPath(v) {
      const p = v.clone().project(cam)
      return [((p.x + 1) / 2) * main.clientWidth, ((1 - p.y) / 2) * main.clientHeight]
    }
    function pathDisplay() {
      paths.replaceChildren()
      if ($('#cut').hidden || picking || live) return
      if (route) {
        routeEditor.draw()
        return
      }
      visibleCast().forEach((a, j) => {
        const adjusted = activePath?.seq.plans.get(a.id)?.adjusted
        if (adjusted) {
          const line = document.createElementNS(paths.namespaceURI, 'polyline')
          line.setAttribute(
            'points',
            adjusted
              .filter((_, i) => i % 3 === 0 || i === adjusted.length - 1)
              .map((p) => projectPath(p).join(','))
              .join(' '),
          )
          line.setAttribute('stroke', laneColors[j % laneColors.length])
          line.setAttribute('stroke-width', 3)
          line.setAttribute('fill', 'none')
          paths.append(line)
          return
        }
        const items = [...choreography.routesFor(a.id)]
        const plan = choreography.plan(a, items)
        const color = laneColors[j % laneColors.length]
        for (const m of plan.steps) {
          if (!m.curve) continue
          const line = document.createElementNS(paths.namespaceURI, 'polyline')
          line.setAttribute(
            'points',
            m.curve
              .getPoints(64)
              .map((p) => projectPath(p).join(','))
              .join(' '),
          )
          line.setAttribute('stroke', color)
          line.setAttribute('stroke-width', 3)
          line.setAttribute('fill', 'none')
          paths.append(line)
        }
      })
    }
    const routeEditor = createRouteEditor({
      layer: paths,
      project: projectPath,
      hitPoint: (e, y) => hit(e, new T.Plane(worldY, -y)),
      save: (item) => {
        route.item = item
        endRoute(true)
      },
      quit: () => endRoute(false),
    })
    async function editRoute(id, k, item) {
      if (cast.has(id)) {
        try {
          await Promise.all([ensureMotion('walk'), ensureMotion('wait')])
          if (studio.signal.aborted) return
        } catch (error) {
          console.error(error)
          notifyUser(tr('assetError'))
          return
        }
        if (route || !cast.has(id)) return
      }
      pause()
      program = false
      leave()
      panel(false)
      route = { id, k, item: structuredClone(item), observer: snapshot(), angle }
      const a = cast.get(id)
      if (!a) {
        const shot = resolveShot(custom[+id.slice(3)])
        const earlier = (shot.motions || []).slice(0, k)
        route.camera = animateShot({ ...shot, motions: earlier }, sum(earlier), choreography.compile())
      }
      const origin = a
        ? choreography.plan(a, choreography.routesFor(id).slice(0, k)).steps.at(-1)?.end ||
          a.group.position
        : new V(...route.camera.eye)
      const box = new T.Box3()
        .setFromPoints(visibleCast().map((a) => a.group.position))
        .expandByPoint(origin)
      for (const [x, z, y] of item.points) box.expandByPoint(new V(x, y ?? origin.y, z))
      routeEditor.begin(route.item, origin, a ? '#217769' : '#c16b1c', !a, a?.name || title(+id.slice(3)))
      const mid = box.getCenter(new V()),
        size = box.getSize(new V())
      const radius = Math.max(size.x / cam.aspect + 3, size.z + 3, size.y * 1.6 + 3, 5)
      const eye = mid.clone().add(new V(0, radius * 1.2, radius * 0.62))
      setCamera({ eye: eye.toArray(), target: mid.toArray(), up: [0, 1, 0], fov: 46 })

      $('#appbar').inert = true
      $('#pathTools').hidden = false
      paths.classList.add('editing')
      orbit.enabled = false
      $('#cut').inert = true
      studio.root.querySelector('aside').inert = true
      pathDisplay()
    }
    function endRoute(save) {
      if (!route) return
      const { id, k, item, observer, angle: old } = route
      if (save && item.points.length) {
        const target = route.camera ? custom[+id.slice(3)].motions : choreography.routesFor(id)
        target[k] = item
      }
      route = null
      paths.classList.remove('editing')
      orbit.enabled = true
      $('#appbar').inert = false
      $('#pathTools').hidden = true
      $('#cut').inert = false
      studio.root.querySelector('aside').inert = false
      setCamera(observer)
      select(old)
      changed()
    }
    $('#openTracks').onclick = () => {
      if (route) return
      if ($('#cut').hidden) openTimeline()
      else hideTimeline()
    }
    function animateShot(s, t, seq) {
      const keys = s.keys || []
      let base = s
      if (keys.length && t >= keys[0].t) {
        const k = keys.findIndex((x) => x.t > t)
        if (k < 0) base = { ...s, ...keys.at(-1).view }
        else {
          const a = keys[k - 1],
            b = keys[k]
          base = { ...s, ...transition(a.view, b.view, 1, 1, 1).path((t - a.t) / (b.t - a.t)) }
        }
      }
      const subjectAt = (id, at) => {
        const actor = cast.get(id)
        if (!actor) return
        const plan = seq?.plans.get(id),
          state = plan?.at(Math.min(at, plan.duration))
        const center = (state?.p || actor.group.position)
          .clone()
          .addScaledVector(worldY, actor.height * actor.group.scale.x * 0.53)
        return { center, heading: state?.direction ?? actor.group.rotation.y }
      }
      if (s.motions?.length) base = cameraMotion(base, s.motions, t, subjectAt)
      // A subject specified on a clip already contributes its motion above.
      if (s.motions?.some((m) => m.subject)) return base
      const follow = s.follow || s.motions?.some((m) => m.type in followAngles)
      const plan = (follow || s.lookAt) && seq?.plans.get(s.actor)
      if (!plan) return base
      const a = cast.get(s.actor),
        delta = plan.at(Math.min(t, plan.duration)).p.clone().sub(plan.start)
      if (a.stance >= 9) delta.y += a.height * a.group.scale.x * 0.92 - a.head.y * a.group.scale.x
      return {
        ...base,
        eye: follow ? new V(...base.eye).add(delta).toArray() : base.eye,
        target: new V(...base.target).add(delta).toArray(),
      }
    }
    const shotLength = (s) => Math.max(sum(s.motions || []), ...(s.keys || []).map((k) => k.t))
    function sequence(solo = null) {
      const seq = choreography.compile(),
        [width, height] = dimensions()
      let duration = 0
      const cameras = custom.map(resolveShot)
      const pieces = (solo ? [] : track).map((x, j) => {
        const start = duration
        duration += x.seconds
        return { a: cameras[x.i], b: x.move && cameras[track[j + 1]?.i], start, end: duration }
      })
      const staticCamera = solo ? resolveShot(solo) : active() ? cameras[selected] : lens()
      if (solo) duration = shotLength(solo) || 2
      else {
        minimum = Math.max(duration, seq.duration, ...custom.map(shotLength))
        duration = Math.max(minimum, prefs.duration || 0) || 1
      }
      return {
        width,
        height,
        duration,
        seq,
        fps: prefs.fps,
        cameraAt: (i, t) => cameras[i] && animateShot(cameras[i], t, seq),
        path: (t) => {
          // Camera lanes share the project clock, including across cuts.
          const at = duration * t,
            part = pieces.find((x) => x.end > at) || pieces.at(-1)
          const view = animateShot(part?.a || staticCamera, at, seq)
          if (!part?.b) return view
          const u = clamp((at - part.start) / (part.end - part.start), 0, 1)
          return transition(view, animateShot(part.b, at, seq), width, height, 1).path(u)
        },
      }
    }
    const renderSheet = mountTimeline($('#lanes'))
    const prefsKey = 'pose.transport'
    let prefs = { speed: 1, fps: 30, loop: false, used: false, zoom: 1, duration: 0, auto: false }
    try {
      Object.assign(prefs, JSON.parse(storage.getItem(prefsKey) || '{}'))
    } catch {}
    const savePrefs = () => {
      try {
        storage.setItem(prefsKey, JSON.stringify(prefs))
      } catch {}
    }
    const snap = (t) => Math.round(t * prefs.fps) / prefs.fps
    const sum = (arr) => arr.reduce((t, x) => t + x.seconds, 0)
    let api = null,
      minimum = 0,
      lastKey = -1
    function repaint() {
      pause()
      // Auto-length clips follow edits to the subject until the user trims them.
      for (const [i, camera] of custom.entries()) {
        const before = shotLength(camera)
        let start = 0
        for (const m of camera.motions || []) {
          if (m.alignSubject && m.subject) {
            const end = Math.max(
              sum(choreography.tracks[m.subject] || []),
              sum(choreography.routesFor(m.subject)),
            )
            if (end > start) m.seconds = end - start
          }
          start += m.seconds
        }
        const after = shotLength(camera)
        if (after !== before)
          for (const cut of track) if (cut.i === i && cut.seconds === before) cut.seconds = after
      }
      choreography.save()
      saveLocal()
      storeTrack()
      savePrefs()
      timeline(true)
    }
    function keyframe(i, t, del = false) {
      const s = custom[i]
      if (!s) return
      const list = (s.keys ??= [])
      const at = snap(t)
      const index = list.findIndex((x) => Math.abs(x.t - at) < 0.5 / prefs.fps)
      if (del) {
        if (index >= 0) list.splice(index, 1)
      } else {
        const view = snapshot(),
          key = { t: at, view }
        if (index < 0) list.push(key)
        else list[index] = key
        list.sort((a, b) => a.t - b.t)
      }
      lastKey = i
      repaint()
      $('#frameTip').textContent =
        title(i) +
        ' · ' +
        at.toFixed(2) +
        ` ${tr('sLabel')} ` +
        (del ? tr('removed') : tr('cameraRecorded'))
    }
    function buildRows() {
      const rows = [
        {
          id: 'film',
          name: tr('sequence'),
          channels: [{ name: tr('sequence'), kind: 'shot', clips: track, color: '#e4eef8' }],
        },
      ]
      for (const a of visibleCast())
        rows.push({
          id: a.id,
          name: a.name,
          channels: [
            {
              name: tr('action'),
              kind: 'act',
              clips: (choreography.tracks[a.id] ??= []),
              color: '#e3f1ed',
            },
            { name: tr('position'), kind: 'path', clips: choreography.routesFor(a.id), color: '#eae7f6' },
          ],
        })
      custom.forEach((s, i) =>
        rows.push({
          id: 'cam' + i,
          name: title(i),
          keys: (s.keys || []).map((k) => k.t),
          channels: [
            { name: tr('cameraMove'), kind: 'camera', clips: (s.motions ??= []), color: '#f6eadb' },
          ],
        }),
      )
      return rows
    }
    function displayTracks() {
      const duration = activePath.duration
      api = {
        rows: buildRows(),
        pause,
        shotDuration: (i) => (custom[i] ? shotLength(custom[i]) || 2 : 2),
        duration,
        fps: prefs.fps,
        used: prefs.used,
        time,
        names: custom.map((_, i) => title(i)),
        commit: repaint,
        seek: (t) => {
          pause()
          seek(t)
        },
        select: (r) => {
          if (r.keys) {
            selected = +r.id.slice(3)
            lastKey = selected
            program = false
            pause()
            details()
            list()
            locate()
          } else {
            edit(r.id)
            tab(false)
            showControls(r.id)
            const c = subject(r.id).center,
              d = c.clone().sub(orbit.target)
            cam.position.add(d)
            orbit.target.copy(c)
            orbit.update()
            draw(true)
          }
        },
        remove: (r) => {
          if (r.keys) {
            confirmAction(tr('deleteThisCameraAndItsShots'), () =>
              $('#slot' + r.id.slice(3) + ' button:last-child').click(),
            )
          } else if (cast.size > 1)
            confirmAction(tr('deleteThisActorAndTheirTracks'), () => {
              edit(r.id)
              removeCurrent()
              repaint()
            })
        },
        slide: (r, subset, dx, at, commit) => {
          const i = +r.id.slice(3),
            s = custom[i]
          if (!s) return
          pause()
          lastKey = i
          const base = s.keys
          s.keys = base.map((k) => (subset.includes(k.t) ? { ...k, t: +(k.t + dx).toFixed(9) } : k))
          if (commit) {
            time = at
            if (dx !== 0) {
              prefs.duration = Math.max(prefs.duration, api.duration)
              savePrefs()
              saveLocal()
            }
            timeline(true)
          } else {
            activePath = sequence()
            const preview = animateShot(resolveShot(s), at, activePath.seq)
            activePath.path = () => preview
            seek(at)
            s.keys = base
          }
          $('#frameTip').textContent = tr('keyframeSummary', {
            name: title(i),
            count: subset.length,
            time: at.toFixed(2),
          })
        },
        key: (r, t, d) => keyframe(+r.id.slice(3), t, d),
        motionMenu: (r, anchor) => {
          const index = +r.id.slice(3)
          const items = [
            [tr('drawCameraPath'), () => cameraTrack(true)],
            [tr('useACameraPreset'), () => cameraTrack(false)],
            [tr('fixedShot'), () => applyMotion('fixed', custom[index])],
          ]
          showShotMenu(
            anchor,
            items.map(([label, fn]) =>
              action(label, () => {
                closeMenu()
                chosen(index)
                fn()
              }),
            ),
            tr('addCameraMove'),
          )
        },
        route: (p, item) => editRoute(p.row.id, p.index, item),
        thumb: (c, i) => {
          if (custom[i]) paintCanvas(c, resolveShot(custom[i]), 96)
        },
        preview: (c, type, id, at, source) => {
          const a = cast.get(id)
          if (!a) return
          const seq = choreography.preview(a, type, at, source),
            v = a.group.position.clone(),
            h = a.height * a.group.scale.x
          const target = v.clone().addScaledVector(
            worldY,
            h *
              ({
                armsHighWalk: 0.58,
                armsUp: 0.58,
                wild: 0.58,
                torch: 0.57,
                heavy: 0.58,
                climb: 0.84,
                bow: 0.32,
                tread: 0.55,
                knock: 0.38,
                slide: 0.44,
                jump: 0.54,
                sit: 0.4,
                sitIdle: 0.38,
                sitTalk: 0.38,
                drive: 0.38,
                roll: 0.35,
                getUp: 0.38,
                crouch: 0.33,
                crouchWalk: 0.33,
                repair: 0.38,
                plant: 0.38,
              }[type] ?? 0.52),
          )
          if (type === 'climb') target.add(new V(0, 0, 0.55 * h).applyQuaternion(a.group.quaternion))
          if (type === 'fall') target.add(new V(0, 0, -0.27 * h).applyQuaternion(a.group.quaternion))
          const azimuth = rad(
            {
              walkCall: -70,
              phoneLeft: 64,
              backHands: 125,
              behind: 139,
              waveWalk: 59,
              backward: 66,
              backRun: 69,
              stepLeft: 8,
              stepRight: 8,
              runLeft: 7,
              runRight: 7,
              punchWalk: 58,
              kickWalk: 62,
              swim: 56,
              climb: 62,
              lowRun: 60,
              fall: 64,
              slide: 62,
            }[type] ?? 27,
          )
          const eye = new V(2.38 * Math.sin(azimuth), 0.46, 2.38 * Math.cos(azimuth))
            .multiplyScalar(
              h *
                ({
                  jump: 1.14,
                  climb: 1.66,
                  armsUp: 1.21,
                  armsHighWalk: 1.18,
                  wild: 1.18,
                  swim: 1.18,
                  heavy: 1.2,
                  tread: 1.14,
                  fall: 1.15,
                  knock: 1.2,
                }[type] ?? 1),
            )
            .applyQuaternion(a.group.quaternion)
            .add(target)
          const vis = visibleCast().filter((x) => x !== a)
          vis.forEach((x) => (x.group.visible = false))
          try {
            choreography.render(seq, 0.42, () =>
              paintCanvas(
                c,
                { eye: eye.toArray(), target: target.toArray(), up: [0, 1, 0], fov: 30 },
                320,
                'action',
              ),
            )
          } finally {
            vis.forEach((x) => (x.group.visible = true))
          }
        },
      }
      renderSheet(api)
      const sheet = $('#trackSheet')
      sheet.style.setProperty('--span', prefs.zoom)
      const w = Math.max(180, sheet.clientWidth - $('#timeHeader b').offsetWidth)
      const tick =
        [1 / prefs.fps, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300].find(
          (x) => (x * w) / duration >= 52,
        ) || 600
      sheet.style.setProperty('--tick', (tick / duration) * 100 + '%')
      $('#ruler').replaceChildren()
      for (let t = 0; t < duration; t += tick) {
        const el = document.createElement('span')
        el.style.left = (t / duration) * 100 + '%'
        el.style.width = (tick / duration) * 100 + '%'
        el.textContent = +t.toFixed(2) + tr('secondsSuffix')
        $('#ruler').append(el)
      }
      $('#totalTime').value = +duration.toFixed(3)
      $('#total').textContent = tr('timelineSummary', {
        shots: plural('shot', track.length),
        actors: plural('actor', visibleCast().length),
        time: duration.toFixed(2),
      })
      $('#frameTip').textContent = tr('dragEdgesToTrimClickA')
      for (const [id, k] of [
        ['onlyUsed', 'used'],
        ['loop', 'loop'],
        ['autoKey', 'auto'],
      ])
        $('#' + id).classList.toggle('on', prefs[k])
      $('#speed').value = prefs.speed + 'x'
      $('#fps').value = prefs.fps + ' fps'
      $('#zoomTime').value = prefs.zoom
    }
    function cursor() {
      const d = activePath.duration,
        x = time / d
      if (api) api.time = time
      $('#clock').textContent = time.toFixed(2)
      $('#playhead').style.left = 'calc(var(--label) + (100% - var(--label))*' + x + ')'
      for (const b of studio.root.querySelectorAll('#lanes .block'))
        b.classList.toggle('current', time >= +b.dataset.start && time < +b.dataset.end)
      const vp = $('#trackViewport'),
        px = $('#playhead').offsetLeft
      if (playing && px > vp.scrollLeft + vp.clientWidth - 10) vp.scrollLeft = px - vp.clientWidth * 0.5
    }
    function pause() {
      studio.cancelFrame(playing)
      playing = 0
      $('#cutPlay').textContent = tr('play')
      if (program && active() && !route && !live) $('#cameraDock').hidden = false
    }
    function seek(t) {
      if (!activePath?.duration) return
      program = true
      $('#cameraDock').hidden = !!playing || !active()
      gizmo.style.display = 'none'
      time = clamp(snap(t), 0, activePath.duration)
      cursor()
      renderCamera(renderer, cam, motionView())
      if (active()) display()
      pathDisplay()
      requestFeed()
    }
    function toggle() {
      leave()
      if (playing) {
        pause()
        return
      }
      activePath = sequence()
      if (time >= activePath.duration) time = 0
      let last = performance.now()
      $('#cutPlay').textContent = tr('pause')
      let raw = time
      function advance(now) {
        raw += ((now - last) * prefs.speed) / 1000
        last = now
        if (raw >= activePath.duration && prefs.loop) {
          raw %= activePath.duration
          $('#trackViewport').scrollLeft = 0
        }
        seek(raw)
        if (raw >= activePath.duration) pause()
        else playing = studio.frame(advance)
      }
      playing = studio.frame(advance)
    }
    function append(i) {
      if (!custom[i]) return
      leave()
      track.push({ i, seconds: shotLength(custom[i]) || 2, move: false })
      openTimeline()
      storeTrack()
    }
    function timeline(keep = false) {
      pause()
      program = false
      if (!keep) time = 0
      activePath = sequence()
      previewPath = activePath
      time = Math.min(time, activePath.duration)
      displayTracks()
      cursor()
      requestFeed()
      details()
      if (keep) seek(time)
      else draw(true)
    }
    function showAdd(id, kind) {
      if (prefs.used) {
        prefs.used = false
        displayTracks()
        savePrefs()
      }
      studio.lanes.dispatchEvent(new CustomEvent('editLane', { detail: { id, kind } }))
    }
    $('#cutPlay').onclick = toggle
    $('#restoreTime').onclick = () => {
      pause()
      seek(0)
      $('#trackViewport').scrollLeft = 0
    }
    $('#totalTime').onchange = (e) => {
      prefs.duration = clamp(+e.target.value, 0.1, 3600)
      if (prefs.duration < minimum) notifyUser(tr('durationCannotBeShorterThanThe'))
      savePrefs()
      timeline(true)
    }
    for (const [id, k] of [
      ['onlyUsed', 'used'],
      ['loop', 'loop'],
      ['autoKey', 'auto'],
    ])
      $('#' + id).onclick = (e) => {
        prefs[k] = !prefs[k]
        savePrefs()
        if (k === 'used') displayTracks()
        else e.currentTarget.classList.toggle('on', prefs[k])
        if (k === 'auto') notifyUser(prefs.auto ? tr('autoKeysOn') : tr('autoKeysOff'))
      }
    $('#speed').onchange = (e) => {
      prefs.speed = parseFloat(e.target.value)
      savePrefs()
    }
    $('#fps').onchange = (e) => {
      prefs.fps = parseInt(e.target.value)
      savePrefs()
      timeline(true)
    }
    $('#zoomTime').oninput = (e) => {
      prefs.zoom = +e.target.value
      savePrefs()
      displayTracks()
      cursor()
    }
    function scrubAt(e) {
      const b = $('#ruler').getBoundingClientRect()
      seek((activePath.duration * (e.clientX - b.left)) / b.width)
    }
    $('#ruler').onpointerdown = (e) => {
      pause()
      e.currentTarget.setPointerCapture(e.pointerId)
      scrubAt(e)
    }
    $('#ruler').onpointermove = (e) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) scrubAt(e)
    }
    $('#grip').onpointerdown = (e) => e.currentTarget.setPointerCapture(e.pointerId)
    $('#grip').onpointermove = (e) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId))
        $('main').style.setProperty(
          '--tl',
          clamp(
            $('main').getBoundingClientRect().bottom - e.clientY - 6,
            135,
            $('main').clientHeight * 0.72,
          ) + 'px',
        )
    }
    surface.addEventListener('pointerup', () => {
      if (!$('#cut').hidden && prefs.auto && orbitDrag?.moving && custom.length)
        keyframe(selected >= 0 ? selected : (track[0]?.i ?? 0), time)
    })
    function frameKey(e) {
      const k = e.key.toLowerCase()
      if (k === 'i' && custom.length) keyframe(selected >= 0 ? selected : (track[0]?.i ?? 0), time)
      else if (k === 'home' || k === 'end') {
        pause()
        seek(k === 'home' ? 0 : activePath.duration)
      } else if (k === 'arrowright' || k === 'arrowleft') {
        pause()
        const sign = k === 'arrowleft' ? -1 : 1
        const keys = custom
          .flatMap((s) => s.keys || [])
          .map((x) => x.t)
          .filter((x) => (x - time) * sign > 0.001)
          .sort((a, b) => (a - b) * sign)
        seek(e.shiftKey && keys.length ? keys[0] : time + sign * (e.shiftKey ? 1 : 1 / prefs.fps))
      } else if (['backspace', 'delete'].includes(k) && lastKey >= 0) keyframe(lastKey, time, true)
      else return false
      return true
    }
    function openTimeline() {
      leave()
      tab(true)
      panel(false)
      $('#cut').hidden = false
      if ($('#director').classList.contains('compact')) $('#collapseMonitor').click()
      timeline()
    }
    function hideTimeline() {
      pause()
      program = false
      $('#cut').hidden = true
      paths.replaceChildren()
      requestFeed()
      draw(true)
    }
    $('#hideCut').onclick = hideTimeline
    $('#timeline').onclick = () => ($('#cut').hidden ? openTimeline() : hideTimeline())

    $('#cutPlay').onclick = toggle

    $('#cutExport').onclick = () => {
      pause()
      clip = sequence()
      exportClip()
    }
    $('#large').onclick = () => {
      pause()
      if (track.length) clip = sequence()
      else {
        const s = lens()
        clip = {
          ...Object.fromEntries(['width', 'height'].map((k, i) => [k, dimensions()[i]])),
          duration: 1,
          path: () => s,
        }
      }
      preview()
    }
    const dropZone = $('#monitor')
    dropZone.ondragenter = dropZone.ondragover = (e) => {
      if (!e.dataTransfer.types.includes('application/x-labtool-shot')) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      dropZone.classList.add('dragOver')
    }
    dropZone.ondragleave = (e) => {
      if (!dropZone.contains(e.relatedTarget)) dropZone.classList.remove('dragOver')
    }
    dropZone.ondrop = (e) => {
      e.preventDefault()
      dropZone.classList.remove('dragOver')
      const v = e.dataTransfer.getData('application/x-labtool-shot')
      if (/^\d+$/.test(v)) append(+v)
    }
    function onTab(camera, keepSelection) {
      if (!camera && !keepSelection) clearSelected()
      studio.frame(() => {
        details()
        requestFeed()
        draw(true)
      })
    }
    studio.events.addEventListener(
      'keydown',
      (e) => {
        if (route) {
          if (!e.target.matches('input') && routeEditor.key(e)) e.preventDefault()
          return
        }
        if (e.target.closest?.('.diamond') && ['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key))
          return
        if (
          e.target.closest?.('.choice,.choiceMenu') ||
          dialog.open ||
          studio.root.querySelector('dialog[open]') ||
          picking ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
        )
          return
        const k = e.key.toLowerCase()
        if (!$('#cut').hidden && frameKey(e)) {
          e.preventDefault()
          return
        }
        if (k === 'escape' && live) leave()
        else if (k === 'escape' && !$('#cut').hidden) hideTimeline()
        else if (k === ' ' && !$('#cut').hidden) toggle()
        else if (k === 'c' && active()) enter(selected)
        else if (k === 'i' && !stage.hidden) newShot(tagged())
        else if (k === 'o') {
          leave()
          wide()
        } else if (k === 'escape' && !stage.hidden && active() && $('#panel').hidden) chosen(-1)
        else if (k === 'f') {
          if (book) {
            setCamera(book)
            book = null
          } else {
            book = snapshot()
            if (active() && !stage.hidden) locate()
            else $('#fit').click()
          }
        } else if (['x', 'y', 'z'].includes(k)) {
          leave()
          const s = compose(k === 'x' ? 2 : k === 'y' ? 13 : 0, cam.aspect, subject())
          setCamera(s)
        } else if (
          ['w', 'a', 's', 'd', 'q', 'e', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)
        ) {
          const speed = e.shiftKey ? 3 : 1
          if (k.startsWith('arrow')) {
            const pivot = cam.position.clone(),
              delta = orbit.target.clone().sub(pivot)
            const axis =
              k === 'arrowleft' || k === 'arrowright'
                ? worldY
                : new V(1, 0, 0).applyQuaternion(cam.quaternion)
            delta.applyAxisAngle(axis, rad(speed * (k === 'arrowleft' || k === 'arrowup' ? 2 : -2)))
            orbit.target.copy(pivot).add(delta)
          } else {
            const step = new V(
              (k === 'd') - (k === 'a'),
              (k === 'e') - (k === 'q'),
              (k === 's') - (k === 'w'),
            )
              .applyQuaternion(cam.quaternion)
              .multiplyScalar(speed * 0.06)
            cam.position.add(step)
            orbit.target.add(step)
          }
          orbit.update()
          draw(true)
        } else return
        e.preventDefault()
      },
      true,
    )
    function editable() {
      return active() && !program && !route && !picking && !live && $('#panel').hidden ? lens() : null
    }
    function move(s) {
      updateShot(s)
      details()
    }
    function sceneFrame(type) {
      const bounds = new T.Box3()
      for (const a of visibleCast())
        bounds.union(new T.Box3().setFromBufferAttribute(subject(a.id).points))
      const center = bounds.getCenter(new V()),
        size = bounds.getSize(new V())
      const [w, h] = dimensions()
      const radius = Math.max(size.y, (size.x * h) / w, size.z) * 1.75
      const tilt = type === 'sky' || type === 'fall' ? 55 : 79
      const eye = new V().setFromSphericalCoords(radius, rad(tilt), rad(18)).add(center)
      return { eye: eye.toArray(), target: center.toArray(), up: [0, 1, 0], fov: 38, fixed: true }
    }
    function applyMotion(type, camera, id) {
      if (camera && !custom.includes(camera)) {
        notifyUser(tr('selectTheCameraAgain'))
        return
      }
      panel(false)
      leave()
      pause()
      const elapsed = camera ? sum(camera.motions || []) : 0
      const length = id
        ? Math.max(sum(choreography.tracks[id] || []), sum(choreography.routesFor(id)))
        : 0
      const seconds = motionLength(type, Math.max(0, length - elapsed))
      const motion = { type, seconds, ...(id ? { subject: id, alignSubject: true } : {}) }
      if (!camera) {
        const [w, h] = dimensions()
        if (id) focus = id
        const view = id
          ? {
              ...tagged(id),
              ...compose({ rear: 3, side: 2, front: 0, out: 10 }[type] ?? 1, w / h, subject(id)),
              up: [0, 1, 0],
            }
          : sceneFrame(type)
        camera = { ...view, name: pans[type] }
        custom.push(camera)
      }
      const motions = (camera.motions ??= [])
      motions.push(motion)
      prefs.used = false
      saved()
      saveLocal()
      choices()
      savePrefs()
      chosen(custom.indexOf(camera))
      openTimeline()
      time = elapsed
      cursor()
      locate()
      notifyUser(tr('addedMove', { name: pans[type], time: +seconds.toFixed(2) }))
    }
    $('#previewLens').onclick = () => {
      if (!active()) return
      pause()
      clip = sequence(custom[selected])
      preview()
    }
    function cameraTrack(path) {
      if (!active()) return
      if (!path) {
        panel(true, true, custom[selected])
        return
      }
      const id = 'cam' + selected
      openTimeline()
      editRoute(id, custom[selected].motions?.length || 0, { type: 'draw', seconds: 3, points: [] })
    }
    function actorTrack(path) {
      const id = editing
      pause()
      if ($('#cut').hidden) {
        $('#cut').hidden = false
        timeline()
      }
      showAdd(id, path ? 'path' : 'act')
    }
    return {
      pause,
      seek,
      showCameraDock: () => active() && !playing && !route && !picking && !live && $('#panel').hidden,
      applyMotion,
      paintThumb: (canvas, view) => paintCanvas(canvas, view, 184, true),
      cameraTrack,
      actorTrack,
      stopProgram,
      clearSelected,
      hasSelected: active,
      selectedIndex: () => selected,
      editLens: () => drawer.edit(),
      enter,
      locate,
      editable,
      move,
      motionView,
      draw() {
        if (!program || active()) display()
        pathDisplay()
        if (!program) requestFeed()
      },
      tab: onTab,
      list,
      removed,
      chosen,
      preset,
      pick,
      leave,
      invalidate,
    }
  })()

  function decorate(button, name, label = button.textContent) {
    button.title = button.title || button.textContent
    button.setAttribute('aria-label', button.title)
    button.innerHTML = icons[name]
    if (label) button.append(label)
  }
  function setupWorkspace() {
    const get = (id) => studio.root.getElementById(id)
    for (const b of studio.root.querySelectorAll('[data-icon]')) decorate(b, b.dataset.icon)
    for (const [id, name] of Object.entries({
      saveView: 'Add01',
      allActors: 'FitToScreen',
      addActor: 'Add01',
      reset: 'Refresh',
      duplicateActor: 'Copy01',
      removeActor: 'Delete02',
      save: 'Cube',
      depth: 'Image01',
      still: 'Camera01',
      timeline: 'Timeline',
      large: 'ArrowExpand01',
      openViews: 'Video01',
      subject: 'Target01',
      play: 'Film01',
    })) {
      if (!icons[name]) continue
      const b = get(id)
      decorate(
        b,
        name,
        ['reset', 'duplicateActor', 'removeActor', 'large'].includes(id)
          ? ''
          : b.textContent.replace(/^[+＋] /, ''),
      )
    }
    $('.lensTitle strong').insertAdjacentHTML('afterbegin', icons.Video01)
    $('.previewHeader strong').insertAdjacentHTML('afterbegin', icons.PlayCircle)
    $('.bar strong').insertAdjacentHTML('afterbegin', icons.Cube)
    get('undo').title = tr('undoPose')
    const forward = {
      saveActor: 'save',
      newActor: 'addActor',
      dockDelete: 'removeActor',
      dockCopy: 'duplicateActor',
      resetView: 'allActors',
      depthOut: 'depth',
      modelOut: 'save',
      snapView: 'still',
      snapAgain: 'still',
    }
    for (const [id, dest] of Object.entries(forward)) get(id).onclick = () => get(dest).click()
    get('focusMode').onclick = () =>
      studio.events.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', cancelable: true }))
    get('editBody').onclick = () => {
      if ($('#props').hidden) $('#fold').click()
      $('#props').scrollTop = 0
      $('#actorName').focus({ preventScroll: true })
      $('#actorName').select()
    }
    get('editLens').onclick = () => director.editLens()
    get('addLensMotion').onclick = () => director.cameraTrack(false)
    get('drawLensMotion').onclick = () => director.cameraTrack(true)
    get('trace').onclick = () => director.actorTrack(true)
    get('actorMoves').onclick = () => director.actorTrack(false)
    function mode(pan) {
      panMode = pan
      orbit.mouseButtons.LEFT = pan ? T.MOUSE.PAN : null
      get('panMode').classList.toggle('chosen', pan)
      get('orbitMode').classList.toggle('chosen', !pan)
      surface.style.cursor = pan ? 'move' : 'grab'
    }
    get('orbitMode').onclick = () => mode(false)
    get('panMode').onclick = () => mode(true)
    get('sidebar').onclick = (e) => {
      const hidden = studio.body.classList.toggle('foldSide')
      e.currentTarget.title = hidden ? tr('showSidebar') : tr('hideSidebar')
    }
    const side = get('resizeSide')
    side.onpointerdown = (e) => side.setPointerCapture(e.pointerId)
    side.onpointermove = (e) => {
      if (side.hasPointerCapture(e.pointerId))
        studio.page.style.setProperty(
          '--side',
          clamp(studio.bounds().right - e.clientX, 316, Math.min(520, studio.bounds().width * 0.46)) +
            'px',
        )
    }
    get('formatTop').replaceChildren(
      ...Array.from(
        get('ratio').options,
        (o) => new Option(o.value === 'auto' ? tr('autoFormat') : o.text.split(' ').pop(), o.value),
      ),
    )
    get('formatTop').onchange = (e) => {
      get('outputRatio').value = e.target.value
      get('outputRatio').onchange()
      refresh()
    }
    get('outputRatio').addEventListener('change', () => (get('formatTop').value = get('ratio').value))
    get('ratio').addEventListener('change', () => (get('formatTop').value = get('ratio').value))
    for (const [id, key] of [
      ['output', 'outputMenu'],
      ['showGrid', 'viewOptions'],
    ]) {
      get(id).onclick = () => {
        get(key).hidden = !get(key).hidden
      }
      studio.events.addEventListener('pointerdown', (e) => {
        if (!get(id).contains(e.target) && !get(key).contains(e.target)) get(key).hidden = true
      })
      get(key).addEventListener('click', (e) => {
        if (e.target.closest('button')) get(key).hidden = true
      })
    }
    get('movieOutput').onclick = () => panel(true, true, null, true)
    get('editOutput').onclick = () => {
      if (get('cut').hidden) get('openTracks').click()
      if (get('cutExport').disabled) notifyUser(tr('addAnActionOrShotBefore'))
      else get('cutExport').click()
    }
    const hemi = scene.children.find((o) => o.isHemisphereLight)
    function appearance(reset = false) {
      grid.visible = get('gridCheck').checked
      hemi.intensity = (1.45 * get('exposure').value) / 100
      key.intensity = (2.4 * get('exposure').value) / 100
      if (reset) scene.background = null
      draw(true)
      refresh()
    }
    for (const id of ['gridCheck', 'nameCheck', 'exposure', 'frustumCheck'])
      get(id).oninput = () => appearance()
    get('skyColor').oninput = (e) => {
      scene.background = new T.Color(e.target.value)
      appearance()
    }
    get('defaultScene').onclick = () => {
      for (const id of ['gridCheck', 'nameCheck', 'frustumCheck']) get(id).checked = true
      get('exposure').value = 100
      get('skyColor').value = '#f6f6f6'
      appearance(true)
    }
    const photos = []
    function gallery() {
      get('gallery').replaceChildren()
      if (!photos.length) get('gallery').innerHTML = `<small>${tr('emptyGallery')}</small>`
      for (const item of photos) {
        const card = document.createElement('section'),
          pic = new Image(),
          save = document.createElement('button'),
          del = document.createElement('button')
        pic.src = item.url
        pic.alt = item.name
        save.textContent = tr('downloadPNG')
        del.textContent = tr('remove')
        save.onclick = () => deliver(item.name, pngBlob(item.url))
        del.onclick = () => {
          photos.splice(photos.indexOf(item), 1)
          gallery()
        }
        card.append(pic, save, del)
        get('gallery').append(card)
      }
    }
    gallerySink = (item) => {
      photos.unshift(item)
      gallery()
      notifyUser(tr('stillSavedToTheGallery'))
    }
    get('photos').onclick = () => {
      gallery()
      get('library').showModal()
    }
    get('keyboard').onclick = () => get('shortcuts').showModal()
    document
      .querySelectorAll('.dialogtop button')
      .forEach((b) => (b.onclick = () => b.closest('dialog').close()))
    for (const [key, op] of [
      [tr('leftDrag'), tr('orbitView')],
      [tr('rightDrag'), tr('panView')],
      [tr('scroll'), tr('zoom')],
      ['W A S D', tr('moveCamera')],
      ['Q / E', tr('downUp')],
      [tr('arrowKeys'), tr('rotateView')],
      ['X Y Z', tr('sideTopFront')],
      ['F', tr('focusReturn')],
      ['O', tr('overview')],
      ['C', tr('enterExitCamera')],
      ['Space', tr('playPause')],
      ['Esc', tr('cancelExit')],
    ]) {
      const el = document.createElement('section')
      el.innerHTML = op + '<kbd>' + key + '</kbd>'
      get('keyGrid').append(el)
    }
    try {
      get('project').value = storage.getItem('pose.title') || tr('untitledStoryboard')
    } catch {}
    get('project').onchange = (e) => {
      e.target.value = e.target.value.trim() || tr('untitledStoryboard')
      try {
        storage.setItem('pose.title', e.target.value)
      } catch {}
    }
    get('project').onkeydown = (e) => {
      if (e.key === 'Enter') e.target.blur()
    }
    const axes3 = ['X', 'Y', 'Z'].map((label, i) => {
      const el = document.createElementNS(gizmo.namespaceURI, 'g')
      el.innerHTML =
        '<line stroke-width="1.6"/><circle r="9"/><text text-anchor="middle" y="3.6" font-size="10" fill="white" font-weight="600">' +
        label +
        '</text>'
      const color = ['#d5574e', '#32976c', '#4079db'][i]
      el.children[0].setAttribute('stroke', color)
      el.children[1].setAttribute('fill', color)
      el.onclick = () => {
        director.leave()
        view([2, 13, 0][i])
      }
      get('axisMap').append(el)
      return el
    })
    const badges = new Map()
    function sync() {
      get('dock').hidden = selectedActor !== editing
      get('dockDelete').disabled = cast.size === 1
      get('cameraDock').hidden = !director.showCameraDock()
      get('openTracks').classList.toggle('active', !get('cut').hidden)
      get('undo').disabled = !history.length
      get('viewTitle').textContent = overview ? tr('overviewCamera') : shots[angle]?.[0] || tr('freeView')
      get('lensMm').textContent = Math.round(12 / Math.tan(rad(cam.fov / 2))) + ' mm'
      const inv = cam.quaternion.clone().invert()
      axes3.forEach((el, i) => {
        const p = axisDirections[i].clone().applyQuaternion(inv)
        let x = p.x * 31,
          y = -p.y * 31
        if (Math.hypot(x, y) < 9) {
          x = 0
          y = 0
        }
        el.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
        el.firstChild.setAttribute('x2', -x)
        el.firstChild.setAttribute('y2', -y)
        el.style.opacity = p.z < -0.35 ? 0.68 : 1
      })
      for (const [id, el] of badges)
        if (!cast.has(id)) {
          el.remove()
          badges.delete(id)
        }
      for (const a of cast.values()) {
        if (!a.head) continue
        if (!badges.has(a.id)) {
          const el = document.createElement('span')
          el.className = 'nameBadge'
          main.append(el)
          badges.set(a.id, el)
        }
        const el = badges.get(a.id)
        const p = a.head
          .clone()
          .addScaledVector(worldY, a.height * 0.118)
          .applyMatrix4(a.group.matrixWorld)
          .project(cam)
        el.hidden =
          !get('nameCheck').checked ||
          !a.group.visible ||
          !get('liveBar').hidden ||
          !get('cut').hidden ||
          Math.abs(p.z) > 1 ||
          p.y > 0.96 ||
          (!get('cameraPanel').hidden && !picking)
        if (!el.hidden) {
          el.textContent = a.name
          el.style.left = (1 + p.x) * 50 + '%'
          el.style.top = (1 - p.y) * 50 + '%'
          el.classList.toggle('picked', a.id === selectedActor)
        }
      }
    }
    return sync
  }
  let noticeTimeout
  function notifyUser(text) {
    const el = $('#hintToast')
    el.textContent = text
    el.hidden = false
    studio.cancelDelay(noticeTimeout)
    noticeTimeout = studio.delay(() => (el.hidden = true), 2300)
  }
  workspaceSync = setupWorkspace()
  draw(true)

  function pngBlob(url) {
    return new Blob([Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))], {
      type: 'image/png',
    })
  }
  const openAssets = createDecor({
    scene,
    refresh() {
      draw(true)
      refresh()
    },
    focus(node) {
      const center = node.position.clone()
      cam.position.sub(orbit.target).add(center)
      orbit.target.copy(center)
      orbit.update()
      draw(true)
    },
    async actor(name) {
      const batch = name.startsWith('crowd')
      const gender = ['male', 'broad', 'athletic'].includes(name) ? 1 : 0
      await (batch ? Promise.all([ensureBody(0), ensureBody(1)]) : ensureBody(gender))
      if (studio.signal.aborted) return
      for (let j = 0; j < (batch ? 9 : 1); j++) {
        appendActor(false, batch ? serial % 2 : gender)
        if (!batch) {
          if (name === 'broad') inputs[1].value = 75
          if (name === 'athletic') inputs[2].value = 85
          if (name === 'slim') inputs[1].value = -60
          pose(1)
        } else {
          current().group.position.set(((j % 3) - 1) * 1.25, 0, -1.8 - Math.floor(j / 3) * 1.6)
        }
      }
      fields()
      wide()
      saveScene()
    },
  })
  $('#newActor').onclick = () => {
    tab(false)
    openAssets()
  }
  setupControls()
  for (const [id, name] of [
    ['autoKey', 'Keyframe'],
    ['onlyUsed', 'View'],
    ['loop', 'Refresh'],
    ['restoreTime', 'ArrowTurnBackward'],
    ['hideCut', 'Cancel01'],
  ])
    decorate($('#' + id), name, '')
  $('#cancelRemove').onclick = () => $('#removeDialog').close()
  if (walkingDemo) {
    $('#openTracks').click()
    cam.position.set(1.2, 6.4, 6.4)
    orbit.target.set(0, 0.65, 0)
    cam.fov = 34
    cam.updateProjectionMatrix()
    orbit.update()
    select(-1)
    draw(true)
    $('#restoreTime').click()
    // Fast Refresh remounts the viewer inside the same shadow root. Keep the
    // paused position per host, without changing the saved scene or exports.
    if (import.meta.hot && studio.embedded) {
      const positions = (import.meta.hot.data.positions ??= new WeakMap())
      const { projectId } = studio.config
      const previous = positions.get(studio.root)
      if (previous?.projectId === projectId && previous.time > 0) director.seek(previous.time)
      studio.onDispose(() => {
        positions.set(studio.root, { projectId, time: director.motionView()?.t ?? 0 })
      })
    }
  }
  setupTour({ auto: studio.config.onboarding, walking: walkingDemo, pause: () => director.pause() })
  studio.onDispose(() => job?.abort())
  return { saveScene, exportModel }
}
