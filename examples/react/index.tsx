import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { LabToolMotion, type MotionHandle, type Locale, type Scene } from '../../src/react'

import { ProjectLink } from './ProjectLink'

const params = new URLSearchParams(location.search)
const dual = params.has('dual')
const preview = params.has('preview')
const demo = preview || params.has('demo') ? 'crossing' : undefined
function Demo() {
  const [mounted, toggle] = React.useState(true)
  const ref = React.useRef<MotionHandle>(null)
  const [project, setProject] = React.useState('example-a')
  const [locale, setLocale] = React.useState<Locale>(params.get('lang') === 'zh-CN' ? 'zh-CN' : 'en')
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
      {preview ? (
        <header className="landing">
          <a
            href={locale === 'en' ? 'https://labtool.ai/' : 'https://labtool.ai/zh/'}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img src="./labtool.svg" alt="LabTool" width="30" height="30" />
            <strong>LabTool Motion</strong>
          </a>
          <p>
            {locale === 'en'
              ? 'Block a scene and rehearse camera moves in 3D.'
              : '用 3D 分镜预演人物走位和运镜。'}
          </p>
          <button type="button" onClick={() => setLocale((l) => (l === 'en' ? 'zh-CN' : 'en'))}>
            {locale === 'en' ? '简体中文' : 'English'}
          </button>
          <ProjectLink />
        </header>
      ) : (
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
          <button id="toggle" onClick={() => toggle((v) => !v)}>
            {mounted ? 'Unmount' : 'Mount'}
          </button>
          <output>{state}</output>
        </header>
      )}
      <div
        style={{
          display: 'grid',
          height: '100%',
          minHeight: 0,
          gridTemplateColumns: dual ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)',
          gridTemplateRows: 'minmax(0,1fr)',
        }}
      >
        {mounted ? (
          <LabToolMotion
            demo={demo}
            projectId={preview ? 'preview' : (demo ? 'demo-' : '') + project}
            locale={locale}
            editorBase="../../studio/"
            ref={ref}
            onReady={() => report('Ready')}
            onChange={changed}
            onError={(e) => report(e.message)}
          />
        ) : (
          <div />
        )}
        {dual && <LabToolMotion projectId="other-instance" locale="zh-CN" editorBase="../../studio/" />}
      </div>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Demo />
  </React.StrictMode>,
)
