# ACDY Retail Intelligence · Guide de tournage

**Durée visée de 4 à 5 minutes.** Ouvrir http://127.0.0.1:3000/demo sur un écran 1920 × 1080. Enregistrer la fenêtre et garder la mention Démonstration visible. Avant une nouvelle prise, fermer les onglets, exécuter `npm run demo:reset` et recharger la page. Les chiffres ci-dessous supposent les réglages initiaux de 30 et 90 jours.

### 00:00 · Donner le contexte

« Yousri, imaginons qu’une marque vous demande comment est structuré le prêt-à-porter féminin à Casablanca. J’ai préparé une étude fictive pour vous montrer comment votre équipe pourrait recenser les boutiques, contrôler les informations et préparer un rapport client. »

Montrer 127 fiches, 30 enseignes et 12 quartiers. Signaler les trois doublons possibles encore comptés et les huit contradictions. Les points de la carte sont simulés. Le fond de carte correspond à Casablanca.

### 00:35 · Réduire le périmètre

Ouvrir **Cartographie**. Choisir Maârif puis Premium. Montrer les quatre résultats et télécharger le classeur avec **Excel · 4**. Cliquer sur le point **Noria Atelier · Maârif** ou sur son nom dans la liste. Déplier « Comprendre cette évaluation ». Montrer les deux signaux contradictoires. Fermer avec Échap.

Facultatif, sélectionner 1 000 m dans Rayon puis cliquer sur le fond près des points. Ouvrir le résumé de zone. Fermer et réinitialiser les filtres avant la suite.

### 01:20 · Résoudre une contradiction

Dans **Vérification des données**, ouvrir Noria Atelier · Maârif dans les contradictions. Cliquer sur **Vérification manuelle**. Conserver Téléphone, Ouvert et la date du jour. Indiquer « Exercice interne » comme source et « Confirmation simulée pour la présentation » comme commentaire. Enregistrer.

« Ici je simule un appel. La confirmation directe est plus récente que le signal de fermeture. On peut retrouver la date, le motif et l’analyste qui a enregistré cette décision. »

Revenir à la vue d’ensemble. Le nombre de fiches confirmées ou probables passe à 77, les dossiers à vérifier à 35 et les contradictions à 7.

### 02:05 · Comparer les réseaux

Ouvrir **Analyse concurrentielle**. Montrer les trois enseignes présélectionnées, la couverture en rue et en galerie, puis la matrice par quartier. Dans **Analyse territoriale**, comparer Maârif et Gauthier. Ouvrir « Étudier une implantation » et choisir Premium.

« On peut repérer les zones à visiter. Pour recommander un emplacement, il faudra encore mesurer le passage, les loyers et la demande. »

### 02:50 · Vérifier une réponse

Dans **Assistant d’analyse**, cliquer sur la question concernant les quartiers et les enseignes premium. Lire l’effectif et le classement. Ouvrir une ligne pour remonter aux sources. Fermer, puis ajouter la réponse au rapport. Le mode local fonctionne sans clé API.

### 03:30 · Livrer l’étude

Dans **Rapports et exports**, conserver toutes les sections. Générer le PDF et ouvrir le téléchargement. Montrer la synthèse, la carte schématique, la fiabilité et les références en annexe. Ouvrir le fichier Excel filtré enregistré plus tôt et montrer ses quatre lignes dans « Points de vente ».

### 04:10 · Créer une autre étude

**Études de marché → Nouvelle étude**. Saisir « Casablanca · Sélection premium », conserver la ville et le secteur, choisir Toute la ville puis Premium. Conserver Démonstration et lancer l’analyse. Pour illustrer le passage au réel, basculer ensuite sur « Prêt-à-porter féminin · Terrain ». Montrer **Points de vente → Importer → Modèle CSV**. Laisser la base terrain vide.

« Quelle étude en cours chez ACDY gagnerait le plus de temps si on commençait avec votre propre fichier de points de vente ? »
