import { createRoot } from 'react-dom/client'
import { createStudio } from './editor/studio'
import type { Settings } from './editor/bridge'
import { createI18n, type Locale } from './locales/i18n'
import languages from './locales/languages.json'

const params = new URLSearchParams(location.search)
const demo = params.get('demo') === 'crossing'
const locale = document.documentElement.lang as Locale
const boot = document.getElementById('boot')!
const config: Settings = {
  projectId: params.get('project') || (demo ? 'example-crossing' : 'studio'),
  walkingDemo: demo,
  onboarding: params.get('tour') === '1',
  videoInput: params.get('video') === '1',
}
async function start() {
  const base = new URL('./', document.baseURI)
  const i18n = await createI18n(locale)
  if (demo) {
    const { loadDemo } = await import('./editor/demo')
    config.initialScene = await loadDemo(base, i18n)
  }
  const session = createStudio(
    { root: document, page: document.documentElement, body: document.body, mount: createRoot },
    config,
    base,
    i18n,
  )
  const langButton = document.getElementById('language')!
  const options = document.createElement('section')
  options.id = 'languages'
  options.hidden = true
  langButton.after(options)
  langButton.textContent = i18n.tr('language') + ' · ' + languages[locale].name
  langButton.setAttribute('aria-controls', options.id)
  langButton.setAttribute('aria-expanded', 'false')
  langButton.onclick = () => {
    options.hidden = !options.hidden
    langButton.setAttribute('aria-expanded', String(!options.hidden))
  }
  for (const [code, { name }] of Object.entries(languages)) {
    const item = document.createElement('button')
    item.textContent = name
    item.lang = code
    item.dataset.locale = code
    item.setAttribute('aria-pressed', String(code === locale))
    item.onclick = () => {
      if (code === locale) return langButton.click()
      viewer.saveScene()
      const next = new URL((code === 'en' ? 'index' : code) + '.html', base)
      next.search = location.search
      next.hash = location.hash
      location.assign(next)
    }
    options.append(item)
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
start().catch((e) => {
  console.error(e)
  const labels = languages[locale] ?? languages.en
  const button = document.createElement('button')
  button.textContent = labels.retry
  button.onclick = () => location.reload()
  boot.textContent = labels.error
  boot.append(button)
})
