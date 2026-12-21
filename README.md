# Elunea V15 — expérience mobile et chat vocal

Elunea est une application web statique avec conversations, équipe multi-IA, Studio de fichiers et modules V14 pour la voix, la recherche, la 3D paramétrique et la robotique.

## Ce que contient cette branche

La couche V15 modernise l’interface et ajoute un écran de chat rapide pensé d’abord pour les téléphones. Le chat vocal réutilise la passerelle existante et ne nécessite aucune modification Supabase.

- Interface basée sur le front-end Elunea V9 existant, conservant ses écrans de conversation, projets, bibliothèque, réglages et Studio.
- Passerelle IA V13 : choix automatique ou manuel des fournisseurs qui sont réellement configurés côté serveur.
- Passerelle d'appareils : jetons uniques, commandes temporaires et stockage privé des images ESP32-CAM.
- Chat rapide mobile avec transcription vocale du navigateur, animation d’écoute et lecture vocale des réponses (sans fournisseur audio payant).
- Microphone avec demande de confirmation Elunea à chaque utilisation ; reconnaissance vocale et synthèse vocale du navigateur.
- Web Serial pour Arduino compatible, lectures simples de capteurs et commandes STEP/DIR limitées.
- Recherche Wikipédia, revue de code par IA, simulation numérique et générateur OpenSCAD.
- Firmwares d'exemple Arduino, ESP32 et ESP32-CAM.
- Pont local Python facultatif pour Arduino CLI.

## Politique sans dépense

Aucune route OpenAI ou Anthropic facturée n'est prévue. Le routeur OpenRouter est fixé à OpenRouter Free. Les fournisseurs facultatifs ne sont activés que si leurs secrets et le drapeau de confirmation gratuite sont présents dans Supabase. NVIDIA exige également NVIDIA_FREE_CONFIRMED=true ; sans cette confirmation, sa clé seule ne suffit pas à activer le connecteur. Vérifiez le plan et les paramètres de facturation dans le compte du fournisseur avant d'ajouter un secret. Ne liez pas de carte bancaire et n'activez pas de recharge automatique. Elunea ne peut pas garantir la gratuité permanente des services externes.

## Publication et déploiement

État de cette reprise : les trois migrations V13/V14 sont appliquées au projet Supabase relié et les deux Edge Functions V14 sont actives. La branche est toujours une proposition en brouillon ; GitHub Pages n'a pas encore été publié depuis cette branche. Suivez docs/INSTALLATION_V14_FR.md pour la suite.

## Limites importantes

- Web Serial, microphone et caméra nécessitent HTTPS, l'autorisation du navigateur et une compatibilité non bloquée par l'administrateur du Chromebook.
- La reconnaissance Web Speech peut être traitée par le service vocal du navigateur ; elle n'est pas garantie hors ligne.
- Le mode caméra utilise une capture ponctuelle, pas une surveillance vidéo continue.
- Le navigateur ne compile pas lui-même les sketches Arduino. Le pont local exige Python, Arduino CLI et l'accès USB.
- Les cartes autres que celles documentées nécessitent un adaptateur firmware spécifique.
- Les commandes STEP/DIR sont bornées et bloquantes, sans fin de course, accélération ni retour de position. Utiliser un driver, une alimentation moteur séparée et un arrêt d'urgence physique indépendant.

## Sécurité des secrets

Ne jamais committer elunea_secrets.h, une clé fournisseur, un jeton d'appareil, un mot de passe Wi-Fi ou la clé Supabase service role. Les fichiers d'exemple sont des modèles à copier localement. Le fichier .gitignore exclut les secrets locaux.

## Arborescence

- index.html, elunea-v14.js, elunea-v14.css, scripts d'extension et sw.js : application web.
- supabase/functions : passerelles IA et appareils.
- supabase/migrations : schéma et quotas V13/V14.
- firmware : exemples pour cartes physiques.
- device-bridge : serveur local Arduino CLI.
- docs : guides d'installation, fournisseurs et validation.
