import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { LabToolMotion, type MotionHandle, type Locale, type Scene } from '../../src/react'

function Demo() {
  const ref = React.useRef<MotionHandle>(null)
  const [project, setProject] = React.useState('example-a')
  const [locale, setLocale] = React.useState<Locale>('en')
  const [state, report] = React.useState('Loading')
  function snapshot() {
    const scene = ref.current?.getScene()
    if (!scene) return
    const link = document.createElement('a')
    link.download = project + '.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  const changed = (scene: Scene) => report(Object.keys(scene).length + ' scene fields')
  return (
    <main>
      <header>
        <strong>React example</strong>
        <select
          aria-label="Project"
          value={project}
          onChange={(e) => {
            report('Loading')
            setProject(e.currentTarget.value)
          }}
        >
          <option value="example-a">Project A</option>
          <option value="example-b">Project B</option>
        </select>
        <button onClick={() => setLocale((l) => (l === 'en' ? 'zh-CN' : 'en'))}>
          {locale === 'en' ? '中文' : 'English'}
        </button>
        <button onClick={snapshot}>Save JSON</button>
        <output>{state}</output>
      </header>
      <LabToolMotion
        projectId={project}
        locale={locale}
        editorBase="../../studio/"
        ref={ref}
        onReady={() => report('Ready')}
        onChange={changed}
        onError={(e) => report(e.message)}
      />
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Demo />)
