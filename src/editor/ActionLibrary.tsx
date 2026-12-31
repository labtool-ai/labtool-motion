import type { createControls } from './Controls'
import type { Studio } from './studio'
import { librarySource, libraryName, libraryDuration, types } from './motion/catalog'
import React, { useState, useRef, useLayoutEffect } from 'react'

export type Action = {
  type: string
  seconds: number
  source?: string
  frames?: number[][]
  degrees?: number
}
type LibraryProps = {
  labels: Record<string, string>
  replace: boolean
  render: (type: string, playing: boolean, source?: string) => React.ReactNode
  accept: (item: Action) => void
  cancel: () => void
}
const categories = ['movement', 'everyday', 'emotion', 'sports', 'interaction', 'acting'] as const
export function createActionLibrary(studio: Studio, Choice: ReturnType<typeof createControls>['Choice']) {
  const { tr } = studio.i18n
  const { ensureMotion } = studio.resources
  const { presets } = studio.catalog
  const categoryOptions = [
    { label: tr('allTypes'), value: '' },
    ...categories.map((id) => ({ label: tr(id), value: id })),
  ]
  function ActionLibrary({ labels, replace, render, accept, cancel }: LibraryProps) {
    const videoInput = studio.config.videoInput === true
    const [adding, setAdding] = useState(false)
    const dialog = useRef<HTMLDialogElement>(null),
      file = useRef<HTMLInputElement>(null),
      video = useRef<HTMLVideoElement>(null)
    const [picked, pick] = useState<Action | null>(null),
      [hover, setHover] = useState('')
    const [group, setGroup] = useState(''),
      [query, setQuery] = useState('')
    const q = query.trim().toLowerCase()
    const visible = types.filter((type) => {
      const p = presets[type]
      return (
        (!group || p.group === group) &&
        (!q ||
          [type, p.label, p.credit, p.group, p.keywords, libraryName[p.source]]
            .join(' ')
            .toLowerCase()
            .includes(q))
      )
    })
    function clearPick() {
      setHover('')
      pick(null)
      say('')
    }
    const [mode, setMode] = useState<'library' | 'camera' | 'recording' | 'loading'>('library')
    const [notice, say] = useState(''),
      [elapsed, tick] = useState(0)
    const stream = useRef<MediaStream | null>(null),
      recorder = useRef<MediaRecorder | null>(null),
      timer = useRef<number>(0)
    const task = useRef(new AbortController())
    function release() {
      clearInterval(timer.current)
      if (recorder.current) {
        recorder.current.onstop = null
        if (recorder.current.state !== 'inactive') recorder.current.stop()
      }
      recorder.current = null
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
      if (video.current) video.current.srcObject = null
    }
    useLayoutEffect(() => {
      task.current = new AbortController()
      dialog.current!.showModal()
      return () => {
        task.current.abort()
        release()
      }
    }, [])
    async function analyze(blob: Blob, duration = 0) {
      release()
      pick(null)
      setMode('loading')
      say(tr('readingVideo'))
      try {
        const { captureVideo } = await import('./capture')
        const action = await captureVideo(blob, duration, task.current.signal, say, tr)
        pick(action)
        say(`${tr('motionExtracted')} ` + action.seconds.toFixed(1) + ` ${tr('secondsSuffix')}`)
      } catch (err) {
        say(err instanceof Error ? err.message : tr('couldNotReadTheVideo'))
      } finally {
        setMode('library')
      }
    }
    async function camera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        say(tr('useABrowserWithCameraAccess'))
        return
      }
      setMode('camera')
      say(tr('allowCameraAccessToContinue'))
      try {
        const input = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        if (task.current.signal.aborted || !video.current) {
          input.getTracks().forEach((t) => t.stop())
          return
        }
        stream.current = input
        video.current.srcObject = input
        await video.current.play()
        say(tr('keepOnePersonFullyInFrame'))
      } catch {
        release()
        say(tr('cameraUnavailableCheckPermissionsOrChoose'))
        setMode('library')
      }
    }
    function record() {
      if (!stream.current) return
      try {
        const m = new MediaRecorder(stream.current),
          chunks: Blob[] = []
        recorder.current = m
        m.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data)
        }
        const start = performance.now()
        m.onstop = () => {
          if (!task.current.signal.aborted)
            analyze(
              new Blob(chunks, { type: m.mimeType }),
              Math.min(30, (performance.now() - start) / 1000),
            )
        }
        m.start()
        tick(0)
        setMode('recording')
        timer.current = window.setInterval(() => {
          const t = (performance.now() - start) / 1000
          tick(Math.floor(t))
          if (t >= 30 && m.state === 'recording') m.stop()
        }, 250)
      } catch {
        release()
        say(tr('recordingUnavailableChooseAVideoInstead'))
        setMode('library')
      }
    }
    const library = mode === 'library'
    return (
      <dialog id="actionLibrary" aria-labelledby="actionTitle" ref={dialog} onCancel={cancel}>
        <section className="actionHeader">
          <h2 id="actionTitle">{replace ? tr('replaceAction') : tr('addAction')}</h2>
          <button aria-label={tr('close')} onClick={cancel}>
            ×
          </button>
        </section>
        {library && (
          <section className="actionSearch">
            <label>
              <svg
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <circle cx="8.5" cy="8.5" r="6" />
                <path d="m13 13 4.5 4.5" />
              </svg>
              <input
                aria-label={tr('searchActions')}
                value={query}
                placeholder={tr('searchActionsEGWaveOr')}
                onChange={(e) => {
                  setQuery(e.target.value)
                  clearPick()
                }}
              />
              {query && (
                <button
                  aria-label={tr('clearSearch')}
                  onClick={() => {
                    setQuery('')
                    clearPick()
                  }}
                >
                  ×
                </button>
              )}
            </label>
            <Choice
              label={tr('actionType')}
              value={group}
              options={categoryOptions}
              onChange={(v) => {
                setGroup(v)
                clearPick()
              }}
            />
          </section>
        )}
        {library ? (
          <section key={group + q} className="actionGrid">
            {visible.map((type) => (
              <button
                type="button"
                key={type}
                data-action={type}
                title={libraryName[librarySource[type]] + ' · ' + labels[type]}
                disabled={adding}
                aria-label={labels[type]}
                aria-pressed={picked?.type === type}
                onMouseEnter={() => setHover(type)}
                onMouseLeave={() => setHover('')}
                onFocus={() => setHover(type)}
                onBlur={() => setHover('')}
                onClick={() => {
                  say('')
                  pick({
                    type,
                    source: librarySource[type],
                    seconds: libraryDuration[type],
                    ...(type === 'turn' ? { degrees: 145 } : {}),
                  })
                }}
              >
                {render(type, (hover || picked?.type) === type, librarySource[type])}
                <span>
                  {labels[type]}
                  <small>
                    {+libraryDuration[type].toFixed(2)} {tr('secondsSuffix')}
                  </small>
                </span>
              </button>
            ))}
            {!visible.length && (
              <section className="noActions">
                {tr('noMatchingActions')}
                <button
                  onClick={() => {
                    setQuery('')
                    setGroup('')
                    clearPick()
                  }}
                >
                  {tr('showAll')}
                </button>
              </section>
            )}
          </section>
        ) : mode === 'loading' ? (
          <section className="captureStatus" role="status">
            {notice}
          </section>
        ) : (
          <section className="captureStage">
            <video muted autoPlay playsInline ref={video} />
            <p>{notice}</p>
          </section>
        )}
        <input
          ref={file}
          hidden
          type="file"
          accept="video/*"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) analyze(f)
            e.target.value = ''
          }}
        />
        {library && !notice && (
          <p className="sourceNote">
            {picked
              ? libraryName[picked.source!] +
                ' · ' +
                labels[picked.type] +
                (presets[picked.type].group === 'interaction'
                  ? tr('placePropsSeparately')
                  : presets[picked.type].group === 'movement'
                    ? tr('drawAPathForThisAction')
                    : '')
              : '100STYLE · Ian Mason · CC BY 4.0　/　Quaternius · CC0'}
          </p>
        )}
        {library && videoInput && !notice && !picked && <p className="sourceNote">{tr('videoLocal')}</p>}
        {library && notice && <p role="status">{notice}</p>}
        <section className="actionFooter">
          {library ? (
            <>
              {videoInput && (
                <>
                  <button onClick={camera}>{tr('recordMotion')}</button>
                  <button
                    title={tr('extractMotionLocallyFromAVideo')}
                    onClick={() => file.current?.click()}
                  >
                    {tr('importVideo')}
                  </button>
                </>
              )}
              <button
                className="active"
                disabled={!picked || adding}
                onClick={async () => {
                  if (!picked || adding) return
                  setAdding(true)
                  try {
                    if (picked.type !== 'capture') await ensureMotion(picked.type)
                    if (!task.current.signal.aborted) accept(picked)
                  } catch {
                    say(tr('assetError'))
                    setAdding(false)
                  }
                }}
              >
                {adding ? tr('loadMotion') : tr('confirm')}
              </button>
            </>
          ) : mode === 'loading' ? (
            <button onClick={cancel}>{tr('cancel')}</button>
          ) : (
            <>
              <button
                onClick={() => {
                  release()
                  say('')
                  setMode('library')
                }}
              >
                {tr('back')}
              </button>
              {mode === 'camera' ? (
                <button className="active" disabled={!stream.current} onClick={record}>
                  {tr('startRecording')}
                </button>
              ) : (
                <button className="active" onClick={() => recorder.current?.stop()}>
                  {tr('stopRecording')} {elapsed}
                  {tr('secondsSuffix')}
                </button>
              )}
            </>
          )}
        </section>
      </dialog>
    )
  }

  return ActionLibrary
}
