# ACDY Retail Intelligence

Démonstrateur local en français pour Yousri Hajri. L’identité graphique est une proposition indépendante. Les enseignes, leurs adresses et tous les signaux de la démonstration sont fictifs. Le jeu de données ne constitue pas une étude commerciale de Casablanca.

## Démarrage

Extraire entièrement le ZIP dans un dossier accessible en écriture. Installer Node.js 24 LTS et npm. Ouvrir un terminal dans le dossier contenant package.json. Le premier téléchargement des dépendances nécessite Internet.

```sh
npm ci
npm run db:setup
npm run build
npm start
```

Ouvrir http://127.0.0.1:3000/demo dans Chrome ou Edge. Pour le développement, utiliser `npm run dev` à la place des deux dernières lignes. Fermer le serveur avec Ctrl+C. Un avertissement expérimental de Node relatif à SQLite est possible. Aucun compte ou abonnement requis. Ne pas ouvrir les fichiers TSX directement dans le navigateur.

Consulter DEMO_GUIDE.md pour la présentation. Le bouton plein écran dans la barre supérieure réduit la navigation. Ctrl+K ouvre la recherche, Échap referme le panneau latéral. Pour relancer une prise, utiliser `npm run demo:reset`, puis recharger /demo. Cette commande restaure la seule étude initiale fictive. Les copies, les paramètres et l’étude terrain sont conservés. La route / charge la dernière étude sélectionnée ou le choix par défaut.

## Ce qui est disponible localement

- Douze écrans, création en cinq étapes, copie, renommage, archivage et suppression des études créées. Les deux études initiales sont protégées contre la suppression.
- Étude fictive déterministe de 127 fiches dont trois doublons possibles, 30 enseignes et 12 quartiers. Les dates sont relatives au jour de création. Les compteurs incluent les doublons avant arbitrage.
- Fond cartographique local de Casablanca, couches, filtres, recherche, rayon géodésique, fiches et historique. Les coordonnées simulées ne désignent aucun commerce réel. Le fond local a une emprise et une résolution fixes. Hors emprise, les points restent positionnés sans rues. Les couleurs par enseigne se répètent au-delà de sept marques.
- Comparaison des enseignes et quartiers, matrice, hypothèses de test commercial. Le seuil divise les frais fixes par la marge unitaire puis arrondit à l’entier supérieur. Les critères qualitatifs sont des notes de cadrage. Le classement utilise les implantations recensées du segment, de la zone et du format retenus.
- Assistant local à règles en français. Utiliser les suggestions et noms connus. Les formulations libres peuvent être mal comprises. Vérifier le périmètre dans la liste jointe. L’historique de questions et les analyses ajoutées au rapport durent le temps de la session. Refaire les analyses après changement des filtres. Les notes de fiche et les vérifications persistent en base.
- Le centre de rapports génère PDF A4, Excel à sept feuilles et CSV UTF-8. Les cases de section s’appliquent au PDF. Les lignes cochées priment sur le périmètre filtré. « Étude complète » retire filtres et sélection. Les fichiers exemples du dossier exemples sont issus du parcours de test. Le classeur filtré précède le contrôle simulé du PDF.

## Données réelles et import

L’étude Terrain démarre vide. Aucun accès à un fournisseur de données commerciales autorisé n’a été configuré. Utiliser des sources autorisées et documenter chaque observation. Vérifier le mode avant toute saisie. L’application rejette les exports fictifs portant la classification de la démo dans le mode réel. Elle ne peut pas certifier la provenance d’un fichier arbitraire.

1. Sélectionner Terrain, ouvrir Points de vente puis Importer. Télécharger public/modele.csv. Utiliser des en-têtes uniques en première ligne et des coordonnées décimales avec point. Pour Excel, utiliser la feuille Points de vente ou la première feuille.
2. Fournir name et brand. Les coordonnées sont facultatives, par paire lat/lng. Laisser les inconnues vides. Pour documenter une preuve, fournir ensemble source (URL réelle ou origine), date (AAAA-MM-JJ), kind et result. Employer exactement les choix de l’interface.
3. Méthodes admises : Téléphone, Visite terrain, Localisateur, Annuaire, Google Places, Avis, Réseau social, Annonce officielle, Autre. Résultats admis : Ouvert, Fermeture temporaire, Fermeture définitive, À vérifier, Contexte.
4. Contrôler le mappage, l’aperçu et le nombre de lignes écartées. Les correspondances peuvent être ignorées ou importées pour examen. Une fusion conserve les champs de la première fiche et rattache les preuves de la seconde. Sauvegarder la base avant les fusions. L’import du répertoire seul ne restaure pas l’historique des preuves.
5. Ajouter les autres sources depuis la fiche par Vérification manuelle. Les sites officiels et annuaires sont pris en charge par saisie ou import documenté.

