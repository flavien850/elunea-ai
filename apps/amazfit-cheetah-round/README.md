# Elunea Vocal — Amazfit Cheetah Round

Mini application Zepp OS dédiée à la voix : après la connexion initiale, seul le véritable logo Elunea animé reste à l’écran. Aucun clavier, écran de chat, texte de transcription ni menu.

## Cible

- Amazfit Cheetah (Round), écran rond 454 × 454.
- Zepp OS 3.5, API_LEVEL 3.6 ; l’application requiert au minimum l’API 3.6 (ZML 0.0.50).
- Identifiants de modèle Zepp documentés : `8192257` (international) et `8192256` (variante Chine).
- Microphone pour enregistrer. La Cheetah Round n’a pas de haut-parleur intégré : il faut des écouteurs Bluetooth connectés à la montre pour entendre les réponses.

## Fonctionnement prévu

1. Au premier lancement, la montre initie la connexion au téléphone compagnon Zepp et vérifie le jeton d’appairage avec Elunea. Tant que la connexion ou les services vocaux ne sont pas prêts, seul l’état de connexion apparaît.
2. Une fois connectée, toucher le logo animé démarre l’enregistrement OPUS ; le toucher à nouveau, ou attendre 12 secondes, arrête l’enregistrement. Un clip est limité à 450 Ko.
3. L’application transmet l’enregistrement OPUS (conteneur Ogg) en petits messages Bluetooth vers le service compagnon Zepp.
4. Le service compagnon vérifie l’ordre, la taille et l’intégrité des segments avant d’envoyer le clip à la passerelle sécurisée Elunea.
5. Elunea transcrit le clip, génère une réponse et renvoie un audio MP3 si la voix de sortie gratuite est configurée.
6. La montre lit la réponse avec le lecteur audio Zepp.

L’entrée vocale utilise le format `audio/ogg` et la route de transcription fixe Gemini Transcribe 1, uniquement quand les confirmations Free Tier du projet sont présentes. La voix de sortie utilise Cartesia uniquement si le compte et le Free Tier sont explicitement confirmés dans les secrets Elunea. Aucun fallback payant n’est ajouté.

## Interface sur la montre

- Au démarrage, l’application affiche l’état de connexion et attend que le compagnon Zepp confirme l’appairage et que la transcription/voix soient prêtes.\n- Après connexion, le texte de statut disparaît : seul le logo Elunea animé est visible. Sa pulsation change selon l’état (repos, écoute, traitement, lecture).\n- Toucher le logo démarre l’écoute ; toucher à nouveau l’arrête. La réponse est lue à voix haute, sans texte affiché.\n\n## Confidentialité

- Le microphone ne démarre qu'après un toucher explicite du logo et s'arrête au deuxième toucher ou après 12 secondes.
- Le clip OPUS est transféré au téléphone puis à la passerelle Elunea ; il n'est pas ajouté à l'historique du Chat.
- La passerelle utilise Gemini Transcribe 1, uniquement avec les confirmations Free Tier existantes. Elle demande ensuite la suppression du fichier temporaire chez Google.
- Le texte transcrit est transmis au moteur de chat gratuit configuré sur le compte. La réponse peut être envoyée à Cartesia pour la synthèse vocale uniquement si le Free Tier de cette voix est explicitement confirmé.
- Les fichiers audio de travail sont supprimés de la montre après transfert et après lecture. La mémoire temporaire du service compagnon est nettoyée après trois minutes.
- Les règles de conservation et journaux propres aux prestataires externes restent applicables. Le jeton d'appairage peut être révoqué depuis Elunea.

## Appairage

Le service compagnon attend un jeton d’appareil de 64 caractères hexadécimaux, enregistré dans les paramètres de l’application Zepp sous **Jeton d’appairage**. Ce jeton doit être généré par Elunea pour un appareil Amazfit, stocké sous forme de hash côté serveur, puis révocable depuis le compte propriétaire. Ne colle jamais un jeton de session Supabase ou une clé de service dans ce champ.

> L’appairage côté Elunea et l’action serveur `watch_voice_turn` doivent être déployés et testés avant d’utiliser la version comme assistant connecté. L’application Zepp n’affiche pas de faux succès si ce raccordement manque.

## Construire

Depuis ce dossier, avec Node.js compatible avec Zeus CLI :

```bash
npm install
npm install --global @zeppos/zeus-cli@1.10.3
npm run build
```

Le compte développeur Zepp doit remplacer l’`appId` d’exemple (`20001`) par l’identifiant attribué à cette application avant publication. Le fichier compilé ne doit pas être publié dans App Store avant un test sur la vraie Cheetah Round.

## Installation de test

Activer le mode développeur de l’application Zepp, puis utiliser Zeus Preview / QR code pour installer la préversion sur la montre. Après appairage, vérifier le démarrage du micro, le transfert Bluetooth, la transcription et la lecture dans les écouteurs. Ces tests matériels ne sont pas exécutés par CI.

## Limites de cette première version

- Pas encore vérifiée sur une Cheetah Round physique.
- La passerelle Elunea doit être déployée avec son contrôle de jeton dédié et l’appairage doit être disponible dans l’interface Elunea.
- Sans configuration TTS gratuite, la montre indique que la voix de réponse n’est pas configurée au lieu de basculer vers un service payant. Les réponses vocales sont limitées pour rester dans le budget de transfert Bluetooth.
- Aucun historique texte, clavier, chat visuel, caméra ou autre outil n’est présent sur l’écran de la montre.

Documentation Zepp : Recorder / Media, BasePage / BaseSideService et Fetch API.