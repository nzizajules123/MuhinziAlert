import { BellRing, Clock, Eye, EyeOff, Megaphone, MessageSquareText, Send, Smartphone, Target, Trash2, Users } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

import { api, type Announcement, type Lang, type Localized } from '../api'
import { CROPS, cropLabel, DISTRICTS, formatDate, LANG_LABELS, pick } from '../constants'
import { at, useAdminLang } from '../i18n'
import { Badge, Button, Card, EmptyState, ErrorNote, inputClass, Loading, LocalizedInput, Segmented, SuccessNote } from '../ui'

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
const firstOf = (t: Localized) => t.en || t.rw || t.fr
const DRAFT_KEY = 'muhinzi_admin_announcement_draft'

interface AnnouncementDraft {
  title?: Localized
  body?: Localized
  link?: string
  districts?: string[]
  crops?: string[]
}

function consumeDraft(): AnnouncementDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    sessionStorage.removeItem(DRAFT_KEY)
    return JSON.parse(raw) as AnnouncementDraft
  } catch {
    return null
  }
}

function ChipPicker({ items, selected, onChange, label }: { items: string[]; selected: string[]; onChange: (v: string[]) => void; label: (s: string) => string }) {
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
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition ${on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-stone-700 ring-stone-200 hover:ring-brand-400 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-700'}`}>
            {label(item)}
          </button>
        )
      })}
    </div>
  )
}

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <h3 className="flex items-center gap-2.5 text-sm font-bold">
        <span className="grid size-6 place-items-center rounded-full bg-brand-600 text-xs text-white">{step}</span>
        {title}
      </h3>
      <div className="space-y-4 pl-0 sm:pl-8">{children}</div>
    </div>
  )
}

/** How the announcement will look on a farmer's phone. */
function PhonePreview({ title, body, priority, link }: { title: Localized; body: Localized; priority: 'normal' | 'important'; link: string }) {
  const [lang, setLang] = useState<Lang>('rw')
  const t = title[lang] || firstOf(title)
  const b = body[lang] || firstOf(body)
  const screen = LINKS.find((l) => l.value === link)?.label
  return (
    <div className="space-y-3">
      <Segmented<Lang> label="Preview language" value={lang} onChange={setLang} options={(Object.keys(LANG_LABELS) as Lang[]).map((l) => ({ value: l, label: LANG_LABELS[l] }))} />
      <div className="mx-auto w-full max-w-[300px] rounded-[2.2rem] bg-stone-900 p-2.5 shadow-xl ring-1 ring-stone-700">
        <div className="relative overflow-hidden rounded-[1.8rem] bg-gradient-to-b from-sky-200 via-emerald-100 to-lime-100 px-3 pt-8 pb-10 dark:from-sky-900 dark:via-emerald-950 dark:to-stone-900">
          <div className="absolute top-2 left-1/2 h-5 w-24 -translate-x-1/2 rounded-full bg-stone-900" />
          <p className="mb-3 text-center text-4xl font-extralight text-stone-800/80 tabular-nums dark:text-white/80">07:30</p>
          <div className="rounded-2xl bg-white/85 p-3 shadow-lg backdrop-blur dark:bg-stone-800/90">
            <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
              <span className="grid size-5 place-items-center rounded-md bg-brand-600 text-white">
                <Megaphone size={11} />
              </span>
              <span className="font-semibold">MuhinziAlert</span>
              <span className="ml-auto">now</span>
            </div>
            <p className="mt-1.5 text-sm font-bold text-stone-900 dark:text-white">
              {priority === 'important' && '⚠️ '}
              {t || 'Your title'}
            </p>
            <p className="mt-0.5 line-clamp-4 text-[13px] leading-snug text-stone-700 dark:text-stone-300">{b || 'Your message to farmers appears here.'}</p>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-stone-500">{screen && link ? `Tapping it opens: ${screen}` : 'Tapping it opens the Alerts tab'}</p>
    </div>
  )
}

