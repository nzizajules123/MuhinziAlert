/** Features page: interactive filter across all 16 MuhinziAlert functions + App vs USSD comparison. */
import { Check, Download, Minus, Sparkles } from 'lucide-react'
import { useState, type CSSProperties } from 'react'

import { APK_DOWNLOAD_URL, APK_FILENAME, APK_VERSION, USSD_CODE } from '../../apk'
import { FEATURES, TONES } from '../content'

type Filter = 'All' | 'App' | 'USSD' | 'SMS'
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'All', label: 'All features' },
  { id: 'App', label: 'Android App (APK)' },
  { id: 'USSD', label: `USSD (${USSD_CODE})` },
  { id: 'SMS', label: 'Offline SMS' },
]

const COMPARE = [
  { name: 'Live sector weather & rain forecast', app: true, ussd: true },
  { name: 'Heavy-rain warnings (>20 mm / storm)', app: true, ussd: true },
  { name: 'Weekly crop tips in EN / RW / FR', app: true, ussd: true },
  { name: 'Works without internet connection', app: true, ussd: true },
  { name: 'Planting score out of 100', app: true, ussd: false },
  { name: 'AI farm assistant (chat & live voice)', app: true, ussd: false },
  { name: 'AI plant doctor (sick-leaf photo scan)', app: true, ussd: false },
  { name: 'Farm diary, calendar & input calculator', app: true, ussd: false },
  { name: 'WFP crop market prices & disease alerts near you', app: true, ussd: false },
  { name: 'Free instant Firebase push notifications', app: true, ussd: false },
]

export function FeaturesPage() {
  const [filter, setFilter] = useState<Filter>('All')

  const visible = filter === 'All' ? FEATURES : FEATURES.filter((f) => f.where.includes(filter))

  return (
    <div>
      {/* Header banner */}
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-950 via-forest-900 to-forest-800 py-16 text-white">
        <div className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-400/15 px-3.5 py-1 text-xs font-bold text-lime-300 ring-1 ring-lime-400/30">
            <Sparkles size={13} /> What the MuhinziAlert APK does
          </span>
          <h1 className="mt-4 max-w-3xl font-[var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">
            16 practical tools built for <span className="text-gradient">Rwandan farming</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/80 sm:text-base">
            Filter below to see what works inside the Android APK, what works on any basic phone via{' '}
            <span className="font-mono font-bold text-lime-200">{USSD_CODE}</span>, and what arrives automatically by
            SMS.
          </p>

          {/* Filter pills */}
          <div className="mt-8 flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const on = filter === f.id
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    on
                      ? 'bg-lime-400 text-forest-950 shadow-md'
                      : 'border border-white/15 bg-white/[0.06] text-emerald-100 hover:bg-white/12'
                  }`}>
                  {f.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Feature cards grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((f, idx) => {
            const Icon = f.icon
            const tone = TONES[f.tone]
            return (
              <div
                key={f.title}
                style={{ '--reveal-delay': `${(idx % 4) * 50}ms` } as CSSProperties}
                className="screen-in group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[var(--shadow-card)] transition duration-300 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-[var(--shadow-lift)]">
                <div className="flex items-start justify-between gap-2">
                  <span className={`grid size-11 place-items-center rounded-xl ring-1 ${tone.bg} ${tone.text} ${tone.ring} transition-transform duration-300 group-hover:scale-110`}>
                    <Icon size={21} />
                  </span>
                  <div className="flex flex-wrap justify-end gap-1">
                    {f.where.map((w) => (
                      <span
                        key={w}
                        className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800 ring-1 ring-brand-100">
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
                <h2 className="mt-4 text-base font-extrabold text-stone-900">{f.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{f.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* App vs USSD Comparison Table */}
      <section className="mx-auto max-w-5xl px-4 pb-18 sm:px-6 lg:px-8">
        <div className="reveal overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-lg">
          <div className="border-b border-stone-200 bg-brand-50/70 px-6 py-5 sm:px-8">
            <h2 className="font-[var(--font-display)] text-2xl font-extrabold text-stone-900">
              Android App vs. USSD &amp; SMS
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Both connect to the same farm profile — use whichever fits your phone and connection.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs font-bold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="px-6 py-3.5 sm:px-8">Capability</th>
                  <th className="px-4 py-3.5 text-center">Android APK</th>
                  <th className="px-4 py-3.5 text-center">USSD ({USSD_CODE}) + SMS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {COMPARE.map((row) => (
                  <tr key={row.name} className="hover:bg-stone-50/70">
                    <td className="px-6 py-3.5 font-medium text-stone-800 sm:px-8">{row.name}</td>
                    <td className="px-4 py-3.5 text-center">
                      {row.app ? (
                        <span className="inline-grid size-6 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      ) : (
                        <Minus size={15} className="mx-auto text-stone-300" />
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {row.ussd ? (
                        <span className="inline-grid size-6 place-items-center rounded-full bg-amber-100 text-amber-700">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      ) : (
                        <Minus size={15} className="mx-auto text-stone-300" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 bg-stone-50 px-6 py-5 sm:px-8">
            <p className="text-sm font-semibold text-stone-700">Want every tool in your pocket?</p>
            <a
              href={APK_DOWNLOAD_URL}
              download={APK_FILENAME}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-brand-700">
              <Download size={16} /> Download Android APK v{APK_VERSION}
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
