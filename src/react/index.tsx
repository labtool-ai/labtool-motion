'use client'
import * as React from 'react'
export type Scene = Record<string, unknown>
export type Locale = 'en' | 'zh-CN'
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
type EditorWindow = Window & { getStoryboard?: () => Scene; saveMotionScene?: () => void }
type EditorFrame = HTMLIFrameElement & { motionConfig?: Record<string, unknown> }

export const LabToolMotion = React.forwardRef<MotionHandle, MotionProps>(
  function LabToolMotion(props, ref) {
    const { projectId, editorBase = '/labtool-motion/', locale = 'en' } = props
    const frame = React.useRef<EditorFrame>(null)
    const latest = React.useRef(props)
    latest.current = props
    const [failure, fail] = React.useState(false)
    React.useImperativeHandle(
      ref,
      () => ({
        getScene: () => {
          const win = frame.current?.contentWindow as EditorWindow | null
          win?.saveMotionScene?.()
          return win?.getStoryboard?.()
        },
      }),
      [],
    )
    React.useEffect(() => {
      const element = frame.current!
      let active = true
      function error(e: Error) {
        if (active) {
          fail(true)
          latest.current.onError?.(e)
        }
      }
      fail(false)
      try {
        const base = new URL(editorBase.replace(/\/?$/, '/'), document.baseURI)
        if (!projectId.trim()) throw Error('A project ID is required')
        if (base.origin !== location.origin || !['http:', 'https:'].includes(base.protocol))
          throw Error('Serve the editor from the same HTTP origin as the host.')
        const config = latest.current
        element.motionConfig = {
          projectId,
          initialScene: config.initialScene,
          onboarding: config.onboarding,
          videoInput: config.videoInput,
          emit(type: string, data: unknown) {
            if (!active) return true
            const callbacks = latest.current
            if (type === 'ready') callbacks.onReady?.()
            if (type === 'change') callbacks.onChange?.(data as Scene)
            if (type === 'error') error(new Error(String(data)))
            if (type === 'export' && callbacks.onExport) {
              callbacks.onExport(data as ExportItem)
              return true
            }
            return false
          },
        }
        element.src = new URL(locale === 'en' ? 'index.html' : 'zh-CN.html', base).href
      } catch (e) {
        error(e as Error)
      }
      return () => {
        active = false
        const win = element.contentWindow as EditorWindow | null
        win?.saveMotionScene?.()
        delete element.motionConfig
      }
    }, [projectId, locale, editorBase, props.videoInput])
    return (
      <>
        {failure && (
          <div role="alert">
            {locale === 'zh-CN' ? '无法打开 LabTool Motion' : 'Could not open LabTool Motion'}
          </div>
        )}
        <iframe
          ref={frame}
          title={props.title ?? 'LabTool Motion'}
          hidden={failure}
          className={props.className}
          style={{
            display: failure ? 'none' : 'block',
            width: '100%',
            height: '100%',
            border: 0,
            ...props.style,
          }}
        />
      </>
    )
  },
)
export default LabToolMotion
