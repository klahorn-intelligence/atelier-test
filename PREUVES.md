# PREUVES — chaîne de production de la démonstration « Agence Démo »

Chaque module suit la même chaîne : mission → branche → SHA de tête → ci → avis du contrôleur → fusion → déploiement → contrôle en ligne.
Toutes les données du dépôt sont FICTIVES. Le registre détaillé des échanges est tenu hors du dépôt.

| Module | Mission | Branche | SHA de tête | ci | Avis du contrôleur | Fusion (SHA) | Contrôle en ligne |
|---|---|---|---|---|---|---|---|
| M0 socle technique | Mission M0 | m0-socle | 4a0dc27 | success | VALIDÉ 4a0dc27 | 90f623a | version.json = 90f623a |
| M1 rappels et agenda (démo prioritaire) | Mission M1 | m1 | 813347f, puis correction (SHA dans la PR) | success (813347f) | REFUSÉ 813347f, corrigé | à inscrire | à inscrire |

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

## M1 — ce qui est construit (priorité démonstration)

- Fiche : bouton « Appeler » = lien `tel:` affiché seulement avec accord ; aucun appel automatique (le geste reste à l'utilisateur). Liste → fiche → Appeler : 2 gestes.
- « Noter un contact » (appel, message, visite) : résultat cohérent avec le type, note facultative, **échéance du prochain suivi obligatoire** (ni vide, ni passée, ni date inexistante).
- Effets d'une saisie : historique de la fiche mis à jour ; seul le rappel concerné est traité (il sort de « À rappeler » et des retards), les autres rappels de la personne restent inchangés ; choix du rappel demandé s'il y en a plusieurs ; nouvelle échéance dans les rappels ; une « Nouvelle demande » passe à « À rappeler » (sortie des Nouveaux) ; dernier contact à jour ; une visite faite ou annulée quitte l'agenda.
- Retour au contexte : « Noter » ouvert depuis une liste revient à la fiche, dont le Retour ramène à la liste d'origine.
- Contacts rapides : « + Nouveau contact » (Acheteur ou Estimation immobilière, téléphone 10 chiffres, accord d'appel, premier suivi obligatoire) ; même téléphone : doublon refusé ; même nom seul : homonyme créé et signalé.
- Lien acheteur–bien (« Biens proposés à cet acheteur ») et lien carte `geo:` sur l'adresse du bien, sans lecture de la position.
- Saisie invalide : erreurs annoncées (role="alert"), aucune valeur saisie perdue.

## M1 — tests

- Ajoutés à `tests/m0.test.mjs` (déjà exécuté par `ci` et `deploy`) : 28 contrôles M1-01 à M1-28, puis 7 (M1-29 à M1-35) après le refus du contrôleur : homonymes, et deux rappels pour deux biens. M1-17 ajusté à la règle demandée (le doublon avéré se juge au téléphone). Aucun test M0 retiré ni modifié (67 + 35 = 102 ; `page.test.mjs` 6/6).
- Parcours automatisé hors ci (Chromium, 360 px et 1280 px) : à rappeler → fiche → `tel:` → noter sans échéance (refus, note conservée) → noter → retour fiche → Retour liste d'origine ; nouvelle demande notée → pastille 1 → 0 ; association d'un bien ; création d'un doublon (refus, nom conservé) puis d'un contact ; 0 débordement, 0 erreur JavaScript.

## M1 — limites

- Saisies en mémoire de la page seulement : un rechargement revient au jeu fictif (aucune donnée enregistrée ni envoyée).
- Non construit : échéances de mandats dans l'agenda (R13), planification d'une visite avec heure, Publication et Site Internet (simulés). Téléphone Samsung réel et lecteur d'écran : NON TESTÉ.
