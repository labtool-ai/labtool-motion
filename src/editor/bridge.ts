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
export function createBridge(config: Settings, root: Document | ShadowRoot, signal: AbortSignal) {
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
  const urls = new Set<string>()
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(pending)
      for (const url of urls) URL.revokeObjectURL(url)
      urls.clear()
    },
    { once: true },
  )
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
          root.getElementById('sceneWarning')?.removeAttribute('hidden')
        }
      }
    }
  const getScene = (): Scene =>
    Object.fromEntries([...memory].map(([k, v]) => [k, k === 'pose.title' ? v : JSON.parse(v)]))
  const storage = {
    getItem: (k: string) => memory.get(k) ?? null,
    hydrate: (key: string, value: string) => {
      memory.set(key, value)
    },
    setItem(k: string, v: string) {
      if (signal.aborted || memory.get(k) === v) return
      memory.set(k, v)
      clearTimeout(pending)
      pending = window.setTimeout(() => config?.emit?.('change', getScene()), 150)
      try {
        window.localStorage.setItem(prefix + k, v)
      } catch {
        root.getElementById('sceneWarning')?.removeAttribute('hidden')
      }
    },
  }
  function deliver(name: string, blob: Blob) {
    if (signal.aborted) return
    if (config?.emit?.('export', { name, blob })) return
    const a = document.createElement('a')
    a.download = name
    a.href = URL.createObjectURL(blob)
    const url = a.href
    urls.add(url)
    a.click()
    const timer = window.setTimeout(() => {
      urls.delete(url)
      URL.revokeObjectURL(url)
      signal.removeEventListener('abort', cancel)
    }, 60000)
    const cancel = () => clearTimeout(timer)
    signal.addEventListener('abort', cancel, { once: true })
  }
  return { storage, deliver, getScene, ready: () => config.emit?.('ready') }
}
export type Bridge = ReturnType<typeof createBridge>
