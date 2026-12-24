# Référencer Elunea dans Google

Ce guide complète les pages publiques et le sitemap ajoutés dans V70. Il ne garantit pas une position donnée : Google décide de l'exploration, de l'indexation et du classement.

## 1. Publier les pages publiques

Après fusion de la branche V70 et déploiement GitHub Pages, vérifier que ces URL s'ouvrent sans connexion :

- https://flavien850.github.io/elunea-ai/
- https://flavien850.github.io/elunea-ai/assistant-ia-gratuit.html
- https://flavien850.github.io/elunea-ai/aide.html

Vérifier également :
- https://flavien850.github.io/elunea-ai/robots.txt
- https://flavien850.github.io/elunea-ai/sitemap.xml

Le fichier robots.txt autorise l'exploration et indique le sitemap. Le sitemap énumère les trois pages publiques. Il n'est pas nécessaire d'ajouter une balise meta keywords ; privilégier un titre précis, un texte utile, des liens HTML accessibles et un contenu cohérent.

## 2. Vérifier la propriété dans Google Search Console

1. Ouvrir https://search.google.com/search-console/about avec le compte Google du propriétaire.
2. Ajouter une propriété de type **Préfixe de l'URL** avec l'adresse exacte : `https://flavien850.github.io/elunea-ai/`.
3. Choisir la méthode de validation HTML proposée par Google (fichier HTML ou balise meta).
4. Pour une balise meta, copier le jeton fourni par Google dans le `<head>` de `index.html`, publier, puis cliquer sur **Valider** dans Search Console.
5. Pour un fichier HTML, ajouter le fichier exact fourni par Google à la racine du dépôt, publier, puis cliquer sur **Valider**.
6. Conserver le jeton ou le fichier après validation : sa suppression peut faire perdre la vérification.

Cette opération nécessite le compte Google du propriétaire ; Elunea ne peut pas inventer le jeton de vérification ni valider la propriété à sa place.

## 3. Envoyer le sitemap

Dans Search Console, ouvrir **Indexation → Sitemaps**, puis envoyer :

`https://flavien850.github.io/elunea-ai/sitemap.xml`

Attendre que Google traite le sitemap. Un statut « Réussi » indique que le fichier a pu être lu ; cela ne signifie pas que toutes les URL sont déjà indexées.

## 4. Demander l'indexation des pages prioritaires

Utiliser l'outil **Inspection de l'URL** de Search Console sur :
- la page d'accueil ;
- `assistant-ia-gratuit.html` ;
- `aide.html`.

Cliquer sur **Demander une indexation** pour les pages importantes. Les délais ne sont pas garantis : l'exploration et l'indexation peuvent prendre plusieurs jours ou davantage, et une demande ne garantit pas l'inclusion dans les résultats.

## 5. Suivre les requêtes réellement utilisées

Les thèmes éditoriaux prioritaires, à employer naturellement dans les titres, descriptions et textes visibles, sont :

- assistant IA gratuit en français ;
- chat multi-IA gratuit ;
- assistant IA multi-modèles ;
- analyse de fichiers avec IA ;
- création de documents avec IA ;
- aide Arduino avec IA.

Éviter de répéter artificiellement les mêmes mots. Après quelques semaines, consulter **Performances → Résultats de recherche** pour voir les requêtes, impressions, clics et pages qui attirent réellement les visiteurs, puis améliorer le contenu qui répond le mieux à ces recherches.

## 6. Contrôles réguliers

- Vérifier les erreurs d'indexation dans Search Console.
- Vérifier que les URL canoniques restent cohérentes avec le domaine GitHub Pages.
- Laisser les pages publiques accessibles sans connexion ni exécution préalable du chat.
- Ajouter au sitemap toute nouvelle page publique utile.
- Ne pas promettre « premier sur Google » : le classement dépend de nombreux facteurs externes et évolue.

