import { PhoneCall, RotateCcw, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { API_URL } from '../api'
import { USSD_CODE } from '../apk'

/** Interactive *384*7507# simulator backed directly by ussd-backend/ussdHandler.js via POST /api/ussd. */
export function UssdSimulator({ defaultPhone }: { defaultPhone?: string }) {
  const [phoneNumber, setPhoneNumber] = useState(defaultPhone || '+250788000123')
  const [sessionId, setSessionId] = useState(() => `web-${Date.now()}`)
  const [textTrail, setTextTrail] = useState('')
  const [screen, setScreen] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ended = screen?.startsWith('END ') ?? false
  const bodyText = screen ? screen.replace(/^(CON|END)\s+/, '') : ''

  const sendUssd = async (nextText: string, freshSession = false) => {
    setBusy(true)
    setError(null)
    const sid = freshSession ? `web-${Date.now()}` : sessionId
    if (freshSession) setSessionId(sid)
    try {
      const res = await fetch(`${API_URL}/ussd`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sid,
          phoneNumber: phoneNumber.trim() || '+250788000123',
          serviceCode: USSD_CODE,
          text: nextText,
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const reply = await res.text()
      setScreen(reply)
      setTextTrail(nextText)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach /api/ussd')
    } finally {
      setBusy(false)
    }
  }

  const dial = () => {
    setInput('')
    void sendUssd('', true)
  }

  const reply = (e: FormEvent) => {
    e.preventDefault()
    if (!input.trim() || busy || ended) return
    const val = input.trim()
    setInput('')
    const next = textTrail ? `${textTrail}*${val}` : val
    void sendUssd(next)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
          <div className="flex items-center gap-2 text-brand-700 dark:text-lime-300">
            <PhoneCall size={18} />
            <h2 className="text-base font-extrabold">Live USSD Simulator ({USSD_CODE})</h2>
          </div>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Runs the exact backend menu handler with all 5 provinces, 30 districts, 416 sectors, cells and villages of Rwanda.
          </p>
          <label className="mt-4 block">
            <span className="mb-1 block text-xs font-bold text-stone-600 dark:text-stone-300">Test phone number</span>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-mono text-sm text-stone-900 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-stone-800 dark:text-white"
            />
          </label>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={dial}
              disabled={busy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-50">
              <PhoneCall size={15} />
              {screen ? 'Redial' : 'Dial'} {USSD_CODE}
            </button>
            {screen && (
              <button
                type="button"
                onClick={() => {
                  setScreen(null)
                  setTextTrail('')
                  setInput('')
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 dark:border-white/10 dark:text-stone-300 dark:hover:bg-white/5">
                <RotateCcw size={15} />
              </button>
            )}
          </div>
          {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="mx-auto max-w-md rounded-[2rem] border-4 border-stone-800 bg-stone-950 p-5 text-white shadow-2xl">
          <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-stone-400">
            <span>MTN / Airtel RW</span>
            <span className="font-mono text-lime-300">{USSD_CODE}</span>
            <span>0 MB Data</span>
          </div>

          <div className="min-h-[240px] rounded-2xl border border-white/10 bg-stone-900 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap text-emerald-100">
            {busy ? (
              <span className="text-stone-400">Running USSD code…</span>
            ) : screen ? (
              <>
                <span className={`mb-2 inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase ${ended ? 'bg-amber-500/20 text-amber-300' : 'bg-lime-500/20 text-lime-300'}`}>
                  {ended ? 'Session ended' : 'Session active'}
                </span>
                <div>{bodyText}</div>
              </>
            ) : (
              <div className="flex h-[200px] flex-col items-center justify-center text-center text-stone-400">
                <p className="font-mono text-2xl font-bold text-lime-300">{USSD_CODE}</p>
                <p className="mt-2 font-sans text-xs">Press “Dial {USSD_CODE}” to start a live session.</p>
              </div>
            )}
          </div>

          <form onSubmit={reply} className="mt-4 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!screen || ended || busy}
              placeholder={ended ? 'Redial to start again' : 'Reply (e.g. 1, 2, 98)...'}
              className="flex-1 rounded-xl border border-white/15 bg-stone-800 px-3 py-2.5 font-mono text-sm text-white placeholder:text-stone-500 outline-none focus:border-lime-400 disabled:opacity-40"
            />
            <button
              type="submit"
              disabled={!screen || ended || busy || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-extrabold text-forest-950 transition hover:bg-lime-300 disabled:opacity-40">
              <Send size={15} />
              Send
            </button>
          </form>

          {textTrail && (
            <p className="mt-3 truncate font-mono text-[11px] text-stone-500">
              USSD path: {textTrail}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
