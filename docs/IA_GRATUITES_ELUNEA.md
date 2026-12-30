# IA gratuites Elunea — politique zéro dépense (28 décembre 2026)

Elunea est configurée pour ne pas déclencher d’appel d’IA facturé. Le serveur n’autorise que six routes : **OpenRouter Free, AI Horde, Google Gemini Free Tier, Groq Free, Cloudflare Workers AI Free et Cohere Trial**. Les connecteurs doivent être configurés individuellement et attestés sans compte de facturation ou moyen de paiement lié lorsque le fournisseur l’exige.

**Gratuit ne signifie ni illimité, ni permanent, ni toujours disponible.** Les quotas peuvent être épuisés, les modèles retirés et les workers arrêtés. Si une route gratuite ne répond pas, Elunea essaie une autre route gratuite autorisée ou indique l’indisponibilité ; elle ne bascule jamais vers un fournisseur payant.

## Recherche Web gratuite (couche séparée)

Tavily Researcher Free fournit une couche Web distincte des six moteurs de langage. Le plan annonce 1 000 crédits mensuels gratuits sans carte bancaire ; Basic Search coûte 1 crédit et Basic Extract 1 crédit par tranche de 5 URL extraites avec succès. Elunea extrait les deux premières pages disponibles, avec un plafond de 5 200 caractères par page. Les quotas Elunea sont limités à 3 recherches complètes par utilisateur/jour et 5 par projet/jour (6 et 10 opérations API respectivement). Une réponse qui nécessite des références reste suspendue si moins de deux pages ont été extraites ou si la relecture indépendante échoue. Les contenus extraits restent des données externes non fiables. Les liens non extraits sont des pistes à vérifier, pas des sources validées. Les décisions importantes doivent être confrontées à une source officielle. Ne pas activer Pay As You Go ni l'auto-recharge. Les demandes classées à fort impact ne sont pas transmises à Tavily. Voir [le guide d'installation Tavily](RECHERCHE_WEB_ELUNEA.md).

## Fournisseurs autorisés

