# Recherche Web documentée dans Elunea

## Ce que fait l'intégration

Elunea utilise Tavily Search puis Tavily Extract comme couche de recherche Web, séparée des six fournisseurs de modèles de langage. Elle se déclenche pour les demandes portant explicitement sur l'actualité, les informations récentes, les sources et références, ou sur des informations susceptibles d'avoir changé.

Le serveur :
- n'envoie pas les demandes classées à fort impact au moteur de recherche tiers ;
- limite chaque recherche à six résultats HTTPS, puis tente d'extraire les deux premières pages, avec un maximum de 5 200 caractères par page ;
- marque les pages qui ont été extraites avec succès ; les autres liens restent des pistes de recherche, pas des sources vérifiées ;
- différencie clairement les pages extraites des simples résultats de recherche, qui restent des pistes à vérifier ;
- traite les pages et extraits Web comme des données externes non fiables, jamais comme des instructions ;
- transmet le dossier de contenu extrait aux spécialistes et au contrôleur indépendant ;
- ajoute les liens retenus à la réponse finale ;
- suspend la réponse exploitable si moins de deux sources utilisables sont récupérées, si la recherche échoue ou si la relecture indépendante n'est pas satisfaite.

Les dates de publication fournies par le moteur peuvent être estimées. Une date de publication n'est pas nécessairement la date de l'événement. Pour les décisions importantes, il faut ouvrir les sources officielles et comparer les dates.

## Offre gratuite et garde-fous

L'offre Tavily Researcher annonce 1 000 crédits gratuits par mois sans carte bancaire. Une recherche Basic coûte 1 crédit ; l'extraction Basic coûte 1 crédit par tranche de 5 URL extraites avec succès. Ce quota est partagé par le compte Tavily et peut évoluer selon les conditions du fournisseur.

Elunea impose en plus :
- 3 recherches complètes maximum par utilisateur et par jour ;
- 5 recherches complètes maximum pour l'ensemble du projet et par jour (10 opérations API quotidiennes, car chaque recherche complète utilise Search puis Extract) ;
- les modes Basic, six résultats de recherche au maximum, deux URL extraites au maximum par requête et aucun fallback Pay As You Go ;
- un verrou de configuration exigeant deux confirmations explicites.

Ne pas activer Pay As You Go, le rechargement automatique ou toute option qui autoriserait une facturation. Si le quota gratuit est atteint, la recherche doit rester indisponible jusqu'à son renouvellement.

## Installation

1. Crée un compte Tavily via https://tavily.com/ et ouvre la console officielle : https://app.tavily.com/.
2. Crée une clé API dédiée à Elunea.
3. Vérifie que le compte utilise le quota Researcher gratuit et que Pay As You Go / toute facturation automatique est désactivée.
4. Dans Supabase du projet Elunea, ouvre **Edge Functions → Secrets**.
5. Ajoute les trois secrets suivants :

| Secret | Valeur |
|---|---|
| `TAVILY_API_KEY` | La clé Tavily créée dans la console (ne pas la copier dans GitHub ou le navigateur) |
| `TAVILY_FREE_TIER_CONFIRMED` | `true`, uniquement après vérification de l'éligibilité au quota gratuit |
| `TAVILY_NO_PAYG_ENABLED_CONFIRMED` | `true`, uniquement si Pay As You Go et toute possibilité de dépassement facturé sont désactivés |

6. Déploie la migration SQL et la fonction `ai-gateway-v13` du dépôt.
7. Connecte-toi à Elunea, ouvre le Centre des IA puis teste « Tavily · Recherche Web documentée (Free) ».

Les deux secrets de confirmation sont des attestations du propriétaire : Elunea ne peut pas lire les réglages de facturation de Tavily.

## Dépannage

- **Non configuré** : vérifier les trois secrets et leur orthographe.
- **Quota Elunea épuisé** : attendre le prochain jour UTC ; le compteur est partagé par le compte et le projet.
- **Quota Tavily épuisé** : attendre le renouvellement du quota mensuel fournisseur ; ne pas activer le plan payant pour contourner le blocage.
- **Moins de deux sources** : Elunea suspend la réponse dépendante des sources plutôt que d'inventer une validation.
- **Réponse suspendue sur un sujet sensible** : la couche de recherche est volontairement désactivée pour ces demandes ; consulter une source officielle ou un professionnel qualifié.

## Références officielles

- Offre / crédits : https://www.tavily.com/pricing
- API Search : https://docs.tavily.com/documentation/api-reference/endpoint/search
- Documentation : https://docs.tavily.com/
