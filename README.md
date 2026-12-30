# Elunea V93 — coordinateur unique, spécialistes parallèles et IA zéro dépense

## État actuel — V93 (28 décembre 2026)

V93 ajoute un coordinateur unique : Elunea découpe le brief en missions spécialisées, distribue les ordres et exécute les missions disponibles en parallèle, puis rassemble une synthèse et demande une relecture croisée sur un modèle distinct. Jusqu’à huit spécialistes peuvent être sollicités ; le nombre de modèles réellement distincts dépend des fournisseurs gratuits configurés, de la tâche et des quotas. Le système plafonne les missions pour préserver les appels nécessaires au coordinateur, à la synthèse et au contrôle final. L’atelier de création collectif conserve la recherche d’images via Openverse et Wikimedia Commons avec attribution/licence, la génération communautaire AI Horde et l’export de plusieurs fichiers dans une archive ZIP. Les API d’image, vidéo, voix et maillage commerciales restent désactivées en mode zéro dépense.

Voir docs/ATELIER_CREATION_COLLECTIVE_FR.md pour les formats, les limites et la méthode.

La recherche Web documentée utilise une couche Tavily séparée des six fournisseurs de modèles : Basic Search, puis extraction des deux premières pages disponibles, avec relecture indépendante, références différenciées entre pages extraites et simples liens à vérifier. Le plan Researcher annonce 1 000 crédits/mois sans carte ; Elunea limite à 3 recherches complètes/jour/utilisateur et 5/jour/projet, sans Pay As You Go. La fonction reste inactive jusqu'à l'ajout des secrets et confirmations Tavily dans Supabase. Guide : [docs/RECHERCHE_WEB_ELUNEA.md](docs/RECHERCHE_WEB_ELUNEA.md).

Le chat serveur autorise six sources strictement gratuites ou d’essai sans paiement : **OpenRouter Free, AI Horde, Google Gemini Free Tier, Groq Free, Cloudflare Workers AI Free et Cohere Trial**. Les API payantes sont exclues de la liste blanche serveur. Pour les tâches collectives, Elunea attribue des ordres au coordinateur, fait travailler jusqu’à huit spécialistes en parallèle, puis produit une synthèse et une relecture indépendante lorsqu’un autre modèle est disponible. Le maximum de huit spécialistes ou de huit modèles distincts n’est pas garanti : le routage s’adapte aux modèles configurés et aux quotas.

