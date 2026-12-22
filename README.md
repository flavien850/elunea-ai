# Elunea V25 — voix améliorée et robotique universelle

Elunea est une application web statique avec conversations, équipe multi-IA, Studio de fichiers et modules V14 pour la voix, la recherche, la 3D paramétrique et la robotique.

## Ce que contient cette branche

La V25 intègre l’amélioration de la voix, la découverte dynamique des cartes via Arduino CLI, un flux local de compilation/téléversement et une liaison BLE UART configurable. Aucun changement de schéma ni de fonction Supabase n’est requis pour ces fonctions.

- Interface basée sur le front-end Elunea V9 existant, conservant ses écrans de conversation, projets, bibliothèque, réglages et Studio.
- Passerelle IA V13 : choix automatique ou manuel des fournisseurs réellement configurés côté serveur, avec connecteurs additionnels OpenAI, Claude, Mistral, DeepSeek, Grok, Cerebras, Fireworks, Together AI, DeepInfra et Perplexity.
- Passerelle d'appareils : jetons uniques, commandes temporaires et stockage privé des images ESP32-CAM.
- Assistant vocal : choix parmi les voix françaises installées, vitesse réglable, lecture en segments des réponses longues, arrêt immédiat de la lecture et dictée du navigateur. Le moteur de l’appareil reste gratuit ; la reconnaissance vocale peut dépendre d’un service navigateur.
- Passerelle front-end avec délai maximal explicite, gestion des erreurs réseau et validation du format de réponse.
- Synchronisation de conversations : toute erreur Supabase est maintenant remontée à l’interface au lieu d’être silencieuse.
- Pièces jointes du chat bornées à cinq fichiers, 250 Ko cumulés et 9 000 caractères de contexte.
- Libération des URL temporaires à la fermeture ou au rechargement des aperçus média et bibliothèque.
- Contrôles vocaux avec préférences locales, sélection de voix, débit ajustable et arrêt de lecture ; aucune clé vocale ni fournisseur payant n’est nécessaire pour le moteur du navigateur.
- Robotique multi-cartes : firmware fondé sur l’API Arduino et les informations du core, USB/UART, Web Bluetooth LE NUS ou profil GATT personnalisé ; choix du transport (USB/UART, NimBLE BLE, ArduinoBLE ou Bluetooth Classic ESP32) directement avant téléversement, avec installation contrôlée des bibliothèques BLE facultatives.
- Recherche Wikipédia, revue de code par IA, simulation numérique et générateur OpenSCAD.
- Firmwares d'exemple Arduino, ESP32 et ESP32-CAM.
- Pont local Python pour Arduino CLI : découverte dynamique des FQBN et ports, compilation et téléversement du firmware universel depuis l’écran Robotique.

## Fournisseurs avancés et contrôle des coûts

Le catalogue comprend les connecteurs existants NVIDIA NIM, Cloudflare Workers AI, OpenRouter Free, Groq, SambaNova, Gemini, Cohere et AI Horde, auxquels s'ajoutent OpenAI, Anthropic Claude, Mistral AI, DeepSeek, xAI Grok, Cerebras Inference, Fireworks AI, Together AI, DeepInfra et Perplexity.

Les connecteurs avancés sont intégrés côté Edge Function, mais ne sont pas activés par défaut. Pour chacun, il faut définir les trois secrets indiqués dans le Centre des IA : clé API, identifiant exact du modèle et drapeau `*_BILLING_CONFIRMED=true`. Ce drapeau est une confirmation explicite du propriétaire que l'usage peut être facturé. Sans ces trois valeurs, le fournisseur reste inactif. Les clés doivent uniquement être enregistrées dans les secrets Supabase, jamais dans le navigateur ou dans Git.

Les plafonds quotidiens Elunea limitent le nombre d'appels, mais ne constituent pas un plafond monétaire fournisseur. Avant activation, vérifier les tarifs, limites et moyens de paiement sur le compte de chaque fournisseur. Les fournisseurs gratuits restent soumis à leurs propres quotas et conditions, susceptibles de changer. Pour une utilisation strictement gratuite, ne pas configurer les nouveaux fournisseurs payants et laisser tous les drapeaux de facturation absents.

La migration `supabase/migrations/20261222_elunea_advanced_ai_provider_quotas.sql` ajoute les nouveaux identifiants à la liste blanche du compteur atomique. Elle doit être appliquée au projet Supabase avant d'activer les nouveaux fournisseurs. Voir `docs/FOURNISSEURS_IA_AVANCES_FR.md` pour la configuration.


## Publication et déploiement

État de cette reprise : les trois migrations V13/V14 sont appliquées au projet Supabase relié et les deux Edge Functions V14 sont actives. La version V25 est préparée sur une branche de travail. Elle doit être fusionnée dans main pour déclencher le déploiement GitHub Pages. Suivez docs/INSTALLATION_V14_FR.md pour la suite.

## Limites importantes

- Web Serial, microphone et caméra nécessitent HTTPS, l'autorisation du navigateur et une compatibilité non bloquée par l'administrateur du Chromebook.
- La reconnaissance Web Speech peut être traitée par le service vocal du navigateur ; elle n'est pas garantie hors ligne.
- Le mode caméra utilise une capture ponctuelle, pas une surveillance vidéo continue.
- Le navigateur ne compile pas lui-même les sketches Arduino. Le pont local exige Python, Arduino CLI, le core correspondant installé et l'accès USB ; le téléversement requiert une confirmation dans l’interface.
- La compatibilité réelle dépend de la présence d’un core Arduino et des bibliothèques nécessaires. Les cartes non reconnues par le protocole peuvent nécessiter un firmware ou adaptateur spécifique ; le FQBN n’est plus limité à une liste codée en dur.
- Le Bluetooth LE peut utiliser le service UART NUS par défaut ou des UUID GATT personnalisés ; le périphérique doit fournir une caractéristique RX inscriptible et une TX avec notifications/indications. Bluetooth Classic SPP passe par un port série/COM du système.
- Les commandes STEP/DIR sont bornées et exécutées sans bloquer la boucle principale, mais sans fin de course, accélération ni retour de position. Utiliser un driver, une alimentation moteur séparée et un arrêt d'urgence physique indépendant.

## Sécurité des secrets

Ne jamais committer elunea_secrets.h, une clé fournisseur, un jeton d'appareil, un mot de passe Wi-Fi ou la clé Supabase service role. Les fichiers d'exemple sont des modèles à copier localement. Le fichier .gitignore exclut les secrets locaux.

## Arborescence

- index.html, elunea-v14.js, elunea-v14.css, scripts d'extension et sw.js : application web.
- supabase/functions : passerelles IA et appareils.
- supabase/migrations : schéma et quotas V13/V14.
- firmware : exemples pour cartes physiques, dont firmware/universal_robot/universal_robot.ino.
- device-bridge : serveur local Arduino CLI avec découverte dynamique des cartes par Arduino CLI.
- docs : guides d'installation, fournisseurs, validation et compatibilité cartes/transports (docs/COMPATIBILITE_CARTES_ARDUINO_FR.md).
