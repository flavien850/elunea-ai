import { BaseSideService } from '@zeppos/zml/base-side'

const SUPABASE_URL = 'https://hfosegnpsqdpadtsrdcf.supabase.co'
const SUPABASE_PUBLIC_KEY = 'sb_publishable_AZigMzMr9ikP29gkIs--rw_OWWPDxoo'
const AUTH_URL = SUPABASE_URL + '/auth/v1'
const AI_GATEWAY_URL = SUPABASE_URL + '/functions/v1/ai-gateway-v13'
const MAX_BASE64_CHARS = 600000
const CHUNK_CHARS = 1800
const sessions = {}

function parseBody(response) {
  if (!response) throw new Error('Aucune réponse du téléphone.')
  if (typeof response.body === 'string') {
    try { return JSON.parse(response.body) } catch (_) { throw new Error('Réponse serveur illisible.') }
  }
  return response.body || {}
}

function messageOf(payload, fallback) {
  return String(
    payload && (payload.msg || payload.message || payload.error_description || payload.error)
      ? (payload.msg || payload.message || payload.error_description || payload.error)
      : fallback
  ).slice(0, 180)
}

function requestAuth(path, data) {
  return fetch({
    url: AUTH_URL + path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLIC_KEY
    },
    body: JSON.stringify(data)
  }).then((response) => {
    const payload = parseBody(response)
    if (response.status && (response.status < 200 || response.status >= 300)) {
      throw new Error(messageOf(payload, 'Connexion au compte Elunea impossible.'))
    }
    if (payload && !payload.access_token && (payload.error || payload.msg || payload.error_description)) {
      throw new Error(messageOf(payload, 'Connexion au compte Elunea impossible.'))
    }
    return payload
  })
}

function normalizeSession(payload) {
  if (!payload || !payload.access_token || !payload.refresh_token) {
    return { ok: false, error: 'Supabase n’a pas retourné de session. Vérifie ton compte et ton e-mail.' }
  }
  const expiresIn = Number(payload.expires_in || 3600)
  return {
    ok: true,
    accessToken: String(payload.access_token),
    refreshToken: String(payload.refresh_token),
    expiresAt: Date.now() + expiresIn * 1000,
    email: String(payload.user && payload.user.email ? payload.user.email : '')
  }
}

function callAi(accessToken, data) {
  return fetch({
    url: AI_GATEWAY_URL,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLIC_KEY,
      Authorization: 'Bearer ' + accessToken
    },
    body: JSON.stringify(data)
  }).then((response) => {
    const payload = parseBody(response)
    if (response.status && (response.status < 200 || response.status >= 300)) {
      throw new Error(messageOf(payload, 'Le service Elunea est indisponible.'))
    }
    if (payload && payload.error) throw new Error(messageOf(payload, 'Le service Elunea est indisponible.'))
    return payload
  })
}

function cleanupSessions() {
  const cutoff = Date.now() - 3 * 60 * 1000
  Object.keys(sessions).forEach((key) => {
    if (!sessions[key] || sessions[key].createdAt < cutoff) delete sessions[key]
  })
}

function finishVoiceTurn(sessionId) {
  const session = sessions[sessionId]
  if (!session) return Promise.reject(new Error('Session vocale introuvable.'))
  if (session.receivedChunks !== session.expectedChunks) return Promise.reject(new Error('Transmission audio incomplète.'))

  const audioBase64 = session.parts.join('')
  if (!audioBase64 || audioBase64.length > MAX_BASE64_CHARS ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(audioBase64)) {
    delete sessions[sessionId]
    return Promise.reject(new Error('Enregistrement audio vide ou invalide.'))
  }
  const padding = audioBase64.endsWith('==') ? 2 : audioBase64.endsWith('=') ? 1 : 0
  if (Math.floor(audioBase64.length * 3 / 4) - padding !== session.byteLength) {
    delete sessions[sessionId]
    return Promise.reject(new Error('La taille de l’enregistrement est incohérente.'))
  }

  return callAi(session.accessToken, {
    action: 'gemini_stt',
    audioBase64,
    mimeType: 'audio/ogg',
    fileName: 'elunea-amazfit-voice.ogg'
  }).then((payload) => {
    const transcript = String(payload && payload.text ? payload.text : '').trim()
    delete sessions[sessionId]
    if (!transcript) throw new Error('Je n’ai pas compris. Parle un peu plus près du micro puis réessaie.')
    return { ok: true, transcript }
  }).catch((error) => {
    delete sessions[sessionId]
    throw error
  })
}

