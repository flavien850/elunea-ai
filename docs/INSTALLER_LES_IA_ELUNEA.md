# Installer et connecter les IA dans Elunea — V40

Ce guide connecte des fournisseurs déjà pris en charge par la passerelle Elunea. Il ne télécharge pas les poids des modèles sur ton ordinateur : les réponses sont générées par les API hébergées des fournisseurs.

## Avant de commencer

- Connecte-toi à Elunea avec ton compte.
- Ouvre un compte chez le fournisseur choisi et crée une clé API depuis son site officiel.
- Ne colle jamais la clé dans le navigateur Elunea, le code source, GitHub ou une conversation.
- Ouvre [les secrets des Edge Functions Supabase du projet Elunea](https://supabase.com/dashboard/project/hfosegnpsqdpadtsrdcf/functions/secrets). Enregistre les valeurs uniquement ici.

## Fournisseurs gratuits ou à quota gratuit

| Fournisseur | Situation | Secrets à enregistrer |
|---|---|---|
| OpenRouter Free | Route gratuite dédiée ; aucun fallback payant dans Elunea | `OPENROUTER_API_KEY` |
| Google Gemini | Free Tier sur certains modèles ; limites par modèle | `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FREE_CONFIRMED=true` |
| Groq | Free Developer, limites qui dépendent du modèle et du compte | `GROQ_API_KEY`, `GROQ_FREE_MODEL`, `GROQ_FREE_CONFIRMED=true` |
| Cloudflare Workers AI | Allocation gratuite de 10 000 Neurons/jour sur Workers Free ; au-delà, risque de facturation selon le plan | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_MODEL`, `CLOUDFLARE_FREE_CONFIRMED=true` |
| SambaNova Cloud | Free Tier / Preview selon compte et modèles éligibles | `SAMBANOVA_API_KEY`, `SAMBANOVA_MODEL`, `SAMBANOVA_FREE_CONFIRMED=true` |
| Cohere Trial | Essai limité ; Chat : 20 appels/minute ; Production est facturé | `COHERE_API_KEY`, `COHERE_MODEL`, `COHERE_FREE_CONFIRMED=true` |
| AI Horde | Réseau communautaire gratuit, mode anonyme | Aucun secret nécessaire |

### Liens officiels pour créer les clés

- [OpenRouter](https://openrouter.ai/settings/keys)
- [Google AI Studio / Gemini](https://aistudio.google.com/app/apikey)
- [Groq](https://console.groq.com/keys)
- [Cloudflare Workers AI](https://dash.cloudflare.com/?to=/:account/workers/ai)
- [SambaNova Cloud](https://cloud.sambanova.ai)
- [Cohere](https://dashboard.cohere.com/api-keys)
- [AI Horde](https://aihorde.net)

## Étapes d’installation

1. Dans le tableau ci-dessus, choisis un fournisseur et crée une clé depuis son site officiel.
2. Dans Supabase → Edge Functions → Secrets, ajoute chaque nom requis exactement comme écrit.
3. Pour chaque fournisseur avec le drapeau `*_FREE_CONFIRMED`, définis sa valeur à `true` uniquement après avoir vérifié que ton compte et le modèle choisi sont bien dans l’offre gratuite.
4. Renseigne un identifiant de modèle exact dans les champs `*_MODEL`. Pour Cloudflare, choisis un modèle compatible Workers AI et inclus dans ton plan gratuit.
5. Pour Gemini multimodal uniquement, ajoute `GEMINI_MULTIMODAL_CONFIRMED=true) après avoir vérifié que l’accès vision/fichiers est disponible dans ton niveau de compte.
6. Recharge Elunea, ouvre **Centre des IA**, clique sur **Actualiser les statuts**, puis sur **Tester cette IA** pour le fournisseur connecté.

## Rester en gratuit

- Ne définis aucun secret `*_BILLING_CONFIRMED=true`. Ces drapeaux sont réservés aux services payants et sont distincts des drapeaux `*_FREE_CONFIRMED`.
- OpenRouter utilise la route `openrouter/free` dans Elunea. Le catalogue des modèles gratuits est dynamique et peut changer.
- Les limites Groq, Gemini, SambaNova et AI Horde varient selon le compte, le modèle et la disponibilité.
- Cloudflare Workers AI offre 10 000 Neurons gratuits par jour sur Workers Free ; ne passe pas à Workers Paid si tu veux éviter une facturation.
- Cohere Trial a des limites d’endpoint ; une clé Production n’est pas une clé gratuite.
- Sur Gemini Free Tier, Google indique que les données peuvent être utilisées pour améliorer ses produits ; n’envoie pas de contenu confidentiel sans examiner les conditions.

Les limites Elunea sont des plafonds de requêtes, pas des plafonds monétaires. Vérifie toujours les tarifs, quotas et conditions dans le compte du fournisseur avant activation.

## Ce qui est déjà ajouté dans Elunea

Les connecteurs OpenRouter Free, Gemini, Groq, Cloudflare Workers AI, SambaNova, Cohere et AI Horde sont déjà présents dans la passerelle V39. V40 ajoute un assistant d’installation dans le Centre des IA, les liens d’inscription, la liste des secrets à copier et le parcours de validation. Cela évite de déployer une nouvelle passerelle ou de modifier la base de données simplement pour connecter ces services.

Aucune clé n’est créée, stockée ou transmise automatiquement par l’assistant V40. Les clés restent dans Supabase Secrets.
