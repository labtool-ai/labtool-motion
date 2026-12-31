import { Vector3 } from 'three'
import { anchors, handles, setHandle, setMode, trajectory } from './bezier'

export function routeTools(studio) {
  const { tr } = studio.i18n
  const $ = (s) => studio.root.querySelector(s)
  const modes = ['symmetric', 'free', 'corner']
  const svg = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value)
    return el
  }
  function createRouteEditor({ layer, project, hitPoint, save, quit }) {
    let item, start, selected, drag, color, mode, caption
    const stack = [],
      redo = []
    const points = () => anchors(start, item)
    const snapshot = () => ({ data: structuredClone(item), selected })
    function restore(s) {
      item = s.data
      selected = s.selected
      draw()
    }
    function remember() {
      stack.push(snapshot())
      if (stack.length > 60) stack.shift()
      redo.length = 0
    }
    function undo(back = true) {
      const [a, b] = back ? [stack, redo] : [redo, stack]
      if (a.length) {
        b.push(snapshot())
        restore(a.pop())
      }
    }
    function chooseMode(value) {
      mode = value
      for (const b of studio.root.querySelectorAll('[data-pathmode]')) {
        b.classList.toggle('active', b.dataset.pathmode === mode)
        b.disabled = b.dataset.pathmode === 'adjust' && !item.points.length
      }
      $('#routeName').textContent =
        caption +
        ' · ' +
        {
          pencil: tr('drawFreehandDoubleClickToFinish'),
          pen: tr('clickToAddPointsDragFor'),
          adjust: tr('dragPointsOrHandlesDoubleClick'),
        }[value]
    }
    for (const b of studio.root.querySelectorAll('[data-pathmode]'))
      b.onclick = () => chooseMode(b.dataset.pathmode)
    function begin(data, origin, ink, vertical, name) {
      start = origin.clone()
      item = structuredClone(data)
      color = ink
      selected = item.points.length
      stack.length = redo.length = 0
      drag = null
      $('#verticalTools').hidden = !vertical
      item.handles = handles(points(), item.handles)
      caption = name
      chooseMode(item.points.length ? 'adjust' : 'pencil')
    }
    function change(mode) {
      if (!item.points.length) return
      remember()
      setMode(points(), item.handles, selected, mode)
      draw()
    }
    const cycle = () => change(modes[(modes.indexOf(item.handles[selected].mode) + 1) % 3])
    function remove() {
      if (!selected) return
      remember()
      item.points.splice(selected - 1, 1)
      item.handles.splice(selected, 1)
      selected = Math.min(item.points.length, selected)
      draw()
    }
    function draw() {
      chooseMode(mode === 'adjust' && !item.points.length ? 'pencil' : mode)
      const pts = points(),
        h = item.handles[selected],
        curve = trajectory(start, item)
      const ink = color
      layer.replaceChildren()
      const add = (tag, attrs) => layer.append(svg(tag, attrs))
      if (curve)
        add('polyline', {
          points: curve
            .getPoints(36)
            .map((p) => project(p).join(','))
            .join(' '),
          fill: 'none',
          stroke: ink,
          'stroke-width': 3,
          'stroke-linejoin': 'round',
        })
      const [cx, cy] = project(pts[selected])
      for (const side of ['in', 'out']) {
        if ((!selected && side === 'in') || (selected === pts.length - 1 && side === 'out')) continue
        const offset = new Vector3(...h[side])
        if (offset.length() < 0.001)
          offset
            .copy(pts[selected + (side === 'in' ? -1 : 1)])
            .sub(pts[selected])
            .multiplyScalar(0.24)
        const [x, y] = project(pts[selected].clone().add(offset))
        add('line', {
          x1: cx,
          y1: cy,
          x2: x,
          y2: y,
          stroke: '#555',
          'stroke-width': 1.5,
          'stroke-dasharray': '4 3',
          'pointer-events': 'none',
        })
        add('circle', {
          cx: x,
          cy: y,
          r: 7,
          fill: '#fff',
          stroke: '#262626',
          'stroke-width': 2,
          'data-handle': side,
        })
      }
      pts.forEach((p, k) => {
        const [x, y] = project(p)
        add('circle', {
          cx: x,
          cy: y,
          r: k === selected ? 10 : 7,
          fill: k === selected ? '#181818' : k ? ink : '#999',
          stroke: '#fff',
          'stroke-width': 2,
          'data-node': k,
        })
        if (k === selected) add('circle', { cx: x, cy: y, r: 3, fill: '#fff', 'pointer-events': 'none' })
      })
      for (const b of studio.root.querySelectorAll('[data-curve]')) {
        b.classList.toggle('active', b.dataset.curve === h.mode)
        b.disabled = !curve
      }
      $('#pointName').textContent = selected ? `${tr('point')} ` + selected : tr('startPoint')
      $('#pointHeight').value = pts[selected].y.toFixed(2)
      $('#pointHeight').disabled = !selected
      $('#pointRemove').disabled = !selected
      $('#pathUndo').disabled = !stack.length
      $('#pathRedo').disabled = !redo.length
      $('#pathDone').disabled = !curve
    }
    function down(e) {
      if (e.button !== 0 || drag) return
      if (e.detail === 2) return
      const side = e.target.dataset.handle,
        node = e.target.dataset.node
      if (mode === 'adjust' && !side && node === undefined) return
      const before = snapshot()
      if (node !== undefined) {
        selected = +node
        if (e.altKey) {
          cycle()
          return
        }
        if (!selected) {
          draw()
          return
        }
      }
      const y = points()[selected].y
      const p = hitPoint(e, y)
      if (!p) return
      if (!side && node === undefined) {
        const last = points().at(-1)
        p.y = last.y
        if (p.distanceTo(last) < 0.025) return
        item.points.push([p.x, p.z, p.y])
        const automatic = handles(points())
        if (item.points.length === 1) item.handles[0] = automatic[0]
        else if (item.handles.at(-1).mode === 'symmetric' && !item.handles.at(-1).manual)
          item.handles[item.handles.length - 1] = automatic.at(-2)
        item.handles.push(automatic.at(-1))
        selected = item.points.length
      }
      const fresh = !side && node === undefined
      drag = {
        before,
        id: e.pointerId,
        side,
        y: points()[selected].y,
        changed: fresh,
        fresh,
        px: e.clientX,
        py: e.clientY,
        first: selected,
      }
      if (fresh && mode === 'pen') setMode(points(), item.handles, selected, 'corner')
      layer.setPointerCapture(e.pointerId)
      draw()
    }
    function move(e) {
      if (!drag || drag.id !== e.pointerId) return
      const p = hitPoint(e, drag.y)
      if (!p) return
      if (drag.fresh) {
        const d = Math.hypot(e.clientX - drag.px, e.clientY - drag.py)
        if (mode === 'pencil') {
          if (d < 15) return
          drag.px = e.clientX
          drag.py = e.clientY
          item.points.push([p.x, p.z, p.y])
          selected = item.points.length
          item.handles = handles(points(), item.handles.slice(0, drag.first))
        } else if (mode === 'pen' && d > 3) {
          const h = item.handles[selected]
          h.mode = 'symmetric'
          h.manual = true
          setHandle(h, 'out', p.sub(points()[selected]), false)
        }
      } else if (drag.side) {
        const h = item.handles[selected]
        setHandle(h, drag.side, p.sub(points()[selected]), e.altKey || h.mode === 'corner')
        h.manual = true
      } else item.points[selected - 1] = [p.x, p.z, p.y]
      drag.changed = true
      draw()
    }
    function finish(cancel = false) {
      if (!drag) return
      const d = drag
      drag = null
      if (layer.hasPointerCapture(d.id)) layer.releasePointerCapture(d.id)
      if (cancel) {
        restore(d.before)
        return
      }
      if (d.fresh && mode === 'pencil' && selected - d.first > 1) {
        // Thin freehand samples in screen space, preserving turns and stroke endpoints.
        const stroke = points().slice(d.first)
        const keep = new Set([0, stroke.length - 1]),
          work = [[0, stroke.length - 1]]
        while (work.length) {
          const [a, b] = work.pop(),
            [x, y] = project(stroke[a]),
            [ex, ey] = project(stroke[b])
          const dx = ex - x,
            dy = ey - y
          let far = 5,
            split = -1
          for (let i = a + 1; i < b; i++) {
            const [px, py] = project(stroke[i])
            const f = Math.min(1, Math.max(0, ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1)))
            const dist = Math.hypot(px - x - f * dx, py - y - f * dy)
            if (dist > far) {
              far = dist
              split = i
            }
          }
          if (split >= 0) {
            keep.add(split)
            work.push([a, split], [split, b])
          }
        }
        item.points.splice(
          d.first - 1,
          stroke.length,
          ...stroke.filter((_, i) => keep.has(i)).map((p) => [p.x, p.z, p.y]),
        )
        selected = item.points.length
        item.handles = handles(points(), item.handles.slice(0, d.first))
      }
      if (d.changed) {
        stack.push(d.before)
        redo.length = 0
      }
      draw()
    }
    function key(e) {
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        if (drag) finish(true)
        else quit()
      } else if (k === 'enter' && !$('#pathDone').disabled) save(item)
      else if (k === 'v') cycle()
      else if (k === 'backspace' || k === 'delete') remove()
      else if ((e.metaKey || e.ctrlKey) && k === 'z') undo(!e.shiftKey)
      else return false
      return true
    }
    $('#pathUndo').onclick = () => undo()
    $('#pathRedo').onclick = () => undo(false)
    $('#pointRemove').onclick = remove
    $('#pathDone').onclick = () => save(item)
    $('#pathCancel').onclick = quit
    $('#pointHeight').onchange = (e) => {
      if (selected) {
        remember()
        item.points[selected - 1][2] = Math.max(0.01, Math.min(100, +e.target.value))
        draw()
      }
    }
    for (const b of studio.root.querySelectorAll('[data-curve]'))
      b.onclick = () => change(b.dataset.curve)
    layer.ondblclick = (e) => {
      e.preventDefault()
      if (!$('#pathDone').disabled) save(item)
    }
    layer.onpointerdown = down
    layer.onpointermove = move
    layer.onpointerup = () => finish()
    layer.onpointercancel = () => finish(true)
    layer.onlostpointercapture = () => finish()
    return { begin, draw, key }
  }

  return createRouteEditor
}
