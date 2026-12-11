import { Bug, Megaphone, MessageSquareHeart, RefreshCw, Smartphone, Star, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { api, type Overview } from '../api'
import { BarList, Button, Card, ErrorNote, Loading, Stat } from '../ui'
import { cropLabel, formatDate, LANG_LABELS, pick } from '../constants'

export function OverviewPage() {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    api
      .get<Overview>('/admin/overview')
      .then((d) => active && (setData(d), setError(null)))
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [reload])

  const refresh = useCallback(() => setReload((n) => n + 1), [])

  if (error && !data) return <ErrorNote error={error} />
  if (!data) return <Loading />
  const f = data.farmers

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-500">Totals only: no names or phone numbers are shown. Updated {formatDate(data.generatedAt)}.</p>
        <Button variant="soft" small onClick={refresh}>
          <RefreshCw size={14} /> Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={<Users size={16} />} label="Registered farmers" value={f.total} hint={`${f.app} app · ${f.ussd} USSD`} />
        <Stat icon={<Smartphone size={16} />} label="SMS alerts on" value={f.smsOn} hint={`${f.weeklyTipsOn} get weekly tips`} />
        <Stat icon={<Bug size={16} />} label="Plant checks (30 days)" value={data.scans.last30Days} hint={`${data.scans.sick} found a problem`} />
        <Stat
          icon={<MessageSquareHeart size={16} />}
          label="Feedback"
          value={data.feedback.total}
          hint={`${data.feedback.new} new${data.feedback.averageRating ? ` · ★ ${data.feedback.averageRating} average` : ''}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Farmers by district">
          <BarList items={f.byDistrict} empty="No farmers yet" />
        </Card>
        <Card title="Crops grown (farmers)">
          <BarList items={f.byCrop.map((c) => ({ ...c, name: cropLabel(c.name) }))} empty="No crops yet" />
        </Card>
        <Card title="Plant problems found (last 30 days)">
          <BarList items={data.scans.topProblems} empty="No problems reported" />
        </Card>
        <Card title="Plant problems by district (last 30 days)">
          <BarList items={data.scans.byDistrict} empty="No problems reported" />
        </Card>
        <Card title="Most wanted features" action={<Star size={16} className="text-amber-500" />}>
          <BarList items={data.ideas.map((i) => ({ name: pick(i.title), count: i.votes }))} empty="No feature ideas yet. Add some under Feature ideas." format={(n) => `${n} vote${n === 1 ? '' : 's'}`} />
        </Card>
        <Card title="App language">
          <BarList items={f.byLanguage.map((l) => ({ ...l, name: LANG_LABELS[l.name as keyof typeof LANG_LABELS] ?? l.name }))} empty="No farmers yet" />
          <p className="mt-4 flex items-center gap-2 text-sm text-stone-500">
            <Megaphone size={14} /> {data.announcements.live} live announcement{data.announcements.live === 1 ? '' : 's'} ({data.announcements.total} total)
          </p>
        </Card>
      </div>
    </div>
  )
}
