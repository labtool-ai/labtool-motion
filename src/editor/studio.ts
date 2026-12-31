import type { ReactNode } from 'react'
import type { I18n } from '../locales/i18n'
import { createBridge, type Settings } from './bridge'
import { createResources } from './resources'
import { createCatalog } from './motion/catalog'

export type Mount = (element: HTMLElement) => {
  render(node: ReactNode): void
  unmount(): void
}

export interface Surface {
  root: Document | ShadowRoot
  page: HTMLElement
  body: HTMLElement
  mount: Mount
}

// All mutable state, callbacks and browser resources belong to one mounted editor.
export function createStudio(surface: Surface, config: Settings, base: URL, i18n: I18n) {
  const { root, page, body } = surface
  const embedded = root !== document
  const abort = new AbortController()
  const { signal } = abort
  const cleanup: (() => void)[] = []
  const frames = new Set<number>()
  const timers = new Set<number>()
  function onDispose(fn: () => void) {
    if (signal.aborted) fn()
    else cleanup.push(fn)
  }
  function frame(fn: FrameRequestCallback) {
    if (signal.aborted) return 0
    const id = requestAnimationFrame((t) => {
      frames.delete(id)
      if (!signal.aborted) fn(t)
    })
    frames.add(id)
    return id
  }
  function cancelFrame(id: number) {
    cancelAnimationFrame(id)
    frames.delete(id)
  }
  function delay(fn: () => void, ms: number) {
    if (signal.aborted) return 0
    const id = window.setTimeout(() => {
      timers.delete(id)
      if (!signal.aborted) fn()
    }, ms)
    timers.add(id)
    return id
  }
  function cancelDelay(id: number) {
    clearTimeout(id)
    timers.delete(id)
  }
  function dispose() {
    if (signal.aborted) return
    abort.abort()
    frames.forEach(cancelFrame)
    timers.forEach(cancelDelay)
    for (const release of cleanup.reverse()) {
      try {
        release()
      } catch (error) {
        console.error(error)
      }
    }
    cleanup.length = 0
  }
  const events = embedded ? body : document
  const lanes = new EventTarget()
  const bounds = (anchor?: HTMLElement) => {
    if (!embedded || anchor?.closest('dialog:modal')) return new DOMRect(0, 0, innerWidth, innerHeight)
    return page.getBoundingClientRect()
  }
  const bridge = createBridge(config, root, signal)
  if (config.walkingDemo && !bridge.storage.getItem('pose.title')) {
    bridge.storage.hydrate('pose.title', i18n.tr('crossingTitle'))
  }
  const resources = createResources(base, bridge.storage, signal)
  const catalog = createCatalog(i18n)
  if (embedded) {
    // Keep keyboard events inside the focused editor. Blank canvas clicks must
    // focus the workspace too, without stealing focus from text inputs.
    body.tabIndex = -1
    body.addEventListener(
      'pointerdown',
      (e) => {
        const target = e.target
        if (
          target instanceof Element &&
          !target.closest('input,textarea,select,button,a,dialog,[contenteditable]')
        ) {
          body.focus({ preventScroll: true })
        }
      },
      { capture: true, signal },
    )
    root.addEventListener(
      'keydown',
      (e) => {
        if (
          (e as KeyboardEvent).key === 'Escape' &&
          !e.defaultPrevented &&
          !root.querySelector('dialog[open]')
        )
          return
        e.stopPropagation()
      },
      { signal },
    )
    root.addEventListener('keyup', (e) => e.stopPropagation(), { signal })
  }
  return {
    ...surface,
    config,
    base,
    embedded,
    signal,
    events,
    lanes,
    bounds,
    i18n,
    bridge,
    resources,
    catalog,
    frame,
    cancelFrame,
    delay,
    cancelDelay,
    onDispose,
    dispose,
  }
}
export type Studio = ReturnType<typeof createStudio>
