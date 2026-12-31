export type Scene = Record<string, unknown>
export type ExportItem = { name: string; blob: Blob }
export type Settings = {
  videoInput?: boolean
  projectId: string
  onboarding?: boolean
  walkingDemo?: boolean
  initialScene?: Scene
  emit?: (type: string, value?: unknown) => boolean
}
declare global {
  interface Window {
    saveMotionScene?: () => void
    __storyboard?: Settings
    getStoryboard?: () => Scene
  }
}
const config = window.__storyboard
const prefix = 'labtool.motion.v1.' + encodeURIComponent(config?.projectId || 'studio') + '.'
const keys = [
  'pose.decor',
  'pose.title',
  'pose.transport',
  'labtool.pose.cameras.v1',
  'labtool.pose.edit.v1',
  'labtool.pose.roster.v1',
  'labtool.pose.routes.v2',
  'labtool.pose.movement.v1',
]
const memory = new Map<string, string>()
let pending = 0
for (const key of keys) {
  try {
    const raw = window.localStorage.getItem(prefix + key)
    if (raw !== null) {
      if (key !== 'pose.title') JSON.parse(raw)
      memory.set(key, raw)
    }
  } catch {}
}
// Fill missing channels without overwriting explicit empty lists or user edits.
if (config?.initialScene)
  for (const key of keys) {
    if (memory.has(key)) continue
    const v = config.initialScene[key]
    if (v !== undefined) {
      const serialized = key === 'pose.title' ? String(v) : JSON.stringify(v)
      memory.set(key, serialized)
      try {
        window.localStorage.setItem(prefix + key, serialized)
      } catch {
        document.getElementById('sceneWarning')?.removeAttribute('hidden')
      }
    }
  }
window.getStoryboard = () =>
  Object.fromEntries([...memory].map(([k, v]) => [k, k === 'pose.title' ? v : JSON.parse(v)]))
export const storage = {
  getItem: (k: string) => memory.get(k) ?? null,
  hydrate: (key: string, value: string) => {
    memory.set(key, value)
  },
  setItem(k: string, v: string) {
    if (memory.get(k) === v) return
    memory.set(k, v)
    clearTimeout(pending)
    pending = window.setTimeout(() => config?.emit?.('change', window.getStoryboard!()), 150)
    try {
      window.localStorage.setItem(prefix + k, v)
    } catch {
      document.getElementById('sceneWarning')?.removeAttribute('hidden')
    }
  },
}
export function deliver(name: string, blob: Blob) {
  if (config?.emit?.('export', { name, blob })) return
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(blob)
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export function ready() {
  config?.emit?.('ready')
}
