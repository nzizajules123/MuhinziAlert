/** Shared lists and small helpers (kept out of ui.tsx so fast refresh works). */
import type { Lang, Localized } from './api'
import { CROP_NAMES, LOCALE_TAG } from './i18n'

export const DISTRICTS = [
  'Burera', 'Gakenke', 'Gicumbi', 'Musanze', 'Rulindo',
  'Gasabo', 'Kicukiro', 'Nyarugenge',
  'Gisagara', 'Huye', 'Kamonyi', 'Muhanga', 'Nyamagabe', 'Nyanza', 'Nyaruguru', 'Ruhango',
  'Bugesera', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Nyagatare', 'Rwamagana',
  'Karongi', 'Ngororero', 'Nyabihu', 'Nyamasheke', 'Rubavu', 'Rusizi', 'Rutsiro',
]

export const CROPS = ['maize', 'beans', 'irish_potatoes', 'cassava', 'sorghum', 'rice', 'soybean', 'wheat', 'bananas', 'cabbage']

export const LANG_LABELS: Record<Lang, string> = { en: 'English', rw: 'Kinyarwanda', fr: 'Français' }

export const cropLabel = (c: string, lang: Lang = 'en') =>
  CROP_NAMES[c]?.[lang] || c.replace(/_/g, ' ').replace(/\b\w/g, (x) => x.toUpperCase())

export const formatDate = (iso: string, lang: Lang = 'en') =>
  new Date(iso).toLocaleString(LOCALE_TAG[lang], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Best text for the active admin language, falling back cleanly if empty. */
export const pick = (t: Localized | undefined, lang: Lang = 'en') => (t ? t[lang] || t.en || t.rw || t.fr || '' : '')
