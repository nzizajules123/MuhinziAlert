import { CheckCircle2, Mountain, Plus, ShieldAlert, Trash2, Trees } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'

import { todayISO } from './agriEngine'
import {
  getTreeStage,
  GROWTH_STAGES,
  TREE_OUTBREAK_TEMPLATES,
  TREE_SPECS,
  TREE_SPECIES_LIST,
  treeAgeYears,
} from './livestockAndTrees'
import type { DiaryEntry, LanguageCode, TreePlot, TreePlotType, TreeSpecies } from './types'

interface Props {
  language: LanguageCode
  plots: TreePlot[]
  diary: DiaryEntry[]
  onAddPlot: (plot: TreePlot) => void
  onRemovePlot: (id: string) => void
  onAddDiary: (entry: DiaryEntry) => void
  onRemoveDiary: (id: string) => void
}

const STAGE_LABEL: Record<(typeof GROWTH_STAGES)[number], string> = {
  nursery: 'Nursery',
  establishment: 'Establish',
  pruning: 'Prune',
  flowering: 'Flower',
  fruiting: 'Fruit',
  mature: 'Mature',
}

export function TreesPanel({
  language,
  plots,
  diary,
  onAddPlot,
  onRemovePlot,
  onAddDiary,
  onRemoveDiary,
}: Props) {
  const [species, setSpecies] = useState<TreeSpecies>('avocado')
  const [count, setCount] = useState(12)
  const [plantedDate, setPlantedDate] = useState(() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 1)
    return d.toISOString().split('T')[0]
  })
  const [plotType, setPlotType] = useState<TreePlotType>('agroforestry')
  const [intercrop, setIntercrop] = useState(TREE_SPECS.avocado.intercrop)
  const [slopeRisk, setSlopeRisk] = useState<'low' | 'medium' | 'high'>('low')

  const [yieldNote, setYieldNote] = useState('')
  const [yieldKg, setYieldKg] = useState('')

  const treeDiary = useMemo(() => diary.filter((d) => d.domain === 'tree'), [diary])

  const handleAddPlot = (e: FormEvent) => {
    e.preventDefault()
    onAddPlot({
      id: `tr-${Date.now()}`,
      species,
      count: Math.max(1, count),
      plantedDate,
      plotType,
      spacing: TREE_SPECS[species].spacing,
      intercrop: intercrop.trim() || TREE_SPECS[species].intercrop,
      slopeRisk,
    })
  }

  const handleYieldSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!yieldNote.trim()) return
    const qty = Number(yieldKg)
    onAddDiary({
      id: `dtr-${Date.now()}`,
      date: todayISO(),
      plot: TREE_SPECS[species].label[language],
      crop: species,
      kind: 'harvest',
      domain: 'tree',
      activityType: 'tree_yield',
      summary: yieldNote.trim(),
      quantityKg: Number.isFinite(qty) && qty > 0 ? qty : undefined,
      productionQty: Number.isFinite(qty) && qty > 0 ? qty : undefined,
      productionUnit: 'kg',
    })
    setYieldNote('')
    setYieldKg('')
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add Tree Plot */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-5 dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <Trees size={18} className="text-brand-600 dark:text-lime-300" />
            <h2 className="text-base font-extrabold">Add tree / orchard plot</h2>
          </div>
          <form onSubmit={handleAddPlot} className="mt-4 space-y-3">
            <label className="block text-xs font-bold text-stone-500">
              Species
              <select
                value={species}
                onChange={(e) => {
                  const sp = e.target.value as TreeSpecies
                  setSpecies(sp)
                  setIntercrop(TREE_SPECS[sp].intercrop)
                }}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white">
                {TREE_SPECIES_LIST.map((sp) => (
                  <option key={sp} value={sp}>
                    {TREE_SPECS[sp].label[language]} ({TREE_SPECS[sp].spacing})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold text-stone-500">
                Tree count
                <input
                  type="number"
                  min={1}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value) || 1)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
              <label className="text-xs font-bold text-stone-500">
                Planted date
                <input
                  type="date"
                  value={plantedDate}
                  onChange={(e) => setPlantedDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold text-stone-500">
                Plot type
                <select
                  value={plotType}
                  onChange={(e) => setPlotType(e.target.value as TreePlotType)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white">
                  <option value="agroforestry">Agroforestry</option>
                  <option value="orchard">Orchard</option>
                  <option value="backyard">Backyard</option>
                </select>
              </label>
              <label className="text-xs font-bold text-stone-500">
                Slope erosion risk
                <select
                  value={slopeRisk}
                  onChange={(e) => setSlopeRisk(e.target.value as 'low' | 'medium' | 'high')}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white">
                  <option value="low">Low (flat)</option>
                  <option value="medium">Medium slope</option>
                  <option value="high">High / steep</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-bold text-stone-500">
              Intercrop companion
              <input
                type="text"
                value={intercrop}
                onChange={(e) => setIntercrop(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
              />
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
              <Plus size={15} />
              Save tree plot
            </button>
          </form>
        </section>

        {/* Active Tree Plots & Multi-Year Timeline */}
        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-7 dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Multi-year growth stage timeline</h2>
            <span className="text-xs font-semibold text-stone-500">{plots.length} plot(s)</span>
          </div>

          {plots.length === 0 ? (
            <p className="rounded-xl bg-stone-50 p-6 text-center text-sm text-stone-500 dark:bg-white/[0.03]">
              Add your fruit, coffee, banana, or agroforestry plots to track tree age, growth stage, pruning, and erosion protection.
            </p>
          ) : (
            <div className="space-y-4">
              {plots.map((plot) => {
                const spec = TREE_SPECS[plot.species]
                const age = treeAgeYears(plot.plantedDate)
                const stage = getTreeStage(plot, language)
                return (
                  <div key={plot.id} className="rounded-xl border border-stone-200 p-4 dark:border-white/10">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold">
                          {spec.label[language]} · {plot.count} trees
                        </p>
                        <p className="text-xs text-stone-500 capitalize">
                          Age: <strong>{age} yrs</strong> · {stage.label} · {plot.plotType} · {plot.spacing || spec.spacing}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {plot.slopeRisk && plot.slopeRisk !== 'low' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <Mountain size={11} />
                            {plot.slopeRisk} slope
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemovePlot(plot.id)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                          aria-label="Remove tree plot">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* 6-step multi-year progress bar */}
                    <div className="mt-3 grid grid-cols-6 gap-1">
                      {GROWTH_STAGES.map((st, idx) => (
                        <div key={st} className="text-center">
                          <div
                            className={`h-2 rounded-full ${
                              idx < stage.index
                                ? 'bg-emerald-600'
                                : idx === stage.index
                                  ? 'bg-lime-400 ring-2 ring-lime-200'
                                  : 'bg-stone-200 dark:bg-stone-800'
                            }`}
                          />
                          <p className={`mt-1 text-[10px] ${idx === stage.index ? 'font-extrabold text-brand-700 dark:text-lime-300' : 'text-stone-400'}`}>
                            {STAGE_LABEL[st]}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 space-y-1 rounded-lg bg-brand-50/70 p-3 text-xs dark:bg-brand-900/20">
                      <p>
                        <strong>Pruning:</strong> {spec.pruningTip}
                      </p>
                      <p>
                        <strong>Fertilizing:</strong> {spec.fertilizingTip}
                      </p>
                      <p>
                        <strong>Intercrop:</strong> {plot.intercrop || spec.intercrop}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Harvest Yield Tracker + Tree Health Checklists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
          <h2 className="text-base font-extrabold">Tree harvest &amp; yield tracker</h2>
          <form onSubmit={handleYieldSubmit} className="mt-3 space-y-2.5">
            <input
              type="text"
              required
              value={yieldNote}
              onChange={(e) => setYieldNote(e.target.value)}
              placeholder="e.g. Avocado picking from upper terrace"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                step="any"
                value={yieldKg}
                onChange={(e) => setYieldKg(e.target.value)}
                placeholder="Yield (kg)"
                className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-white/10 dark:bg-stone-800"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">
                <Plus size={15} />
                Log harvest
              </button>
            </div>
          </form>
          <div className="mt-4 space-y-2">
            {treeDiary.length === 0 ? (
              <p className="py-4 text-center text-xs text-stone-500">No tree harvests logged yet.</p>
            ) : (
              treeDiary.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-2 rounded-xl bg-stone-50 p-3 text-xs dark:bg-white/[0.04]">
                  <div>
                    <p className="text-sm font-bold">{entry.summary}</p>
                    <p className="text-stone-500">
                      {entry.date} · {entry.plot}
                      {entry.quantityKg ? ` · ${entry.quantityKg} kg` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveDiary(entry.id)}
                    className="rounded-lg p-1 text-stone-400 hover:text-rose-600">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-extrabold">Tree pest &amp; disease prevention</h2>
          </div>
          <div className="mt-3 space-y-3">
            {TREE_OUTBREAK_TEMPLATES.map((tpl) => (
              <div key={tpl.id} className="rounded-xl border border-stone-200 p-3 dark:border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold">{tpl.name[language]}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${tpl.severity === 'high' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}`}>
                    {tpl.severity}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-500">{tpl.signs}</p>
                <ul className="mt-2 space-y-1 text-xs text-stone-700 dark:text-stone-300">
                  {tpl.prevention.map((step) => (
                    <li key={step} className="flex items-start gap-1.5">
                      <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
