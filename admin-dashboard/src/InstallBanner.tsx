/**
 * "Install the admin app" notice. Chrome and Edge fire `beforeinstallprompt` when the
 * dashboard can be installed; we keep that event and show our own banner with an
 * Install button. Hidden once installed, or for 14 days after "Not now".
 */
import { Download, MonitorSmartphone, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from './ui'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'muhinzi_admin_install_dismissed'
const SNOOZE_MS = 14 * 86400000

const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: window-controls-overlay)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

const snoozed = () => Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < SNOOZE_MS

export function InstallBanner() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isInstalled)
  const [hidden, setHidden] = useState(snoozed)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault() // show our banner instead of the browser's mini-bar
      setPrompt(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed || hidden || !prompt) return null

  const install = async () => {
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    setPrompt(null)
    if (outcome === 'accepted') setInstalled(true)
  }
  const later = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setHidden(true)
  }

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center gap-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-xl sm:inset-x-auto sm:right-6 sm:bottom-6 dark:border-stone-700 dark:bg-stone-900">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
        <MonitorSmartphone size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Install the MuhinziAlert Admin app</p>
        <p className="text-xs text-stone-500 dark:text-stone-400">Open the dashboard from your desktop or phone home screen, in its own window.</p>
      </div>
      <Button small onClick={install}>
        <Download size={14} /> Install
      </Button>
      <button onClick={later} className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800" aria-label="Not now">
        <X size={16} />
      </button>
    </div>
  )
}
