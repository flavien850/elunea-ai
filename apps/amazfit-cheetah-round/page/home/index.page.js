import * as hmUI from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { create, id, codec } from '@zos/media'
import { readFileSync, writeFileSync } from '@zos/fs'
import { BasePage } from '@zeppos/zml/base-page'

const RECORD_PATH = 'data://elunea-question.opus'
const REPLY_PATH = 'data://elunea-reponse.mp3'
const MAX_RECORD_MS = 12000
const MAX_AUDIO_BYTES = 600000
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
          this.setMicLabel('■')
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
        this.setMicLabel('…')
        this.sendRecording()
      })
      this.state.player.addEventListener(this.state.player.event.PREPARE, (ok) => {
        if (ok) this.state.player.start()
        else this.setStatus('Lecture audio impossible')
      })
      this.state.player.addEventListener(this.state.player.event.COMPLETE, () => {
        this.state.player.stop()
        this.setStatus('Appuie pour parler')
        this.setMicLabel('🎙')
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

    setMicLabel(value) {
      this.state.micButton && this.state.micButton.setProperty(hmUI.prop.TEXT, value)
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

    async sendRecording() {
      this.state.busy = true
      try {
        const file = readFileSync({ path: RECORD_PATH })
        if (!(file instanceof ArrayBuffer)) throw new Error('Enregistrement introuvable.')
        const bytes = new Uint8Array(file)
        if (!bytes.length || bytes.length > MAX_AUDIO_BYTES) throw new Error('Enregistrement trop volumineux.')
        const encoded = bytesToBase64(bytes)
        const sessionId = 'watch-' + Date.now()
        this.state.sessionId = sessionId
        await this.request({
          method: 'VOICE_BEGIN',
          params: { sessionId, byteLength: bytes.length, chunks: Math.ceil(encoded.length / CHUNK_CHARS) }
        })
        for (let offset = 0, index = 0; offset < encoded.length; offset += CHUNK_CHARS, index += 1) {
          await this.request({
            method: 'VOICE_CHUNK',
            params: { sessionId, index, data: encoded.slice(offset, offset + CHUNK_CHARS) }
          })
        }
        this.setStatus('Elunea réfléchit…')
        const result = await this.request({ method: 'VOICE_END', params: { sessionId } })
        const payload = result && result.result ? result.result : result
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Elunea n’a pas répondu.')
        if (!payload.audioLength) {
          this.state.busy = false
          this.setStatus('Voix de réponse à configurer')
          this.setMicLabel('🎙')
          return
        }
        const audio = []
        const total = Math.ceil(payload.audioLength / CHUNK_CHARS)
        for (let index = 0; index < total; index += 1) {
          const part = await this.request({ method: 'VOICE_AUDIO_CHUNK', params: { sessionId, index } })
          const chunkResult = part && part.result ? part.result : part
          if (!chunkResult || typeof chunkResult.data !== 'string') throw new Error('Réponse vocale incomplète.')
          audio.push(chunkResult.data)
        }
        const output = base64ToBytes(audio.join(''))
        if (!output.length || output.length > MAX_AUDIO_BYTES) throw new Error('Réponse audio trop volumineuse.')
        writeFileSync({ path: REPLY_PATH, data: output.buffer })
        this.state.player.setSource(this.state.player.source.FILE, { file: REPLY_PATH })
        this.setStatus('Réponse vocale…')
        this.state.player.prepare()
      } catch (error) {
        this.state.busy = false
        this.setMicLabel('🎙')
        const message = String(error && error.message ? error.message : error)
        this.setStatus(message.slice(0, 34))
        console.log('[Elunea Vocal] transmission:', message)
      }
    },

    onDestroy() {
      if (this.state.timer) clearTimeout(this.state.timer)
      if (this.state.recording) {
        try { this.state.recorder.stop() } catch (_) {}
      }
      if (this.state.player) {
        try { this.state.player.stop() } catch (_) {}
      }
    }
  })
)
