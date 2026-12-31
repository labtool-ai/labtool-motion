import template from '../index.html'
import { createStudio, type Mount } from '../editor/studio'
import type { Settings, Scene } from '../editor/bridge'
import { createI18n, type Locale } from '../locales/i18n'
import { loadDemo } from '../editor/demo'

export type Session = {
  getScene: () => Scene | undefined
  dispose: () => void
}
export function mountNative(
  host: HTMLElement,
  config: Settings,
  base: URL,
  locale: Locale,
  mount: Mount,
  failed: (e: unknown) => void,
): Session {
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  const abort = new AbortController()
  const { signal } = abort
  let studio: ReturnType<typeof createStudio> | undefined
  let viewer: ReturnType<typeof import('../editor/viewer.js').mountViewer> | undefined
  const viewport = document.createElement('div')
  const page = document.createElement('motion-page')
  const body = document.createElement('motion-body')
  viewport.className = 'motion-viewport'
  viewport.style.visibility = 'hidden'
  page.lang = locale
  body.className = 'loading'
  page.append(body)
  viewport.append(page)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('embed.css', base).href
  const styles = new Promise<void>((resolve, reject) => {
    link.onload = () => resolve()
    link.onerror = () => reject(Error('Could not load the editor stylesheet'))
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  root.replaceChildren(link, viewport)
  async function boot() {
    const code = import('../editor/viewer.js')
    const [module, i18n] = await Promise.all([code, createI18n(locale), styles])
    if (signal.aborted) return
    const scene =
      config.walkingDemo && !config.initialScene
        ? await loadDemo(base, i18n, signal)
        : config.initialScene
    if (signal.aborted) return
    const session = createStudio(
      { root, page, body, mount },
      { ...config, initialScene: scene },
      base,
      i18n,
    )
    studio = session
    // The shell is the same build-time template as the standalone page.
    // Only escaped strings from the bundled dictionaries enter this markup.
    const markup = template.match(/<body[^>]*>([\s\S]*?)<script type="module"/)?.[1]
    if (!markup) throw Error('Invalid editor template')
    body.innerHTML = markup.replace(/\{\{(\w+)\}\}/g, (_, key) =>
      session.i18n.tr(key).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
    )
    root.getElementById('language')!.hidden = true
    root.querySelector<HTMLAnchorElement>('.creditsLink')!.href = new URL(
      'THIRD_PARTY_NOTICES.txt',
      base,
    ).href
    await session.resources.loadProjectAssets()
    if (signal.aborted) return
    viewer = module.mountViewer(session)
    root.getElementById('boot')!.remove()
    body.classList.remove('loading')
    body.dataset.ready = 'true'
    viewport.style.visibility = ''
    session.bridge.ready()
  }
  function dispose() {
    if (signal.aborted) return
    abort.abort()
    try {
      viewer?.saveScene()
    } finally {
      studio?.dispose()
      link.remove()
      viewport.remove()
      viewer = undefined
      studio = undefined
    }
  }
  boot().catch((e) => {
    if (!signal.aborted) {
      dispose()
      failed(e)
    }
  })
  return {
    dispose,
    getScene() {
      if (!viewer || !studio) return undefined
      viewer.saveScene()
      return studio.bridge.getScene()
    },
  }
}
