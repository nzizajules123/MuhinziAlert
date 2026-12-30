import {
  AlertTriangle,
  Beef,
  Bird,
  CalendarPlus,
  CheckCircle2,
  Droplets,
  Egg,
  HeartPulse,
  NotebookPen,
  Plus,
  PawPrint,
  ShieldAlert,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { LivestockPrices } from './LivestockPrices'

import { todayISO } from './agriEngine'
import {
  buildLivestockCalendarTasks,
  calculateDailyRation,
  calculateLivestockProfit,
  isWithdrawalActive,
  LIVESTOCK_OUTBREAK_TEMPLATES,
  LIVESTOCK_SPECS,
  LIVESTOCK_SPECIES_LIST,
} from './livestockAndTrees'
import type {
  DiaryActivityType,
  DiaryEntry,
  FarmTask,
  LanguageCode,
  LivestockHousing,
  LivestockProfile,
  LivestockPurpose,
  LivestockSpecies,
  WeatherData,
} from './types'

interface Props {
  district: string
  language: LanguageCode
  weather: WeatherData
  profiles: LivestockProfile[]
  diary: DiaryEntry[]
  onAddProfile: (profile: LivestockProfile) => void
  onRemoveProfile: (id: string) => void
  onAddTasks: (tasks: FarmTask[]) => void
  onAddDiary: (entry: DiaryEntry) => void
  onRemoveDiary: (id: string) => void
}

export function LivestockPanel({
  district,
  language,
  weather,
  profiles,
  diary,
  onAddProfile,
  onRemoveProfile,
  onAddTasks,
  onAddDiary,
  onRemoveDiary,
}: Props) {
  const [species, setSpecies] = useState<LivestockSpecies>('cattle')
  const [purpose, setPurpose] = useState<LivestockPurpose>('dairy')
  const [housing, setHousing] = useState<LivestockHousing>('zero-grazing')
  const [headcount, setHeadcount] = useState(2)
  const [youngCount, setYoungCount] = useState(0)
  const [pregnantCount, setPregnantCount] = useState(0)
  const [calendarNotice, setCalendarNotice] = useState<string | null>(null)

  // Profit calculator state
  const [profitSpecies, setProfitSpecies] = useState<LivestockSpecies>('cattle')
  const [feedCost, setFeedCost] = useState(45000)
  const [medCost, setMedCost] = useState(8000)
  const [laborCost, setLaborCost] = useState(15000)
  const [outputQty, setOutputQty] = useState(220)
  const [unitPrice, setUnitPrice] = useState(LIVESTOCK_SPECS.cattle.defaultUnitPrice)

  // Quick livestock diary log
  const [activity, setActivity] = useState<DiaryActivityType>('milk')
  const [logSummary, setLogSummary] = useState('')
  const [logQty, setLogQty] = useState('')
  const [withdrawalDate, setWithdrawalDate] = useState('')

  const livestockDiary = useMemo(
    () => diary.filter((d) => d.domain === 'livestock'),
    [diary],
  )

  const profit = useMemo(
    () =>
      calculateLivestockProfit({
        feedCostRwf: feedCost,
        medicineCostRwf: medCost,
        laborCostRwf: laborCost,
        outputQty,
        unitPriceRwf: unitPrice,
      }),
    [feedCost, medCost, laborCost, outputQty, unitPrice],
  )

  const activeWithdrawals = useMemo(
    () => livestockDiary.filter((e) => e.activityType === 'treatment' && isWithdrawalActive(e.withdrawalUntil)),
    [livestockDiary],
  )
  const label = (en: string, rw: string, fr: string) => language === 'rw' ? rw : language === 'fr' ? fr : en
  const totalAnimals = profiles.reduce((sum, group) => sum + group.headcount, 0)
  const distribution = LIVESTOCK_SPECIES_LIST.map(sp => ({
    species: sp,
    count: profiles.filter(p => p.species === sp).reduce((sum, p) => sum + p.headcount, 0),
  })).filter(row => row.count > 0)
  const milk = livestockDiary.filter(d => d.activityType === 'milk' && d.productionUnit === 'L')
    .reduce((sum, d) => sum + (d.productionQty ?? 0), 0)
  const eggs = livestockDiary.filter(d => d.activityType === 'eggs')
    .reduce((sum, d) => sum + (d.productionQty ?? 0), 0)
  const tones = [
    'bg-emerald-500', 'bg-sky-500', 'bg-amber-500', 'bg-violet-500', 'bg-rose-500', 'bg-teal-500',
  ]

  const handleAddProfile = (e: FormEvent) => {
    e.preventDefault()
    onAddProfile({
      id: `lv-${Date.now()}`,
      species,
      purpose,
      housing,
      headcount: Math.max(1, headcount),
      youngCount: Math.max(0, youngCount) || undefined,
      adultCount: Math.max(0, headcount - youngCount) || undefined,
      pregnantOrLactating: Math.max(0, pregnantCount) || undefined,
    })
  }

  const handleGenerateCalendar = (p: LivestockProfile) => {
    const tasks = buildLivestockCalendarTasks(p, language)
    onAddTasks(tasks)
    setCalendarNotice(`Added ${tasks.length} vaccination/deworming/breeding tasks for ${LIVESTOCK_SPECS[p.species].label[language]}.`)
    window.setTimeout(() => setCalendarNotice(null), 3500)
  }

  const handleLogSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!logSummary.trim()) return
    const qty = Number(logQty)
    const unit =
      activity === 'milk' ? 'L' : activity === 'eggs' ? 'eggs' : activity === 'weight' ? 'kg' : activity === 'mortality' ? 'head' : undefined
    onAddDiary({
      id: `dlv-${Date.now()}`,
      date: todayISO(),
      plot: LIVESTOCK_SPECS[species].label[language],
      crop: species,
      kind: activity === 'treatment' ? 'expense' : activity === 'milk' || activity === 'eggs' ? 'harvest' : 'note',
      domain: 'livestock',
      activityType: activity,
      summary: logSummary.trim(),
      productionQty: Number.isFinite(qty) && qty > 0 ? qty : undefined,
      productionUnit: unit,
      withdrawalUntil: activity === 'treatment' && withdrawalDate ? withdrawalDate : undefined,
    })
    setLogSummary('')
    setLogQty('')
    setWithdrawalDate('')
  }

  return (
    <div className="space-y-6">
      <LivestockPrices district={district} language={language} />
      <section aria-label={label('Livestock overview', 'Incamake y’ubworozi', 'Vue générale du bétail')}
        className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-[var(--shadow-card)] dark:border-emerald-900 dark:bg-stone-900">
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-800 to-emerald-600 px-5 py-6 text-white sm:px-7">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full border-[24px] border-white/5" />
          <div className="relative flex items-center gap-3">
            <span className="rounded-2xl bg-white/15 p-3"><HeartPulse size={24} /></span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-200">{label('Farm workspace', 'Ubworozi', 'Espace ferme')}</p>
              <h2 className="text-2xl font-black tracking-tight">{label('Livestock overview', 'Incamake y’ubworozi', 'Vue générale du bétail')}</h2>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-6">
          {[
            { title: label('Total animals', 'Amatungo yose', 'Total des animaux'), value: totalAnimals, icon: Beef, color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300' },
            { title: label('Herds & flocks', 'Amatsinda', 'Troupeaux'), value: profiles.length, icon: PawPrint, color: 'text-violet-700 bg-violet-50 dark:bg-violet-950 dark:text-violet-300' },
            { title: label('Milk recorded', 'Amata yanditswe', 'Lait enregistré'), value: milk.toLocaleString() + ' L', icon: Droplets, color: 'text-sky-700 bg-sky-50 dark:bg-sky-950 dark:text-sky-300' },
            { title: label('Eggs recorded', 'Amagi yanditswe', 'Œufs enregistrés'), value: eggs.toLocaleString(), icon: Egg, color: 'text-amber-700 bg-amber-50 dark:bg-amber-950 dark:text-amber-300' },
          ].map(({ title, value, icon: Icon, color }) => (
            <div key={title} className={'rounded-2xl p-4 ' + color}>
              <Icon size={20} aria-hidden="true" />
              <p className="mt-3 text-2xl font-black tabular-nums">{value}</p>
              <p className="mt-1 text-xs font-semibold">{title}</p>
            </div>
          ))}
        </div>
        <div className="px-5 pb-6 sm:px-7">
          <h3 className="text-sm font-extrabold">{label('Species distribution', 'Amatungo ukurikije ubwoko', 'Répartition par espèce')}</h3>
          {totalAnimals > 0 ? <>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800" aria-label="Species distribution">
              {distribution.map((row, i) => <div key={row.species} className={tones[i % tones.length]} style={{ width: (row.count / totalAnimals * 100) + '%' }} />)}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {distribution.map((row, i) => <span key={row.species} className="flex items-center gap-2 text-xs font-semibold">
                <span className={'h-2.5 w-2.5 rounded-full ' + tones[i % tones.length]} />
                {LIVESTOCK_SPECS[row.species].label[language]} <strong>{row.count}</strong>
              </span>)}
            </div>
          </> : <p className="mt-2 text-sm text-stone-500">{label('Add a herd to see your distribution.', 'Ongeraho itsinda ry’amatungo.', 'Ajoutez un troupeau pour voir la répartition.')}</p>}
        </div>
      </section>
      {/* Active Withdrawal Safety Alerts */}
      {activeWithdrawals.length > 0 && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          <div className="flex items-start gap-2.5">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="space-y-1 text-xs">
              <p className="font-extrabold">
                Active Medication Withdrawal — Do NOT sell milk, eggs, or meat until safe date
              </p>
              {activeWithdrawals.map((w) => (
                <p key={w.id}>
                  <strong>{w.plot}:</strong> {w.summary} — safe after <strong>{w.withdrawalUntil}</strong>
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {calendarNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-lime-300">
          <CheckCircle2 size={15} />
          {calendarNotice}
        </div>
      )}

      {/* Herd Profile Manager + Daily Ration */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-5 dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <HeartPulse size={18} className="text-brand-600 dark:text-lime-300" />
            <h2 className="text-base font-extrabold">Add herd / flock profile</h2>
          </div>
          <form onSubmit={handleAddProfile} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold text-stone-500">
                Species
                <select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as LivestockSpecies)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white">
                  {LIVESTOCK_SPECIES_LIST.map((sp) => (
                    <option key={sp} value={sp}>
                      {LIVESTOCK_SPECS[sp].label[language]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-stone-500">
                Purpose
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value as LivestockPurpose)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white">
                  <option value="dairy">Dairy</option>
                  <option value="meat">Meat</option>
                  <option value="eggs">Eggs</option>
                  <option value="breeding">Breeding</option>
                  <option value="dual">Dual purpose</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs font-bold text-stone-500">
                Headcount
                <input
                  type="number"
                  min={1}
                  value={headcount}
                  onChange={(e) => setHeadcount(Number(e.target.value) || 1)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold text-stone-500">
                Young
                <input
                  type="number"
                  min={0}
                  value={youngCount}
                  onChange={(e) => setYoungCount(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold text-stone-500">
                Preg./Lact.
                <input
                  type="number"
                  min={0}
                  value={pregnantCount}
                  onChange={(e) => setPregnantCount(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-stone-500">
              Housing system
              <select
                value={housing}
                onChange={(e) => setHousing(e.target.value as LivestockHousing)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white">
                <option value="zero-grazing">Zero-grazing stall</option>
                <option value="free-range">Free-range / pasture</option>
                <option value="mixed">Mixed</option>
                <option value="coop">Poultry coop</option>
                <option value="hutch">Rabbit hutch</option>
              </select>
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
              <Plus size={15} />
              Save herd / flock
            </button>
          </form>
        </section>

        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-7 dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Your herds & weather-adjusted daily ration</h2>
            <span className="text-xs font-semibold text-stone-500">{profiles.length} group(s)</span>
          </div>

          {profiles.length === 0 ? (
            <p className="rounded-xl bg-stone-50 p-6 text-center text-sm text-stone-500 dark:bg-white/[0.03]">
              Add a herd or flock to see daily feed &amp; water rations and generate vaccination/deworming schedules.
            </p>
          ) : (
            <div className="space-y-3">
              {profiles.map((p) => {
                const spec = LIVESTOCK_SPECS[p.species]
                const ration = calculateDailyRation(p, weather)
                return (
                  <div key={p.id} className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 transition-shadow hover:shadow-md dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <span className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {p.species === 'poultry' ? <Bird size={21} /> : p.species === 'cattle' ? <Beef size={21} /> : <PawPrint size={21} />}
                        </span>
                        <div>
                        <p className="text-sm font-extrabold">
                          {spec.label[language]} <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{p.headcount}</span>
                        </p>
                        <p className="mt-1 text-xs text-stone-500 capitalize dark:text-stone-400">
                          {p.purpose} · {p.housing}
                          {p.youngCount ? ` · ${p.youngCount} young` : ''}
                          {p.pregnantOrLactating ? ` · ${p.pregnantOrLactating} pregnant/lactating` : ''}
                        </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleGenerateCalendar(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100 dark:bg-brand-900/40 dark:text-lime-300">
                          <CalendarPlus size={13} />
                          Add care schedule
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveProfile(p.id)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          aria-label="Remove herd">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl border border-amber-100 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40">
                        <p className="text-[10px] font-semibold text-stone-500">Fodder / grass</p>
                        <p className="text-sm font-extrabold">{ration.fodderKg} kg/day</p>
                      </div>
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
                        <p className="text-[10px] font-semibold text-stone-500">Concentrate</p>
                        <p className="text-sm font-extrabold">{ration.concentrateKg} kg/day</p>
                      </div>
                      <div className="rounded-xl border border-sky-100 bg-sky-50 p-3 dark:border-sky-900 dark:bg-sky-950/40">
                        <p className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                          <Droplets size={11} />
                          Water {ration.waterBoosted ? '(+20% heat/dry)' : ''}
                        </p>
                        <p className="text-sm font-extrabold text-sky-900 dark:text-sky-200">{ration.waterLiters} L/day</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Profit Calculator + Production & Treatment Log */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-brand-600 dark:text-lime-300" />
            <h2 className="text-base font-extrabold">Livestock profit calculator</h2>
          </div>
          <div className="mt-4 space-y-3">
            <select
              value={profitSpecies}
              onChange={(e) => {
                const sp = e.target.value as LivestockSpecies
                setProfitSpecies(sp)
                setUnitPrice(LIVESTOCK_SPECS[sp].defaultUnitPrice)
              }}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
              {LIVESTOCK_SPECIES_LIST.map((sp) => (
                <option key={sp} value={sp}>
                  {LIVESTOCK_SPECS[sp].label[language]} ({LIVESTOCK_SPECS[sp].defaultUnit})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <label className="text-xs font-bold text-stone-500">
                Feed (RWF)
                <input
                  type="number"
                  min={0}
                  value={feedCost}
                  onChange={(e) => setFeedCost(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold text-stone-500">
                Vet/Med (RWF)
                <input
                  type="number"
                  min={0}
                  value={medCost}
                  onChange={(e) => setMedCost(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold text-stone-500">
                Labor (RWF)
                <input
                  type="number"
                  min={0}
                  value={laborCost}
                  onChange={(e) => setLaborCost(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold text-stone-500">
                Output ({LIVESTOCK_SPECS[profitSpecies].defaultUnit})
                <input
                  type="number"
                  min={0}
                  value={outputQty}
                  onChange={(e) => setOutputQty(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold text-stone-500">
                Price per unit (RWF)
                <input
                  type="number"
                  min={0}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-brand-50 p-4 text-center dark:bg-brand-900/25">
              <div>
                <p className="text-[11px] font-semibold text-stone-500">Total cost</p>
                <p className="text-sm font-extrabold">{profit.totalCost.toLocaleString()} RWF</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-stone-500">Revenue</p>
                <p className="text-sm font-extrabold">{profit.revenue.toLocaleString()} RWF</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-stone-500">Net ({profit.marginPct}%)</p>
                <p className={`text-sm font-extrabold ${profit.profit >= 0 ? 'text-brand-700 dark:text-lime-300' : 'text-rose-600 dark:text-rose-400'}`}>
                  {profit.profit.toLocaleString()} RWF
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <NotebookPen size={18} className="text-brand-600 dark:text-lime-300" />
            <h2 className="text-base font-extrabold">Production &amp; treatment log</h2>
          </div>
          <form onSubmit={handleLogSubmit} className="mt-4 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value as DiaryActivityType)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800">
                <option value="milk">Milk yield (L)</option>
                <option value="eggs">Eggs collected</option>
                <option value="weight">Weight check (kg)</option>
                <option value="treatment">Treatment / medication</option>
                <option value="breeding">Breeding / birth</option>
                <option value="mortality">Mortality loss</option>
              </select>
              <input
                type="number"
                min={0}
                step="any"
                value={logQty}
                onChange={(e) => setLogQty(e.target.value)}
                placeholder="Qty (optional)"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
              />
            </div>
            <input
              type="text"
              required
              value={logSummary}
              onChange={(e) => setLogSummary(e.target.value)}
              placeholder={activity === 'treatment' ? 'e.g. Dewormer given by sector vet' : 'e.g. Morning milking from 2 cows'}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
            />
            {activity === 'treatment' && (
              <label className="block text-xs font-bold text-rose-700 dark:text-rose-300">
                Safe to sell milk/eggs/meat from (withdrawal date)
                <input
                  type="date"
                  value={withdrawalDate}
                  onChange={(e) => setWithdrawalDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-stone-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-white"
                />
              </label>
            )}
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
              <Plus size={15} />
              Add livestock record
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {livestockDiary.length === 0 ? (
              <p className="py-4 text-center text-xs text-stone-500">No livestock records yet.</p>
            ) : (
              livestockDiary.map((entry) => {
                const blocked = entry.activityType === 'treatment' && isWithdrawalActive(entry.withdrawalUntil)
                return (
                  <div key={entry.id} className="flex items-start justify-between gap-2 rounded-xl bg-stone-50 p-3 text-xs dark:bg-white/[0.04]">
                    <div>
                      <p className="text-sm font-bold">{entry.summary}</p>
                      <p className="text-stone-500">
                        {entry.date} · <span className="capitalize">{entry.activityType}</span>
                        {entry.productionQty ? ` · ${entry.productionQty} ${entry.productionUnit ?? ''}` : ''}
                      </p>
                      {blocked && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          <AlertTriangle size={11} />
                          Hold sale until {entry.withdrawalUntil}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveDiary(entry.id)}
                      className="rounded-lg p-1 text-stone-400 hover:text-rose-600">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>

      {/* Biosecurity & Quarantine Checklists */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
        <div className="flex items-center gap-2">
          <ShieldAlert size={18} className="text-rose-600 dark:text-rose-400" />
          <h2 className="text-base font-extrabold">Biosecurity &amp; quarantine checklists</h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {LIVESTOCK_OUTBREAK_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="rounded-xl border border-stone-200 p-4 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold">{tpl.name[language]}</h3>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  {tpl.severity}
                </span>
              </div>
              <p className="mt-1 text-xs text-stone-500">{tpl.signs}</p>
              <ul className="mt-2.5 space-y-1 text-xs text-stone-700 dark:text-stone-300">
                {tpl.checklist.map((step) => (
                  <li key={step} className="flex items-start gap-1.5">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
