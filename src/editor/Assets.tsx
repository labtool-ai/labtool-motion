import type { Studio } from './studio'
import React, { useState, useRef } from 'react'
import icons from './workspace-icons.json'
const catalog = {
  actors: ['male', 'female', 'broad', 'athletic', 'slim', 'crowd3x3'],
  lights: ['daylight', 'pointLight', 'spotlight'],
  props: [
    'sphere',
    'cube',
    'pyramid',
    'cylinder',
    'ring',
    'cone',
    'roundTable',
    'squareTable',
    'stool',
    'chair',
    'sofa',
    'receptionDesk',
    'barCounter',
    'cabinet',
  ],
  sets: ['studio', 'livingRoom', 'meetingRoom'],
}
type API = {
  add: (kind: string, name: string) => void | Promise<void>
  load: (file: File, background: boolean) => Promise<void>
  clear: () => void
}
export function createAssets(studio: Studio) {
  const { tr, assetLabel } = studio.i18n
  function Assets({ api, modal }: { api: API; modal: HTMLDialogElement }) {
    const [kind, change] = useState<keyof typeof catalog>('actors')
    const [q, search] = useState(''),
      [busy, set] = useState(false),
      [err, error] = useState('')
    const file = useRef<HTMLInputElement>(null),
      background = useRef(false)
    function browse(bg: boolean) {
      background.current = bg
      file.current!.accept = bg ? 'image/jpeg,image/webp,image/png' : '.glb'
      file.current!.click()
    }
    const list = catalog[kind].filter((n) => assetLabel(n).toLowerCase().includes(q.trim().toLowerCase()))
    return (
      <>
        <section className="dialogtop">
          <strong>{tr('addElement')}</strong>
          <button
            onClick={() => modal.close()}
            aria-label={tr('close')}
            dangerouslySetInnerHTML={{ __html: icons.Cancel01 }}
          />
        </section>
        <div className="assetTabs">
          {Object.keys(catalog).map((k) => (
            <button
              className={kind === k ? 'active' : ''}
              key={k}
              onClick={() => {
                change(k as keyof typeof catalog)
                search('')
              }}
            >
              {assetLabel(k)}
            </button>
          ))}
        </div>
        <input
          placeholder={tr('searchThisCategory')}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <section className="assetList">
          {list.map((n) => (
            <button
              key={n}
              disabled={busy}
              onClick={async () => {
                set(true)
                error('')
                try {
                  await api.add(kind, n)
                  modal.close()
                } catch {
                  error(tr('assetError'))
                } finally {
                  set(false)
                }
              }}
            >
              {assetLabel(n)}
            </button>
          ))}
        </section>
        {!list.length && <small>{tr('noMatches')}</small>}
        <div>
          <button disabled={busy} onClick={() => browse(false)}>
            {tr('importGLB')}
          </button>
          <button disabled={busy} onClick={() => browse(true)}>
            {tr('loadPanorama')}
          </button>
          <button onClick={api.clear}>{tr('removePanorama')}</button>
        </div>
        <input
          ref={file}
          type="file"
          hidden
          onChange={async (e) => {
            const f = e.currentTarget.files?.[0]
            if (!f) return
            e.currentTarget.value = ''
            error('')
            set(true)
            try {
              await api.load(f, background.current)
              modal.close()
            } catch {
              error(tr('checkTheImageFormatOrUse'))
            } finally {
              set(false)
            }
          }}
        />
        <small>{err || (busy ? tr('loading') : tr('importsLastForThisSessionUse'))}</small>
      </>
    )
  }
  function mountAssets(api: API) {
    const modal = document.createElement('dialog')
    modal.id = 'assets'
    studio.body.append(modal)
    studio.mount(modal).render(<Assets api={api} modal={modal} />)
    return () => modal.showModal()
  }

  return mountAssets
}
