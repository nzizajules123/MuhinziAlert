import { BellRing, MessageSquareText, Send, Trash2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { api, type Announcement, type Localized } from '../api'
import { Badge, Button, Card, ErrorNote, inputClass, Loading, LocalizedInput } from '../ui'
import { CROPS, cropLabel, DISTRICTS, formatDate, pick } from '../constants'

const LINKS: { value: string; label: string }[] = [
  { value: '', label: 'No screen (just the message)' },
  { value: '/', label: 'Home' },
  { value: '/alerts', label: 'Alerts' },
  { value: '/advisor', label: 'AI advisor' },
  { value: '/diary', label: 'Farm diary' },
  { value: '/market', label: 'Market prices' },
  { value: '/calculator', label: 'Input calculator' },
  { value: '/outbreaks', label: 'Diseases nearby' },
  { value: '/expert', label: 'Ask an expert' },
  { value: '/feedback', label: 'Feedback & feature votes' },
  { value: '/calendar', label: 'Farm calendar' },
  { value: '/settings', label: 'Settings' },
]

const empty = (): Localized => ({ en: '', rw: '', fr: '' })

function Toggle({ items, selected, onChange, label }: { items: string[]; selected: string[]; onChange: (v: string[]) => void; label: (s: string) => string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => {
        const on = selected.includes(item)
        return (
          <button
            type="button"
            key={item}
            onClick={() => onChange(on ? selected.filter((s) => s !== item) : [...selected, item])}
            aria-pressed={on}
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-stone-300 text-stone-700 hover:border-brand-500 dark:border-stone-700 dark:text-stone-300'}`}>
            {label(item)}
          </button>
        )
      })}
    </div>
  )
}