AppSideService(
  BaseSideService({
    onInit() {
      console.log('[Elunea Vocal] compagnon réseau prêt')
    },

    async onRequest(req, res) {
      cleanupSessions()
      const params = req.params || {}
      const sessionId = String(params.sessionId || '')

      try {
        if (req.method === 'AUTH_SIGN_IN') {
          const email = String(params.email || '').trim().toLowerCase()
          const password = String(params.password || '')
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6 || password.length > 128) {
            throw new Error('Adresse e-mail ou mot de passe invalide.')
          }
          const payload = await requestAuth('/token?grant_type=password', { email, password })
          res(null, { result: normalizeSession(payload) })
          return
        }

        if (req.method === 'AUTH_SIGN_UP') {
          const email = String(params.email || '').trim().toLowerCase()
          const password = String(params.password || '')
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
            throw new Error('Utilise un e-mail valide et un mot de passe d’au moins 8 caractères.')
          }
          const payload = await requestAuth('/signup', { email, password })
          if (payload && payload.access_token && payload.refresh_token) {
            res(null, { result: normalizeSession(payload) })
          } else {
            res(null, { result: { ok: true, needsEmailConfirmation: true } })
          }
          return
        }

        if (req.method === 'AUTH_REFRESH') {
          const refreshToken = String(params.refreshToken || '')
          if (refreshToken.length < 20 || refreshToken.length > 2048) throw new Error('Session absente ou invalide.')
          const payload = await requestAuth('/token?grant_type=refresh_token', { refresh_token: refreshToken })
          res(null, { result: normalizeSession(payload) })
          return
        }

        if (req.method === 'AUTH_LOGOUT') {
          const accessToken = String(params.accessToken || '')
          if (accessToken) {
            try {
              await fetch({
                url: AUTH_URL + '/logout',
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  apikey: SUPABASE_PUBLIC_KEY,
                  Authorization: 'Bearer ' + accessToken
                },
                body: '{}'
              })
            } catch (_) {}
          }
          res(null, { result: { ok: true } })
          return
        }

        if (req.method === 'VOICE_BEGIN') {
          const accessToken = String(params.accessToken || '')
          if (accessToken.length < 20) throw new Error('Session Elunea expirée. Reconnecte-toi.')
          if (!/^watch-\d{10,16}$/.test(sessionId)) throw new Error('Identifiant de session invalide.')
          const expectedChunks = Number(params.chunks)
          const byteLength = Number(params.byteLength)
          if (!Number.isInteger(expectedChunks) || expectedChunks < 1 || expectedChunks > 500) throw new Error('Nombre de segments audio invalide.')
          if (!Number.isInteger(byteLength) || byteLength < 1 || byteLength > 450000) throw new Error('Taille audio invalide.')
          sessions[sessionId] = {
            accessToken,
            expectedChunks,
            receivedChunks: 0,
            byteLength,
            parts: [],
            createdAt: Date.now()
          }
          res(null, { result: { ok: true } })
          return
        }

        if (req.method === 'VOICE_CHUNK') {
          const session = sessions[sessionId]
          if (!session) throw new Error('Session audio absente ou expirée.')
          const index = Number(params.index)
          const data = String(params.data || '')
          if (index !== session.receivedChunks || !data || data.length > CHUNK_CHARS) {
            throw new Error('Segment audio invalide ou dans le désordre.')
          }
          session.parts.push(data)
          session.receivedChunks += 1
          res(null, { result: { ok: true } })
          return
        }

        if (req.method === 'VOICE_END') {
          finishVoiceTurn(sessionId)
            .then((result) => res(null, { result }))
            .catch((error) => res(null, { result: { ok: false, error: String(error.message || error).slice(0, 180) } }))
          return
        }

        if (req.method === 'AI_CHAT') {
          const accessToken = String(params.accessToken || '')
          const text = String(params.text || '').trim()
          if (accessToken.length < 20) throw new Error('Session Elunea expirée. Reconnecte-toi.')
          if (!text || text.length > 3000) throw new Error('Texte vide ou trop long.')
          const payload = await callAi(accessToken, {
            action: 'chat',
            messages: [{ role: 'user', content: text }],
            system: 'Tu es Elunea, un assistant vocal en français. Réponds directement à la demande en une à quatre phrases claires et naturelles. N’affiche pas la transcription. Évite Markdown, listes et tableaux sauf si la question les exige.'
          })
          const reply = String(payload && payload.text ? payload.text : '').trim()
          if (!reply) throw new Error('Elunea n’a pas produit de réponse. Réessaie.')
          res(null, { result: { ok: true, reply } })
          return
        }

        res(null, { result: { ok: false, error: 'Action Elunea inconnue.' } })
      } catch (error) {
        res(null, { result: { ok: false, error: String(error.message || error).slice(0, 180) } })
      }
    },

    onRun() {},

    onDestroy() {
      Object.keys(sessions).forEach((key) => delete sessions[key])
    }
  })
)