## Règles et limites

Le moteur utilise la date courante UTC. Un contrôle téléphonique ou terrain positif de 30 jours au plus confirme l’activité si aucune fermeture aussi récente ne le contredit. Deux origines distinctes concordantes sur 90 jours peuvent indiquer une activité probable. Deux avis seuls ne suffisent pas. Les URL sont regroupées par domaine et les références textuelles par libellé normalisé. Le rattachement à la bonne succursale et l’indépendance réelle des sources demandent une validation humaine. Une contradiction non arbitrée impose un contrôle. Une fermeture crédible est signalée dans la fenêtre de fraîcheur. Ces règles qualitatives sont paramétrables. Les contrôles expirent au fil du temps. Les dates choisies à la création servent de métadonnées.

## Options externes

Copier .env.example vers .env.local et redémarrer le serveur. Aucune clé ne doit être envoyée au navigateur ou ajoutée au ZIP.

- GOOGLE_PLACES_API_KEY active dans Sources en mode réel une recherche textuelle Google Places avec ville et quartier. Autoriser Places API (New), configurer la facturation, les restrictions et quotas côté fournisseur. PLACES_PER_MINUTE règle l’espacement minimal par processus. Résultats transitoires, sans synchronisation ni archivage automatique. Vérifier les conditions de stockage et d’attribution avant tout usage public.
- OPENAI_API_KEY et OPENAI_MODEL permettent de sélectionner un type de requête parmi une liste fermée. Activer également l’option dans Paramètres. Seule la question est transmise au modèle. Les calculs restent locaux. Ne pas inclure de données confidentielles dans la question.
- Ces deux connecteurs n’ont pas été testés avec des clés actives. Les flux automatisés des centres commerciaux et des marques demanderaient des intégrations propriétaires.

## Architecture et validation

Next.js App Router, React, TypeScript strict, CSS personnalisé, Lucide, Leaflet, ExcelJS, Papa Parse, pdfmake et SQLite via node:sqlite. Les routes d’interface utilisent une réécriture Next et l’historique du navigateur. Le serveur utilise app/api/route.ts et db.mjs. migration.sql est appliqué au démarrage. Les études, fiches, entités et observations sont stockées dans acdy.sqlite. Les paramètres, métadonnées et champs complémentaires utilisent du JSON. Les analyses sont calculées sur les enregistrements chargés en mémoire. Pour sauvegarder, arrêter le serveur et copier acdy.sqlite.

Cette version vise un analyste local sur un poste de confiance. Ne pas exposer l’API sur Internet. Une exploitation multi-utilisateur demanderait authentification, autorisations, validation serveur renforcée, suivi des imports et rapports, adaptation PostgreSQL et gestion des écritures concurrentes. Les petites études sont traitées en une seule opération. Les fichiers de grande taille, les couvertures cartographiques nationales et les recherches libres complexes dépassent le périmètre testé.

```sh
npm test
npm run check
npm run lint
npm run build
```

Sept tests unitaires Node. Le scénario Chromium facultatif utilise Python et Playwright. Dans une copie de test, exécuter npm run demo:reset puis démarrer le serveur de production. Dans un autre terminal, lancer les commandes suivantes. Le scénario modifie une vérification fictive, produit des captures et crée puis supprime une étude temporaire. Utiliser une copie vierge et réinitialiser ensuite.

```sh
python -m pip install playwright
python -m playwright install chromium
python walkthrough.py
```

Captures dans screenshots. Les téléchargements de test sont dans le dossier temporaire indiqué en fin de parcours. Les tests réalisés sous Linux avec Node 24 ont couvert les douze écrans, cinq dimensions du tableau de bord, les couches de carte, le rayon, les comparaisons, les suggestions, une vérification, la persistance, la fusion, les exports, l’import CSV et l’aperçu Excel.

## Crédits

Fond local rendu à partir des tuiles vectorielles OpenFreeMap / OpenMapTiles. Données © contributeurs OpenStreetMap, ODbL 1.0. https://www.openstreetmap.org/copyright · https://openfreemap.org/ · https://openmaptiles.org/ . Conserver les attributions visibles. Inter est distribué par Fontsource sous licence SIL OFL. Les autres bibliothèques conservent leurs licences respectives.
