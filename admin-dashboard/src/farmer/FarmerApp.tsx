import {
  AlertTriangle,
  BellRing,
  Calculator,
  CalendarDays,
  Check,
  CheckCircle2,
  CloudRain,
  CloudSun,
  Globe,
  HeartPulse,
  Info,
  Leaf,
  MapPin,
  Monitor,
  Moon,
  NotebookPen,
  PhoneCall,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Store,
  Sun,
  Trash2,
  Trees,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'

import { API_URL, type MarketPricesResponse } from '../api'
import { useTheme, type ThemePref } from '../theme'
import {
  buildForecastAlerts,
  calculateInputs,
  computeFarmTelemetry,
  DEFAULT_INPUT_PRICES,
  fetchWeatherForDistrict,
  generateWeeklyPlan,
  getCropGuide,
  getCropLabel,
  getFallbackWeather,
  todayISO,
} from './agriEngine'
import { HealthScannerPanel } from './HealthScannerPanel'
import { buildLivestockAlerts, buildTreeAlerts, LIVESTOCK_SPECS, TREE_SPECS } from './livestockAndTrees'
import { LivestockPanel } from './LivestockPanel'
import {
  getCellsByLocation,
  getDistrictsByProvince,
  getProvinces,
  getSectorsByLocation,
  getVillagesByLocation,
} from './rwandaData'
import { uiText } from './strings'
import { TreesPanel } from './TreesPanel'
import type {
  AreaUnit,
  CatalogProduct,
  DiaryEntry,
  FarmMode,
  FarmProfile,
  FarmTask,
  LanguageCode,
  LivestockProfile,
  OutbreakItem,
  ScannerDomain,
  TaskCategory,
  TreePlot,
  WeatherData,
} from './types'
import { UssdSimulator } from './UssdSimulator'

type TabId = 'home' | 'crops' | 'livestock' | 'trees' | 'scanner' | 'calendar' | 'alerts' | 'tools' | 'ussd' | 'settings'

const PROFILE_KEY = 'muhinzi_web_profile_v1'
const TASKS_KEY = 'muhinzi_web_tasks_v1'
const DIARY_KEY = 'muhinzi_web_diary_v1'
const PRICES_KEY = 'muhinzi_web_input_prices_v1'

const PRESET_CROPS = ['beans', 'maize', 'irish_potatoes', 'cassava']
const ALL_CALC_CROPS = ['maize', 'beans', 'irish_potatoes', 'cassava', 'sorghum', 'soybean', 'wheat', 'rice']
const TASK_CATEGORIES: TaskCategory[] = ['planting', 'fertilizer', 'weeding', 'spraying', 'irrigation', 'scouting', 'harvest', 'other']

const DEFAULT_PROFILE: FarmProfile = {
  language: 'en',
  province: 'North',
  district: 'Musanze',
  sector: 'Muhoza',
  cell: 'Kigombe',
  village: 'Kigombe',
  crops: ['beans', 'maize', 'irish_potatoes'],
  modes: ['crops', 'livestock', 'trees'],
  livestockProfiles: [],
  treePlots: [],
  farmSize: 25,
  farmSizeUnit: 'are',
  phoneNumber: '+250788000123',
  smsEnabled: true,
  updatedAt: new Date().toISOString(),
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function conditionIcon(condition: WeatherData['forecast'][number]['condition']) {
  if (condition === 'sunny') return Sun
  if (condition === 'partly_cloudy') return CloudSun
  return CloudRain
}

export default function FarmerApp() {
  const [profile, setProfile] = useState<FarmProfile>(() => loadJson(PROFILE_KEY, DEFAULT_PROFILE))
  const [tasks, setTasks] = useState<FarmTask[]>(() => loadJson(TASKS_KEY, []))
  const [diary, setDiary] = useState<DiaryEntry[]>(() => loadJson(DIARY_KEY, []))
  const [inputPrices, setInputPrices] = useState<Record<string, number>>(() => loadJson(PRICES_KEY, DEFAULT_INPUT_PRICES))

  const [tab, setTab] = useState<TabId>('home')
  const [modeFilter, setModeFilter] = useState<'all' | FarmMode>('all')
  const [weather, setWeather] = useState<WeatherData>(() => getFallbackWeather(profile.district, profile.sector, profile.language))
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [selectedCrop, setSelectedCrop] = useState<string>(profile.crops[0] || 'beans')
  const [speaking, setSpeaking] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  // Calendar form
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDate, setTaskDate] = useState(todayISO)
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('planting')

  // Market prices + catalog
  const [market, setMarket] = useState<MarketPricesResponse | null>(null)
  const [marketLoading, setMarketLoading] = useState(false)
  const [marketError, setMarketError] = useState<string | null>(null)
  const [catalog, setCatalog] = useState<CatalogProduct[]>([])

  // Outbreaks
  const [outbreakDomain, setOutbreakDomain] = useState<'all' | ScannerDomain>('all')
  const [outbreaks, setOutbreaks] = useState<OutbreakItem[]>([])
  const [outbreaksLoading, setOutbreaksLoading] = useState(false)
  const [reportDomain, setReportDomain] = useState<ScannerDomain>('livestock')
  const [reportSubject, setReportSubject] = useState('')
  const [reportProblem, setReportProblem] = useState('')
  const [reportSeverity, setReportSeverity] = useState<'low' | 'medium' | 'high'>('medium')
  const [reportNotice, setReportNotice] = useState<string | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)

  // Calculator
  const [calcCrop, setCalcCrop] = useState<string>(profile.crops[0] || 'beans')
  const [calcSize, setCalcSize] = useState<number>(profile.farmSize || 25)
  const [calcUnit, setCalcUnit] = useState<AreaUnit>(profile.farmSizeUnit || 'are')

  // Diary form
  const [diaryPlot, setDiaryPlot] = useState('Main plot')
  const [diaryKind, setDiaryKind] = useState<DiaryEntry['kind']>('planting')
  const [diarySummary, setDiarySummary] = useState('')
  const [diaryAmount, setDiaryAmount] = useState('')

  // Theme
  const [themePref, setThemePref] = useTheme()
  const txt = uiText(profile.language)

  useEffect(() => {
    document.title = `MuhinziAlert — ${txt.appTitle}`
  }, [txt.appTitle])

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
    } catch {
      // ignore storage errors
    }
  }, [profile])

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
    } catch {
      // ignore storage errors
    }
  }, [tasks])

  useEffect(() => {
    try {
      localStorage.setItem(DIARY_KEY, JSON.stringify(diary))
    } catch {
      // ignore storage errors
    }
  }, [diary])

  useEffect(() => {
    try {
      localStorage.setItem(PRICES_KEY, JSON.stringify(inputPrices))
    } catch {
      // ignore storage errors
    }
  }, [inputPrices])

  const refreshWeather = useCallback(async () => {
    setWeatherLoading(true)
    const data = await fetchWeatherForDistrict(profile.district, profile.sector, profile.language)
    setWeather(data)
    setWeatherLoading(false)
  }, [profile.district, profile.sector, profile.language])

  useEffect(() => {
    void refreshWeather()
  }, [refreshWeather])

  const activeModes: FarmMode[] = useMemo(
    () => (profile.modes && profile.modes.length > 0 ? profile.modes : ['crops']),
    [profile.modes],
  )
  const livestockProfiles: LivestockProfile[] = useMemo(
    () => profile.livestockProfiles ?? [],
    [profile.livestockProfiles],
  )
  const treePlots: TreePlot[] = useMemo(() => profile.treePlots ?? [], [profile.treePlots])

  const telemetry = useMemo(
    () => computeFarmTelemetry(profile.district, weather, profile.language),
    [profile.district, weather, profile.language],
  )
  const alerts = useMemo(() => {
    const cropAlerts = buildForecastAlerts(weather, profile.language, profile.district).map((a) => ({
      ...a,
      domain: 'crop' as ScannerDomain,
    }))
    const lvAlerts = activeModes.includes('livestock')
      ? buildLivestockAlerts(livestockProfiles, weather, profile.district, profile.language)
      : []
    const trAlerts = activeModes.includes('trees')
      ? buildTreeAlerts(treePlots, weather, profile.district, profile.language)
      : []
    const combined = [...cropAlerts, ...lvAlerts, ...trAlerts]
    if (modeFilter === 'all') return combined
    const wantedDomain: ScannerDomain = modeFilter === 'crops' ? 'crop' : modeFilter === 'livestock' ? 'livestock' : 'tree'
    return combined.filter((a) => a.domain === wantedDomain)
  }, [weather, profile.language, profile.district, activeModes, livestockProfiles, treePlots, modeFilter])

  const cropGuide = useMemo(() => getCropGuide(selectedCrop, profile.language), [selectedCrop, profile.language])
  const calcResult = useMemo(
    () => calculateInputs(calcCrop, calcSize, calcUnit, inputPrices),
    [calcCrop, calcSize, calcUnit, inputPrices],
  )

  const provinces = useMemo(() => getProvinces(), [])
  const districts = useMemo(() => getDistrictsByProvince(profile.province), [profile.province])
  const sectors = useMemo(() => getSectorsByLocation(profile.province, profile.district), [profile.province, profile.district])
  const cells = useMemo(() => getCellsByLocation(profile.province, profile.district, profile.sector), [profile.province, profile.district, profile.sector])
  const villages = useMemo(
    () => getVillagesByLocation(profile.province, profile.district, profile.sector, profile.cell),
    [profile.province, profile.district, profile.sector, profile.cell],
  )

  const loadMarketPrices = async () => {
    setMarketLoading(true)
    setMarketError(null)
    try {
      const crops = profile.crops.length ? profile.crops.join(',') : 'maize,beans,irish_potatoes,cassava'
      const [priceRes, catRes] = await Promise.all([
        fetch(`${API_URL}/market/prices?district=${encodeURIComponent(profile.district)}&crops=${encodeURIComponent(crops)}`),
        fetch(`${API_URL}/market/catalog`),
      ])
      if (catRes.ok) {
        const catData = (await catRes.json()) as { items?: CatalogProduct[] }
        if (Array.isArray(catData.items)) setCatalog(catData.items)
      }
      const data = (await priceRes.json()) as MarketPricesResponse & { error?: string }
      if (!priceRes.ok) throw new Error(data.error || `HTTP ${priceRes.status}`)
      setMarket(data)
    } catch (err) {
      setMarketError(err instanceof Error ? err.message : 'Market prices temporarily unavailable')
    } finally {
      setMarketLoading(false)
    }
  }

  const loadOutbreaks = useCallback(async () => {
    setOutbreaksLoading(true)
    try {
      const q = new URLSearchParams({
        district: profile.district,
        sector: profile.sector,
        domain: outbreakDomain,
      })
      const res = await fetch(`${API_URL}/outbreaks?${q.toString()}`)
      if (!res.ok) return
      const data = (await res.json()) as { items?: OutbreakItem[] }
      setOutbreaks(Array.isArray(data.items) ? data.items : [])
    } catch {
      // ignore transient network errors
    } finally {
      setOutbreaksLoading(false)
    }
  }, [profile.district, profile.sector, outbreakDomain])

  useEffect(() => {
    if (tab === 'alerts') void loadOutbreaks()
  }, [tab, loadOutbreaks])

  useEffect(() => {
    if (tab === 'alerts' && catalog.length === 0) {
      fetch(`${API_URL}/market/catalog`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { items?: CatalogProduct[] } | null) => {
          if (d?.items) setCatalog(d.items)
        })
        .catch(() => {})
    }
  }, [tab, catalog.length])

  const submitOutbreakReport = async (e: FormEvent) => {
    e.preventDefault()
    setReportError(null)
    setReportNotice(null)
    if (!reportProblem.trim()) return
    try {
      const res = await fetch(`${API_URL}/outbreaks/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          district: profile.district,
          sector: profile.sector,
          domain: reportDomain,
          subject: reportSubject.trim(),
          problem: reportProblem.trim(),
          severity: reportSeverity,
          language: profile.language,
        }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setReportProblem('')
      setReportSubject('')
      setReportNotice('Anonymous report submitted to neighboring farmers in your district.')
      void loadOutbreaks()
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Could not submit report')
    }
  }

  const toggleSpeak = (text: string) => {
    if (!('speechSynthesis' in window)) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = profile.language === 'fr' ? 'fr-FR' : profile.language === 'rw' ? 'rw-RW' : 'en-US'
    utter.onend = () => setSpeaking(false)
    utter.onerror = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utter)
    setSpeaking(true)
  }

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const addTask = (e: FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim()) return
    const next: FarmTask = {
      id: `t-${Date.now()}`,
      title: taskTitle.trim(),
      date: taskDate,
      category: taskCategory,
      crop: profile.crops[0],
      done: false,
      source: 'user',
      createdAt: new Date().toISOString(),
    }
    setTasks((prev) => [next, ...prev].sort((a, b) => a.date.localeCompare(b.date)))
    setTaskTitle('')
  }

  const autoPlan = () => {
    const generated = generateWeeklyPlan(weather, profile.crops[0] || 'beans', profile.language)
    const existingIds = new Set(tasks.map((t) => t.id))
    const fresh = generated.filter((g) => !existingIds.has(g.id))
    if (fresh.length) setTasks((prev) => [...prev, ...fresh].sort((a, b) => a.date.localeCompare(b.date)))
  }

  const addDiaryEntry = (e: FormEvent) => {
    e.preventDefault()
    if (!diarySummary.trim()) return
    const num = Number(diaryAmount)
    const entry: DiaryEntry = {
      id: `d-${Date.now()}`,
      date: todayISO(),
      plot: diaryPlot.trim() || 'Main plot',
      crop: profile.crops[0] || 'beans',
      kind: diaryKind,
      summary: diarySummary.trim(),
      amountRwf: diaryKind === 'expense' && Number.isFinite(num) && num > 0 ? Math.round(num) : undefined,
      quantityKg: diaryKind === 'harvest' && Number.isFinite(num) && num > 0 ? num : undefined,
    }
    setDiary((prev) => [entry, ...prev])
    setDiarySummary('')
    setDiaryAmount('')
  }

  const toggleCrop = (crop: string) => {
    setProfile((prev) => {
      const has = prev.crops.includes(crop)
      const next = has ? prev.crops.filter((c) => c !== crop) : [...prev.crops, crop]
      return { ...prev, crops: next.length ? next : ['beans'], updatedAt: new Date().toISOString() }
    })
  }

  const toggleMode = (mode: FarmMode) => {
    setProfile((prev) => {
      const cur: FarmMode[] = prev.modes && prev.modes.length > 0 ? prev.modes : ['crops']
      const has = cur.includes(mode)
      const next: FarmMode[] = has ? cur.filter((m) => m !== mode) : [...cur, mode]
      return { ...prev, modes: next.length ? next : ['crops'], updatedAt: new Date().toISOString() }
    })
  }

  const navItems: { id: TabId; label: string; icon: LucideIcon; badge?: number }[] = [
    { id: 'home', label: txt.tabs.home, icon: CloudSun },
    ...(activeModes.includes('crops') ? [{ id: 'crops' as TabId, label: txt.tabs.crops, icon: Leaf }] : []),
    ...(activeModes.includes('livestock')
      ? [{ id: 'livestock' as TabId, label: 'Livestock', icon: HeartPulse, badge: livestockProfiles.length || undefined }]
      : []),
    ...(activeModes.includes('trees')
      ? [{ id: 'trees' as TabId, label: 'Trees', icon: Trees, badge: treePlots.length || undefined }]
      : []),
    { id: 'scanner', label: 'Scanner', icon: Stethoscope },
    { id: 'calendar', label: txt.tabs.calendar, icon: CalendarDays, badge: tasks.filter((t) => !t.done).length || undefined },
    { id: 'alerts', label: txt.tabs.alerts, icon: BellRing, badge: alerts.filter((a) => a.severity === 'danger').length || undefined },
    { id: 'tools', label: txt.tabs.tools, icon: Calculator },
    { id: 'ussd', label: txt.tabs.ussd, icon: PhoneCall },
    { id: 'settings', label: txt.tabs.settings, icon: Settings },
  ]

  const scoreColor =
    telemetry.plantingScore >= 75
      ? 'text-lime-300'
      : telemetry.plantingScore >= 55
        ? 'text-amber-300'
        : 'text-rose-300'

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-forest-950 text-white backdrop-blur dark:border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-lime-400 to-brand-600 text-forest-950">
              <Sprout size={19} strokeWidth={2.5} />
            </span>
            <div className="leading-tight">
              <span className="block font-[var(--font-display)] text-base font-extrabold">
                Muhinzi<span className="text-lime-300">Alert</span>
              </span>
              <span className="block text-[10px] font-semibold tracking-wider text-emerald-200/75 uppercase">{txt.appTitle}</span>
            </div>
          </a>

          <div className="flex items-center gap-2">
            {/* Language quick toggle */}
            <div className="hidden items-center gap-0.5 rounded-full bg-white/10 p-0.5 sm:flex">
              {(['rw', 'en', 'fr'] as LanguageCode[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setProfile((p) => ({ ...p, language: l }))}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase transition ${profile.language === l ? 'bg-lime-400 text-forest-950' : 'text-emerald-100 hover:bg-white/10'}`}>
                  {l}
                </button>
              ))}
            </div>
            <a
              href="#/"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-white/10">
              <Globe size={13} />
              <span className="hidden sm:inline">{txt.backSite}</span>
            </a>
            <a
              href="#/admin"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-white/10">
              <ShieldCheck size={13} className="text-lime-300" />
              <span className="hidden sm:inline">{txt.adminLink}</span>
            </a>
          </div>
        </div>

        {/* Tab strip */}
        <div className="border-t border-white/10 bg-forest-900/90">
          <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 py-2 sm:px-6" aria-label="Farmer app navigation">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active ? 'bg-lime-400 text-forest-950 shadow-sm' : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`}>
                  <Icon size={15} />
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-extrabold ${active ? 'bg-forest-950 text-lime-300' : 'bg-rose-500 text-white'}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {/* ---------------- HOME TAB ---------------- */}
        {tab === 'home' && (
          <div className="space-y-6">
            {/* Mode Filter Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {([
                { id: 'all', label: 'All modes' },
                { id: 'crops', label: 'Crops' },
                { id: 'livestock', label: 'Livestock' },
                { id: 'trees', label: 'Trees' },
              ] as const).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setModeFilter(chip.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    modeFilter === chip.id
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-white/10 dark:bg-stone-900 dark:text-stone-300'
                  }`}>
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Hero weather card */}
            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-forest-950 via-brand-900 to-sky-900 p-6 text-white shadow-xl sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-lime-200">
                    <MapPin size={13} />
                    <span>
                      {profile.district} · {profile.sector}
                    </span>
                  </div>
                  <div className="mt-4 flex items-end gap-4">
                    <span className="font-[var(--font-display)] text-5xl font-extrabold tracking-tight sm:text-6xl">
                      {weather.temperature}°C
                    </span>
                    <div className="pb-1">
                      <p className="text-lg font-bold">{weather.conditionLabel}</p>
                      <p className="text-xs text-emerald-100/80">
                        {weather.isLive ? txt.live : txt.offline} · {weather.lastUpdated}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-3">
                  <button
                    type="button"
                    onClick={() => void refreshWeather()}
                    disabled={weatherLoading}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-60">
                    <RefreshCw size={13} className={weatherLoading ? 'animate-spin' : ''} />
                    {txt.refresh}
                  </button>
                  <div className="rounded-2xl border border-white/15 bg-black/25 px-5 py-3 text-right backdrop-blur">
                    <p className="text-[11px] font-bold tracking-wider text-emerald-200/80 uppercase">{txt.plantingStatus}</p>
                    <p className={`font-[var(--font-display)] text-3xl font-extrabold ${scoreColor}`}>
                      {telemetry.plantingScore} <span className="text-base text-white/70">/ 100</span>
                    </p>
                    <p className="text-xs font-bold text-white">{telemetry.plantingVerdict}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: txt.rainChance, value: `${weather.rainChance}% (${weather.rainMm} mm)` },
                  { label: txt.weeklyRain, value: `${telemetry.cumulativeRainMm} mm` },
                  { label: txt.soilMoisture, value: telemetry.soilMoistureLabel },
                  { label: txt.diseaseRisk, value: telemetry.diseaseRiskLabel },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/10 p-3.5 backdrop-blur">
                    <p className="text-[11px] font-semibold text-emerald-100/75">{stat.label}</p>
                    <p className="mt-1 text-base font-extrabold">{stat.value}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 7-day forecast */}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-extrabold">{txt.sevenDay}</h2>
                <span className="text-xs font-semibold text-stone-500">{telemetry.seasonName}</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {weather.forecast.map((d, idx) => {
                  const Icon = conditionIcon(d.condition)
                  return (
                    <div
                      key={d.date}
                      className={`rounded-2xl border p-3 text-center transition ${
                        idx === 0
                          ? 'border-brand-300 bg-brand-50 dark:border-brand-600 dark:bg-brand-900/30'
                          : 'border-stone-200/80 bg-stone-50 dark:border-white/10 dark:bg-white/[0.03]'
                      }`}>
                      <p className="text-xs font-extrabold">{d.dayLabel}</p>
                      <Icon size={22} className="mx-auto my-2 text-sky-600 dark:text-sky-400" />
                      <p className="text-sm font-extrabold">
                        {d.tempMax}° <span className="font-normal text-stone-400">{d.tempMin}°</span>
                      </p>
                      <p className="mt-1 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        {d.rainChance}% · {d.rainMm}mm
                      </p>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* Zone profile + active alerts */}
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
                <p className="text-[11px] font-bold tracking-wider text-brand-700 uppercase dark:text-lime-300">{txt.climateZone}</p>
                <h3 className="mt-1 text-lg font-extrabold">{telemetry.zone.name[profile.language]}</h3>
                <p className="mt-1 text-xs font-semibold text-stone-500">
                  {telemetry.zone.altitude} · {telemetry.zone.soilType[profile.language]}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                  {telemetry.zone.climateSummary[profile.language]}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {telemetry.zone.idealCrops.map((c) => (
                    <span key={c} className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">
                      {c}
                    </span>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
                <h3 className="mb-3 text-base font-extrabold">{txt.activeAlerts}</h3>
                {alerts.length === 0 ? (
                  <p className="text-sm text-stone-500">{txt.noAlerts}</p>
                ) : (
                  <div className="space-y-2.5">
                    {alerts.map((a) => (
                      <div
                        key={a.id}
                        className={`flex items-start gap-3 rounded-xl border p-3 ${
                          a.severity === 'danger'
                            ? 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40'
                            : a.severity === 'warning'
                              ? 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40'
                              : 'border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/40'
                        }`}>
                        {a.severity === 'info' ? (
                          <Info size={17} className="mt-0.5 shrink-0 text-sky-600" />
                        ) : (
                          <AlertTriangle size={17} className={`mt-0.5 shrink-0 ${a.severity === 'danger' ? 'text-rose-600' : 'text-amber-600'}`} />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold">{a.title}</p>
                          <p className="mt-0.5 text-xs text-stone-600 dark:text-stone-300">{a.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Herd & Orchard Summary Cards */}
            {(activeModes.includes('livestock') || activeModes.includes('trees')) && (
              <div className="grid gap-5 md:grid-cols-2">
                {activeModes.includes('livestock') && (
                  <section className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
                    <div>
                      <div className="flex items-center gap-2 text-brand-700 dark:text-lime-300">
                        <HeartPulse size={17} />
                        <p className="text-xs font-bold tracking-wider uppercase">Livestock (Aborozi)</p>
                      </div>
                      <h3 className="mt-1 text-lg font-extrabold">
                        {livestockProfiles.reduce((s, p) => s + p.headcount, 0)} animals across {livestockProfiles.length} group(s)
                      </h3>
                      <p className="mt-1 text-xs text-stone-500">
                        {livestockProfiles.length
                          ? livestockProfiles.map((p) => `${LIVESTOCK_SPECS[p.species].label[profile.language]} (${p.headcount})`).join(' · ')
                          : 'No herds added yet — open Livestock to track rations, vaccines & profits.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('livestock')}
                      className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700">
                      Open Livestock
                    </button>
                  </section>
                )}

                {activeModes.includes('trees') && (
                  <section className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
                    <div>
                      <div className="flex items-center gap-2 text-brand-700 dark:text-lime-300">
                        <Trees size={17} />
                        <p className="text-xs font-bold tracking-wider uppercase">Trees &amp; Agroforestry</p>
                      </div>
                      <h3 className="mt-1 text-lg font-extrabold">
                        {treePlots.reduce((s, p) => s + p.count, 0)} trees across {treePlots.length} plot(s)
                      </h3>
                      <p className="mt-1 text-xs text-stone-500">
                        {treePlots.length
                          ? treePlots.map((p) => `${TREE_SPECS[p.species].label[profile.language]} (${p.count})`).join(' · ')
                          : 'No tree plots yet — open Trees to track multi-year growth stages & yields.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('trees')}
                      className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700">
                      Open Trees
                    </button>
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {/* ---------------- CROPS TAB ---------------- */}
        {tab === 'crops' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {profile.crops.map((crop) => (
                <button
                  key={crop}
                  type="button"
                  onClick={() => setSelectedCrop(crop)}
                  className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    selectedCrop === crop
                      ? 'bg-brand-600 text-white shadow'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-white/10 dark:bg-stone-900 dark:text-stone-200'
                  }`}>
                  {getCropLabel(crop, profile.language)}
                </button>
              ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-7 dark:border-white/10 dark:bg-stone-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold tracking-wider text-brand-700 uppercase dark:text-lime-300">{txt.cropGuide}</p>
                    <h2 className="mt-1 text-2xl font-extrabold">{cropGuide.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSpeak(cropGuide.narration)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700">
                    {speaking ? <VolumeX size={15} /> : <Volume2 size={15} />}
                    {speaking ? txt.stop : txt.listen}
                  </button>
                </div>

                <h3 className="mt-6 text-sm font-extrabold">{txt.tips}</h3>
                <ul className="mt-3 space-y-2.5">
                  {cropGuide.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2.5 rounded-xl bg-brand-50/70 p-3 text-sm dark:bg-brand-900/20">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-5 dark:border-white/10 dark:bg-stone-900">
                <h3 className="text-base font-extrabold">{txt.timeline}</h3>
                <div className="mt-4 space-y-4">
                  {cropGuide.timeline.map((step) => (
                    <div key={step.id} className="flex items-center gap-3">
                      <span
                        className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                          step.state === 'done'
                            ? 'bg-emerald-600 text-white'
                            : step.state === 'active'
                              ? 'bg-lime-400 text-forest-950 ring-4 ring-lime-200/60'
                              : 'bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                        }`}>
                        {step.state === 'done' ? <Check size={14} /> : step.state === 'active' ? <Sprout size={14} /> : '•'}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-bold">{step.title}</p>
                        <p className="text-xs text-stone-500">{step.statusLabel}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ---------------- LIVESTOCK TAB ---------------- */}
        {tab === 'livestock' && (
          <LivestockPanel
            district={profile.district}
            language={profile.language}
            weather={weather}
            profiles={livestockProfiles}
            diary={diary}
            onAddProfile={(lp) =>
              setProfile((prev) => ({
                ...prev,
                livestockProfiles: [...(prev.livestockProfiles ?? []), lp],
                updatedAt: new Date().toISOString(),
              }))
            }
            onRemoveProfile={(id) =>
              setProfile((prev) => ({
                ...prev,
                livestockProfiles: (prev.livestockProfiles ?? []).filter((x) => x.id !== id),
                updatedAt: new Date().toISOString(),
              }))
            }
            onAddTasks={(fresh) =>
              setTasks((prev) => {
                const existing = new Set(prev.map((t) => t.id))
                const next = [...prev, ...fresh.filter((f) => !existing.has(f.id))]
                return next.sort((a, b) => a.date.localeCompare(b.date))
              })
            }
            onAddDiary={(entry) => setDiary((prev) => [entry, ...prev])}
            onRemoveDiary={(id) => setDiary((prev) => prev.filter((d) => d.id !== id))}
          />
        )}

        {/* ---------------- TREES TAB ---------------- */}
        {tab === 'trees' && (
          <TreesPanel
            language={profile.language}
            plots={treePlots}
            diary={diary}
            onAddPlot={(tp) =>
              setProfile((prev) => ({
                ...prev,
                treePlots: [...(prev.treePlots ?? []), tp],
                updatedAt: new Date().toISOString(),
              }))
            }
            onRemovePlot={(id) =>
              setProfile((prev) => ({
                ...prev,
                treePlots: (prev.treePlots ?? []).filter((x) => x.id !== id),
                updatedAt: new Date().toISOString(),
              }))
            }
            onAddDiary={(entry) => setDiary((prev) => [entry, ...prev])}
            onRemoveDiary={(id) => setDiary((prev) => prev.filter((d) => d.id !== id))}
          />
        )}

        {/* ---------------- MULTI-DOMAIN HEALTH SCANNER TAB ---------------- */}
        {tab === 'scanner' && (
          <HealthScannerPanel
            language={profile.language}
            district={profile.district}
            sector={profile.sector}
          />
        )}

        {/* ---------------- CALENDAR TAB ---------------- */}
        {tab === 'calendar' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
                <h2 className="text-base font-extrabold">{txt.calendarTitle}</h2>
                <button
                  type="button"
                  onClick={autoPlan}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:brightness-105">
                  <Sparkles size={15} />
                  {txt.planWeek}
                </button>

                <form onSubmit={addTask} className="mt-5 space-y-3 border-t border-stone-200 pt-4 dark:border-white/10">
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="e.g. Weed maize rows"
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-stone-800"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={taskDate}
                      onChange={(e) => setTaskDate(e.target.value)}
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
                    />
                    <select
                      value={taskCategory}
                      onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm capitalize dark:border-white/10 dark:bg-stone-800">
                      {TASK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
                    <Plus size={15} />
                    {txt.addTask}
                  </button>
                </form>
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-7 dark:border-white/10 dark:bg-stone-900">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-extrabold">Tasks ({tasks.length})</h3>
                {tasks.some((t) => t.done) && (
                  <button
                    type="button"
                    onClick={() => setTasks((prev) => prev.filter((t) => !t.done))}
                    className="text-xs font-semibold text-rose-600 hover:underline">
                    Clear done
                  </button>
                )}
              </div>
              {tasks.length === 0 ? (
                <p className="py-10 text-center text-sm text-stone-500">
                  No tasks yet. Add one or click “{txt.planWeek}”.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                        task.done
                          ? 'border-stone-200/70 bg-stone-50 opacity-65 dark:border-white/5 dark:bg-white/[0.02]'
                          : 'border-stone-200 bg-white dark:border-white/10 dark:bg-stone-800/60'
                      }`}>
                      <button
                        type="button"
                        onClick={() => setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))}
                        className={`grid size-6 shrink-0 place-items-center rounded-full border ${task.done ? 'border-brand-600 bg-brand-600 text-white' : 'border-stone-300 dark:border-stone-600'}`}
                        aria-label="Toggle task">
                        {task.done && <Check size={13} />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-bold ${task.done ? 'line-through' : ''}`}>{task.title}</p>
                        <p className="text-xs text-stone-500">
                          {task.date} · <span className="capitalize">{task.category}</span>
                          {task.source === 'ai' ? ' · weather plan' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        aria-label="Delete task">
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* ---------------- ALERTS & MARKET PRICES TAB ---------------- */}
        {tab === 'alerts' && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
              <h2 className="mb-3 text-base font-extrabold">{txt.activeAlerts} — {profile.district}</h2>
              {alerts.length === 0 ? (
                <p className="text-sm text-stone-500">{txt.noAlerts}</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {alerts.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-4 ${
                        a.severity === 'danger'
                          ? 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40'
                          : a.severity === 'warning'
                            ? 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40'
                            : 'border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/40'
                      }`}>
                      <p className="text-xs font-bold uppercase opacity-70">{a.timeLabel}</p>
                      <p className="mt-1 text-sm font-extrabold">{a.title}</p>
                      <p className="mt-1 text-xs text-stone-700 dark:text-stone-300">{a.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Store size={18} className="text-brand-600 dark:text-lime-300" />
                  <h2 className="text-base font-extrabold">{txt.marketPrices}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadMarketPrices()}
                  disabled={marketLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50">
                  <RefreshCw size={13} className={marketLoading ? 'animate-spin' : ''} />
                  {txt.loadPrices}
                </button>
              </div>
              {marketError && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">{marketError}</p>}
              {market ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {market.crops.map((c) => (
                    <div key={c.crop} className="rounded-xl border border-stone-200 p-4 dark:border-white/10">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold">{getCropLabel(c.crop, profile.language)}</h3>
                        {c.national && (
                          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                            Median: {c.national.median} RWF/kg
                          </span>
                        )}
                      </div>
                      <div className="mt-3 space-y-1.5 text-xs">
                        {c.markets.length === 0 ? (
                          <p className="text-stone-500">No recent reports for this crop.</p>
                        ) : (
                          c.markets.map((m) => (
                            <div key={m.market} className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 dark:bg-white/[0.04]">
                              <span className="font-semibold">
                                {m.market} <span className="text-stone-400">({m.district})</span>
                              </span>
                              <span className="font-mono font-bold text-brand-700 dark:text-lime-300">
                                {m.latest.price} RWF/kg
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                  <p className="text-[11px] text-stone-500 md:col-span-2">
                    Source: {market.source} · Data as of {market.dataAsOf}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-stone-500">
                  Fetch real retail prices in RWF/kg for {profile.district} from the World Food Programme HDX dataset.
                </p>
              )}
            </section>
            {/* Community Outbreaks (All / Crops / Livestock / Trees) */}
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={18} className="text-rose-600 dark:text-rose-400" />
                  <h2 className="text-base font-extrabold">Community Outbreaks — {profile.district}</h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'crop', 'livestock', 'tree'] as const).map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setOutbreakDomain(dom)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize transition ${
                        outbreakDomain === dom
                          ? 'bg-brand-600 text-white'
                          : 'border border-stone-200 bg-stone-50 text-stone-600 dark:border-white/10 dark:bg-stone-800 dark:text-stone-300'
                      }`}>
                      {dom === 'all' ? 'All' : dom}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => void loadOutbreaks()}
                    className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-2.5 py-1 text-[11px] font-bold text-stone-600 hover:bg-stone-50 dark:border-white/10 dark:text-stone-300">
                    <RefreshCw size={11} className={outbreaksLoading ? 'animate-spin' : ''} />
                    Refresh
                  </button>
                </div>
              </div>

              {outbreaks.length === 0 ? (
                <p className="mt-3 text-xs text-stone-500">
                  No anonymous outbreak reports for this filter in {profile.district} yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {outbreaks.map((ob) => (
                    <div key={`${ob.domain ?? 'crop'}-${ob.key}`} className="rounded-xl border border-stone-200 p-4 dark:border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold">{ob.names[profile.language] || ob.names.en || ob.key}</p>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          {ob.domain || 'crop'} · {ob.severity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-500">
                        {ob.reports} report(s) · {ob.neighbours} neighbor farm(s)
                        {ob.plants.length ? ` · ${ob.plants.join(', ')}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={submitOutbreakReport} className="mt-5 grid gap-2.5 border-t border-stone-200 pt-4 sm:grid-cols-4 dark:border-white/10">
                <select
                  value={reportDomain}
                  onChange={(e) => setReportDomain(e.target.value as ScannerDomain)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold dark:border-white/10 dark:bg-stone-800">
                  <option value="crop">Crop</option>
                  <option value="livestock">Livestock</option>
                  <option value="tree">Tree</option>
                </select>
                <input
                  type="text"
                  value={reportSubject}
                  onChange={(e) => setReportSubject(e.target.value)}
                  placeholder="Subject (e.g. Cattle, Avocado)"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-stone-800"
                />
                <input
                  type="text"
                  required
                  value={reportProblem}
                  onChange={(e) => setReportProblem(e.target.value)}
                  placeholder="Disease / pest name"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-stone-800"
                />
                <div className="flex gap-2">
                  <select
                    value={reportSeverity}
                    onChange={(e) => setReportSeverity(e.target.value as 'low' | 'medium' | 'high')}
                    className="w-24 rounded-xl border border-stone-200 bg-stone-50 px-2 py-2 text-xs dark:border-white/10 dark:bg-stone-800">
                    <option value="low">Low</option>
                    <option value="medium">Med</option>
                    <option value="high">High</option>
                  </select>
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700">
                    Report
                  </button>
                </div>
                {reportNotice && <p className="text-xs font-bold text-emerald-700 sm:col-span-4 dark:text-lime-300">{reportNotice}</p>}
                {reportError && <p className="text-xs font-bold text-rose-600 sm:col-span-4">{reportError}</p>}
              </form>
            </section>

            {/* Livestock & Tree Market Reference Catalog */}
            {catalog.length > 0 && (
              <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
                <div className="flex items-center gap-2">
                  <Store size={18} className="text-brand-600 dark:text-lime-300" />
                  <h2 className="text-base font-extrabold">Livestock &amp; Tree Seedling Reference Prices</h2>
                </div>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {catalog.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                      <div>
                        <p className="font-bold">{item.label[profile.language] || item.label.en}</p>
                        <p className="text-[11px] capitalize text-stone-500">{item.domain} · per {item.unit}</p>
                      </div>
                      <span className="font-mono font-extrabold text-brand-700 dark:text-lime-300">
                        {item.refPrice.toLocaleString()} {item.currency}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* ---------------- TOOLS (CALCULATOR & DIARY) TAB ---------------- */}
        {tab === 'tools' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
              <div className="flex items-center gap-2">
                <Calculator size={18} className="text-brand-600 dark:text-lime-300" />
                <h2 className="text-base font-extrabold">{txt.calculator}</h2>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <select
                  value={calcCrop}
                  onChange={(e) => setCalcCrop(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  {ALL_CALC_CROPS.map((c) => (
                    <option key={c} value={c}>
                      {getCropLabel(c, profile.language)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={calcSize}
                  onChange={(e) => setCalcSize(Number(e.target.value) || 0)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
                />
                <select
                  value={calcUnit}
                  onChange={(e) => setCalcUnit(e.target.value as AreaUnit)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  <option value="m2">m²</option>
                  <option value="are">are</option>
                  <option value="ha">ha</option>
                </select>
              </div>
              <p className="mt-2 text-xs text-stone-500">
                Spacing: {calcResult.rates.spacing} · Area: {Math.round(calcResult.ha * 100) / 100} ha
              </p>

              <div className="mt-4 space-y-2">
                {calcResult.lines.map((line) => {
                  const key = line.id === 'seed' ? `seed:${calcCrop}` : line.id
                  return (
                    <div key={line.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2.5 text-sm dark:bg-white/[0.04]">
                      <div>
                        <span className="font-bold uppercase">{line.id}</span>
                        <span className="ml-2 text-xs text-stone-500">
                          {line.quantity} {line.unit}
                          {line.bags ? ` (${line.bags} bags)` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={line.pricePerUnit}
                          onChange={(e) => setInputPrices((p) => ({ ...p, [key]: Math.max(0, Number(e.target.value) || 0) }))}
                          className="w-20 rounded-lg border border-stone-200 bg-white px-2 py-1 text-right font-mono text-xs dark:border-white/10 dark:bg-stone-800"
                        />
                        <span className="w-24 text-right font-mono text-xs font-bold">{line.cost.toLocaleString()} RWF</span>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-brand-50 p-4 text-center dark:bg-brand-900/25">
                <div>
                  <p className="text-[11px] font-semibold text-stone-500">Input cost</p>
                  <p className="text-sm font-extrabold">{calcResult.total.toLocaleString()} RWF</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-stone-500">Est. yield</p>
                  <p className="text-sm font-extrabold">{calcResult.expectedYieldKg.toLocaleString()} kg</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-stone-500">Est. profit</p>
                  <p className="text-sm font-extrabold text-brand-700 dark:text-lime-300">
                    {calcResult.estimatedProfit.toLocaleString()} RWF
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
              <div className="flex items-center gap-2">
                <NotebookPen size={18} className="text-brand-600 dark:text-lime-300" />
                <h2 className="text-base font-extrabold">{txt.diary}</h2>
              </div>
              <form onSubmit={addDiaryEntry} className="mt-4 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={diaryPlot}
                    onChange={(e) => setDiaryPlot(e.target.value)}
                    placeholder="Plot name"
                    className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
                  />
                  <select
                    value={diaryKind}
                    onChange={(e) => setDiaryKind(e.target.value as DiaryEntry['kind'])}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm capitalize dark:border-white/10 dark:bg-stone-800">
                    <option value="planting">Planting</option>
                    <option value="expense">Expense (RWF)</option>
                    <option value="harvest">Harvest (kg)</option>
                    <option value="note">Note</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={diarySummary}
                  onChange={(e) => setDiarySummary(e.target.value)}
                  placeholder="What did you do today?"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
                />
                {(diaryKind === 'expense' || diaryKind === 'harvest') && (
                  <input
                    type="number"
                    min={0}
                    value={diaryAmount}
                    onChange={(e) => setDiaryAmount(e.target.value)}
                    placeholder={diaryKind === 'expense' ? 'Amount (RWF)' : 'Quantity (kg)'}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
                  />
                )}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
                  <Plus size={15} />
                  {txt.addDiary}
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {diary.length === 0 ? (
                  <p className="py-6 text-center text-xs text-stone-500">No entries saved yet.</p>
                ) : (
                  diary.map((entry) => (
                    <div key={entry.id} className="flex items-start justify-between gap-2 rounded-xl bg-stone-50 p-3 text-sm dark:bg-white/[0.04]">
                      <div>
                        <p className="font-bold">{entry.summary}</p>
                        <p className="text-xs text-stone-500">
                          {entry.date} · {entry.plot} · <span className="capitalize">{entry.kind}</span>
                          {entry.amountRwf ? ` · ${entry.amountRwf.toLocaleString()} RWF` : ''}
                          {entry.quantityKg ? ` · ${entry.quantityKg} kg` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDiary((prev) => prev.filter((d) => d.id !== entry.id))}
                        className="rounded-lg p-1 text-stone-400 hover:text-rose-600">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* ---------------- USSD SIMULATOR TAB ---------------- */}
        {tab === 'ussd' && <UssdSimulator defaultPhone={profile.phoneNumber} />}

        {/* ---------------- SETTINGS TAB ---------------- */}
        {tab === 'settings' && (
          <section className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
            <h2 className="text-lg font-extrabold">{txt.settingsTitle}</h2>

            {/* Language + theme */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-bold text-stone-500 uppercase">Language</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-white/5">
                  {([
                    { id: 'rw', label: 'Kiny.' },
                    { id: 'en', label: 'English' },
                    { id: 'fr', label: 'Français' },
                  ] as const).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, language: o.id }))}
                      className={`rounded-lg py-2 text-xs font-bold transition ${profile.language === o.id ? 'bg-brand-600 text-white' : 'text-stone-600 dark:text-stone-300'}`}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-bold text-stone-500 uppercase">Theme</p>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-white/5">
                  {([
                    { id: 'light', icon: Sun, label: 'Light' },
                    { id: 'dark', icon: Moon, label: 'Dark' },
                    { id: 'system', icon: Monitor, label: 'System' },
                  ] as { id: ThemePref; icon: LucideIcon; label: string }[]).map((o) => {
                    const Icon = o.icon
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setThemePref(o.id)}
                        className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition ${themePref === o.id ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white' : 'text-stone-500 dark:text-stone-400'}`}>
                        <Icon size={13} />
                        {o.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* 5-level Rwanda location */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-500">Province</span>
                <select
                  value={profile.province}
                  onChange={(e) => {
                    const province = e.target.value
                    const nextDistricts = getDistrictsByProvince(province)
                    const district = nextDistricts[0] || ''
                    const nextSectors = getSectorsByLocation(province, district)
                    const sector = nextSectors[0] || ''
                    const nextCells = getCellsByLocation(province, district, sector)
                    const cell = nextCells[0] || ''
                    const nextVillages = getVillagesByLocation(province, district, sector, cell)
                    setProfile((p) => ({ ...p, province, district, sector, cell, village: nextVillages[0] || '' }))
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  {provinces.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-500">District</span>
                <select
                  value={profile.district}
                  onChange={(e) => {
                    const district = e.target.value
                    const nextSectors = getSectorsByLocation(profile.province, district)
                    const sector = nextSectors[0] || ''
                    const nextCells = getCellsByLocation(profile.province, district, sector)
                    const cell = nextCells[0] || ''
                    const nextVillages = getVillagesByLocation(profile.province, district, sector, cell)
                    setProfile((p) => ({ ...p, district, sector, cell, village: nextVillages[0] || '' }))
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-500">Sector</span>
                <select
                  value={profile.sector}
                  onChange={(e) => {
                    const sector = e.target.value
                    const nextCells = getCellsByLocation(profile.province, profile.district, sector)
                    const cell = nextCells[0] || ''
                    const nextVillages = getVillagesByLocation(profile.province, profile.district, sector, cell)
                    setProfile((p) => ({ ...p, sector, cell, village: nextVillages[0] || '' }))
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  {sectors.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-500">Cell</span>
                <select
                  value={profile.cell}
                  onChange={(e) => {
                    const cell = e.target.value
                    const nextVillages = getVillagesByLocation(profile.province, profile.district, profile.sector, cell)
                    setProfile((p) => ({ ...p, cell, village: nextVillages[0] || '' }))
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  {cells.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-500">Village</span>
                <select
                  value={profile.village}
                  onChange={(e) => setProfile((p) => ({ ...p, village: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                  {villages.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-stone-500">Phone number (SMS / USSD)</span>
                <input
                  type="text"
                  value={profile.phoneNumber}
                  onChange={(e) => setProfile((p) => ({ ...p, phoneNumber: e.target.value }))}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
                />
              </label>
            </div>

            {/* Farm Modes */}
            <div>
              <p className="mb-2 text-xs font-bold text-stone-500 uppercase">Farm modes</p>
              <div className="flex flex-wrap gap-2">
                {([
                  { id: 'crops', label: 'Crops' },
                  { id: 'livestock', label: 'Livestock (Aborozi)' },
                  { id: 'trees', label: 'Trees & Agroforestry' },
                ] as const).map((m) => {
                  const on = activeModes.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMode(m.id)}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        on
                          ? 'bg-brand-600 text-white'
                          : 'border border-stone-200 bg-stone-50 text-stone-700 dark:border-white/10 dark:bg-stone-800 dark:text-stone-300'
                      }`}>
                      {m.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Crops */}
            <div>
              <p className="mb-2 text-xs font-bold text-stone-500 uppercase">Primary crops</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_CROPS.map((crop) => {
                  const on = profile.crops.includes(crop)
                  return (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => toggleCrop(crop)}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        on
                          ? 'bg-brand-600 text-white'
                          : 'border border-stone-200 bg-stone-50 text-stone-700 dark:border-white/10 dark:bg-stone-800 dark:text-stone-300'
                      }`}>
                      {getCropLabel(crop, profile.language)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setProfile((p) => ({ ...p, updatedAt: new Date().toISOString() }))
                  void refreshWeather()
                  setSavedNotice(true)
                  window.setTimeout(() => setSavedNotice(false), 2000)
                }}
                className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
                {txt.saveProfile}
              </button>
              {savedNotice && <span className="text-sm font-bold text-emerald-600 dark:text-lime-300">{txt.saved}</span>}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
