import { useEffect, useState } from 'react'
import { API_URL } from '../api'
import type { LanguageCode } from './types'

type Price = {
  id: string
  label: Record<LanguageCode, string>
  unit: string
  refPrice: number
  month: string
  market: string
}

export function LivestockPrices({ district, language }: { district: string; language: LanguageCode }) {
  const [prices, setPrices] = useState<Price[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [refresh, setRefresh] = useState(0)
  const label = (en: string, rw: string, fr: string) => language === 'rw' ? rw : language === 'fr' ? fr : en

  useEffect(() => {
    const controller = new AbortController()
    setState('loading')
    fetch(`${API_URL}/market/livestock?${new URLSearchParams({ district })}`, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error('Prices unavailable')
        const data = await res.json() as { products: Price[] }
        if (!Array.isArray(data.products)) throw new Error('Invalid prices')
        if (!controller.signal.aborted) { setPrices(data.products); setState('ready') }
      })
      .catch(() => { if (!controller.signal.aborted) { setPrices([]); setState('error') } })
    return () => controller.abort()
  }, [district, refresh])

  return <section className="rounded-3xl border border-emerald-200 bg-white p-5 dark:border-emerald-900 dark:bg-stone-900">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{label('Livestock market prices', 'Ibiciro by’amatungo', 'Prix du bétail')}</h2>
      <button type="button" onClick={() => setRefresh(n => n + 1)} className="rounded-xl bg-emerald-700 px-3 py-2 text-sm text-white">
        {label('Refresh', 'Vugurura', 'Actualiser')}
      </button>
    </div>
    <p className="mt-1 text-sm text-stone-500">{label('WFP Rwanda retail records. Dates and markets vary by product.', 'Amakuru ya WFP ku masoko. Amatariki aratandukanye.', 'Données de détail du PAM au Rwanda. Les dates varient selon le produit.')}</p>
    {state === 'loading' && <p className="mt-4">{label('Loading prices…', 'Turazana ibiciro…', 'Chargement…')}</p>}
    {state === 'error' && <p role="alert" className="mt-4">{label('Prices unavailable. Try again.', 'Ibiciro ntibiboneka. Ongera ugerageze.', 'Prix indisponibles. Réessayez.')}</p>}
    {state === 'ready' && prices.length === 0 && <p className="mt-4">{label('No reported prices available.', 'Nta biciro biboneka.', 'Aucun prix disponible.')}</p>}
    {state === 'ready' && <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {prices.map(p => <article key={p.id} className="rounded-2xl border border-stone-200 p-4 dark:border-stone-700">
        <h3 className="font-semibold">{p.label[language]}</h3>
        <p className="mt-2 text-xl font-bold text-emerald-700 dark:text-emerald-400">{p.refPrice.toLocaleString()} RWF / {p.unit === 'animal' ? label('animal', 'itungo', 'animal') : p.unit === 'egg' ? label('egg', 'igi', 'œuf') : p.unit}</p>
        <p className="mt-1 text-xs text-stone-500">{p.market} · {p.month} · WFP</p>
        {Date.now() - Date.parse(p.month + '-01') > 183 * 86400000 && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">{label('Historical price', 'Igiciro cyo mu gihe cyashize', 'Prix historique')}</p>}
      </article>)}
    </div>}
  </section>
}
