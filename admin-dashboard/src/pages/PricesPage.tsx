import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  MapPin,
  Megaphone,
  Minus,
  RefreshCw,
  Search,
  Store,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { api, type CropMarketPrice, type Lang, type MarketPricesResponse } from '../api'
import { cropLabel, DISTRICTS } from '../constants'
import { at, MONTHS_SHORT, useAdminLang } from '../i18n'
import { Badge, Button, Card, ErrorNote, inputClass, Skeleton } from '../ui'

const LEVEL_TONE: Record<CropMarketPrice['level'], 'red' | 'green' | 'amber' | 'neutral'> = {
  high: 'amber',
  normal: 'green',
  low: 'red',
  unknown: 'neutral',
}

function formatRwf(n: number | null | undefined) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  return `${Math.round(n).toLocaleString()} RWF`
}

function formatMonth(ym: string | undefined, lang: Lang = 'en') {
  if (!ym || !ym.includes('-')) return ym || '—'
  const [y, m] = ym.split('-')
  return `${MONTHS_SHORT[lang][Number(m) - 1] || m} ${y}`
}

function Sparkline({ series, lang }: { series: { month: string; price: number }[]; lang: Lang }) {
  if (!series.length) return null
  const max = Math.max(...series.map((s) => s.price), 1)
  const min = Math.min(...series.map((s) => s.price))
  const span = Math.max(max - min, 1)
  return (
    <div className="mt-3 flex h-12 items-end gap-1" aria-label="12-month price trend">
      {series.map((pt, i) => {
        const pct = 22 + Math.round(((pt.price - min) / span) * 78)
        const isLast = i === series.length - 1
        return (
          <div
            key={pt.month}
            title={`${formatMonth(pt.month, lang)}: ${formatRwf(pt.price)}/kg`}
            style={{ height: `${pct}%` }}
            className={`flex-1 rounded-t-sm transition ${
              isLast
                ? 'bg-brand-600 dark:bg-brand-400'
                : 'bg-brand-200 hover:bg-brand-400 dark:bg-brand-900/60 dark:hover:bg-brand-700'
            }`}
          />
        )
      })}
    </div>
  )
}

const DRAFT_KEY = 'muhinzi_admin_announcement_draft'

function openPriceAnnouncementDraft(draft: {
  lang: Lang
  title: string
  body: string
  districts: string[]
  crops: string[]
}) {
  const titleObj = { en: '', rw: '', fr: '', [draft.lang]: draft.title }
  const bodyObj = { en: '', rw: '', fr: '', [draft.lang]: draft.body }
  try {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        title: titleObj,
        body: bodyObj,
        link: '/market',
        districts: draft.districts,
        crops: draft.crops,
      }),
    )
  } catch {
    // ignore storage errors
  }
  window.location.hash = '#/admin/announcements'
}

