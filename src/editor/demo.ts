import type { I18n } from '../locales/i18n'
import type { Scene } from './bridge'

export async function loadDemo(base: URL, { tr }: I18n, signal?: AbortSignal): Promise<Scene> {
  const response = await fetch(new URL('assets/crossing.json', base), { signal })
  if (!response.ok) throw Error('Could not load example')
  const example = await response.json()
  // Keep the localized default title out of storage until the user edits it.
  delete example['pose.title']
  const camera = example['labtool.pose.cameras.v1'][0]
  camera.name = camera.demoName = tr('twoShot')
  return example
}