- **Zéro dépense côté IA :** liste blanche serveur de six fournisseurs ; aucun basculement automatique vers OpenAI, Claude, Premium, crédits achetés ou autres API facturées. Si le quota gratuit est épuisé, Elunea signale l’indisponibilité.
- **Verrous de facturation :** Gemini, Groq, Cloudflare et Cohere demandent des confirmations explicites d’éligibilité au plan gratuit et d’absence de facturation/moyen de paiement, selon le fournisseur. Ce sont des attestations du propriétaire : Elunea ne peut pas lire les réglages de facturation des comptes externes.
- **Modèles dynamiques :** OpenRouter ` :free ` est revalidé à 0 $ côté serveur ; Groq et Gemini vérifient le modèle exact ; AI Horde vérifie les workers disponibles. Les quotas et catalogues peuvent changer à tout moment.
- **Fonctions multimédias :** AI Horde peut générer des images par workers bénévoles ; Gemini Free peut analyser images/PDF/vidéo si le compte et le modèle le permettent ; la transcription audio utilise une route Gemini dédiée avec confirmations supplémentaires. Les API cloud vidéo/3D et les API de voix facturées restent désactivées. La synthèse vocale locale dépend des voix disponibles sur l’appareil.
- **Services exclus :** Puter User-Pays, SambaNova avec paiement/crédits, Hugging Face Inference sans crédits inclus au plan gratuit, et les services cloud à la requête ou aux crédits sont bloqués dans le mode zéro dépense.
- **Hébergement :** le site public est servi par GitHub Pages et le projet Supabase d’Elunea est au plan Free. Leurs quotas et limites restent applicables.
- **Chat et compte :** sans compte, l'historique reste dans le navigateur. Avec un compte connecté, les conversations sont aussi sauvegardées dans Supabase et rechargées avec le même compte. Si la synchronisation échoue, la copie locale est conservée et l'application affiche un avertissement.
- **Sauvegardes :** Réglages → Données permet d'exporter puis de restaurer un fichier JSON. Les sauvegardes peuvent contenir le texte des conversations ; conserve-les en lieu sûr.
- **Données :** [donnees.html](https://flavien850.github.io/elunea-ai/donnees.html) décrit les stockages locaux et Supabase ainsi que les transmissions aux fournisseurs externes. Le contenu envoyé à Gemini Free peut être utilisé pour améliorer les produits Google ; ne transmets pas de données sensibles. Les pratiques de conservation des données des fournisseurs s'appliquent.
- **Guides :** [aide.html](https://flavien850.github.io/elunea-ai/aide.html), [assistant-ia-gratuit.html](https://flavien850.github.io/elunea-ai/assistant-ia-gratuit.html), [guide des six fournisseurs gratuits](docs/IA_GRATUITES_ELUNEA.md) et [installation sécurisée des API payantes une par une](docs/INSTALLER_LES_IA_PAYANTES_ELUNEA.md).

Gratuit ne signifie ni illimité, ni permanent, ni garantie de haute disponibilité. Pour une dépense réellement nulle, ne lie pas de carte ou compte de facturation aux fournisseurs qui l’exigent, ne recharge aucun portefeuille de crédits et ne définis aucun secret de facturation payante.

## Historique V86 — contrôle renforcé de l’intégrité du prompt

- Vérifie la conservation exacte des URLs, e-mails, citations, blocs de code, chemins et noms de fichiers, UUID, identifiants et codes en majuscules.
- Contrôle les nombres, dates, plages, unités et la répétition de valeurs : une valeur présente deux fois doit rester présente deux fois.
- Si un élément protégé a été supprimé ou modifié, le prompt reformulé est rejeté et Elunea envoie le message original.
- Ajoute des tests automatisés couvrant les liens, fichiers, contraintes numériques, valeurs répétées, identifiants et reformulations ordinaires.

## Historique V84 — affinage intelligent du prompt avant envoi

- Une première IA reformule la dernière demande avant de la transmettre au modèle ou au collectif chargé de répondre.
- La reformulation conserve le sens, les contraintes, les noms, les chiffres, les formats de sortie, les URLs, le code et les extraits exacts ; elle utilise l’historique uniquement pour résoudre les références.
- Le texte d’origine reste affiché. Un panneau repliable montre le prompt optimisé réellement transmis.
- L’affinage est activé par défaut et peut être désactivé dans les options du Chat. Il nécessite un appel IA gratuit supplémentaire ; en cas d’échec, Elunea envoie la demande d’origine.
- L’historique des tours suivants reprend le prompt optimisé tout en conservant le message original pour l’affichage et les pièces jointes.

## Historique V83 — routes gratuites du Chat et rôles d’équipe

- Le sélecteur manuel du Chat ne propose que le mode automatique et les six routes zéro dépense autorisées : OpenRouter Free, AI Horde, Gemini Free Tier, Groq Free, Cloudflare Workers Free et Cohere Trial.
- Le texte d'aide précise que huit rôles spécialisés ne garantissent pas huit modèles distincts.
- Les contrôles CI vérifient les fournisseurs réellement autorisés, les marqueurs historiques du cache et les textes d'accueil actuels.
- Cette évolution constitue la base de la V84 ; ses marqueurs et contrôles restent conservés pour les migrations.

## Historique V82 — collectif IA et suppression des conversations

- L’interface explique que les six sources zéro dépense peuvent fournir jusqu’à huit modèles distincts, sans promettre ce maximum à chaque demande.
- Les huit rôles spécialisés sont présentés comme des missions, pas comme huit modèles indépendants garantis.
- La confirmation de suppression distingue une conversation locale d’une conversation synchronisée avec le compte.
- Les tests hérités sont remis en cohérence avec la capacité réelle de la passerelle et les marqueurs de version actuels.

## Historique V81 — cohérence éditoriale après audit public

- La présentation d’accueil ne laisse plus entendre qu’un nombre fixe de modèles répond à chaque demande.
- Le guide V90 explique les six sources zéro dépense et le maximum de huit modèles distincts, selon disponibilité.
- Les descriptions sociales sont alignées sur le besoin de compte et la disponibilité du collectif.
- La page Données explique la suppression des conversations et le marqueur technique utilisé pour synchroniser la suppression entre appareils.
- Le cache hors ligne et le marqueur de build passent à V81.

## V80 — clarifier la première visite et les données

- Le premier parcours explique qu'une session est nécessaire pour envoyer une demande IA et distingue mode local et compte connecté.
- Le texte du chat et les pages publiques décrivent les six sources autorisées, sans promettre huit modèles indépendants.
- Une explication dans le Chat et une page Données & confidentialité détaillent le stockage local, la synchronisation Supabase, les sauvegardes et les services externes.
- Le cache hors ligne et le sitemap intègrent la page de transparence ; les tests vérifient les nouveaux textes et assets.

## V72 — guider jusqu’au résultat et mieux expliquer le travail des IA

- Les rubriques Studio, Équipe, Projets, Bibliothèque et Atelier présentent maintenant leurs étapes concrètes avant d’ouvrir l’assistant. Le parcours reste conversationnel : une question à la fois, sans formulaire technique imposé.
- En mode simple, le chat conserve le collectif multi-IA même si l’option Solo est sélectionnée par inadvertance. Le mode Solo reste une option rapide du mode avancé.
- La réponse collective indique le nombre réel de modèles ayant contribué à la synthèse, pas le nombre de modèles théoriquement disponibles.
- Un guide de pièces jointes décrit les familles de fichiers prises en charge, le type d’analyse effectué et les limites connues.
- Les lecteurs V22/V45 reconnaissent davantage de fichiers de code et de configuration, ainsi que les livres EPUB et les archives ZIP compatibles.
- Les pièces jointes affichent leur état réel : texte extrait, image transmise, transcription disponible, métadonnées 3D seulement, ou fichier conservé sans analyse.
- Les limites restent explicites : cinq fichiers par message, 30 Mo par fichier et 50 Mo par lot. Les images dépendent du décodeur du navigateur et des modèles compatibles ; la vidéo est analysée par images-clés sans transcription audio dans ce parcours ; la transcription audio exige le Free Tier Gemini confirmé. Certains formats binaires propriétaires ou chiffrés restent téléchargeables sans être décodés.
- Historique V72 : le collectif visait jusqu’à cinq modèles gratuits distincts selon le catalogue et les quotas. Cette ancienne description est remplacée par le routage strictement gratuit V80 décrit plus haut.

## V71 — une interface plus simple, sans perdre les outils avancés

- Le mode simple se concentre sur six entrées : Accueil, Assistant IA, Créer, Arduino, Mes projets et Mon compte. Les rubriques spécialisées restent disponibles en mode avancé.
- L’accueil réduit les doublons : les actions principales sont regroupées, les indicateurs techniques sont masqués en mode simple et les détails de compte n’apparaissent que lorsqu’une connexion est nécessaire.
- Les rubriques Studio, Collaboration IA, Projets, Bibliothèque, Tâches et Atelier proposent un démarrage accompagné, une question à la fois.
- Le parcours Arduino guide le choix de la carte et du projet, puis pose jusqu’à trois questions courtes avant de préparer le schéma.
- La génération utilise uniquement les fournisseurs gratuits configurés. La conception n’envoie aucune commande physique ; le schéma, les tensions, les broches et le programme doivent être vérifiés avant tout branchement ou téléversement.
- Le sélecteur Arduino d’origine est conservé à son emplacement avancé lorsque le mode simple est désactivé.

## V70 — accueil débutant, SEO et analyse multi-IA

## V68 — chat collectif et flux de fichiers

- Historique V68 : le chat sollicitait déjà jusqu’à cinq modèles gratuits compatibles. La V90 décrit les six sources zéro dépense et le maximum de huit modèles distincts pouvant être consultés selon disponibilité.
- Les images sont routées uniquement vers les modèles gratuits qui déclarent accepter l’entrée image. Les PDF scannés transmettent jusqu’à trois pages représentatives ; les vidéos transmettent jusqu’à cinq images extraites. L’audio vidéo n’est pas transcrit par cette analyse visuelle.
- Les PDF textuels, DOCX, PPTX, XLSX, CSV/TSV, JSON, textes et code sont lus localement lorsque leur structure le permet. Les XLSX sont décodés à partir des cellules et chaînes partagées.
- Les fichiers GLB/GLTF, OBJ, STL, PLY, 3MF, FBX et STEP/IGES reçoivent une analyse de structure et de métadonnées ; ce n’est pas un calcul complet de maillage ou une validation CAO.
- Le chat peut créer de vrais fichiers PDF, DOCX, XLSX, PPTX et ZIP à partir de blocs de sortie dédiés. Le bouton ZIP regroupe les livrables d’une même réponse.
- La transcription audio est activée uniquement lorsque la clé Gemini et les trois confirmations explicites du Free Tier sont configurées dans Supabase. Aucun fournisseur payant n’est appelé en repli.
- Les limites de pièce jointe restent de cinq fichiers, 30 Mo par fichier et 50 Mo par lot. Les formats binaires non pris en charge restent téléchargeables, mais leur contenu n’est pas prétendu analysé.

# Elunea V50 — assistant multi-IA et atelier Arduino

## V50 — espace de création dans le chat

- Les blocs de code générés en HTML ou SVG peuvent s’ouvrir dans un panneau d’aperçu à côté du fil de conversation.
- Le panneau permet de basculer entre l’aperçu isolé et le code, de copier, d’enregistrer dans la Bibliothèque ou de télécharger le fichier.
- L’aperçu s’exécute dans un iframe sandbox sans scripts ni accès réseau ; les commandes actives et scripts ne sont pas exécutés.
- Sur téléphone, le panneau passe sous la conversation pour préserver la largeur du fil.
- Le mode « Collectif multi-IA » sollicite en parallèle tous les fournisseurs gratuits configurés et compatibles, puis rassemble les contributions. Les fournisseurs payants ne sont jamais ajoutés automatiquement.

## V49 — pièces jointes multimédias et Puter

- Le chat bloque l’envoi à Puter lorsqu’une image, un PDF ou une vidéo est en attente : l’intégration Puter actuelle ne transmet que du texte. Le sélecteur de fournisseur s’ouvre et les fichiers restent attachés.
- Les audios ne sont pas annoncés comme analysés dans le chat : l’interface les oriente vers Studio multimédia → Transcription audio, conformément à la passerelle.
- La page conserve l’accessibilité clavier V47 et la fiabilité des conversations V48.
- Les notes de version V47 ne sont affichées qu’une seule fois.

## V48 — fiabilité du chat

- Une réponse est désormais rattachée au fil dans lequel le message a été envoyé, même si tu ouvres une autre conversation pendant la génération.
- Le chat automatique limite ses tentatives de fournisseur à trois pour éviter les longues chaînes de repli ; les modes multi-IA conservent leurs appels parallèles.
- Les aperçus et les pièces jointes multimédias en attente sont nettoyés à la fin de chaque envoi, y compris en cas d’erreur.
- La limite cumulée de pièces jointes de 20 Mo tient compte des fichiers ajoutés en plusieurs sélections.

## V47 — accessibilité clavier

- Ajout d’un lien « Aller au contenu principal » accessible dès la navigation au clavier.
- La zone principale reçoit le focus après activation du lien, sans modifier le parcours à la souris.
- Harmonisation du dernier placeholder de saisie avec le tutoiement.
- Le nouveau style est intégré au cache hors ligne avec une nouvelle version de cache.


## Démarrer simplement

Le guide utilisateur destiné aux nouveaux visiteurs est disponible sur [aide.html](https://flavien850.github.io/elunea-ai/aide.html). Il explique ce qui fonctionne localement, ce qui demande une session Elunea et les prérequis de l’atelier Arduino.

La navigation V46 regroupe les rubriques en quatre zones : Démarrer, Créer & organiser, Arduino et Plus. Les libellés de l’interface utilisent désormais le tutoiement.

**État : bêta.** Les fonctions IA de la passerelle nécessitent actuellement une session connectée. Le mode invité sans formulaire n’est pas encore activé : il dépend d’un réglage Auth Supabase, d’une protection anti-abus et du durcissement de fonctions SQL historiques. Les mentions légales complètes nécessitent les coordonnées réelles de l’éditeur ; voir [la liste à compléter](docs/MENTIONS_LEGALES_A_COMPLETER.md).

## V43 — images, transcription et voix locales

- **Pollinations Classic** et **AI Horde Images** ajoutent deux routes d’images sans clé fournisseur. La première applique une limite d’usage par IP et peut afficher un filigrane ; la seconde dépend des workers bénévoles et peut attendre dans une file.
- **Gemini Transcribe 1** ajoute une transcription audio dédiée avec un modèle fixe dont les prix d’entrée/sortie sont indiqués gratuits sur le Free Tier. Les confirmations Supabase comprennent l’éligibilité au Free Tier, l’absence de compte de facturation, l’autorisation multimodale et la gratuité audio ; les fichiers temporaires Gemini sont supprimés après traitement. Les fichiers audio ne sont pas envoyés aux modèles de chat génériques.
- La voix française du navigateur/appareil reste disponible dans Parler sans API vocale.
- Les modèles texte/code gratuits existants restent présents : OpenRouter Free, Gemini Free Tier selon modèle, Groq, SambaNova selon compte, Cohere Trial, AI Horde chat et Puter avec variantes explicitement gratuites.
- **Cloudflare FLUX et Whisper ne sont pas inclus dans les connecteurs gratuits V43** : leurs modèles multimédias ont des tarifs propres. Cloudflare reste disponible uniquement pour les capacités déjà configurées, avec les conditions et tarifs de son modèle.
- Les générations vidéo et 3D en ligne restent soumises à crédits ou facturation ; aucun fallback payant automatique.

## V42 — démarrage plus rapide et visualiseur 3D à la demande

- Le SDK Supabase est différé et les bibliothèques 3D sont chargées uniquement lors de l'ouverture des fonctions qui en ont besoin.
- Le rendu 3D s'arrête lorsque l'aperçu est caché ou que le navigateur passe en arrière-plan ; les ressources sont libérées à la fermeture.
- Le Service Worker installe progressivement le noyau essentiel tout en conservant V20/V25 et le firmware Arduino pour le fonctionnement hors ligne.

Voir le [guide d’installation](docs/INSTALLER_LES_IA_ELUNEA.md) et le [catalogue gratuit](docs/IA_GRATUITES_ELUNEA.md).

## Elunea V41 — Puter, catalogue gratuit dynamique et installation IA

## V41.1 — catalogue Puter et compteur d'allocation

Puter est maintenant filtré à partir de `puter.ai.listModels()` : seules les variantes `:free` dont les coûts entrée/sortie sont présents et égaux à zéro sont sélectionnables. Elunea lit aussi `puter.auth.getMonthlyUsage()` pour afficher l'allocation mensuelle du compte. Aucun modèle payant n'est choisi en remplacement si le catalogue gratuit est vide. Test en mode officiel `testMode=true`. Voir le [guide Puter](docs/INSTALLER_LES_IA_ELUNEA.md).


## V41 — fournisseur Puter par compte personnel

Le Centre des IA ajoute Puter.js comme route de chat individuel en complément des API serveur. Chaque utilisateur se connecte à son propre compte Puter ; aucun secret ni jeton Puter n’est enregistré dans Supabase ou Git. Puter fournit une allocation gratuite mensuelle ; au-delà, l’utilisateur peut accepter lui-même une offre payante. Le mode équipe, ping-pong et analyse reste sur les connecteurs serveur. Voir [le guide V41](docs/INSTALLER_LES_IA_ELUNEA.md).

GitHub Models n’a pas été ajouté : le service a été retiré le 30 juillet 2026. Cerebras n’est qu’un crédit d’essai temporaire et Mistral Free n’inclut pas l’API.

## Elunea V40 — assistant d’installation IA, IA gratuites et Arduino guidé

## V40 — connecter les fournisseurs IA

Le Centre des IA contient un assistant guidé pour OpenRouter Free, Gemini, Groq, Cloudflare Workers AI, SambaNova, Cohere et AI Horde. Il fournit les liens officiels, les noms exacts des secrets à ajouter dans Supabase et les étapes pour tester le connecteur. Les clés restent uniquement dans Supabase Secrets ; aucune clé n’est saisie dans la page web. Voir [le guide d’installation IA](docs/INSTALLER_LES_IA_ELUNEA.md).

Le radar OpenRouter V38 rejette maintenant les entrées dont les prix sont absents ou nuls : il ne qualifie de gratuit que les modèles dont les deux prix sont explicitement présents et égaux à zéro.

## Elunea V39 — prise en main simplifiée, IA gratuites et Arduino guidé

## Commande matérielle en temps réel

- Téléverse le firmware universel Elunea une seule fois depuis Arduino IDE sur une carte compatible ; choisis dans l'IDE le cœur et le port déjà installés.
- Ensuite, garde la carte connectée à Elunea via USB/UART ou Bluetooth LE UART (NUS). Les commandes PIN, PWM, servo, moteur, STEP/DIR et les lectures READ/ADC sont envoyées directement au firmware par le navigateur.
- L'IA prépare un plan d'actions structuré. Elunea vérifie les broches réelles annoncées par la carte, exclut les commandes incompatibles et demande une confirmation avant d'envoyer une séquence.
- Le bouton STOP envoie immédiatement l'arrêt logiciel et interrompt une séquence en cours. Les limites firmware restent actives : moteurs DC ±30 % et arrêt automatique 2,5 s ; stepper limité à 400 pas.
- **Aucun re-téléversement entre les commandes.** Un nouveau téléversement dans Arduino IDE n'est nécessaire que pour remplacer le firmware ou changer le programme embarqué.
- Le navigateur ne peut pas lancer ni piloter l'application Arduino IDE directement. La préparation du sketch et son ouverture dans l'IDE restent séparées du pilotage direct USB/BLE.

# Elunea V32 — Arduino IDE sans installation supplémentaire

## Parcours Arduino sans pont local

- Elunea charge le catalogue officiel Arduino Boards Manager et plusieurs index publics de fabricants (ESP32, ESP8266, RP2040, STM32, Adafruit, Seeed, SparkFun).
- Les URL supplémentaires de Boards Manager peuvent être ajoutées depuis les préférences d'Arduino IDE.
- Elunea exporte un ZIP contenant le sketch universel `.ino` et un guide ; l'utilisateur l'ouvre avec son Arduino IDE existant pour vérifier et téléverser.
- Aucun Python, Arduino CLI séparé, pont local, cœur ou bibliothèque n'est installé par Elunea.
- Une carte peut apparaître dans le catalogue même si son cœur n'est pas encore présent dans l'IDE ; il faut que ce cœur soit déjà disponible pour compiler.

# Elunea V31 — compatibilité étendue des cartes

La V31 élargit la compatibilité du firmware Arduino :
- résolution analogique via A0…A15 et PIN_A0…PIN_A15 (notamment les cœurs Renesas) ;
- capacités PWM lues depuis le cœur Arduino, y compris les sorties PWM du core RP2040 ;
- détection générique des broches avec NUM_DIGITAL_PINS ou PINS_COUNT ;
- commandes et nomenclature acceptant les numéros de broches jusqu'à 255, toujours filtrés par les capacités réellement annoncées ;
- limite moteur appliquée aussi dans le firmware : ±30 % et arrêt automatique après 2,5 s ;
- matrice de compilation multi-familles AVR, megaAVR, SAM, Renesas, Mbed, RP2040, ArduinoBLE et ESP32 dans GitHub Actions.

Cela ne garantit pas chaque carte du marché : le cœur doit être Arduino-compatible, installable et compilable avec son FQBN. La documentation détaille les limites et transports.
  
# Elunea V29 — Arduino multi-IA, schéma visible et exports

La V29 complète le mode Robotique sans activer de nouveaux fournisseurs payants :

- **Contrôle multi-IA** : la conception Arduino peut lancer le mode Analyse structurée et comparer les moteurs gratuits réellement configurés côté Supabase. Les réponses et la synthèse sont affichées dans le Chat.
- **Exemple visible immédiatement** : le panneau Arduino affiche un montage de démonstration Uno / résistance 220 Ω / LED rouge, clairement marqué comme exemple et non comme détection physique.
- **Exports** : téléchargement du schéma courant au format SVG et de la nomenclature/connexions au format CSV.
- **Commandes physiques inchangées** : aucune commande n’est envoyée par l’exemple. Une action IA réelle reste bloquée tant que la carte connectée et les capacités de ses broches ne sont pas vérifiées, puis nécessite une confirmation manuelle.
- **Préparer un achat** : le CSV aide à constituer une liste de composants, mais les références, quantités, compatibilités et prix doivent être confirmés avant tout achat.

# Elunea V28 — schéma Arduino IA et commandes vérifiées

Elunea est une application web statique avec conversations, équipe multi-IA, Studio de fichiers et modules V14 pour la voix, la recherche, la 3D paramétrique et la robotique.

## Nouveautés V28 — conception Arduino assistée par IA

- **Schéma électrique explicite** : le plan IA conserve les composants, leurs broches et les liaisons (extrémité source, extrémité cible, signal, couleur). Le visualiseur ne trace pas un fil quand une extrémité manque ou ne correspond pas à un composant déclaré.
- **Capacités de carte lues dans le firmware** : le firmware universel annonce les broches numériques acceptées, les sorties PWM et les canaux analogiques résolus par le core Arduino actif. Les propositions d'actions sont comparées à cette liste ; les firmwares anciens ou incomplets ne sont pas autorisés à exécuter des actions IA.
- **Actions IA proposées, jamais exécutées automatiquement** : chaque action candidate est affichée avec la commande exacte, les paramètres, les raisons de blocage et une confirmation utilisateur. Le moteur limite les commandes moteur à ±30 % dans l'interface et conserve l'arrêt automatique du firmware à 2,5 secondes.
- **Ancien pont local Arduino CLI** : conservé dans le dépôt pour référence, mais masqué et non requis dans le parcours utilisateur V32.
- **Sécurité matérielle** : aucun moteur directement sur GPIO ; driver externe, alimentation moteur séparée, masse commune, zone dégagée et arrêt d'urgence physique indépendant restent nécessaires.
- **Verrouillage visuel V30** : les boutons PIN/PWM/servo/moteur/pas-à-pas et les lectures capteurs sont désactivés tant qu'une carte connectée n'a pas annoncé les broches et commandes compatibles ; les commandes restent validées une seconde fois côté série. Le STOP logiciel ne remplace pas l'arrêt d'urgence.
- **Limite d'exécution** : les commandes USB/BLE locales nécessitent le pont ou le navigateur sur l'ordinateur qui possède physiquement la carte. La passerelle distante d'appareils reste réservée aux familles ESP32 explicitement appairées.

## Ce que contient cette branche

La V26 ajoute un Studio multimodal pour la création d’images, vidéos et modèles 3D, la voix IA et la transcription, tout en conservant la voix V25, la robotique universelle et les fonctions existantes.

- Interface basée sur le front-end Elunea V9 existant, conservant ses écrans de conversation, projets, bibliothèque, réglages et Studio.
- Passerelle IA V13 : choix automatique ou manuel des fournisseurs réellement configurés côté serveur, avec OpenAI, Claude, Mistral, DeepSeek, Grok, Cerebras, Fireworks, Together AI, DeepInfra, Perplexity, OpenRouter Premium, Hugging Face Inference et Novita AI.
- Passerelle d'appareils : jetons uniques, commandes temporaires et stockage privé des images ESP32-CAM.
- Studio multimodal V26 : génération configurable d’images, vidéos, audio et maillages 3D via Runway, Meshy, fal.ai et Replicate ; synthèse vocale MP3 et transcription Scribe via ElevenLabs ; aperçus, suivi asynchrone et téléchargement.
- Contrôles de coûts : activation par secrets de facturation, confirmation explicite avant génération multimédia, connecteurs médias limités au compte propriétaire et quotas Elunea de requêtes (pas des plafonds en euros).
- fal.ai et Replicate exposent leurs catalogues de modèles via des identifiants configurables par capacité ; les schémas d’entrée restent propres à chaque modèle.
- Assistant vocal : choix parmi les voix françaises installées, vitesse réglable, lecture en segments des réponses longues, arrêt immédiat de la lecture et dictée du navigateur. Le moteur de l’appareil reste gratuit ; la reconnaissance vocale peut dépendre d’un service navigateur.
- Passerelle front-end avec délai maximal explicite, gestion des erreurs réseau et validation du format de réponse.
- Synchronisation de conversations : toute erreur Supabase est maintenant remontée à l’interface au lieu d’être silencieuse.
- Pièces jointes du chat bornées à cinq fichiers, 250 Ko cumulés et 9 000 caractères de contexte.
- Libération des URL temporaires à la fermeture ou au rechargement des aperçus média et bibliothèque.
- Contrôles vocaux avec préférences locales, sélection de voix, débit ajustable et arrêt de lecture ; aucune clé vocale ni fournisseur payant n’est nécessaire pour le moteur du navigateur.
- Robotique multi-cartes : firmware fondé sur l’API Arduino et les informations du core, USB/UART, Web Bluetooth LE NUS ou profil GATT personnalisé. Le sketch exporté utilise USB/UART sans bibliothèque supplémentaire ; le BLE facultatif requiert ses bibliothèques déjà présentes dans Arduino IDE.
- Recherche Wikipédia, revue de code par IA, simulation numérique et générateur OpenSCAD.
- Firmwares d'exemple Arduino, ESP32 et ESP32-CAM.
- Ancien pont local Python pour Arduino CLI conservé comme code historique ; il n'est pas nécessaire pour utiliser le catalogue ou exporter un sketch dans V32.

## Fournisseurs avancés et contrôle des coûts

Le catalogue comprend les connecteurs existants NVIDIA NIM, Cloudflare Workers AI, OpenRouter Free, Groq, SambaNova, Gemini, Cohere et AI Horde, auxquels s'ajoutent OpenAI, Anthropic Claude, Mistral AI, DeepSeek, xAI Grok, Cerebras Inference, Fireworks AI, Together AI, DeepInfra, Perplexity, OpenRouter Premium, Hugging Face Inference et Novita AI. Pour les médias : Runway, Meshy, ElevenLabs, fal.ai et Replicate.

Les connecteurs avancés sont intégrés côté Edge Function, mais ne sont pas activés par défaut. Pour chacun, il faut définir les trois secrets indiqués dans le Centre des IA : clé API, identifiant exact du modèle et drapeau `*_BILLING_CONFIRMED=true`. Ce drapeau est une confirmation explicite du propriétaire que l'usage peut être facturé. Sans ces trois valeurs, le fournisseur reste inactif. Les clés doivent uniquement être enregistrées dans les secrets Supabase, jamais dans le navigateur ou dans Git.

Les plafonds quotidiens Elunea limitent le nombre d'appels, mais ne constituent pas un plafond monétaire fournisseur. Avant activation, vérifier les tarifs, limites et moyens de paiement sur le compte de chaque fournisseur. Les fournisseurs gratuits restent soumis à leurs propres quotas et conditions, susceptibles de changer. Pour une utilisation strictement gratuite, ne pas configurer les nouveaux fournisseurs payants et laisser tous les drapeaux de facturation absents.

Les deux migrations de quotas sont déjà appliquées sur le projet Supabase relié. Voir `docs/FOURNISSEURS_IA_AVANCES_FR.md` pour les secrets et les schémas d'entrée propres aux modèles. Les passerelles multimédias nécessitent l'UUID du compte propriétaire dans leurs secrets `*_ALLOWED_USER_ID` ; les liens de sortie peuvent expirer, donc télécharge les fichiers dès qu'ils sont disponibles.


## Publication et déploiement

État de cette version : V26 est publié sur `main`. La migration `elunea_advanced_ai_provider_quotas` est appliquée au projet Supabase et la passerelle `ai-gateway-v13` est active en version 6 avec vérification JWT. Les nouveaux connecteurs restent inactifs tant que leurs secrets et drapeaux de facturation ne sont pas configurés. Suivez `docs/FOURNISSEURS_IA_AVANCES_FR.md` pour ajouter les clés dans Supabase Edge Function Secrets.

## Limites importantes

- Web Serial, microphone et caméra nécessitent HTTPS, l'autorisation du navigateur et une compatibilité non bloquée par l'administrateur du Chromebook.
- La reconnaissance Web Speech peut être traitée par le service vocal du navigateur ; elle n'est pas garantie hors ligne.
- Le mode caméra utilise une capture ponctuelle, pas une surveillance vidéo continue.
- Le navigateur ne compile pas lui-même les sketches Arduino. Le parcours V32 exporte un sketch à ouvrir dans Arduino IDE, qui effectue la compilation et le téléversement. Aucun pont ni outil supplémentaire n'est requis.
- La compatibilité réelle dépend de la présence d’un core Arduino et des bibliothèques nécessaires. Les cartes non reconnues par le protocole peuvent nécessiter un firmware ou adaptateur spécifique ; le FQBN n’est plus limité à une liste codée en dur.
- Le Bluetooth LE peut utiliser le service UART NUS par défaut ou des UUID GATT personnalisés ; le périphérique doit fournir une caractéristique RX inscriptible et une TX avec notifications/indications. Bluetooth Classic SPP passe par un port série/COM du système.
- Les commandes STEP/DIR sont bornées et exécutées sans bloquer la boucle principale, mais sans fin de course, accélération ni retour de position. Utiliser un driver, une alimentation moteur séparée et un arrêt d'urgence physique indépendant.

## Sécurité des secrets

Ne jamais committer elunea_secrets.h, une clé fournisseur, un jeton d'appareil, un mot de passe Wi-Fi ou la clé Supabase service role. Les fichiers d'exemple sont des modèles à copier localement. Le fichier .gitignore exclut les secrets locaux.

## Arborescence

- index.html, elunea-v14.js, elunea-v14.css, scripts d'extension et sw.js : application web.
- supabase/functions : passerelles IA et appareils.
- supabase/migrations : schéma et quotas V13/V14.
- firmware : exemples pour cartes physiques, dont firmware/universal_robot/universal_robot.ino.
- device-bridge : ancien serveur local Arduino CLI, conservé mais non requis par le parcours Arduino IDE V32.
- docs : guides d'installation, fournisseurs, validation et compatibilité cartes/transports (docs/COMPATIBILITE_CARTES_ARDUINO_FR.md).

## V35 — prise en main simplifiée

La V35 affiche par défaut une navigation débutant : Chat, cartes Arduino et aperçu. Un guide compact est aussi disponible dès l'écran Parler, qui est l'écran d'arrivée. Le bouton « Mode simple / Mode avancé » permet de revenir instantanément à tous les modules sans supprimer de fonction. Une page de démarrage propose trois parcours (discuter, concevoir un montage, ajouter une extension).

Dans la rubrique Arduino, le guide distingue explicitement trois choses :

- La conception du montage et l'ajout d'extensions se font dans le navigateur, sans installation locale.
- Le contrôle USB/Bluetooth LE direct utilise le firmware universel déjà téléversé et ne nécessite pas le pont local pour les commandes prises en charge.
- Le premier téléversement du firmware, ou le remplacement du programme embarqué, reste effectué avec Arduino IDE. Le pont local Arduino CLI est facultatif et sert uniquement à piloter la compilation / le téléversement depuis Elunea.

La compatibilité de la connexion directe dépend des API USB/Bluetooth prises en charge par le navigateur, du système et du firmware de la carte. Les extensions matérielles restent soumises à la vérification des tensions, du courant, des drivers et du brochage.

## V36 — téléchargement Arduino plus robuste et parcours IA explicite

Le catalogue Arduino affiche immédiatement un jeu de cartes de secours puis enrichit la liste avec les index fabricants. Chaque index réseau dispose d’un délai maximal de 12 secondes afin qu’un serveur tiers lent ne bloque pas tout le parcours. La recherche reste utilisable pendant le chargement.

Après l’export du firmware, un lien « Télécharger le fichier préparé » reste visible si le navigateur bloque le téléchargement automatique. Si la création du ZIP échoue, Elunea propose le sketch `.ino` simple en solution de repli.

Le guide Arduino explique la connexion obligatoire au compte Elunea et la nécessité d’au moins un fournisseur IA actif. Il distingue clairement les services IA hébergés (qui ne se téléchargent pas comme un fichier dans la version web actuelle) du firmware universel Arduino exportable. Il ajoute également l’export JSON du plan IA ; les exports SVG et CSV restent disponibles séparément.


## V37 — parcours Arduino guidé

Le parcours débutant propose cinq programmes téléchargeables directement en fichiers `.ino` : LED clignotante, bouton + LED, capteur ultrason HC-SR04, potentiomètre et buzzer passif. Il réutilise le catalogue de cartes existant, explique les branchements, valide les broches de base, conserve le choix du modèle et permet de copier le code ou de demander une personnalisation à l’IA.

Ces modèles sont des points de départ ciblés, pas un compilateur universel pour tous les capteurs et toutes les cartes. Il faut vérifier le brochage et les tensions de sa carte physique. Arduino IDE reste nécessaire pour compiler et effectuer le premier téléversement. Les outils de conception, le schéma, les extensions et le firmware universel restent disponibles en mode avancé.


## V38 — radar dynamique des IA gratuites

Le Centre des IA affiche un radar qui consulte le catalogue public OpenRouter à la demande. Il ne retient que les variantes conversationnelles `:free` dont les tarifs d'entrée et de sortie sont explicitement à zéro. Le radar ne lance aucune génération et ne rend pas les modèles actifs automatiquement ; l'accès réel dépend de la clé configurée côté serveur et des quotas du fournisseur. Voir `docs/IA_GRATUITES_ELUNEA.md`.

## V39 — prise en main simplifiée

À l'ouverture de l'écran Parler, un guide compact propose quatre actions dans l'ordre : connecter son compte, vérifier les IA gratuites disponibles, écrire une première question ou démarrer un projet Arduino. Le guide affiche l'état de connexion, peut être réduit puis rouvert, et ouvre directement les bons écrans. La voix reste facultative ; aucune clé ni aucun secret n'est demandé dans le navigateur.
