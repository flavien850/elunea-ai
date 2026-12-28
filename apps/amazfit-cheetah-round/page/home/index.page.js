import * as hmUI from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { create, id, codec } from '@zos/media'
import { readFileSync, rmSync } from '@zos/fs'
import { LocalStorage } from '@zos/storage'
import { BasePage } from '@zeppos/zml/base-page'

const RECORD_FILE = 'elunea-question.opus'
const RECORD_PATH = 'data://' + RECORD_FILE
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

function visible(widget, value) {
  if (widget) widget.setProperty(hmUI.prop.VISIBLE, Boolean(value))
}

function setText(widget, value) {
  if (widget) widget.setProperty(hmUI.prop.TEXT, String(value || ''))
}

Page(
  BasePage({
    state: {
      storage: null,
      accessToken: '',
      refreshToken: '',
      expiresAt: 0,
      email: '',
      password: '',
      transcript: '',
      reply: '',
      view: 'boot',
      inputField: '',
      inputOpen: false,
      inputCursor: 0,
      shift: false,
      symbolMode: false,
      accentKeys: [],
      symbolKeys: [],
      recorder: null,
      recording: false,
      destroying: false,
      busy: false,
      timer: null,
      retryTimer: null,
      statusTimer: null,
      sessionId: '',
      widgets: {},
      keyboardKeys: []
    },

    onInit() {
      this.state.storage = new LocalStorage()
      this.state.email = String(this.state.storage.getItem('eluneaEmail', '') || '')
      this.state.refreshToken = String(this.state.storage.getItem('eluneaRefreshToken', '') || '')

      this.state.recorder = create(id.RECORDER)
      this.state.recorder.addEventListener(this.state.recorder.event.START, (ok) => {
        if (ok) {
          this.state.recording = true
          this.setStatus('Écoute… touche le logo pour arrêter')
          this.setLogoMode('listening')
          this.state.timer = setTimeout(() => this.stopRecording(), MAX_RECORD_MS)
        } else {
          this.state.recording = false
          this.state.busy = false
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
        this.sendRecording()
      })
    },

    build() {
      const info = getDeviceInfo()
      const width = info.width
      const designWidth = Math.floor(width / px(1))
      const center = Math.floor(width / 2)
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: 0, y: 0, w: width, h: info.height, color: 0x080d22
      })

      const title = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(32), y: px(28), w: width - px(64), h: px(40),
        text: 'ELUNEA', color: 0xdde8ff, text_size: px(24),
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      })
      this.state.widgets.title = title

      const status = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(34), y: px(344), w: width - px(68), h: px(70),
        text: 'Connexion à Elunea…', color: 0xd5e0ff,
        text_size: px(18), align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V, text_style: hmUI.text_style.WRAP
      })
      this.state.widgets.status = status

      this.state.widgets.email = this.createText(34, 86, designWidth - 68, 42, 'Adresse e-mail', 17, 0xdde8ff, hmUI.align.LEFT)
      this.state.widgets.password = this.createText(34, 137, designWidth - 68, 42, 'Mot de passe', 17, 0xdde8ff, hmUI.align.LEFT)
      this.state.widgets.login = this.createText(42, 207, designWidth - 84, 42, 'SE CONNECTER', 19, 0x7de2ff, hmUI.align.CENTER_H)
      this.state.widgets.signup = this.createText(42, 254, designWidth - 84, 42, 'CRÉER UN COMPTE', 17, 0xc3b5ff, hmUI.align.CENTER_H)

      this.state.widgets.email.addEventListener(hmUI.event.CLICK_DOWN, () => this.openKeyboard('email'))
      this.state.widgets.password.addEventListener(hmUI.event.CLICK_DOWN, () => this.openKeyboard('password'))
      this.state.widgets.login.addEventListener(hmUI.event.CLICK_DOWN, () => this.submitAuth(false))
      this.state.widgets.signup.addEventListener(hmUI.event.CLICK_DOWN, () => this.submitAuth(true))

      this.state.widgets.keyboardPreview = this.createText(32, 174, designWidth - 64, 42, '', 16, 0xffffff, hmUI.align.CENTER_H)

      this.createKeyboardKeys(width)

      const outerSize = px(220)
      const innerSize = px(176)
      this.state.widgets.logoArc = hmUI.createWidget(hmUI.widget.ARC, {
        x: center - Math.floor(outerSize / 2),
        y: center - Math.floor(outerSize / 2),
        w: outerSize, h: outerSize, radius: px(102),
        start_angle: 210, end_angle: 505, line_width: px(10), color: 0x815cff
      })
      this.state.widgets.logoInnerArc = hmUI.createWidget(hmUI.widget.ARC, {
        x: center - Math.floor(innerSize / 2),
        y: center - Math.floor(innerSize / 2),
        w: innerSize, h: innerSize, radius: px(81),
        start_angle: 32, end_angle: 205, line_width: px(7), color: 0x49d9ff
      })
      this.state.widgets.logoImage = hmUI.createWidget(hmUI.widget.IMG, {
        x: center - px(48), y: center - px(48), w: px(96), h: px(96),
        src: 'image/logo.png'
      })
      this.state.widgets.logoImage.addEventListener(hmUI.event.CLICK_DOWN, () => {
        if (this.state.busy) return
        if (this.state.recording) this.stopRecording()
        else this.startRecording()
      })

      this.state.widgets.logout = this.createText(designWidth - 112, 34, 90, 30, 'Quitter', 13, 0x8798ba, hmUI.align.CENTER_H)
      this.state.widgets.logout.addEventListener(hmUI.event.CLICK_DOWN, () => this.logout())

      this.state.widgets.transcript = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(38), y: px(64), w: width - px(76), h: px(112),
        text: '', color: 0xf0f4ff, text_size: px(19),
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP
      })
      this.state.widgets.transcript.addEventListener(hmUI.event.CLICK_DOWN, () => this.openKeyboard('transcript'))

      this.state.widgets.editLabel = this.createText(30, 34, designWidth - 60, 32, 'VÉRIFIE ET CORRIGE TA PHRASE', 15, 0x8edfff, hmUI.align.CENTER_H)
      this.state.widgets.send = this.createText(32, 184, Math.floor(designWidth / 2) - 36, 40, 'ENVOYER', 17, 0x8af0c8, hmUI.align.CENTER_H)
      this.state.widgets.retry = this.createText(Math.floor(designWidth / 2) + 4, 184, Math.floor(designWidth / 2) - 36, 40, 'REFAIRE', 17, 0xd1c4ff, hmUI.align.CENTER_H)
      this.state.widgets.send.addEventListener(hmUI.event.CLICK_DOWN, () => this.sendTranscript())
      this.state.widgets.retry.addEventListener(hmUI.event.CLICK_DOWN, () => this.returnHome())

      this.state.widgets.reply = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(38), y: px(78), w: width - px(76), h: px(250),
        text: '', color: 0xf0f4ff, text_size: px(20),
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP
      })
      this.state.widgets.again = this.createText(35, 360, designWidth - 70, 42, 'NOUVELLE QUESTION', 17, 0x8edfff, hmUI.align.CENTER_H)
      this.state.widgets.again.addEventListener(hmUI.event.CLICK_DOWN, () => this.returnHome())

      this.hideAllViews()
      this.restoreSession()
    },

    createText(x, y, w, h, text, size, color, align) {
      return hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(x), y: px(y), w: px(w), h: px(h),
        text, color, text_size: px(size),
        align_h: align, align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP
      })
    },

    createKeyboardKeys(width) {
      const keys = []
      const addKey = (x, y, w, label, value, size) => {
        const key = this.createText(x, y, w, 32, label, size || 17, 0xe4eaff, hmUI.align.CENTER_H)
        key.addEventListener(hmUI.event.CLICK_DOWN, () => this.handleKey(value))
        keys.push(key)
      }
      const accents = ['é', 'è', 'à', 'ç', 'ù']
      const accentKeys = []
      for (let i = 0; i < accents.length; i++) {
        const before = keys.length
        addKey(75 + i * 60, 211, 48, accents[i], accents[i], 18)
        accentKeys.push(keys[before])
      }
      const symbols = ['!', '?', '#', '$', '%', '&', '*', '+', '_', '-']
      const symbolKeys = []
      for (let i = 0; i < symbols.length; i++) {
        const before = keys.length
        addKey(25 + i * 40, 211, 36, symbols[i], symbols[i], 16)
        symbolKeys.push(keys[before])
      }
      this.state.accentKeys = accentKeys
      this.state.symbolKeys = symbolKeys
      for (let i = 0; i < symbolKeys.length; i++) visible(symbolKeys[i], false)

      const digits = '1234567890'
      for (let i = 0; i < digits.length; i++) addKey(25 + i * 40, 246, 36, digits.charAt(i), digits.charAt(i), 16)
      const row1 = 'qwertyuiop'
      for (let i = 0; i < row1.length; i++) addKey(25 + i * 40, 281, 36, row1.charAt(i), row1.charAt(i), 16)

      const row2 = 'asdfghjkl'
      for (let i = 0; i < row2.length; i++) addKey(45 + i * 40, 316, 36, row2.charAt(i), row2.charAt(i), 16)

      const row3 = 'zxcvbnm'
      for (let i = 0; i < row3.length; i++) addKey(85 + i * 40, 351, 36, row3.charAt(i), row3.charAt(i), 16)

      const special = [
        { x: 10, w: 44, label: 'Maj', value: '__SHIFT__' },
        { x: 58, w: 44, label: 'Sym', value: '__SYMBOLS__' },
        { x: 106, w: 44, label: '@', value: '@' },
        { x: 154, w: 44, label: '.', value: '.' },
        { x: 202, w: 44, label: 'Esp', value: ' ' },
        { x: 250, w: 44, label: '←', value: '__LEFT__' },
        { x: 298, w: 44, label: '→', value: '__RIGHT__' },
        { x: 346, w: 44, label: '⌫', value: '__BACK__' },
        { x: 394, w: 48, label: 'OK', value: '__DONE__' }
      ]
      for (let i = 0; i < special.length; i++) {
        const item = special[i]
        addKey(item.x, 386, item.w, item.label, item.value, 14)
      }
      this.state.keyboardKeys = keys
      for (let i = 0; i < keys.length; i++) visible(keys[i], false)
    },

    hideAllViews() {
      const w = this.state.widgets
      visible(w.email, false); visible(w.password, false)
      visible(w.login, false); visible(w.signup, false)
      visible(w.keyboardPreview, false)
      visible(w.logoArc, false); visible(w.logoInnerArc, false); visible(w.logoImage, false)
      visible(w.logout, false)
      visible(w.transcript, false); visible(w.editLabel, false)
      visible(w.send, false); visible(w.retry, false)
      visible(w.reply, false); visible(w.again, false)
      this.hideKeyboard()
    },

    hideKeyboard() {
      this.state.inputOpen = false
      visible(this.state.widgets.keyboardPreview, false)
      for (let i = 0; i < this.state.keyboardKeys.length; i++) visible(this.state.keyboardKeys[i], false)
      for (let i = 0; i < this.state.accentKeys.length; i++) visible(this.state.accentKeys[i], false)
      for (let i = 0; i < this.state.symbolKeys.length; i++) visible(this.state.symbolKeys[i], false)
      this.state.symbolMode = false
    },

    setStatus(value) {
      setText(this.state.widgets.status, value)
      visible(this.state.widgets.status, Boolean(value))
    },

    showNotice(value) {
      this.setStatus(value)
      if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
      this.state.statusTimer = setTimeout(() => {
        this.setStatus('')
        this.state.statusTimer = null
      }, 5000)
    },

    showBoot(message) {
      this.state.view = 'boot'
      this.hideAllViews()
      visible(this.state.widgets.title, true)
      this.setStatus(message || 'Connexion à Elunea…')
    },

    showLogin(message) {
      this.state.view = 'login'
      this.state.busy = false
      this.state.connected = false
      this.hideAllViews()
      visible(this.state.widgets.title, true)
      visible(this.state.widgets.email, true)
      visible(this.state.widgets.password, true)
      visible(this.state.widgets.login, !this.state.inputOpen)
      visible(this.state.widgets.signup, !this.state.inputOpen)
      visible(this.state.widgets.status, true)
      this.updateLoginFields()
      this.setStatus(message || 'Connecte-toi ou crée ton compte Elunea.')
    },

    updateLoginFields() {
      const emailText = this.state.email ? this.state.email : 'Adresse e-mail'
      const passwordText = this.state.password ? new Array(this.state.password.length + 1).join('•') : 'Mot de passe'
      setText(this.state.widgets.email, emailText)
      setText(this.state.widgets.password, passwordText)
    },

    showHome() {
      this.state.view = 'home'
      this.state.busy = false
      this.state.connected = true
      this.hideAllViews()
      visible(this.state.widgets.title, false)
      visible(this.state.widgets.logoArc, true)
      visible(this.state.widgets.logoInnerArc, true)
      visible(this.state.widgets.logoImage, true)
      visible(this.state.widgets.logout, true)
      visible(this.state.widgets.status, false)
      this.setLogoMode('idle')
    },

    showTranscript() {
      this.state.view = 'transcript'
      this.state.busy = false
      this.hideAllViews()
      visible(this.state.widgets.editLabel, true)
      visible(this.state.widgets.transcript, true)
      visible(this.state.widgets.send, !this.state.inputOpen)
      visible(this.state.widgets.retry, !this.state.inputOpen)
      setText(this.state.widgets.transcript, this.state.transcript)
      this.setStatus(this.state.inputOpen ? '' : 'Touche le texte pour le corriger.')
      if (this.state.inputOpen) this.renderKeyboardPreview()
    },

    showReply() {
      this.state.view = 'reply'
      this.state.busy = false
      this.hideAllViews()
      visible(this.state.widgets.reply, true)
      visible(this.state.widgets.again, true)
      setText(this.state.widgets.reply, this.state.reply)
      this.setStatus('')
    },

    openKeyboard(field) {
      this.state.inputField = field
      this.state.inputOpen = true
      this.state.shift = false
      this.state.symbolMode = false
      this.state.inputCursor = field === 'email' ? this.state.email.length : field === 'password' ? this.state.password.length : this.state.transcript.length
      if (field === 'transcript') {
        visible(this.state.widgets.send, false)
        visible(this.state.widgets.retry, false)
      } else {
        visible(this.state.widgets.login, false)
        visible(this.state.widgets.signup, false)
      }
      this.renderKeyboardPreview()
      visible(this.state.widgets.keyboardPreview, true)
      visible(this.state.widgets.status, false)
      for (let i = 0; i < this.state.keyboardKeys.length; i++) visible(this.state.keyboardKeys[i], true)
      for (let i = 0; i < this.state.accentKeys.length; i++) visible(this.state.accentKeys[i], !this.state.symbolMode)
      for (let i = 0; i < this.state.symbolKeys.length; i++) visible(this.state.symbolKeys[i], this.state.symbolMode)
    },

    renderKeyboardPreview() {
      let value = ''
      if (this.state.inputField === 'email') value = this.state.email
      else if (this.state.inputField === 'password') value = new Array(this.state.password.length + 1).join('•')
      else value = this.state.transcript
      const cursor = this.state.inputCursor
      const start = value.length > 30 ? Math.max(0, Math.min(cursor - 15, value.length - 30)) : 0
      const shown = value.slice(start, start + 30)
      const marker = Math.max(0, Math.min(shown.length, cursor - start))
      value = (start > 0 ? '…' : '') + shown.slice(0, marker) + '|' + shown.slice(marker) + (start + shown.length < (this.state.inputField === 'email' ? this.state.email.length : this.state.inputField === 'password' ? this.state.password.length : this.state.transcript.length) ? '…' : '')
      setText(this.state.widgets.keyboardPreview, value)
    },

    handleKey(key) {
      if (!this.state.inputOpen) return
      if (key === '__DONE__') {
        this.hideKeyboard()
        if (this.state.view === 'login') {
          this.showLogin('Vérifie les champs puis connecte-toi.')
        } else if (this.state.view === 'transcript') {
          this.showTranscript()
        }
        return
      }
      if (key === '__SHIFT__') {
        this.state.shift = !this.state.shift
        return
      }
      if (key === '__SYMBOLS__') {
        this.state.symbolMode = !this.state.symbolMode
        for (let i = 0; i < this.state.accentKeys.length; i++) visible(this.state.accentKeys[i], !this.state.symbolMode)
        for (let i = 0; i < this.state.symbolKeys.length; i++) visible(this.state.symbolKeys[i], this.state.symbolMode)
        return
      }

      let field = this.state.inputField
      let value = field === 'email' ? this.state.email : field === 'password' ? this.state.password : this.state.transcript
      if (key === '__LEFT__') this.state.inputCursor = Math.max(0, this.state.inputCursor - 1)
      else if (key === '__RIGHT__') this.state.inputCursor = Math.min(value.length, this.state.inputCursor + 1)
      else if (key === '__BACK__') {
        if (this.state.inputCursor > 0) {
          value = value.slice(0, this.state.inputCursor - 1) + value.slice(this.state.inputCursor)
          this.state.inputCursor -= 1
        }
      } else if (typeof key === 'string') {
        let char = key
        if (this.state.shift && char.length === 1 && /[a-z]/.test(char)) char = char.toUpperCase()
        if (field === 'email') char = char.toLowerCase()
        if (value.length < (field === 'transcript' ? 1000 : field === 'email' ? 254 : 128)) {
          value = value.slice(0, this.state.inputCursor) + char + value.slice(this.state.inputCursor)
          this.state.inputCursor += char.length
        }
        this.state.shift = false
      }

      if (field === 'email') this.state.email = value
      else if (field === 'password') this.state.password = value
      else this.state.transcript = value

      this.updateLoginFields()
      setText(this.state.widgets.transcript, this.state.transcript)
      this.renderKeyboardPreview()
    },

    submitAuth(createAccount) {
      if (this.state.busy) return
      const email = String(this.state.email || '').trim().toLowerCase()
      const password = String(this.state.password || '')
      if (!email || !password) {
        this.showLogin('Saisis ton e-mail et ton mot de passe.')
        return
      }
      if (createAccount && password.length < 8) {
        this.showLogin('Pour créer un compte, utilise au moins 8 caractères.')
        return
      }
      this.state.busy = true
      this.setStatus(createAccount ? 'Création du compte…' : 'Connexion…')
      this.request({
        method: createAccount ? 'AUTH_SIGN_UP' : 'AUTH_SIGN_IN',
        params: { email, password }
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Connexion impossible.')
        if (payload.needsEmailConfirmation) {
          this.state.busy = false
          this.state.password = ''
          this.updateLoginFields()
          this.showLogin('Compte créé. Confirme ton e-mail, puis connecte-toi.')
          return
        }
        this.acceptSession(payload)
        this.state.password = ''
        this.showHome()
      }).catch((error) => {
        this.state.busy = false
        this.showLogin(String(error.message || error).slice(0, 100))
      })
    },

    unwrap(response) {
      let payload = response
      if (payload && payload.result) payload = payload.result
      if (payload && payload.result && typeof payload.result === 'object' && payload.ok === undefined) payload = payload.result
      return payload
    },

    acceptSession(payload) {
      this.state.accessToken = String(payload.accessToken || '')
      this.state.refreshToken = String(payload.refreshToken || '')
      this.state.expiresAt = Number(payload.expiresAt || Date.now() + 3600000)
      if (!this.state.accessToken || !this.state.refreshToken) throw new Error('Session Elunea incomplète.')
      this.state.storage.setItem('eluneaRefreshToken', this.state.refreshToken)
      this.state.storage.setItem('eluneaEmail', String(payload.email || this.state.email || ''))
    },

    clearSession() {
      this.state.accessToken = ''
      this.state.refreshToken = ''
      this.state.expiresAt = 0
      this.state.storage.removeItem('eluneaRefreshToken')
      this.state.storage.removeItem('eluneaEmail')
    },

    restoreSession() {
      if (!this.state.refreshToken) {
        this.showLogin('Connecte-toi ou crée ton compte Elunea.')
        return
      }
      this.showBoot('Reconnexion à ton compte Elunea…')
      this.state.busy = true
      this.request({
        method: 'AUTH_REFRESH',
        params: { refreshToken: this.state.refreshToken }
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Session expirée.')
        this.acceptSession(payload)
        this.state.busy = false
        this.showHome()
      }).catch((error) => {
        this.state.busy = false
        const message = String(error.message || error)
        if (/refresh token|invalid.*token|invalid grant|session.*invalid|not found/i.test(message)) {
          this.clearSession()
          this.showLogin('Ta session a expiré. Reconnecte-toi.')
        } else {
          this.showBoot('Téléphone indisponible. Nouvelle tentative…')
          if (this.state.retryTimer) clearTimeout(this.state.retryTimer)
          this.state.retryTimer = setTimeout(() => {
            this.state.retryTimer = null
            this.restoreSession()
          }, 8000)
        }
      })
    },

    ensureSession() {
      if (this.state.accessToken && this.state.expiresAt > Date.now() + 60000) return Promise.resolve(true)
      if (!this.state.refreshToken) return Promise.reject(new Error('Reconnecte-toi à ton compte Elunea.'))
      return this.request({
        method: 'AUTH_REFRESH',
        params: { refreshToken: this.state.refreshToken }
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Session expirée.')
        this.acceptSession(payload)
        return true
      }).catch((error) => {
        const message = String(error.message || error)
        if (/refresh token|invalid.*token|session.*invalid|not found/i.test(message)) {
          this.clearSession()
          this.showLogin('Ta session a expiré. Reconnecte-toi.')
        }
        throw error
      })
    },

    logout() {
      if (this.state.busy) return
      const accessToken = this.state.accessToken
      this.clearSession()
      this.state.email = ''
      this.state.password = ''
      this.request({ method: 'AUTH_LOGOUT', params: { accessToken } }).catch(() => {})
      this.showLogin('Tu es déconnecté de ton compte Elunea.')
    },

    startRecording() {
      if (!this.state.connected || this.state.busy || this.state.recording) return
      this.state.busy = true
      this.ensureSession().then(() => {
        if (this.state.destroying || this.state.recording) return
        this.state.busy = false
        this.state.transcript = ''
        this.state.reply = ''
        this.setStatus('Prépare le micro…')
        try {
          this.state.recorder.setFormat(codec.OPUS, { target_file: RECORD_PATH })
          this.state.recorder.start()
        } catch (error) {
          this.state.busy = false
          this.setLogoMode('idle')
          this.showNotice('Micro indisponible')
        }
      }).catch((error) => {
        this.state.busy = false
        this.handleError(error)
      })
    },

    stopRecording() {
      if (!this.state.recording) return
      this.state.busy = true
      this.setStatus('Transcription en cours…')
      this.setLogoMode('thinking')
      try {
        this.state.recorder.stop()
      } catch (error) {
        this.state.recording = false
        this.state.busy = false
        this.showNotice('Arrêt du micro impossible')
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
        try { rmSync({ path: RECORD_FILE }) } catch (_) {}
        const sessionId = 'watch-' + Date.now()
        this.state.sessionId = sessionId
        this.ensureSession().then(() => {
          return this.request({
            method: 'VOICE_BEGIN',
            params: {
              sessionId,
              accessToken: this.state.accessToken,
              byteLength: bytes.length,
              chunks: Math.ceil(encoded.length / CHUNK_CHARS)
            }
          })
        }).then((response) => {
          const payload = this.unwrap(response)
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Impossible de démarrer la transcription.')
          this.sendVoiceChunk(sessionId, encoded, 0)
        }).catch((error) => this.handleError(error))
      } catch (error) {
        this.handleError(error)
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
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Un segment audio a été refusé.')
        this.sendVoiceChunk(sessionId, encoded, offset + CHUNK_CHARS)
      }).catch((error) => this.handleError(error))
    },

    finishVoiceTurn(sessionId) {
      this.request({ method: 'VOICE_END', params: { sessionId } }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true || !payload.transcript) {
          throw new Error(payload && payload.error ? payload.error : 'La transcription est vide.')
        }
        this.state.transcript = String(payload.transcript)
        this.state.busy = false
        this.showTranscript()
      }).catch((error) => this.handleError(error))
    },

    sendTranscript() {
      if (this.state.busy) return
      const text = String(this.state.transcript || '').trim()
      if (!text) {
        this.showNotice('Le texte est vide.')
        return
      }
      this.state.busy = true
      this.setStatus('Elunea prépare sa réponse…')
      this.ensureSession().then(() => {
        return this.request({
          method: 'AI_CHAT',
          params: { accessToken: this.state.accessToken, text }
        })
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true || !payload.reply) {
          throw new Error(payload && payload.error ? payload.error : 'Elunea n’a pas répondu.')
        }
        this.state.reply = String(payload.reply)
        this.showReply()
      }).catch((error) => this.handleError(error))
    },

    returnHome() {
      this.state.busy = false
      this.state.transcript = ''
      this.state.reply = ''
      this.showHome()
    },

    handleError(error) {
      this.state.busy = false
      try { rmSync({ path: RECORD_FILE }) } catch (_) {}
      const message = String(error && error.message ? error.message : error)
      if (/session.*expir|reconnecte|invalid.*token/i.test(message)) {
        this.clearSession()
        this.showLogin('Reconnecte-toi à ton compte Elunea.')
        return
      }
      if (this.state.view === 'transcript') {
        this.showTranscript()
        this.setStatus(message.slice(0, 90))
      } else if (this.state.connected) {
        this.showHome()
        this.showNotice(message.slice(0, 90))
      } else {
        this.showLogin(message.slice(0, 90))
      }
      console.log('[Elunea Vocal] erreur:', message)
    },

    setLogoMode(mode) {
      if (!this.state.widgets.logoArc || !this.state.widgets.logoImage) return
      const palette = {
        idle: { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 },
        listening: { outer: 0xff70ba, inner: 0xd5a2ff, duration: 540 },
        thinking: { outer: 0x815cff, inner: 0x49d9ff, duration: 1150 }
      }[mode] || { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 }

      this.state.widgets.logoArc.setProperty(hmUI.prop.MORE, { color: palette.outer })
      this.state.widgets.logoInnerArc.setProperty(hmUI.prop.MORE, { color: palette.inner })

      const center = Math.floor(getDeviceInfo().width / 2)
      if (this.state.logoPulseId !== null && this.state.logoPulseId !== undefined) {
        try {
          this.state.widgets.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoPulseId, anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }
      if (this.state.logoImagePulseId !== null && this.state.logoImagePulseId !== undefined) {
        try {
          this.state.widgets.logoImage.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoImagePulseId, anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }

      const compact = px(212), expanded = px(232)
      const start = center - Math.floor(compact / 2)
      const end = center - Math.floor(expanded / 2)
      const ringAnimId = this.state.widgets.logoArc.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20, anim_auto_start: 0, anim_auto_destroy: 0, anim_repeat: -1
      })
      this.state.logoPulseId = ringAnimId
      this.state.widgets.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: ringAnimId, anim_status: hmUI.anim_status.START
      })

      const logoCompact = px(92), logoExpanded = px(104)
      const logoStart = center - Math.floor(logoCompact / 2)
      const logoEnd = center - Math.floor(logoExpanded / 2)
      const imageAnimId = this.state.widgets.logoImage.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: logoStart, anim_to: logoEnd, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: logoStart, anim_to: logoEnd, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: logoCompact, anim_to: logoExpanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: logoCompact, anim_to: logoExpanded, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20, anim_auto_start: 0, anim_auto_destroy: 0, anim_repeat: -1
      })
      this.state.logoImagePulseId = imageAnimId
      this.state.widgets.logoImage.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: imageAnimId, anim_status: hmUI.anim_status.START
      })
    },

    onDestroy() {
      this.state.destroying = true
      if (this.state.timer) clearTimeout(this.state.timer)
      if (this.state.retryTimer) clearTimeout(this.state.retryTimer)
      if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
      if (this.state.recording) {
        try { this.state.recorder.stop() } catch (_) {}
      }
      try { rmSync({ path: RECORD_FILE }) } catch (_) {}
    }
  })
)
, '%', '&', '*', '+', '=', '-']
      const symbolKeys = []
      for (let i = 0; i < symbols.length; i++) {
        const before = keys.length
        addKey(25 + i * 40, 211, 36, symbols[i], symbols[i], 16)
        symbolKeys.push(keys[before])
      }
      this.state.accentKeys = accentKeys
      this.state.symbolKeys = symbolKeys
      for (let i = 0; i < symbolKeys.length; i++) visible(symbolKeys[i], false)

      const digits = '1234567890'
      for (let i = 0; i < digits.length; i++) addKey(25 + i * 40, 246, 36, digits.charAt(i), digits.charAt(i), 16)

      const row1 = 'qwertyuiop'
      for (let i = 0; i < row1.length; i++) addKey(25 + i * 40, 281, 36, row1.charAt(i), row1.charAt(i), 16)

      const row2 = 'asdfghjkl'
      for (let i = 0; i < row2.length; i++) addKey(45 + i * 40, 316, 36, row2.charAt(i), row2.charAt(i), 16)

      const row3 = 'zxcvbnm'
      for (let i = 0; i < row3.length; i++) addKey(85 + i * 40, 351, 36, row3.charAt(i), row3.charAt(i), 16)

      const special = [
        { x: 18, w: 42, label: 'Maj', value: '__SHIFT__' },
        { x: 64, w: 42, label: '@', value: '@' },
        { x: 110, w: 42, label: '.', value: '.' },
        { x: 156, w: 42, label: '-', value: '-' },
        { x: 202, w: 42, label: '_', value: '_' },
        { x: 248, w: 52, label: 'Esp', value: ' ' },
        { x: 304, w: 52, label: '⌫', value: '__BACK__' },
        { x: 360, w: 64, label: 'OK', value: '__DONE__' }
      ]
      for (let i = 0; i < special.length; i++) {
        const item = special[i]
        addKey(item.x, 386, item.w, item.label, item.value, 14)
      }
      this.state.keyboardKeys = keys
      for (let i = 0; i < keys.length; i++) visible(keys[i], false)
    },

    hideAllViews() {
      const w = this.state.widgets
      visible(w.email, false); visible(w.password, false)
      visible(w.login, false); visible(w.signup, false)
      visible(w.keyboardPreview, false)
      visible(w.logoArc, false); visible(w.logoInnerArc, false); visible(w.logoImage, false)
      visible(w.logout, false)
      visible(w.transcript, false); visible(w.editLabel, false)
      visible(w.send, false); visible(w.retry, false)
      visible(w.reply, false); visible(w.again, false)
      this.hideKeyboard()
    },

    hideKeyboard() {
      this.state.inputOpen = false
      visible(this.state.widgets.keyboardPreview, false)
      for (let i = 0; i < this.state.keyboardKeys.length; i++) visible(this.state.keyboardKeys[i], false)
    },

    setStatus(value) {
      setText(this.state.widgets.status, value)
      visible(this.state.widgets.status, Boolean(value))
    },

    showNotice(value) {
      this.setStatus(value)
      if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
      this.state.statusTimer = setTimeout(() => {
        this.setStatus('')
        this.state.statusTimer = null
      }, 5000)
    },

    showBoot(message) {
      this.state.view = 'boot'
      this.hideAllViews()
      visible(this.state.widgets.title, true)
      this.setStatus(message || 'Connexion à Elunea…')
    },

    showLogin(message) {
      this.state.view = 'login'
      this.state.busy = false
      this.state.connected = false
      this.hideAllViews()
      visible(this.state.widgets.title, true)
      visible(this.state.widgets.email, true)
      visible(this.state.widgets.password, true)
      visible(this.state.widgets.login, !this.state.inputOpen)
      visible(this.state.widgets.signup, !this.state.inputOpen)
      visible(this.state.widgets.status, true)
      this.updateLoginFields()
      this.setStatus(message || 'Connecte-toi ou crée ton compte Elunea.')
    },

    updateLoginFields() {
      const emailText = this.state.email ? this.state.email : 'Adresse e-mail'
      const passwordText = this.state.password ? new Array(this.state.password.length + 1).join('•') : 'Mot de passe'
      setText(this.state.widgets.email, emailText)
      setText(this.state.widgets.password, passwordText)
    },

    showHome() {
      this.state.view = 'home'
      this.state.busy = false
      this.state.connected = true
      this.hideAllViews()
      visible(this.state.widgets.title, false)
      visible(this.state.widgets.logoArc, true)
      visible(this.state.widgets.logoInnerArc, true)
      visible(this.state.widgets.logoImage, true)
      visible(this.state.widgets.logout, true)
      visible(this.state.widgets.status, false)
      this.setLogoMode('idle')
    },

    showTranscript() {
      this.state.view = 'transcript'
      this.state.busy = false
      this.hideAllViews()
      visible(this.state.widgets.editLabel, true)
      visible(this.state.widgets.transcript, true)
      visible(this.state.widgets.send, !this.state.inputOpen)
      visible(this.state.widgets.retry, !this.state.inputOpen)
      setText(this.state.widgets.transcript, this.state.transcript)
      this.setStatus(this.state.inputOpen ? '' : 'Touche le texte pour le corriger.')
      if (this.state.inputOpen) this.renderKeyboardPreview()
    },

    showReply() {
      this.state.view = 'reply'
      this.state.busy = false
      this.hideAllViews()
      visible(this.state.widgets.reply, true)
      visible(this.state.widgets.again, true)
      setText(this.state.widgets.reply, this.state.reply)
      this.setStatus('')
    },

    openKeyboard(field) {
      this.state.inputField = field
      this.state.inputOpen = true
      this.state.shift = false
      if (field === 'transcript') {
        visible(this.state.widgets.send, false)
        visible(this.state.widgets.retry, false)
      } else {
        visible(this.state.widgets.login, false)
        visible(this.state.widgets.signup, false)
      }
      this.renderKeyboardPreview()
      visible(this.state.widgets.keyboardPreview, true)
      visible(this.state.widgets.status, false)
      for (let i = 0; i < this.state.keyboardKeys.length; i++) visible(this.state.keyboardKeys[i], true)
    },

    renderKeyboardPreview() {
      let value = ''
      if (this.state.inputField === 'email') value = this.state.email
      else if (this.state.inputField === 'password') value = new Array(this.state.password.length + 1).join('•')
      else value = this.state.transcript
      if (value.length > 34) value = '…' + value.slice(value.length - 34)
      setText(this.state.widgets.keyboardPreview, value)
    },

    handleKey(key) {
      if (!this.state.inputOpen) return
      if (key === '__DONE__') {
        this.hideKeyboard()
        if (this.state.view === 'login') {
          this.showLogin('Vérifie les champs puis connecte-toi.')
        } else if (this.state.view === 'transcript') {
          this.showTranscript()
        }
        return
      }
      if (key === '__SHIFT__') {
        this.state.shift = !this.state.shift
        return
      }

      let field = this.state.inputField
      let value = field === 'email' ? this.state.email : field === 'password' ? this.state.password : this.state.transcript
      if (key === '__BACK__') value = value.slice(0, -1)
      else if (typeof key === 'string') {
        let char = key
        if (this.state.shift && char.length === 1 && /[a-z]/.test(char)) char = char.toUpperCase()
        if (field === 'email') char = char.toLowerCase()
        if (value.length < (field === 'transcript' ? 1000 : field === 'email' ? 254 : 128)) value += char
        this.state.shift = false
      }

      if (field === 'email') this.state.email = value
      else if (field === 'password') this.state.password = value
      else this.state.transcript = value

      this.updateLoginFields()
      setText(this.state.widgets.transcript, this.state.transcript)
      this.renderKeyboardPreview()
    },

    submitAuth(createAccount) {
      if (this.state.busy) return
      const email = String(this.state.email || '').trim().toLowerCase()
      const password = String(this.state.password || '')
      if (!email || !password) {
        this.showLogin('Saisis ton e-mail et ton mot de passe.')
        return
      }
      if (createAccount && password.length < 8) {
        this.showLogin('Pour créer un compte, utilise au moins 8 caractères.')
        return
      }
      this.state.busy = true
      this.setStatus(createAccount ? 'Création du compte…' : 'Connexion…')
      this.request({
        method: createAccount ? 'AUTH_SIGN_UP' : 'AUTH_SIGN_IN',
        params: { email, password }
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Connexion impossible.')
        if (payload.needsEmailConfirmation) {
          this.state.busy = false
          this.state.password = ''
          this.updateLoginFields()
          this.showLogin('Compte créé. Confirme ton e-mail, puis connecte-toi.')
          return
        }
        this.acceptSession(payload)
        this.state.password = ''
        this.showHome()
      }).catch((error) => {
        this.state.busy = false
        this.showLogin(String(error.message || error).slice(0, 100))
      })
    },

    unwrap(response) {
      let payload = response
      if (payload && payload.result) payload = payload.result
      if (payload && payload.result && typeof payload.result === 'object' && payload.ok === undefined) payload = payload.result
      return payload
    },

    acceptSession(payload) {
      this.state.accessToken = String(payload.accessToken || '')
      this.state.refreshToken = String(payload.refreshToken || '')
      this.state.expiresAt = Number(payload.expiresAt || Date.now() + 3600000)
      if (!this.state.accessToken || !this.state.refreshToken) throw new Error('Session Elunea incomplète.')
      this.state.storage.setItem('eluneaRefreshToken', this.state.refreshToken)
      this.state.storage.setItem('eluneaEmail', String(payload.email || this.state.email || ''))
    },

    clearSession() {
      this.state.accessToken = ''
      this.state.refreshToken = ''
      this.state.expiresAt = 0
      this.state.storage.removeItem('eluneaRefreshToken')
      this.state.storage.removeItem('eluneaEmail')
    },

    restoreSession() {
      if (!this.state.refreshToken) {
        this.showLogin('Connecte-toi ou crée ton compte Elunea.')
        return
      }
      this.showBoot('Reconnexion à ton compte Elunea…')
      this.state.busy = true
      this.request({
        method: 'AUTH_REFRESH',
        params: { refreshToken: this.state.refreshToken }
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Session expirée.')
        this.acceptSession(payload)
        this.state.busy = false
        this.showHome()
      }).catch((error) => {
        this.state.busy = false
        const message = String(error.message || error)
        if (/refresh token|invalid.*token|invalid grant|session.*invalid|not found/i.test(message)) {
          this.clearSession()
          this.showLogin('Ta session a expiré. Reconnecte-toi.')
        } else {
          this.showBoot('Téléphone indisponible. Nouvelle tentative…')
          if (this.state.retryTimer) clearTimeout(this.state.retryTimer)
          this.state.retryTimer = setTimeout(() => {
            this.state.retryTimer = null
            this.restoreSession()
          }, 8000)
        }
      })
    },

    ensureSession() {
      if (this.state.accessToken && this.state.expiresAt > Date.now() + 60000) return Promise.resolve(true)
      if (!this.state.refreshToken) return Promise.reject(new Error('Reconnecte-toi à ton compte Elunea.'))
      return this.request({
        method: 'AUTH_REFRESH',
        params: { refreshToken: this.state.refreshToken }
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Session expirée.')
        this.acceptSession(payload)
        return true
      }).catch((error) => {
        const message = String(error.message || error)
        if (/refresh token|invalid.*token|session.*invalid|not found/i.test(message)) {
          this.clearSession()
          this.showLogin('Ta session a expiré. Reconnecte-toi.')
        }
        throw error
      })
    },

    logout() {
      if (this.state.busy) return
      const accessToken = this.state.accessToken
      this.clearSession()
      this.state.email = ''
      this.state.password = ''
      this.request({ method: 'AUTH_LOGOUT', params: { accessToken } }).catch(() => {})
      this.showLogin('Tu es déconnecté de ton compte Elunea.')
    },

    startRecording() {
      if (!this.state.connected || this.state.busy || this.state.recording) return
      this.state.busy = true
      this.ensureSession().then(() => {
        if (this.state.destroying || this.state.recording) return
        this.state.busy = false
        this.state.transcript = ''
        this.state.reply = ''
        this.setStatus('Prépare le micro…')
        try {
          this.state.recorder.setFormat(codec.OPUS, { target_file: RECORD_PATH })
          this.state.recorder.start()
        } catch (error) {
          this.state.busy = false
          this.setLogoMode('idle')
          this.showNotice('Micro indisponible')
        }
      }).catch((error) => {
        this.state.busy = false
        this.handleError(error)
      })
    },

    stopRecording() {
      if (!this.state.recording) return
      this.state.busy = true
      this.setStatus('Transcription en cours…')
      this.setLogoMode('thinking')
      try {
        this.state.recorder.stop()
      } catch (error) {
        this.state.recording = false
        this.state.busy = false
        this.showNotice('Arrêt du micro impossible')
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
        try { rmSync({ path: RECORD_FILE }) } catch (_) {}
        const sessionId = 'watch-' + Date.now()
        this.state.sessionId = sessionId
        this.ensureSession().then(() => {
          return this.request({
            method: 'VOICE_BEGIN',
            params: {
              sessionId,
              accessToken: this.state.accessToken,
              byteLength: bytes.length,
              chunks: Math.ceil(encoded.length / CHUNK_CHARS)
            }
          })
        }).then((response) => {
          const payload = this.unwrap(response)
          if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Impossible de démarrer la transcription.')
          this.sendVoiceChunk(sessionId, encoded, 0)
        }).catch((error) => this.handleError(error))
      } catch (error) {
        this.handleError(error)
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
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true) throw new Error(payload && payload.error ? payload.error : 'Un segment audio a été refusé.')
        this.sendVoiceChunk(sessionId, encoded, offset + CHUNK_CHARS)
      }).catch((error) => this.handleError(error))
    },

    finishVoiceTurn(sessionId) {
      this.request({ method: 'VOICE_END', params: { sessionId } }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true || !payload.transcript) {
          throw new Error(payload && payload.error ? payload.error : 'La transcription est vide.')
        }
        this.state.transcript = String(payload.transcript)
        this.state.busy = false
        this.showTranscript()
      }).catch((error) => this.handleError(error))
    },

    sendTranscript() {
      if (this.state.busy) return
      const text = String(this.state.transcript || '').trim()
      if (!text) {
        this.showNotice('Le texte est vide.')
        return
      }
      this.state.busy = true
      this.setStatus('Elunea prépare sa réponse…')
      this.ensureSession().then(() => {
        return this.request({
          method: 'AI_CHAT',
          params: { accessToken: this.state.accessToken, text }
        })
      }).then((response) => {
        const payload = this.unwrap(response)
        if (!payload || payload.ok !== true || !payload.reply) {
          throw new Error(payload && payload.error ? payload.error : 'Elunea n’a pas répondu.')
        }
        this.state.reply = String(payload.reply)
        this.showReply()
      }).catch((error) => this.handleError(error))
    },

    returnHome() {
      this.state.busy = false
      this.state.transcript = ''
      this.state.reply = ''
      this.showHome()
    },

    handleError(error) {
      this.state.busy = false
      try { rmSync({ path: RECORD_FILE }) } catch (_) {}
      const message = String(error && error.message ? error.message : error)
      if (/session.*expir|reconnecte|invalid.*token/i.test(message)) {
        this.clearSession()
        this.showLogin('Reconnecte-toi à ton compte Elunea.')
        return
      }
      if (this.state.view === 'transcript') {
        this.showTranscript()
        this.setStatus(message.slice(0, 90))
      } else if (this.state.connected) {
        this.showHome()
        this.showNotice(message.slice(0, 90))
      } else {
        this.showLogin(message.slice(0, 90))
      }
      console.log('[Elunea Vocal] erreur:', message)
    },

    setLogoMode(mode) {
      if (!this.state.widgets.logoArc || !this.state.widgets.logoImage) return
      const palette = {
        idle: { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 },
        listening: { outer: 0xff70ba, inner: 0xd5a2ff, duration: 540 },
        thinking: { outer: 0x815cff, inner: 0x49d9ff, duration: 1150 }
      }[mode] || { outer: 0x815cff, inner: 0x49d9ff, duration: 1900 }

      this.state.widgets.logoArc.setProperty(hmUI.prop.MORE, { color: palette.outer })
      this.state.widgets.logoInnerArc.setProperty(hmUI.prop.MORE, { color: palette.inner })

      const center = Math.floor(getDeviceInfo().width / 2)
      if (this.state.logoPulseId !== null && this.state.logoPulseId !== undefined) {
        try {
          this.state.widgets.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoPulseId, anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }
      if (this.state.logoImagePulseId !== null && this.state.logoImagePulseId !== undefined) {
        try {
          this.state.widgets.logoImage.setProperty(hmUI.prop.ANIM_STATUS, {
            anim_id: this.state.logoImagePulseId, anim_status: hmUI.anim_status.STOP
          })
        } catch (_) {}
      }

      const compact = px(212), expanded = px(232)
      const start = center - Math.floor(compact / 2)
      const end = center - Math.floor(expanded / 2)
      const ringAnimId = this.state.widgets.logoArc.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: start, anim_to: end, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: compact, anim_to: expanded, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20, anim_auto_start: 0, anim_auto_destroy: 0, anim_repeat: -1
      })
      this.state.logoPulseId = ringAnimId
      this.state.widgets.logoArc.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: ringAnimId, anim_status: hmUI.anim_status.START
      })

      const logoCompact = px(92), logoExpanded = px(104)
      const logoStart = center - Math.floor(logoCompact / 2)
      const logoEnd = center - Math.floor(logoExpanded / 2)
      const imageAnimId = this.state.widgets.logoImage.setProperty(hmUI.prop.ANIM, {
        anim_steps: [
          { anim_prop: hmUI.prop.X, anim_from: logoStart, anim_to: logoEnd, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.Y, anim_from: logoStart, anim_to: logoEnd, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.W, anim_from: logoCompact, anim_to: logoExpanded, anim_duration: palette.duration, anim_rate: 'easeinout' },
          { anim_prop: hmUI.prop.H, anim_from: logoCompact, anim_to: logoExpanded, anim_duration: palette.duration, anim_rate: 'easeinout' }
        ],
        anim_fps: 20, anim_auto_start: 0, anim_auto_destroy: 0, anim_repeat: -1
      })
      this.state.logoImagePulseId = imageAnimId
      this.state.widgets.logoImage.setProperty(hmUI.prop.ANIM_STATUS, {
        anim_id: imageAnimId, anim_status: hmUI.anim_status.START
      })
    },

    onDestroy() {
      this.state.destroying = true
      if (this.state.timer) clearTimeout(this.state.timer)
      if (this.state.retryTimer) clearTimeout(this.state.retryTimer)
      if (this.state.statusTimer) clearTimeout(this.state.statusTimer)
      if (this.state.recording) {
        try { this.state.recorder.stop() } catch (_) {}
      }
      try { rmSync({ path: RECORD_FILE }) } catch (_) {}
    }
  })
)
