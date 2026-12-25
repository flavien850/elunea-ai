import { BaseSideService, settingsLib } from '@zeppos/zml/base-side'

const AI_GATEWAY_URL = 'https://hfosegnpsqdpadtsrdcf.supabase.co/functions/v1/ai-gateway-v13'
const MAX_BASE64_CHARS = 600000
const CHUNK_CHARS = 1800
const sessions = {}

function parseBody(response) {
  return typeof response.body === 'string' ? JSON.parse(response.body) : response.body
}

function cleanupSessions() {
  const cutoff = Date.now() - 3 * 60 * 1000
  Object.keys(sessions).forEach((key) => {
    if (!sessions[key] || sessions[key].createdAt < cutoff) delete sessions[key]
  })
}

async function checkConnection() {
  const token = String(settingsLib.getItem('eluneaWatchDeviceToken') || '').trim()
  if (!/^[a-f0-9]{64}$/i.test(token)) throw new Error('Associe la montre depuis Elunea et ajoute le jeton dans Zepp.')
  const response = await fetch({
    url: AI_GATEWAY_URL,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-elunea-device-token': token
    },
    body: JSON.stringify({ action: 'watch_device_status' })
  })
  const payload = parseBody(response)
  if (!payload || payload.error || payload.ok !== true) {
    throw new Error(payload && payload.error ? payload.error : 'Elunea ne répond pas.')
  }
  return {
    ok: true,
    ready: payload.ready === true,
    voiceInputAvailable: payload.voiceInputAvailable === true,
    voiceOutputAvailable: payload.voiceOutputAvailable === true
  }
}

async function finishVoiceTurn(sessionId) {
  const session = sessions[sessionId]
  if (!session) throw new Error('Session vocale introuvable.')
  if (session.receivedChunks !== session.expectedChunks) throw new Error('Transmission audio incomplète.')
  const audioBase64 = session.parts.join('')
  if (!audioBase64 || audioBase64.length > MAX_BASE64_CHARS || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(audioBase64)) throw new Error('Audio vide, invalide ou trop volumineux.')
  const padding = audioBase64.endsWith('==') ? 2 : audioBase64.endsWith('=') ? 1 : 0
  if (Math.floor(audioBase64.length * 3 / 4) - padding !== session.byteLength) throw new Error('La taille de l’enregistrement ne correspond pas aux segments reçus.')
  const token = String(settingsLib.getItem('eluneaWatchDeviceToken') || '').trim()
  if (!/^[a-f0-9]{64}$/i.test(token)) throw new Error('Associe ta montre depuis Elunea puis ajoute le jeton dans les paramètres Zepp.')
  const response = await fetch({
    url: AI_GATEWAY_URL,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-elunea-device-token': token
    },
    body: JSON.stringify({
      action: 'watch_voice_turn',
      audioBase64,
      mimeType: 'audio/ogg',
      fileName: 'amazfit-cheetah-round.ogg'
    })
  })
  const payload = parseBody(response)
  if (!payload || payload.error) throw new Error(payload && payload.error ? payload.error : 'Passerelle Elunea indisponible.')
  session.output = String(payload.audioBase64 || '')
  session.done = true
  return {
    ok: true,
    audioLength: session.output.length,
    voiceReady: session.output.length > 0
  }
}

AppSideService(
  BaseSideService({
    onInit() {
      console.log('[Elunea Vocal] service compagnon prêt')
    },

    async onRequest(req, res) {
      cleanupSessions()
      const params = req.params || {}
      const sessionId = String(params.sessionId || '')
      try {
        if (req.method === 'CHECK_CONNECTION') {
          try {
            const result = await checkConnection()
            res(null, { result })
          } catch (error) {
            res(null, { result: { ok: false, error: String(error.message || error).slice(0, 160) } })
          }
          return
        }

        if (req.method === 'VOICE_BEGIN') {
          if (!/^watch-\d{10,16}$/.test(sessionId)) throw new Error('Identifiant de session invalide.')
          const expectedChunks = Number(params.chunks)
          const byteLength = Number(params.byteLength)
          if (!Number.isInteger(expectedChunks) || expectedChunks < 1 || expectedChunks > 500) throw new Error('Nombre de segments invalide.')
          if (!Number.isInteger(byteLength) || byteLength < 1 || byteLength > 450000) throw new Error('Taille audio invalide.')
          sessions[sessionId] = { expectedChunks, receivedChunks: 0, byteLength, parts: [], output: '', done: false, createdAt: Date.now() }
          res(null, { result: { ok: true } })
          return
        }

        if (req.method === 'VOICE_CHUNK') {
          const session = sessions[sessionId]
          if (!session || session.done) throw new Error('Session audio absente ou terminée.')
          const index = Number(params.index)
          const data = String(params.data || '')
          if (index !== session.receivedChunks || !data || data.length > CHUNK_CHARS) throw new Error('Segment audio invalide ou dans le désordre.')
          session.parts.push(data)
          session.receivedChunks += 1
          res(null, { result: { ok: true } })
          return
        }

        if (req.method === 'VOICE_END') {
          finishVoiceTurn(sessionId)
            .then((result) => res(null, { result }))
            .catch((error) => res(null, { result: { ok: false, error: String(error.message || error).slice(0, 160) } }))
          return
        }

        if (req.method === 'VOICE_AUDIO_CHUNK') {
          const session = sessions[sessionId]
          if (!session || !session.done || !session.output) throw new Error('Aucune réponse vocale disponible.')
          const index = Number(params.index)
          if (!Number.isInteger(index) || index < 0) throw new Error('Segment de réponse invalide.')
          const start = index * CHUNK_CHARS
          if (start >= session.output.length) throw new Error('Fin de la réponse vocale.')
          const data = session.output.slice(start, start + CHUNK_CHARS)
          res(null, { result: { index, data } })
          if (start + data.length >= session.output.length) delete sessions[sessionId]
          return
        }

        res(null, { result: { ok: false, error: 'Action vocale inconnue.' } })
      } catch (error) {
        res(null, { result: { ok: false, error: String(error.message || error).slice(0, 160) } })
      }
    },

    onRun() {},
    onDestroy() {
      Object.keys(sessions).forEach((key) => delete sessions[key])
    }
  })
)
