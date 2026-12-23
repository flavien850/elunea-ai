# Installer et connecter les IA dans Elunea — V41

Ce guide distingue les connecteurs API configurés dans Supabase des fournisseurs utilisant un compte personnel.

## Option Puter : catalogue personnel de modèles gratuits

1. Dans le Centre des IA, trouve la carte **Puter**.
2. Clique sur **Connecter mon compte Puter** et connecte-toi dans la fenêtre officielle.
3. Clique sur **Actualiser les modèles gratuits**.
4. Elunea filtre le catalogue en direct : variante `:free`, prix d'entrée et de sortie explicitement présents et égaux à zéro ; si les modalités de sortie sont déclarées, le modèle doit produire du texte.
5. Choisis l'un des modèles listés.
6. Clique sur **Tester sans consommer de crédit** : le test utilise le paramètre officiel `testMode=true`.
7. Consulte **Actualiser mon allocation** pour lire le compteur mensuel de ton compte Puter.
8. Dans les options du chat, choisis **Puter · modèles explicitement gratuits**.

Si aucun modèle ne satisfait les critères, Elunea n'en sélectionne aucun à la place et bloque l'envoi Puter. Le catalogue et les variantes gratuites peuvent changer ou disparaître ; actualise-les avant utilisation.

Puter fournit une allocation mensuelle au compte, partagée avec les autres applications et services utilisés sur ce compte. La sélection d'une variante `:free` ne consomme pas de tarif par jeton selon le catalogue, mais ses propres limites d'utilisation s'appliquent. L'épuisement de l'allocation mensuelle peut affecter d'autres services Puter.

Les messages que tu envoies avec Puter sélectionné sont transmis directement à Puter. N’utilise pas cette route pour les contenus confidentiels sans avoir examiné les conditions de confidentialité du service.

Documentation officielle :
- [Puter.js — chat](https://docs.puter.com/AI/chat/)
- [Puter.js — catalogue et tarifs des modèles](https://docs.puter.com/AI/listModels/)
- [Puter — allocation et modèle User-Pays](https://docs.puter.com/user-pays-model/)
- [Puter — connexion](https://docs.puter.com/Auth/signIn/)
- [Puter — consommation mensuelle](https://docs.puter.com/Auth/getMonthlyUsage/)

## Fournisseurs API : secrets Supabase

Pour OpenRouter Free, Gemini, Groq, Cloudflare Workers AI, SambaNova, Cohere et les autres connecteurs serveur, suis la [procédure V40](https://github.com/flavien850/elunea-ai/blob/main/docs/INSTALLER_LES_IA_ELUNEA.md). Les clés API de ces services doivent être enregistrées uniquement dans [Supabase Edge Function Secrets](https://supabase.com/dashboard/project/hfosegnpsqdpadtsrdcf/functions/secrets).

Ne colle jamais une clé dans le navigateur, le code source, GitHub ou une conversation. Les drapeaux `*_FREE_CONFIRMED=true` sont réservés aux offres gratuites vérifiées. Ne définis aucun drapeau `*_BILLING_CONFIRMED=true` si tu souhaites rester en gratuit.

## Services examinés mais non ajoutés comme fournisseurs gratuits

- GitHub Models a été retiré le 30 juillet 2026.
- Cerebras propose un crédit d’essai de 5 $ qui expire après 30 jours et nécessite un moyen de paiement vérifié ; ce n’est pas un accès gratuit permanent.
- Le mode gratuit de Mistral ne fournit pas d’utilisation API.

Il vaut mieux ne pas les présenter comme des API gratuites permanentes.


## V43 : images, transcription et voix gratuites

### Images sans clé
- **Pollinations Classic** : sélectionne Pollinations dans Studio → Image. Aucun compte ou secret. Résolution 768×768 ; limite de service d’environ 45 secondes entre deux demandes par adresse IP ; un filigrane peut apparaître. La disponibilité peut varier.
- **AI Horde Images** : sélectionne AI Horde dans Studio → Image. Aucun secret à ajouter : les tâches sont calculées par des workers bénévoles et peuvent attendre dans une file.

### Cloudflare FLUX et Whisper (facultatifs)
Dans Supabase → Edge Functions → Secrets, après avoir vérifié que ton compte Cloudflare est bien Workers Free et sans facturation, ajoute :
- `CLOUDFLARE_FREE_ACCOUNT_CONFIRMED=true`
- `CLOUDFLARE_FREE_IMAGE_CONFIRMED=true` (pour FLUX image uniquement)

Ces routes utilisent l’allocation partagée de 10 000 Neurons/jour. Elunea limite FLUX à une image par utilisateur et trois requêtes Cloudflare au total par jour, compteurs partagés avec les autres usages Cloudflare. Ne définis jamais ces confirmations si le compte est Workers Paid ou peut facturer l’usage.

### Transcription audio gratuite
- **Groq Whisper** : réutilise `GROQ_API_KEY`, `GROQ_FREE_MODEL` et `GROQ_FREE_CONFIRMED=true` ; utilise le plan Free Developer et sélectionne Groq dans le menu de transcription.
- **Cloudflare Whisper** : sélectionne Cloudflare après avoir ajouté `CLOUDFLARE_FREE_ACCOUNT_CONFIRMED=true`.
- **ElevenLabs Scribe** reste une option payante et demande une confirmation avant l’appel.

La lecture vocale française du navigateur dans Parler reste l’option gratuite locale. Elle utilise les voix installées sur l’appareil.

La génération de vidéo et les maillages 3D génératifs en ligne restent des connecteurs payants/à crédits dans le Studio ; ils ne sont pas présentés comme gratuits. Le générateur OpenSCAD local et le visualiseur 3D restent disponibles sans facturation d’API.
