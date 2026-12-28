# Politique de confidentialité — Elunea Vocal pour Amazfit Cheetah Round

Dernière mise à jour : 28 décembre 2026.

## Connexion au compte

La première connexion ou création du compte se fait directement sur la montre. L'adresse e-mail et le mot de passe saisis sont transmis par le téléphone compagnon Zepp à Supabase Auth via HTTPS. Le mot de passe n'est pas enregistré par l'application.

Après authentification, seul le jeton de renouvellement de session est conservé dans le stockage local de l'application sur la montre. Le jeton d'accès reste en mémoire et est renouvelé automatiquement à la réouverture de l'application ou avant son expiration. Le stockage local est supprimé à la désinstallation de l'application ; la fonction de chiffrement au repos n'est pas garantie par la documentation Zepp. Le bouton « Quitter » déconnecte le compte et efface le jeton local.

## Données vocales

Le microphone démarre uniquement après un toucher explicite du logo Elunea. L'enregistrement s'arrête au deuxième toucher ou après 12 secondes. Le clip OPUS est transféré temporairement au téléphone compagnon Zepp, puis à la passerelle Elunea pour transcription.

La transcription revient sur la montre afin que l'utilisateur puisse la corriger avant envoi. Seul le texte validé est transmis au moteur de chat configuré dans le compte Elunea. La réponse est affichée sur la montre.

## Prestataires

- Gemini Transcribe 1 reçoit le clip audio pour transcription lorsque le Free Tier et les confirmations de configuration du projet sont actifs.
- Le texte corrigé est transmis au moteur de chat Elunea autorisé pour le compte.
- Aucun service de synthèse vocale n'est utilisé par cette version.

Les conditions de conservation, les journaux techniques et les politiques de traitement de Google et du moteur de chat sélectionné restent applicables. Évite de dicter des informations sensibles que tu ne souhaites pas transmettre à ces prestataires.

## Conservation

Le fichier audio temporaire est supprimé de la montre après transfert. Les segments de transfert sont conservés temporairement en mémoire par le compagnon Zepp et supprimés à la fin de la transcription ou après expiration de trois minutes. Le texte dicté et la réponse sont conservés uniquement en mémoire pendant l'écran courant ; l'application de la montre ne crée pas d'historique de conversations.
