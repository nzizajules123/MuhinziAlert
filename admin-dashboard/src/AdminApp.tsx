import { LayoutDashboard, Lightbulb, Megaphone, MessageSquareHeart, Store, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'

import { api, clearToken, getToken, setSignedOutHandler, type Overview } from './api'
import { ApkInstallToast } from './ApkInstallToast'
import { InstallBanner } from './InstallBanner'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { FeedbackPage } from './pages/FeedbackPage'
import { IdeasPage } from './pages/IdeasPage'
import { Login } from './pages/Login'
import { OverviewPage } from './pages/OverviewPage'
import { PricesPage } from './pages/PricesPage'
import { Shell, type NavItem } from './Shell'

type PageId = 'overview' | 'prices' | 'announcements' | 'feedback' | 'ideas'

const PAGES: { id: PageId; label: string; group: string; icon: LucideIcon; Component: ComponentType; subtitle: string }[] = [
  { id: 'overview', label: 'Overview', group: 'Insights', icon: LayoutDashboard, Component: OverviewPage, subtitle: 'How farmers are using MuhinziAlert right now' },
  { id: 'prices', label: 'Product prices', group: 'Insights', icon: Store, Component: PricesPage, subtitle: 'Retail RWF/kg crop prices across Rwandan markets' },
  { id: 'feedback', label: 'Feedback', group: 'Listen', icon: MessageSquareHeart, Component: FeedbackPage, subtitle: 'What farmers tell you from the app' },
  { id: 'ideas', label: 'Feature ideas', group: 'Listen', icon: Lightbulb, Component: IdeasPage, subtitle: 'Let farmers vote for what to build next' },
  { id: 'announcements', label: 'Announcements', group: 'Reach out', icon: Megaphone, Component: AnnouncementsPage, subtitle: 'Send news and notifications to farmers' },
]

/** Admin pages live under #/admin/<page>. */
const pageFromHash = (): PageId => {
  const id = window.location.hash.replace(/^#\/admin\/?/, '') as PageId
  return PAGES.some((p) => p.id === id) ? id : 'overview'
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

  const current = PAGES.find((p) => p.id === page) ?? PAGES[0]
  const items: NavItem[] = PAGES.map((p) => ({
    id: p.id,
    label: p.label,
    icon: p.icon,
    group: p.group,
    count: p.id === 'feedback' ? counts.feedback : undefined,
  }))
  const signOut = () => {
    clearToken()
    setSignedIn(false)
  }

  return (
    <>
      <ApkInstallToast />
      <Shell items={items} page={current.id} title={current.label} subtitle={current.subtitle} onSignOut={signOut}>
        <current.Component key={current.id} />
      </Shell>
      <InstallBanner />
    </>
  )
}
