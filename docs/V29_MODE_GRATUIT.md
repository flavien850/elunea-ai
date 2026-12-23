# Elunea V29 — mode gratuit strict

## Objectif

V29 privilégie les fournisseurs disposant d'une route sans facturation explicitement configurée. Le mode gratuit est appliqué côté Edge Function : l'interface seule ne peut pas le désactiver.

## Fournisseurs autorisés dans le routage IA

- OpenRouter Free (OPENROUTER_API_KEY, modèle forcé à openrouter/free)
- Groq (GROQ_API_KEY, GROQ_FREE_MODEL, GROQ_FREE_CONFIRMED=true)
- Gemini Free Tier (GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FREE_CONFIRMED=true)
- Cohere Trial (COHERE_API_KEY, COHERE_MODEL, COHERE_FREE_CONFIRMED=true)
- SambaNova Free (SAMBANOVA_API_KEY, SAMBANOVA_MODEL, SAMBANOVA_FREE_CONFIRMED=true)
- Cloudflare Workers AI Free (CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_MODEL, CLOUDFLARE_FREE_CONFIRMED=true)
- NVIDIA NIM uniquement si la route et le modèle du compte sont confirmés sans facturation (NVIDIA_FREE_CONFIRMED=true)
- AI Horde (réseau communautaire, sans clé obligatoire)

La liste d'autorisation est centralisée dans FREE_PROVIDER_IDS. Le routage automatique, les choix manuels, les analyses multi-modèles, les équipes et les débats passent tous par cette liste. Un fournisseur payant déjà configuré dans Supabase reste bloqué.

## Générations payantes bloquées

Les actions de création Runway, Meshy, fal.ai, Replicate, Tripo et les appels ElevenLabs TTS/STT sont refusés par la passerelle. Les voix navigateur restent disponibles sans clé. Cartesia n'est accessible que si le compte gratuit est explicitement confirmé par CARTESIA_FREE_TIER_CONFIRMED=true et le compte propriétaire autorisé.

L'analyse de fichiers par Gemini n'est disponible que si GEMINI_MULTIMODAL_CONFIRMED=true a été défini après vérification de l'éligibilité du modèle et du quota.

## Routage par tâche

- Code : NVIDIA, Groq, SambaNova, OpenRouter Free, Gemini, Cloudflare, Cohere, AI Horde.
- Rédaction : Gemini, Cohere, OpenRouter Free, Groq, SambaNova, NVIDIA, Cloudflare, AI Horde.
- Recherche : Gemini, OpenRouter Free, Cloudflare, Groq, SambaNova, Cohere, NVIDIA, AI Horde.
- Vision : NVIDIA, Gemini multimodal si confirmé, AI Horde.
- Général : OpenRouter Free, NVIDIA, Groq, Gemini, Cloudflare, SambaNova, Cohere, AI Horde.

Le routage tente les moteurs configurés dans cet ordre et peut basculer en cas d'erreur. Les quotas locaux Elunea restent appliqués en plus des quotas des fournisseurs.

## Vérifications avant déploiement

1. Confirmer que chaque secret gratuit correspond à un compte sans facturation activée ou à une offre gratuite explicite.
2. Appeler l'action providers et vérifier freeOnlyEnforced=true et paidRoutesBlocked=true.
3. Tester un chat, une demande de code, une rédaction, une analyse et une équipe multi-agents.
4. Vérifier qu'un fournisseur payant sélectionné manuellement est refusé.
5. Vérifier que les actions de création payantes (Runway, Meshy, fal.ai, Replicate, Tripo, ElevenLabs) sont refusées avant tout appel externe.
6. Déployer seulement après validation des tests et contrôle des secrets Supabase.

## Déploiement

Cette modification est préparée sur la branche v29/free-only-routing-refresh. Elle n'a pas été déployée sur la fonction Supabase active et n'a pas été fusionnée dans main.
