import type { I18n } from '../../locales/i18n'
import manifest from '../../../assets/motions/manifest.json'

type Preset = {
  label: string
  source: string
  duration: number
  group: string
  credit: string
  keywords?: string
  bearing?: number
}
export function createCatalog({ tr, keywords }: I18n) {
  const presets: Record<string, Preset> = Object.fromEntries(
    Object.entries(manifest).map(([id, item]) => [
      id,
      { ...item, label: tr('action_' + id), keywords: keywords(id) },
    ]),
  )
  const moves = Object.fromEntries(Object.entries(presets).map(([id, p]) => [id, p.label]))
  const retired: Record<string, string> = {
    sweep: tr('legSweep'),
    stairs: tr('climbStairs'),
    flip: tr('backflip'),
    crawl: tr('crawl'),
  }
  const motionLabel = (type: string) => moves[type] || `${tr('replaceLabel')} ` + (retired[type] || type)
  return { presets, moves, motionLabel }
}
export const libraryName: Record<string, string> = { '100style': '100STYLE', quaternius: 'Quaternius' }
export const librarySource: Record<string, string> = Object.fromEntries(
  Object.entries(manifest).map(([id, p]) => [id, p.source]),
)
export const libraryDuration: Record<string, number> = Object.fromEntries(
  Object.entries(manifest).map(([id, p]) => [id, p.duration]),
)

export const defaultOrder = [
  'walk',
  'run',
  'turn',
  'wait',
  'wave',
  'sit',
  'standUp',
  'jump',
  'box',
  'dance',
  'phone',
  'talk',
  'backward',
  'stepLeft',
  'stepRight',
  'sprint',
  'proud',
  'strut',
  'tiptoe',
  'walkCall',
  'joy',
  'lookSky',
  'darkWalk',
  'climb',
]
export const types = [...new Set([...defaultOrder, ...Object.keys(manifest)])].filter((k) =>
  Object.hasOwn(manifest, k),
)

// Migrate references only. Old clips keep their duration, path and other fields.
// Unsupported actions retain their identifiers until explicitly replaced.
export function normalizeActions(
  groups: Record<string, Array<{ type: string; source?: string; degrees?: number }>>,
) {
  for (const clips of Object.values(groups)) {
    if (!Array.isArray(clips)) continue
    for (const action of clips) {
      if (!action || typeof action.type !== 'string' || action.type === 'capture') continue
      if (action.type === 'walk') {
        if (action.source === 'confident') action.type = 'proud'
        if (action.source === 'runway') action.type = 'strut'
      }
      if (Object.hasOwn(manifest, action.type)) action.source = librarySource[action.type]
      else delete action.source
      if (action.type === 'turn' && !Number.isFinite(action.degrees)) action.degrees = 90
    }
  }
  return groups
}
