# Atelier de création collectif Elunea V91

## Fonctionnement

L’atelier reçoit un brief et le transmet au routeur multi-IA en mode strictement gratuit. Il répartit le travail entre huit rôles : architecte du projet, recherche/documentation, recherche d’images et direction artistique, rédaction, développement et format, conception graphique/3D, intégration, contrôle qualité. Le routeur distribue ces rôles aux fournisseurs gratuits effectivement configurés ; le nombre réel de rôles et de fournisseurs dépend de leurs disponibilités et quotas. Une synthèse doit passer la relecture indépendante avant tout export.

## Recherche d’images et de références

- Openverse : recherche d’images du domaine public et sous licences ouvertes ; l’API anonyme est soumise à des limites de débit et de pagination.
- Wikimedia Commons : recherche de fichiers et récupération des URL, descriptions et métadonnées de licence via l’API MediaWiki.
- Google Images et Bing Images : liens ouvrant les recherches dans le navigateur. Elunea ne scrape pas les résultats Google/Bing.
- Les références choisies sont transmises aux rôles de recherche et de direction artistique avec titre, URL, auteur, page source et licence. Le créateur doit vérifier les obligations d’attribution et d’usage avant publication ; l’indexation par Openverse ne remplace pas un contrôle juridique de la licence.

L’API Google Custom Search JSON ne convient pas à une nouvelle installation : Google l’a fermée aux nouveaux clients et annonce une transition des clients existants au 1er janvier 2027. La recherche d’images automatisée intégrée repose donc sur Openverse et Wikimedia Commons.

## Fichiers pris en charge

L’atelier sait générer des fichiers texte/source et plusieurs formats structurés : HTML, CSS, JS, TS, Python, JSON, CSV, Markdown, SVG, OpenSCAD, PDF texte simple, DOCX, XLSX et PPTX. Plusieurs fichiers sont emballés dans un ZIP. Le Studio conserve aussi son générateur local de fichiers et l’analyse des fichiers importés.

Le générateur ne peut pas fabriquer correctement n’importe quel format binaire ou propriétaire à partir de texte. Les exécutables, archives propriétaires, projets natifs de logiciels commerciaux, images/vidéos générées par API, maillages GLB/STL binaires ou CAO native demandent un générateur adapté ou un logiciel local. Aucun rendu 3D payant n’est appelé en V91.

Pour la 3D, le collectif produit un script SCAD paramétrique. OpenSCAD peut ensuite exporter en STL, 3MF, DXF, SVG ou d’autres formats par son interface ou sa ligne de commande. Le résultat doit être rendu, vérifié dimensionnellement et contrôlé pour l’impression avant fabrication.

## Coût et sécurité

- Les demandes passent avec le mode freeOnly activé et le mode zéro dépense de la passerelle.
- Aucun fournisseur d’image/vidéo/3D payant n’est appelé ; Runway, Meshy, fal.ai, Replicate et Tripo restent bloqués.
- Les images externes sont référencées par URL et attribution ; elles ne sont pas téléchargées automatiquement ni réhébergées.
- Les exports sont assemblés dans le navigateur ; aucun service payant de conversion documentaire n’est utilisé.
- Une synthèse qui échoue au contrôle indépendant n’est pas exportée.
- Les modèles peuvent produire des erreurs ; les livrables doivent être relus et, pour le code/CAO, testés dans les logiciels cibles.

## Sources techniques

- Openverse API : https://api.openverse.org/v1/ (accès anonyme avec limites d’usage).
- Documentation Openverse images : https://wordpress.github.io/openverse-api/reference/api/docs.html
- Wikimedia MediaWiki API Imageinfo : https://www.mediawiki.org/wiki/API:Imageinfo
- OpenSCAD ligne de commande et export : https://files.openscad.org/documentation/manual/Using_OpenSCAD_in_a_command_line_environment.html
- Google Custom Search JSON API : https://developers.google.com/custom-search/v1/overview
