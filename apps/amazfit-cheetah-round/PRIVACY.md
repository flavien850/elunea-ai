# Politique de confidentialité — Elunea Vocal pour Amazfit Cheetah Round

Dernière mise à jour : 26 décembre 2026.

## Données traitées

Le microphone démarre uniquement après un toucher explicite du logo Elunea. L'enregistrement s'arrête au deuxième toucher ou après 12 secondes. Le clip OPUS est transmis au téléphone compagnon Zepp, puis à la passerelle Elunea.

## Prestataires

- Cartesia reçoit le clip audio pour transcription en français via le modèle `ink-whisper`.
- Le texte transcrit est transmis au moteur de chat configuré dans le compte Elunea afin de générer une réponse.
- Seule la réponse finale est renvoyée à la montre et affichée. La question, sa transcription et l'historique ne sont pas affichés sur la montre.
- Aucun service de synthèse vocale n'est utilisé.

Les conditions de conservation, les journaux techniques et les politiques de traitement de Cartesia et du moteur de chat sélectionné restent applicables. Évitez de dicter des informations sensibles que vous ne souhaitez pas transmettre à ces prestataires.

## Conservation

Le fichier audio temporaire est supprimé de la montre après transfert. Les segments de transfert sont conservés temporairement en mémoire par le compagnon Zepp et expirent après trois minutes. Aucun historique de conversation n'est stocké dans l'application de la montre.

## Appairage et sécurité

Elunea génère un jeton d'appareil aléatoire. La valeur en clair est présentée une seule fois ; seul son hash SHA-256 est stocké côté serveur. Le jeton est conservé dans les paramètres de l'application Zepp et peut être révoqué depuis Elunea.

