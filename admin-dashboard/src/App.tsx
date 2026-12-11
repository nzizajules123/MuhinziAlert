import { LayoutDashboard, Lightbulb, LogOut, Megaphone, MessageSquareHeart, Sprout } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'

import { API_URL, clearToken, getToken, setSignedOutHandler } from './api'
import { InstallBanner } from './InstallBanner'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { FeedbackPage } from './pages/FeedbackPage'
import { IdeasPage } from './pages/IdeasPage'
import { Login } from './pages/Login'
import { OverviewPage } from './pages/OverviewPage'

type PageId = 'overview' | 'announcements' | 'feedback' | 'ideas'

const PAGES: { id: PageId; label: string; icon: ComponentType<{ size?: number }>; Component: ComponentType; subtitle: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, Component: OverviewPage, subtitle: 'How the app is being used' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, Component: AnnouncementsPage, subtitle: 'Send news and notifications to farmers' },
  { id: 'feedback', label: 'Feedback', icon: MessageSquareHeart, Component: FeedbackPage, subtitle: 'What farmers tell you from the app' },
  { id: 'ideas', label: 'Feature ideas', icon: Lightbulb, Component: IdeasPage, subtitle: 'Let farmers vote for what to build next' },
]

const pageFromHash = (): PageId => {
  const id = window.location.hash.replace('#/', '') as PageId
  return PAGES.some((p) => p.id === id) ? id : 'overview'
}

export default function App() {
  const [signedIn, setSignedIn] = useState(() => !!getToken())
  const [page, setPage] = useState<PageId>(pageFromHash)

  useEffect(() => {
    setSignedOutHandler(() => setSignedIn(false))
    const onHash = () => setPage(pageFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (!signedIn)
    return (
      <>
        <Login onSignedIn={() => setSignedIn(true)} />
        <InstallBanner />
      </>
    )

  const current = PAGES.find((p) => p.id === page) ?? PAGES[0]
  const signOut = () => {
    clearToken()
    setSignedIn(false)
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-stone-200 bg-white px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0 dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-2.5 px-2">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white">
            <Sprout size={18} />
          </span>
          <div>
            <div className="text-sm font-extrabold">MuhinziAlert</div>
            <div className="text-xs text-stone-500">Admin dashboard</div>
          </div>
        </div>
        <nav className="mt-4 flex gap-1 overflow-x-auto lg:mt-8 lg:flex-col" aria-label="Main">
          {PAGES.map((p) => {
            const Icon = p.icon
            const on = p.id === page
            return (
              <a
                key={p.id}
                href={`#/${p.id}`}
                aria-current={on ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${on ? 'bg-brand-50 text-brand-700 dark:bg-stone-800 dark:text-brand-200' : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'}`}>
                <Icon size={17} />
                {p.label}
              </a>
            )
          })}
        </nav>
        <div className="mt-4 lg:absolute lg:inset-x-4 lg:bottom-4">
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">
            <LogOut size={17} /> Sign out
          </button>
          <p className="mt-2 hidden truncate px-3 text-[11px] text-stone-400 lg:block" title={API_URL}>
            {API_URL.replace(/^https?:\/\//, '')}
          </p>
        </div>
      </aside>

      <main className="px-4 py-6 sm:px-8 lg:py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight">{current.label}</h1>
          <p className="text-sm text-stone-500">{current.subtitle}</p>
        </header>
        <current.Component key={current.id} />
      </main>
      <InstallBanner />
    </div>
  )
}
