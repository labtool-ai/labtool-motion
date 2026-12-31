import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { LabToolMotion, type MotionHandle, type Locale, type Scene } from '../../src/react'

import languages from '../../src/locales/languages.json'
import labels from './labels.json'
import { ProjectLink } from './ProjectLink'

const params = new URLSearchParams(location.search)
const lang = params.get('lang')
const initial = lang && Object.hasOwn(languages, lang) ? (lang as Locale) : 'en'
const dual = params.has('dual')
const preview = params.has('preview')
const demo = preview || params.has('demo') ? 'crossing' : undefined
function Demo() {
  const [mounted, toggle] = React.useState(true)
  const ref = React.useRef<MotionHandle>(null)
  const [project, setProject] = React.useState('example-a')
  const [locale, setLocale] = React.useState<Locale>(initial)
  const text = labels[locale]
  const [state, report] = React.useState<string | number>('loading')
  React.useEffect(() => {
    document.documentElement.lang = locale
    document.title = 'LabTool Motion · ' + text.example
    const url = new URL(location.href)
    url.searchParams.set('lang', locale)
    history.replaceState(history.state, '', url)
  }, [locale, text])
  const languageMenu = (
    <select
      id="locale"
      aria-label={text.language}
      value={locale}
      onChange={(e) => {
        report('loading')
        setLocale(e.currentTarget.value as Locale)
      }}
    >
      {Object.entries(languages).map(([tag, { name }]) => (
        <option key={tag} value={tag} lang={tag}>
          {name}
        </option>
      ))}
    </select>
  )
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
  const changed = (scene: Scene) => report(Object.keys(scene).length)
  return (
    <main>
      {preview ? (
        <header className="landing">
          <a href={'https://labtool.ai' + text.path} target="_blank" rel="noopener noreferrer">
            <img src="./labtool.svg" alt="LabTool" width="30" height="30" />
            <strong>LabTool Motion</strong>
          </a>
          <p>{text.intro}</p>
          {languageMenu}
          <ProjectLink />
        </header>
      ) : (
        <header>
          <strong>{text.example}</strong>
          <select
            id="example-project"
            aria-label={text.project}
            value={project}
            onChange={(e) => {
              report('loading')
              setProject(e.currentTarget.value)
            }}
          >
            <option value="example-a">{text.project} A</option>
            <option value="example-b">{text.project} B</option>
          </select>
          {languageMenu}
          <button onClick={snapshot}>{text.save}</button>
          <button id="toggle" onClick={() => toggle((v) => !v)}>
            {mounted ? text.unmount : text.mount}
          </button>
          <output>
            {typeof state === 'number'
              ? text.fields + ' · ' + state
              : state === 'ready'
                ? text.ready
                : state === 'error'
                  ? languages[locale].error
                  : languages[locale].loading}
          </output>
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
            onReady={() => report('ready')}
            onChange={changed}
            onError={() => report('error')}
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
