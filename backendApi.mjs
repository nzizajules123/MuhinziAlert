import { createRequire } from 'node:module'
import querystring from 'node:querystring'

const require = createRequire(import.meta.url)
const { handleUssdRequest } = require('./ussd-backend/ussdHandler.js')
const marketPrices = require('./ussd-backend/marketPrices.js')
const community = require('./ussd-backend/community.js')
const adminAuth = require('./ussd-backend/adminAuth.js')
const adminAi = require('./ussd-backend/adminAi.js')
const { getOutbreaks, clearOutbreakCache } = require('./ussd-backend/outbreaks.js')
const { checkAdmin, checkAppKey, rateLimit } = require('./ussd-backend/security.js')
const { getActiveSmsProvider } = require('./ussd-backend/africasTalking.js')

const memoryStore = new Map()

const OPS = {
  '==': (a, b) => a === b,
  '>=': (a, b) => a >= b,
  '<=': (a, b) => a <= b,
}

let seq = 0

function createMemoryDb() {
  return {
    listSmsFarmers: async () =>
      [...memoryStore.entries()]
        .filter(([k, v]) => k.startsWith('farmers/') && v.smsEnabled)
        .map(([k, v]) => ({ id: k.slice(8), ...v })),
    listPlantScans: async () => [],
    listDocs: async (col, opts = {}) =>
      [...memoryStore.entries()]
        .filter(([k]) => k.startsWith(`${col}/`))
        .map(([k, v]) => ({ id: k.slice(col.length + 1), ...v }))
        .filter((d) => (opts.where || []).every(([f, op, val]) => OPS[op](d[f], val))),
    getDoc: async (col, id) => memoryStore.get(`${col}/${id}`) || null,
    setDoc: async (col, id, data) => memoryStore.set(`${col}/${id}`, data),
    addDoc: async (col, data) => {
      const id = `m${Date.now().toString(36)}${(seq++).toString(36)}`
      memoryStore.set(`${col}/${id}`, data)
      return id
    },
    updateDoc: async (col, id, patch) =>
      memoryStore.set(`${col}/${id}`, { ...(memoryStore.get(`${col}/${id}`) || {}), ...patch }),
    deleteDoc: async (col, id) => memoryStore.delete(`${col}/${id}`),
    increment: async (col, id, field, n) => {
      const cur = memoryStore.get(`${col}/${id}`) || {}
      memoryStore.set(`${col}/${id}`, { ...cur, [field]: (cur[field] || 0) + n })
    },
    collection: (colName) => ({
      doc: (id) => ({
        get: async () => {
          const val = memoryStore.get(`${colName}/${id}`)
          return { exists: Boolean(val), data: () => val }
        },
        set: async (data) => {
          const prev = memoryStore.get(`${colName}/${id}`) || {}
          memoryStore.set(`${colName}/${id}`, { ...prev, ...data })
        },
      }),
    }),
  }
}

const db = createMemoryDb()

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error('body too large'))
        req.destroy()
      }
    })
    req.on('end', () => resolve(raw))
    req.on('error', reject)
  })
}

