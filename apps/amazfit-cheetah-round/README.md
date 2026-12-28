# Elunea Vocal — Amazfit Cheetah Round

Mini-application Zepp OS pour se connecter à Elunea directement sur la montre, dicter une question, corriger la transcription et lire la réponse.

## Parcours sur la montre

1. Au premier lancement, l'écran propose **Se connecter** ou **Créer un compte**.
2. Saisis ton adresse e-mail et ton mot de passe sur le clavier affiché sur la montre. Le téléphone associé à Zepp sert uniquement de relais Internet.
3. Après connexion, le logo Elunea apparaît et s'anime. La session est renouvelée automatiquement aux prochains lancements.
4. Touche le logo pour démarrer l'enregistrement. Touche-le une seconde fois pour arrêter ; l'enregistrement s'arrête aussi au bout de 12 secondes.
5. La transcription apparaît sur la montre. Touche le texte pour le corriger avec le clavier de la montre, puis appuie sur **ENVOYER**.
6. La réponse d'Elunea apparaît à l'écran. **REFAIRE** permet de recommencer sans créer d'historique.

La Cheetah Round utilise l'API Zepp 3.6. Le clavier est donc dessiné dans l'application ; le clavier système plus récent n'est pas requis.

## Session et confidentialité

- Le mot de passe n'est pas enregistré.
- Seul le jeton de renouvellement de session est conservé dans le stockage local de l'application sur la montre. Le jeton d'accès reste en mémoire et est renouvelé automatiquement.
- Le bouton **Quitter** déconnecte le compte et efface la session locale.
- L'enregistrement OPUS est transféré temporairement au compagnon Zepp puis à Elunea pour transcription.
- La transcription est affichée et corrigée sur la montre avant l'envoi au moteur de chat.
- L'application ne stocke pas d'historique de conversations.
- La Cheetah Round affiche les réponses en texte ; aucun haut-parleur ou écouteur n'est nécessaire.

Le stockage local Zepp est propre à l'application, mais l'API ne garantit pas ici un chiffrement matériel au repos. Évite d'utiliser l'application avec un appareil partagé sans verrouillage.

## Services IA et mode zéro dépense

La transcription appelle l'action gemini_stt (Gemini Transcribe 1) uniquement si le projet Gemini est explicitement configuré et confirmé en Free Tier sans compte de facturation. Les confirmations serveur requises sont :

- GEMINI_FREE_CONFIRMED=true
- GEMINI_NO_BILLING_ACCOUNT_CONFIRMED=true
- GEMINI_MULTIMODAL_CONFIRMED=true
- GEMINI_FREE_AUDIO_CONFIRMED=true

Le moteur de chat utilise les fournisseurs gratuits configurés dans le compte Elunea. Aucun repli vers un fournisseur payant n'est effectué. Si la transcription ou le chat gratuit ne sont pas disponibles, l'application affiche l'erreur au lieu d'appeler un service facturable.

## Construction et prévisualisation

Depuis ce dossier :

```bash
npm install
npm run build
zeus preview --target "Amazfit Cheetah (Round)"
```

La version de ZML est épinglée à 0.0.43 : c'est celle qui a permis de compiler la prévisualisation sur la Cheetah Round avec Zeus 1.10.3 dans ce projet.

Le test sur une Cheetah Round physique reste nécessaire avant toute publication.
