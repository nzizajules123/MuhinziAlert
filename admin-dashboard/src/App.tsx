/**
 * Two sites in one: the public MuhinziAlert website (home, features, how it works, about)
 * and the admin console under #/admin. Hash routing keeps it working on any static host.
 */
import { useEffect, useState } from 'react'

import AdminApp from './AdminApp'
import { SiteApp } from './site/SiteApp'

const ADMIN_PAGES = ['overview', 'announcements', 'feedback', 'ideas']

const isAdminHash = () => window.location.hash.startsWith('#/admin')

export default function App() {
  const [admin, setAdmin] = useState(() => {
    // Old admin links (#/overview, #/feedback, ...) still open the right admin page
    const old = window.location.hash.replace('#/', '')
    if (ADMIN_PAGES.includes(old)) window.history.replaceState(null, '', `#/admin/${old}`)
    return isAdminHash()
  })

  useEffect(() => {
    const onHash = () => setAdmin(isAdminHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return admin ? <AdminApp /> : <SiteApp />
}
