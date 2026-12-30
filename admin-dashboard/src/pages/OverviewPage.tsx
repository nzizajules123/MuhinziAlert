import {
  ArrowRight,
  Bug,
  Languages,
  MapPin,
  Megaphone,
  MessageSquareHeart,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sprout,
  Star,
  ThumbsUp,
  Users,
  Wheat,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { api, type Overview } from '../api'
import { cropLabel, formatDate, LANG_LABELS, pick } from '../constants'
import { at, useAdminLang } from '../i18n'
import { BarList, Button, Card, ErrorNote, Skeleton, SplitBar, Stat } from '../ui'

const pct = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0)

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview">
      <Skeleton className="h-40 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  )
}

export function OverviewPage() {
  const [lang] = useAdminLang()
  const txt = at(lang)
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get<Overview>('/admin/overview')
      .then((d) => {
        if (!active) return
        setData(d)
        setError(null)
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setRefreshing(false))
    return () => {
      active = false
    }
  }, [reload])

  const refresh = () => {
    setRefreshing(true)
    setReload((n) => n + 1)
  }

  if (error && !data) return <ErrorNote error={error} />
  if (!data) return <OverviewSkeleton />
  const f = data.farmers
  const s = data.scans
  const fb = data.feedback

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-emerald-600 p-6 text-white shadow-lg shadow-brand-900/10 sm:p-8">
        <div className="pointer-events-none absolute -top-16 -right-10 size-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full bg-lime-300/10 blur-3xl" />
        <Sprout className="pointer-events-none absolute right-6 bottom-4 hidden size-36 text-white/10 sm:block" strokeWidth={1.2} />
        <div className="relative">
          <p className="text-sm font-medium text-white/75">{greeting()}, admin</p>
          <h2 className="mt-1 max-w-2xl text-2xl font-extrabold tracking-tight sm:text-3xl">
            {f.total} farmer{f.total === 1 ? '' : 's'} registered · {fb.new} new feedback · {data.announcements.live} live announcement{data.announcements.live === 1 ? '' : 's'}
          </h2>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-white/75">
            <ShieldCheck size={15} /> Totals only: farmers' names and phone numbers are never shown here.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#/admin/announcements" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50">
              <Megaphone size={16} /> New announcement
            </a>
            <a href="#/admin/feedback" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/25">
              <MessageSquareHeart size={16} /> Read feedback
              {fb.new > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-[11px] font-bold">{fb.new}</span>}
            </a>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">At a glance</h2>
        <div className="flex items-center gap-3">
          <span className="text-xs text-stone-500">{formatDate(data.generatedAt, lang)}</span>
          <Button variant="outline" small onClick={refresh} disabled={refreshing}>
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> {txt.common.refresh}
          </Button>
        </div>
      </div>
      <ErrorNote error={error} />
      {data.farming && <section className="space-y-4">
        <h2 className="text-lg font-bold">Farm activity</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat tone="green" icon={<Sprout size={19} />} label="Animals recorded" value={data.farming.animals} hint="Across synced farmer profiles" />
          <Stat tone="blue" icon={<Users size={19} />} label="Livestock groups" value={data.farming.groups} />
          <Stat tone="green" icon={<Sprout size={19} />} label="Trees recorded" value={data.farming.trees} />
          <Stat tone="amber" icon={<Wheat size={19} />} label="Tree plots" value={data.farming.treePlots} />
        </div>
        <Card icon={<Sprout size={17} />} title="Livestock groups by species" subtitle="Synced groups across farmer profiles">
          <BarList items={data.farming.bySpecies} empty="No livestock groups synced yet" />
        </Card>
      </section>}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="green" icon={<Users size={19} />} label="Registered farmers" value={f.total} hint={`${f.app} in the app · ${f.ussd} by USSD`} meter={{ value: pct(f.app, f.total), label: 'Using the app' }} />
        <Stat tone="blue" icon={<Smartphone size={19} />} label="SMS alerts on" value={f.smsOn} hint={`${f.weeklyTipsOn} get Monday tips`} meter={{ value: pct(f.smsOn, f.total), label: 'Of all farmers' }} />
        <Stat tone="rose" icon={<Bug size={19} />} label="Plant checks · 30 days" value={s.last30Days} hint={`${s.sick} found a problem`} meter={{ value: pct(s.sick, s.last30Days), label: 'Plants with a problem' }} />
        <Stat
          tone="amber"
          icon={<Star size={19} />}
          label="Feedback"
          value={fb.total}
          hint={
            fb.averageRating ? (
              <span className="inline-flex items-center gap-1">
                <Star size={12} className="fill-amber-400 text-amber-400" /> {fb.averageRating} average rating · {fb.new} new
              </span>
            ) : (
              `${fb.new} new`
            )
          }
          meter={fb.averageRating ? { value: (fb.averageRating / 5) * 100, label: 'Satisfaction' } : undefined}
        />
      </div>

      {/* Farmers */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" icon={<MapPin size={17} />} title="Farmers by district" subtitle="Where registered farmers are" action={<span className="text-xs font-semibold text-stone-400">{f.byDistrict.length} districts</span>}>
          <BarList items={f.byDistrict} empty="No farmers yet" max={10} ranked />
        </Card>
        <div className="grid gap-4">
          <Card icon={<Smartphone size={17} />} title="How farmers join" subtitle="Smartphone app or any phone (USSD)">
            <SplitBar
              items={[
                { name: 'App', count: f.app },
                { name: 'USSD *384*7507#', count: f.ussd },
              ]}
              empty="No farmers yet"
            />
          </Card>
          <Card icon={<Languages size={17} />} title="App language">
            <SplitBar
              items={(['rw', 'en', 'fr'] as const).map((l) => ({ name: LANG_LABELS[l], count: f.byLanguage.find((x) => x.name === l)?.count ?? 0 }))}
              empty="No farmers yet"
            />
          </Card>
        </div>
      </div>

      {/* Plant health */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card icon={<Bug size={17} />} title="Plant problems found" subtitle="AI plant doctor, last 30 days">
          <BarList items={s.topProblems} empty="No problems reported in the last 30 days" ranked />
        </Card>
        <Card icon={<MapPin size={17} />} title="Problems by district" subtitle="Where sick plants were found, last 30 days">
          <BarList items={s.byDistrict} empty="No problems reported in the last 30 days" />
        </Card>
      </div>

      {/* Product */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          icon={<ThumbsUp size={17} />}
          title="Most wanted features"
          subtitle="Farmers' votes in the app"
          action={
            <a href="#/admin/ideas" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">
              Manage <ArrowRight size={13} />
            </a>
          }>
          <BarList items={data.ideas.map((i) => ({ name: pick(i.title, lang), count: i.votes }))} empty="No feature ideas yet. Add some under Feature ideas." format={(n) => txt.common.votes(n)} ranked />
        </Card>
        <Card icon={<Wheat size={17} />} title="Crops grown" subtitle="Farmers growing each crop">
          <BarList items={f.byCrop.map((c) => ({ ...c, name: cropLabel(c.name, lang) }))} empty="No crops yet" />
        </Card>
      </div>

      {f.byMode && f.byMode.length > 0 && (
        <Card icon={<Sprout size={17} />} title="Farmers by farm mode" subtitle="Aggregate totals only (crops, livestock, trees, mixed)">
          <SplitBar items={f.byMode} empty="No mode data yet" />
        </Card>
      )}
    </div>
  )
}
