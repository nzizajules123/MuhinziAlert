/** Light / dark / system theme, remembered on this computer. */
import { useEffect, useState } from 'react'

export type ThemePref = 'light' | 'dark' | 'system'
const KEY = 'muhinzi_admin_theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

export const getThemePref = (): ThemePref => (localStorage.getItem(KEY) as ThemePref) || 'system'

export function applyTheme(pref = getThemePref()) {
  const dark = pref === 'dark' || (pref === 'system' && media().matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c0a09' : '#1f5e24')
}

export function useTheme() {
  const [pref, setPref] = useState<ThemePref>(getThemePref)
  useEffect(() => {
    applyTheme(pref)
    if (pref !== 'system') return
    const m = media()
    const onChange = () => applyTheme('system')
    m.addEventListener('change', onChange)
    return () => m.removeEventListener('change', onChange)
  }, [pref])
  const set = (p: ThemePref) => {
    localStorage.setItem(KEY, p)
    setPref(p)
  }
  return [pref, set] as const
}
