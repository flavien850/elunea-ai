# Catalogue IA gratuites — Elunea

Elunea utilise une politique « gratuit d'abord » : les routes payantes restent désactivées tant que leur configuration serveur et leur confirmation de facturation ne sont pas présentes.

## Sources dynamiques

- OpenRouter expose un catalogue public de modèles. Le radar V38 filtre strictement les variantes dont l'identifiant se termine par `:free`, avec prix d'entrée et de sortie égaux à zéro et sortie texte.
- La route `openrouter/free` choisit un modèle gratuit compatible à chaque appel ; le modèle précis peut changer au fil du temps.
- AI Horde est un réseau communautaire sans clé obligatoire en mode anonyme ; la disponibilité et la priorité dépendent des workers volontaires.
- Groq, Gemini, Cloudflare Workers AI, NVIDIA et les autres fournisseurs doivent rester explicitement configurés et confirmés côté serveur. Un essai, un crédit ponctuel ou un modèle open-weight ne signifie pas API gratuite illimitée.

## Limites et confidentialité

Les fournisseurs imposent leurs propres quotas, politiques de conservation et conditions. Ne transmets pas de données sensibles à un service gratuit sans avoir vérifié ses conditions. Le radar n'envoie aucun prompt et ne fait que lire le catalogue public OpenRouter.

## Vérification

Le radar n'ajoute pas automatiquement une clé API et ne modifie aucun secret Supabase. Il informe sur les modèles publics disponibles ; l'exécution dans Elunea dépend du fournisseur réellement activé côté serveur.
