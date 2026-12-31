import type { Studio } from './studio'
import React, { useEffect, useState, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import icons from './workspace-icons.json'

const icon = (name: keyof typeof icons) => (
  <span className="glyph" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[name] }} />
)
type Option = { value: string; label: string }
type SelectProps = { options: Option[]; value: string; onChange: (v: string) => void; label: string }
export function createControls(studio: Studio) {
  const { tr } = studio.i18n
  function Choice({ options, value, onChange, label }: SelectProps) {
    const [open, show] = useState(false),
      [index, set] = useState(0)
    const ref = useRef<HTMLButtonElement>(null),
      list = useRef<HTMLElement>(null)
    const selected = options.findIndex((o) => o.value === value)
    function close() {
      show(false)
      ref.current?.focus({ preventScroll: true })
    }
    function place() {
      const menu = list.current,
        target = ref.current
      if (!menu || !target) return
      const view = studio.bounds(target),
        rect = target.getBoundingClientRect()
      const r = {
          left: rect.left - view.left,
          top: rect.top - view.top,
          bottom: rect.bottom - view.top,
          width: rect.width,
        },
        innerHeight = view.height,
        innerWidth = view.width,
        above = innerHeight - r.bottom < 180 && r.top > innerHeight - r.bottom
      menu.style.minWidth = Math.max(120, Math.min(innerWidth - 20, r.width)) + 'px'
      menu.style.maxHeight =
        Math.max(70, Math.min(288, (above ? r.top : innerHeight - r.bottom) - 14)) + 'px'
      menu.style.left = Math.max(6, Math.min(r.left, innerWidth - menu.offsetWidth - 7)) + 'px'
      menu.style.top = (above ? r.top - menu.offsetHeight - 5 : r.bottom + 5) + 'px'
    }
    useLayoutEffect(() => {
      if (open) {
        place()
        list.current?.querySelectorAll('button')[index]?.scrollIntoView({ block: 'nearest' })
      }
    }, [open, index])
    useEffect(() => {
      if (!open) return
      const outside = (e: Event) => {
        if (!list.current?.contains(e.target as Node) && !ref.current?.contains(e.target as Node))
          show(false)
      }
      window.addEventListener('resize', place)
      const observer = new ResizeObserver(place)
      observer.observe(studio.page)
      studio.events.addEventListener('scroll', place, true)
      studio.events.addEventListener('pointerdown', outside, true)
      return () => {
        window.removeEventListener('resize', place)
        observer.disconnect()
        studio.events.removeEventListener('scroll', place, true)
        studio.events.removeEventListener('pointerdown', outside, true)
      }
    }, [open])
    const choose = (i: number) => {
      if (options[i]) onChange(options[i].value)
      close()
    }
    return (
      <>
        <button
          ref={ref}
          type="button"
          aria-label={label}
          className="choice"
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={(e) => {
            e.preventDefault()
            set(Math.max(0, selected))
            show(!open)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              show(false)
              return
            }
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Escape', ' '].includes(e.key)) return
            e.preventDefault()
            e.stopPropagation()
            if (e.key === 'Escape') return close()
            if (!open) {
              set(Math.max(0, selected))
              show(true)
              return
            }
            if (e.key === 'Enter' || e.key === ' ') return choose(index)
            set(
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? options.length - 1
                  : (index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length,
            )
          }}
        >
          <span>{options[selected]?.label || tr('select')}</span>
          {icon('ArrowDown01')}
        </button>
        {open &&
          createPortal(
            <section className="choiceMenu" role="listbox" aria-label={label} ref={list}>
              {options.map((item, i) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={i === selected}
                  key={item.value}
                  onMouseMove={() => set(i)}
                  className={i === index ? 'hovered' : ''}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.preventDefault()
                    choose(i)
                  }}
                >
                  <span>{item.label}</span>
                  {i === selected && icon('Tick02')}
                </button>
              ))}
            </section>,
            ref.current?.closest('dialog') || studio.body,
          )}
      </>
    )
  }
  function confirmAction(message: string, onConfirm: () => void) {
    const dialog = document.createElement('dialog')
    dialog.className = 'confirmDialog'
    studio.body.append(dialog)
    const root = studio.mount(dialog)
    root.render(
      <>
        <strong>{message}</strong>
        <p>{tr('thisCannotBeUndone')}</p>
        <section>
          <button onClick={() => dialog.close()}>{tr('cancel')}</button>
          <button
            className="active"
            onClick={() => {
              dialog.close()
              onConfirm()
            }}
          >
            {tr('delete')}
          </button>
        </section>
      </>,
    )
    dialog.onclose = () => {
      root.unmount()
      dialog.remove()
    }
    dialog.showModal()
  }
  function ColorPicker({ target, close }: { target: HTMLInputElement; close: () => void }) {
    const [color, update] = useState(target.value)
    const valid = /^#[a-f\d]{6}$/i.test(color)
    const canvas = useRef<HTMLCanvasElement>(null)
    const [hue, setHue] = useState(20)
    useLayoutEffect(() => {
      const ctx = canvas.current!.getContext('2d')!
      const x = ctx.createLinearGradient(0, 0, 264, 0),
        y = ctx.createLinearGradient(0, 0, 0, 144)
      x.addColorStop(0, '#fff')
      x.addColorStop(1, 'hsl(' + hue + ',100%,50%)')
      y.addColorStop(0, '#0000')
      y.addColorStop(1, 'black')
      for (const g of [x, y]) {
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 264, 144)
      }
    }, [hue])
    function pick(e: React.PointerEvent<HTMLCanvasElement>) {
      const c = e.currentTarget,
        r = c.getBoundingClientRect()
      const pixel = c
        .getContext('2d')!
        .getImageData(
          Math.max(0, Math.min(263, ((e.clientX - r.x) * 264) / r.width)),
          Math.max(0, Math.min(143, ((e.clientY - r.y) * 144) / r.height)),
          1,
          1,
        )
      update('#' + Array.from(pixel.data.subarray(0, 3), (n) => n.toString(16).padStart(2, '0')).join(''))
    }
    return (
      <>
        <strong>{tr('customColor')}</strong>
        <canvas
          ref={canvas}
          width="264"
          height="144"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            pick(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e)
          }}
        />
        <input
          aria-label={tr('hue')}
          className="hue"
          type="range"
          min="0"
          max="360"
          value={hue}
          onChange={(e) => setHue(+e.target.value)}
        />
        <section>
          <b style={{ background: valid ? color : '#fff' }} />
          <input aria-label={tr('hexColor')} value={color} onChange={(e) => update(e.target.value)} />
        </section>
        <section>
          <button onClick={close}>{tr('cancel')}</button>
          <button
            className="active"
            disabled={!valid}
            onClick={() => {
              target.value = color
              target.dispatchEvent(new Event('input', { bubbles: true }))
              close()
            }}
          >
            {tr('apply')}
          </button>
        </section>
      </>
    )
  }
  function setupControls() {
    const refreshers: (() => void)[] = []
    for (const el of studio.root.querySelectorAll('select')) {
      const mount = document.createElement('span')
      mount.className = 'choiceSlot'
      mount.dataset.for = el.id
      el.before(mount)
      el.hidden = true
      const root = studio.mount(mount)
      let last = ''
      const sync = () => {
        const options = Array.from(el.options, (o) => ({ value: o.value, label: o.text }))
        const hash = el.value + JSON.stringify(options)
        if (last === hash) return
        last = hash
        root.render(
          <Choice
            options={options}
            label={el.getAttribute('aria-label') || el.title || el.id}
            value={el.value}
            onChange={(value) => {
              el.value = value
              el.dispatchEvent(new Event('change', { bubbles: true }))
              refreshers.forEach((f) => f())
            }}
          />,
        )
      }
      const observer = new MutationObserver(sync)
      studio.onDispose(() => observer.disconnect())
      observer.observe(el, { childList: true, subtree: true })
      refreshers.push(sync)
      sync()
    }
    for (const target of studio.root.querySelectorAll<HTMLInputElement>('input[type=color]')) {
      const open = document.createElement('button')
      open.className = 'colorPickerButton'
      open.type = 'button'
      open.title = tr('customColor')
      open.innerHTML = '<span>＋</span>'
      target.hidden = true
      target.before(open)
      refreshers.push(() => {
        open.style.background =
          'linear-gradient(135deg,transparent 48%,#fff 49% 52%,transparent 53%),' + target.value
      })
      open.onclick = (e) => {
        e.preventDefault()
        const modal = document.createElement('dialog')
        modal.className = 'colorDialog'
        studio.body.append(modal)
        const root = studio.mount(modal)
        root.render(<ColorPicker target={target} close={() => modal.close()} />)
        modal.onclose = () => {
          root.unmount()
          modal.remove()
          refreshers.forEach((f) => f())
        }
        modal.showModal()
      }
    }
    const sliders = Array.from(studio.root.querySelectorAll<HTMLInputElement>('input[type=range]'))
    let raf = 0
    const sync = () => {
      if (raf) return
      raf = studio.frame(() => {
        raf = 0
        refreshers.forEach((fn) => fn())
        for (const el of sliders) {
          const p = (100 * (+el.value - (+el.min || 0))) / ((+el.max || 100) - (+el.min || 0))
          el.style.setProperty('--progress', p + '%')
        }
      })
    }
    for (const event of ['change', 'input', 'click', 'pointerup', 'keydown'])
      studio.events.addEventListener(event, sync, true)
    sync()
  }

  return { Choice, confirmAction, setupControls }
}
