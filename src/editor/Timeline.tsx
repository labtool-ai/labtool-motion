import { createActionLibrary } from './ActionLibrary'
import type { createControls } from './Controls'
import type { Studio } from './studio'
import { librarySource, libraryName } from './motion/catalog'
import React, { useState, useRef, useLayoutEffect } from 'react'
import { flushSync } from 'react-dom'

export function createTimeline(studio: Studio, controls: ReturnType<typeof createControls>) {
  const { tr } = studio.i18n
  const { ensureMotion } = studio.resources
  const { moves, motionLabel } = studio.catalog
  const { Choice, confirmAction } = controls
  const ActionLibrary = createActionLibrary(studio, Choice)
  const pans: Record<string, string> = {
    fixed: tr('fixedShot'),
    rear: tr('followFromBehind'),
    side: tr('followFromSide'),
    front: tr('followFromFront'),
    rise: tr('spiralUp'),
    fall: tr('spiralDown'),
    up: tr('tiltUp'),
    down: tr('tiltDown'),
    left: tr('panLeft'),
    right: tr('panRight'),
    lift: tr('pedestalUp'),
    lower: tr('pedestalDown'),
    truckL: tr('truckLeft'),
    truckR: tr('truckRight'),
    in: tr('dollyIn'),
    out: tr('dollyOut'),
    orbit: tr('orbit'),
    sky: tr('aerial'),
    draw: tr('drawnPath'),
  }
  type Kind = 'shot' | 'act' | 'path' | 'camera'
  type Clip = {
    seconds: number
    subject?: string
    alignSubject?: boolean
    source?: string
    blend?: number
    easing?: string
    type?: string
    move?: boolean
    degrees?: number
    i?: number
    points?: number[][]
  }
  type Channel = { kind: Kind; name: string; clips: Clip[]; color: string }
  type Row = { id: string; name: string; channels: Channel[]; keys?: number[] }
  type Pick = { row: Row; ch: Channel; index: number; library?: boolean }
  type Api = {
    pause: () => void
    shotDuration: (i: number) => number
    motionMenu: (r: Row, anchor: HTMLButtonElement) => void
    slide: (row: Row, subset: number[], dx: number, at: number, commit: boolean) => void
    duration: number
    fps: number
    used: boolean
    rows: Row[]
    time: number
    names: string[]
    seek: (n: number) => void
    commit: () => void
    select: (r: Row) => void
    route: (p: Pick, c: Clip) => void
    key: (r: Row, time: number, del: boolean) => void
    thumb: (c: HTMLCanvasElement, i: number) => void
    preview: (c: HTMLCanvasElement, type: string, id: string, at: number, source?: string) => void
    remove: (r: Row) => void
  }
  const round = (v: number, f: number) => Math.max(1, Math.round(v * f)) / f
  const addLabels: Record<Kind, string> = {
    shot: tr('addShot'),
    act: tr('addAction'),
    path: tr('drawPath'),
    camera: tr('addMove'),
  }
  function clipName(api: Api, ch: Channel, item: Clip) {
    if (ch.kind === 'act')
      return item.type === 'capture' ? tr('videoMotion') : motionLabel(item.type || '')
    if (ch.kind === 'shot') return api.names[item.i!] || tr('camera')
    if (ch.kind === 'path') return tr('position')
    return pans[item.type!] || ch.name
  }
  function Editor({
    api,
    p,
    onClose,
    onReplace,
  }: {
    api: Api
    p: Pick
    onClose: () => void
    onReplace: () => void
  }) {
    const { row, ch, index } = p,
      old = ch.clips[index]
    const [item, change] = useState<Clip>(
      old || {
        seconds: ch.kind === 'shot' ? api.shotDuration(0) : ch.kind === 'act' ? 1 : 2,
        type: ch.kind === 'camera' ? 'in' : ch.kind === 'path' ? 'walk' : 'walk',
        degrees: 90,
        points: [],
        i: 0,
      },
    )
    const ref = useRef<HTMLDialogElement>(null)
    useLayoutEffect(() => {
      ref.current!.showModal()
    }, [])
    const kind = item.type || ''
    const source = librarySource[kind]
    const apply = () => {
      const c = {
        ...item,
        seconds:
          old && item.seconds === old.seconds
            ? old.seconds
            : round(Math.max(0.1, Math.min(120, item.seconds)), api.fps),
      }
      if ((ch.kind === 'path' || c.type === 'draw') && !c.points?.length) {
        onClose()
        api.route(p, c)
        return
      }
      if (old && c.seconds !== old.seconds) delete c.alignSubject
      ch.clips[index] = c
      onClose()
      api.commit()
    }
    return (
      <dialog id="seqEdit" ref={ref} onCancel={onClose}>
        <button className="cancelEdit" onClick={onClose}>
          ×
        </button>
        <h2>{tr('clipHeading', { verb: old ? tr('edit') : tr('add'), track: ch.name })}</h2>
        {ch.kind === 'camera' && (
          <section className="options">
            {Object.entries(pans).map(([k, v]) => (
              <button
                key={k}
                className={k === item.type ? 'active' : ''}
                onClick={() =>
                  change({ ...item, type: k, subject: k === item.type ? item.subject : undefined })
                }
              >
                {v}
              </button>
            ))}
          </section>
        )}
        {ch.kind === 'act' && (
          <section className="clipAction">
            {source && <ActionThumb api={api} id={row.id} type={kind} playing source={source} />}
            <section>
              <strong>{clipName(api, ch, item)}</strong>
              <small>
                {source
                  ? libraryName[source]
                  : kind === 'capture'
                    ? tr('importedVideo')
                    : tr('thisActionIsUnavailableItsTiming')}
              </small>
            </section>
            <button onClick={onReplace}>{tr('replaceAction')}</button>
          </section>
        )}
        {ch.kind === 'shot' && (
          <>
            <label>
              {tr('cameraForThisShot')}
              <Choice
                label={tr('cameraForThisShot')}
                value={String(item.i)}
                options={api.names.map((label, i) => ({ label, value: String(i) }))}
                onChange={(v) =>
                  change({ ...item, i: +v, seconds: old ? item.seconds : api.shotDuration(+v) })
                }
              />
            </label>
            <label>
              {tr('transition')}
              <Choice
                label={tr('transition')}
                value={item.move ? '1' : '0'}
                options={[
                  { label: tr('cut'), value: '0' },
                  { label: tr('moveToNextCamera'), value: '1' },
                ]}
                onChange={(v) => change({ ...item, move: v === '1' })}
              />
            </label>
          </>
        )}
        {item.type === 'turn' && (
          <label>
            {tr('turnAngle')}
            <input
              type="number"
              value={item.degrees}
              onChange={(e) =>
                change({ ...item, degrees: Math.max(-360, Math.min(360, +e.target.value)) })
              }
            />
          </label>
        )}
        {ch.kind === 'act' && index > 0 && (
          <label>
            {tr('blendFromPreviousClipS')}
            <input
              type="number"
              min="0"
              max="2"
              step=".05"
              value={item.blend ?? 0.3}
              onChange={(e) => change({ ...item, blend: Math.min(2, Math.max(0, +e.target.value)) })}
            />
            <small>{tr('setTo0ForACut')}</small>
          </label>
        )}
        {(ch.kind === 'path' || ch.kind === 'camera') && (
          <label>
            {tr('easing')}
            <Choice
              label={tr('easing')}
              value={item.easing ?? (ch.kind === 'path' ? 'natural' : 'smooth')}
              options={[
                { label: tr('natural'), value: 'natural' },
                { label: tr('linear'), value: 'linear' },
                { label: tr('easeIn'), value: 'in' },
                { label: tr('easeOut'), value: 'out' },
                { label: tr('easeInAndOut'), value: 'smooth' },
              ]}
              onChange={(easing) => change({ ...item, easing })}
            />
          </label>
        )}
        <label>
          {tr('clipLengthS')}
          <input
            type="number"
            min=".1"
            max="120"
            step=".1"
            value={item.seconds || ''}
            onChange={(e) => change({ ...item, seconds: +e.target.value })}
          />
        </label>
        {(ch.kind === 'path' || item.type === 'draw') && old && (
          <button
            onClick={() => {
              onClose()
              api.route(p, item)
            }}
          >
            {tr('editPathPoints')}
          </button>
        )}
        {ch.kind === 'camera' && <small>{tr('cameraMovesFollowProjectTimeAdd')}</small>}
        <section className="confirmRow">
          {old && (
            <button
              className="removeClip"
              onClick={() => {
                ch.clips.splice(index, 1)
                onClose()
                api.commit()
              }}
            >
              {tr('deleteLabel')}
            </button>
          )}
          <button onClick={onClose}>{tr('cancel')}</button>
          <button className="active" onClick={apply}>
            {tr('confirm')}
          </button>
        </section>
      </dialog>
    )
  }
  function ActionThumb({
    api,
    id,
    type,
    playing,
    source,
  }: {
    api: Api
    id: string
    type: string
    playing: boolean
    source?: string
  }) {
    const ref = useRef<HTMLCanvasElement>(null)
    useLayoutEffect(() => {
      let handle = 0,
        last = -Infinity
      const animate = playing && !matchMedia('(prefers-reduced-motion: reduce)').matches
      let start = performance.now(),
        version = 0
      const tick = (now: number) => {
        if (!ref.current) return
        if (now - last >= 1000 / 24) {
          const still: Record<string, number> = {
            waveWalk: 0.61,
            joy: 3.23,
            lookingBack: 0.08,
            kickWalk: 1.56,
            happyWalk: 0.08,
            punchWalk: 0.79,
            fall: 1.46,
            knock: 0.67,
            slide: 0.91,
            climb: 0.27,
            hook: 0.34,
            wild: 0.27,
            shoot: 0.12,
            backward: 0.26,
            sit: 1.26,
            standUp: 0.5,
            jump: 0.43,
            yes: 1,
            no: 0.56,
            hitChest: 0.11,
            hitHead: 0.13,
            phone: 1.06,
            box: 1.09,
            run: 0.34,
            wave: 0.93,
            turn: 0.77,
            roll: 0.57,
            getUp: 0.6,
            throw: 0.57,
            cast: 2.72,
            repair: 2.5,
            jab: 0.25,
            cross: 0.32,
          }
          const keyframe = still[type] ?? 0.42
          api.preview(ref.current, type, id, animate ? (now - start) / 1000 : keyframe, source)
          last = now
        }
        if (animate) handle = studio.frame(tick)
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          studio.cancelFrame(handle)
          const request = ++version
          if (!entry.isIntersecting) return
          ensureMotion(type)
            .then(() => {
              if (!ref.current || request !== version) return
              ref.current.removeAttribute('aria-label')
              start = performance.now()
              handle = studio.frame(tick)
            })
            .catch(() => {
              const c = ref.current
              if (!c || request !== version) return
              c.setAttribute('aria-label', tr('previewError'))
              const ctx = c.getContext('2d')
              if (ctx) {
                ctx.fillStyle = '#666'
                ctx.font = '15px system-ui'
                ctx.textAlign = 'center'
                ctx.fillText(tr('retry'), c.width / 2, c.height / 2)
              }
            })
        },
        { rootMargin: '60px' },
      )
      observer.observe(ref.current!)
      return () => {
        version++
        observer.disconnect()
        studio.cancelFrame(handle)
      }
    }, [id, type, playing, source])
    return <canvas ref={ref} />
  }
  function Markers({ api, row }: { api: Api; row: Row }) {
    const [chosen, choose] = useState<number[]>([])
    const [delta, shift] = useState(0)
    const group = useRef<HTMLElement>(null)
    const keys = row.keys || []
    const pointer = useRef<{
      id: number
      start: number
      original: number
      subset: number[]
      dx: number
      prior: number
    } | null>(null)
    function finish(cancel: boolean) {
      const drag = pointer.current
      if (!drag) return
      pointer.current = null
      shift(0)
      const d = cancel ? 0 : drag.dx
      const shifted = drag.subset.map((t) => +(t + d).toFixed(9))
      choose(shifted)
      api.slide(row, drag.subset, d, cancel ? drag.prior : drag.original + d, true)
    }
    return (
      <section ref={group} className="barTrack keyStrip">
        {keys.map((t, i) => {
          const selected = chosen.includes(t),
            value = t + (selected ? delta : 0)
          return (
            <button
              key={t}
              aria-pressed={selected}
              aria-label={`${tr('keyframe')} ` + value.toFixed(2) + ` ${tr('secondsSuffix')}`}
              className="diamond"
              style={{ left: 'clamp(10px,' + (value / api.duration) * 100 + '%,calc(100% - 10px))' }}
              title={value.toFixed(2) + ` ${tr('sDragToMoveShiftTo')}`}
              onContextMenu={(e) => {
                e.preventDefault()
                api.key(row, t, true)
                choose([])
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && pointer.current) {
                  finish(true)
                  e.preventDefault()
                  return
                }
                if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
                const step = 1 / api.fps,
                  sign = e.key === 'ArrowRight' ? 1 : -1
                const next = Math.round((t + sign * step) * api.fps) * step
                if (
                  next >= 0 &&
                  next <= api.duration &&
                  next > (keys[i - 1] ?? -1) &&
                  next < (keys[i + 1] ?? Infinity)
                ) {
                  choose([next])
                  api.slide(row, [t], next - t, next, true)
                }
                e.preventDefault()
              }}
              onPointerDown={(e) => {
                if (e.button !== 0 || pointer.current) return
                if (e.shiftKey && selected) {
                  choose(chosen.filter((x) => x !== t))
                  return
                }
                const subset = e.shiftKey
                  ? [...chosen.filter((k) => keys.includes(k)), t]
                  : selected
                    ? chosen.filter((k) => keys.includes(k))
                    : [t]
                choose(subset)
                pointer.current = {
                  id: e.pointerId,
                  start: e.clientX,
                  original: t,
                  subset,
                  dx: 0,
                  prior: api.time,
                }
                e.currentTarget.focus({ preventScroll: true })
                e.currentTarget.setPointerCapture(e.pointerId)
                api.slide(row, subset, 0, t, false)
              }}
              onPointerMove={(e) => {
                const drag = pointer.current
                if (!drag || drag.id !== e.pointerId || !group.current) return
                const target = t + ((e.clientX - drag.start) * api.duration) / group.current.clientWidth
                const fps = api.fps
                let lo = -Infinity,
                  hi = Infinity
                for (const s of drag.subset) {
                  const j = keys.indexOf(s)
                  lo = Math.max(lo, -s)
                  hi = Math.min(hi, api.duration - s)
                  if (j > 0 && !drag.subset.includes(keys[j - 1]))
                    lo = Math.max(lo, keys[j - 1] + 1 / fps - s)
                  if (j < keys.length - 1 && !drag.subset.includes(keys[j + 1]))
                    hi = Math.min(hi, keys[j + 1] - 1 / fps - s)
                }
                const min = Math.ceil((t + lo) * fps - 1e-7),
                  max = Math.floor((t + hi) * fps + 1e-7)
                if (min > max) return
                const dx = Math.max(min, Math.min(max, Math.round(target * fps))) / fps - t
                if (drag.dx === dx) return
                drag.dx = dx
                shift(dx)
                api.slide(row, drag.subset, dx, t + dx, false)
              }}
              onClick={(e) => {
                if (e.detail === 0) api.seek(t)
              }}
              onPointerUp={() => finish(false)}
              onPointerCancel={() => finish(true)}
              onLostPointerCapture={() => finish(true)}
            >
              ◆
            </button>
          )
        })}
      </section>
    )
  }

  function currentClip(ch: Channel, time: number) {
    let end = 0
    const index = ch.clips.findIndex((clip) => (end += clip.seconds) > time)
    return index < 0 ? ch.clips.length - 1 : index
  }
  function Sequence({ api }: { api: Api }) {
    const [closed, fold] = useState<string[]>([]),
      [pinned, pin] = useState<string[]>([]),
      [pick, edit] = useState<Pick | null>(null)
    useLayoutEffect(() => {
      if (pick) api.pause()
    }, [pick])
    const [hot, setHot] = useState('')
    const drag = useRef<{ ch: Channel; index: number } | null>(null)
    const rows = api.rows.filter(
      (r) => !api.used || r.id === 'film' || r.channels.some((c) => c.clips.length) || r.keys?.length,
    )
    const toggle = (a: string[], id: string) =>
      a.includes(id) ? a.filter((x) => x !== id) : a.concat(id)
    const add = (row: Row, ch: Channel, anchor?: HTMLButtonElement) => {
      const p = { row, ch, index: ch.clips.length }
      if (ch.kind === 'camera' && anchor) api.motionMenu(row, anchor)
      else if (ch.kind === 'path') api.route(p, { type: 'walk', seconds: 3, points: [] })
      else if (ch.kind === 'shot' && !api.names.length)
        studio.root.querySelector<HTMLButtonElement>('#saveView')?.click()
      else edit({ ...p, library: ch.kind === 'act' })
    }
    useLayoutEffect(() => {
      const e = (event: Event) => {
        const { id, kind } = (event as CustomEvent).detail
        const row = api.rows.find((r) => r.id === id)
        const ch = row?.channels.find((c) => c.kind === kind)
        if (row && ch) add(row, ch)
      }
      studio.lanes.addEventListener('editLane', e)
      return () => studio.lanes.removeEventListener('editLane', e)
    })
    function channel(r: Row, ch: Channel) {
      let start = 0
      const shot = ch.kind === 'shot'
      const label = addLabels[ch.kind]
      const drop = (e: React.DragEvent, index: number) => {
        e.preventDefault()
        e.stopPropagation()
        const s = e.dataTransfer.getData('text/plain')
        if (shot && /^shot:\d+$/.test(s) && +s.slice(5) < api.names.length) {
          ch.clips.splice(index, 0, { i: +s.slice(5), seconds: api.shotDuration(+s.slice(5)) })
          api.commit()
        } else if (drag.current?.ch === ch) {
          const old = drag.current.index
          ch.clips.splice(index, 0, ch.clips.splice(old, 1)[0])
          api.commit()
        }
        drag.current = null
      }
      return (
        <section className="tr" key={ch.kind}>
          <section className="leftTrack">
            <b>{ch.name}</b>
            {ch.kind === 'act' && ch.clips.length > 0 && (
              <button
                onClick={() => edit({ row: r, ch, library: true, index: currentClip(ch, api.time) })}
              >
                {tr('replace')}
              </button>
            )}
            <button title={label} aria-label={label} onClick={(e) => add(r, ch, e.currentTarget)}>
              ＋
            </button>
            {ch.clips.length > 0 && (
              <button
                title={tr('clearTrack')}
                onClick={() => {
                  confirmAction(tr('clearAllClipsOnThisTrack'), () => {
                    ch.clips.splice(0)
                    api.commit()
                  })
                }}
              >
                {tr('clear')}
              </button>
            )}
          </section>
          <section
            className="barTrack"
            id={shot ? 'strip' : undefined}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => drop(e, ch.clips.length)}
          >
            {ch.clips.map((item, k) => {
              const t = start
              start += item.seconds
              const name = clipName(api, ch, item)
              const blend =
                ch.kind === 'act' && k > 0
                  ? Math.min(item.blend ?? 0.3, item.seconds, ch.clips[k - 1].seconds)
                  : 0
              return (
                <button
                  className="block"
                  draggable
                  key={k}
                  data-start={t}
                  data-end={start}
                  style={
                    {
                      width: (item.seconds / api.duration) * 100 + '%',
                      '--shade': ch.color,
                    } as React.CSSProperties
                  }
                  title={
                    name +
                    (ch.kind === 'act' && libraryName[item.source || '']
                      ? ' · ' + libraryName[item.source!]
                      : '') +
                    ` ${tr('clickToEdit')}`
                  }
                  onClick={() => edit({ row: r, ch, index: k })}
                  onDragStart={(e) => {
                    drag.current = { ch, index: k }
                    e.dataTransfer.setData('text/plain', 'block')
                  }}
                  onDrop={(e) => drop(e, k)}
                >
                  {blend > 0 && (
                    <em
                      className="blendZone"
                      style={{ width: (blend / item.seconds) * 100 + '%' }}
                      title={`${tr('blend')} ` + blend + ` ${tr('secondsSuffix')}`}
                    />
                  )}
                  {shot && (
                    <canvas
                      ref={(c) => {
                        if (c) api.thumb(c, item.i!)
                      }}
                    />
                  )}
                  <span>{name}</span>
                  <small>
                    {+item.seconds.toFixed(2)}
                    {tr('secondsSuffix')}
                  </small>
                  <i
                    title={tr('dragToTrim')}
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      const handle = e.currentTarget,
                        block = handle.parentElement!,
                        x = e.clientX,
                        w = block.parentElement!.clientWidth,
                        d = item.seconds
                      block.draggable = false
                      handle.setPointerCapture(e.pointerId)
                      handle.onpointermove = (ev) => {
                        delete item.alignSubject
                        item.seconds = round(
                          Math.max(0.1, Math.min(120, d + ((ev.clientX - x) * api.duration) / w)),
                          api.fps,
                        )
                        block.style.width = (item.seconds / api.duration) * 100 + '%'
                        block.querySelector('small')!.textContent =
                          item.seconds.toFixed(2) + tr('secondsSuffix')
                      }
                      handle.onlostpointercapture = () => {
                        block.draggable = true
                        handle.onpointermove = null
                        api.commit()
                      }
                    }}
                  />
                </button>
              )
            })}
            {start + 0.15 < api.duration && (
              <span
                className="addSlot"
                style={{ '--from': (start / api.duration) * 100 + '%' } as React.CSSProperties}
              >
                <button
                  className="addBlock"
                  title={label}
                  aria-label={label}
                  onClick={(e) => add(r, ch, e.currentTarget)}
                >
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
                    <path
                      d="M1 6h10M6 1v10"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                    />
                  </svg>
                  {!ch.clips.length && <span>{label}</span>}
                </button>
              </span>
            )}
          </section>
        </section>
      )
    }
    return (
      <>
        {rows
          .sort((a, b) =>
            a.id === 'film'
              ? -1
              : b.id === 'film'
                ? 1
                : Number(pinned.includes(b.id)) - Number(pinned.includes(a.id)),
          )
          .map((r) => (
            <section
              key={r.id}
              className={r.id === 'film' ? 'filmRow' : 'trackGroup' + (hot === r.id ? ' hot' : '')}
            >
              {r.id !== 'film' && (
                <section className="tr">
                  <section className="leftTrack">
                    <button title={tr('expandOrCollapse')} onClick={() => fold(toggle(closed, r.id))}>
                      {closed.includes(r.id) ? '›' : '⌄'}
                    </button>
                    <b
                      title={r.name}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        setHot(r.id)
                        api.select(r)
                      }}
                    >
                      {r.name}
                    </b>
                    {r.keys && (
                      <button
                        title={tr('insertCameraKeyframe')}
                        onClick={() => api.key(r, api.time, false)}
                      >
                        ＋◆
                      </button>
                    )}
                    <button
                      className={pinned.includes(r.id) ? 'pinOn' : ''}
                      title={tr('pin')}
                      onClick={() => pin(toggle(pinned, r.id))}
                    >
                      ↑
                    </button>
                    <button title={tr('deleteElement')} onClick={() => api.remove(r)}>
                      ×
                    </button>
                  </section>
                  <Markers row={r} api={api} />
                </section>
              )}
              {!closed.includes(r.id) && r.channels.map((ch) => channel(r, ch))}
            </section>
          ))}
        {pick &&
          (pick.library ? (
            <ActionLibrary
              labels={moves}
              replace={!!pick.ch.clips[pick.index]}
              render={(type, playing, source) => (
                <ActionThumb api={api} id={pick.row.id} type={type} playing={playing} source={source} />
              )}
              accept={(item) => {
                const old = pick.ch.clips[pick.index]
                pick.ch.clips[pick.index] = {
                  ...item,
                  seconds:
                    item.type === 'capture'
                      ? round(item.seconds, api.fps)
                      : (old?.seconds ?? item.seconds),
                  blend: old?.blend,
                }
                edit(null)
                api.commit()
              }}
              cancel={() => edit(null)}
            />
          ) : (
            <Editor
              p={pick}
              api={api}
              onClose={() => edit(null)}
              onReplace={() => edit({ ...pick, library: true })}
            />
          ))}
      </>
    )
  }
  function mountTimeline(el: HTMLElement) {
    const root = studio.mount(el)
    return (api: Api) => flushSync(() => root.render(<Sequence api={api} />))
  }

  return { pans, mountTimeline }
}
