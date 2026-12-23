# Elunea V29 — Ollama local et outils spécialisés

## Ollama Local

Ollama Local permet d'exécuter un modèle téléchargé sur ton propre ordinateur, sans compte fournisseur ni clé API cloud. Cette intégration V29 utilise l'API locale d'Ollama :

- Détection des modèles via `GET http://127.0.0.1:11434/api/tags`.
- Conversation via `POST http://127.0.0.1:11434/api/chat` avec `stream:false`.
- Sélection du modèle dans les options du chat.
- Chat, analyse structurée, équipe de spécialistes et débats ping-pong.
- Aucun appel à la passerelle IA distante quand Ollama Local est choisi manuellement.

### Installation et activation

1. Installe Ollama depuis https://ollama.com/download.
2. Lance Ollama sur l'ordinateur qui ouvre Elunea.
3. Télécharge un modèle adapté à la mémoire et au processeur/GPU de l'ordinateur, par exemple avec `ollama pull gemma4:4b` si cette variante est proposée dans ton catalogue local, ou choisis un autre modèle léger disponible.
4. Configure l'origine web autorisée pour le site Elunea : `OLLAMA_ORIGINS=https://flavien850.github.io`.
5. Redémarre Ollama pour appliquer la variable d'environnement.
6. Dans Elunea > Chat > Options du chat, clique sur « Actualiser Ollama », choisis un modèle, puis sélectionne « Ollama Local · cet appareil ».
7. Lance une requête simple, puis un test d'équipe et un débat court.

Documentation officielle : https://docs.ollama.com/api/introduction, https://docs.ollama.com/api/openai-compatibility et https://docs.ollama.com/faq.

### Sécurité et limites

- Garde l'API Ollama liée à `127.0.0.1`. Ne l'expose pas sur `0.0.0.0` ou sur Internet.
- Autorise uniquement l'origine GitHub Pages d'Elunea via `OLLAMA_ORIGINS`, pas un joker global.
- Le navigateur peut demander une autorisation d'accès au réseau local selon sa version et sa politique de sécurité.
- Les images, PDF, audio et vidéo ne sont pas encore pris en charge par ce connecteur local V29 ; les fonctions multimodales utilisent les fournisseurs gratuits configurés, sous réserve de leurs limites.
- La collaboration locale simule plusieurs rôles avec le modèle local sélectionné ; elle n'utilise pas plusieurs modèles distincts simultanément.
- L'inférence est locale, mais la connexion Elunea reste nécessaire pour les fonctions liées au compte. Les conversations de l'espace de travail peuvent toujours être synchronisées avec Supabase selon les réglages de l'application : cela n'est pas un mode de confidentialité/hors-ligne complet.
- La licence de chaque modèle téléchargé doit être vérifiée séparément, notamment pour un usage commercial.

## Outils spécialisés — distincts des fournisseurs de modèles

Elunea distingue les moteurs de génération et les connecteurs d'outils. Les connecteurs suivants sont référencés dans le Centre des IA comme intégrations à développer séparément ; aucune clé secrète n'est demandée dans l'interface publique.

### TinyFish — recherche et automatisation web

TinyFish est un outil pour rechercher des pages publiques et, avec l'Agent/Browser, exécuter des workflows web autorisés. Ce n'est pas un modèle de langage. L'API REST requiert une clé `X-API-Key` conservée uniquement côté serveur. Search/Fetch peuvent être gratuits dans l'allocation quotidienne Hobby ; l'Agent/Browser est facturé au step/à la minute et utilise un wallet. L'intégration doit rester désactivée par défaut, avec quota journalier, compteur de coûts, domaine autorisé et confirmation explicite avant les actions web qui modifient des données.

Docs : https://docs.tinyfish.ai/authentication, https://docs.tinyfish.ai/mcp-integration et https://docs.tinyfish.ai/account-billing/limits.

### GitHub — dépôt, issues et pull requests

GitHub permet aux agents Forge/Sentinel de lire un dépôt, proposer des diffs, créer des branches et ouvrir des pull requests. Pour l'intégration à Elunea, créer une GitHub App ou utiliser un token finement limité, conservé exclusivement côté serveur. Démarrer en lecture seule ; exiger une approbation par action avant de créer/modifier un fichier, pousser un commit, fusionner une PR ou lancer un workflow. Le connecteur GitHub disponible dans ChatGPT ne transfère pas ses identifiants à l'application Elunea.

Docs : https://docs.github.com/en/rest et https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api.

### Supabase — backend Elunea existant

Supabase est déjà utilisé par Elunea pour Auth, Postgres, Storage et les Edge Functions. Il ne faut pas l'ajouter comme fournisseur de génération de texte. Les clés `sb_secret_*`/service role doivent rester côté serveur ; le navigateur ne reçoit que la clé publishable. Les actions d'administration de données doivent passer par des fonctions contrôlées, protégées par JWT et par des règles d'autorisation.

Docs : https://supabase.com/docs/guides/functions et https://supabase.com/docs/guides/getting-started/api-keys.

### Elunea AI Admin & QA — assurance qualité

Elunea AI Admin & QA est un protocole de tests et d'audit autorisé, pas un fournisseur de modèles ni une API indépendante. Il sert à vérifier les parcours de connexion, Chat, équipes, Studio, Centre des IA, paramètres et protections de coûts. Les tests de navigation doivent rester sans écritures ; les tests authentifiés utilisent le compte de test autorisé et ne stockent jamais de mot de passe dans le dépôt.

## État de cette livraison

- La route locale Ollama est ajoutée au front-end et aux options du chat sur la branche V29.
- La passerelle V29 applique une liste d'autorisation des fournisseurs IA gratuits et bloque les actions de génération facturantes.
- Les intégrations TinyFish et GitHub sont documentées comme connecteurs futurs, non activés. Supabase reste le backend actuel ; Elunea AI Admin & QA est le protocole de validation.
- Aucun secret, token, compte fournisseur ou moyen de paiement n'a été ajouté au dépôt.
- Aucun déploiement Supabase ou publication GitHub Pages n'a été effectué par ce changement.
