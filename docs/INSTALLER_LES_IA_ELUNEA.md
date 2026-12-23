# Installer et connecter les IA dans Elunea — V41

Ce guide distingue les connecteurs API configurés dans Supabase des fournisseurs utilisant un compte personnel.

## Option la plus simple : Puter avec ton compte

1. Dans le Centre des IA, trouve la carte **Puter**.
2. Clique sur **Connecter mon compte Puter** et connecte-toi dans la fenêtre officielle.
3. Lance le test sans crédit.
4. Dans les options du chat, choisis **Puter · allocation gratuite mensuelle**.
5. Le mode pris en charge est le chat individuel. Les modes équipe, ping-pong et analyse structurée continuent d’utiliser les fournisseurs serveur Elunea.

Puter fournit une allocation gratuite mensuelle à chaque compte. Elle est limitée. Quand l’allocation est épuisée, Puter demande à l’utilisateur s’il souhaite passer à une offre payante. Elunea ne paie pas les requêtes Puter et ne peut pas les facturer au propriétaire Elunea. Vérifie tes usages depuis [le tableau de bord Puter](https://puter.com/dashboard).

Les messages que tu envoies avec Puter sélectionné sont transmis directement à Puter. N’utilise pas cette route pour les contenus confidentiels sans avoir examiné les conditions de confidentialité du service.

Documentation officielle :
- [Puter.js — chat](https://docs.puter.com/AI/chat/)
- [Puter — modèle User-Pays](https://docs.puter.com/user-pays-model/)
- [Puter — connexion](https://docs.puter.com/Auth/signIn/)

## Fournisseurs API : secrets Supabase

Pour OpenRouter Free, Gemini, Groq, Cloudflare Workers AI, SambaNova, Cohere et les autres connecteurs serveur, suis la [procédure V40](https://github.com/flavien850/elunea-ai/blob/main/docs/INSTALLER_LES_IA_ELUNEA.md). Les clés API de ces services doivent être enregistrées uniquement dans [Supabase Edge Function Secrets](https://supabase.com/dashboard/project/hfosegnpsqdpadtsrdcf/functions/secrets).

Ne colle jamais une clé dans le navigateur, le code source, GitHub ou une conversation. Les drapeaux `*_FREE_CONFIRMED=true` sont réservés aux offres gratuites vérifiées. Ne définis aucun drapeau `*_BILLING_CONFIRMED=true` si tu souhaites rester en gratuit.

## Services examinés mais non ajoutés comme fournisseurs gratuits

- GitHub Models a été retiré le 30 juillet 2026.
- Cerebras propose un crédit d’essai de 5 $ qui expire après 30 jours et nécessite un moyen de paiement vérifié ; ce n’est pas un accès gratuit permanent.
- Le mode gratuit de Mistral ne fournit pas d’utilisation API.

Il vaut mieux ne pas les présenter comme des API gratuites permanentes.
