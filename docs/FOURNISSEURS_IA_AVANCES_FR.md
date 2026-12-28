# Connecteurs IA historiques — bloqués dans le mode zéro dépense

Ce document décrit des intégrations historiques présentes dans le dépôt Elunea. Elles ne constituent **pas** des fournisseurs gratuits disponibles dans la passerelle V90.

## Routes autorisées

Voir [IA gratuites Elunea](./IA_GRATUITES_ELUNEA.md) pour les six sources actuellement autorisées : OpenRouter Free, AI Horde, Gemini Free Tier, Groq Free, Cloudflare Workers AI Free et Cohere Trial.

## Routes historiques bloquées

Les anciennes intégrations OpenAI, Anthropic Claude, Mistral, DeepSeek, xAI, NVIDIA NIM, Cerebras, Fireworks, Together AI, DeepInfra, Perplexity, OpenRouter Premium, Hugging Face Inference et Novita ne font pas partie de la liste blanche. Le serveur les refuse même si leurs clés sont encore enregistrées.

Les intégrations multimédias historiques Runway, Meshy, ElevenLabs, Cartesia, fal.ai, Replicate et Tripo sont également bloquées. Elles peuvent consommer crédits ou facturer par requête, caractère, minute ou tâche. La vidéo et la génération 3D en ligne ne sont donc pas annoncées comme gratuites.

## Raison de ce verrouillage

- Un modèle open source n’implique pas que son hébergement API soit gratuit.
- Un crédit de bienvenue, un essai ponctuel ou une allocation promotionnelle n’est pas une offre durable à coût nul.
- Une clé API peut être associée à un compte avec paiement activé.
- Une sélection « gratuit » dans l’interface n’est pas une protection suffisante : la liste blanche et les validations de prix se trouvent côté serveur.

Ne renseigne aucun secret `*_BILLING_CONFIRMED=true` et ne réactive pas ces routes pour atteindre un quota. En cas d’indisponibilité gratuite, Elunea doit afficher l’état et attendre le rétablissement du quota.

Les anciennes spécifications techniques restent dans l’historique Git pour la traçabilité, pas comme instructions d’activation.
