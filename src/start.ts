import { tr, locale } from './locales/i18n'
import type { Settings } from './editor/bridge'
const parentFrame = window.frameElement as (HTMLIFrameElement & { motionConfig?: Settings }) | null
const options = parentFrame?.motionConfig
const params = new URLSearchParams(location.search)
const demo = params.get('demo') === 'crossing'
const boot = document.getElementById('boot')!
async function start() {
  window.__storyboard = options ?? {
    projectId: params.get('project') || (demo ? 'example-crossing' : 'studio'),
    walkingDemo: demo,
    onboarding: params.get('tour') === '1',
    videoInput: params.get('video') === '1',
  }
  if (demo && !options) {
    const response = await fetch(new URL('./assets/crossing.json', document.baseURI))
    if (!response.ok) throw Error('Could not load example')
    const example = await response.json()
    example['pose.title'] = tr('crossingTitle')
    example['labtool.pose.cameras.v1'][0].name = tr('twoShot')
    window.__storyboard.initialScene = example
  }
  const resources = await import('./editor/resources')
  await resources.loadProjectAssets()
  const langButton = document.getElementById('language')!
  if (options) langButton.hidden = true
  langButton.textContent = locale === 'en' ? '简体中文' : 'English'
  langButton.onclick = () => {
    window.saveMotionScene?.()
    const next = new URL(locale === 'en' ? './zh-CN.html' : './index.html', location.href)
    next.search = location.search
    location.assign(next)
  }
  await import('./editor/viewer.js')
  document.body.classList.remove('loading')
  document.body.dataset.ready = 'true'
  boot.remove()
}
start().catch((e) => {
  console.error(e)
  const button = document.createElement('button')
  button.textContent = tr('retry')
  button.onclick = () => location.reload()
  boot.textContent = tr('loadError')
  boot.append(button)
  options?.emit?.('error', e instanceof Error ? e.message : String(e))
})
