'use client'
import * as React from 'react'
import { createPortal } from 'react-dom'
import languages from '../locales/languages.json'
import type { Session } from './mount'
import type { Mount } from '../editor/studio'
export type Scene = Record<string, unknown>
export type Locale = 'en' | 'zh-CN' | 'zh-Hant' | 'ja' | 'ko'
export interface ExportItem {
  name: string
  blob: Blob
}
export interface MotionHandle {
  getScene(): Scene | undefined
}
export interface MotionProps {
  projectId: string
  /** Folder containing the same-origin editor distribution, with or without a trailing slash. */
  editorBase?: string
  locale?: Locale
  /** A trusted scene snapshot. A saved project takes precedence when present. */
  initialScene?: Scene
  /** Seed a new project with the two-actor crossing scene. */
  demo?: 'crossing'
  onboarding?: boolean
  /** Opt in to network-based model loading on first video use. */
  videoInput?: boolean
  onChange?: (scene: Scene) => void
  onExport?: (item: ExportItem) => void
  onReady?: () => void
  onError?: (error: Error) => void
  className?: string
  style?: React.CSSProperties
  title?: string
}
// Portal targets are inside the editor shadow tree. Keeping them in the host
// React tree preserves the host's React version, context and unmount lifecycle.
function createPortals() {
  let id = 0
  const panels = new Map<number, React.ReactPortal>()
  let snapshot: React.ReactPortal[] = []
  const listeners = new Set<() => void>()
  function notify() {
    snapshot = Array.from(panels.values())
    for (const update of listeners) update()
  }
  const mount: Mount = (el) => {
    const key = ++id
    let open = true
    return {
      render(node) {
        if (!open) return
        panels.set(key, createPortal(node, el, key))
        notify()
      },
      unmount() {
        open = false
        if (panels.delete(key)) notify()
      },
    }
  }
  return {
    mount,
    read: () => snapshot,
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}
function Panels({ store }: { store: ReturnType<typeof createPortals> }) {
  return React.useSyncExternalStore(store.subscribe, store.read, store.read)
}
export const LabToolMotion: React.ForwardRefExoticComponent<
  MotionProps & React.RefAttributes<MotionHandle>
> = React.forwardRef<MotionHandle, MotionProps>(function LabToolMotion(props, ref) {
  const { projectId, editorBase = '/labtool-motion/', locale = 'en', videoInput, demo } = props
  const labels = languages[locale] ?? languages.en
  const host = React.useRef<HTMLDivElement>(null)
  const latest = React.useRef(props)
  React.useEffect(() => {
    latest.current = props
  })
  const active = React.useRef<Session | undefined>(undefined)
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0)
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading')
  const [panels, setPanels] = React.useState<ReturnType<typeof createPortals>>()
  React.useImperativeHandle(ref, () => ({ getScene: () => active.current?.getScene() }), [])
  React.useEffect(() => {
    const el = host.current!
    let live = true
    const store = createPortals()
    setPanels(store)
    setState('loading')
    function fail(value: unknown) {
      if (!live) return
      setState('error')
      latest.current.onError?.(value instanceof Error ? value : new Error(String(value)))
    }
    async function load() {
      const base = new URL(editorBase.replace(/\/?$/, '/'), document.baseURI)
      if (!projectId.trim()) throw Error('A project ID is required')
      if (base.origin !== location.origin || !['http:', 'https:'].includes(base.protocol))
        throw Error('Serve the editor assets from the same HTTP origin as the host.')
      const { mountNative } = await import('./mount')
      if (!live) return
      active.current = mountNative(
        el,
        {
          projectId,
          videoInput,
          walkingDemo: demo === 'crossing',
          initialScene: latest.current.initialScene,
          onboarding: latest.current.onboarding,
          emit(type, value) {
            if (!live) return true
            const callbacks = latest.current
            if (type === 'ready') {
              setState('ready')
              callbacks.onReady?.()
            }
            if (type === 'error') fail(value)
            if (type === 'change') callbacks.onChange?.(value as Scene)
            if (type === 'export' && callbacks.onExport) {
              callbacks.onExport(value as ExportItem)
              return true
            }
            return false
          },
        },
        base,
        locale,
        store.mount,
        fail,
      )
    }
    load().catch(fail)
    return () => {
      live = false
      active.current?.dispose()
      active.current = undefined
    }
  }, [projectId, locale, editorBase, videoInput, demo, attempt])
  return (
    <div
      className={props.className}
      data-labtool-motion=""
      data-state={state}
      lang={locale}
      role="region"
      aria-label={props.title ?? 'LabTool Motion'}
      style={{
        position: 'relative',
        isolation: 'isolate',
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        ...props.style,
      }}
    >
      <div ref={host} data-motion-host="" style={{ width: '100%', height: '100%' }} />
      {panels && <Panels store={panels} />}
      {state !== 'ready' && (
        <div
          role={state === 'error' ? 'alert' : 'status'}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            justifyItems: 'center',
            gap: 14,
            background: '#f5f5f5',
            color: '#555',
            font: '14px system-ui',
          }}
        >
          {state === 'error' ? (
            <>
              {labels.error}
              <button
                type="button"
                style={{
                  padding: '8px 18px',
                  border: 0,
                  borderRadius: 24,
                  background: '#191919',
                  color: 'white',
                  cursor: 'pointer',
                }}
                onClick={retry}
              >
                {labels.retry}
              </button>
            </>
          ) : (
            labels.loading
          )}
        </div>
      )}
    </div>
  )
})
export default LabToolMotion
