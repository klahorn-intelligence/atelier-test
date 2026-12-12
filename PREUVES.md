# PREUVES — chaîne de production de la démonstration « Agence Démo »

Chaque module suit la même chaîne : mission → branche → SHA de tête → ci → avis du contrôleur → fusion → déploiement → contrôle en ligne.
Toutes les données du dépôt sont FICTIVES. Le registre détaillé des échanges est tenu hors du dépôt.

| Module | Mission | Branche | SHA de tête | ci | Avis du contrôleur | Fusion (SHA) | Contrôle en ligne |
|---|---|---|---|---|---|---|---|
| M0 socle technique | Mission M0 | m0-socle | 4a0dc27 | success | VALIDÉ 4a0dc27 | 90f623a | version.json = 90f623a |
| M1 rappels et agenda (démo prioritaire) | Mission M1 | m1 | 3908759 | success | VALIDÉ 3908759 | eeb2093 | en ligne |
| M2 contacts rapides | Mission 450 | m2 | SHA de tête dans la PR | à constater dans la PR | en attente | — | — |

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

## M2 — ce qui est construit (mission 450, partie de main eeb2093)

- Recherche : nom, téléphone (partiel, espaces ignorés) ou adresse électronique, sans accent ni majuscule ; filtre Tous / Acheteurs / Estimations / Les deux ; recherche et filtre conservés au retour d'une fiche.
- Double rôle sans double fiche (R9) : bouton « Ajouter le rôle … à cette fiche » ; la création d'une personne déjà connue sous un autre rôle est refusée et oriente vers sa fiche.
- Historique commercial (REF-07, R14) : chronologie complète de la fiche (échanges, offres, mandats), affaires closes signalées et consultables (jeu fictif complété : un bien vendu, un mandat clos, une offre refusée).
- Recherche sans bien précis : un acheteur créé avec un budget reçoit une recherche « à préciser » liée à aucun bien.
- Anciens contacts à reprendre (REF-06) : sans contact depuis N jours (90 par défaut, réglable à l'écran), recherche active ou en pause, raison affichée ; « Créer le rappel » en un geste (rappel du jour) ; sans accord : signalé, aucune relance ; jamais deux rappels ouverts.
- Nouveau contact : nom, téléphone, adresse (facultative), rôle, accord, budgets (acheteur), prix et surface (estimation), premier suivi ; signal doublon pendant la saisie.
- Contrôles de saisie (CR-27, R15) : champs obligatoires, téléphone et adresse mal formés, budget minimal supérieur au maximal, rappel passé, prix, surface ou budget négatifs, valeur non numérique ; toutes les erreurs annoncées ensemble, aucune valeur tapée perdue, rien n'est créé.
- Doublons : même téléphone ou même adresse (espaces et majuscules ignorés) = refus clair, aucun doublon créé ; même nom seul = homonyme créé et signalé, jamais fusionné automatiquement (règle M1-29 validée, conservée).

## M2 — tests

- Ajoutés à `tests/m0.test.mjs` (seul fichier exécuté par `ci` et `deploy`) : 36 contrôles M2-01 à M2-36. Aucun test M0/M1 retiré ni modifié : 102 + 36 = 138/138 ; `page.test.mjs` 6/6.
- Correspondance avec la recette (à confirmer par le contrôleur, définitions CR-04 à CR-16 non relues ici) : CR-27 → M2-19 à M2-31 ; REF-02 → M2-01 à M2-05 ; REF-07/R14 → M2-06 à M2-09 ; R9 → M2-10 à M2-12 ; REF-06 → M2-13 à M2-18 ; R15/EXG-E04 → M2-24, M2-33.
- Parcours automatisé hors ci (Chromium, 360 px et 1280 px) : recherche et filtre, relance d'un ancien contact, retour avec recherche conservée, signal homonyme puis doublon téléphone, refus budget min > max avec saisie conservée, création (environ 0,2 s en automatique), ajout de rôle, historique avec affaires closes ; 0 débordement, 0 cible sous 44 px, 0 erreur JavaScript.

## M2 — limites et cas reportés

- Saisies en mémoire seulement ; aucune persistance ni raccord au site (EST-001 hors périmètre).
- « Nouveau contact en moins de 30 s » : mesuré seulement en automatique ; chronométrage humain NON FAIT.
- Recette physique Mac et Samsung, lecteur d'écran : NON RÉALISÉES.
- Reportés : archivage d'une fiche et suppression à la demande (REF-10, module concerné) ; rapprochement manuel de deux fiches homonymes ; prix et surface négatifs sur un bien (saisie de biens = module 4) ; budget min > max dans une recherche existante modifiée (module 3). Non déclarés PASS.

## M2-b — retour de recette physique du fondateur (11.12.2026)

- Constat (Samsung) : le nouveau contact ne proposait que « Acheteur » et « Estimation immobilière » ; « Vend son bien » manquait.
- Correction : choix « Vend son bien » ajouté ; même rôle propriétaire (une seule fiche, double rôle inchangé), étape « Vend son bien — mise en vente à préparer », étiquette « Vend son bien » et « Prix souhaité » sur la fiche, filtre « Propriétaires (estimation ou vente) ». Aucun test existant retiré ni modifié.
- Tests : 4 contrôles ajoutés (M2-37 à M2-40) ; `m0.test.mjs` 142/142, `page.test.mjs` 6/6 ; parcours Chromium 360 px : création d'un vendeur fictif, 0 débordement, 0 erreur JavaScript.

## M2-c — correction du REFUSÉ d'EVE sur 670de35 (12.12.2026, exécuteur cloud)

- Écart 1, numéros suisses : le format local (0 + 9 chiffres) et le format international (indicatif 41 précédé de « plus » ou de 00, + 9 chiffres) sont acceptés et ramenés à une forme normalisée unique (10 chiffres, format local). Anti-doublon, signal pendant la saisie, recherche et lien d'appel comparent cette forme : un même numéro saisi dans l'un ou l'autre format est refusé comme doublon, dans les deux sens. Formats étrangers, incomplets ou avec lettres refusés avec un message expliquant les deux formats ; la saisie invalide reste dans les champs. Deux homonymes aux coordonnées distinctes restent deux fiches signalées.
- Écart 2, intention de vente sur une fiche existante : un acheteur peut recevoir « Vend son bien » (bouton dédié à côté de « Estimation immobilière ») ; un propriétaire en estimation peut déclarer « Il vend son bien ». Même fiche, rôles, étape acheteur, prix et surface, historique et rappels conservés ; trace « Intention de vente » sans échéance dans l'historique (aucun rappel créé ni clos) ; étape « Vend son bien — mise en vente à préparer », jamais « En vente » ni publication sans mandat ; vente déjà engagée (En vente, Mandat signé) refusée sans modification ; seconde déclaration refusée.
- Historique : à date égale, l'élément enregistré en dernier passe en tête (règle « la plus récente d'abord » précisée).
- Test existant adapté (un seul) : M2-11 utilisait « vendeur » comme exemple de rôle inconnu à l'ajout ; ce rôle est désormais valide par décision d'EVE (n°468), l'exemple devient « locataire ». Aucun autre test M0/M1/M2 retiré ni modifié.
- Tests : 10 contrôles ajoutés (M2-41 à M2-50) ; `m0.test.mjs` 152/152, `page.test.mjs` 6/6 (dont contrôle de confidentialité : aucun numéro réel ni indicatif écrit en clair dans le paquet).
- Parcours Chromium hors ci (fichier construit) : fiche d'un acheteur → « Ajouter « Vend son bien » » → étiquettes Acheteur + Vend son bien, message de confirmation ; numéro international incomplet refusé, valeur conservée dans le champ ; numéro international complet signalé comme doublon d'un contact enregistré au format local ; 0 erreur JavaScript.
- Limites : recette physique de ces deux cas NON REFAITE (à la demande d'EVE, pas de nouveau test fondateur maintenant).
