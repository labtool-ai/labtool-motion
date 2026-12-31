import en from './en.json'
import zh from './zh-CN.json'
export type Locale = 'en' | 'zh-CN'
export const locale: Locale =
  typeof document !== 'undefined' && document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en'
const messages: Record<string, string> = locale === 'zh-CN' ? zh : en
const rules = new Intl.PluralRules(locale)
export function tr(key: string, vars: Record<string, string | number> = {}) {
  const value = messages[key]
  if (typeof value !== 'string') throw Error('Missing translation: ' + key)
  return value.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''))
}
export function plural(key: string, count: number) {
  return tr(key + (rules.select(count) === 'one' ? 'One' : 'Other'), { count })
}
export function assetLabel(id: string) {
  return Object.hasOwn(messages, id) ? tr(id) : id
}
export function keywords(id: string) {
  const key = 'search_' + id
  return Object.hasOwn(messages, key) ? tr(key) : ''
}
