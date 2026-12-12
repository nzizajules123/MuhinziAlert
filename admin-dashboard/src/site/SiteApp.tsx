/** Public MuhinziAlert marketing website router (Home, Features, How it works, About). */
import { useEffect, useState } from 'react'

import { pageFromHash, type SitePage } from './content'
import { AboutPage } from './pages/AboutPage'
import { FeaturesPage } from './pages/FeaturesPage'
import { HomePage } from './pages/HomePage'
import { HowItWorksPage } from './pages/HowItWorksPage'
import { SiteLayout } from './SiteLayout'
import { useReveal } from './useReveal'

const TITLES: Record<SitePage, string> = {
  home: 'MuhinziAlert — Smart farming alerts for Rwandan farmers',
  features: 'Features — MuhinziAlert',
  'how-it-works': 'How it works — MuhinziAlert',
  about: 'About — MuhinziAlert',
}

export function SiteApp() {
  const [page, setPage] = useState<SitePage>(pageFromHash)

  useEffect(() => {
    const onHash = () => {
      setPage(pageFromHash())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = TITLES[page]
  }, [page])

  useReveal(page)

  return (
    <SiteLayout page={page}>
      {page === 'home' && <HomePage />}
      {page === 'features' && <FeaturesPage />}
      {page === 'how-it-works' && <HowItWorksPage />}
      {page === 'about' && <AboutPage />}
    </SiteLayout>
  )
}
