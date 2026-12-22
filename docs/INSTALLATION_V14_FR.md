# Installer Elunea V14

## 1. Vérifier la branche

Les changements sont préparés dans la branche elunea-v14-installation. Ne remplace pas main avant d'avoir examiné et validé la demande de fusion.

## 2. Déployer Supabase

À la racine du dépôt, avec Supabase CLI et le projet déjà lié :

1. Appliquer les migrations dans l'ordre : 20261221_elunea_v13_devices_and_quotas.sql, 20261221_elunea_v14_cloudflare_provider.sql, puis 20261221_elunea_v14_creations_library.sql.
2. Déployer la passerelle IA : supabase functions deploy ai-gateway-v13
3. Déployer la passerelle appareils : supabase functions deploy elunea-device-gateway --no-verify-jwt

La fonction appareils désactive la vérification JWT au niveau de la plateforme afin que les cartes Wi-Fi puissent présenter leur jeton d'appareil. Les requêtes d'un utilisateur passent néanmoins par une validation JWT à l'intérieur de la fonction ; les cartes utilisent leur jeton unique.

Vérifie que SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont disponibles dans l'environnement des Edge Functions. La clé service role reste côté serveur.

## 3. Fournisseurs IA

Dans Supabase → Edge Functions → Secrets, ajoute uniquement les secrets des fournisseurs réellement autorisés gratuitement sur ton compte.

NVIDIA NIM : NVIDIA_API_KEY et NVIDIA_FREE_CONFIRMED=true. Le connecteur reste désactivé sans ce second drapeau. Ne l'active que si ton compte et l'utilisation envisagée sont réellement autorisés sans paiement ; la clé seule ne prouve pas qu'un endpoint soit gratuit.

Facultatif Cloudflare Workers AI :
- CLOUDFLARE_API_TOKEN
- CLOUDFLARE_ACCOUNT_ID
- CLOUDFLARE_MODEL
- CLOUDFLARE_FREE_CONFIRMED=true

Facultatif OpenRouter : OPENROUTER_API_KEY. Le code fixe le modèle au routeur openrouter/free.

Facultatif Groq : GROQ_API_KEY, GROQ_FREE_MODEL et GROQ_FREE_CONFIRMED=true.
Facultatif SambaNova : SAMBANOVA_API_KEY, SAMBANOVA_MODEL et SAMBANOVA_FREE_CONFIRMED=true.
Facultatif Gemini : GEMINI_API_KEY, GEMINI_MODEL et GEMINI_FREE_CONFIRMED=true.
Facultatif Cohere : COHERE_API_KEY, COHERE_MODEL et COHERE_FREE_CONFIRMED=true.

NVIDIA_FREE_CONFIRMED et les autres drapeaux FREE_CONFIRMED sont une confirmation manuelle, pas un contrôle automatique de facturation. Si un modèle nécessite un plan payant, ne le configure pas.

Après avoir ajouté les secrets, redéploie ai-gateway-v13, puis connecte-toi au site et actualise le Centre des IA. Le sélecteur manuel refuse un fournisseur non configuré. Le mode automatique tente les fournisseurs actifs selon une priorité fixe ; il ne fait aucun fallback payant.

## 4. Publier le site sur GitHub Pages

Après fusion de la branche, configure GitHub Pages pour publier la racine du dépôt depuis main. La racine contient index.html, elunea-v14.js et elunea-v14.css. Ferme les anciens onglets Elunea puis recharge le site pour récupérer le nouveau cache de service worker.

## 5. Microphone et caméra

Le micro exige HTTPS, un navigateur compatible SpeechRecognition ou webkitSpeechRecognition et une autorisation du navigateur. Elunea affiche également sa propre confirmation à chaque démarrage. Chrome peut mémoriser l'autorisation système et ne pas réafficher sa boîte de dialogue. La reconnaissance vocale peut utiliser un service vocal du navigateur et n'est pas nécessairement hors ligne.

La caméra navigateur requiert HTTPS et une autorisation distincte. La capture actuelle est ponctuelle ; l'application n'écoute pas la caméra en continu.

## 6. Déploiement matériel

Pour Arduino USB, le navigateur doit autoriser Web Serial. Pour le pont local, installer Python et Arduino CLI, définir ELUNEA_ALLOWED_ORIGIN avec l'origine exacte du site HTTPS, puis lancer device-bridge/bridge.py. Le pont écoute uniquement sur 127.0.0.1 et affiche un jeton local à garder privé.

Pour ESP32 Wi-Fi, créer une paire dans la passerelle, copier le fichier elunea_secrets.example.h vers elunea_secrets.h sur l'ordinateur local, renseigner Wi-Fi/Supabase/jeton d'appareil puis téléverser le sketch. Ne jamais ajouter le fichier elunea_secrets.h au dépôt.

## 7. Robotique universelle et téléversement

Dans l'écran « Robotique & appareils », Elunea propose la liaison USB/UART, BLE avec profil NUS ou UUID GATT personnalisés, et le téléversement via le pont local Arduino CLI.

Sur l'ordinateur qui est physiquement relié à la carte :
1. Installer Python 3 et Arduino CLI.
2. Exécuter `arduino-cli core update-index`.
3. Installer le core de la carte, par exemple `arduino-cli core install vendor:architecture` (remplacer par le fabricant et l'architecture corrects).
4. Définir `ELUNEA_ALLOWED_ORIGIN=https://flavien850.github.io`, puis lancer `python device-bridge/bridge.py`.
5. Copier le jeton temporaire affiché dans le terminal dans le panneau Arduino d'Elunea.
6. Actualiser les cartes et les ports, saisir le FQBN et le port si nécessaire, puis confirmer le téléversement.

Le pont local écoute seulement sur 127.0.0.1:8765. Ne change pas cette adresse d'écoute pour l'exposer à Internet et ne partage pas son jeton. L'interface charge le fichier firmware du dépôt et le transmet au pont local pour compilation/téléversement. Les bibliothèques facultatives BLE ne sont pas activées par défaut ; le transport série USB/UART est le profil de base.

Les capacités réellement utilisables dépendent du core et du matériel. La détection d'un port ne garantit pas que son modèle exact soit connu, notamment pour certains adaptateurs USB-série génériques. Dans ce cas, renseigner le FQBN exact trouvé dans la documentation de la carte.

## 8. Ne jamais commencer avec un moteur en charge

Tester d'abord les sorties avec une LED ou sans charge. Les moteurs nécessitent un driver adapté, une alimentation séparée, un câblage vérifié et un arrêt d'urgence matériel indépendant. Le STOP logiciel ne remplace jamais un interrupteur de sécurité.
