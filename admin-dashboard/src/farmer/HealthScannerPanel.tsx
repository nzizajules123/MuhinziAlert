import { AlertTriangle, Camera, CheckCircle2, Info, ShieldAlert, Stethoscope } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'

import { AI_VET_DISCLAIMER, TREE_SCANNER_TIPS } from './livestockAndTrees'
import type { LanguageCode, ScannerDomain } from './types'

interface Props {
  language: LanguageCode
  district: string
  sector: string
}

const PARTS: Record<ScannerDomain, string[]> = {
  crop: ['Leaf', 'Stem', 'Root', 'Fruit / grain'],
  livestock: ['Skin / coat', 'Eye / nose', 'Wound / hoof', 'Droppings'],
  tree: ['Leaf', 'Bark / trunk', 'Root flare', 'Fruit'],
}

const VET_CHECKLIST = [
  'Sudden collapse, inability to stand, or rapid unexplained deaths in the herd',
  'Blood in saliva, droppings, or urine — or sudden abortions in pregnant stock',
  'High fever with mouth/hoof blisters or swollen lymph nodes',
  'Severe breathing distress or spreading signs affecting 2+ animals',
]

export function HealthScannerPanel({ language, district, sector }: Props) {
  const [domain, setDomain] = useState<ScannerDomain>('crop')
  const [part, setPart] = useState<string>(PARTS.crop[0])
  const [notes, setNotes] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const handleDomainChange = (next: ScannerDomain) => {
    setDomain(next)
    setPart(PARTS[next][0])
  }

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => setPreviewUrl(typeof reader.result === 'string' ? reader.result : null)
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[var(--shadow-card)] dark:border-white/10 dark:bg-stone-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Stethoscope size={20} className="text-brand-600 dark:text-lime-300" />
            <div>
              <h2 className="text-base font-extrabold">Multi-Domain Health Scanner</h2>
              <p className="text-xs text-stone-500">
                Crop Doctor · Animal / AI Vet First-Aid · Tree Health ({district} · {sector})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl bg-stone-100 p-1 dark:bg-white/5">
            {([
              { id: 'crop', label: 'Crop' },
              { id: 'livestock', label: 'Animal / AI Vet' },
              { id: 'tree', label: 'Tree' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleDomainChange(opt.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                  domain === opt.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-stone-600 hover:bg-white/70 dark:text-stone-300 dark:hover:bg-white/10'
                }`}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mandatory localized AI Vet Disclaimer */}
        {domain === 'livestock' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-extrabold">AI Vet First-Aid Safety Notice</p>
              <p className="mt-1 leading-relaxed">{AI_VET_DISCLAIMER[language]}</p>
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <p className="mb-2 text-xs font-bold text-stone-500 uppercase">
                {domain === 'livestock' ? 'Body part / symptom area' : 'Organ / plant part'}
              </p>
              <div className="flex flex-wrap gap-2">
                {PARTS[domain].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPart(p)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      part === p
                        ? 'bg-brand-600 text-white'
                        : 'border border-stone-200 bg-stone-50 text-stone-700 dark:border-white/10 dark:bg-stone-800 dark:text-stone-300'
                    }`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-6 text-center transition hover:border-brand-500 dark:border-white/15 dark:bg-white/[0.03]">
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              {previewUrl ? (
                <div className="space-y-2">
                  <img src={previewUrl} alt="Selected sample" className="mx-auto max-h-56 rounded-xl object-cover" />
                  <p className="text-xs font-semibold text-stone-500">{fileName}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Camera size={28} className="mx-auto text-brand-600 dark:text-lime-300" />
                  <p className="text-sm font-bold">Upload or take a photo ({part})</p>
                  <p className="text-xs text-stone-500">Natural daylight, steady focus, close-up of symptoms.</p>
                </div>
              )}
            </label>

            <label className="block text-xs font-bold text-stone-500">
              Observed signs (optional)
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  domain === 'livestock'
                    ? 'e.g. Reduced appetite since yesterday, mild cough, 1 of 4 goats affected'
                    : domain === 'tree'
                      ? 'e.g. Yellowing leaves on 2-year avocado, small bark holes'
                      : 'e.g. Brown spots spreading after 3 rainy days'
                }
                className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 dark:border-white/10 dark:bg-stone-800 dark:text-white"
              />
            </label>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
              <Info size={17} className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
              <div className="leading-relaxed">
                <p className="font-extrabold">Server-side Gemini Vision</p>
                <p className="mt-1">
                  Automated image diagnosis runs securely on the MuhinziAlert server when{' '}
                  <code className="rounded bg-black/10 px-1 font-mono">GEMINI_API_KEY</code> is configured (never stored in the browser).
                  In the Android/Expo app, this domain choice ({domain}) is passed directly to{' '}
                  <code className="rounded bg-black/10 px-1 font-mono">diagnosePlant(..., &#123; domain &#125;)</code>.
                </p>
              </div>
            </div>

            {domain === 'livestock' ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900 dark:bg-rose-950/30">
                <div className="flex items-center gap-2 text-sm font-extrabold text-rose-800 dark:text-rose-200">
                  <AlertTriangle size={16} />
                  Sector Veterinary Officer escalation checklist
                </div>
                <ul className="mt-2.5 space-y-2 text-xs text-rose-900 dark:text-rose-200/90">
                  {VET_CHECKLIST.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : domain === 'tree' ? (
              <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-800 dark:bg-brand-900/20">
                <p className="text-sm font-extrabold text-brand-900 dark:text-lime-200">Tree photo capture checklist</p>
                <ul className="mt-2.5 space-y-2 text-xs text-stone-700 dark:text-stone-300">
                  {TREE_SCANNER_TIPS[language].map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-800 dark:bg-brand-900/20">
                <p className="text-sm font-extrabold text-brand-900 dark:text-lime-200">Crop photo capture checklist</p>
                <ul className="mt-2.5 space-y-2 text-xs text-stone-700 dark:text-stone-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                    <span>Capture one clear sick leaf/stem alongside a healthy one for contrast.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                    <span>Include the underside of leaves to reveal aphids, mites, or fungal spores.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-600 dark:text-lime-300" />
                    <span>Confirmed disease reports can be shared anonymously in the Alerts tab.</span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
