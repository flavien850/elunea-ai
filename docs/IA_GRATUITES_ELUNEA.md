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

- **Puter** : catalogue dynamique de modèles via Puter.js, sans clé API dans Elunea. Chaque utilisateur connecte son propre compte. Elunea utilise `puter.ai.listModels()` et ne rend sélectionnables que les variantes `:free` dont les prix d'entrée et de sortie sont explicitement renseignés à zéro. Le solde de l'allocation mensuelle du compte est lu via `puter.auth.getMonthlyUsage()`. Cette allocation est partagée avec les autres usages du compte ; elle ne rend pas les modèles tarifés gratuits. Aucun modèle payant n'est sélectionné automatiquement.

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


## V43 — capacités gratuites supplémentaires

- **Pollinations Classic (images)** : sans clé ni compte, modèle Sana, 768×768, une image toutes les 45 secondes par IP ; le logo Pollinations est intégré au rendu ; disponibilité de service non garantie.
- **AI Horde (images)** : génération communautaire anonyme par workers bénévoles ; file et modèles variables, sans clé obligatoire.
- **Gemini Transcribe 1 (audio)** : route dédiée fixe `gemini-transcribe-1`, dont l’entrée et la sortie audio sont indiquées gratuites dans le tableau de prix Free Tier de Google. Elunea exige les confirmations `GEMINI_FREE_CONFIRMED=true`, `GEMINI_MULTIMODAL_CONFIRMED=true` et `GEMINI_FREE_AUDIO_CONFIRMED=true`, un projet réellement éligible au Free Tier, un quota disponible et un fichier de 5 Mo maximum. Les fichiers passent par Gemini Files puis sont supprimés après la requête ; les données du Free Tier peuvent être utilisées pour améliorer les produits Google. L’audio n’est pas envoyé aux modèles de chat génériques, afin d’éviter leur tarif audio éventuel.

La voix française locale du navigateur reste gratuite. Aucune API de génération vidéo ou 3D en ligne n'est présentée comme gratuitement disponible à long terme ; les connecteurs correspondants restent soumis à crédits/facturation et bloqués par défaut.


Note de tarification : Cloudflare FLUX.2 Klein et Whisper ainsi que Groq Whisper ne sont pas inclus dans les connecteurs gratuits V43. Les documentations fournisseurs affichent des tarifs propres pour ces usages ; ils restent exclus de la sélection gratuite.