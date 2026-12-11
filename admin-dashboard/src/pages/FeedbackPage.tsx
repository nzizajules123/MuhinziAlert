import { Bug, Heart, Lightbulb, MessageCircle, Star, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { api, type Feedback, type FeedbackStatus } from '../api'
import { Badge, Button, Card, ErrorNote, inputClass, selectClass, Loading } from '../ui'
import { formatDate, LANG_LABELS } from '../constants'

const FILTERS: (FeedbackStatus | 'all')[] = ['new', 'reviewed', 'planned', 'done', 'all']
const STATUS_TONE: Record<FeedbackStatus, 'blue' | 'neutral' | 'amber' | 'green'> = { new: 'blue', reviewed: 'neutral', planned: 'amber', done: 'green' }
const CATEGORY = {
  idea: { label: 'Feature idea', icon: Lightbulb, cls: 'bg-amber-100 text-amber-700' },
  problem: { label: 'Problem', icon: Bug, cls: 'bg-red-100 text-red-700' },
  praise: { label: 'Praise', icon: Heart, cls: 'bg-emerald-100 text-emerald-700' },
  other: { label: 'Other', icon: MessageCircle, cls: 'bg-stone-100 text-stone-700' },
}

export function FeedbackPage() {
  const [filter, setFilter] = useState<FeedbackStatus | 'all'>('new')
  const [items, setItems] = useState<Feedback[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [notes, setNotes] = useState<Record<string, string>>({})

  useEffect(() => {
    let active = true
    api
      .get<{ items: Feedback[] }>(`/admin/feedback?status=${filter}`)
      .then((d) => active && setItems(d.items))
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [filter, reload])

  const update = async (f: Feedback, patch: Partial<Pick<Feedback, 'status' | 'adminNote'>>) => {
    await api.patch(`/admin/feedback/${f.id}`, patch).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }
  const remove = async (f: Feedback) => {
    if (!window.confirm('Delete this feedback?')) return
    await api.del(`/admin/feedback/${f.id}`).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }

  return (
    <Card
      title="Feedback from farmers"
      action={
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {FILTERS.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={filter === s}
              onClick={() => {
                setItems(null)
                setFilter(s)
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${filter === s ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300'}`}>
              {s}
            </button>
          ))}
        </div>
      }>
      <p className="mb-4 text-sm text-stone-500">Sent anonymously from the app: you see the district and language, never the farmer's name or phone number.</p>
      <ErrorNote error={error} />
      {!items ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-500">No {filter === 'all' ? '' : filter} feedback.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((f) => {
            const cat = CATEGORY[f.category] ?? CATEGORY.other
            const Icon = cat.icon
            return (
              <li key={f.id} className="rounded-2xl border border-stone-200 p-4 dark:border-stone-800">
                <div className="flex flex-wrap items-start gap-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${cat.cls}`}>
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">{cat.label}</span>
                      <Badge tone={STATUS_TONE[f.status] ?? 'neutral'}>{f.status}</Badge>
                      {f.rating && (
                        <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-amber-600" aria-label={`${f.rating} out of 5`}>
                          <Star size={13} className="fill-amber-400 text-amber-400" /> {f.rating}/5
                        </span>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{f.message}</p>
                    <p className="mt-2 text-xs text-stone-500">
                      {formatDate(f.createdAt)} · {f.district || 'Unknown district'} · {LANG_LABELS[f.language] ?? f.language}
                      {f.platform ? ` · ${f.platform}` : ''}
                      {f.appVersion ? ` · v${f.appVersion}` : ''}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select className={selectClass} value={f.status} onChange={(e) => update(f, { status: e.target.value as FeedbackStatus })} aria-label="Status">
                    {(['new', 'reviewed', 'planned', 'done'] as FeedbackStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    className={`${inputClass} min-w-48 flex-1`}
                    placeholder="Private note for the team"
                    value={notes[f.id] ?? f.adminNote}
                    onChange={(e) => setNotes((n) => ({ ...n, [f.id]: e.target.value }))}
                    onBlur={() => notes[f.id] !== undefined && notes[f.id] !== f.adminNote && update(f, { adminNote: notes[f.id] })}
                  />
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
    </Card>
  )
}
