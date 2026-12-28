/**
 * Two sites in one: the public MuhinziAlert website (home, features, how it works, about)
 * and the admin console under #/admin. Hash routing keeps it working on any static host.
 */
import { useEffect, useState } from 'react'

import AdminApp from './AdminApp'
import FarmerApp from './farmer/FarmerApp'
import { SiteApp } from './site/SiteApp'

const ADMIN_PAGES = ['overview', 'announcements', 'feedback', 'ideas']

type Mode = 'site' | 'admin' | 'farmer'

const modeFromHash = (): Mode => {
  const hash = window.location.hash
  if (hash.startsWith('#/admin')) return 'admin'
  if (hash.startsWith('#/app')) return 'farmer'
  return 'site'
}

export default function App() {
  const [mode, setMode] = useState<Mode>(() => {
    const old = window.location.hash.replace('#/', '')
    if (ADMIN_PAGES.includes(old)) window.history.replaceState(null, '', `#/admin/${old}`)
    return modeFromHash()
  })

  useEffect(() => {
    const onHash = () => setMode(modeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (mode === 'admin') return <AdminApp />
  if (mode === 'farmer') return <FarmerApp />
  return <SiteApp />
}
