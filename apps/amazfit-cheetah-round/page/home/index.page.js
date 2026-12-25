import * as hmUI from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { create, id, codec } from '@zos/media'
import { readFileSync, writeFileSync, rmSync } from '@zos/fs'
import { BasePage } from '@zeppos/zml/base-page'

const RECORD_FILE = 'elunea-question.opus'
const REPLY_FILE = 'elunea-reponse.mp3'
const RECORD_PATH = 'data://' + RECORD_FILE
const REPLY_PATH = 'data://' + REPLY_FILE
const MAX_RECORD_MS = 12000
const MAX_AUDIO_BYTES = 450000
const CHUNK_CHARS = 1800

function bytesToBase64(bytes) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let output = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]
    const hasB = i + 1 < bytes.length
    const hasC = i + 2 < bytes.length
    const b = hasB ? bytes[i + 1] : 0
    const c = hasC ? bytes[i + 2] : 0
    output += alphabet[a >> 2]
    output += alphabet[((a & 3) << 4) | (b >> 4)]
    output += hasB ? alphabet[((b & 15) << 2) | (c >> 6)] : '='
    output += hasC ? alphabet[c & 63] : '='
  }
  return output
}

function base64ToBytes(value) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const clean = String(value || '').replace(/[^A-Za-z0-9+/=]/g, '')
  const bytes = []
  for (let i = 0; i < clean.length; i += 4) {
    const a = alphabet.indexOf(clean[i])
    const b = alphabet.indexOf(clean[i + 1])
    const c = clean[i + 2] === '=' ? 0 : alphabet.indexOf(clean[i + 2])
    const d = clean[i + 3] === '=' ? 0 : alphabet.indexOf(clean[i + 3])
    if (a < 0 || b < 0 || c < 0 || d < 0) throw new Error('Audio reçu invalide.')
    bytes.push((a << 2) | (b >> 4))
    if (clean[i + 2] !== '=') bytes.push(((b & 15) << 4) | (c >> 2))
    if (clean[i + 3] !== '=') bytes.push(((c & 3) << 6) | d)
  }
  return new Uint8Array(bytes)
}