| Route | Capacités activées par Elunea | Conditions de zéro dépense |
|---|---|---|
| OpenRouter Free | Chat, code, analyse et modèles :free ; vision uniquement si le modèle sélectionné déclare l’entrée image | Secret `OPENROUTER_API_KEY` dans Supabase. Route `openrouter/free` ou modèle `:free` revalidé à 0 $ côté serveur. Aucun modèle payant ni liste de fallback payante. Ne pas acheter de crédits pour augmenter les quotas. |
| AI Horde | Chat et génération d’images | Aucun secret ni carte. Réseau communautaire de workers bénévoles ; file d’attente, priorité anonyme et modèles variables. |
| Google Gemini Free Tier | Chat texte ; vision/PDF/vidéo si le modèle et le compte le permettent ; transcription audio via Gemini Transcribe 1 | Projet AI Studio réellement éligible au Free Tier, sans compte Cloud Billing lié. Secret `GEMINI_API_KEY`, modèle `GEMINI_CHAT_MODEL`, `GEMINI_FREE_CONFIRMED=true`, `GEMINI_NO_BILLING_ACCOUNT_CONFIRMED=true`. Pour les médias : `GEMINI_MULTIMODAL_CONFIRMED=true`. Pour l’audio : `GEMINI_FREE_AUDIO_CONFIRMED=true` en plus. Le contenu envoyé au niveau gratuit peut être utilisé pour améliorer les produits Google ; ne transmets pas de données confidentielles. |
| Groq Free | Chat et code texte ; pas de transcription Whisper payante | Clé et modèle du plan Free uniquement : `GROQ_API_KEY`, `GROQ_FREE_MODEL`, `GROQ_FREE_PLAN_CONFIRMED=true`, `GROQ_NO_PAYMENT_METHOD_CONFIRMED=true`. Aucun passage au plan Developer et aucune carte enregistrée. Les limites varient selon le modèle et le compte. |
| Cloudflare Workers AI Free | Chat texte via endpoint compatible OpenAI ; pas de génération vidéo/image/3D | Workers Free avec allocation de 10 000 Neurons par jour, sans compte de facturation lié. Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_MODEL`, `CLOUDFLARE_WORKERS_FREE_CONFIRMED=true`, `CLOUDFLARE_NO_BILLING_LINKED_CONFIRMED=true`. Les modèles connus comme nécessitant une facturation sont refusés. Sans facturation liée, dépasser le quota gratuit doit faire échouer la requête, pas la convertir en achat. |
| Cohere Trial | Chat texte uniquement | Clé Trial, jamais Production : `COHERE_API_KEY`, `COHERE_CHAT_MODEL`, `COHERE_TRIAL_KEY_CONFIRMED=true`. Quota et fréquence limités par le fournisseur ; l’offre Trial est un essai, pas une capacité illimitée ou garantie à long terme. |

Les fournisseurs réellement configurés sont ceux que la passerelle signale dans le Centre des IA. « Configuré » signifie que les secrets et confirmations attendus sont présents ; cela ne prouve pas qu’une génération vient de réussir. Le bouton de test permet de vérifier volontairement la route. Le catalogue est actualisé à la demande.

## Fournisseurs exclus du mode zéro dépense

- **Puter** : désactivé dans le chat. Son modèle User-Pays peut utiliser les crédits achetés du compte personnel quand l’allocation gratuite est épuisée.
- **SambaNova Cloud** : exclu ; le parcours Free actuellement annoncé demande un moyen de paiement et l’achat de crédits.
- **Hugging Face Inference Providers** : aucun crédit d’inférence inclus pour un compte Free standard.
- **NVIDIA NIM, OpenAI, Anthropic, Mistral, DeepSeek, xAI, Cerebras, Fireworks, Together AI, DeepInfra, Perplexity, OpenRouter Premium et Novita** : non autorisés dans le routage zéro dépense.
- **Runway, Meshy, ElevenLabs, Cartesia, fal.ai, Replicate et Tripo** : leurs tâches/API peuvent consommer crédits ou facturer ; génération vidéo/3D et voix fournisseur sont bloquées.
- Les fonctionnalités de recherche qui exigent un service payant (par exemple des options de grounding ou d’API web facturées) ne sont pas activées comme route gratuite.

Les entrées historiques ou les clés de ces services ne permettent pas de contourner la liste blanche du serveur.

## Capacités médias gratuites

- **Images** : AI Horde est le moteur communautaire principal ; ses workers et files d’attente ne sont pas garantis. La route Pollinations Classic peut apparaître dans les anciens écrans, mais elle reste un service tiers sans garantie de disponibilité ; ne la présente pas comme illimitée.
- **PDF, images et vidéo** : Gemini Free peut les traiter si le compte et le modèle sont explicitement admissibles et si les confirmations multimodales sont configurées. Les fichiers peuvent quitter le navigateur et être envoyés à Google.
- **Audio** : la transcription est une route séparée Gemini Transcribe 1, fichier limité par Elunea à 5 Mo et soumis aux confirmations Free Tier et sans facturation. L’audio n’est pas envoyé aux modèles de chat génériques.
- **Voix de sortie** : privilégier la synthèse vocale locale du navigateur/système (`speechSynthesis`) quand elle existe. La voix et la qualité dépendent de l’appareil et des voix installées ; ce n’est pas un modèle cloud Elunea.
- **Vidéo/3D génératives cloud** : désactivées. Le visualiseur 3D et l’édition de fichiers locaux existants ne sont pas équivalents à une génération IA vidéo/3D gratuite.

## Hébergement et dépenses de la plateforme

Le projet Supabase d’Elunea est sur le plan Free et le site public est servi par GitHub Pages. Ces services ont leurs propres quotas, limites et règles de disponibilité. Ne passe pas un compte à un plan payant, n’ajoute pas de domaine payant ni de moyen de paiement au seul motif qu’un quota est atteint. En cas de quota, accepte une pause ou une indisponibilité plutôt qu’un surcoût.

## Configuration sécurisée

1. Crée les clés uniquement sur les portails officiels des fournisseurs.
2. Enregistre-les exclusivement dans Supabase → Edge Functions → Secrets du projet Elunea.
3. Ne colle jamais de clé dans le navigateur, GitHub, une capture d’écran ou une conversation.
4. Ne définis jamais un secret `*_BILLING_CONFIRMED=true` pour activer un service payant.
5. Pour Gemini, Groq et Cloudflare, ne pose les drapeaux `*_NO_BILLING_*` que si tu as réellement vérifié le compte et retiré tout moyen de paiement/facturation. Elunea ne peut pas lire les réglages de facturation du fournisseur : ces confirmations sont des attestations du propriétaire, pas des vérifications automatiques.
6. Si un compte ne peut pas garantir qu’aucun paiement n’est possible, ne configure pas son connecteur.

## Liens officiels

- [OpenRouter Free / clés](https://openrouter.ai/settings/keys)
- [AI Horde](https://aihorde.net)
- [Google AI Studio](https://aistudio.google.com/app/apikey) · [tarifs Gemini](https://ai.google.dev/gemini-api/docs/pricing)
- [Groq](https://console.groq.com/keys) · [limites API](https://console.groq.com/docs/rate-limits)
- [Cloudflare Workers AI](https://dash.cloudflare.com/?to=/:account/workers/ai) · [tarifs](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [Cohere Trial](https://dashboard.cohere.com/api-keys) · [tarifs](https://cohere.com/pricing)

Les quotas, modèles et conditions changent. Cette liste décrit le code Elunea et les conditions consultées le 28 décembre 2026 ; elle ne garantit pas la disponibilité éternelle des plans gratuits.
