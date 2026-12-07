import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { preferenceKey, readPreference } from '../workspace/preferences.js'
import enUS from './locales/en-US.json' with { type: 'json' }
import zhCN from './locales/zh-CN.json' with { type: 'json' }

export const languageOptions = [
  { value: 'zh-CN', label: '简体中文', shortLabel: '中文' },
  { value: 'en-US', label: 'English', shortLabel: 'EN' },
]
const fallbackLanguage = 'zh-CN'
const supportedLngs = languageOptions.map(({ value }) => value)

export function initialLanguage(preference, browserLanguages) {
  if (supportedLngs.includes(preference)) return preference
  for (const language of browserLanguages) {
    const base = language.split('-')[0].toLowerCase()
    const supported = supportedLngs.find((locale) => locale.startsWith(base + '-'))
    if (supported) return supported
  }
  return fallbackLanguage
}

const i18n = createInstance()
const browserLanguages = globalThis.navigator?.languages ?? []
void i18n.use(initReactI18next).init({
  lng: initialLanguage(readPreference('language', null), browserLanguages),
  supportedLngs,
  fallbackLng: fallbackLanguage,
  load: 'currentOnly',
  initAsync: false,
  resources: { 'zh-CN': { translation: zhCN }, 'en-US': { translation: enUS } },
  interpolation: { escapeValue: false }, // React escapes text and attribute values.
})

function setDocumentLanguage(language) {
  if (globalThis.document) document.documentElement.lang = language
}

setDocumentLanguage(i18n.resolvedLanguage)
i18n.on('languageChanged', (language) => {
  setDocumentLanguage(language)
  try { localStorage.setItem(preferenceKey('language'), JSON.stringify(language)) } catch { /* Per-tab state still works. */ }
})

export default i18n
