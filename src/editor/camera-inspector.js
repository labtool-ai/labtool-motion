export function cameraInspector(studio) {
  const { tr } = studio.i18n
  const $ = (id) => studio.root.getElementById(id)
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

  // A click edits the text. A horizontal drag edits the scene as one gesture.
  function scrubNumber(input, { step, precision, begin, preview, finish }) {
    const field = input.parentElement
    field.classList.add('scrubField')
    field.title = tr('dragToAdjustOrClickTo')
    field.addEventListener('click', (e) => {
      if (e.target !== input) e.preventDefault()
    })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        input.blur()
      }
    })
    field.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary || input.disabled || input.readOnly) return
      if (e.target === input && studio.root.activeElement === input) return
      e.preventDefault()
      studio.root.activeElement?.blur()
      const id = e.pointerId,
        controller = new AbortController(),
        options = { signal: AbortSignal.any([controller.signal, studio.signal]) }
      let x = e.clientX,
        value = +input.value,
        started = false,
        initial,
        frame = 0
      const min = input.min === '' ? -Infinity : +input.min,
        max = input.max === '' ? Infinity : +input.max
      field.setPointerCapture(id)
      function draw() {
        frame = 0
        input.value = value.toFixed(precision)
        preview(+input.value, initial)
      }
      function move(ev) {
        if (ev.pointerId !== id) return
        const dx = ev.clientX - x
        if (!dx) return
        if (!started) {
          if (Math.abs(dx) < 3) return
          started = true
          initial = begin()
          field.classList.add('scrubbing')
          studio.body.classList.add('scrubbingNumber')
        }
        x = ev.clientX
        value = clamp(value + dx * step * (ev.altKey ? 0.1 : ev.shiftKey ? 10 : 1), min, max)
        if (!frame) frame = studio.frame(draw)
      }
      function end(cancel) {
        controller.abort()
        if (field.hasPointerCapture(id)) field.releasePointerCapture(id)
        field.classList.remove('scrubbing')
        studio.body.classList.remove('scrubbingNumber')
        if (started) {
          studio.cancelFrame(frame)
          if (frame && !cancel) draw()
          finish(initial, cancel)
        } else if (!cancel) {
          input.focus({ preventScroll: true })
          input.select()
        }
      }
      field.addEventListener('pointermove', move, options)
      field.addEventListener(
        'pointerup',
        (ev) => {
          if (ev.pointerId === id) {
            move(ev)
            end(false)
          }
        },
        options,
      )
      field.addEventListener('pointercancel', () => end(true), options)
      field.addEventListener('lostpointercapture', () => end(true), options)
      window.addEventListener('blur', () => end(true), options)
      studio.events.addEventListener(
        'keydown',
        (ev) => {
          if (ev.key === 'Escape') {
            ev.preventDefault()
            ev.stopImmediatePropagation()
            end(true)
          }
        },
        { ...options, capture: true },
      )
    })
  }

  // A relative scale keeps fine adjustments usable across a wide focal range.
  function focalRuler(id, change) {
    const input = $(id),
      host = input.parentElement
    const draw = (mm) => {
      const value = clamp(Math.round(mm), +input.min, +input.max)
      input.value = value
      input.setAttribute('aria-valuetext', value + ` ${tr('mm')}`)
      for (const label of host.querySelectorAll('[data-offset]')) {
        const n = value + Number(label.dataset.offset)
        label.textContent = n < input.min || n > input.max ? '' : n + 'mm'
      }
    }
    function set(n) {
      const old = +input.value
      draw(n)
      if (+input.value !== old) change(+input.value)
    }
    let drag
    input.onpointerdown = (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      input.setPointerCapture(e.pointerId)
      input.focus({ preventScroll: true })
      drag = { id: e.pointerId, x: e.clientX, start: +input.value }
    }
    input.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return
      const shift = drag.x - e.clientX
      host.style.setProperty('--shift', (-shift % 4) + 'px')
      set(drag.start + shift / 9)
    }
    input.onlostpointercapture = () => {
      drag = null
      host.style.removeProperty('--shift')
    }
    input.addEventListener(
      'wheel',
      (e) => {
        if (!e.deltaY) return
        e.preventDefault()
        set(+input.value - Math.sign(e.deltaY))
      },
      { passive: false },
    )
    input.oninput = () => {
      draw(+input.value)
      change(+input.value)
    }
    return draw
  }

  function lensDrawer() {
    const drawer = $('lens'),
      grip = $('lensGrip'),
      fold = $('foldLens')
    function collapse(value) {
      drawer.classList.toggle('minimized', value)
      $('lensBody').hidden = value
      fold.setAttribute('aria-expanded', String(!value))
      fold.title = value ? tr('expandCameraSettings') : tr('collapseCameraSettings')
    }
    fold.onclick = () => collapse(!drawer.classList.contains('minimized'))
    grip.ondblclick = () => {
      drawer.style.removeProperty('--drawerSize')
      collapse(false)
    }
    function size(value) {
      const next = clamp(value, 134, Math.max(134, studio.bounds().height * 0.76))
      collapse(false)
      drawer.style.setProperty('--drawerSize', next + 'px')
      grip.setAttribute('aria-valuenow', Math.round(drawer.getBoundingClientRect().height))
    }
    grip.onpointerdown = (e) => {
      if (e.button !== 0) return
      const startY = e.clientY,
        h = drawer.getBoundingClientRect().height
      grip.setPointerCapture(e.pointerId)
      grip.onpointermove = (ev) => {
        if (grip.hasPointerCapture(ev.pointerId)) size(h + startY - ev.clientY)
      }
    }
    grip.onkeydown = (e) => {
      if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
      e.preventDefault()
      size(drawer.offsetHeight + (e.key === 'ArrowUp' ? 24 : -24))
    }
    return {
      open() {
        collapse(false)
      },
      edit() {
        collapse(false)
        $('lensName').focus()
        $('lensName').select()
      },
    }
  }

  function showShotMenu(anchor, items, heading = '') {
    const menu = $('shotMenu')
    menu.replaceChildren()
    if (heading) {
      const label = document.createElement('strong')
      label.textContent = heading
      menu.append(label)
    }
    menu.append(...items)
    const view = studio.bounds(),
      r = anchor.getBoundingClientRect()
    const rect = { left: r.left - view.left, top: r.top - view.top, bottom: r.bottom - view.top },
      innerWidth = view.width,
      innerHeight = view.height
    menu.hidden = false
    menu.style.left = clamp(rect.left, 8, innerWidth - menu.offsetWidth - 8) + 'px'
    const y = rect.bottom + 5
    menu.style.top =
      clamp(
        y + menu.offsetHeight < innerHeight ? y : rect.top - menu.offsetHeight - 5,
        8,
        innerHeight - menu.offsetHeight - 8,
      ) + 'px'
  }

  return { lensDrawer, focalRuler, scrubNumber, showShotMenu }
}
