import { gettext } from 'i18n'

AppSettingsPage({
  state: {
    props: {},
    deviceToken: ''
  },

  setState(props) {
    this.state.props = props
    this.state.deviceToken = props.settingsStorage.getItem('eluneaWatchDeviceToken') || ''
  },

  saveToken(value) {
    const token = String(value || '').trim()
    this.state.deviceToken = token
    this.state.props.settingsStorage.setItem('eluneaWatchDeviceToken', token)
  },

  build(props) {
    this.setState(props)
    return View(
      {
        style: {
          padding: '18px 20px',
          background: '#101827'
        }
      },
      [
        Text({
          text: gettext('eluneaPairingTitle') || 'Connexion sécurisée à Elunea',
          style: { color: '#ffffff', fontSize: '18px', fontWeight: 'bold' }
        }),
        Text({
          text: gettext('eluneaPairingHint') || 'Colle ici le jeton d’appairage créé depuis ton compte Elunea. Il ne doit jamais être partagé.',
          style: { color: '#c4ccda', fontSize: '14px', marginTop: '10px', lineHeight: '20px' }
        }),
        TextInput({
          label: gettext('eluneaPairingToken') || 'Jeton d’appairage',
          value: this.state.deviceToken,
          maxLength: 64,
          onChange: (value) => this.saveToken(value)
        }),
        Text({
          text: gettext('eluneaPairingPrivacy') || 'Le jeton est stocké dans les paramètres privés de cette application Zepp.',
          style: { color: '#91a0b7', fontSize: '12px', marginTop: '10px' }
        })
      ]
    )
  }
})
