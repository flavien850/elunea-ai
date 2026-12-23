# Catalogue IA gratuites — Elunea

Elunea applique une politique « gratuit d’abord ». Les connecteurs déjà pris en charge dans la passerelle ne deviennent actifs qu’après une configuration serveur correcte. Une offre d’essai, un crédit ponctuel ou un modèle open-weight ne signifie pas un accès API gratuit illimité.

## Fournisseurs déjà pris en charge

- **OpenRouter Free** : route `openrouter/free` et modèles gratuits dynamiques. Aucun fallback vers un modèle payant dans Elunea.
- **Google Gemini** : Free Tier disponible sur certains modèles ; limites selon modèle et compte. Le niveau gratuit peut autoriser l’utilisation du contenu pour améliorer les produits Google.
- **Groq** : Free Developer ; plafonds variables par modèle et organisation.
- **Cloudflare Workers AI** : 10 000 Neurons gratuits par jour avec Workers Free ; l’usage au-delà de l’allocation peut devenir payant.
- **SambaNova Cloud** : accès Free Tier / Preview selon l’éligibilité du compte et les modèles publiés.
- **Cohere Trial** : essai limité ; l’endpoint Chat a une limite documentée de 20 appels par minute. Les clés Production sont facturées.
- **AI Horde** : réseau communautaire anonyme sans clé obligatoire ; disponibilité et délai dépendent des workers bénévoles.

Les identifiants de modèles et les conditions peuvent changer. Vérifie l’offre gratuite dans ton compte avant de renseigner le secret `*_FREE_CONFIRMED=true`.

## Installation dans Elunea

Le Centre des IA inclut l’assistant V40 avec les liens officiels de création de clés et les noms exacts des secrets requis. Les secrets doivent être ajoutés uniquement dans Supabase → Edge Functions → Secrets :

- [OpenRouter](https://openrouter.ai/settings/keys)
- [Gemini AI Studio](https://aistudio.google.com/app/apikey)
- [Groq](https://console.groq.com/keys)
- [Cloudflare Workers AI](https://dash.cloudflare.com/?to=/:account/workers/ai)
- [SambaNova Cloud](https://cloud.sambanova.ai)
- [Cohere](https://dashboard.cohere.com/api-keys)
- [AI Horde](https://aihorde.net) (aucune clé requise)

Après l’ajout des secrets, actualise les statuts dans Elunea puis lance le test du fournisseur. Un fournisseur configuré n’est pas considéré comme fonctionnel tant que son test n’a pas réussi.

## Sécurité et confidentialité

- Ne colle jamais de clé API dans la page Elunea, dans le code source, GitHub ou une conversation.
- N’ajoute aucun drapeau `*_BILLING_CONFIRMED=true` si l’objectif est de rester en gratuit.
- Les quotas Elunea comptent les requêtes ; ils ne constituent pas une limite de dépense en euros.
- N’envoie pas de données sensibles sans avoir vérifié les politiques de conservation et d’utilisation du fournisseur.
- Le radar V38 lit le catalogue public OpenRouter : il ne lance aucun appel de génération et n’active aucun modèle automatiquement.
