# Rapport de validation Elunea V14

## Revue du code et du dépôt

La branche V14 réutilise le front-end V9 existant du dépôt et ajoute des scripts séparés pour les fonctions V14. Les migrations, les Edge Functions, les firmwares et les guides sont livrés séparément.

Contrôles prévus avant fusion :
- Vérifier les références HTML et les scripts chargés.
- Vérifier la syntaxe JavaScript des scripts V14 et du service worker.
- Exécuter un contrôle de transpilation TypeScript puis deno check dans l'environnement Supabase/Deno.
- Compiler le sketch Arduino avec les vraies versions de cœurs et bibliothèques.
- Vérifier l'ordre des migrations dans un projet Supabase de test.

## Tests non exécutés par cette publication

Vérifications effectuées lors de cette reprise : workflow GitHub Actions de contrôles statiques réussi sur la branche avant les dernières retouches documentaires ; syntaxe JavaScript et Python, manifeste JSON, identifiants HTML et références locales contrôlés. Les trois migrations ont été appliquées au projet Supabase connecté et les Edge Functions ai-gateway-v13 et elunea-device-gateway sont actives. GitHub Pages n'a pas encore été publié. Aucun appel IA live, test de navigateur sur le Chromebook administré, test micro/caméra, test USB, compilation ESP32 réelle ni test physique moteur/capteur n'est certifié.

## Limites techniques

- Les connecteurs IA facultatifs dépendent du compte et de ses conditions de gratuité.
- Le mode manuel n'effectue pas de bascule ; le mode auto n'utilise que les secrets présents et les providers explicitement configurés.
- Le microphone utilise les API du navigateur ; la reconnaissance vocale n'est pas garantie hors ligne.
- Les cartes tierces exigent un firmware ou un adaptateur adapté.
- Les mouvements STEP/DIR sont limités à 400 pas mais n'ont pas de fin de course, d'accélération ou de retour de position.
- Le STOP logiciel n'est pas un arrêt d'urgence.
