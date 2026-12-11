import { Lock, Sprout } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { login } from '../api'
import { Button, ErrorNote, inputClass } from '../ui'

export function Login({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(password)
      onSignedIn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-brand-600 text-white">
            <Sprout size={22} />
          </span>
          <div>
            <h1 className="text-lg font-extrabold">MuhinziAlert Admin</h1>
            <p className="text-sm text-stone-500">Sign in to manage the app</p>
          </div>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Admin password</span>
          <input type="password" autoComplete="current-password" required className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <ErrorNote error={error} />
        <div className="grid">
          <Button type="submit" disabled={busy || !password}>
            <Lock size={16} /> {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </div>
        <p className="text-xs text-stone-500">The password is set on the server as ADMIN_PASSWORD. Sessions end after 12 hours or when you close the tab.</p>
      </form>
    </main>
  )
}
