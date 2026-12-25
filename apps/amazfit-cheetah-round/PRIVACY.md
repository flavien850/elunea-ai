# Politique de confidentialité — Elunea Vocal pour Amazfit Cheetah Round

Dernière mise à jour : 25 décembre 2026.

## Données traitées

Au premier lancement, Elunea Vocal affiche uniquement l'état de connexion. La montre initie la connexion au téléphone compagnon Zepp puis vérifie le jeton et la disponibilité des services vocaux Elunea. Après validation, seul le véritable logo animé reste visible. Le microphone ne démarre qu'après un toucher explicite du logo ; l'enregistrement s'arrête au deuxième toucher ou après une durée maximale de 12 secondes. L'application n'expose aucun clavier, transcription affichée, historique de discussion, caméra ou suivi permanent du microphone.

Le clip audio OPUS est temporairement conservé dans le répertoire privé de l'application sur la montre, transmis au service compagnon Zepp sur le téléphone, puis à la passerelle sécurisée Elunea. Le clip n'est pas ajouté à l'historique du Chat Elunea.

## Prestataires et finalités

- Google Gemini Transcribe 1 reçoit le clip pour produire une transcription. Elunea demande ensuite la suppression du fichier temporaire via l'API Google.
- Le texte transcrit est transmis au moteur de chat gratuit activé dans le compte Elunea afin de générer une réponse.
- Cartesia peut recevoir le texte de la réponse pour synthèse vocale MP3, uniquement lorsque la configuration Free Tier de Cartesia est explicitement confirmée dans Elunea.
- Le service compagnon conserve brièvement les segments en mémoire pendant le transfert. Les sessions expirent après trois minutes ; aucun fichier audio n'est stocké durablement par le service compagnon.

Les conditions de conservation, la sécurité, les journaux techniques et les politiques de traitement propres à Google, au moteur de chat sélectionné et à Cartesia restent applicables. Ne dictez pas d'informations sensibles que vous ne souhaitez pas transmettre à ces prestataires.

## Conservation sur la montre

Le fichier d'enregistrement est supprimé après lecture par le service compagnon. Le fichier de réponse MP3 est supprimé après lecture. En cas d'arrêt inattendu de l'application, les fichiers temporaires sont supprimés lors de la fermeture normale ; un arrêt brutal peut laisser un fichier temporaire jusqu'à son remplacement ou sa suppression manuelle/désinstallation.

Aucun texte de transcription ou historique de conversation n'est écrit dans les fichiers de l'application sur la montre.

## Appairage et sécurité

Pour associer une montre, Elunea génère un jeton aléatoire de 256 bits. La valeur en clair est présentée une seule fois à l'utilisateur. Elunea stocke uniquement le hash SHA-256 du jeton dans le registre d'appareils. Le jeton est conservé dans les paramètres de l'application Zepp sur le téléphone, et peut être révoqué depuis le compte Elunea. Un nouvel appairage révoque le jeton Amazfit précédent du compte.

Ne partagez pas le jeton. Il ne s'agit pas d'une clé Supabase et il ne doit jamais être utilisé comme jeton de session d'un autre service.

## Contrôle de l'utilisateur

L'application ne transmet rien tant qu'un enregistrement n'a pas été déclenché. Fermez l'application pour arrêter toute opération en cours. Vous pouvez révoquer l'accès de la montre depuis la page d'appairage Elunea ou supprimer l'application Zepp.

Pour toute question relative à cette politique, utilisez le contact indiqué dans le compte ou sur le site Elunea.
