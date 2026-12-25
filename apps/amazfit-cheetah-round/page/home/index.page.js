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
      statusText: null,
      logoImage: null,
      logoArc: null,
      logoInnerArc: null,
      logoPulseId: null,
      logoImagePulseId: null,
      connected: false,
      checkingConnection: false,
      connectionRetryTimer: null,
      recording: false,
      destroying: false,
      busy: false,
      timer: null,
      statusTimer: null,
      sessionId: '',
      replyParts: []
    },

    onInit() {
      this.state.recorder = create(id.RECORDER)
      this.state.player = create(id.PLAYER)
      this.state.recorder.addEventListener(this.state.recorder.event.START, (ok) => {
        if (ok) {
          this.state.recording = true
          this.setStatus('')
          this.setLogoMode('listening')
          this.state.timer = setTimeout(() => this.stopRecording(), MAX_RECORD_MS)
        } else {
          this.state.recording = false
          this.setLogoMode('idle')
          this.showNotice('Micro indisponible')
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
        this.setLogoMode('thinking')
        this.sendRecording()
      })
      this.state.player.addEventListener(this.state.player.event.PREPARE, (ok) => {
        if (ok) {
          this.setLogoMode('speaking')
          this.state.player.start()
        }
        else {
          try { rmSync({ path: REPLY_FILE }) } catch (_) {}
          this.state.busy = false
          this.setLogoMode('idle')
          this.showNotice('Lecture audio impossible')
        }
      })
      this.state.player.addEventListener(this.state.player.event.COMPLETE, () => {
        this.state.player.stop()
        try { rmSync({ path: REPLY_FILE }) } catch (_) {}
        this.state.busy = false
        this.setLogoMode('idle')
      })
    },

    build() {
      const { width, height } = getDeviceInfo()
      const center = Math.floor(width / 2)
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: 0,
        y: 0,
        w: width,
        h: height,
        color: 0x080d22
      })
      const outerSize = px(220)
      const innerSize = px(176)

      // Deux anneaux lumineux encadrent le véritable logo Elunea.
      this.state.logoArc = hmUI.createWidget(hmUI.widget.ARC, {
        x: center - Math.floor(outerSize / 2),
        y: center - Math.floor(outerSize / 2),
        w: outerSize,
        h: outerSize,
        radius: px(102),
        start_angle: 210,
        end_angle: 505,
        line_width: px(10),
        color: 0x815cff
      })
      this.state.logoInnerArc = hmUI.createWidget(hmUI.widget.ARC, {
        x: center - Math.floor(innerSize / 2),
        y: center - Math.floor(innerSize / 2),
        w: innerSize,
        h: innerSize,
        radius: px(81),
        start_angle: 32,
        end_angle: 205,
        line_width: px(7),
        color: 0x49d9ff
      })
      this.state.logoImage = hmUI.createWidget(hmUI.widget.IMG, {
        x: center - px(48),
        y: center - px(48),
        w: px(96),
        h: px(96),
        src: 'image/logo.png'
      })
      this.state.logoImage.addEventListener(hmUI.event.CLICK_DOWN, () => {
        if (!this.state.connected) {
          this.checkConnection()
          return
        }
        if (this.state.busy) return
        if (this.state.recording) this.stopRecording()
        else this.startRecording()
      })

      this.state.logoArc.setProperty(hmUI.prop.VISIBLE, false)
      this.state.logoInnerArc.setProperty(hmUI.prop.VISIBLE, false)
      this.state.logoImage.setProperty(hmUI.prop.VISIBLE, false)

      this.state.statusText = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(35),
        y: px(390),
        w: width - px(70),
        h: px(52),
        text: 'Connexion à Elunea…',
        color: 0xd5e0ff,
        text_size: px(17),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP
      })

      this.checkConnection()
    },

    setStatus(value) {
      if (!this.state.statusText) return
      this.state.statusText.setProperty(hmUI.prop.TEXT, value)
      this.state.statusText.setProperty(hmUI.prop.VISIBLE, Boolean(value))
    },

    showNotice(value) {
      this.setStatus(value)
      if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
      this.state.statusTimer = setTimeout(() => {
        this.setStatus('')
        this.state.statusTimer = null
      }, 4200)
    },

    setLogoMode(mode) {
      if (!this.state.connected || !this.state.logoArc || !this.state.logoImage) return
      const palette = {
        connecting: { outer: 0x53617e, inner: 0x657995, duration: 1700 },
        idle: { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 },
        listening: { outer: 0xff70ba, inner: 0xd5a2ff, duration: 540 },
        thinking: { outer: 0x815cff, inner: 0x49d9ff, duration: 1150 },
        speaking: { outer: 0x49d9ff, inner: 0x9b7aff, duration: 680 }
      }[mode] || { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 }

      this.state.logoArc.setProperty(hmUI.prop.MORE, { color: palette.outer })
      this.state.logoInnerArc.setProperty(hmUI.prop.MORE, { color: palette.inner })

      const center = Math.floor(getDeviceInfo().width / 2)
      if (this.state.logoPulseId !== null) {
        try {
          this.state.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoPulseId,
            anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }
      if (this.state.logoImagePulseId !== null) {
        try {
          this.state.logoImage.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoImagePulseId,
            anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }

      const compact = px(212)
      const expanded = px(232)
      const start = center - Math.floor(compact / 2)
      const end = center - Math.floor(expanded / 2)
      const ringAnimId = this.state.logoArc.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20,
        anim_auto_start: 0,
        anim_auto_destroy: 0,
        anim_repeat: -1
      })
      this.state.logoPulseId = ringAnimId
      this.state.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: ringAnimId,
        anim_status: hmUI.anim_status.START
      })

      const logoCompact = px(92)
      const logoExpanded = px(104)
      const logoStart = center - Math.floor(logoCompact / 2)
      const logoEnd = center - Math.floor(logoExpanded / 2)
      const imageAnimId = this.state.logoImage.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: logoStart, anim_to: logoEnd, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: logoStart, anim_to: logoEnd, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: logoCompact, anim_to: logoExpanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: logoCompact, anim_to: logoExpanded, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20,
        anim_auto_start: 0,
        anim_auto_destroy: 0,
        anim_repeat: -1
      })
      this.state.logoImagePulseId = imageAnimId
      this.state.logoImage.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: imageAnimId,
        anim_status: hmUI.anim_status.START
      })
    },

    checkConnection() {
      if (this.state.checkingConnection || this.state.connected) return
      if (this.state.connectionRetryTimer) {
        clearTimeout(this.state.connectionRetryTimer)
        this.state.connectionRetryTimer = null
      }
      this.state.checkingConnection = true
      this.setStatus('Connexion à Elunea…')
      this.state.logoArc.setProperty(hmUI.prop.VISIBLE, false)
      this.state.logoInnerArc.setProperty(hmUI.prop.VISIBLE, false)
      this.state.logoImage.setProperty(hmUI.prop.VISIBLE, false)
      this.request({ method: 'CHECK_CONNECTION' })
        .then((response) => {
          if (this.state.destroying) return
          const payload = response && response.result ? response.result : response
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Connexion indisponible.')
          if (!payload.voiceInputAvailable) throw new Error('Transcription gratuite indisponible.')
          if (!payload.voiceOutputAvailable) throw new Error('Voix gratuite indisponible.')
          this.state.connected = true
          this.state.checkingConnection = false
          if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
          this.state.logoArc.setProperty(hmUI.prop.VISIBLE, true)
          this.state.logoInnerArc.setProperty(hmUI.prop.VISIBLE, true)
          this.state.logoImage.setProperty(hmUI.prop.VISIBLE, true)
          this.setStatus('')
          this.setLogoMode('idle')
        })
        .catch((error) => {
          if (this.state.destroying) return
          this.state.connected = false
          this.state.checkingConnection = false
          const message = String(error && error.message ? error.message : error)
          this.setStatus(message.slice(0, 40))
          this.state.logoArc.setProperty(hmUI.prop.VISIBLE, false)
          this.state.logoInnerArc.setProperty(hmUI.prop.VISIBLE, false)
          this.state.logoImage.setProperty(hmUI.prop.VISIBLE, false)
          this.state.connectionRetryTimer = setTimeout(() => {
            this.state.connectionRetryTimer = null
            this.checkConnection()
          }, 5000)
        })
    },

    startRecording() {
      if (!this.state.connected || this.state.busy || this.state.recording) return
      try {
        this.state.recorder.setFormat(codec.OPUS, { target_file: RECORD_PATH })
        this.setStatus('')
        this.setLogoMode('listening')
        this.state.recorder.start()
      } catch (error) {
        this.setLogoMode('idle')
        this.showNotice('Micro indisponible')
        console.log('[Elunea Vocal] recorder start:', String(error))
      }
    },

    stopRecording() {
      if (!this.state.recording) return
      this.setStatus('')
      this.setLogoMode('thinking')
      try {
        this.state.recorder.stop()
      } catch (error) {
        this.state.recording = false
        this.setLogoMode('idle')
        this.showNotice('Arrêt du micro impossible')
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
        this.setStatus('')
        this.setLogoMode('thinking')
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
      this.setLogoMode('thinking')
      this.request({ method: 'VOICE_END', params: { sessionId } })
        .then((response) => {
          const payload = response && response.result ? response.result : response
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Elunea n’a pas répondu.')
          if (!payload.audioLength) {
            this.state.busy = false
            this.setLogoMode('idle')
            this.showNotice('Voix de réponse indisponible')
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
          this.setLogoMode('speaking')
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
      this.setLogoMode('idle')
      this.showNotice(message.slice(0, 40))
      console.log('[Elunea Vocal] transmission:', message)
    },

    onDestroy() {
      this.state.destroying = true
      if (this.state.timer) clearTimeout(this.state.timer)
      if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
      if (this.state.connectionRetryTimer) clearTimeout(this.state.connectionRetryTimer)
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
