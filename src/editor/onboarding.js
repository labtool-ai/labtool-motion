// Guide state is local to the browser, independent of project saves and exports.
const flag = 'labtool.motion.tour.v1'
export function tourTools(studio) {
  const { tr } = studio.i18n
  const $ = (id) => studio.root.getElementById(id)
  const steps = [
    ['newActor', tr('addElement'), tr('startByAddingActorsPropsOr')],
    ['camera', tr('addCamera'), tr('chooseAShotThenClickAn')],
    ['camTab', tr('previewAShot'), tr('useCamerasToSwitchViewsPreview')],
    ['actorHeading', tr('editAnActor'), tr('selectAnActorToAdjustTheir')],
    ['openTracks', tr('sequenceActions'), tr('addActionsAndPathsToThe')],
    ['output', tr('exportVideo'), tr('chooseSequenceMP4ToSaveThe')],
    ['projectMenuButton', tr('readyToCreate'), tr('openTheLabToolMotionMenuAt')],
  ]

  function isSeen() {
    try {
      return !!localStorage.getItem(flag)
    } catch {
      return false
    }
  }

  function projectMenu(start) {
    const menu = $('projectMenu'),
      toggle = $('projectMenuButton')
    function open(value) {
      menu.hidden = !value
      toggle.setAttribute('aria-expanded', String(value))
    }
    toggle.onclick = () => open(menu.hidden)
    studio.events.addEventListener('pointerdown', (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target)) open(false)
    })
    studio.events.addEventListener('focusin', (e) => {
      if (!menu.hidden && !menu.contains(e.target) && e.target !== toggle) open(false)
    })
    studio.events.addEventListener(
      'keydown',
      (e) => {
        if (menu.hidden || e.key !== 'Escape') return
        e.preventDefault()
        e.stopImmediatePropagation()
        open(false)
        toggle.focus()
      },
      true,
    )
    for (const [id, action] of [
      ['menuKeys', () => $('keyboard').click()],
      ['menuReplay', start],
    ]) {
      $(id).onclick = () => {
        open(false)
        toggle.focus({ preventScroll: true })
        action()
      }
    }
  }

  function setupTour({ auto = false, walking = false, pause } = {}) {
    const dialog = document.createElement('dialog')
    dialog.id = 'introTour'
    dialog.setAttribute('aria-labelledby', 'tourTitle')
    dialog.setAttribute('aria-describedby', 'tourText')
    dialog.innerHTML = `
  <div id="tourFocus" aria-hidden="true"></div>
  <div id="tourArrow" aria-hidden="true"></div>
  <div id="tourCard" tabindex="-1" autofocus>
   <div class="tourHead"><strong id="tourTitle"></strong><button id="tourSkip">${tr('skip')}</button></div>
   <p id="tourText"></p>
   <div class="tourControls"><span id="tourCount"></span><button id="tourPrev">${tr('previous')}</button><button id="tourNext">${tr('next')}</button></div>
   <div id="tourAnnouncement" aria-live="polite" aria-atomic="true"></div>
  </div>`
    studio.body.append(dialog)
    const card = $('tourCard'),
      hole = $('tourFocus'),
      arrow = $('tourArrow')
    let index = 0,
      target,
      frame = 0,
      hadTimeline = false,
      wasFolded = false,
      originY = 0
    const mobile = () => studio.bounds().width <= 760
    const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
    function position() {
      if (!dialog.open) return
      const { width: w, height: h } = dialog.getBoundingClientRect()
      const r = target?.getBoundingClientRect() ?? new DOMRect()
      const visible =
        r.width > 0 && r.height > 0 && r.left < w && r.right > 0 && r.bottom > 0 && r.top < h
      const left = clamp(r.left - 2, 3, w - 3),
        right = clamp(r.right + 2, 3, w - 3)
      const top = clamp(r.top - 2, 3, h - 3),
        bottom = clamp(r.bottom + 2, 3, h - 3)
      const cx = (left + right) / 2,
        cy = (top + bottom) / 2
      const pad = 8,
        gap = 10,
        cw = card.offsetWidth,
        ch = card.offsetHeight
      const space = { right: w - right - cw, left: left - cw, bottom: h - bottom - ch, top: top - ch }
      let sides = ['right', 'left', 'bottom', 'top']
      if (index === 2 || index === 3) sides = ['left', 'right', 'bottom', 'top']
      if (index >= 5 || mobile()) sides = ['bottom', 'top', 'right', 'left']
      const side = visible && sides.find((s) => space[s] >= gap + pad)
      hole.hidden = arrow.hidden = !side
      dialog.classList.toggle('noTarget', !side)
      Object.assign(hole.style, {
        left: left + 'px',
        top: top + 'px',
        width: right - left + 'px',
        height: bottom - top + 'px',
      })
      const x = clamp(
        side === 'right' ? right + gap : side === 'left' ? left - gap - cw : (side ? cx : w / 2) - cw / 2,
        pad,
        w - cw - pad,
      )
      const y = clamp(
        side === 'bottom' ? bottom + gap : side === 'top' ? top - gap - ch : (side ? cy : h / 2) - ch / 2,
        pad,
        h - ch - pad,
      )
      Object.assign(card.style, { left: x + 'px', top: y + 'px' })
      arrow.style.left =
        (side === 'right' ? x : side === 'left' ? x + cw : clamp(cx, x + 18, x + cw - 18)) + 'px'
      arrow.style.top =
        (side === 'bottom' ? y : side === 'top' ? y + ch : clamp(cy, y + 18, y + ch - 18)) + 'px'
    }
    function schedule() {
      studio.cancelFrame(frame)
      frame = studio.frame(position)
    }
    const resize = new ResizeObserver(schedule)
    studio.onDispose(() => resize.disconnect())
    function render() {
      const [id, title, description] = steps[index]
      // Use presentation-only panel overrides. Switching tabs normally would
      // reset the playhead and the current camera selection.
      studio.page.dataset.tourStep = String(index + 1)
      $('cut').hidden = !hadTimeline || (mobile() && index < 5)
      target = $(id)
      if (index === 3 && ($('inspector').hidden || !target.getClientRects().length))
        target = $('sceneTab')
      if (index === 4 && hadTimeline && !mobile()) {
        target = $('cutPlay')
      }
      if (!target.getClientRects().length) target = undefined
      let text = description
      if (index === 4 && walking && hadTimeline)
        text = mobile() ? tr('editThePathsOnTheTimeline') : tr('pressPlayToSeeTheActors')
      $('tourTitle').textContent = index === 4 && target === $('cutPlay') ? tr('previewActions') : title
      $('tourText').textContent = text
      $('tourCount').textContent = index + 1 + '/' + steps.length
      $('tourPrev').hidden = index === 0
      $('tourNext').textContent = index === steps.length - 1 ? tr('done') : tr('next')
      $('tourAnnouncement').textContent = tr('stepAnnouncement', {
        step: index + 1,
        total: steps.length,
        title: $('tourTitle').textContent,
        text,
      })
      resize.disconnect()
      if (target) resize.observe(target)
      resize.observe(card)
      card.scrollTop = 0
      position()
      schedule()
    }
    function finish() {
      if (!dialog.open) return
      resize.disconnect()
      studio.cancelFrame(frame)
      $('cut').hidden = !hadTimeline
      studio.body.classList.toggle('foldSide', wasFolded)
      delete studio.page.dataset.tourStep
      dialog.close()
      if (studio.embedded) studio.body.scrollTop = originY
      else window.scrollTo(0, originY)
      try {
        localStorage.setItem(flag, '1')
      } catch {}
    }
    function start() {
      if (dialog.open || studio.root.querySelector('dialog[open]')) return
      if (!$('panel').hidden) $('close').click()
      originY = studio.embedded ? studio.body.scrollTop : window.scrollY
      if (studio.embedded) studio.body.scrollTop = 0
      else window.scrollTo(0, 0)
      hadTimeline = !$('cut').hidden
      if (hadTimeline) pause()
      wasFolded = studio.body.classList.contains('foldSide')
      studio.body.classList.remove('foldSide')
      index = 0
      dialog.showModal()
      render()
      card.focus({ preventScroll: true })
    }
    function next() {
      if (index === steps.length - 1) return finish()
      index++
      render()
    }
    function prev() {
      if (index === 0) return
      index--
      render()
      if (!index) card.focus({ preventScroll: true })
    }
    $('tourSkip').onclick = finish
    $('tourNext').onclick = next
    $('tourPrev').onclick = prev
    dialog.oncancel = (e) => {
      e.preventDefault()
      finish()
    }
    studio.events.addEventListener(
      'keydown',
      (e) => {
        if (!dialog.open) return
        e.stopPropagation()
        if (e.key === 'Escape') {
          e.preventDefault()
          finish()
        } else if (
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          (e.target === card && e.key === 'Enter')
        ) {
          e.preventDefault()
          if (!e.repeat) (e.key === 'ArrowLeft' ? prev : next)()
        }
      },
      true,
    )
    window.addEventListener(
      'resize',
      () => {
        if (dialog.open) render()
      },
      { signal: studio.signal },
    )
    window.addEventListener(
      'scroll',
      () => {
        if (dialog.open) schedule()
      },
      { capture: true, signal: studio.signal },
    )
    $('guide').onclick = start
    $('replayTour').onclick = () => {
      $('shortcuts').close()
      start()
    }
    projectMenu(start)
    if (auto && !isSeen()) studio.frame(() => studio.frame(start))
  }

  return setupTour
}
