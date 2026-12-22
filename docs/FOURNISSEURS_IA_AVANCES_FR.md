# Fournisseurs IA avancés — Elunea

## Connecteurs disponibles

Elunea possède les connecteurs suivants dans sa passerelle serveur :

| Fournisseur | Protocole | Usage principal |
|---|---|---|
| OpenAI | Chat Completions | Modèles GPT, code, multimodal selon modèle |
| Anthropic Claude | Messages API native | Rédaction, analyse et code |
| Mistral AI | OpenAI-compatible | Modèles européens, texte et vision selon modèle |
| DeepSeek | OpenAI-compatible | Raisonnement et programmation |
| xAI Grok | OpenAI-compatible | Chat, raisonnement et vision selon modèle |
| Cerebras Inference | OpenAI-compatible | Inférence à faible latence |
| Fireworks AI | OpenAI-compatible | Modèles open-weight hébergés |
| Together AI | OpenAI-compatible | Catalogue de modèles ouverts |
| DeepInfra | OpenAI-compatible | Catalogue étendu de modèles open-weight |
| Perplexity | Orchestrator Chat Completions | Recherche et réponses orientées sources |

Le modèle est volontairement configurable : les identifiants changent, sont retirés ou sont réservés selon le compte et le fournisseur. Elunea ne prétend donc pas qu'un nom de modèle particulier reste disponible en permanence.

## Configuration sécurisée

Les clés ne doivent jamais être saisies dans le code HTML/JavaScript, ajoutées à Git ou envoyées dans une conversation. Elles doivent être enregistrées dans **Supabase → Edge Functions → Secrets** pour le projet Elunea.

Pour chaque fournisseur, ajouter les trois secrets indiqués ci-dessous. Le nom du modèle doit être un identifiant exact disponible dans le compte du fournisseur. Le troisième secret est un verrou de facturation : ne le définir à `true` que si le propriétaire accepte les frais éventuels.

| Fournisseur | Secrets |
|---|---|
| OpenAI | `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BILLING_CONFIRMED=true` |
| Anthropic | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_BILLING_CONFIRMED=true` |
| Mistral | `MISTRAL_API_KEY`, `MISTRAL_MODEL`, `MISTRAL_BILLING_CONFIRMED=true` |
| DeepSeek | `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`, `DEEPSEEK_BILLING_CONFIRMED=true` |
| xAI | `XAI_API_KEY`, `XAI_MODEL`, `XAI_BILLING_CONFIRMED=true` |
| Cerebras | `CEREBRAS_API_KEY`, `CEREBRAS_MODEL`, `CEREBRAS_BILLING_CONFIRMED=true` |
| Fireworks | `FIREWORKS_API_KEY`, `FIREWORKS_MODEL`, `FIREWORKS_BILLING_CONFIRMED=true` |
| Together AI | `TOGETHER_API_KEY`, `TOGETHER_MODEL`, `TOGETHER_BILLING_CONFIRMED=true` |
| DeepInfra | `DEEPINFRA_API_KEY`, `DEEPINFRA_MODEL`, `DEEPINFRA_BILLING_CONFIRMED=true` |
| Perplexity | `PERPLEXITY_API_KEY`, `PERPLEXITY_MODEL`, `PERPLEXITY_BILLING_CONFIRMED=true` |

Ne pas ajouter les secrets de facturation si l'objectif est de rester en gratuit. L'absence du drapeau empêche le chargement de la configuration du fournisseur.

## Migration de quotas requise

Avant de tester les nouveaux connecteurs, appliquer dans le SQL Editor Supabase le fichier :

`supabase/migrations/20261222_elunea_advanced_ai_provider_quotas.sql`

Cette migration étend la liste blanche de la fonction de quota existante. Elle ne modifie pas les tables ni les données déjà présentes. Tant qu'elle n'est pas appliquée, les nouveaux fournisseurs seront visibles comme intégrés mais les appels seront refusés par le compteur de sécurité.

## Limites et garanties

- Les secrets restent côté serveur dans Supabase.
- Les nouveaux fournisseurs ne sont pas automatiquement activés.
- Chaque nouveau fournisseur est limité par un quota Elunea de 10 appels par utilisateur et par jour, avec un plafond global de 20 appels par jour pour cet identifiant.
- Ces limites sont des garde-fous de volume, pas des plafonds de dépense en euros. Un seul appel peut avoir un coût variable selon le modèle, le contexte et les jetons générés.
- Le routage vision reste limité aux adaptateurs déjà vérifiés dans la passerelle. Le fait qu'un fournisseur soit catalogué ne signifie pas que tous ses modèles acceptent images, fichiers, audio ou vidéo.
- Le connecteur Claude utilise l'API Messages native. Les autres connecteurs ajoutés utilisent leur endpoint de chat compatible OpenAI.
- Aucun test de compte fournisseur ne peut être considéré réussi avant l'ajout de secrets valides et un test réel depuis le Centre des IA.

## Documentation officielle

- OpenAI : https://developers.openai.com/api/reference/chat-completions/overview/
- Anthropic : https://docs.anthropic.com/en/api/messages
- Mistral : https://docs.mistral.ai/api/endpoint/chat
- DeepSeek : https://api-docs.deepseek.com/api/create-chat-completion
- xAI : https://docs.x.ai/developers/rest-api-reference/inference/chat-completions
- Cerebras : https://inference-docs.cerebras.ai/api-reference/chat-completions
- Fireworks : https://docs.fireworks.ai/
- Together AI : https://docs.together.ai/reference/chat-completions
- DeepInfra : https://docs.deepinfra.com/chat/overview
- Perplexity : https://docs.perplexity.ai/api-reference/gateway-chat-completions-post
