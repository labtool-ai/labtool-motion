import { createI18n, type Locale } from '../locales/i18n'
import type { Scene } from './bridge'

export async function loadDemo(base: URL, locale: Locale, signal?: AbortSignal): Promise<Scene> {
  const response = await fetch(new URL('assets/crossing.json', base), { signal })
  if (!response.ok) throw Error('Could not load example')
  const example = await response.json()
  const { tr } = createI18n(locale)
  example['pose.title'] = tr('crossingTitle')
  example['labtool.pose.cameras.v1'][0].name = tr('twoShot')
  return example
}
