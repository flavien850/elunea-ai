# Catalogue IA gratuites — Elunea

Elunea applique une politique « gratuit d’abord ». Certains fournisseurs utilisent une API hébergée avec quotas gratuits ; d’autres utilisent un compte personnel avec allocation mensuelle. Aucun n’est gratuit et illimité par défaut.

## Fournisseurs API déjà pris en charge

- **OpenRouter Free** : route `openrouter/free` et modèles gratuits dynamiques. Aucun fallback vers un modèle payant dans Elunea.
- **Google Gemini** : Free Tier disponible sur certains modèles ; limites selon modèle et compte. Le niveau gratuit peut autoriser l’utilisation du contenu pour améliorer les produits Google.
- **Groq** : Free Developer ; plafonds variables par modèle et organisation.
- **Cloudflare Workers AI** : 10 000 Neurons gratuits par jour avec Workers Free ; l’usage au-delà de l’allocation peut devenir payant.
- **SambaNova Cloud** : accès Free Tier / Preview selon l’éligibilité du compte et les modèles publiés.
- **Cohere Trial** : essai limité ; l’endpoint Chat a une limite documentée de 20 appels par minute. Les clés Production sont facturées.
- **AI Horde** : réseau communautaire anonyme sans clé obligatoire ; disponibilité et délai dépendent des workers bénévoles.

## Fournisseur supplémentaire avec compte personnel

- **Puter** : accès à plus de 500 modèles via Puter.js, sans clé API à installer dans Elunea. Chaque utilisateur connecte son propre compte Puter. Une allocation gratuite mensuelle est fournie au départ ; elle est partagée avec les autres usages du compte et n'est pas une garantie de gratuité pour chaque modèle. Lorsque celle-ci est épuisée, Puter propose à l’utilisateur de passer à une offre payante. Elunea ne reçoit aucune clé et n’active aucun paiement. Le choix du fournisseur Puter est explicite et limité au mode de chat individuel. Les messages sont envoyés directement à Puter.

## Services non ajoutés comme « gratuits permanents »

- **GitHub Models** : le service a été retiré le 30 juillet 2026 ; il ne constitue plus une API disponible à intégrer.
- **Cerebras** : le crédit d’essai de 5 $ expire après 30 jours et nécessite un moyen de paiement vérifié ; ce n’est pas un quota gratuit permanent.
- **Mistral API** : le mode Free n’inclut pas d’utilisation de l’API ; les appels API demandent un plan ou des crédits.

Les identifiants de modèles, quotas et conditions peuvent changer. Vérifie l’offre gratuite dans ton compte avant de renseigner un secret `*_FREE_CONFIRMED=true`.

## Installation dans Elunea

Le Centre des IA inclut les liens officiels et les secrets à enregistrer uniquement dans Supabase → Edge Functions → Secrets pour les fournisseurs API. Puter utilise au contraire sa propre connexion personnelle dans le Centre des IA, sans secret Supabase.

Liens officiels :
- [OpenRouter](https://openrouter.ai/settings/keys)
- [Gemini AI Studio](https://aistudio.google.com/app/apikey)
- [Groq](https://console.groq.com/keys)
- [Cloudflare Workers AI](https://dash.cloudflare.com/?to=/:account/workers/ai)
- [SambaNova Cloud](https://cloud.sambanova.ai)
- [Cohere](https://dashboard.cohere.com/api-keys)
- [AI Horde](https://aihorde.net)
- [Puter](https://puter.com)

Après connexion, actualise les statuts et teste le fournisseur. Un fournisseur configuré n’est pas considéré comme fonctionnel tant que son test n’a pas réussi.

## Sécurité et confidentialité

- Ne colle jamais de clé API dans la page Elunea, dans le code source, GitHub ou une conversation.
- N’ajoute aucun drapeau `*_BILLING_CONFIRMED=true` si l’objectif est de rester en gratuit.
- Les quotas Elunea comptent les requêtes ; ils ne constituent pas une limite de dépense en euros.
- N’envoie pas de données sensibles sans avoir vérifié les politiques de conservation et d’utilisation du fournisseur.
- Le radar V38 lit le catalogue public OpenRouter : il ne lance aucun appel de génération et n’active aucun modèle automatiquement.
