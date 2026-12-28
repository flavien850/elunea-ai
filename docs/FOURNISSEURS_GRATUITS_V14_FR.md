# Fournisseurs IA — mode strictement gratuit Elunea V90

La passerelle n'autorise que ces six sources : **OpenRouter Free, AI Horde, Gemini Free Tier, Groq Free, Cloudflare Workers AI Free et Cohere Trial**. Toutes les autres routes de génération restent bloquées, même si d'anciens secrets sont encore présents dans Supabase.

## Secrets à configurer

| Fournisseur | Secrets nécessaires | Utilisation |
|---|---|---|
| OpenRouter Free | `OPENROUTER_API_KEY` | Chat et catalogue dynamique de modèles `:free` vérifiés à 0 $. |
| AI Horde | Aucun | Chat et images par workers bénévoles. |
| Gemini Free Tier | `GEMINI_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_FREE_CONFIRMED`, `GEMINI_NO_BILLING_ACCOUNT_CONFIRMED` | Chat texte ; projet AI Studio sans compte Cloud Billing. |
| Gemini multimodal | `GEMINI_MULTIMODAL_CONFIRMED` en plus | Vision, PDF et vidéo, seulement si le modèle choisi prend réellement en charge ces contenus. |
| Gemini audio | `GEMINI_FREE_AUDIO_CONFIRMED` en plus | Transcription dédiée Gemini Transcribe 1, projet et endpoint Free Tier confirmés. |
| Groq Free | `GROQ_API_KEY`, `GROQ_FREE_MODEL`, `GROQ_FREE_PLAN_CONFIRMED`, `GROQ_NO_PAYMENT_METHOD_CONFIRMED` | Chat/code texte ; le modèle exact est revérifié auprès du compte avant un appel. |
| Cloudflare Workers Free | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_MODEL`, `CLOUDFLARE_WORKERS_FREE_CONFIRMED`, `CLOUDFLARE_NO_BILLING_LINKED_CONFIRMED` | Chat texte sous l’allocation Free de 10 000 Neurons/jour ; pas de Workers Paid ni de modèle exigeant la facturation. |
| Cohere Trial | `COHERE_API_KEY`, `COHERE_CHAT_MODEL`, `COHERE_TRIAL_KEY_CONFIRMED`, `COHERE_NO_PAYMENT_METHOD_CONFIRMED` | Chat texte uniquement, avec clé Trial et quota d’essai ; les clés Production sont exclues. |

**Attention :** Elunea ne vérifie pas les paramètres de facturation du compte Google, Groq ou Cloudflare. Les drapeaux de confirmation sont des attestations explicites du propriétaire. Ne les définis pas si une carte, une facturation cloud ou un plan payant est actif. Aucune clé ne doit être partagée dans la page Elunea ou dans le dépôt Git.

## Règles d’exécution

- La liste blanche du serveur est la barrière de sécurité : OpenAI, Claude, Mistral, DeepSeek, Grok, NVIDIA, Cerebras, SambaNova, Hugging Face, Perplexity, Runway, Meshy, ElevenLabs, Cartesia, fal.ai, Replicate, Tripo et les routes Premium ne peuvent pas être appelés.
- OpenRouter est limité aux routes `openrouter/free` et aux variantes `:free` dont les prix entrée/sortie et requête sont vérifiés à zéro par le serveur. Aucun fallback payant ni plugin facturé n’est demandé.
- AI Horde utilise le réseau bénévole anonyme ; sa priorité et ses files d’attente peuvent être faibles.
- Gemini, Groq, Cloudflare et Cohere ne sont pas activés tant que tous les secrets et attestations qui leur correspondent sont présents.
- Une limite interne Elunea protège les requêtes. Elle n’est pas une garantie contractuelle des conditions du fournisseur.
- Si une route est épuisée, retirée ou invalide, Elunea essaie une autre route de la liste blanche ou renvoie une indisponibilité. Elle ne dépense pas de crédits et ne choisit pas de modèle payant.

## Liens et tarifs officiels

- [OpenRouter](https://openrouter.ai/settings/keys) · [modèles gratuits](https://openrouter.ai/models?max_price=0)
- [AI Horde](https://aihorde.net)
- [Google AI Studio](https://aistudio.google.com/app/apikey) · [tarifs API Gemini](https://ai.google.dev/gemini-api/docs/pricing)
- [Groq](https://console.groq.com/keys) · [limites](https://console.groq.com/docs/rate-limits)
- [Cloudflare Workers AI](https://dash.cloudflare.com/?to=/:account/workers/ai) · [tarifs](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [Cohere](https://dashboard.cohere.com/api-keys) · [tarifs](https://cohere.com/pricing)

Puter n’est pas proposé comme route gratuite Elunea : son modèle User-Pays peut consommer des crédits achetés du compte personnel. SambaNova est exclu car son parcours Free nécessite un moyen de paiement et l’achat de crédits. Hugging Face Inference n’inclut pas de crédits d’inférence pour le niveau gratuit standard.
