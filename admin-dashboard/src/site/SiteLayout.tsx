/** Shared header, mobile menu, and footer for the public MuhinziAlert website. */
import { Download, Menu, PhoneCall, ShieldCheck, Sprout, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { APK_DOWNLOAD_URL, APK_FILENAME, APK_VERSION, USSD_CODE } from '../apk'
import { NAV, type SitePage } from './content'

const YEAR = new Date().getFullYear()

export function SiteLayout({ page, children }: { page: SitePage; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-cream text-stone-900 selection:bg-lime-300 selection:text-forest-950">
      {/* Top sticky navbar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-white/10 bg-forest-950/92 shadow-lg shadow-black/20 backdrop-blur-xl'
            : 'bg-forest-950/95 backdrop-blur-md'
        }`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Brand */}
          <a href="#/" onClick={() => setMenuOpen(false)} className="group flex items-center gap-2.5 text-white">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-lime-400 to-brand-600 text-forest-950 shadow-md shadow-lime-400/20 transition-transform duration-300 group-hover:scale-105">
              <Sprout size={21} strokeWidth={2.5} />
            </span>
            <div className="leading-tight">
              <span className="block font-[var(--font-display)] text-lg font-extrabold tracking-tight">
                Muhinzi<span className="text-lime-300">Alert</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-emerald-200/70 uppercase">
                Rwanda Smart Farming
              </span>
            </div>
          </a>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV.map((item) => {
              const active = page === item.id
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'bg-white/12 text-lime-300 ring-1 ring-lime-300/30'
                      : 'text-emerald-100/80 hover:bg-white/8 hover:text-white'
                  }`}>
                  {item.label}
                </a>
              )
            })}
          </nav>

          {/* Right CTAs: Open Web App + Admin + Download APK */}
          <div className="hidden items-center gap-2.5 md:flex">
            <a
              href="#/app"
              className="inline-flex items-center gap-1.5 rounded-full border border-lime-300/35 bg-lime-400/12 px-3.5 py-2 text-xs font-bold text-lime-200 transition hover:bg-lime-400/20 hover:text-white"
              title="Open MuhinziAlert Interactive Farmer Web App">
              <Sprout size={14} className="text-lime-300" />
              Web App
            </a>
            <a
              href="#/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-emerald-100 transition hover:border-lime-300/40 hover:bg-white/12 hover:text-white"
              title="Open MuhinziAlert Admin Console">
              <ShieldCheck size={14} className="text-lime-300" />
              Admin
            </a>
            <a
              href={APK_DOWNLOAD_URL}
              download={APK_FILENAME}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-lime-400 to-emerald-400 px-4 py-2 text-xs font-extrabold text-forest-950 shadow-md shadow-lime-400/20 transition hover:brightness-105 active:scale-[0.98]">
              <Download size={14} strokeWidth={2.5} />
              Download APK
            </a>
          </div>

          {/* Mobile right controls: quick Admin + hamburger */}
          <div className="flex items-center gap-2 md:hidden">
            <a
              href="#/admin"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-emerald-100">
              <ShieldCheck size={13} className="text-lime-300" />
              Admin
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="grid size-10 place-items-center rounded-xl border border-white/15 text-white hover:bg-white/10">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="border-t border-white/10 bg-forest-950 px-4 pt-3 pb-5 md:hidden">
            <nav className="flex flex-col gap-1">
              {NAV.map((item) => {
                const active = page === item.id
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      active ? 'bg-white/12 text-lime-300' : 'text-emerald-100/85 hover:bg-white/8'
                    }`}>
                    {item.label}
                  </a>
                )
              })}
            </nav>
            <div className="mt-4 flex flex-col gap-2">
              <a
                href="#/app"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 px-4 py-3 text-sm font-extrabold text-forest-950">
                <Sprout size={16} />
                Open Farmer Web App
              </a>
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-bold text-white">
                <Download size={16} />
                Download Android APK (v{APK_VERSION})
              </a>
              <a
                href="#/how-it-works"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-emerald-100">
                <PhoneCall size={15} className="text-lime-300" />
                Dial {USSD_CODE} on any phone
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Main page content */}
      <main>{children}</main>

      {/* Footer */}
      <footer className="border-t border-emerald-950/15 bg-forest-950 text-emerald-100/80">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <a href="#/" className="inline-flex items-center gap-2.5 text-white">
              <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-lime-400 to-brand-600 text-forest-950">
                <Sprout size={19} strokeWidth={2.5} />
              </span>
              <span className="font-[var(--font-display)] text-lg font-extrabold">
                Muhinzi<span className="text-lime-300">Alert</span>
              </span>
            </a>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-emerald-100/70">
              Smart weather alerts, planting scores, AI plant doctor, market prices and weekly tips for every Rwandan
              farmer — on Android smartphones and on any basic phone via <strong className="text-lime-300">{USSD_CODE}</strong>.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-lime-400 px-4 py-2 text-xs font-extrabold text-forest-950 transition hover:bg-lime-300">
                <Download size={14} /> Download APK v{APK_VERSION}
              </a>
              <a
                href="#/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-white/10">
                <ShieldCheck size={14} className="text-lime-300" /> Admin Console
              </a>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold tracking-wider text-lime-300 uppercase">Explore</p>
            <ul className="mt-3 space-y-2 text-sm">
              {NAV.map((item) => (
                <li key={item.id}>
                  <a href={item.href} className="transition hover:text-white">
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <a href="#/admin" className="transition hover:text-white">
                  Admin login
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold tracking-wider text-lime-300 uppercase">Join MuhinziAlert</p>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <span className="block text-xs text-emerald-200/60">No internet / basic phone</span>
                <span className="font-mono text-base font-extrabold text-white">Dial {USSD_CODE}</span>
              </li>
              <li>
                <span className="block text-xs text-emerald-200/60">Android smartphone</span>
                <a href={APK_DOWNLOAD_URL} download={APK_FILENAME} className="font-semibold text-lime-300 hover:underline">
                  Install MuhinziAlert v{APK_VERSION}
                </a>
              </li>
              <li className="text-xs text-emerald-200/60">Kinyarwanda · English · Français</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-emerald-200/50">
          © {YEAR} MuhinziAlert · Built for Rwandan farmers across all 30 districts.
        </div>
      </footer>
    </div>
  )
}
