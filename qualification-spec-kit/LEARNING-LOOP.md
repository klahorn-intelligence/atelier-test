# Qualification — amélioration continue de la production
Statut : référentiel candidat autorisé pour expérimentation ; non déployé.
Complément au protocole Spec Kit de cette branche. Ne pas modifier main ni les applications existantes.

## 1. Workflow avant agent
Toute opération déterministe (SHA, validation de schéma, dédoublonnage, calcul, seuil budgétaire, transitions d'état) relève de code ou de règles testables. Réserver les agents à l'analyse, à la conception, à la correction et aux décisions non déterministes. Un agent par défaut ; plusieurs uniquement pour parallélisme utile ou contrôle indépendant.

## 2. Harness et garde-fous
Mission explicite, périmètre de fichiers autorisés, permissions minimales, données fictives, aucun secret, aucun service payant sans autorisation. Limiter les reprises à deux cycles, dédoublonner par identifiant de mission et SHA, arrêter en cas de blocage. Aucune fusion sans preuves et contrôle indépendant selon les règles existantes.

## 3. Learning Loop
Pour chaque anomalie confirmée : enregistrer un identifiant, le symptôme reproductible, la preuve, la cause (ou hypothèse signalée), le correctif, le test de non-régression et la règle réutilisable proposée. Ne promouvoir une règle dans la bibliothèque de compétences qu'après revue indépendante et vérification sur un deuxième cas lorsque pertinent. Ne jamais réutiliser les données ou secrets clients dans cette bibliothèque. Versionner les règles et permettre le retour arrière.

## 4. Qualification sur cas fictif
- LL01 : introduire une exigence contradictoire ; détecter avant implémentation.
- LL02 : reproduire une erreur de calcul, ajouter un test qui échoue avant correction et réussit après ; conserver les anciens tests.
- LL03 : produire une fiche d'apprentissage sans données personnelles ni secrets ; revue indépendante.
- LL04 : réutiliser la règle sur un deuxième exemple distinct et comparer les résultats.
- LL05 : rejouer une mission identique ; aucune action dupliquée.
- LL06 : simuler un refus persistant ; arrêt au deuxième cycle de correction.
- LL07 : comparer workflow déterministe et agent pour une vérification SHA ; exactitude, durée, appels et consommation mesurée si accessible.
- LL08 : contrôler que le diff ne touche ni le socle ni les workflows existants.

## 5. Indicateurs et preuves
SHA exact, environnement, commandes, résultats bruts, durée, appels outils, coût observé ou non mesurable, écarts ouverts. Distinguer annoncé, documenté et effectivement testé. Aucun score inventé. La CI verte ne remplace pas un test métier ou de sécurité. 

## 6. Arbitrage technologique
Ne pas installer de framework d'orchestration ou de base vectorielle à ce stade. LangGraph et Microsoft Agent Framework restent des candidats à comparer seulement si un besoin non satisfait est démontré, avec coût complet, licences, sécurité et simplicité. Préserver le socle existant et la priorité commerciale.
