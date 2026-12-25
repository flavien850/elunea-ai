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
      touchZone: null,
      statusText: null,
      logoArc: null,
      logoInnerArc: null,
      logoPulseId: null,
      connected: false,
      checkingConnection: false,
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
      const { width } = getDeviceInfo()
      const center = Math.floor(width / 2)
      const outerSize = px(220)
      const innerSize = px(176)

      // Invisible hit area: the logo itself remains the only visible control.
      this.state.touchZone = hmUI.createWidget(hmUI.widget.BUTTON, {
        x: center - px(112),
        y: center - px(112),
        w: px(224),
        h: px(224),
        radius: px(112),
        normal_color: 0x080d22,
        press_color: 0x080d22,
        text: '',
        click_func: () => {
          if (!this.state.connected) {
            this.checkConnection()
            return
          }
          if (this.state.busy) return
          if (this.state.recording) this.stopRecording()
          else this.startRecording()
        }
      })

      // Elunea's mark: two luminous arcs and a compact E-shaped core.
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
      hmUI.createWidget(hmUI.widget.CIRCLE, {
        center_x: center,
        center_y: center,
        radius: px(56),
        color: 0x111a31,
        alpha: 245
      })
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: center - px(27),
        y: center - px(27),
        w: px(7),
        h: px(54),
        color: 0xd5a2ff
      })
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: center - px(20),
        y: center - px(27),
        w: px(44),
        h: px(7),
        color: 0x9b7aff
      })
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: center - px(20),
        y: center - px(4),
        w: px(34),
        h: px(7),
        color: 0x815cff
      })
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: center - px(20),
        y: center + px(20),
        w: px(44),
        h: px(7),
        color: 0x49d9ff
      })
      hmUI.createWidget(hmUI.widget.CIRCLE, {
        center_x: center + px(31),
        center_y: center - px(28),
        radius: px(4),
        color: 0xffffff,
        alpha: 255
      })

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

      this.setLogoMode('connecting')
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
      if (!this.state.logoArc) return
      const palette = {
        connecting: { outer: 0x53617e, inner: 0x657995, duration: 1700 },
        idle: { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 },
        listening: { outer: 0xff70ba, inner: 0xd5a2ff, duration: 540 },
        thinking: { outer: 0x815cff, inner: 0x49d9ff, duration: 1150 },
        speaking: { outer: 0x49d9ff, inner: 0x9b7aff, duration: 680 }
      }[mode] || { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 }

      this.state.logoArc.setProperty(hmUI.prop.MORE, { color: palette.outer })
      this.state.logoInnerArc.setProperty(hmUI.prop.MORE, { color: palette.inner })
      if (this.state.logoPulseId !== null) {
        try {
          this.state.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoPulseId,
            anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }

      const center = Math.floor(getDeviceInfo().width / 2)
      const compact = px(212)
      const expanded = px(232)
      const start = center - Math.floor(compact / 2)
      const end = center - Math.floor(expanded / 2)
      const animId = this.state.logoArc.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.ALPHA, anim_from: 165, anim_to: 255, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20,
        anim_auto_start: 1,
        anim_auto_destroy: 0,
        anim_repeat: -1
      })
      this.state.logoPulseId = animId
      this.state.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: animId,
        anim_status: hmUI.anim_status.START
      })
    },

    checkConnection() {
      if (this.state.checkingConnection || this.state.connected) return
      this.state.checkingConnection = true
      this.setStatus('Connexion à Elunea…')
      this.setLogoMode('connecting')
      this.request({ method: 'CHECK_CONNECTION' })
        .then((response) => {
          const payload = response && response.result ? response.result : response
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Connexion indisponible.')
          if (!payload.voiceInputAvailable) throw new Error('Active la transcription gratuite dans Elunea.')
          if (!payload.voiceOutputAvailable) throw new Error('Active la voix gratuite dans Elunea.')
          this.state.connected = true
          this.state.checkingConnection = false
          if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
          this.setStatus('')
          this.setLogoMode('idle')
        })
        .catch((error) => {
          this.state.connected = false
          this.state.checkingConnection = false
          const message = String(error && error.message ? error.message : error)
          this.setStatus(message.slice(0, 40))
          this.setLogoMode('connecting')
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
