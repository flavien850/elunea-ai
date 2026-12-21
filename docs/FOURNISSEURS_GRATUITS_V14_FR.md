# Politique des fournisseurs IA V14

Le chat peut choisir automatiquement parmi les fournisseurs configurés ou utiliser un fournisseur imposé manuellement.

Connecteurs câblés dans la passerelle :
- NVIDIA NIM, via NVIDIA_API_KEY et NVIDIA_FREE_CONFIRMED=true. Il reste désactivé sans confirmation explicite de l'absence de paiement ; l'API key seule ne suffit pas.
- Cloudflare Workers AI, via jeton, Account ID, modèle et confirmation de gratuité.
- OpenRouter, fixé au routeur openrouter/free.
- Groq, SambaNova, Gemini et Cohere, uniquement avec leurs secrets, modèle et confirmation manuelle de l'offre sans paiement.

Le serveur n'inclut aucune route OpenAI ou Anthropic facturée. Aucun secret fournisseur n'est inclus dans le front-end.

Les plafonds Elunea sont des limites internes de protection. Ils ne constituent pas une garantie de gratuité contractuelle du fournisseur. Vérifie les conditions et le tableau de bord de chaque compte avant de configurer son secret. N'ajoute aucun moyen de paiement et ne passe pas à un plan payant.

Le mode automatique tente les fournisseurs configurés dans une priorité fixe. Le mode manuel utilise uniquement le choix sélectionné. Les demandes avec image sont limitées au fournisseur NVIDIA dans cette configuration.