Page(
  BasePage({
    state: {
      recorder: null,
      player: null,
      micButton: null,
      statusText: null,
      recording: false,
      destroying: false,
      busy: false,
      timer: null,
      sessionId: '',
      replyParts: []
    },

    onInit() {
      this.state.recorder = create(id.RECORDER)
      this.state.player = create(id.PLAYER)
      this.state.recorder.addEventListener(this.state.recorder.event.START, (ok) => {
        if (ok) {
          this.state.recording = true
          this.setStatus('Je t’écoute…')
          this.state.timer = setTimeout(() => this.stopRecording(), MAX_RECORD_MS)
        } else {
          this.state.recording = false
          this.setStatus('Micro indisponible')
        }
      })
      this.state.recorder.addEventListener(this.state.recorder.event.STOP, () => {
        this.state.recording = false
        if (this.state.timer) clearTimeout(this.state.timer)
        this.state.timer = null
        if (this.state.destroying) {
          try { rmSync({ path: RECORD_FILE }) } catch (_) {}
          return
        }
        this.sendRecording()
      })
      this.state.player.addEventListener(this.state.player.event.PREPARE, (ok) => {
        if (ok) this.state.player.start()
        else {
          try { rmSync({ path: REPLY_FILE }) } catch (_) {}
          this.state.busy = false
          this.setStatus('Lecture audio impossible')
        }
      })
      this.state.player.addEventListener(this.state.player.event.COMPLETE, () => {
        this.state.player.stop()
        try { rmSync({ path: REPLY_PATH }) } catch (_) {}
        this.setStatus('Appuie pour parler')
        this.state.busy = false
      })
    },

    build() {
      const { width } = getDeviceInfo()
      const left = Math.max(px(38), Math.floor((width - px(360)) / 2))
      hmUI.createWidget(hmUI.widget.TEXT, {
        x: left,
        y: px(62),
        w: width - left * 2,
        h: px(48),
        text: 'ELUNEA',
        color: 0xffffff,
        text_size: px(30),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V
      })
      hmUI.createWidget(hmUI.widget.TEXT, {
        x: left,
        y: px(123),
        w: width - left * 2,
        h: px(68),
        text: 'Ton assistant vocal',
        color: 0xb9c7dc,
        text_size: px(25),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP
      })
      this.state.micButton = hmUI.createWidget(hmUI.widget.BUTTON, {
        x: Math.floor((width - px(196)) / 2),
        y: px(205),
        w: px(196),
        h: px(196),
        radius: px(98),
        text: '🎙',
        text_size: px(88),
        color: 0xffffff,
        normal_color: 0x263e62,
        press_color: 0x426b9f,
        click_func: () => {
          if (this.state.busy) return
          if (this.state.recording) this.stopRecording()
          else this.startRecording()
        }
      })
      this.state.statusText = hmUI.createWidget(hmUI.widget.TEXT, {
        x: left,
        y: px(420),
        w: width - left * 2,
        h: px(42),
        text: 'Appuie pour parler',
        color: 0xffffff,
        text_size: px(20),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP
      })
    },

    setStatus(value) {
      this.state.statusText && this.state.statusText.setProperty(hmUI.prop.TEXT, value)
    },

    startRecording() {
      if (this.state.busy || this.state.recording) return
      try {
        this.state.recorder.setFormat(codec.OPUS, { target_file: RECORD_PATH })
        this.setStatus('Préparation du micro…')
        this.state.recorder.start()
      } catch (error) {
        this.setStatus('Micro non disponible')
        console.log('[Elunea Vocal] recorder start:', String(error))
      }
    },

    stopRecording() {
      if (!this.state.recording) return
      this.setStatus('Envoi de ta voix…')
      try {
        this.state.recorder.stop()
      } catch (error) {
        this.state.recording = false
        this.setStatus('Arrêt du micro impossible')
        console.log('[Elunea Vocal] recorder stop:', String(error))
      }
    },

    sendRecording() {
      this.state.busy = true
      try {
        const file = readFileSync({ path: RECORD_PATH })
        if (!(file instanceof ArrayBuffer)) throw new Error('Enregistrement introuvable.')
        const bytes = new Uint8Array(file)
        if (!bytes.length || bytes.length > MAX_AUDIO_BYTES) throw new Error('Enregistrement trop volumineux.')
        const encoded = bytesToBase64(bytes)
        try { rmSync({ path: RECORD_PATH }) } catch (_) {}
        const sessionId = 'watch-' + Date.now()
        this.state.sessionId = sessionId
        this.setStatus('Envoi de ta voix…')
        this.request({
          method: 'VOICE_BEGIN',
          params: {
            sessionId,
            byteLength: bytes.length,
            chunks: Math.ceil(encoded.length / CHUNK_CHARS)
          }
        })
          .then((response) => {
            const payload = response && response.result ? response.result : response
            if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Impossible de démarrer le transfert audio.')
            this.sendVoiceChunk(sessionId, encoded, 0)
          })
          .catch((error) => this.handleVoiceError(error))
      } catch (error) {
        this.handleVoiceError(error)
      }
    },

    sendVoiceChunk(sessionId, encoded, offset) {
      if (offset >= encoded.length) {
        this.finishVoiceTurn(sessionId)
        return
      }
      const index = Math.floor(offset / CHUNK_CHARS)
      const data = encoded.slice(offset, offset + CHUNK_CHARS)
      this.request({
        method: 'VOICE_CHUNK',
        params: { sessionId, index, data }
      })
        .then((response) => {
          const payload = response && response.result ? response.result : response
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Un segment audio a été refusé.')
          this.sendVoiceChunk(sessionId, encoded, offset + CHUNK_CHARS)
        })
        .catch((error) => this.handleVoiceError(error))
    },

    finishVoiceTurn(sessionId) {
      this.setStatus('Elunea réfléchit…')
      this.request({ method: 'VOICE_END', params: { sessionId } })
        .then((response) => {
          const payload = response && response.result ? response.result : response
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Elunea n’a pas répondu.')
          if (!payload.audioLength) {
            this.state.busy = false
            this.setStatus('Voix de réponse à configurer')
            return
          }
          const total = Math.ceil(payload.audioLength / CHUNK_CHARS)
          this.fetchVoiceAudio(sessionId, 0, total, [])
        })
        .catch((error) => this.handleVoiceError(error))
    },

    fetchVoiceAudio(sessionId, index, total, parts) {
      if (index >= total) {
        try {
          const output = base64ToBytes(parts.join(''))
          if (!output.length || output.length > MAX_AUDIO_BYTES) throw new Error('Réponse audio trop volumineuse.')
          writeFileSync({ path: REPLY_PATH, data: output.buffer })
          this.state.player.setSource(this.state.player.source.FILE, { file: REPLY_PATH })
          this.setStatus('Réponse vocale…')
          this.state.player.prepare()
        } catch (error) {
          this.handleVoiceError(error)
        }
        return
      }
      this.request({ method: 'VOICE_AUDIO_CHUNK', params: { sessionId, index } })
        .then((response) => {
          const payload = response && response.result ? response.result : response
          if (!payload || typeof payload.data !== 'string') throw new Error('Réponse vocale incomplète.')
          parts.push(payload.data)
          this.fetchVoiceAudio(sessionId, index + 1, total, parts)
        })
        .catch((error) => this.handleVoiceError(error))
    },

    handleVoiceError(error) {
      this.state.busy = false
      const message = String(error && error.message ? error.message : error)
      this.setStatus(message.slice(0, 34))
      console.log('[Elunea Vocal] transmission:', message)
    },

    onDestroy() {
      this.state.destroying = true
      if (this.state.timer) clearTimeout(this.state.timer)
      if (this.state.recording) {
        try { this.state.recorder.stop() } catch (_) {}
      }
      if (this.state.player) {
        try { this.state.player.stop() } catch (_) {}
      }
      try { rmSync({ path: RECORD_PATH }); rmSync({ path: REPLY_PATH }) } catch (_) {}
    }
  })
)