export function PricesPage() {
  const [lang] = useAdminLang()
  const txt = at(lang)
  const [district, setDistrict] = useState('')
  const [query, setQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [data, setData] = useState<MarketPricesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const qs = district ? `?district=${encodeURIComponent(district)}` : ''
    api
      .get<MarketPricesResponse>(`/admin/prices${qs}`)
      .then((res) => {
        if (!active) return
        setData(res)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Could not load product prices')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [district, reloadKey])

  const changeDistrict = (next: string) => {
    setLoading(true)
    setDistrict(next)
  }

  const refresh = () => {
    setLoading(true)
    setReloadKey((k) => k + 1)
  }

  const levelLabel = (lvl: CropMarketPrice['level']) =>
    lvl === 'high' ? txt.prices.aboveAvg : lvl === 'low' ? txt.prices.belowAvg : lvl === 'normal' ? txt.prices.normal : txt.common.noData

  const crops = (data?.crops || []).filter((c) => {
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return (
      cropLabel(c.crop, lang).toLowerCase().includes(q) ||
      cropLabel(c.crop, 'en').toLowerCase().includes(q) ||
      c.markets.some((m) => m.market.toLowerCase().includes(q) || m.district.toLowerCase().includes(q))
    )
  })

  const available = (data?.crops || []).filter((c) => c.markets.length > 0)
  const highest = [...available].sort((a, b) => (b.markets[0]?.latest.price || 0) - (a.markets[0]?.latest.price || 0))[0]
  const highCount = available.filter((c) => c.level === 'high').length

  const announceSummary = () => {
    const place = district || 'Rwanda'
    const lines = available
      .slice(0, 5)
      .map((c) => `${cropLabel(c.crop, lang)}: ${formatRwf(c.markets[0]?.latest.price ?? c.national?.median)}/kg`)
      .join(', ')
    const asOf = data?.dataAsOf ? ` (${formatMonth(data.dataAsOf, lang)})` : ''
    const title =
      lang === 'rw'
        ? `Ibiciro ku isoko${district ? ` · ${district}` : ''}`
        : lang === 'fr'
          ? `Prix du marché${district ? ` · ${district}` : ''}`
          : `Market prices update${district ? ` · ${district}` : ''}`
    const body =
      lang === 'rw'
        ? lines
          ? `Ibiciro biheruka muri ${place}${asOf}: ${lines}. Fungura Ibiciro ku isoko muri MuhinziAlert ugereranye mbere yo kugurisha.`
          : `Reba ibiciro biheruka ku isoko muri ${place} muri MuhinziAlert.`
        : lang === 'fr'
          ? lines
            ? `Derniers prix de détail à ${place}${asOf} : ${lines}. Ouvrez Prix du marché dans MuhinziAlert avant de vendre.`
            : `Consultez les derniers prix du marché à ${place} dans MuhinziAlert.`
          : lines
            ? `Latest retail crop prices in ${place}${asOf}: ${lines}. Open Market prices in MuhinziAlert to compare nearby markets before selling.`
            : `Check the latest crop market prices in ${place} inside MuhinziAlert before selling.`
    openPriceAnnouncementDraft({
      lang,
      title,
      body,
      districts: district ? [district] : [],
      crops: [],
    })
  }

  const announceCrop = (item: CropMarketPrice) => {
    const main = item.markets[0]
    const name = cropLabel(item.crop, lang)
    const price = formatRwf(main?.latest.price ?? item.national?.median)
    const place = main ? `${main.market} (${main.district})` : district || 'Rwanda'
    const ch = main?.change3m
    const title =
      lang === 'rw'
        ? `Igiciro cya ${name}${district ? ` · ${district}` : ''}`
        : lang === 'fr'
          ? `Prix : ${name}${district ? ` · ${district}` : ''}`
          : `${name} price update${district ? ` · ${district}` : ''}`
    const body =
      lang === 'rw'
        ? `${name} ubu ni ${price}/kg muri ${place}${ch ? ` (${ch > 0 ? `+${ch}%` : `${ch}%`} mu mezi 3)` : ''}.${item.national?.median ? ` Impuzandengo y'igihugu ni ${formatRwf(item.national.median)}/kg.` : ''} Reba Ibiciro ku isoko muri MuhinziAlert.`
        : lang === 'fr'
          ? `${name} : actuellement ${price}/kg à ${place}${ch ? ` (${ch > 0 ? `+${ch}%` : `${ch}%`} sur 3 mois)` : ''}.${item.national?.median ? ` Médiane nationale : ${formatRwf(item.national.median)}/kg.` : ''} Consultez Prix du marché dans MuhinziAlert.`
          : `${name} is currently ${price}/kg in ${place}${ch ? ` (${ch > 0 ? `+${ch}%` : `${ch}%`} over 3 months)` : ''}.${item.national?.median ? ` National median is ${formatRwf(item.national.median)}/kg.` : ''} Check Market prices in MuhinziAlert before selling.`
    openPriceAnnouncementDraft({
      lang,
      title,
      body,
      districts: district ? [district] : [],
      crops: [item.crop],
    })
  }

  return (
    <div className="space-y-6">
      {/* Filter & action toolbar */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300">
              <MapPin size={15} className="text-brand-600 dark:text-brand-400" />
              <select
                value={district}
                onChange={(e) => changeDistrict(e.target.value)}
                aria-label="Filter by district"
                className={`${inputClass} w-48`}>
                <option value="">{txt.common.allRwanda}</option>
                {[...DISTRICTS].sort().map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <div className="relative min-w-[200px] flex-1 max-w-xs">
              <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={txt.common.searchCropOrMarket}
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" small onClick={refresh} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> {txt.common.refresh}
            </Button>
            <Button small onClick={announceSummary} disabled={loading && !data}>
              <Megaphone size={14} /> {txt.prices.announceUpdate}
            </Button>
          </div>
        </div>
      </Card>

      <ErrorNote error={error} />

      {/* Top KPI summary */}
      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        data && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">{txt.prices.productsTracked}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{available.length}</p>
              <p className="mt-0.5 text-xs text-stone-500">{txt.prices.retailUnit}</p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">{txt.prices.latestReport}</p>
              <p className="mt-1 text-2xl font-extrabold">{formatMonth(data.dataAsOf, lang)}</p>
              <p className="mt-0.5 truncate text-xs text-stone-500" title={data.source}>
                {data.source}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">{txt.prices.highestPrice}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">
                {highest ? formatRwf(highest.markets[0]?.latest.price) : '—'}
              </p>
              <p className="mt-0.5 text-xs text-stone-500">
                {highest ? `${cropLabel(highest.crop, lang)} · ${highest.markets[0]?.market}` : txt.common.noData}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">{txt.prices.trendingHigh}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{highCount}</p>
              <p className="mt-0.5 text-xs text-stone-500">
                {district ? txt.prices.nearestTo(district) : txt.prices.acrossRwanda}
              </p>
            </Card>
          </div>
        )
      )}

      {/* Crop price cards */}
      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-60" />
          ))}
        </div>
      ) : crops.length === 0 ? (
        <Card className="py-12 text-center">
          <Store size={28} className="mx-auto text-stone-400" />
          <p className="mt-3 text-sm font-bold">{txt.prices.emptyTitle}</p>
          <p className="mt-1 text-xs text-stone-500">
            {query ? txt.prices.emptySearch(query) : txt.prices.emptyNone}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {crops.map((item) => {
            const main = item.markets[0]
            const change = main?.change3m
            return (
              <Card key={item.crop} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-extrabold">{cropLabel(item.crop, lang)}</h2>
                        <Badge tone={LEVEL_TONE[item.level]}>{levelLabel(item.level)}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                        {main ? `${main.market} (${main.district})` : txt.prices.noRecentReport}
                        {main?.distanceKm != null ? ` · ${txt.prices.kmAway(main.distanceKm)}` : ''}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold text-brand-700 tabular-nums dark:text-brand-300">
                        {formatRwf(main?.latest.price ?? item.national?.median)}
                        <span className="text-xs font-semibold text-stone-400"> /kg</span>
                      </p>
                      {change !== null && change !== undefined && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
                            change > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : change < 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-stone-400'
                          }`}>
                          {change > 0 ? <ArrowUpRight size={13} /> : change < 0 ? <ArrowDownRight size={13} /> : <Minus size={13} />}
                          {change > 0 ? `+${change}%` : `${change}%`} (3 mo)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Sparkline */}
                  {main && <Sparkline series={main.series} lang={lang} />}

                  {/* Stats row */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-2.5 text-xs dark:bg-white/[0.03]">
                    <div>
                      <p className="text-[11px] text-stone-500">{txt.prices.nationalMedian}</p>
                      <p className="font-bold tabular-nums">{formatRwf(item.national?.median)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-stone-500">{txt.prices.range12m}</p>
                      <p className="font-bold tabular-nums">
                        {main ? `${main.min12.toLocaleString()}–${main.max12.toLocaleString()}` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-stone-500">{txt.prices.bestSellMonth}</p>
                      <p className="inline-flex items-center gap-1 font-bold">
                        <Calendar size={11} className="text-brand-600 dark:text-brand-400" />
                        {item.bestMonth ? MONTHS_SHORT[lang][item.bestMonth - 1] : txt.prices.steady}
                      </p>
                    </div>
                  </div>

                  {/* Nearby markets breakdown */}
                  {item.markets.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-stone-100 pt-3 dark:border-white/[0.06]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-stone-400 uppercase">
                          <TrendingUp size={12} /> {txt.prices.reportingMarkets}
                        </p>
                        <button
                          type="button"
                          onClick={() => announceCrop(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-200 dark:hover:bg-brand-900/70">
                          <Megaphone size={11} /> {txt.prices.announceOne}
                        </button>
                      </div>
                      {item.markets.map((m) => (
                        <div key={m.market} className="flex items-center justify-between text-xs">
                          <span className="truncate text-stone-700 dark:text-stone-300">
                            {m.market}{' '}
                            <span className="text-stone-400">
                              · {m.district}
                              {m.distanceKm != null ? ` (${m.distanceKm} km)` : ''}
                            </span>
                          </span>
                          <span className="shrink-0 font-bold tabular-nums">
                            {formatRwf(m.latest.price)}
                            <span className="ml-1 text-[11px] font-normal text-stone-400">({formatMonth(m.latest.month, lang)})</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
