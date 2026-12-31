import { createRoot } from 'react-dom/client'
import { LabToolMotion, type MotionProps } from './react'

/** Standalone browser entry for hosts that do not already own a React root. */
export function mountMotion(element: HTMLElement, props: MotionProps) {
  const root = createRoot(element)
  const base = new URL('../', import.meta.url).href
  root.render(<LabToolMotion editorBase={base} {...props} />)
  return () => root.unmount()
}
