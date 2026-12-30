/** Talks to the MuhinziAlert backend's /admin routes with the signed-in session. */

export const API_URL = (import.meta.env.DEV && import.meta.env.VITE_API_URL?.trim() || 'https://muhinzialert-production.up.railway.app').replace(/\/+$/, '')

const TOKEN_KEY = 'muhinzi_admin_token'

export const getToken = () => sessionStorage.getItem(TOKEN_KEY)
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

let onSignedOut: () => void = () => undefined
export const setSignedOutHandler = (fn: () => void) => {
  onSignedOut = fn
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && path !== '/admin/login') {
    clearToken()
    onSignedOut()
  }
  if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`)
  return data as T
}

export async function login(password: string): Promise<void> {
  const data = await request<{ token: string }>('POST', '/admin/login', { password })
  sessionStorage.setItem(TOKEN_KEY, data.token)
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
}

// ---------- Data shapes ----------

export type Lang = 'en' | 'rw' | 'fr'
export type Localized = Record<Lang, string>
export interface Count {
  name: string
  count: number
}

export interface Overview {
  generatedAt: string
  farming?: { animals: number; groups: number; bySpecies: Count[]; treePlots: number; trees: number }
  farmers: {
    total: number
    app: number
    ussd: number
    smsOn: number
    weeklyTipsOn: number
    byDistrict: Count[]
    byCrop: Count[]
    byLanguage: Count[]
    byMode?: Count[]
  }
  scans: { last30Days: number; sick: number; topProblems: Count[]; byDistrict: Count[] }
  feedback: { total: number; new: number; averageRating: number | null; byCategory: Count[] }
  ideas: { id: string; title: Localized; votes: number; status: string }[]
  announcements: { live: number; total: number }
}

export interface Announcement {
  id: string
  title: Localized
  body: Localized
  link: string | null
  priority: 'normal' | 'important'
  target: { districts: string[]; crops: string[]; modes?: string[] }
  active: boolean
  expiresAt: string | null
  createdAt: string
  sms?: { requested: boolean; sent: number }
}

export type FeedbackStatus = 'new' | 'reviewed' | 'planned' | 'done'
export interface Feedback {
  id: string
  category: 'idea' | 'problem' | 'praise' | 'other'
  message: string
  rating: number | null
  district: string
  language: Lang
  appVersion: string
  platform: string
  status: FeedbackStatus
  adminNote: string
  createdAt: string
}

export type IdeaStatus = 'open' | 'planned' | 'building' | 'done'
export interface Idea {
  id: string
  title: Localized
  description: Localized
  status: IdeaStatus
  active: boolean
  votes: number
  createdAt: string
}

export interface MarketPriceEntry {
  market: string
  district: string
  distanceKm: number | null
  latest: { month: string; price: number }
  avg12: number
  min12: number
  max12: number
  change3m: number | null
  series: { month: string; price: number }[]
}

export interface CropMarketPrice {
  crop: string
  unit?: string
  currency?: string
  markets: MarketPriceEntry[]
  national: { month: string; median: number; markets: number } | null
  level: 'high' | 'low' | 'normal' | 'unknown'
  bestMonth: number | null
}

export interface MarketPricesResponse {
  source: string
  dataAsOf: string
  district: string
  crops: CropMarketPrice[]
}

/** AI translation (server-side Gemini): returns the text in all three languages. */
export async function translateText(from: Lang, text: string): Promise<Localized> {
  const res = await request<{ translations: { t: Localized } }>('POST', '/admin/ai/translate', { from, texts: { t: text } })
  return res.translations.t
}
