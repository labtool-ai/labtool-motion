import { createRoot } from 'react-dom/client'
import { createStudio } from './editor/studio'
import type { Settings } from './editor/bridge'
import type { Locale } from './locales/i18n'

const params = new URLSearchParams(location.search)
const demo = params.get('demo') === 'crossing'
const locale: Locale = document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en'
const boot = document.getElementById('boot')!
const config: Settings = {
  projectId: params.get('project') || (demo ? 'example-crossing' : 'studio'),
  walkingDemo: demo,
  onboarding: params.get('tour') === '1',
  videoInput: params.get('video') === '1',
}
async function start() {
  const base = new URL('./', document.baseURI)
  if (demo) {
    const { loadDemo } = await import('./editor/demo')
    config.initialScene = await loadDemo(base, locale)
  }
  const session = createStudio(
    { root: document, page: document.documentElement, body: document.body, mount: createRoot },
    config,
    base,
    locale,
  )
  const langButton = document.getElementById('language')!
  langButton.textContent = locale === 'en' ? '简体中文' : 'English'
  langButton.onclick = () => {
    viewer.saveScene()
    const next = new URL(locale === 'en' ? './zh-CN.html' : './index.html', base)
    next.search = location.search
    location.assign(next)
  }
  const [{ mountViewer }] = await Promise.all([
    import('./editor/viewer.js'),
    session.resources.loadProjectAssets(),
  ])
  const viewer = mountViewer(session)
  // Standalone pages retain their console API. React hosts use the component ref.
  Object.assign(window, {
    getStoryboard: session.bridge.getScene,
    saveMotionScene: viewer.saveScene,
    exportModel: viewer.exportModel,
  })
  document.body.classList.remove('loading')
  document.body.dataset.ready = 'true'
  boot.remove()
  session.bridge.ready()
}
start().catch(async (e) => {
  console.error(e)
  const { createI18n } = await import('./locales/i18n')
  const { tr } = createI18n(locale)
  const button = document.createElement('button')
  button.textContent = tr('retry')
  button.onclick = () => location.reload()
  boot.textContent = tr('loadError')
  boot.append(button)
})
