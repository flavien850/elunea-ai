# Fournisseurs IA avancés — Elunea

## Connecteurs disponibles

Elunea possède les connecteurs suivants dans sa passerelle serveur :

| Fournisseur | Protocole | Usage principal |
|---|---|---|
| OpenAI | Chat Completions | Modèles GPT, code, multimodal selon modèle |
| Anthropic Claude | Messages API native | Rédaction, analyse et code |
| Mistral AI | OpenAI-compatible | Modèles européens, texte et vision selon modèle |
| DeepSeek | OpenAI-compatible | Raisonnement et programmation |
| xAI Grok | OpenAI-compatible | Chat, raisonnement et vision selon modèle |
| Cerebras Inference | OpenAI-compatible | Inférence à faible latence |
| Fireworks AI | OpenAI-compatible | Modèles open-weight hébergés |
| Together AI | OpenAI-compatible | Catalogue de modèles ouverts |
| DeepInfra | OpenAI-compatible | Catalogue étendu de modèles open-weight |
| Perplexity | Orchestrator Chat Completions | Recherche et réponses orientées sources |
| OpenRouter Premium | Chat Completions | Catalogue multi-modèles premium |
| Hugging Face Inference | Chat Completions | Modèles open-weight via route de fournisseurs |
| Novita AI | Chat Completions | Modèles de chat, code et raisonnement |
| Runway Dev | API de tâches asynchrones | Image, vidéo et maillages 3D |
| Meshy | API v2 de tâches | Texte vers 3D et export GLB |
| ElevenLabs | API TTS / STT | Synthèse vocale et transcription Scribe |
| fal.ai | Queue API | Catalogue configurable image / vidéo / audio / 3D |
| Replicate | Predictions API | Catalogue configurable image / vidéo / audio / 3D |

Le modèle est volontairement configurable : les identifiants changent, sont retirés ou sont réservés selon le compte et le fournisseur. Elunea ne prétend donc pas qu'un nom de modèle particulier reste disponible en permanence.

## Configuration sécurisée

Les clés ne doivent jamais être saisies dans le code HTML/JavaScript, ajoutées à Git ou envoyées dans une conversation. Elles doivent être enregistrées dans **Supabase → Edge Functions → Secrets** pour le projet Elunea.

Pour chaque fournisseur, ajouter les trois secrets indiqués ci-dessous. Le nom du modèle doit être un identifiant exact disponible dans le compte du fournisseur. Le troisième secret est un verrou de facturation : ne le définir à `true` que si le propriétaire accepte les frais éventuels.

