/** Small shared UI pieces for the dashboard. */
import type { ReactNode } from 'react'

import type { Count, Lang, Localized } from './api'
import { LANG_LABELS } from './constants'

export function Card({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon: ReactNode }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="flex items-center gap-2 text-sm font-medium text-stone-500 dark:text-stone-400">
        <span className="text-brand-600 dark:text-brand-200">{icon}</span>
        {label}
      </div>
      <div className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">{hint}</div>}
    </div>
  )
}

/**
 * Horizontal bars for one measure (single hue, value printed at the end of each bar,
 * native tooltip on hover). The rows double as the table view.
 */
export function BarList({ items, empty, format = (n: number) => String(n), max: maxItems = 8 }: { items: Count[]; empty: string; format?: (n: number) => string; max?: number }) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-stone-500">{empty}</p>
  const shown = items.slice(0, maxItems)
  const top = Math.max(...shown.map((i) => i.count), 1)
  return (
    <ul className="space-y-0.5" role="list">
      {shown.map((item) => (
        <li key={item.name} className="group grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 rounded-md px-1 py-1 hover:bg-stone-50 dark:hover:bg-stone-800/60" title={`${item.name}: ${format(item.count)}`}>
          <span className="truncate text-sm text-stone-700 dark:text-stone-300">{item.name}</span>
          <span className="flex items-center gap-2">
            <span
              className="h-3 rounded-r bg-brand-500 transition-opacity group-hover:opacity-80 dark:bg-brand-200"
              style={{ width: `${Math.max(2, (item.count / top) * 100)}%` }}
            />
            <span className="text-sm font-semibold tabular-nums text-stone-700 dark:text-stone-200">{format(item.count)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }) {
  const tones = {
    neutral: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
    green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    red: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    blue: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  }
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled,
  small,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'soft' | 'danger' | 'ghost'
  type?: 'button' | 'submit'
  disabled?: boolean
  small?: boolean
}) {
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-stone-800 dark:text-brand-200 dark:hover:bg-stone-700',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-300',
    ghost: 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${small ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm'} ${variants[variant]}`}>
      {children}
    </button>
  )
}

/** Dropdown that sizes to its content */
export const selectClass =
  'w-auto rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-stone-700 dark:bg-stone-950 dark:focus:ring-brand-700'

export const inputClass =
  'w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-stone-700 dark:bg-stone-950 dark:focus:ring-brand-700'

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
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold">{label}</legend>
      {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
        <label key={l} className="block">
          <span className="mb-1 block text-xs font-medium text-stone-500">{LANG_LABELS[l]}</span>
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
  return <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
}

export function Loading() {
  return <p className="py-10 text-center text-sm text-stone-500">Loading…</p>
}
