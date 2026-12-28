/**
 * Public homepage:
 *  - Full-bleed Rwandan golden-hour hero with animated phone showcase
 *  - Scrolling Rwandan crops marquee + impact stats
 *  - Alternating left/right scroll-reveal photo & story showcase
 *  - Two ways to join (Android APK + USSD *384*7507#)
 *  - Highlighted APK functions, interactive USSD preview & download CTA
 */
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  CloudSunRain,
  Copy,
  Download,
  Microscope,
  PhoneCall,
  Smartphone,
  Sparkles,
  Store,
  WifiOff,
  type LucideIcon,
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

interface StoryBlock {
  tag: string
  icon: LucideIcon
  title: string
  body: string
  bullets: string[]
  image: string
  imageAlt: string
  badgeTitle: string
  badgeSub: string
  accent: string
  ctaLabel: string
  ctaHref: string
  download?: boolean
}

const STORIES: StoryBlock[] = [
  {
    tag: '01 · Live Weather & Planting Score',
    icon: CloudSunRain,
    title: 'Know the rain before you plant a single seed',
    body: 'Get accurate 7-day rainfall and temperature forecasts tailored to your exact district and sector. A clear planting score out of 100 tells you when soil moisture is right, and heavy-rain alerts warn you before storms wash away seeds or fertilizer.',
    bullets: [
      'Hourly & 7-day rain volume and probability for every Rwandan sector',
      'Simple planting readiness score tailored to your chosen crops',
      'Automatic storm warnings (>20 mm rain) by notification & SMS',
    ],
    image: '/images/story-weather.jpg',
    imageAlt: 'Rwandan farmer standing in terraced green bean and maize hills looking toward rain clouds',
    badgeTitle: '84 / 100 · Good to Plant',
    badgeSub: 'Rubavu · 18°C · Steady rain expected',
    accent: 'from-sky-500 to-brand-600',
    ctaLabel: 'See all weather tools',
    ctaHref: '#/features',
  },
  {
    tag: '02 · AI Plant Doctor & Voice Advisor',
    icon: Microscope,
    title: 'Snap a sick leaf. Get treatment steps in seconds.',
    body: 'Spot brown spots, wilting or pests early. Photograph a leaf right in your field and MuhinziAlert identifies the likely crop disease, gives practical treatment steps in Kinyarwanda, English or French, and reminds you when to re-check.',
    bullets: [
      'Instant leaf-photo diagnosis with follow-up health check reminders',
      'Talk or type with the AI farm assistant in Kinyarwanda, English or French',
      'Anonymous alerts when neighbours in your sector report a crop disease',
    ],
    image: '/images/story-plant-doctor.jpg',
    imageAlt: 'Rwandan farmer photographing a green bean leaf with an Android smartphone',
    badgeTitle: 'AI Plant Doctor · Leaf Scanned',
    badgeSub: 'Step-by-step care in EN · RW · FR',
    accent: 'from-lime-500 to-emerald-600',
    ctaLabel: `Download APK v${APK_VERSION}`,
    ctaHref: APK_DOWNLOAD_URL,
    download: true,
  },
  {
    tag: '03 · Any Phone · Zero Internet',
    icon: PhoneCall,
    title: `No smartphone? Dial ${USSD_CODE} and stay protected.`,
    body: 'Every Rwandan farmer deserves timely weather warnings, even without a smartphone or mobile data. Dial our USSD code on MTN or Airtel, choose your village and crop in 30 seconds, and get weather updates and weekly tips straight by SMS.',
    bullets: [
      'Works on every basic keypad phone across MTN & Airtel Rwanda',
      'Complete 5-level registration: Province → District → Sector → Cell → Village',
      'Heavy-rain SMS warnings & weekly crop tips with zero internet needed',
    ],
    image: '/images/story-ussd.jpg',
    imageAlt: 'Smiling Rwandan farmer reading an SMS alert on a keypad phone in terraced coffee and banana hills',
    badgeTitle: `Dial ${USSD_CODE} · 0 MB Data`,
    badgeSub: 'Instant SMS alerts on any phone',
    accent: 'from-amber-500 to-orange-600',
    ctaLabel: 'See USSD registration steps',
    ctaHref: '#/how-it-works',
  },
  {
    tag: '04 · Harvest, Market Prices & Farm Diary',
    icon: Store,
    title: 'Sell at a fair price and track every harvest',
    body: 'Check recent crop prices in markets near you before heading out to sell, calculate exact seed and fertilizer amounts for your plot size, and keep a private farm diary that stays saved on your phone even when offline.',
    bullets: [
      'Up-to-date local crop market prices before you negotiate with buyers',
      'Seed & fertilizer input calculator sized to your exact plot area',
      'Offline farm diary for planting dates, expenses and harvest records',
    ],
    image: '/images/story-harvest.jpg',
    imageAlt: 'Woven baskets of freshly harvested red beans, golden maize and Irish potatoes in sunny Rwandan hills',
    badgeTitle: 'Market Prices · Nearby',
    badgeSub: 'Beans · Maize · Irish Potatoes · Cassava',
    accent: 'from-emerald-600 to-brand-800',
    ctaLabel: 'Explore how it works',
    ctaHref: '#/how-it-works',
  },
]

