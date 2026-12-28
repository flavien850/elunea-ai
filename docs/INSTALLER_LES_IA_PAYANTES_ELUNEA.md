# Installer les IA payantes dans Elunea — une par une

## Avant toute clé

Une clé API n'est pas un abonnement au chatbot. Chez OpenAI, la facturation de ChatGPT et celle de la plateforme API sont distinctes : l'API est facturée selon les modèles, jetons et fonctions utilisés. Les éventuels crédits API liés à certaines offres sont un avantage séparé et doivent être visibles dans l'organisation API. Consulte les informations de facturation de ton compte avant toute activation.

**Ne colle jamais une clé ici, dans une conversation, dans GitHub ou dans le code HTML/JavaScript.** Crée une clé dédiée à Elunea et conserve-la uniquement dans Supabase → Edge Functions → Secrets.

## Règles d'activation progressive

Elunea doit activer les fournisseurs payants un par un, jamais en cascade automatique.

1. Choisir un seul fournisseur et un seul modèle.
2. Ouvrir le tableau de bord officiel et vérifier le tarif exact du modèle, l'unité de facturation et la politique de données.
3. Créer une clé dédiée, limitée au projet ou workspace Elunea lorsque le fournisseur le permet.
4. Définir un plafond de dépense sur la clé, le projet ou l'organisation. Désactiver l'auto-recharge et les achats automatiques de crédits.
5. Conserver la clé côté serveur dans Supabase Secrets.
6. Activer uniquement ce fournisseur après avoir défini le budget et les conditions d'utilisation. La préférence « Automatique » doit rester sur les routes gratuites ; un fournisseur payant doit être choisi volontairement.
7. Lancer un seul test explicitement confirmé, vérifier le coût exact dans le tableau de bord du fournisseur et seulement ensuite l'ajouter aux tâches collaboratives.

Le budget interne Elunea est une protection supplémentaire, pas un substitut au plafond côté fournisseur. Certains fournisseurs appliquent leurs plafonds avec un délai ou facturent en fin de cycle. Ne compte donc pas sur le logiciel seul pour empêcher tout dépassement.

## Fournisseurs API texte / raisonnement

| Fournisseur | Portail de clés / compte | Secret à garder dans Supabase |
|---|---|---|
| OpenAI API | [API keys](https://platform.openai.com/api-keys) · [Billing](https://platform.openai.com/settings/organization/billing/overview) | `OPENAI_API_KEY`, `OPENAI_MODEL` |
| Anthropic Claude | [Console](https://console.anthropic.com/settings/keys) · [Pricing](https://www.anthropic.com/pricing#anthropic-api) | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` |
| Mistral AI | [API keys](https://console.mistral.ai/api-keys/) · [Subscriptions](https://console.mistral.ai/billing/) | `MISTRAL_API_KEY`, `MISTRAL_MODEL` |
| DeepSeek | [Platform](https://platform.deepseek.com/api_keys) · [Pricing](https://api-docs.deepseek.com/quick_start/pricing) | `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL` |
| xAI / Grok | [Console](https://console.x.ai/) | `XAI_API_KEY`, `XAI_MODEL` |
| Cerebras | [Cloud Console](https://cloud.cerebras.ai/) · [Billing](https://cloud.cerebras.ai/) | `CEREBRAS_API_KEY`, `CEREBRAS_MODEL` |
| Fireworks AI | [API keys](https://fireworks.ai/account/api-keys) | `FIREWORKS_API_KEY`, `FIREWORKS_MODEL` |
| Together AI | [API keys](https://api.together.ai/settings/api-keys) | `TOGETHER_API_KEY`, `TOGETHER_MODEL` |
| DeepInfra | [Dashboard](https://deepinfra.com/dash/api_keys) | `DEEPINFRA_API_KEY`, `DEEPINFRA_MODEL` |
| Perplexity API | [API settings](https://www.perplexity.ai/account/api) | `PERPLEXITY_API_KEY`, `PERPLEXITY_MODEL` |
| OpenRouter Premium | [API keys](https://openrouter.ai/settings/keys) · [Activity](https://openrouter.ai/activity) | `OPENROUTER_PAID_API_KEY`, `OPENROUTER_PAID_MODEL` |
| Hugging Face Inference | [Access tokens](https://huggingface.co/settings/tokens) · [Billing](https://huggingface.co/settings/billing) | `HF_TOKEN`, `HF_CHAT_MODEL` |
| Novita AI | [Console](https://novita.ai/) | `NOVITA_API_KEY`, `NOVITA_MODEL` |

La possession d'une clé ne signifie pas que son fournisseur est actif dans Elunea. Les routes payantes doivent d'abord recevoir leur adaptateur, leurs limites et leur autorisation dédiés.

## Fournisseurs de médias payants

| Service | Portail | Usage pouvant entraîner un coût |
|---|---|---|
| Runway | [Developer portal](https://dev.runwayml.com/) | Génération image / vidéo / audio selon crédits et API |
| Meshy | [API dashboard](https://www.meshy.ai/) | Génération et tâches de modèles 3D |
| ElevenLabs | [Developer dashboard](https://elevenlabs.io/app/developers) | Synthèse vocale et transcription |
| Cartesia | [Console](https://play.cartesia.ai/) | Synthèse vocale et services audio |
| fal.ai | [Dashboard](https://fal.ai/dashboard/keys) | Modèles image / vidéo / audio / 3D |
| Replicate | [Account](https://replicate.com/account/api-tokens) | Prédictions de modèles hébergés |
| Tripo | [API platform](https://platform.tripo3d.ai/) | Tâches de génération 3D |

Les tâches asynchrones peuvent continuer à consommer des crédits après leur création. Une tâche ne doit pas être relancée automatiquement en cas de timeout sans vérifier son état.

## Vérifications avant le premier appel

- Un plafond de dépense est configuré chez le fournisseur et l'auto-recharge est désactivée.
- Le modèle choisi et ses prix entrée / sortie sont connus.
- Le secret est présent uniquement dans Supabase Secrets.
- Le test est une requête courte et explicitement autorisée.
- Le tableau de bord de facturation confirme le coût du test.
- La route n'est jamais ajoutée au mode Automatique gratuit et aucun fallback payant n'est activé.

## État actuel d'Elunea V90

Le mode zéro dépense autorise actuellement OpenRouter Free, AI Horde, Gemini Free Tier, Groq Free, Cloudflare Workers Free et Cohere Trial sous leurs conditions respectives. Les fournisseurs payants listés dans ce guide restent volontairement désactivés dans cette version. Le Centre des IA permet de préparer l'installation, mais la simple présence d'un secret ne doit jamais activer une route facturée.

Pour commencer l'activation réelle, choisis un fournisseur précis et indique le plafond maximal que tu acceptes par mois. La clé sera ensuite ajoutée dans Supabase directement par toi ; elle ne doit pas être communiquée dans ChatGPT.