| Fournisseur | Secrets |
|---|---|
| OpenAI | `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BILLING_CONFIRMED=true` |
| Anthropic | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_BILLING_CONFIRMED=true` |
| Mistral | `MISTRAL_API_KEY`, `MISTRAL_MODEL`, `MISTRAL_BILLING_CONFIRMED=true` |
| DeepSeek | `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`, `DEEPSEEK_BILLING_CONFIRMED=true` |
| xAI | `XAI_API_KEY`, `XAI_MODEL`, `XAI_BILLING_CONFIRMED=true` |
| Cerebras | `CEREBRAS_API_KEY`, `CEREBRAS_MODEL`, `CEREBRAS_BILLING_CONFIRMED=true` |
| Fireworks | `FIREWORKS_API_KEY`, `FIREWORKS_MODEL`, `FIREWORKS_BILLING_CONFIRMED=true` |
| Together AI | `TOGETHER_API_KEY`, `TOGETHER_MODEL`, `TOGETHER_BILLING_CONFIRMED=true` |
| DeepInfra | `DEEPINFRA_API_KEY`, `DEEPINFRA_MODEL`, `DEEPINFRA_BILLING_CONFIRMED=true` |
| Perplexity | `PERPLEXITY_API_KEY`, `PERPLEXITY_MODEL`, `PERPLEXITY_BILLING_CONFIRMED=true` |
| OpenRouter Premium | `OPENROUTER_PAID_API_KEY`, `OPENROUTER_PAID_MODEL`, `OPENROUTER_PAID_BILLING_CONFIRMED=true` |
| Hugging Face | `HF_TOKEN`, `HF_CHAT_MODEL`, `HF_BILLING_CONFIRMED=true` |
| Novita AI | `NOVITA_API_KEY`, `NOVITA_MODEL`, `NOVITA_BILLING_CONFIRMED=true` |
| Runway Dev | `RUNWAY_API_KEY`, `RUNWAY_ALLOWED_USER_ID`, `RUNWAY_BILLING_CONFIRMED=true` |
| Meshy | `MESHY_API_KEY`, `MESHY_ALLOWED_USER_ID`, `MESHY_BILLING_CONFIRMED=true` |
| ElevenLabs | `ELEVENLABS_API_KEY`, `ELEVENLABS_ALLOWED_USER_ID`, `ELEVENLABS_BILLING_CONFIRMED=true`, `ELEVENLABS_VOICE_ID` |
| fal.ai | `FAL_API_KEY`, `FAL_ALLOWED_USER_ID`, `FAL_BILLING_CONFIRMED=true` |
| Replicate | `REPLICATE_API_TOKEN`, `REPLICATE_ALLOWED_USER_ID`, `REPLICATE_BILLING_CONFIRMED=true` |


Ne pas ajouter les secrets de facturation si l'objectif est de rester en gratuit. L'absence du drapeau empêche le chargement de la configuration du fournisseur.

## Connecteurs multimédias V26

Les nouveaux outils du Studio sont réellement exécutables lorsque les secrets sont configurés :

- Runway : image via `POST /v1/text_to_image`, vidéo via `POST /v1/text_to_video`, maillage 3D via `POST /v1/text_to_mesh`, puis suivi `GET /v1/tasks/{id}`.
- Meshy : génération de modèle texte-vers-3D via `POST /openapi/v2/text-to-3d`, puis lecture de la tâche avec `GET /openapi/v2/tasks/{id}`. Le moteur de texture est configurable.
- ElevenLabs : synthèse MP3 via `POST /v1/text-to-speech/{voice_id}` et transcription via `POST /v1/speech-to-text`.

Pour Runway, Meshy, ElevenLabs, fal.ai et Replicate, renseigner l'UUID du compte Elunea propriétaire dans la variable `*_ALLOWED_USER_ID`. Les appels multimédias sont bloqués pour les autres comptes. Chaque création demande en plus une confirmation dans l'interface.

### Catalogue multi-modèles fal.ai et Replicate

Ces deux connecteurs sont désormais branchés au Studio et prennent en charge quatre familles : image, vidéo, audio et 3D. Il faut configurer au moins un identifiant par capacité souhaitée.

Pour fal.ai :
- `FAL_IMAGE_MODEL`, `FAL_VIDEO_MODEL`, `FAL_AUDIO_MODEL`, `FAL_3D_MODEL`
- En option : `FAL_IMAGE_INPUT_JSON`, `FAL_VIDEO_INPUT_JSON`, `FAL_AUDIO_INPUT_JSON`, `FAL_3D_INPUT_JSON` pour les champs supplémentaires du schéma de modèle.
- En option : `FAL_IMAGE_PROMPT_FIELD`, `FAL_VIDEO_PROMPT_FIELD`, `FAL_AUDIO_PROMPT_FIELD`, `FAL_3D_PROMPT_FIELD` si le modèle n'utilise pas le champ `prompt`.

Pour Replicate :
- `REPLICATE_IMAGE_MODEL`, `REPLICATE_VIDEO_MODEL`, `REPLICATE_AUDIO_MODEL`, `REPLICATE_3D_MODEL`
- Les identifiants acceptent `owner/model` pour les modèles officiels et `owner/model:version_hash` pour une version communautaire.
- En option : `REPLICATE_IMAGE_INPUT_JSON`, `REPLICATE_VIDEO_INPUT_JSON`, `REPLICATE_AUDIO_INPUT_JSON`, `REPLICATE_3D_INPUT_JSON` pour les champs d'entrée propres au modèle.
- En option : `REPLICATE_IMAGE_PROMPT_FIELD`, `REPLICATE_VIDEO_PROMPT_FIELD`, `REPLICATE_AUDIO_PROMPT_FIELD`, `REPLICATE_3D_PROMPT_FIELD` si le champ de texte du modèle diffère de `prompt`.

Les paramètres JSON doivent être un objet valide (pas un tableau). Le Studio remplace le champ prompt configuré par le texte saisi. Les schémas d'entrée, types de fichier, limites de durée, formats de sortie et crédits varient selon le modèle ; consulte sa page API avant de le sélectionner. Une clé de fournisseur ne suffit pas à garantir que chaque modèle fonctionne sans configuration complémentaire.

Variables Runway facultatives : `RUNWAY_IMAGE_MODEL`, `RUNWAY_VIDEO_MODEL`, `RUNWAY_3D_MODEL`. Variables Meshy facultatives : `MESHY_AI_MODEL`, `MESHY_TEXTURE_MODEL`. Variables ElevenLabs facultatives : `ELEVENLABS_TTS_MODEL`, `ELEVENLABS_STT_MODEL`. Les identifiants par défaut sont des valeurs de repli, pas une garantie de disponibilité permanente : vérifie la liste officielle des modèles du compte.

Les URLs de rendu peuvent expirer. Pour Replicate, les sorties API sont servies par `replicate.delivery` et ses sous-domaines ; les fichiers de prédiction API sont supprimés automatiquement après une heure. Télécharge les médias dès qu'ils sont disponibles. Elunea ne conserve pas encore une copie permanente des images/vidéos/maillages de cette nouvelle passerelle dans son stockage cloud.

## État du déploiement Elunea

Sur le projet Supabase relié à Elunea, les migrations `elunea_advanced_ai_provider_quotas` et `elunea_media_hub_provider_quotas` sont déjà appliquées. La fonction `ai-gateway-v13` est déployée en version 7 avec `verify_jwt=true`.

Sur ce projet, ne rejoue pas ces migrations : cette section sert aux autres environnements ou aux déploiements qui n'ont pas encore enregistré ces deux versions.

## Migration de quotas requise

Pour un autre environnement uniquement, appliquer dans le SQL Editor Supabase les fichiers suivants, dans cet ordre :

- `supabase/migrations/20261222_elunea_advanced_ai_provider_quotas.sql`
- `supabase/migrations/20261222_elunea_media_hub_provider_quotas.sql`

La première migration ajoute les fournisseurs avancés initiaux ; la seconde ajoute fal.ai et Replicate. Ne pas les rejouer sur le projet déjà migré.

Ces migrations remplacent uniquement la fonction atomique de réservation des quotas et étendent sa liste blanche. Elles ne modifient pas les tables ni les données d'utilisation déjà présentes.

## Limites et garanties

- Les secrets restent côté serveur dans Supabase.
- Les nouveaux fournisseurs ne sont pas automatiquement activés.
- Les connecteurs de chat premium sont limités à 10 appels par utilisateur et par jour et 20 au niveau global. Runway, Meshy, fal.ai et Replicate sont limités à 3 tâches de génération par jour et par compte propriétaire ; ElevenLabs à 10 requêtes. Ces quotas comptent les requêtes/tâches, ils ne mesurent pas les euros ni les crédits consommés.
- Ces limites sont des garde-fous de volume, pas des plafonds de dépense en euros. Un seul appel peut avoir un coût variable selon le modèle, le contexte et les jetons générés.
- Le routage vision reste limité aux adaptateurs déjà vérifiés dans la passerelle. Le fait qu'un fournisseur soit catalogué ne signifie pas que tous ses modèles acceptent images, fichiers, audio ou vidéo.
- Le connecteur Claude utilise l'API Messages native. Les fournisseurs de chat compatibles OpenAI restent séparés des passerelles asynchrones fal.ai, Replicate, Runway et Meshy.
- Aucun test de compte fournisseur ne peut être considéré réussi avant l'ajout de secrets valides et un test réel depuis le Centre des IA.

## Documentation officielle

- OpenAI : https://developers.openai.com/api/reference/chat-completions/overview/
- Anthropic : https://docs.anthropic.com/en/api/messages
- Mistral : https://docs.mistral.ai/api/endpoint/chat
- DeepSeek : https://api-docs.deepseek.com/api/create-chat-completion
- xAI : https://docs.x.ai/developers/rest-api-reference/inference/chat-completions
- Cerebras : https://inference-docs.cerebras.ai/api-reference/chat-completions
- Fireworks : https://docs.fireworks.ai/
- Together AI : https://docs.together.ai/reference/chat-completions
- DeepInfra : https://docs.deepinfra.com/chat/overview
- Perplexity : https://docs.perplexity.ai/api-reference/gateway-chat-completions-post\n- OpenRouter : https://openrouter.ai/docs/api-reference/chat-completion\n- Hugging Face Inference Providers : https://huggingface.co/docs/inference-providers/main/index\n- Novita AI : https://api.novita.ai/openai/v1/chat/completions\n- Runway Dev API : https://docs.dev.runwayml.com/api/\n- Runway output files : https://docs.dev.runwayml.com/assets/outputs/\n- Meshy API v2 : https://docs.meshy.ai/en/api/v2/\n- ElevenLabs TTS : https://elevenlabs.io/docs/api-reference/text-to-speech/convert\n- ElevenLabs STT : https://elevenlabs.io/docs/api-reference/speech-to-text/convert
- fal.ai Queue API : https://docs.fal.ai/documentation/model-apis/inference/queue
- fal.ai Inference API : https://fal.ai/docs/api-reference/inference-api
- Replicate predictions : https://replicate.com/docs/topics/predictions/create-a-prediction
- Replicate model inputs : https://replicate.com/docs/topics/models/official-models
