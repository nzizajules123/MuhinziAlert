/** Interactive animated phone previews: the Android app and the *384*7507# USSD menu. */
import {
  BellRing,
  Check,
  CloudRain,
  Copy,
  Microscope,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Sprout,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { USSD_CODE } from '../apk'
import { USSD_SCREENS } from './content'

const APP_TABS = ['Weather', 'Plant Doctor', 'Alerts'] as const

/** Animated Android smartphone showing 3 live screens from MuhinziAlert. */
export function AppPhoneMockup() {
  const [tab, setTab] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setTab((t) => (t + 1) % APP_TABS.length), 4600)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="relative mx-auto w-full max-w-[310px] select-none">
      {/* Floating notification badge (top-right) */}
      <div className="animate-float pointer-events-none absolute -top-4 -right-5 z-20 hidden items-center gap-2 rounded-2xl border border-emerald-400/30 bg-forest-900/95 px-3.5 py-2 text-xs font-semibold text-emerald-100 shadow-2xl backdrop-blur sm:flex">
        <span className="relative flex size-2.5">
          <span className="animate-pulse-ring absolute inline-flex size-full rounded-full bg-lime-400" />
          <span className="relative inline-flex size-2.5 rounded-full bg-lime-400" />
        </span>
        <span>Live · Rubavu Meteo</span>
      </div>

      {/* Floating offline/SMS badge (bottom-left) */}
      <div className="animate-float-slow pointer-events-none absolute -bottom-4 -left-6 z-20 hidden items-center gap-2 rounded-2xl border border-amber-300/30 bg-amber-950/90 px-3.5 py-2 text-xs font-semibold text-amber-100 shadow-2xl backdrop-blur sm:flex">
        <BellRing size={14} className="text-amber-300" />
        <span>Heavy rain SMS + Push</span>
      </div>

      {/* Phone shell */}
      <div className="relative rounded-[2.6rem] border-[6px] border-stone-800 bg-forest-950 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.75)] ring-1 ring-white/15">
        {/* Speaker notch */}
        <div className="mx-auto mb-2.5 h-4 w-24 rounded-full bg-black/80" />

        {/* Screen */}
        <div className="overflow-hidden rounded-[1.9rem] bg-[#0b160d] text-white">
          {/* Status bar */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2 text-[10px] font-semibold text-emerald-200/70">
            <span>08:30</span>
            <span className="flex items-center gap-1 text-lime-300">
              <Sprout size={11} /> MuhinziAlert
            </span>
          </div>

          {/* Screen tabs */}
          <div className="mx-3 mb-3 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.06] p-1 text-[10px] font-bold">
            {APP_TABS.map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => setTab(i)}
                className={`rounded-lg py-1.5 transition ${tab === i ? 'bg-brand-500 text-white shadow' : 'text-emerald-100/60 hover:text-white'}`}>
                {label}
              </button>
            ))}
          </div>

          {/* Active Screen Content */}
          <div className="h-[340px] px-3.5 pb-4">
            {tab === 0 && (
              <div key="weather" className="screen-in space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-emerald-300/80">Good morning</p>
                    <p className="text-sm font-extrabold">Rubavu · Gisenyi</p>
                  </div>
                  <span className="rounded-full bg-lime-400/15 px-2.5 py-1 text-[10px] font-bold text-lime-300 ring-1 ring-lime-400/30">
                    EN · RW · FR
                  </span>
                </div>

                {/* Weather Card with animated raindrops */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 p-4 shadow-lg">
                  {/* Animated drops */}
                  <span className="animate-rain pointer-events-none absolute top-2 right-12 h-3 w-0.5 rounded-full bg-white/50" />
                  <span className="animate-rain pointer-events-none absolute top-0 right-6 h-3.5 w-0.5 rounded-full bg-white/60 [animation-delay:0.45s]" />
                  <span className="animate-rain pointer-events-none absolute top-3 right-16 h-2.5 w-0.5 rounded-full bg-white/40 [animation-delay:0.85s]" />

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-semibold text-sky-100/80">Today · Live Meteo</p>
                      <p className="text-4xl font-extrabold tracking-tight">18°C</p>
                      <p className="text-xs font-semibold text-sky-100">Steady Rain · 14 mm</p>
                    </div>
                    <CloudRain size={40} className="text-white/90" />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-black/20 p-2 text-center text-[10px]">
                    <div>
                      <p className="font-extrabold">85%</p>
                      <p className="text-sky-100/75">Rain</p>
                    </div>
                    <div>
                      <p className="font-extrabold">14 mm</p>
                      <p className="text-sky-100/75">Volume</p>
                    </div>
                    <div>
                      <p className="font-extrabold">5 / 7</p>
                      <p className="text-sky-100/75">Rainy days</p>
                    </div>
                  </div>
                </div>

                {/* Planting Score */}
                <div className="rounded-2xl bg-gradient-to-r from-brand-700 to-emerald-800 p-3.5 ring-1 ring-lime-400/20">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold tracking-wider text-lime-300 uppercase">Planting status</p>
                      <p className="mt-0.5 text-sm font-extrabold">Good to plant Beans</p>
                      <p className="text-[11px] text-emerald-100/80">Soil moisture ideal for 4 days</p>
                    </div>
                    <div className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-lime-400 bg-black/25 text-xs font-extrabold text-lime-300">
                      84
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 1 && (
              <div key="doctor" className="screen-in space-y-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-xl bg-lime-400/20 text-lime-300">
                    <Microscope size={16} />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold">AI Plant Doctor</p>
                    <p className="text-[10px] text-emerald-200/70">Photo diagnosis in seconds</p>
                  </div>
                </div>

                {/* Simulated leaf scan */}
                <div className="relative overflow-hidden rounded-2xl border border-lime-400/30 bg-gradient-to-br from-emerald-900 to-forest-900 p-4">
                  <div className="flex items-center justify-between text-[10px] font-bold text-lime-300">
                    <span className="flex items-center gap-1">
                      <Sparkles size={12} /> Leaf scanned
                    </span>
                    <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-300">Medium risk</span>
                  </div>
                  <p className="mt-2 text-sm font-extrabold">Bean Angular Leaf Spot</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/80">
                    Brown angular spots seen on lower leaves after humid nights.
                  </p>
                  <div className="mt-3 space-y-1.5 rounded-xl bg-black/25 p-2.5 text-[11px] text-emerald-100">
                    <p className="font-bold text-lime-300">What to do today:</p>
                    <p>1. Remove heavily spotted lower leaves.</p>
                    <p>2. Avoid working in wet fields to stop spread.</p>
                    <p>3. Re-check in 5 days (reminder set).</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] text-emerald-100/80">
                  <ShieldCheck size={14} className="shrink-0 text-lime-400" />
                  <span>Works in Kinyarwanda, English &amp; French</span>
                </div>
              </div>
            )}

            {tab === 2 && (
              <div key="alerts" className="screen-in space-y-2.5">
                <p className="text-xs font-extrabold text-emerald-200">Recent Farm Alerts</p>

                <div className="rounded-2xl border border-rose-400/30 bg-rose-950/50 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-rose-300">
                    <span>HEAVY RAIN ALERT</span>
                    <span>Just now</span>
                  </div>
                  <p className="mt-1 text-xs font-extrabold">24 mm rain expected tomorrow</p>
                  <p className="mt-0.5 text-[11px] text-rose-100/80">
                    Clear field drainage channels and delay top-dress fertilizer until Friday.
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/60 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-lime-300">
                    <span>MARKET PRICE · MUSANZE</span>
                    <span>Today</span>
                  </div>
                  <p className="mt-1 text-xs font-extrabold">Irish potatoes: 420 RWF / kg</p>
                  <p className="mt-0.5 text-[11px] text-emerald-100/80">Up 8% compared to last week (WFP data).</p>
                </div>

                <div className="rounded-2xl border border-sky-400/30 bg-sky-950/50 p-3">
                  <div className="flex items-center justify-between text-[10px] font-bold text-sky-300">
                    <span>OFFLINE READY</span>
                    <span>Saved</span>
                  </div>
                  <p className="mt-1 text-[11px] text-sky-100/85">
                    No internet? Critical storm alerts still arrive by SMS on MTN &amp; Airtel.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Interactive feature-phone mockup cycling through the real *384*7507# USSD flow. */
export function UssdPhoneMockup() {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => setStep((s) => (s + 1) % USSD_SCREENS.length), 3400)
    return () => window.clearInterval(id)
  }, [playing])

  const screen = USSD_SCREENS[step]

  const copyCode = () => {
    navigator.clipboard?.writeText(USSD_CODE).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="mx-auto w-full max-w-[300px]">
      {/* Classic phone body */}
      <div className="rounded-[2.2rem] border-4 border-stone-700 bg-stone-900 p-4 text-white shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-stone-700" />

        {/* LCD screen */}
        <div className="relative h-[220px] overflow-hidden rounded-2xl border-2 border-stone-800 bg-[#0d1f14] p-3.5 font-mono text-xs text-lime-200 shadow-inner">
          <div className="mb-2 flex items-center justify-between text-[10px] text-lime-400/70">
            <span>MTN / Airtel</span>
            <span>
              Step {step + 1}/{USSD_SCREENS.length}
            </span>
          </div>

          <div key={step} className="screen-in">
            {screen.kind === 'dial' && (
              <div className="flex h-[155px] flex-col items-center justify-center text-center">
                <p className="text-[10px] tracking-widest text-lime-400/80 uppercase">Dial on any phone</p>
                <p className="mt-2 text-2xl font-extrabold tracking-wider text-lime-300">
                  {screen.lines[0]}
                  <span className="animate-blink ml-0.5 inline-block h-5 w-1 bg-lime-300 align-middle" />
                </p>
                <span className="mt-3 rounded-full bg-lime-400/20 px-3 py-1 text-[10px] font-bold text-lime-300">
                  No internet needed
                </span>
              </div>
            )}

            {screen.kind === 'menu' && (
              <div className="space-y-1 text-[11px] leading-snug">
                {screen.lines.map((line, i) => (
                  <p key={i} className={i === 0 ? 'font-bold text-white' : 'text-lime-200/90'}>
                    {line}
                  </p>
                ))}
              </div>
            )}

            {screen.kind === 'sms' && (
              <div className="space-y-2 rounded-xl border border-amber-400/30 bg-amber-950/50 p-2.5 font-sans">
                <p className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">Incoming SMS · {screen.lines[0]}</p>
                <p className="text-[11px] leading-relaxed text-amber-50">{screen.lines[1]}</p>
              </div>
            )}
          </div>
        </div>

        {/* Step dots + controls */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause preview' : 'Play preview'}
            className="inline-flex items-center gap-1 rounded-lg bg-stone-800 px-2.5 py-1.5 text-[11px] font-semibold text-stone-200 hover:bg-stone-700">
            {playing ? <Pause size={12} /> : <Play size={12} />}
            {playing ? 'Pause' : 'Play'}
          </button>

          <div className="flex items-center gap-1.5">
            {USSD_SCREENS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`USSD step ${i + 1}`}
                onClick={() => {
                  setStep(i)
                  setPlaying(false)
                }}
                className={`h-2 rounded-full transition-all ${step === i ? 'w-5 bg-lime-400' : 'w-2 bg-stone-600 hover:bg-stone-500'}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand-500">
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* Classic tactile keypad */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold text-stone-400">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setStep((s) => (s + 1) % USSD_SCREENS.length)
                setPlaying(false)
              }}
              className="rounded-lg bg-stone-800/90 py-1.5 transition hover:bg-stone-700 hover:text-white active:scale-95">
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
