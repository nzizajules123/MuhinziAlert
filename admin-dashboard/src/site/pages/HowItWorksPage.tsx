/** How it works page: step-by-step registration for both Android APK and USSD (*384*7507#), hybrid messaging, and FAQ. */
import {
  BellRing,
  Check,
  ChevronDown,
  Copy,
  Download,
  MessageSquareText,
  PhoneCall,
  Smartphone,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'

import { APK_DOWNLOAD_URL, APK_FILENAME, APK_VERSION, USSD_CODE } from '../../apk'
import { FAQ, USSD_MENU } from '../content'
import { UssdPhoneMockup } from '../PhoneShowcase'

const APK_STEPS = [
  {
    step: '01',
    title: 'Download the MuhinziAlert APK',
    text: `Tap "Download APK v${APK_VERSION}" on your Android phone. The file (${APK_FILENAME}) saves straight to your Downloads folder.`,
  },
  {
    step: '02',
    title: 'Open & install in 10 seconds',
    text: 'Tap the downloaded file. If Android asks, allow "Install unknown apps" for your browser once, then tap Install. Updates install right over older versions.',
  },
  {
    step: '03',
    title: 'Choose your language, farm & crops',
    text: 'Pick Kinyarwanda, English or French, select your exact province, district and sector, and choose the crops you grow.',
  },
  {
    step: '04',
    title: 'Get alerts, AI help & offline tools',
    text: 'Allow notifications for free instant storm warnings, scan sick leaves with the AI plant doctor, check WFP market prices, and keep using your diary even offline.',
  },
]

const USSD_STEPS = [
  {
    step: '01',
    title: `Dial ${USSD_CODE} on any phone`,
    text: 'Works on basic button phones and smartphones on MTN or Airtel — zero internet or mobile data needed.',
  },
  {
    step: '02',
    title: 'Pick your language',
    text: 'Reply 1 for Kinyarwanda, 2 for English, or 3 for Français.',
  },
  {
    step: '03',
    title: 'Select your exact farm location',
    text: 'Step through Province → District → Sector → Cell → Village using simple number replies.',
  },
  {
    step: '04',
    title: 'Pick your main crop & start receiving SMS',
    text: 'Choose Beans, Maize, Irish Potatoes, Cassava or type any other crop. You are immediately registered for heavy-rain warnings and weekly SMS tips.',
  },
]

export function HowItWorksPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [copied, setCopied] = useState(false)

  const copyCode = () => {
    navigator.clipboard?.writeText(USSD_CODE).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div>
      {/* Banner */}
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-950 via-forest-900 to-forest-800 py-16 text-white">
        <div className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-400/15 px-3.5 py-1 text-xs font-bold text-lime-300 ring-1 ring-lime-400/30">
            <Sparkles size={13} /> Become a MuhinziAlert user in under 1 minute
          </span>
          <h1 className="mt-4 max-w-3xl font-[var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">
            How <span className="text-gradient">MuhinziAlert</span> works
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/80 sm:text-base">
            Join with the Android app for the full smart-farming toolkit, or dial{' '}
            <span className="font-mono font-bold text-lime-200">{USSD_CODE}</span> from any phone without internet. Both
            connect to the same Rwanda-wide weather and alert system.
          </p>
        </div>
      </section>

      {/* Path A: Android APK */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
              <Smartphone size={14} /> Option 1 · Android Smartphone
            </span>
            <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold text-stone-900">
              Join through the Android App (APK)
            </h2>
          </div>
          <a
            href={APK_DOWNLOAD_URL}
            download={APK_FILENAME}
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-brand-700">
            <Download size={16} /> Download APK v{APK_VERSION}
          </a>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {APK_STEPS.map((s, idx) => (
            <div
              key={s.step}
              style={{ '--reveal-delay': `${idx * 70}ms` } as CSSProperties}
              className="reveal relative rounded-2xl border border-stone-200 bg-white p-6 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-[var(--shadow-lift)]">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-600 font-[var(--font-display)] text-sm font-extrabold text-white shadow-sm">
                {s.step}
              </span>
              <h3 className="mt-4 text-base font-extrabold text-stone-900">{s.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Path B: USSD & SMS */}
      <section className="border-y border-emerald-950/10 bg-white py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="reveal">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                <PhoneCall size={14} /> Option 2 · Any Phone · No Internet
              </span>
              <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold text-stone-900">
                Join by dialing <span className="font-mono text-brand-700">{USSD_CODE}</span>
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                Works on every phone — even a basic keypad phone with zero internet data.
              </p>
            </div>

            <div className="mt-7 space-y-4">
              {USSD_STEPS.map((s, idx) => (
                <div
                  key={s.step}
                  style={{ '--reveal-delay': `${idx * 65}ms` } as CSSProperties}
                  className="reveal flex items-start gap-4 rounded-2xl border border-stone-200 bg-cream/70 p-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500 font-[var(--font-display)] text-xs font-extrabold text-white">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-stone-900">{s.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Returning farmer USSD menu */}
            <div className="reveal mt-7 rounded-2xl border border-brand-200 bg-brand-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold tracking-wider text-brand-800 uppercase">
                  After registering, dial {USSD_CODE} anytime:
                </p>
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-brand-800">
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied' : `Copy ${USSD_CODE}`}
                </button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {USSD_MENU.map((m) => (
                  <div key={m.key} className="flex items-start gap-2.5 rounded-xl bg-white p-2.5 text-xs ring-1 ring-brand-100">
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-brand-600 font-mono font-bold text-white">
                      {m.key}
                    </span>
                    <div>
                      <p className="font-bold text-stone-900">{m.rw}</p>
                      <p className="text-[11px] text-stone-500">{m.en}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="reveal lg:col-span-5">
            <UssdPhoneMockup />
          </div>
        </div>
      </section>

      {/* Hybrid Messaging (Push + Offline SMS) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal mx-auto max-w-2xl text-center">
          <h2 className="font-[var(--font-display)] text-3xl font-extrabold text-stone-900">
            Alerts reach you — online or offline
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            MuhinziAlert combines free smartphone push notifications with cellular SMS so no farmer misses a storm.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="reveal rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                <Wifi size={20} />
              </span>
              <div>
                <p className="text-xs font-bold text-emerald-700 uppercase">When you have internet</p>
                <h3 className="text-base font-extrabold text-stone-900">Instant Firebase Push Alerts</h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              Free, instant notifications land directly on your Android phone for heavy-rain warnings, local disease
              outbreaks, daily farm briefings, and announcements from the MuhinziAlert team — even when the app is
              closed.
            </p>
          </div>

          <div
            style={{ '--reveal-delay': '80ms' } as CSSProperties}
            className="reveal rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-amber-100 text-amber-700">
                <WifiOff size={20} />
              </span>
              <div>
                <p className="text-xs font-bold text-amber-700 uppercase">When you have no internet</p>
                <h3 className="text-base font-extrabold text-stone-900">Cellular SMS + USSD Fallback</h3>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              Turn on SMS alerts in Settings or via <span className="font-mono font-bold">{USSD_CODE}</span>. Severe
              rain alerts and weekly crop tips are delivered as normal text messages straight to MTN and Airtel phones
              with zero data required.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="reveal text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
            <MessageSquareText size={13} /> Common questions
          </span>
          <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold text-stone-900">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQ.map((item, idx) => {
            const open = openFaq === idx
            return (
              <div
                key={item.q}
                className="reveal overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)]">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold text-stone-900 hover:bg-stone-50">
                  <span className="text-sm sm:text-base">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-stone-400 transition-transform duration-200 ${open ? 'rotate-180 text-brand-600' : ''}`}
                  />
                </button>
                {open && (
                  <div className="border-t border-stone-100 px-5 pt-3 pb-4 text-sm leading-relaxed text-stone-600">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="reveal mt-10 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-forest-900 p-6 text-center text-white">
          <BellRing size={20} className="text-lime-300" />
          <span className="text-sm font-semibold">Ready to get started?</span>
          <a
            href={APK_DOWNLOAD_URL}
            download={APK_FILENAME}
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-lime-400 px-4 py-2 text-xs font-extrabold text-forest-950 hover:bg-lime-300">
            <Download size={14} /> Download APK v{APK_VERSION}
          </a>
        </div>
      </section>
    </div>
  )
}
