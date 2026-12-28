import { gettext } from 'i18n'

AppSettingsPage({
  build() {
    return View(
      {
        style: {
          padding: '18px 20px',
          background: '#101827'
        }
      },
      [
        Text({
          text: gettext('eluneaAccountTitle') || 'Compte Elunea',
          style: { color: '#ffffff', fontSize: '18px', fontWeight: 'bold' }
        }),
        Text({
          text: gettext('eluneaAccountHint') || 'La connexion se fait directement sur la montre. Au premier lancement, saisis ton adresse e-mail et ton mot de passe, ou crée un compte. Le téléphone sert uniquement de relais Internet Zepp. Elunea conserve ta session sur la montre et se reconnecte automatiquement.',
          style: { color: '#c4ccda', fontSize: '14px', marginTop: '12px', lineHeight: '21px' }
        }),
        Text({
          text: gettext('eluneaAccountPrivacy') || 'Ton mot de passe n’est pas enregistré. Seul le jeton de renouvellement de session est conservé dans le stockage local de l’application sur la montre. Utilise « Quitter » dans Elunea Vocal pour te déconnecter.',
          style: { color: '#91a0b7', fontSize: '12px', marginTop: '12px', lineHeight: '18px' }
        })
      ]
    )
  }
})
