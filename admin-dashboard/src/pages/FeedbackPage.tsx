import { Bug, CheckCircle2, Clock, Heart, Inbox, Languages, Lightbulb, MapPin, MessageCircle, Search, Smartphone, Star, StickyNote, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { api, type Feedback, type FeedbackStatus } from '../api'
import { formatDate, LANG_LABELS } from '../constants'
import { useAdminLang } from '../i18n'
import { Badge, Button, Card, EmptyState, ErrorNote, inputClass, Loading, Segmented, selectClass, Stat } from '../ui'

type Category = Feedback['category']
const STATUS_TONE: Record<FeedbackStatus, 'blue' | 'neutral' | 'amber' | 'green'> = { new: 'blue', reviewed: 'neutral', planned: 'amber', done: 'green' }
const CATEGORY: Record<Category, { label: string; icon: typeof Bug; tile: string; accent: string }> = {
  idea: { label: 'Feature idea', icon: Lightbulb, tile: 'bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-900', accent: 'bg-amber-400' },
  problem: { label: 'Problem', icon: Bug, tile: 'bg-rose-50 text-rose-700 ring-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-900', accent: 'bg-rose-500' },
  praise: { label: 'Praise', icon: Heart, tile: 'bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-900', accent: 'bg-emerald-500' },
  other: { label: 'Other', icon: MessageCircle, tile: 'bg-stone-100 text-stone-700 ring-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:ring-stone-700', accent: 'bg-stone-400' },
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={13} className={n <= value ? 'fill-amber-400 text-amber-400' : 'text-stone-300 dark:text-stone-600'} />
      ))}
    </span>
  )
}

export function FeedbackPage() {
  const [lang] = useAdminLang()
  const [all, setAll] = useState<Feedback[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [status, setStatus] = useState<FeedbackStatus | 'all'>('new')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [query, setQuery] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})

  useEffect(() => {
    let active = true
    api
      .get<{ items: Feedback[] }>('/admin/feedback?status=all')
      .then((d) => active && setAll(d.items))
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [reload])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all?.length ?? 0 }
    for (const f of all ?? []) c[f.status] = (c[f.status] ?? 0) + 1
    return c
  }, [all])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (all ?? []).filter(
      (f) =>
        (status === 'all' || f.status === status) &&
        (category === 'all' || f.category === category) &&
        (!q || f.message.toLowerCase().includes(q) || f.district.toLowerCase().includes(q) || f.adminNote.toLowerCase().includes(q))
    )
  }, [all, status, category, query])

  const ratings = (all ?? []).map((f) => f.rating).filter((r): r is number => typeof r === 'number')
  const avg = ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null

  const update = async (f: Feedback, patch: Partial<Pick<Feedback, 'status' | 'adminNote'>>) => {
    setAll((list) => list?.map((x) => (x.id === f.id ? { ...x, ...patch } : x)) ?? null)
    await api.patch(`/admin/feedback/${f.id}`, patch).catch((e: Error) => {
      setError(e.message)
      setReload((n) => n + 1)
    })
  }
  const remove = async (f: Feedback) => {
    if (!window.confirm('Delete this feedback?')) return
    await api.del(`/admin/feedback/${f.id}`).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="blue" icon={<Inbox size={19} />} label="New" value={counts.new ?? 0} hint="Waiting for a look" />
        <Stat tone="amber" icon={<Lightbulb size={19} />} label="Feature ideas" value={(all ?? []).filter((f) => f.category === 'idea').length} hint="Sent by farmers" />
        <Stat tone="rose" icon={<Bug size={19} />} label="Problems" value={(all ?? []).filter((f) => f.category === 'problem').length} hint="Bugs and difficulties" />
        <Stat tone="green" icon={<Star size={19} />} label="Average rating" value={avg ?? '–'} hint={`${ratings.length} rating${ratings.length === 1 ? '' : 's'}`} meter={avg ? { value: (avg / 5) * 100, label: 'Satisfaction' } : undefined} />
      </div>

      <Card padded={false}>
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/[0.06]">
          <Segmented<FeedbackStatus | 'all'>
            label="Status"
            value={status}
            onChange={setStatus}
            options={(['new', 'reviewed', 'planned', 'done', 'all'] as const).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: counts[s] ?? 0 }))}
          />
          <div className="flex flex-wrap items-center gap-2">
            <select className={selectClass} value={category} onChange={(e) => setCategory(e.target.value as Category | 'all')} aria-label="Category">
              <option value="all">All categories</option>
              {(Object.keys(CATEGORY) as Category[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY[c].label}
                </option>
              ))}
            </select>
            <label className="relative">
              <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400" />
              <input type="search" placeholder="Search messages" className={`${inputClass} w-56 pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
        </div>

        <div className="p-4">
          <p className="mb-4 text-xs text-stone-500">Sent anonymously from the app: you see the district and language, never the farmer's name or phone number.</p>
          <ErrorNote error={error} />
          {!all ? (
            <Loading />
          ) : shown.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={22} />} text={status === 'new' && !query ? 'All caught up: no new feedback.' : 'No feedback matches these filters.'} />
          ) : (
            <ul className="space-y-3">
              {shown.map((f) => {
                const cat = CATEGORY[f.category] ?? CATEGORY.other
                const Icon = cat.icon
                return (
                  <li key={f.id} className="relative overflow-hidden rounded-2xl bg-white p-4 pl-5 ring-1 ring-stone-200 transition hover:shadow-(--shadow-lift) dark:bg-stone-900 dark:ring-white/10">
                    <span className={`absolute inset-y-0 left-0 w-1 ${cat.accent}`} />
                    <div className="flex items-start gap-3">
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ${cat.tile}`}>
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">{cat.label}</span>
                          <Badge tone={STATUS_TONE[f.status] ?? 'neutral'}>{f.status}</Badge>
                          {f.rating && <Stars value={f.rating} />}
                        </div>
                        <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap">{f.message}</p>
                        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} /> {formatDate(f.createdAt, lang)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} /> {f.district || 'Unknown district'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Languages size={12} /> {LANG_LABELS[f.language] ?? f.language}
                          </span>
                          {(f.platform || f.appVersion) && (
                            <span className="inline-flex items-center gap-1">
                              <Smartphone size={12} /> {f.platform}
                              {f.appVersion ? ` v${f.appVersion}` : ''}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-white/[0.06]">
                      <select className={selectClass} value={f.status} onChange={(e) => update(f, { status: e.target.value as FeedbackStatus })} aria-label="Status">
                        {(['new', 'reviewed', 'planned', 'done'] as FeedbackStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {s[0].toUpperCase() + s.slice(1)}
                          </option>
                        ))}
                      </select>
                      <label className="relative min-w-48 flex-1">
                        <StickyNote size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400" />
                        <input
                          className={`${inputClass} pl-9`}
                          placeholder="Private note for the team"
                          value={notes[f.id] ?? f.adminNote}
                          onChange={(e) => setNotes((n) => ({ ...n, [f.id]: e.target.value }))}
                          onBlur={() => notes[f.id] !== undefined && notes[f.id] !== f.adminNote && update(f, { adminNote: notes[f.id] })}
                        />
                      </label>
                      <Button small variant="danger" onClick={() => remove(f)}>
                        <Trash2 size={14} />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </Card>
    </div>
  )
}
