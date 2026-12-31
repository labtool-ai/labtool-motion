import { createAssets } from './Assets'
import * as T from 'three'

export function decorTools(studio) {
  const { tr, assetLabel } = studio.i18n
  const { storage } = studio.bridge
  const mountAssets = createAssets(studio)
  const $ = (s) => studio.root.querySelector(s)
  const key = 'pose.decor'
  function createDecor({ scene, refresh, actor, focus }) {
    const items = [],
      list = $('#propsList'),
      edit = $('#propSettings')
    let panorama
    function save() {
      storage.setItem(key, JSON.stringify(items.filter((o) => !o.local).map((o) => o.config)))
    }
    function apply(o) {
      const { pos, yaw, size, visible, power } = o.config
      o.node.position.fromArray(pos)
      o.node.rotation.y = T.MathUtils.degToRad(yaw)
      o.node.scale.setScalar(size)
      o.node.visible = visible
      if (o.light) o.light.intensity = power
      save()
      refresh()
    }
    function render() {
      list.replaceChildren()
      for (const o of items) {
        const b = document.createElement('button')
        b.textContent = assetLabel(o.config.name)
        b.onclick = () => select(o)
        list.append(b)
      }
    }
    function select(o) {
      edit.hidden = false
      edit.replaceChildren()
      const name = document.createElement('strong')
      name.textContent = assetLabel(o.config.name)
      edit.append(name)
      function field(title, val, min, max, step, update) {
        const label = document.createElement('label'),
          el = document.createElement('input'),
          out = document.createElement('output')
        label.textContent = title
        el.type = 'range'
        el.min = min
        el.max = max
        el.step = step
        el.value = val
        const paint = () => {
          out.value = el.value
          el.style.setProperty('--progress', (100 * (+el.value - min)) / (max - min) + '%')
        }
        el.oninput = () => {
          paint()
          update(+el.value)
          apply(o)
        }
        paint()
        label.append(out, el)
        edit.append(label)
      }
      const c = o.config
      c.pos.forEach((v, i) => field('XYZ'[i], v, -10, 10, 0.05, (x) => (c.pos[i] = x)))
      field(tr('heading'), c.yaw, -180, 180, 1, (x) => (c.yaw = x))
      if (o.light) field(tr('intensity'), c.power, 0, 80, 0.1, (x) => (c.power = x))
      else field(tr('scale'), c.size, 0.1, 6, 0.05, (x) => (c.size = x))
      function button(text, fn) {
        const b = document.createElement('button')
        b.textContent = text
        b.onclick = fn
        edit.append(b)
      }
      button(c.visible ? tr('hide') : tr('show'), () => {
        c.visible = !c.visible
        apply(o)
        select(o)
      })
      button(tr('locate'), () => focus(o.node))
      button(tr('deleteLabel'), () => {
        scene.remove(o.node)
        items.splice(items.indexOf(o), 1)
        o.node.traverse((x) => {
          x.geometry?.dispose()
          for (const mat of [x.material].flat().filter(Boolean)) {
            for (const value of Object.values(mat)) if (value?.isTexture) value.dispose()
            mat.dispose()
          }
        })
        edit.hidden = true
        save()
        render()
        refresh()
      })
      button(tr('close'), () => (edit.hidden = true))
    }
    function add(kind, name, config, local) {
      if (kind === 'actors') return actor(name)
      const node = new T.Group(),
        light =
          kind === 'lights'
            ? name === 'daylight'
              ? new T.DirectionalLight(0xffefd5)
              : name === 'spotlight'
                ? new T.SpotLight(0xffefd5, 1, 20, 0.55, 0.5)
                : new T.PointLight(0xffefd5)
            : null
      const o = {
        node,
        local,
        light,
        config: config || {
          kind,
          name,
          pos: light ? [2, 3, 2] : kind === 'sets' ? [0, 0, 0] : [-1.1 + items.length * 0.3, 0, 0],
          size: 1,
          yaw: 0,
          visible: true,
          power: name === 'daylight' ? 1.4 : 25,
        },
      }
      function part(geo, x, y, z, color = 0xbab9b4) {
        const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.73 }))
        m.position.set(x, y, z)
        m.castShadow = m.receiveShadow = true
        node.add(m)
        return m
      }
      const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), x, y, z, color)
      function chair(x, z, r = 0) {
        box(x, 0.25, z, 0.44, 0.5, 0.44, 0xb5a28e)
        box(x, 0.72, z - 0.19 * r, 0.44, 0.52, 0.07, 0xb5a28e)
      }
      if (local) node.add(local)
      else if (light) node.add(light)
      else if (name === 'sphere') part(new T.SphereGeometry(0.45, 32, 20), 0, 0.45, 0)
      else if (name === 'ring') part(new T.TorusGeometry(0.35, 0.1, 18, 48), 0, 0.45, 0)
      else if (name === 'cylinder') part(new T.CylinderGeometry(0.36, 0.36, 0.9, 32), 0, 0.45, 0)
      else if (name === 'cone' || name === 'pyramid')
        part(new T.ConeGeometry(0.5, 1, name === 'cone' ? 32 : 4), 0, 0.5, 0)
      else if (name === 'roundTable') {
        part(new T.CylinderGeometry(0.54, 0.54, 0.05, 36), 0, 0.75, 0)
        part(new T.CylinderGeometry(0.07, 0.19, 0.73), 0, 0.365, 0)
      } else if (name === 'squareTable' || name === 'meetingRoom') {
        const w = name === 'meetingRoom' ? 3 : 1
        box(0, 0.75, 0, w, 0.06, 0.9)
        for (const x of [-1, 1])
          for (const z of [-1, 1]) box(x * (w / 2 - 0.08), 0.36, z * 0.36, 0.06, 0.72, 0.06)
        if (w > 1) for (const x of [-1, 0, 1]) for (const z of [-1, 1]) chair(x, z * 0.82, -z)
      } else if (name === 'chair') chair(0, 0, 1)
      else if (name === 'stool') box(0, 0.23, 0, 0.45, 0.46, 0.45)
      else if (name === 'sofa' || name === 'livingRoom') {
        const z = name === 'livingRoom' ? -1.25 : 0
        box(0, 0.21, z, 2, 0.42, 0.8)
        box(0, 0.65, z - 0.36, 2, 0.5, 0.16)
        for (const x of [-1, 1]) box(x, 0.38, z, 0.16, 0.76, 0.8)
        if (z) {
          box(0, 1.7, -2.5, 7, 3.4, 0.1, 0xe2ddd2)
          box(0, 0.18, 0.8, 1.25, 0.36, 0.65, 0x8a7967)
        }
      } else if (name === 'studio') {
        box(0, 2, -3, 10, 4, 0.1, 0xf0efed)
        box(0, -0.05, 0, 10, 0.1, 6, 0xf0efed)
      } else if (name === 'cabinet') {
        box(0, 0.9, 0, 1.2, 1.8, 0.55)
        box(0, 0.9, 0.28, 0.018, 1.8, 0.01, 0x595550)
      } else if (name === 'barCounter' || name === 'receptionDesk') {
        box(0, 0.52, 0, 2, 1.04, 0.55)
        box(0, 1.06, 0, 2.2, 0.05, 0.68, 0x8e7865)
      } else box(0, 0.4, 0, 0.8, 0.8, 0.8)
      node.position.fromArray(o.config.pos)
      scene.add(node)
      items.push(o)
      apply(o)
      render()
      if (!config) select(o)
    }
    async function load(file, sky) {
      if (sky) {
        const url = URL.createObjectURL(file)
        try {
          const tex = await new T.TextureLoader().loadAsync(url)
          if (studio.signal.aborted) {
            tex.dispose()
            return
          }
          tex.colorSpace = T.SRGBColorSpace
          tex.mapping = T.EquirectangularReflectionMapping
          panorama?.dispose()
          scene.background = panorama = tex
          refresh()
        } finally {
          URL.revokeObjectURL(url)
        }
      } else {
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
        const buf = await file.arrayBuffer()
        if (new DataView(buf).getUint32(0, true) !== 0x46546c67) throw Error('GLB only')
        const manager = new T.LoadingManager()
        manager.setURLModifier((url) => {
          if (!/^(blob:|data:)/.test(url)) throw Error('external URI')
          return url
        })
        const { scene: obj } = await new GLTFLoader(manager).parseAsync(buf, '')
        if (studio.signal.aborted) {
          obj.traverse((o) => {
            o.geometry?.dispose()
            for (const m of [o.material].flat()) m?.dispose()
          })
          return
        }
        const bounds = new T.Box3().setFromObject(obj),
          h = bounds.getSize(new T.Vector3()).length()
        if (!h) throw Error('empty')
        const center = bounds.getCenter(new T.Vector3())
        center.y = bounds.min.y
        obj.scale.multiplyScalar(2 / h)
        obj.position.addScaledVector(center, -2 / h)
        add('GLB', file.name, null, obj)
      }
    }
    try {
      const saved = JSON.parse(storage.getItem(key) || '[]')
      for (const config of saved) add(config.kind, config.name, config)
    } catch {}
    return mountAssets({
      add,
      load,
      clear() {
        panorama?.dispose()
        scene.background = panorama = null
        refresh()
      },
    })
  }

  return createDecor
}
