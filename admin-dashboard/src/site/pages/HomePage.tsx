/** Public homepage: hero, animated crop marquee, two ways to join (App + USSD), core functions, and CTA. */
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Download,
  PhoneCall,
  Smartphone,
  Sparkles,
  WifiOff,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'

import { APK_DOWNLOAD_URL, APK_FILENAME, APK_VERSION, USSD_CODE } from '../../apk'
import { CROPS, FEATURES, TONES } from '../content'
import { AppPhoneMockup, UssdPhoneMockup } from '../PhoneShowcase'

const STATS = [
  { value: '30', label: 'Districts covered', sub: 'All 5 provinces of Rwanda' },
  { value: '3', label: 'Languages', sub: 'Kinyarwanda · English · French' },
  { value: '16+', label: 'Smart farm tools', sub: 'Weather, AI doctor, prices & more' },
  { value: '0 MB', label: 'Data needed on USSD', sub: `Works offline via ${USSD_CODE}` },
]

export function HomePage() {
  const [copied, setCopied] = useState(false)

  const copyUssd = () => {
    navigator.clipboard?.writeText(USSD_CODE).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-950 via-forest-900 to-forest-800 text-white">
        {/* Animated ambient glows */}
        <div className="grain pointer-events-none absolute inset-0 opacity-70" />
        <div className="animate-blob pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-lime-400/20 blur-3xl" />
        <div className="animate-blob pointer-events-none absolute top-1/3 -right-24 size-[28rem] rounded-full bg-emerald-400/20 blur-3xl [animation-delay:4s]" />
        <div className="animate-blob pointer-events-none absolute -bottom-24 left-1/3 size-80 rounded-full bg-amber-400/15 blur-3xl [animation-delay:8s]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 md:pt-16 md:pb-24 lg:grid-cols-12 lg:gap-8 lg:px-8">
          {/* Left copy */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/10 px-3.5 py-1.5 text-xs font-bold text-lime-200 backdrop-blur">
              <Sparkles size={14} className="text-lime-300" />
              <span>Android APK v{APK_VERSION} &amp; USSD {USSD_CODE} live across Rwanda</span>
            </div>

            <h1 className="mt-6 font-[var(--font-display)] text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Smart farming alerts for{' '}
              <span className="text-gradient">every Rwandan farmer.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/80 sm:text-lg">
              Know when rain is coming, when to plant, how to treat sick crops with an AI plant doctor, and what markets
              pay — on the <strong className="text-white">MuhinziAlert Android app</strong> or on{' '}
              <strong className="text-lime-300">any phone without internet</strong> by dialing{' '}
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-sm font-bold text-lime-200">{USSD_CODE}</span>.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-400 px-6 py-3.5 text-sm font-extrabold text-forest-950 shadow-xl shadow-lime-400/20 transition hover:scale-[1.02] hover:brightness-105 active:scale-[0.98]">
                <Download size={18} strokeWidth={2.5} />
                Download Android APK (v{APK_VERSION})
              </a>

              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/[0.07] px-5 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:border-lime-300/40 hover:bg-white/12">
                <PhoneCall size={17} className="text-lime-300" />
                Join via USSD {USSD_CODE}
              </a>
            </div>

            {/* Trust pills */}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-emerald-200/75">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-lime-400" /> Free Android app
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff size={15} className="text-lime-400" /> Works offline &amp; via SMS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BellRing size={15} className="text-lime-400" /> Instant storm warnings
              </span>
            </div>
          </div>

          {/* Right interactive phone mockup */}
          <div className="lg:col-span-5">
            <AppPhoneMockup />
          </div>
        </div>
      </section>

      {/* ---------------- ANIMATED CROPS MARQUEE ---------------- */}
      <div className="overflow-hidden border-y border-emerald-950/10 bg-white py-4">
        <div className="animate-marquee flex w-max gap-3">
          {[...CROPS, ...CROPS].map((crop, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-brand-50 px-4 py-1.5 text-xs font-bold text-brand-800">
              <span className="size-1.5 rounded-full bg-brand-500" />
              {crop}
            </span>
          ))}
        </div>
      </div>

      {/* ---------------- STATS STRIP ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map((s, idx) => (
            <div
              key={s.label}
              style={{ '--reveal-delay': `${idx * 70}ms` } as CSSProperties}
              className="reveal rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
              <p className="font-[var(--font-display)] text-3xl font-extrabold text-brand-700 sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-sm font-bold text-stone-900">{s.label}</p>
              <p className="mt-0.5 text-xs text-stone-500">{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- TWO WAYS TO BECOME A USER ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-brand-100 px-3.5 py-1 text-xs font-bold text-brand-700">
            Two ways to join
          </span>
          <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
            Smartphone or basic phone — everyone is welcome
          </h2>
          <p className="mt-3 text-sm text-stone-600 sm:text-base">
            Farmers with Android smartphones get the full interactive app. Farmers with button phones or no mobile data
            register in 30 seconds using our USSD code and receive SMS warnings automatically.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Card 1: Android App */}
          <div className="reveal relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-forest-900 via-brand-900 to-brand-800 p-7 text-white shadow-xl sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full bg-lime-400/15 px-3 py-1 text-xs font-bold text-lime-300 ring-1 ring-lime-400/30">
              <Smartphone size={14} /> Android App (APK v{APK_VERSION})
            </div>
            <h3 className="mt-4 font-[var(--font-display)] text-2xl font-extrabold">Full farm companion on Android</h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              Install directly on any Android phone. Get live 7-day weather, AI voice &amp; chat advisor, AI plant photo
              doctor, farm diary, market prices, input calculator, and free instant push notifications.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-emerald-100/90">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-lime-400" /> Works offline with saved forecasts &amp; diary
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-lime-400" /> Free Firebase push alerts + optional SMS backup
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-lime-400" /> Updates cleanly over older versions
              </li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-extrabold text-forest-950 shadow-lg transition hover:bg-lime-300">
                <Download size={16} /> Download APK
              </a>
              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/15">
                Install steps <ArrowRight size={15} />
              </a>
            </div>
          </div>

          {/* Card 2: USSD & SMS */}
          <div
            style={{ '--reveal-delay': '100ms' } as CSSProperties}
            className="reveal relative overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-lime-50 p-7 text-stone-900 shadow-lg sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
              <PhoneCall size={14} /> Any Phone · Zero Internet
            </div>
            <h3 className="mt-4 font-[var(--font-display)] text-2xl font-extrabold">
              Dial <span className="font-mono text-brand-700">{USSD_CODE}</span> on MTN or Airtel
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              No smartphone or mobile data? Dial our USSD code, pick your language, province, district, sector, cell,
              village and main crop. You are registered in under a minute and receive SMS alerts before heavy rain.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-stone-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-brand-600" /> Works on every basic keypad phone
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-brand-600" /> Heavy-rain SMS warnings &amp; weekly tips
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-brand-600" /> Syncs with the same farm profile as the app
              </li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={copyUssd}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-brand-800">
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? `Copied ${USSD_CODE}` : `Copy ${USSD_CODE}`}
              </button>
              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-stone-800 transition hover:bg-stone-50">
                See USSD menu <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- HIGHLIGHTED APK FUNCTIONS ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-brand-100 px-3.5 py-1 text-xs font-bold text-brand-700">
              Inside the APK
            </span>
            <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
              Everything a farmer needs in one simple app
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              Built around real farming decisions from planting day to harvest and market sale.
            </p>
          </div>
          <a
            href="#/features"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-4 py-2 text-sm font-bold text-brand-700 shadow-sm transition hover:bg-brand-50">
            View all {FEATURES.length} features <ArrowRight size={15} />
          </a>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.slice(0, 8).map((f, idx) => {
            const Icon = f.icon
            const tone = TONES[f.tone]
            return (
              <div
                key={f.title}
                style={{ '--reveal-delay': `${(idx % 4) * 60}ms` } as CSSProperties}
                className="reveal group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[var(--shadow-card)] transition duration-300 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-[var(--shadow-lift)]">
                <div className="flex items-start justify-between gap-2">
                  <span className={`grid size-11 place-items-center rounded-xl ring-1 ${tone.bg} ${tone.text} ${tone.ring} transition-transform duration-300 group-hover:scale-110`}>
                    <Icon size={21} />
                  </span>
                  <div className="flex flex-wrap justify-end gap-1">
                    {f.where.map((w) => (
                      <span
                        key={w}
                        className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-stone-900">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{f.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ---------------- LIVE USSD PREVIEW SECTION ---------------- */}
      <section className="bg-gradient-to-br from-emerald-950 via-forest-900 to-forest-950 py-18 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="reveal lg:col-span-6">
            <span className="inline-block rounded-full bg-lime-400/15 px-3.5 py-1 text-xs font-bold text-lime-300 ring-1 ring-lime-400/30">
              Try the USSD flow
            </span>
            <h2 className="mt-4 font-[var(--font-display)] text-3xl font-extrabold tracking-tight sm:text-4xl">
              No internet? Dial <span className="font-mono text-lime-300">{USSD_CODE}</span> and register in seconds.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/80 sm:text-base">
              Tap the keypad or step dots on the phone preview to see the exact menus farmers use across Rwanda&apos;s 5
              provinces, 30 districts and 416 sectors. Once registered, storm alerts arrive automatically by SMS.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-extrabold text-forest-950 transition hover:bg-lime-300">
                Full step-by-step guide <ArrowRight size={16} />
              </a>
              <a
                href="#/about"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                About MuhinziAlert
              </a>
            </div>
          </div>

          <div className="reveal lg:col-span-6" style={{ '--reveal-delay': '100ms' } as CSSProperties}>
            <UssdPhoneMockup />
          </div>
        </div>
      </section>

      {/* ---------------- FINAL DOWNLOAD CTA ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-600 p-8 text-white shadow-2xl sm:p-12">
          <div className="grain pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="font-[var(--font-display)] text-2xl font-extrabold tracking-tight sm:text-3xl">
                Ready to protect your next harvest?
              </h2>
              <p className="mt-2 text-sm text-emerald-50/90 sm:text-base">
                Download the latest MuhinziAlert Android APK (v{APK_VERSION}) or dial{' '}
                <strong className="font-mono text-lime-200">{USSD_CODE}</strong> from any phone today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-extrabold text-brand-800 shadow-lg transition hover:bg-lime-50">
                <Download size={17} /> Download APK v{APK_VERSION}
              </a>
              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-2 rounded-2xl bg-forest-950/35 px-5 py-3.5 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-forest-950/50">
                How it works
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
