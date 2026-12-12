/** Dashboard frame: sidebar (collapsible on desktop, slide-in on phones), top bar, page header. */
import {
  ChevronsLeft,
  ChevronsRight,
  Globe,
  Languages,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Plus,
  Sprout,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { API_URL, type Lang } from './api'
import { InstallApkButton } from './ApkInstallToast'
import { at, LOCALE_TAG, useAdminLang } from './i18n'
import { useTheme, type ThemePref } from './theme'

export interface NavItem {
  id: string
  label: string
  icon: LucideIcon
  group: string
  count?: number
}

const COLLAPSE_KEY = 'muhinzi_admin_sidebar_collapsed'

/** Is the backend answering? Checked every minute. */
function useServerStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking')
  useEffect(() => {
    let active = true
    const check = () =>
      fetch(`${API_URL}/health`, { cache: 'no-store' })
        .then((r) => active && setStatus(r.ok ? 'online' : 'offline'))
        .catch(() => active && setStatus('offline'))
    check()
    const id = setInterval(check, 60000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [])
  return status
}

const LANG_OPTIONS: { value: Lang; short: string; label: string }[] = [
  { value: 'en', short: 'EN', label: 'English' },
  { value: 'rw', short: 'RW', label: 'Kinyarwanda' },
  { value: 'fr', short: 'FR', label: 'Français' },
]

function LangSwitch({ collapsed }: { collapsed: boolean }) {
  const [lang, setLang] = useAdminLang()
  const txt = at(lang)
  if (collapsed) {
    const next = LANG_OPTIONS[(LANG_OPTIONS.findIndex((o) => o.value === lang) + 1) % LANG_OPTIONS.length]
    return (
      <button
        type="button"
        onClick={() => setLang(next.value)}
        title={`${txt.languageLabel}: ${lang.toUpperCase()} → ${next.label}`}
        className="grid size-10 place-items-center rounded-xl text-xs font-extrabold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-white/5">
        {lang.toUpperCase()}
      </button>
    )
  }
  return (
    <div role="radiogroup" aria-label={txt.languageLabel} className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-white/5">
      {LANG_OPTIONS.map((o) => {
        const on = lang === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.label}
            onClick={() => setLang(o.value)}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${on ? 'bg-white text-brand-700 shadow-sm dark:bg-stone-700 dark:text-brand-200' : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'}`}>
            <Languages size={12} className="hidden sm:inline" />
            <span>{o.short}</span>
          </button>
        )
      })}
    </div>
  )
}

function ThemeSwitch({ collapsed }: { collapsed: boolean }) {
  const [pref, setPref] = useTheme()
  const [lang] = useAdminLang()
  const txt = at(lang)
  const options: { value: ThemePref; icon: LucideIcon; label: string }[] = [
    { value: 'light', icon: Sun, label: txt.themeLight },
    { value: 'dark', icon: Moon, label: txt.themeDark },
    { value: 'system', icon: Monitor, label: txt.themeSystem },
  ]
  if (collapsed) {
    const next = options[(options.findIndex((o) => o.value === pref) + 1) % options.length]
    const Current = options.find((o) => o.value === pref)!.icon
    return (
      <button onClick={() => setPref(next.value)} title={`Theme: ${pref} (switch to ${next.label})`} className="grid size-10 place-items-center rounded-xl text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-white/5">
        <Current size={17} />
      </button>
    )
  }
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-white/5">
      {options.map((o) => {
        const Icon = o.icon
        const on = pref === o.value
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            title={o.label}
            onClick={() => setPref(o.value)}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${on ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white' : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'}`}>
            <Icon size={14} />
            <span className="sr-only sm:not-sr-only">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function SidebarContent({
  items,
  page,
  collapsed,
  onNavigate,
  onSignOut,
  onToggleCollapse,
}: {
  items: NavItem[]
  page: string
  collapsed: boolean
  onNavigate: () => void
  onSignOut: () => void
  onToggleCollapse?: () => void
}) {
  const status = useServerStatus()
  const [lang] = useAdminLang()
  const txt = at(lang)
  const groups = [...new Set(items.map((i) => i.group))]
  const host = API_URL.replace(/^https?:\/\//, '')

  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className={`flex items-center gap-3 ${collapsed ? 'justify-center px-0' : 'px-2'}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-900/20">
          <Sprout size={20} />
        </span>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-[15px] font-extrabold tracking-tight">MuhinziAlert</div>
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">{txt.consoleLabel}</div>
          </div>
        )}
      </div>

      {/* Quick action */}
      <a
        href="#/admin/announcements"
        onClick={onNavigate}
        title={txt.newAnnouncement}
        className={`mt-6 flex items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 ${collapsed ? 'size-10 self-center' : 'px-3 py-2.5'}`}>
        <Plus size={17} />
        {!collapsed && txt.newAnnouncement}
      </a>

      {/* Navigation */}
      <nav className="mt-6 flex-1 space-y-6 overflow-y-auto" aria-label="Main">
        {groups.map((group) => (
          <div key={group}>
            {!collapsed ? (
              <p className="mb-2 px-3 text-[11px] font-bold tracking-wider text-stone-400 uppercase dark:text-stone-500">{group}</p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-stone-200 dark:bg-white/10" />
            )}
            <ul className="space-y-1">
              {items
                .filter((i) => i.group === group)
                .map((item) => {
                  const Icon = item.icon
                  const on = item.id === page
                  return (
                    <li key={item.id}>
                      <a
                        href={`#/admin/${item.id}`}
                        onClick={onNavigate}
                        title={collapsed ? item.label : undefined}
                        aria-current={on ? 'page' : undefined}
                        className={`group relative flex items-center gap-3 rounded-xl text-sm font-semibold transition ${collapsed ? 'mx-auto size-10 justify-center' : 'px-3 py-2.5'} ${on ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-stone-100'}`}>
                        {on && !collapsed && <span className="absolute top-2 bottom-2 -left-4 w-1 rounded-r-full bg-brand-600 dark:bg-brand-300" />}
                        <Icon size={18} className={on ? '' : 'text-stone-400 group-hover:text-stone-600 dark:text-stone-500 dark:group-hover:text-stone-300'} />
                        {!collapsed && <span className="flex-1">{item.label}</span>}
                        {!!item.count &&
                          (collapsed ? (
                            <span className="absolute top-1 right-1 size-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-stone-900" aria-label={`${item.count} new`} />
                          ) : (
                            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] leading-none font-bold text-white tabular-nums">{item.count}</span>
                          ))}
                      </a>
                    </li>
                  )
                })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-4 space-y-3 border-t border-stone-200/80 pt-4 dark:border-white/[0.07]">
        {!collapsed ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-stone-50 px-3 py-2.5 ring-1 ring-stone-200/70 dark:bg-white/[0.03] dark:ring-white/[0.06]">
            <span className="relative flex size-2.5">
              {status === 'online' && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
              <span className={`relative inline-flex size-2.5 rounded-full ${status === 'online' ? 'bg-emerald-500' : status === 'offline' ? 'bg-rose-500' : 'bg-stone-400'}`} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold">{status === 'online' ? txt.serverOnline : status === 'offline' ? txt.serverOffline : txt.checkingServer}</p>
              <p className="truncate text-[11px] text-stone-500" title={API_URL}>
                {host}
              </p>
            </div>
          </div>
        ) : (
          <span className={`mx-auto block size-2.5 rounded-full ${status === 'online' ? 'bg-emerald-500' : status === 'offline' ? 'bg-rose-500' : 'bg-stone-400'}`} title={`Server ${status}`} />
        )}

        <div className={collapsed ? 'flex justify-center' : ''}>
          <LangSwitch collapsed={collapsed} />
        </div>

        <div className={collapsed ? 'flex justify-center' : ''}>
          <ThemeSwitch collapsed={collapsed} />
        </div>

        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <a
            href="#/"
            title={txt.website}
            className={`flex items-center gap-2.5 rounded-xl text-sm font-semibold text-stone-600 transition hover:bg-brand-50 hover:text-brand-700 dark:text-stone-400 dark:hover:bg-brand-900/40 dark:hover:text-brand-200 ${collapsed ? 'size-10 justify-center' : 'px-3 py-2'}`}>
            <Globe size={17} />
            {!collapsed && txt.website}
          </a>
          <button
            onClick={onSignOut}
            title={txt.signOut}
            className={`flex items-center gap-2.5 rounded-xl text-sm font-semibold text-stone-600 transition hover:bg-rose-50 hover:text-rose-700 dark:text-stone-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 ${collapsed ? 'size-10 justify-center' : 'flex-1 px-3 py-2'}`}>
            <LogOut size={17} />
            {!collapsed && txt.signOut}
          </button>
          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="grid size-9 place-items-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-white/5 dark:hover:text-stone-200">
              {collapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function Shell({
  items,
  page,
  title,
  subtitle,
  onSignOut,
  children,
}: {
  items: NavItem[]
  page: string
  title: string
  subtitle: string
  onSignOut: () => void
  children: ReactNode
}) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [lang, setLang] = useAdminLang()
  const txt = at(lang)
  const [nowDate] = useState(() => new Date())
  const today = nowDate.toLocaleDateString(LOCALE_TAG[lang], { weekday: 'long', day: 'numeric', month: 'long' })
  const group = items.find((i) => i.id === page)?.group

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const toggleCollapse = () => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '0' : '1')
    setCollapsed(!collapsed)
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-stone-200/80 bg-white px-4 py-5 transition-[width] duration-200 lg:block dark:border-white/[0.07] dark:bg-stone-900/70 dark:backdrop-blur ${collapsed ? 'w-[76px] px-3' : 'w-64'}`}>
        <SidebarContent items={items} page={page} collapsed={collapsed} onNavigate={() => undefined} onSignOut={onSignOut} onToggleCollapse={toggleCollapse} />
      </aside>

      {/* Phone / tablet: top bar + slide-in menu */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-stone-200/80 bg-white/85 px-4 py-3 backdrop-blur lg:hidden dark:border-white/[0.07] dark:bg-stone-900/85">
        <button onClick={() => setDrawerOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-xl text-stone-600 ring-1 ring-stone-200 dark:text-stone-300 dark:ring-white/10">
          <Menu size={19} />
        </button>
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
          <Sprout size={16} />
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{title}</span>
        <div className="flex items-center gap-1 rounded-full bg-stone-100 p-0.5 text-[11px] font-bold dark:bg-white/10">
          {LANG_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => setLang(o.value)}
              className={`rounded-full px-2 py-1 transition ${lang === o.value ? 'bg-brand-600 text-white' : 'text-stone-600 dark:text-stone-300'}`}>
              {o.short}
            </button>
          ))}
        </div>
        <InstallApkButton compact />
      </div>
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-stone-950/40 backdrop-blur-sm" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white px-4 py-5 shadow-2xl dark:bg-stone-900">
            <button onClick={() => setDrawerOpen(false)} aria-label="Close menu" className="absolute top-5 right-4 grid size-9 place-items-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <SidebarContent items={items} page={page} collapsed={false} onNavigate={() => setDrawerOpen(false)} onSignOut={onSignOut} />
          </aside>
        </div>
      )}

      {/* Page */}
      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-stone-400">
                <span>{txt.dashboard}</span>
                <span>/</span>
                <span>{group}</span>
              </nav>
              <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{title}</h1>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label={txt.languageLabel} className="inline-flex items-center gap-0.5 rounded-full bg-white p-1 ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-white/10">
                {LANG_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={lang === o.value}
                    title={o.label}
                    onClick={() => setLang(o.value)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${lang === o.value ? 'bg-brand-600 text-white shadow-sm' : 'text-stone-600 hover:text-stone-900 dark:text-stone-300 dark:hover:text-white'}`}>
                    {o.short}
                  </button>
                ))}
              </div>
              <InstallApkButton />
              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 ring-1 ring-stone-200 dark:bg-stone-900 dark:text-stone-300 dark:ring-white/10">{today}</span>
            </div>
          </header>
          {children}
        </main>
      </div>
    </div>
  )
}
