import { LayoutDashboard, Lightbulb, Megaphone, MessageSquareHeart, Store, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'

import { api, clearToken, getToken, setSignedOutHandler, type Overview } from './api'
import { ApkInstallToast } from './ApkInstallToast'
import { at, useAdminLang } from './i18n'
import { InstallBanner } from './InstallBanner'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { FeedbackPage } from './pages/FeedbackPage'
import { IdeasPage } from './pages/IdeasPage'
import { Login } from './pages/Login'
import { OverviewPage } from './pages/OverviewPage'
import { PricesPage } from './pages/PricesPage'
import { Shell, type NavItem } from './Shell'

type PageId = 'overview' | 'prices' | 'announcements' | 'feedback' | 'ideas'

const PAGE_DEFS: { id: PageId; groupKey: 'insights' | 'listen' | 'reachOut'; icon: LucideIcon; Component: ComponentType }[] = [
  { id: 'overview', groupKey: 'insights', icon: LayoutDashboard, Component: OverviewPage },
  { id: 'prices', groupKey: 'insights', icon: Store, Component: PricesPage },
  { id: 'feedback', groupKey: 'listen', icon: MessageSquareHeart, Component: FeedbackPage },
  { id: 'ideas', groupKey: 'listen', icon: Lightbulb, Component: IdeasPage },
  { id: 'announcements', groupKey: 'reachOut', icon: Megaphone, Component: AnnouncementsPage },
]

/** Admin pages live under #/admin/<page>. */
const pageFromHash = (): PageId => {
  const id = window.location.hash.replace(/^#\/admin\/?/, '') as PageId
  return PAGE_DEFS.some((p) => p.id === id) ? id : 'overview'
}

/** Badge counts for the navigation (new feedback), refreshed on every page change. */
function useNavCounts(enabled: boolean, page: PageId) {
  const [counts, setCounts] = useState<{ feedback?: number }>({})
  useEffect(() => {
    if (!enabled) return
    let active = true
    api
      .get<Overview>('/admin/overview')
      .then((o) => active && setCounts({ feedback: o.feedback.new }))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [enabled, page])
  return counts
}

export default function AdminApp() {
  const [signedIn, setSignedIn] = useState(() => !!getToken())
  const [page, setPage] = useState<PageId>(pageFromHash)
  const [lang] = useAdminLang()
  const txt = at(lang)
  const counts = useNavCounts(signedIn, page)

  useEffect(() => {
    document.title = 'MuhinziAlert Admin'
    setSignedOutHandler(() => setSignedIn(false))
    const onHash = () => {
      setPage(pageFromHash())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (!signedIn)
    return (
      <>
        <ApkInstallToast />
        <Login onSignedIn={() => setSignedIn(true)} />
        <InstallBanner />
      </>
    )

  const current = PAGE_DEFS.find((p) => p.id === page) ?? PAGE_DEFS[0]
  const items: NavItem[] = PAGE_DEFS.map((p) => ({
    id: p.id,
    label: txt.pages[p.id].label,
    icon: p.icon,
    group: txt.groups[p.groupKey],
    count: p.id === 'feedback' ? counts.feedback : undefined,
  }))
  const signOut = () => {
    clearToken()
    setSignedIn(false)
  }

  return (
    <>
      <ApkInstallToast />
      <Shell items={items} page={current.id} title={txt.pages[current.id].label} subtitle={txt.pages[current.id].subtitle} onSignOut={signOut}>
        <current.Component key={current.id} />
      </Shell>
      <InstallBanner />
    </>
  )
}
