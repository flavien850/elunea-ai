# Elunea Vocal — Amazfit Cheetah Round

Mini-application Zepp OS pour parler à Elunea et lire sa réponse sur l'écran rond.

## Fonctionnement

1. La montre s'associe au compte Elunea via un jeton d'appareil.
2. Un toucher sur le logo démarre l'enregistrement ; un second toucher l'arrête. La limite d'enregistrement est de 12 secondes.
3. Le clip OPUS est transféré au téléphone compagnon Zepp puis à la passerelle Elunea.
4. Cartesia STT (modèle `ink-whisper`) transcrit le français.
5. Le moteur de chat Elunea génère une réponse.
6. La montre affiche uniquement la réponse finale. La question, sa transcription et l'historique ne sont pas affichés.

## Écran

- Au repos : logo Elunea animé.
- Pendant l'écoute et le traitement : animation du logo.
- Après la réponse : seul le texte de la réponse apparaît.
- Toucher le texte de réponse permet de démarrer un nouvel enregistrement.

La Amazfit Cheetah Round n'a pas besoin de haut-parleur : aucune synthèse vocale, aucun lecteur audio et aucun écouteur ne sont utilisés.

## Configuration

Dans Supabase Edge Function Secrets :
- `CARTESIA_API_KEY`
- `CARTESIA_ALLOWED_USER_ID` (UUID du compte Elunea autorisé)

La transcription utilise l'API Cartesia Batch STT `/stt`, modèle `ink-whisper`, langue française. Les quotas et éventuels dépassements sont soumis aux conditions du compte Cartesia.

## Confidentialité

- Le microphone ne démarre qu'après un toucher explicite et s'arrête au deuxième toucher ou après 12 secondes.
- Le clip audio est transmis à Cartesia pour transcription, puis le texte est envoyé au moteur de chat Elunea.
- Seule la réponse finale revient sur la montre ; la question et la transcription ne sont jamais affichées.
- Le clip temporaire est supprimé de la montre après son transfert.
- Les segments temporaires côté téléphone sont conservés en mémoire et expirent après trois minutes.
- Le jeton d'appairage peut être révoqué depuis Elunea.

## Construction et test

Depuis ce dossier :

```bash
npm install
npm install --global @zeppos/zeus-cli@1.10.3
npm run build
```

Le test sur une Cheetah Round physique reste nécessaire avant toute publication.