async function readJson(req) {
  const raw = await readBody(req)
  return JSON.parse(raw || '{}')
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

const USSD_MAX = 182
function fitUssd(text) {
  const prefix = text.startsWith('CON ') || text.startsWith('END ') ? text.slice(0, 4) : ''
  let body = prefix ? text.slice(4) : text
  if (body.length <= USSD_MAX) return text
  const lines = body.split('\n')
  while (lines.length > 2 && lines.join('\n').length > USSD_MAX) lines.splice(1, 1)
  body = lines.join('\n').slice(0, USSD_MAX)
  return prefix + body
}

/**
 * Handles requests mounted under `/api/*` using the original `ussd-backend` modules
 * with an in-memory store so the app works immediately without external DB credentials.
 * Returns `true` if handled, `false` otherwise.
 */
export async function handleApiRequest(req, res) {
  const fullUrl = new URL(req.url || '/', 'http://localhost')
  if (!fullUrl.pathname.startsWith('/api')) return false

  const subPath = fullUrl.pathname.replace(/^\/api/, '') || '/'
  const params = fullUrl.searchParams

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-app-key, x-admin-key')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return true
  }

  try {
    if (req.method === 'GET' && subPath === '/health') {
      sendJson(res, 200, {
        ok: true,
        service: "MuhinziAlert API (*384*7507#)",
        mode: 'in-memory',
        smsProvider: getActiveSmsProvider(),
        firebaseProject: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'memory',
      })
      return true
    }

    if (req.method === 'POST' && subPath === '/ussd') {
      const raw = await readBody(req)
      const contentType = req.headers['content-type'] || ''
      const body = contentType.includes('application/json') ? JSON.parse(raw || '{}') : querystring.parse(raw)
      const responseText = await handleUssdRequest(db, body)
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end(fitUssd(responseText))
      return true
    }

    if (req.method === 'GET' && subPath === '/market/catalog') {
      sendJson(res, 200, { items: marketPrices.LIVESTOCK_AND_TREE_PRODUCTS })
      return true
    }

    if (req.method === 'GET' && subPath === '/market/prices') {
      if (!checkAppKey(req)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return true
      }
      if (!rateLimit(req, 'market', 60, 10 * 60 * 1000)) {
        sendJson(res, 429, { error: 'slow down' })
        return true
      }
      try {
        const crops = String(params.get('crops') || '')
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
          .slice(0, 10)
        const data = await marketPrices.getPrices({
          district: String(params.get('district') || '').slice(0, 40),
          crops,
        })
        sendJson(res, 200, data)
      } catch {
        sendJson(res, 503, { error: 'market prices temporarily unavailable' })
      }
      return true
    }

    if (req.method === 'POST' && subPath === '/outbreaks/report') {
      if (!checkAppKey(req)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return true
      }
      const body = await readJson(req)
      const district = String(body.district || '').trim().slice(0, 40)
      const sector = String(body.sector || '').trim().slice(0, 40)
      const problem = String(body.problem || '').trim().slice(0, 80)
      const domain = ['crop', 'livestock', 'tree'].includes(body.domain) ? body.domain : 'crop'
      const subject = String(body.subject || '').trim().slice(0, 60)
      if (!district || !problem) {
        sendJson(res, 400, { error: 'district and problem are required' })
        return true
      }
      const id = await db.addDoc('plantScans', {
        domain,
        district,
        sector,
        subject,
        plant: subject,
        problem,
        problemKey: problem.toLowerCase(),
        kind: domain === 'livestock' ? 'animal_disease' : domain === 'tree' ? 'tree_pest' : 'pest',
        healthy: false,
        unclear: false,
        confidence: 'medium',
        severity: ['low', 'medium', 'high'].includes(body.severity) ? body.severity : 'medium',
        farmerId: String(body.farmer || 'anon').slice(0, 60),
        language: ['en', 'rw', 'fr'].includes(body.language) ? body.language : 'en',
        createdAtIso: new Date().toISOString(),
        diagnosis: {
          treatment: {
            now: Array.isArray(body.steps) ? body.steps.slice(0, 3) : [],
            prevention: Array.isArray(body.prevention) ? body.prevention.slice(0, 3) : [],
          },
        },
      })
      clearOutbreakCache(district)
      sendJson(res, 200, { ok: true, id })
      return true
    }

    if (req.method === 'GET' && subPath === '/outbreaks') {
      if (!checkAppKey(req)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return true
      }
      const domain = String(params.get('domain') || 'all').slice(0, 20)
      const district = String(params.get('district') || '').slice(0, 40)
      const sector = String(params.get('sector') || '').slice(0, 40)
      const allScans = await db.listDocs('plantScans')
      const districtDb = {
        ...db,
        listPlantScans: async () => allScans.filter((s) => s.district === district),
      }
      const data = await getOutbreaks(districtDb, {
        district,
        sector,
        farmerId: String(params.get('farmer') || '').slice(0, 60),
        domain,
      })
      sendJson(res, 200, data)
      return true
    }

    if (['/announcements', '/feedback', '/ideas', '/ideas/vote'].includes(subPath)) {
      if (!checkAppKey(req)) {
        sendJson(res, 401, { error: 'unauthorized' })
        return true
      }
      let result = null
      if (subPath === '/announcements' && req.method === 'GET') {
        result = await community.appAnnouncements(db, params)
      } else if (subPath === '/feedback' && req.method === 'POST') {
        result = await community.submitFeedback(db, await readJson(req))
      } else if (subPath === '/ideas' && req.method === 'GET') {
        result = await community.appIdeas(db, params)
      } else if (subPath === '/ideas/vote' && req.method === 'POST') {
        result = await community.toggleVote(db, await readJson(req))
      }
      if (result) sendJson(res, result.status, result.body)
      else sendJson(res, 405, { error: 'method not allowed' })
      return true
    }

    if (subPath === '/admin/login' && req.method === 'POST') {
      const result = adminAuth.login(await readJson(req))
      sendJson(res, result.status, result.body)
      return true
    }

    if (subPath.startsWith('/admin/')) {
      if (!adminAuth.isAdmin(req, checkAdmin)) {
        sendJson(res, 401, { error: 'sign in required' })
        return true
      }
      if (subPath.startsWith('/admin/ai/')) {
        const result = await adminAi.handle(db, req.method, subPath, () => readJson(req))
        sendJson(res, result.status, result.body)
        return true
      }
      if (subPath === '/admin/prices' && req.method === 'GET') {
        try {
          const district = String(params.get('district') || '').trim().slice(0, 40)
          const cropsParam = String(params.get('crops') || '').trim()
          const crops = cropsParam
            ? cropsParam
                .split(',')
                .map((c) => c.trim())
                .filter(Boolean)
                .slice(0, 12)
            : Object.keys(marketPrices.CROPS)
          sendJson(res, 200, await marketPrices.getPrices({ district, crops }))
        } catch {
          sendJson(res, 503, { error: 'market prices unavailable right now' })
        }
        return true
      }
      const result = await community.handleAdmin(db, req.method, subPath, params, () => readJson(req))
      if (result) sendJson(res, result.status, result.body)
      else sendJson(res, 404, { error: 'Not Found' })
      return true
    }

    sendJson(res, 404, { error: 'API route not found' })
    return true
  } catch (err) {
    console.error('[API]', subPath, err)
    sendJson(res, 500, { error: 'server error' })
    return true
  }
}