export function AnnouncementsPage() {
  const [lang] = useAdminLang()
  const txt = at(lang)
  const [items, setItems] = useState<Announcement[] | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [filter, setFilter] = useState<'live' | 'hidden' | 'all'>('live')

  const [initialDraft] = useState<AnnouncementDraft | null>(consumeDraft)
  const [title, setTitle] = useState<Localized>(() => initialDraft?.title ?? empty())
  const [body, setBody] = useState<Localized>(() => initialDraft?.body ?? empty())
  const [link, setLink] = useState(() => initialDraft?.link ?? '')
  const [priority, setPriority] = useState<'normal' | 'important'>('normal')
  const [districts, setDistricts] = useState<string[]>(() => initialDraft?.districts ?? [])
  const [crops, setCrops] = useState<string[]>(() => initialDraft?.crops ?? [])
  const [expiresAt, setExpiresAt] = useState('')
  const [sendSms, setSendSms] = useState(false)
  const [audience, setAudience] = useState<{ farmers: number; smsFarmers: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(() => (initialDraft ? txt.prices.draftLoaded : null))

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
      setFilter('live')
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
    if (!window.confirm(`Delete "${pick(a.title, lang)}"? Farmers will stop seeing it.`)) return
    await api.del(`/admin/announcements/${a.id}`).catch((e: Error) => setError(e.message))
    setReload((n) => n + 1)
  }

  const isLive = (a: Announcement) => a.active && !(a.expiresAt && Date.parse(a.expiresAt) < loadedAt)
  const live = (items ?? []).filter(isLive)
  const shown = (items ?? []).filter((a) => (filter === 'all' ? true : filter === 'live' ? isLive(a) : !isLive(a)))

  return (
    <div className="space-y-8">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card icon={<Megaphone size={17} />} title="New announcement" subtitle="Farmers see it in Alerts and as a phone notification">
          <form onSubmit={submit} className="space-y-8">
            <Section step={1} title="Message">
              <LocalizedInput label="Title" value={title} onChange={setTitle} maxLength={80} />
              <LocalizedInput label="Message" value={body} onChange={setBody} multiline maxLength={500} />
            </Section>

            <Section step={2} title="Audience">
              <div className="space-y-2">
                <span className="block text-sm font-semibold">
                  Districts <span className="font-normal text-stone-500">{districts.length ? `(${districts.length} selected)` : '(none selected = all)'}</span>
                </span>
                <ChipPicker items={DISTRICTS} selected={districts} onChange={setDistricts} label={(d) => d} />
              </div>
              <div className="space-y-2">
                <span className="block text-sm font-semibold">
                  Crops <span className="font-normal text-stone-500">{crops.length ? `(${crops.length} selected)` : '(none selected = all)'}</span>
                </span>
                <ChipPicker items={CROPS} selected={crops} onChange={setCrops} label={cropLabel} />
              </div>
            </Section>

            <Section step={3} title="Delivery">
              <div className="grid gap-4 sm:grid-cols-2">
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
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">Show until (optional)</span>
                  <input type="date" className={inputClass} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
                </label>
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-semibold">Priority</span>
                <Segmented<'normal' | 'important'>
                  label="Priority"
                  value={priority}
                  onChange={setPriority}
                  options={[
                    { value: 'normal', label: 'Normal' },
                    { value: 'important', label: 'Important' },
                  ]}
                />
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-stone-50 p-3.5 ring-1 ring-stone-200/80 dark:bg-white/[0.03] dark:ring-white/[0.07]">
                <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} />
                <span className="text-sm">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <MessageSquareText size={15} /> Also send by SMS
                  </span>
                  <span className="block text-stone-500">Only to farmers who turned SMS alerts on{audience ? ` (${audience.smsFarmers} of ${audience.farmers} in this audience)` : ''}.</span>
                </span>
              </label>
            </Section>

            <div className="space-y-3 border-t border-stone-100 pt-5 dark:border-white/[0.06]">
              <ErrorNote error={formError} />
              {notice && <SuccessNote>{notice}</SuccessNote>}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm text-stone-500">
                  <Users size={15} /> Reaches {audience ? <strong className="text-stone-900 dark:text-white">{audience.farmers}</strong> : '…'} registered farmer(s)
                </p>
                <Button type="submit" disabled={busy}>
                  <Send size={16} /> {busy ? 'Publishing…' : 'Publish announcement'}
                </Button>
              </div>
            </div>
          </form>
        </Card>

        <div className="space-y-4 xl:sticky xl:top-8">
          <Card icon={<Smartphone size={17} />} title="Live preview" subtitle="How farmers will see it">
            <PhonePreview title={title} body={body} priority={priority} link={link} />
          </Card>
          <Card icon={<Target size={17} />} title="Audience">
            <dl className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-stone-50 p-3 dark:bg-white/[0.03]">
                <dt className="text-xs text-stone-500">App &amp; USSD</dt>
                <dd className="text-2xl font-extrabold tabular-nums">{audience?.farmers ?? '–'}</dd>
              </div>
              <div className="rounded-xl bg-stone-50 p-3 dark:bg-white/[0.03]">
                <dt className="text-xs text-stone-500">With SMS on</dt>
                <dd className="text-2xl font-extrabold tabular-nums">{audience?.smsFarmers ?? '–'}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-stone-500">{districts.length ? districts.join(', ') : 'All districts'} · {crops.length ? crops.map((c) => cropLabel(c, lang)).join(', ') : 'all crops'}</p>
          </Card>
        </div>
      </div>

      {/* Published */}
      <Card
        icon={<BellRing size={17} />}
        title="Published announcements"
        subtitle={`${live.length} live now`}
        action={
          <Segmented
            label="Filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'live', label: 'Live', count: live.length },
              { value: 'hidden', label: 'Hidden', count: (items?.length ?? 0) - live.length },
              { value: 'all', label: 'All', count: items?.length ?? 0 },
            ]}
          />
        }>
        <ErrorNote error={error} />
        {!items ? (
          <Loading />
        ) : shown.length === 0 ? (
          <EmptyState icon={<Megaphone size={22} />} text={filter === 'live' ? 'No announcement is live right now.' : 'Nothing here.'} />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {shown.map((a) => {
              const on = isLive(a)
              const expired = !!a.expiresAt && Date.parse(a.expiresAt) < loadedAt
              return (
                <li
                  key={a.id}
                  className={`relative flex flex-col overflow-hidden rounded-2xl p-4 ring-1 transition hover:shadow-(--shadow-lift) ${on ? 'bg-white ring-stone-200 dark:bg-stone-900 dark:ring-white/10' : 'bg-stone-50 ring-stone-200/70 dark:bg-white/[0.02] dark:ring-white/[0.06]'}`}>
                  <span className={`absolute inset-y-0 left-0 w-1 ${a.priority === 'important' ? 'bg-amber-400' : on ? 'bg-brand-500' : 'bg-stone-300 dark:bg-stone-700'}`} />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {on ? <Badge tone="green">Live</Badge> : <Badge>{expired ? 'Expired' : 'Hidden'}</Badge>}
                    {a.priority === 'important' && <Badge tone="amber">Important</Badge>}
                    {a.sms?.requested && (
                      <Badge tone="blue">
                        <MessageSquareText size={11} /> SMS {a.sms.sent}
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-2 font-bold">{pick(a.title, lang)}</h3>
                  <p className="mt-1 line-clamp-3 text-sm text-stone-600 dark:text-stone-300">{pick(a.body, lang)}</p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} /> {formatDate(a.createdAt, lang)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Target size={12} /> {a.target.districts.length ? a.target.districts.join(', ') : 'All districts'}
                      {a.target.crops.length ? ` · ${a.target.crops.map((c) => cropLabel(c, lang)).join(', ')}` : ''}
                    </span>
                  </p>
                  <div className="mt-4 flex gap-2 border-t border-stone-100 pt-3 dark:border-white/[0.06]">
                    <Button small variant="outline" onClick={() => setActive(a, !a.active)}>
                      {a.active ? <EyeOff size={14} /> : <Eye size={14} />} {a.active ? 'Hide' : 'Show again'}
                    </Button>
                    <Button small variant="danger" onClick={() => remove(a)}>
                      <Trash2 size={14} /> Delete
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