export function HomePage() {
  const [copied, setCopied] = useState(false)

  const copyUssd = () => {
    navigator.clipboard?.writeText(USSD_CODE).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="overflow-x-clip">
      {/* ---------------- CINEMATIC HERO ---------------- */}
      <section className="relative flex min-h-[88vh] items-center overflow-hidden bg-forest-950 text-white">
        {/* Full-bleed golden-hour Rwandan terraced hills photo with gentle zoom */}
        <img
          src="/images/hero-rwanda-farm.jpg"
          alt="Sunlit terraced green hills of Rwanda"
          className="hero-zoom pointer-events-none absolute inset-0 size-full object-cover object-center opacity-60"
        />

        {/* Editorial dark forest scrim for crisp readability */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-forest-950/95 via-forest-950/78 to-forest-950/40" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-forest-950/55" />
        <div className="grain pointer-events-none absolute inset-0 opacity-45" />

        {/* Soft glowing sunlight orbs */}
        <div className="animate-blob pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-lime-400/15 blur-3xl" />
        <div className="animate-blob pointer-events-none absolute right-10 bottom-10 size-80 rounded-full bg-amber-400/15 blur-3xl [animation-delay:6s]" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 md:pt-16 md:pb-24 lg:grid-cols-12 lg:gap-8 lg:px-8">
          {/* Left hero copy */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/35 bg-forest-950/65 px-4 py-1.5 text-xs font-bold text-lime-200 shadow-lg backdrop-blur-md">
              <span className="relative flex size-2">
                <span className="animate-pulse-ring absolute inline-flex size-full rounded-full bg-lime-400" />
                <span className="relative inline-flex size-2 rounded-full bg-lime-400" />
              </span>
              <span>Android APK v{APK_VERSION} &amp; USSD {USSD_CODE} · Live across all 30 districts</span>
            </div>

            <h1 className="mt-6 font-[var(--font-display)] text-4xl leading-[1.05] font-extrabold tracking-tight drop-shadow sm:text-5xl lg:text-[62px]">
              Smart farming alerts for{' '}
              <span className="text-gradient">every Rwandan farmer.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
              Know when rain is coming, when to plant, how to treat sick crops with an AI plant doctor, and what nearby
              markets pay — on the <strong className="text-white">MuhinziAlert Android app</strong> or on{' '}
              <strong className="text-lime-300">any phone without internet</strong> by dialing{' '}
              <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-sm font-bold text-lime-200 ring-1 ring-white/20">
                {USSD_CODE}
              </span>
              .
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#/app"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-400 px-6 py-4 text-sm font-extrabold text-forest-950 shadow-xl shadow-lime-400/25 transition hover:scale-[1.02] hover:brightness-105 active:scale-[0.98]">
                <Smartphone size={18} strokeWidth={2.5} />
                Open Farmer Web App
              </a>

              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILENAME}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-forest-950/65 px-5 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:border-lime-300/50 hover:bg-forest-900/80">
                <Download size={17} className="text-lime-300" />
                Download APK (v{APK_VERSION})
              </a>

              <a
                href="#/how-it-works"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:border-lime-300/40 hover:bg-white/15">
                <PhoneCall size={17} className="text-lime-300" />
                USSD {USSD_CODE}
              </a>
            </div>

            {/* Trust pills */}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-emerald-100/85">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-lime-400" /> Free Android app
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff size={15} className="text-lime-400" /> Works offline &amp; via SMS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BellRing size={15} className="text-lime-400" /> Kinyarwanda · English · French
              </span>
            </div>
          </div>

          {/* Right interactive phone mockup */}
          <div className="lg:col-span-5">
            <AppPhoneMockup />
          </div>
        </div>

        {/* Scroll down cue */}
        <a
          href="#story-showcase"
          onClick={(e) => {
            e.preventDefault()
            document.getElementById('story-showcase')?.scrollIntoView({ behavior: 'smooth' })
          }}
          className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-forest-950/60 px-4 py-1.5 text-xs font-semibold text-emerald-100/80 backdrop-blur transition hover:border-lime-300/40 hover:text-white md:inline-flex">
          <span>Scroll to explore</span>
          <ArrowDown size={13} className="animate-bounce text-lime-300" />
        </a>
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
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map((s, idx) => (
            <div
              key={s.label}
              style={{ '--reveal-delay': `${idx * 70}ms` } as CSSProperties}
              className="reveal-scale rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
              <p className="font-[var(--font-display)] text-3xl font-extrabold text-brand-700 sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-sm font-bold text-stone-900">{s.label}</p>
              <p className="mt-0.5 text-xs text-stone-500">{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- ALTERNATING SCROLL-REVEAL STORY SHOWCASE ---------------- */}
      <section id="story-showcase" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3.5 py-1 text-xs font-bold text-brand-700">
            <Sparkles size={13} /> From planting day to harvest
          </span>
          <h2 className="mt-3 font-[var(--font-display)] text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
            See how MuhinziAlert works in the field
          </h2>
          <p className="mt-3 text-sm text-stone-600 sm:text-base">
            Scroll through every part of the farming season — built to guide both smartphone users and basic-phone
            farmers across Rwanda.
          </p>
        </div>

        <div className="mt-14 space-y-20 lg:space-y-28">
          {STORIES.map((story, index) => {
            const Icon = story.icon
            // Row 0: Content LEFT, Image RIGHT; Row 1: Image LEFT, Content RIGHT; Row 2: Content LEFT, Image RIGHT...
            const imageOnLeft = index % 2 === 1

            return (
              <div
                key={story.title}
                className="grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
                {/* Text column */}
                <div
                  className={`lg:col-span-6 ${
                    imageOnLeft ? 'reveal-right lg:order-2' : 'reveal-left lg:order-1'
                  }`}>
                  <div className="inline-flex items-center gap-2 rounded-full bg-brand-100/90 px-3.5 py-1.5 text-xs font-bold text-brand-800">
                    <Icon size={14} className="text-brand-600" />
                    <span>{story.tag}</span>
                  </div>

                  <h3 className="mt-4 font-[var(--font-display)] text-2xl leading-tight font-extrabold tracking-tight text-stone-900 sm:text-3xl lg:text-4xl">
                    {story.title}
                  </h3>

                  <p className="mt-4 text-sm leading-relaxed text-stone-600 sm:text-base">{story.body}</p>

                  <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                    {story.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-600" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7">
                    <a
                      href={story.ctaHref}
                      download={story.download ? APK_FILENAME : undefined}
                      rel={story.download ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-700">
                      {story.download ? <Download size={16} /> : null}
                      <span>{story.ctaLabel}</span>
                      {!story.download ? <ArrowRight size={15} /> : null}
                    </a>
                  </div>
                </div>

                {/* Image column */}
                <div
                  style={{ '--reveal-delay': '110ms' } as CSSProperties}
                  className={`lg:col-span-6 ${
                    imageOnLeft ? 'reveal-left lg:order-1' : 'reveal-right lg:order-2'
                  }`}>
                  <div className="group relative">
                    {/* Decorative offset glow behind photo */}
                    <div
                      className={`pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br ${story.accent} opacity-15 blur-xl transition duration-500 group-hover:opacity-25`}
                    />

                    {/* Framed photograph */}
                    <div className="relative overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-stone-900 shadow-2xl">
                      <img
                        src={story.image}
                        alt={story.imageAlt}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-950/65 via-transparent to-transparent" />

                      {/* Floating glassmorphic live caption badge on image */}
                      <div className="absolute right-4 bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-white/20 bg-forest-950/75 px-4 py-3 text-white shadow-xl backdrop-blur-md">
                        <span
                          className={`grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${story.accent} text-white shadow`}>
                          <Icon size={19} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold">{story.badgeTitle}</p>
                          <p className="truncate text-xs text-emerald-100/80">{story.badgeSub}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ---------------- TWO WAYS TO BECOME A USER ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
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
          <div className="reveal-left relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-forest-900 via-brand-900 to-brand-800 p-7 text-white shadow-xl sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full bg-lime-400/15 px-3 py-1 text-xs font-bold text-lime-300 ring-1 ring-lime-400/30">
              <Smartphone size={14} /> Android App (APK v{APK_VERSION})
            </div>
            <h3 className="mt-4 font-[var(--font-display)] text-2xl font-extrabold">Full farm companion on Android</h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/80">
              Install directly on any Android phone. Get live 7-day weather, AI voice &amp; chat advisor, AI plant photo
              doctor, farm diary, market prices, input calculator, and free instant phone alerts.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-emerald-100/90">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-lime-400" /> Works offline with saved forecasts &amp; diary
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-lime-400" /> Free instant phone alerts + optional SMS backup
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
            className="reveal-right relative overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-lime-50 p-7 text-stone-900 shadow-lg sm:p-9">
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
                  <span
                    className={`grid size-11 place-items-center rounded-xl ring-1 ${tone.bg} ${tone.text} ${tone.ring} transition-transform duration-300 group-hover:scale-110`}>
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
          <div className="reveal-left lg:col-span-6">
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

          <div className="reveal-right lg:col-span-6" style={{ '--reveal-delay': '100ms' } as CSSProperties}>
            <UssdPhoneMockup />
          </div>
        </div>
      </section>

      {/* ---------------- FINAL DOWNLOAD CTA ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="reveal-scale relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-emerald-600 p-8 text-white shadow-2xl sm:p-12">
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
