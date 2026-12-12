/**
 * Top floating toast + reusable button to download and install the MuhinziAlert
 * Android APK (v1.0.1) directly from the admin dashboard / web portal.
 */
import { CheckCircle2, Download, Smartphone, X } from 'lucide-react'
import { useState } from 'react'

const APK_VERSION = '1.0.1'
const APK_FILENAME = `MuhinziAlert-${APK_VERSION}.apk`
const DEFAULT_APK_URL = 'https://expo.dev/artifacts/eas/HJUfVF2s_fAMll20wawI-mkjV1Y44-2tmMBcgECGm8s.apk'
const APK_DOWNLOAD_URL =
  ((import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined) || '').trim() || DEFAULT_APK_URL

const DISMISS_KEY = `muhinzi_admin_apk_toast_dismissed_${APK_VERSION}`
const SNOOZE_MS = 7 * 86400000

const isStandaloneApp = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: window-controls-overlay)').matches ||
  window.matchMedia('(display-mode: fullscreen)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  document.referrer.startsWith('android-app://') ||
  /; wv\)/i.test(navigator.userAgent)

const snoozed = () => Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < SNOOZE_MS

/** Compact top-bar button that lets browser visitors download the Android APK. Hidden when running as an installed app. */
export function InstallApkButton({ compact = false }: { compact?: boolean }) {
  if (isStandaloneApp()) return null
  return (
    <a
      href={APK_DOWNLOAD_URL}
      download={APK_FILENAME}
      rel="noopener noreferrer"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98]"
      title={`Download MuhinziAlert v${APK_VERSION} Android APK`}>
      <Download size={14} />
      <span>{compact ? 'APK' : `Install APK (v${APK_VERSION})`}</span>
    </a>
  )
}

/** Floating top toast prompting visitors to download and install the mobile APK. */
export function ApkInstallToast() {
  const [hidden, setHidden] = useState(snoozed)
  const [started, setStarted] = useState(false)

  if (hidden || isStandaloneApp()) return null

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setHidden(true)
  }

  const onInstallClick = () => {
    setStarted(true)
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
  }

  return (
    <div
      role="status"
      className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-brand-200 bg-white/95 p-3.5 shadow-xl backdrop-blur sm:inset-x-6 sm:top-4 dark:border-brand-700/60 dark:bg-stone-900/95">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
        {started ? <CheckCircle2 size={19} /> : <Smartphone size={19} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-stone-900 dark:text-white">
          Install MuhinziAlert Mobile App (v{APK_VERSION})
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {started
            ? 'Downloading APK… Tap the downloaded file to install it on your phone.'
            : 'Download the latest Android APK to install or update MuhinziAlert on mobile.'}
        </p>
      </div>
      {!started && (
        <a
          href={APK_DOWNLOAD_URL}
          download={APK_FILENAME}
          rel="noopener noreferrer"
          onClick={onInstallClick}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98]">
          <Download size={14} />
          <span>Install APK</span>
        </a>
      )}
      <button
        type="button"
        onClick={dismiss}
        className="shrink-0 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-stone-800 dark:hover:text-stone-200"
        aria-label="Dismiss install APK notice">
        <X size={16} />
      </button>
    </div>
  )
}
