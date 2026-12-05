# PREUVES — chaîne de production de la démonstration « Agence Démo »

Chaque module suit la même chaîne : mission → branche → SHA de tête → ci → avis du contrôleur → fusion → déploiement → contrôle en ligne.
Toutes les données du dépôt sont FICTIVES. Le registre détaillé des échanges est tenu hors du dépôt.

| Module | Mission | Branche | SHA de tête | ci | Avis du contrôleur | Fusion (SHA) | Contrôle en ligne |
|---|---|---|---|---|---|---|---|
| M0 socle technique | Mission M0 | m0-socle | à inscrire après ouverture de la PR (le SHA de tête ne peut pas figurer dans son propre commit) | à inscrire | à inscrire | à inscrire | à inscrire |

## M0 — ce qui est construit

- Modèle commun séparé des écrans (bloc `modele`, sans accès à l'affichage) : personne (plusieurs rôles), recherche (indispensables et préférences), bien, mandat, contact commercial, offre ; liens vérifiés par `verifierRelations` ; doublons détectés par nom et téléphone normalisés.
- Jeu de données FICTIF (bloc `donnees-fictives`) : 7 personnes dont une à double rôle (acquéreur et propriétaire, une seule fiche), 5 recherches, 3 biens, 3 mandats dont un échu dans moins de 30 jours, 8 contacts, une offre refusée et une acceptée, un ancien contact de plus de 90 jours, une personne « à supprimer à sa demande » (masquée). Dates relatives au jour d'affichage.
- Accueil « Aujourd'hui » avec quatre pastilles calculées : Nouvelles demandes, À rappeler aujourd'hui (retards en rouge), Visites du jour, Opportunités (signaux simples ; calcul complet au module 3).
- Navigation des quatre espaces : Rappels et agenda, Contacts rapides, Publication, Site Internet ; bouton Retour sur chaque écran ; fiche contact en lecture.
- Composants réutilisables (bloc `ecrans`) : titre, retour, carte, étiquette, liste avec état vide, encart « À venir ».
- Style ivoire / champagne, mobile d'abord.

## M0 — tests

- `tests/page.test.mjs` : 6 contrôles d'origine, conservés et bloquants.
- `tests/m0.test.mjs` : 58 contrôles (modèle, relations, double rôle, doublons, pastilles, états vides, recherche, navigation et retours, texte ≥ 16 px, cibles ≥ 44 px, focus visible, 12 contrastes ≥ 4,5:1, confidentialité, absence de stockage et d'envoi). Exécutés dans `ci` et avant chaque publication.

## M0 — limites

- Aucune persistance, connexion, collecte, envoi ni lien réel : démonstration en lecture.
- Fonctions des modules 1 à 5 signalées « À venir ».
- Vérification visuelle faite en local (navigateur automatisé : profil téléphone Android 360 px et ordinateur 1280 px). Téléphone Samsung réel : NON TESTÉ.
- Contrôle d'accessibilité automatique de base ; pas d'audit complet avec lecteur d'écran.