export function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)

  const [title, setTitle] = useState<Localized>(empty)
  const [body, setBody] = useState<Localized>(empty)
  const [link, setLink] = useState('')
  const [priority, setPriority] = useState<'normal' | 'important'>('normal')
  const [districts, setDistricts] = useState<string[]>([])
  const [crops, setCrops] = useState<string[]>([])
  const [expiresAt, setExpiresAt] = useState('')
  const [sendSms, setSendSms] = useState(false)
  const [audience, setAudience] = useState<{ farmers: number; smsFarmers: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<{ items: Announcement[] }>('/admin/announcements')
      .then((d) => {
        if (!active) return
        setItems(d.items)
        setLoadedAt(Date.now())
      })
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [reload])

  // How many farmers the chosen audience reaches
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      api
        .post<{ farmers: number; smsFarmers: number }>('/admin/audience', { target: { districts, crops } })
        .then((a) => active && setAudience(a))
        .catch(() => active && setAudience(null))
    }, 300)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [districts, crops])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setNotice(null)
    if (!pick(title)) return setFormError('Write a title in at least one language.')
    if (sendSms && !window.confirm(`This will send an SMS to ${audience?.smsFarmers ?? 'all matching'} farmer(s). Continue?`)) return
    setBusy(true)
    try {
      const created = await api.post<Announcement>('/admin/announcements', {
        title,
        body,
        link: link || null,
        priority,
        target: { districts, crops },
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:00`).toISOString() : null,
        sendSms,
      })
      setTitle(empty())
      setBody(empty())
      setSendSms(false)
      setNotice(`Published.${created.sms?.requested ? ` SMS sent to ${created.sms.sent} farmer(s).` : ''} Phones pick it up the next time the app refreshes.`)
      setReload((n) => n + 1)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish')
    } finally {
      setBusy(false)
    }
  }

  const setActive = async (a: Announcement, active: boolean) => {
    await api.patch(`/admin/announcements/${a.id}`, { active }).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }
  const remove = async (a: Announcement) => {
    if (!window.confirm(`Delete "${pick(a.title)}"? Farmers will stop seeing it.`)) return
    await api.del(`/admin/announcements/${a.id}`).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,26rem)_1fr]">
      <Card title="New announcement">
        <form onSubmit={submit} className="space-y-5">
          <LocalizedInput label="Title" value={title} onChange={setTitle} maxLength={80} />
          <LocalizedInput label="Message" value={body} onChange={setBody} multiline maxLength={500} />

          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Opens in the app</span>
            <select className={inputClass} value={link} onChange={(e) => setLink(e.target.value)}>
              {LINKS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1 block text-sm font-semibold">Priority</span>
            <div className="flex gap-2">
              <Button small variant={priority === 'normal' ? 'primary' : 'soft'} onClick={() => setPriority('normal')}>
                Normal
              </Button>
              <Button small variant={priority === 'important' ? 'primary' : 'soft'} onClick={() => setPriority('important')}>
                Important
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold">Districts {districts.length === 0 && <span className="font-normal text-stone-500">(none selected = all)</span>}</span>
            <Toggle items={DISTRICTS} selected={districts} onChange={setDistricts} label={(d) => d} />
          </div>
          <div className="space-y-2">
            <span className="block text-sm font-semibold">Crops {crops.length === 0 && <span className="font-normal text-stone-500">(none selected = all)</span>}</span>
            <Toggle items={CROPS} selected={crops} onChange={setCrops} label={cropLabel} />
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Show until (optional)</span>
            <input type="date" className={inputClass} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </label>

          <label className="flex items-start gap-3 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/60">
            <input type="checkbox" className="mt-1 size-4 accent-brand-600" checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} />
            <span className="text-sm">
              <span className="font-semibold">Also send by SMS</span>
              <span className="block text-stone-500">Only to farmers who turned SMS alerts on{audience ? ` (${audience.smsFarmers} of ${audience.farmers} in this audience)` : ''}.</span>
            </span>
          </label>

          <p className="text-sm text-stone-500">Reaches {audience ? <strong>{audience.farmers}</strong> : '…'} registered farmer(s), plus anyone using the app in the chosen districts.</p>
          <ErrorNote error={formError} />
          {notice && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{notice}</p>}
          <div className="grid">
            <Button type="submit" disabled={busy}>
              <Send size={16} /> {busy ? 'Publishing…' : 'Publish announcement'}
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Announcements">
        <ErrorNote error={error} />
        {!items ? (
          <Loading />
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500">Nothing published yet.</p>
        ) : (
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {items.map((a) => {
              const expired = !!a.expiresAt && Date.parse(a.expiresAt) < loadedAt
              const live = a.active && !expired
              return (
                <li key={a.id} className="flex flex-wrap items-start gap-3 py-4">
                  <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${a.priority === 'important' ? 'bg-amber-100 text-amber-700' : 'bg-brand-50 text-brand-600'}`}>
                    <BellRing size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{pick(a.title)}</h3>
                      {live ? <Badge tone="green">Live</Badge> : <Badge>{expired ? 'Expired' : 'Hidden'}</Badge>}
                      {a.priority === 'important' && <Badge tone="amber">Important</Badge>}
                      {a.sms?.requested && (
                        <Badge tone="blue">
                          <MessageSquareText size={11} className="mr-1" /> SMS {a.sms.sent}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{pick(a.body)}</p>
                    <p className="mt-1 text-xs text-stone-500">
                      {formatDate(a.createdAt)} · {a.target.districts.length ? a.target.districts.join(', ') : 'All districts'}
                      {a.target.crops.length ? ` · ${a.target.crops.map(cropLabel).join(', ')}` : ''}
                      {a.link ? ` · opens ${a.link}` : ''}
                      {a.expiresAt ? ` · until ${formatDate(a.expiresAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button small variant="soft" onClick={() => setActive(a, !a.active)}>
                      {a.active ? 'Hide' : 'Show'}
                    </Button>
                    <Button small variant="danger" onClick={() => remove(a)}>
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
    </div>
  )
}
