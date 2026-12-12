import { CheckCircle2, Eye, EyeOff, Hammer, Lightbulb, ListChecks, Plus, ThumbsUp, Trash2, Trophy } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { api, type Idea, type IdeaStatus, type Localized } from '../api'
import { formatDate, pick } from '../constants'
import { useAdminLang } from '../i18n'
import { Badge, Button, Card, EmptyState, ErrorNote, Loading, LocalizedInput, selectClass, Stat } from '../ui'

const STATUSES: { value: IdeaStatus; label: string; tone: 'neutral' | 'amber' | 'blue' | 'green' }[] = [
  { value: 'open', label: 'Open for votes', tone: 'neutral' },
  { value: 'planned', label: 'Planned', tone: 'amber' },
  { value: 'building', label: 'Being built', tone: 'blue' },
  { value: 'done', label: 'Done', tone: 'green' },
]
const empty = (): Localized => ({ en: '', rw: '', fr: '' })
const MEDALS = ['bg-amber-400 text-amber-950', 'bg-stone-300 text-stone-800', 'bg-orange-300 text-orange-950']

export function IdeasPage() {
  const [lang] = useAdminLang()
  const [items, setItems] = useState<Idea[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [title, setTitle] = useState<Localized>(empty)
  const [description, setDescription] = useState<Localized>(empty)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<{ items: Idea[] }>('/admin/ideas')
      .then((d) => active && setItems(d.items))
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [reload])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!pick(title)) return setFormError('Write a title in at least one language.')
    setBusy(true)
    try {
      await api.post('/admin/ideas', { title, description })
      setTitle(empty())
      setDescription(empty())
      setReload((n) => n + 1)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  const update = async (idea: Idea, patch: Partial<Pick<Idea, 'status' | 'active'>>) => {
    setItems((list) => list?.map((x) => (x.id === idea.id ? { ...x, ...patch } : x)) ?? null)
    await api.patch(`/admin/ideas/${idea.id}`, patch).catch((e: Error) => {
      setError(e.message)
      setReload((n) => n + 1)
    })
  }
  const remove = async (idea: Idea) => {
    if (!window.confirm(`Delete "${pick(idea.title, lang)}" and its votes?`)) return
    await api.del(`/admin/ideas/${idea.id}`).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }

  const sorted = [...(items ?? [])].sort((a, b) => b.votes - a.votes)
  const top = Math.max(1, ...sorted.map((i) => i.votes))
  const totalVotes = sorted.reduce((s, i) => s + i.votes, 0)
  const by = (s: IdeaStatus) => sorted.filter((i) => i.status === s).length

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="green" icon={<ThumbsUp size={19} />} label="Total votes" value={totalVotes} hint={`${sorted.length} idea${sorted.length === 1 ? '' : 's'}`} />
        <Stat tone="blue" icon={<Lightbulb size={19} />} label="Open for votes" value={by('open')} hint="Farmers can vote" />
        <Stat tone="amber" icon={<ListChecks size={19} />} label="Planned" value={by('planned') + by('building')} hint={`${by('building')} being built`} />
        <Stat tone="rose" icon={<CheckCircle2 size={19} />} label="Done" value={by('done')} hint="Shipped to farmers" />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,24rem)_1fr]">
        <Card icon={<Plus size={17} />} title="Add a feature idea" subtitle="Shown on the app's Feedback page" className="xl:sticky xl:top-8">
          <form onSubmit={submit} className="space-y-5">
            <LocalizedInput label="Feature" value={title} onChange={setTitle} maxLength={80} />
            <LocalizedInput label="Short description" value={description} onChange={setDescription} multiline maxLength={300} />
            <ErrorNote error={formError} />
            <Button type="submit" disabled={busy} className="w-full">
              <Plus size={16} /> {busy ? 'Saving…' : 'Add idea'}
            </Button>
          </form>
        </Card>

        <Card icon={<Trophy size={17} />} title="Leaderboard" subtitle="Ranked by farmers' votes">
          <ErrorNote error={error} />
          {!items ? (
            <Loading />
          ) : sorted.length === 0 ? (
            <EmptyState icon={<Lightbulb size={22} />} text="No ideas yet. Add the first one so farmers can vote." />
          ) : (
            <ol className="space-y-3">
              {sorted.map((idea, i) => {
                const st = STATUSES.find((s) => s.value === idea.status) ?? STATUSES[0]
                return (
                  <li key={idea.id} className={`rounded-2xl p-4 ring-1 transition hover:shadow-(--shadow-lift) ${idea.active ? 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-white/10' : 'bg-stone-50 opacity-75 ring-stone-200/70 dark:bg-white/[0.02] dark:ring-white/[0.06]'}`}>
                    <div className="flex items-start gap-4">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold tabular-nums ${MEDALS[i] ?? 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'}`}>{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">{pick(idea.title, lang)}</h3>
                          <Badge tone={st.tone}>{idea.status === 'building' && <Hammer size={11} />}{st.label}</Badge>
                          {!idea.active && <Badge>Hidden</Badge>}
                        </div>
                        {pick(idea.description, lang) && <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{pick(idea.description, lang)}</p>}
                        <div className="mt-3 flex items-center gap-3" title={`${idea.votes} vote(s)`}>
                          <div className="h-2 flex-1 rounded-full bg-stone-100 dark:bg-stone-800">
                            <div className="h-full rounded-full bg-brand-500 dark:bg-brand-300" style={{ width: `${Math.max(2, (idea.votes / top) * 100)}%` }} />
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold tabular-nums">
                            <ThumbsUp size={13} className="text-brand-600 dark:text-brand-300" /> {idea.votes}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-white/[0.06]">
                          <select className={selectClass} value={idea.status} onChange={(e) => update(idea, { status: e.target.value as IdeaStatus })} aria-label="Status">
                            {STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                          <Button small variant="outline" onClick={() => update(idea, { active: !idea.active })}>
                            {idea.active ? <EyeOff size={14} /> : <Eye size={14} />} {idea.active ? 'Hide' : 'Show'}
                          </Button>
                          <Button small variant="danger" onClick={() => remove(idea)}>
                            <Trash2 size={14} />
                            <span className="sr-only">Delete</span>
                          </Button>
                          <span className="ml-auto text-xs text-stone-500">Added {formatDate(idea.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </Card>
      </div>
    </div>
  )
}
