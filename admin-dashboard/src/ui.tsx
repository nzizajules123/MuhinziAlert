/** Shared UI pieces for the dashboard: cards, stats, charts, buttons, inputs. */
import { Inbox, Languages, Loader2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { translateText, type Count, type Lang, type Localized } from './api'
import { LANG_LABELS } from './constants'

// ---------- Surfaces ----------

export function Card({
  title,
  subtitle,
  icon,
  action,
  footer,
  children,
  className = '',
  padded = true,
}: {
  title?: string
  subtitle?: string
  icon?: ReactNode
  action?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <section
      className={`flex flex-col rounded-2xl bg-white shadow-(--shadow-card) ring-1 ring-stone-200/80 dark:bg-stone-900 dark:ring-white/[0.07] ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            {icon && (
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 dark:bg-brand-900/40 dark:text-brand-200 dark:ring-brand-800">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="truncate text-[15px] font-bold tracking-tight">{title}</h2>}
              {subtitle && <p className="truncate text-xs text-stone-500 dark:text-stone-400">{subtitle}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      <div className={`flex-1 ${padded ? 'p-5' : ''}`}>{children}</div>
      {footer && <footer className="border-t border-stone-100 px-5 py-3 dark:border-white/[0.06]">{footer}</footer>}
    </section>
  )
}

const TONES = {
  green: { tile: 'bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-900', bar: 'bg-emerald-500' },
  blue: { tile: 'bg-sky-50 text-sky-700 ring-sky-100 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-900', bar: 'bg-sky-500' },
  amber: { tile: 'bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-900', bar: 'bg-amber-500' },
  rose: { tile: 'bg-rose-50 text-rose-700 ring-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-900', bar: 'bg-rose-500' },
} as const
export type Tone = keyof typeof TONES

/** Headline number with an icon tile, a hint line and an optional meter (0–100). */
export function Stat({
  label,
  value,
  hint,
  icon,
  tone = 'green',
  meter,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon: ReactNode
  tone?: Tone
  meter?: { value: number; label: string }
}) {
  const t = TONES[tone]
  return (
    <div className="group rounded-2xl bg-white p-5 shadow-(--shadow-card) ring-1 ring-stone-200/80 transition hover:-translate-y-0.5 hover:shadow-(--shadow-lift) dark:bg-stone-900 dark:ring-white/[0.07]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-stone-500 dark:text-stone-400">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ring-1 ${t.tile}`}>{icon}</span>
      </div>
      <p className="mt-1 text-[32px] leading-tight font-extrabold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{hint}</p>}
      {meter && (
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-[11px] font-semibold text-stone-500 dark:text-stone-400">
            <span>{meter.label}</span>
            <span className="tabular-nums">{Math.round(meter.value)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
            <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${Math.min(100, Math.max(0, meter.value))}%` }} />
          </div>
        </div>
      )}
    </div>
  )
}

// ---------- Charts ----------

/**
 * Horizontal bars for one measure: single hue, value printed at the end of each bar,
 * native tooltip on hover. The rows double as the table view.
 */
export function BarList({
  items,
  empty,
  format = (n: number) => String(n),
  max: maxItems = 8,
  ranked,
}: {
  items: Count[]
  empty: string
  format?: (n: number) => string
  max?: number
  ranked?: boolean
}) {
  if (items.length === 0) return <EmptyState text={empty} compact />
  const shown = items.slice(0, maxItems)
  const top = Math.max(...shown.map((i) => i.count), 1)
  return (
    <ul className="space-y-2.5" role="list">
      {shown.map((item, i) => (
        <li key={item.name} title={`${item.name}: ${format(item.count)}`} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-stone-700 dark:text-stone-300">
              {ranked && <span className="w-4 shrink-0 text-xs font-bold text-stone-400 tabular-nums">{i + 1}</span>}
              <span className="truncate">{item.name}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-stone-900 dark:text-stone-100">{format(item.count)}</span>
          </div>
          <div className="h-2 rounded-full bg-stone-100 dark:bg-stone-800">
            <div
              className="h-full rounded-full bg-brand-500 transition-[filter] group-hover:brightness-110 dark:bg-brand-300"
              style={{ width: `${Math.max(2, (item.count / top) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

const SERIES = ['bg-(--color-series-1)', 'bg-(--color-series-2)', 'bg-(--color-series-3)']

/** Part-to-whole for 2–3 groups: one stacked bar plus a labelled legend with counts and %. */
export function SplitBar({ items, empty }: { items: Count[]; empty: string }) {
  const total = items.reduce((s, i) => s + i.count, 0)
  if (total === 0) return <EmptyState text={empty} compact />
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={items.map((i) => `${i.name} ${i.count}`).join(', ')}>
        {items.map((item, i) =>
          item.count > 0 ? (
            <div key={item.name} title={`${item.name}: ${item.count}`} className={SERIES[i % SERIES.length]} style={{ width: `${(item.count / total) * 100}%` }} />
          ) : null
        )}
      </div>
      <ul className="mt-3 grid gap-1.5" role="list">
        {items.map((item, i) => (
          <li key={item.name} className="flex items-center gap-2 text-sm">
            <span className={`size-2.5 shrink-0 rounded-full ${SERIES[i % SERIES.length]}`} />
            <span className="flex-1 text-stone-700 dark:text-stone-300">{item.name}</span>
            <span className="font-semibold tabular-nums">{item.count}</span>
            <span className="w-10 text-right text-xs text-stone-500 tabular-nums">{Math.round((item.count / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- Small pieces ----------

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }) {
  const tones = {
    neutral: 'bg-stone-100 text-stone-700 ring-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:ring-stone-700',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900',
    amber: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900',
    red: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-900',
    blue: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-900',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${tones[tone]}`}>{children}</span>
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled,
  small,
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'soft' | 'danger' | 'ghost' | 'outline'
  type?: 'button' | 'submit'
  disabled?: boolean
  small?: boolean
  className?: string
}) {
  const variants = {
    primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:ring-brand-300',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-200 dark:hover:bg-brand-900/70',
    danger: 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950',
    ghost: 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800',
    outline: 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50 dark:bg-stone-900 dark:text-stone-200 dark:ring-stone-700 dark:hover:bg-stone-800',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${small ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2.5 text-sm'} ${variants[variant]} ${className}`}>
      {children}
    </button>
  )
}

/** Pill-shaped tab switcher; options may carry a count. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; count?: number; icon?: ReactNode }[]
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${on ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-white' : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'}`}>
            {o.icon}
            {o.label}
            {o.count !== undefined && (
              <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? 'bg-brand-600 text-white' : 'bg-stone-200 text-stone-600 dark:bg-stone-700 dark:text-stone-300'}`}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

const fieldBase =
  'rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm shadow-sm outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 dark:border-stone-700 dark:bg-stone-950 dark:focus:border-brand-400 dark:focus:ring-brand-900'
export const inputClass = `w-full ${fieldBase}`
/** Dropdown that sizes to its content */
export const selectClass = `w-auto ${fieldBase}`

/** Edit the same text in English, Kinyarwanda and French. */
export function LocalizedInput({
  label,
  value,
  onChange,
  multiline,
  maxLength,
}: {
  label: string
  value: Localized
  onChange: (v: Localized) => void
  multiline?: boolean
  maxLength: number
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Translate from the language the admin wrote in (English first, else Kinyarwanda, else French)
  const from = (['en', 'rw', 'fr'] as Lang[]).find((l) => value[l].trim())
  const translate = async () => {
    if (!from) return
    setBusy(true)
    setError(null)
    try {
      const out = await translateText(from, value[from])
      onChange({ en: (out.en || value.en).slice(0, maxLength), rw: (out.rw || value.rw).slice(0, maxLength), fr: (out.fr || value.fr).slice(0, maxLength) })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Translation failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <fieldset className="space-y-2.5">
      <div className="mb-1 flex items-center justify-between gap-2">
        <legend className="text-sm font-semibold">{label}</legend>
        <button
          type="button"
          onClick={translate}
          disabled={!from || busy}
          title={from ? `Translate from ${LANG_LABELS[from]} into the other languages` : 'Write in one language first'}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-200 transition hover:bg-violet-100 disabled:opacity-50 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-900">
          {busy ? <Loader2 size={13} className="animate-spin" /> : <Languages size={13} />}
          {busy ? 'Translating…' : from ? `AI translate from ${LANG_LABELS[from]}` : 'AI translate'}
        </button>
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
        <label key={l} className="block">
          <span className="mb-1 flex items-center justify-between text-xs font-medium text-stone-500">
            {LANG_LABELS[l]}
            <span className="tabular-nums text-stone-400">
              {value[l].length}/{maxLength}
            </span>
          </span>
          {multiline ? (
            <textarea rows={3} maxLength={maxLength} className={inputClass} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
          ) : (
            <input maxLength={maxLength} className={inputClass} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
          )}
        </label>
      ))}
      <p className="text-xs text-stone-500">Empty languages use the first one you filled in.</p>
    </fieldset>
  )
}

export function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null
  return <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-900">{error}</p>
}

export function SuccessNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-900">{children}</p>
}

export function EmptyState({ text, icon, compact, action }: { text: string; icon?: ReactNode; compact?: boolean; action?: ReactNode }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-center ${compact ? 'py-6' : 'py-14'}`}>
      <span className="grid size-12 place-items-center rounded-2xl bg-stone-100 text-stone-400 dark:bg-stone-800 dark:text-stone-500">{icon ?? <Inbox size={22} />}</span>
      <p className="max-w-xs text-sm text-stone-500 dark:text-stone-400">{text}</p>
      {action}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-stone-200/70 dark:bg-stone-800 ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/5" />
    </div>
  )
}

export function Loading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
    </div>
  )
}
