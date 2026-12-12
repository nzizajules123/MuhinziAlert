/** About page: the mission behind MuhinziAlert, design principles, privacy promise, and team access. */
import {
  ArrowRight,
  Download,
  Globe2,
  HeartHandshake,
  Languages,
  Lock,
  PhoneCall,
  ShieldCheck,
  Sprout,
  Users,
  WifiOff,
} from 'lucide-react'
import type { CSSProperties } from 'react'

import { APK_DOWNLOAD_URL, APK_FILENAME, APK_VERSION, USSD_CODE } from '../../apk'

const PRINCIPLES = [
  {
    icon: PhoneCall,
    title: 'Built for every phone',
    text: `Not every farmer carries a smartphone. By pairing our Android app with USSD (${USSD_CODE}) and SMS, every household can receive timely rain and crop guidance.`,
  },
  {
    icon: Languages,
    title: 'Kinyarwanda, English & French',
    text: 'Farmers shouldn\u2019t have to translate technical weather charts. Every alert, planting score, USSD menu and AI reply speaks naturally in Kinyarwanda, English or French.',
  },
  {
    icon: WifiOff,
    title: 'Offline-first by design',
    text: 'Rural connections drop. MuhinziAlert caches your 7-day forecast, farm diary and alerts on your phone, and sends critical storm warnings over cellular SMS.',
  },
  {
    icon: Lock,
    title: 'Privacy respected',
    text: 'Names and phone numbers are never sent to AI models, and the team dashboard only shows anonymous totals (such as crop counts by district), never personal details.',
  },
]

const AUDIENCES = [
  {
    icon: Sprout,
    title: 'Smallholder Farmers',
    text: 'Daily planting scores, storm warnings before heavy rain washes away seeds or fertilizer, sick-leaf diagnosis, and local market prices.',
  },
  {
    icon: Users,
    title: 'Farming Cooperatives',
    text: 'Coordinate planting windows across sectors, track seasonal disease reports in nearby cells, and share announcements in three languages.',
  },
  {
    icon: HeartHandshake,
    title: 'Agronomists & Extension Teams',
    text: 'Send targeted district or crop announcements, listen to farmer feedback, and let farmers vote on the tools they need next.',
  },
]

export function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-950 via-forest-900 to-forest-800 py-16 text-white">
        <div className="grain pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-400/15 px-3.5 py-1 text-xs font-bold text-lime-300 ring-1 ring-lime-400/30">
            <Globe2 size={13} /> Made for Rwanda&apos;s 5 provinces &amp; 30 districts
          </span>
          <h1 className="mt-4 max-w-3xl font-[var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">
            Helping farmers turn <span className="text-gradient">weather &amp; data</span> into better harvests
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-emerald-100/80 sm:text-base">
            Unpredictable rain, sudden crop diseases and missing market information cost Rwandan farmers part of their
            harvest every season. MuhinziAlert brings local weather forecasts, AI plant care, market prices and SMS
            alerts together in one place that works on every phone.
          </p>
        </div>
      </section>

      {/* Core principles */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal max-w-2xl">
          <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
            Our principles
          </span>
          <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold text-stone-900">
            Simple technology that meets farmers where they are
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {PRINCIPLES.map((p, idx) => {
            const Icon = p.icon
            return (
              <div
                key={p.title}
                style={{ '--reveal-delay': `${idx * 70}ms` } as CSSProperties}
                className="reveal rounded-2xl border border-stone-200 bg-white p-6 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-100 text-brand-700">
                  <Icon size={21} />
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-stone-900">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{p.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Who it serves */}
      <section className="border-y border-emerald-950/10 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="reveal mx-auto max-w-2xl text-center">
            <h2 className="font-[var(--font-display)] text-3xl font-extrabold text-stone-900">
              Who MuhinziAlert is built for
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              From a single hillside plot to district-wide cooperatives and agricultural teams.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {AUDIENCES.map((a, idx) => {
              const Icon = a.icon
              return (
                <div
                  key={a.title}
                  style={{ '--reveal-delay': `${idx * 80}ms` } as CSSProperties}
                  className="reveal rounded-2xl border border-stone-200 bg-cream/70 p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-forest-900 text-lime-300">
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-stone-900">{a.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{a.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Join + Admin team CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-gradient-to-br from-brand-700 to-forest-900 p-8 text-white shadow-xl">
            <h2 className="font-[var(--font-display)] text-2xl font-extrabold">Try MuhinziAlert today</h2>
            <p className="mt-2 text-sm text-emerald-100/80">
              Install the free Android APK (v{APK_VERSION}) or dial <strong className="font-mono text-lime-300">{USSD_CODE}</strong> on
              any phone in Rwanda.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-extrabold text-forest-950 hover:bg-lime-300">
                <Download size={16} /> Download APK
              </a>
              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/15">
                How it works <ArrowRight size={15} />
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-700">
              <ShieldCheck size={14} className="text-brand-600" /> MuhinziAlert Team
            </div>
            <h2 className="mt-3 font-[var(--font-display)] text-2xl font-extrabold text-stone-900">
              Manage announcements &amp; feedback
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Authorized team members can sign in to the Admin Console to review anonymous district totals, publish
              translated announcements, read farmer feedback, and manage feature votes.
            </p>
            <div className="mt-6">
              <a
                href="#/admin"
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-stone-800">
                <ShieldCheck size={16} className="text-lime-400" /> Open Admin Console
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
