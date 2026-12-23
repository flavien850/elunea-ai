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

## V44 — catalogue dynamique et choix des modèles

Le Centre des IA interroge maintenant les catalogues publics au lieu d'afficher uniquement des noms de fournisseurs. Le nombre varie avec les workers et les modèles disponibles ; voici un relevé du **23 décembre 2026** :

- **13 modèles de chat OpenRouter** : variantes `:free`, entrée/sortie à 0 $, sans coût par requête et compatibles avec les paramètres de chat utilisés par Elunea. Ils sont visibles même sans clé, mais la sélection reste désactivée tant que `OPENROUTER_API_KEY` n'est pas configurée côté Supabase.
- **25 modèles de chat AI Horde** : modèles texte de l'API OpenAI-compatible officielle `oai.aihorde.net`, ayant des workers actifs et compatibles avec les paramètres de chat utilisés par Elunea. Accès communautaire gratuit, avec files d'attente et disponibilité variables.
- **116 modèles de génération d'images AI Horde** : workers actifs, estimation d'attente inférieure ou égale à cinq minutes, et exclusion des noms explicitement adultes/NSFW par Elunea.

Cela représente **154 références de modèles** dans ce relevé (38 modèles de chat et 116 modèles d'image). Il ne s'agit pas de fournisseurs indépendants ni de 154 architectures uniques : les compteurs distinguent les modèles, les capacités et les routes. Les chiffres sont actualisés à la demande et peuvent diminuer ou augmenter.

Le modèle choisi pour le chat est revérifié côté serveur avant l'appel : OpenRouter doit toujours annoncer un tarif nul et une variante `:free` ; AI Horde doit toujours exposer un worker texte actif. Les images AI Horde sont également revalidées dans le catalogue sûr avant génération. Le mode automatique reste disponible et aucun modèle payant ne sert de solution de repli.

Les modèles OpenRouter nécessitent une clé secrète `OPENROUTER_API_KEY` dans Supabase → Edge Functions → Secrets. Ne place jamais cette clé dans le navigateur ou dans GitHub. Les modèles AI Horde n'exigent pas de clé utilisateur ; leur disponibilité dépend du réseau communautaire.

## V45 — orchestration multi‑IA et atelier matériel (23 décembre 2026)

- **Arduino :** 17 scénarios de départ et sélection de plusieurs extensions du catalogue V34. Les modules sélectionnés sont injectés dans le plan cumulatif ; les broches inconnues restent « à définir » jusqu’à ce que la carte et le module exacts soient identifiés.
- **Vision supervisée :** capture depuis la caméra autorisée dans le navigateur, analyse par les modèles gratuits compatibles vision, puis propositions de commandes structurées. Chaque commande est revalidée par le contrôleur matériel V28 et exige une confirmation explicite. L’observation périodique est désactivée par défaut. Le STOP matériel reste accessible.
- **Connectivité :** le contrôle USB série et BLE concerne la carte ; la caméra doit être une webcam/caméra du navigateur ou un flux compatible distinct. Le Bluetooth série n’est pas à lui seul un transport vidéo générique.
- **Coordination IA :** la passerelle impose maintenant une liste blanche gratuite aux appels automatiques. Elle réessaie un autre fournisseur lorsqu’un moteur échoue ou atteint son quota, y compris pour la synthèse des modes analyse, équipe et ping-pong. Un fournisseur payant n’est jamais choisi comme solution de secours automatique ; une sélection explicite d’un fournisseur payant reste soumise à sa configuration et à l’autorisation déjà présente sur le compte.
- **Réflexion approfondie :** les demandes longues, complexes, multi‑étapes ou accompagnées de fichiers basculent automatiquement depuis le mode Chat simple vers l’analyse multi‑IA. L’interface montre une seule réponse synthétisée.
- **Gros fichiers :** extraction locale des PDF textuels et des fichiers texte/code, en segments de 11 500 caractères au plus, maximum 20 segments et 30 Mo par fichier. Le contenu n’est envoyé aux IA qu’après confirmation. Les PDF image/scannés ne sont pas OCRisés par V45.
- **3D :** import et aperçu de GLB/GLTF/OBJ/STL/PLY/FBX/3MF dans le visualiseur existant, analyse par capture et métadonnées, amélioration de prompt, et état des connecteurs Tripo/Meshy/Runway/fal.ai/Replicate. Les services qui peuvent être facturés ne sont pas activés automatiquement. L’analyse par image ne remplace pas une inspection exacte du maillage.
- **Recherche Google :** ouvre une recherche Google dans un onglet séparé. Le bouton « analyser cette requête » transmet le sujet à Elunea, mais cette intégration V45 ne récupère pas directement les pages Google dans l’application.
- **Dépendances :** l’accès au compte, la connexion à la passerelle, les clés/quotas déjà configurés et les permissions caméra/USB/BLE conditionnent les fonctions. La compilation du firmware ne prouve pas qu’un montage physique a été testé.
