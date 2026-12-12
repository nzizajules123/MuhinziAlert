import { ArrowLeft, BarChart3, Lock, Megaphone, MessageSquareHeart, ShieldCheck, Sprout } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { login, type Lang } from '../api'
import { at, useAdminLang } from '../i18n'
import { Button, ErrorNote, inputClass } from '../ui'

const POINTS = [
  { icon: BarChart3, text: 'See how farmers use the app, by district and crop' },
  { icon: Megaphone, text: 'Send announcements in Kinyarwanda, English and French' },
  { icon: MessageSquareHeart, text: 'Read feedback and let farmers vote on new features' },
  { icon: ShieldCheck, text: "Totals only: farmers' names and phone numbers stay private" },
]

export function Login({ onSignedIn }: { onSignedIn: () => void }) {
  const [lang, setLang] = useAdminLang()
  const txt = at(lang)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(password)
      onSignedIn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand-800 via-brand-600 to-emerald-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <Sprout className="pointer-events-none absolute -right-10 -bottom-10 size-80 text-white/[0.07]" strokeWidth={1} />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <Sprout size={22} />
          </span>
          <span className="text-lg font-extrabold tracking-tight">MuhinziAlert</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-4xl leading-tight font-extrabold tracking-tight">{txt.login.heroTitle}</h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-white/85">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/15">
                  <Icon size={16} />
                </span>
                <span className="pt-1 text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/60">Admin console</p>
      </section>

      {/* Form */}
      <section className="grid place-items-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md lg:hidden">
                <Sprout size={22} />
              </span>
              <div className="ml-auto inline-flex items-center gap-1 rounded-full bg-stone-100 p-1 dark:bg-white/10">
                {(['en', 'rw', 'fr'] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${lang === l ? 'bg-brand-600 text-white' : 'text-stone-600 dark:text-stone-300'}`}>
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">{txt.login.welcome}</h1>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{txt.login.subtitle}</p>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">{txt.login.password}</span>
            <input type="password" autoComplete="current-password" required autoFocus className={`${inputClass} py-2.5`} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <ErrorNote error={error} />
          <Button type="submit" disabled={busy || !password} className="w-full py-3">
            <Lock size={16} /> {busy ? txt.login.signingIn : txt.login.signIn}
          </Button>
          <p className="text-xs leading-relaxed text-stone-500">The password is set on the server as ADMIN_PASSWORD. Sessions end after 12 hours or when you close the tab.</p>
          <a
            href="#/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">
            <ArrowLeft size={14} /> {txt.login.backToSite}
          </a>
        </form>
      </section>
    </main>
  )
}
