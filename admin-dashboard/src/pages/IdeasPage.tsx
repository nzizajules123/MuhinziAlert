import { Plus, ThumbsUp, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { api, type Idea, type IdeaStatus, type Localized } from '../api'
import { Badge, Button, Card, ErrorNote, selectClass, Loading, LocalizedInput } from '../ui'
import { formatDate, pick } from '../constants'

const STATUSES: { value: IdeaStatus; label: string }[] = [
  { value: 'open', label: 'Open for votes' },
  { value: 'planned', label: 'Planned' },
  { value: 'building', label: 'Being built' },
  { value: 'done', label: 'Done' },
]
const empty = (): Localized => ({ en: '', rw: '', fr: '' })

export function IdeasPage() {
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
    await api.patch(`/admin/ideas/${idea.id}`, patch).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }
  const remove = async (idea: Idea) => {
    if (!window.confirm(`Delete "${pick(idea.title)}" and its votes count?`)) return
    await api.del(`/admin/ideas/${idea.id}`).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }

  const sorted = [...(items ?? [])].sort((a, b) => b.votes - a.votes)
  const top = Math.max(1, ...sorted.map((i) => i.votes))

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <Card title="Add a feature idea">
        <form onSubmit={submit} className="space-y-5">
          <p className="text-sm text-stone-500">Farmers see these in the app's Feedback page and vote for what they want next.</p>
          <LocalizedInput label="Feature" value={title} onChange={setTitle} maxLength={80} />
          <LocalizedInput label="Short description" value={description} onChange={setDescription} multiline maxLength={300} />
          <ErrorNote error={formError} />
          <div className="grid">
            <Button type="submit" disabled={busy}>
              <Plus size={16} /> {busy ? 'Saving…' : 'Add idea'}
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Votes from farmers">
        <ErrorNote error={error} />
        {!items ? (
          <Loading />
        ) : sorted.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500">No ideas yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {sorted.map((idea) => (
              <li key={idea.id} className="py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{pick(idea.title)}</h3>
                      {!idea.active && <Badge>Hidden</Badge>}
                    </div>
                    {pick(idea.description) && <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{pick(idea.description)}</p>}
                    <div className="mt-2 flex items-center gap-2" title={`${idea.votes} vote(s)`}>
                      <ThumbsUp size={14} className="shrink-0 text-brand-600 dark:text-brand-200" />
                      <span className="h-2.5 rounded-r bg-brand-500 dark:bg-brand-200" style={{ width: `${Math.max(2, (idea.votes / top) * 60)}%` }} />
                      <span className="text-sm font-semibold tabular-nums">
                        {idea.votes} vote{idea.votes === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">Added {formatDate(idea.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select className={selectClass} value={idea.status} onChange={(e) => update(idea, { status: e.target.value as IdeaStatus })} aria-label="Status">
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <Button small variant="soft" onClick={() => update(idea, { active: !idea.active })}>
                      {idea.active ? 'Hide' : 'Show'}
                    </Button>
                    <Button small variant="danger" onClick={() => remove(idea)}>
                      <Trash2 size={14} />
                      <span className="sr-only">Delete</span>
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
