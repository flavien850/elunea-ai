# Rapport de validation Elunea V14

## Vérifications automatiques réussies

Dernière vérification GitHub Actions : workflow PR #36, réussite sur le commit `39ec9b6364a6bafeccb36290cb10417683d5c0af`.

- Syntaxe de tous les scripts JavaScript et du service worker.
- Syntaxe du pont local Python.
- Contrôle TypeScript/Deno des deux Edge Functions Supabase.
- Tests de non-régression des fins de ligne USB, du parseur capteurs, de la caméra (fermeture explicite et sortie d'écran), de la limite de cinq tours et de la séparation des espaces locaux par compte.
- Validité du manifeste JSON, absence de doublons dans les identifiants HTML et présence des fichiers locaux référencés.
- Revue des références HTML/JavaScript : les identifiants utilisés par les extensions V14 existent dans la page.

## État Supabase vérifié

- Les trois migrations V13/V14 figurent dans l'historique du projet.
- Les tables quotas, appareils et bibliothèque sont présentes avec RLS activé.
- Les buckets `aelys-creations` et `elunea-device-media` sont privés.
- Les Edge Functions `ai-gateway-v13` et `elunea-device-gateway` sont actives.
- Aucun appel de la passerelle V14 n'a été observé dans les journaux consultés ; les journaux récents visibles concernent encore `ai-gateway-v10`. Le déploiement d'une fonction n'est donc pas une preuve de test fonctionnel de l'application.

## Tests qui restent à faire

- GitHub Pages n'a pas encore été publié depuis la branche V14 ; `main` est laissée intacte.
- Aucune interaction réelle du navigateur n'a été exécutée sur le site publié : ouverture des écrans, authentification, navigation, chat, bibliothèque, micro, caméra ou console JavaScript restent à tester avec un navigateur cloud connecté.
- Aucun appel IA V14 authentifié n'a été réalisé. Les secrets fournisseur et les conditions réelles de gratuité doivent être vérifiés côté compte ; aucune clé n'est stockée dans le dépôt.
- Le sketch Arduino et les firmwares ESP32 n'ont pas été compilés avec les vraies cartes, versions de cœurs et bibliothèques.
- Aucun essai physique de capteur, moteur, servo, caméra USB ou ESP32 n'a été réalisé.
- Les routes backend d'appairage et de commandes ESP32 existent, mais le panneau actuel ne présente pas encore un parcours complet de gestion distante des appareils.

## Limites techniques et sécurité

- La reconnaissance vocale dépend du navigateur et peut être traitée par son service vocal ; elle n'est pas garantie hors ligne.
- Le microphone et la caméra dépendent des permissions du navigateur et des restrictions de l'appareil administré.
- Les mouvements STEP/DIR sont bornés à 400 pas, mais restent bloquants, sans accélération, fin de course ou retour de position.
- Le STOP logiciel ne remplace jamais un arrêt d'urgence physique indépendant.
- Ne pas connecter de moteur directement à une broche GPIO ; utiliser un driver et une alimentation adaptés.
- Le stockage local est séparé par compte pour les nouvelles sessions. Les anciens éléments de stockage local issus de la version précédente ne sont pas automatiquement réinjectés dans les espaces créés après déconnexion.

## Avertissements Supabase à traiter

Le contrôle Supabase signale encore des avertissements existants :
- protection contre les mots de passe compromis désactivée ;
- optimisation de plusieurs politiques RLS utilisant `auth.uid()` sans `select` ;
- cinq fonctions historiques `SECURITY DEFINER` appelables par des utilisateurs authentifiés.

Aucun problème critique n'a été retourné par le contrôle critique, mais ces avertissements ne sont pas considérés comme corrigés.
