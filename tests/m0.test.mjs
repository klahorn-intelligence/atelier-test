// Mission M0 — socle technique. Tests sans dépendance, exécutés sur le paquet construit (dist/).
// Couvre : modèle, relations, double rôle, pastilles, navigation, accessibilité de base, confidentialité.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('dist/index.html', 'utf8');
let failed = 0, total = 0;
function check(name, ok, detail) {
  total++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
}
function bloc(id) {
  const m = html.match(new RegExp(`<script id="${id}"[^>]*>([\\s\\S]*?)</script>`));
  return m ? m[1] : null;
}

// --- Séparation modèle / écrans ---
const srcModele = bloc('modele');
const srcDonnees = bloc('donnees-fictives');
const srcEcrans = bloc('ecrans');
check('M0-01 blocs séparés : données, modèle, écrans', !!(srcModele && srcDonnees && srcEcrans));
check('M0-02 le modèle ne touche pas à l\'écran (ni document, ni innerHTML)', !/document\.|innerHTML|addEventListener/.test(srcModele));

const ctx = { console };
vm.createContext(ctx);
vm.runInContext(srcModele, ctx);
const M = ctx.Modele;
const jeu = JSON.parse(srcDonnees);
const JOUR = '2026-12-05';
const m = M.creer(jeu, JOUR);

// --- Jeu fictif ---
check('M0-03 jeu marqué FICTIF', jeu.marque === 'FICTIF' && html.includes('FICTIVES'));
check('M0-04 aucune adresse sans mention (FICTIF)', jeu.biens.every((b) => b.adresse.includes('(FICTIF)')));
check('M0-05 téléphones fictifs (000 …)', jeu.personnes.every((p) => /^000 /.test(p.telephone)));

// --- Modèle et relations ---
const erreurs = M.verifierRelations(m);
check('M0-06 relations cohérentes (0 erreur)', erreurs.length === 0, erreurs.join(' ; '));
for (const col of ['personnes', 'recherches', 'biens', 'mandats', 'contacts', 'offres']) {
  check(`M0-07 collection ${col} présente et indexée`, Array.isArray(m[col]) && m[col].length > 0 && m[col].every((o) => m.index[col][o.id] === o));
}
const casse = M.creer(JSON.parse(srcDonnees), JOUR);
casse.biens[0].proprietaire = 'p1';
check('M0-08 une relation incohérente est détectée', M.verifierRelations(casse).length > 0);

// --- Double rôle sans duplication (R9) ---
const doubles = m.personnes.filter((p) => p.roles.includes('acquereur') && p.roles.includes('proprietaire'));
check('M0-09 au moins une personne à double rôle', doubles.length >= 1);
const d = doubles[0];
const f = M.fiche(m, d.id);
check('M0-10 double rôle : une seule fiche porte recherche ET bien', f && f.recherches.length >= 1 && f.biens.length >= 1);
check('M0-11 aucun doublon de personne (nom ou téléphone)', M.doublons(m).length === 0);
const avecDoublon = M.creer(JSON.parse(srcDonnees), JOUR);
avecDoublon.personnes.push(Object.assign({}, avecDoublon.personnes[0], { id: 'px', nom: '  ALICE   fictif ' }));
const dbl = M.doublons(avecDoublon);
check('M0-12 doublon détecté malgré espaces et majuscules (nom et téléphone)', dbl.length === 1 && dbl[0].champs.join(',') === 'nom,telephone', JSON.stringify(dbl));

// --- Pastilles (REF-01) issues du jeu ---
const n = M.pastilles(m);
check('M0-13 pastille Nouvelles demandes = 1', n.nouvellesDemandes === 1, JSON.stringify(n));
check('M0-14 pastille À rappeler aujourd\'hui = 3 dont 1 en retard', n.aRappeler === 3 && n.enRetard === 1, JSON.stringify(n));
check('M0-15 pastille Visites du jour = 1', n.visitesDuJour === 1, JSON.stringify(n));
check('M0-16 pastille Opportunités = 2 (mandat bientôt échu + ancien contact)', n.opportunites === 2, JSON.stringify(n));
const rp = M.rappels(m);
check('M0-17 retards en tête de liste', rp[0].groupe === 'retard');
const vide = M.creer({ marque: 'FICTIF', personnes: [], recherches: [], biens: [], mandats: [], contacts: [], offres: [], reglages: jeu.reglages }, JOUR);
const nv = M.pastilles(vide);
check('M0-18 jeu vide : toutes les pastilles à 0', Object.values(nv).every((x) => x === 0));
check('M0-19 états vides explicites dans les écrans', (srcEcrans.match(/'(Aucun|Aucune|Personne à rappeler)[^']*\./g) || []).length >= 8);
check('M0-20 personne « à supprimer à sa demande » absente des listes', !M.rechercher(m, '').some((p) => p.demandeSuppression) && M.fiche(m, 'p7') === null);

// --- Recherche ---
check('M0-21 recherche sans accent ni majuscule', M.rechercher(m, 'claire demo').length === 1);
check('M0-22 recherche par téléphone', M.rechercher(m, '00 04').length === 1);

// --- Navigation ---
const ids = M.ESPACES.map((e) => e.id);
check('M0-23 quatre espaces dans l\'ordre du référentiel', JSON.stringify(M.ESPACES.map((e) => e.titre)) === JSON.stringify(['Rappels et agenda', 'Contacts rapides', 'Publication', 'Site Internet']));
for (const id of ids) {
  const r = M.resoudreRoute('#/' + id);
  check(`M0-24 route #/${id} → écran ${id} avec retour à l'accueil`, r.ecran === id && r.retour === '#/accueil');
}
for (const p of M.PASTILLES) {
  const r = M.resoudreRoute('#/' + p.id);
  check(`M0-25 pastille #/${p.id} ouvre sa liste avec retour`, r.ecran === 'pastille' && r.retour === '#/accueil');
}
const rf = M.resoudreRoute('#/contacts/p3');
check('M0-26 fiche contact avec retour vers Contacts rapides', rf.ecran === 'fiche' && rf.id === 'p3' && rf.retour === '#/contacts');
// Correction après refus du contrôleur (écart 1) : la fiche revient à sa liste d'origine.
for (const o of ['rappels', 'contacts', ...M.PASTILLES.map((p) => p.id)]) {
  const ro = M.resoudreRoute(`#/${o}/p3`);
  check(`M0-26b fiche ouverte depuis #/${o} : Retour vers #/${o}`, ro.ecran === 'fiche' && ro.id === 'p3' && ro.retour === `#/${o}`);
}
check('M0-26c les liens de personnes suivent la liste d\'origine (plus de #/contacts/ codé en dur)', !/href="#\/contacts\/'/.test(srcEcrans) && /#\/' \+ esc\(origine\) \+ '\/'/.test(srcEcrans));
// Correction après refus du contrôleur (écart 2) : les pastilles restent des liens dans une liste sémantique.
check('M0-26d aucun role="listitem" ni role="list" posé sur un lien ou un conteneur générique', !/role="listitem"|role="list"/.test(srcEcrans));
check('M0-26e pastilles : <ul> contenant des <li><a class="pastille">', /<ul class="grille-2 sans-puce" aria-label="Pastilles du jour">'/.test(srcEcrans) && /'<li><a class="pastille'/.test(srcEcrans));
check('M0-27 adresse inconnue → accueil', M.resoudreRoute('#/inexistant').ecran === 'accueil' && M.resoudreRoute('').ecran === 'accueil');
check('M0-28 chaque écran est défini côté affichage', ['accueil', 'fiche', 'pastille', ...ids].every((e) => new RegExp(`\\b${e}: function`).test(srcEcrans)));
check('M0-29 fonctions non construites signalées « À venir »', (srcEcrans.match(/C\.aVenir\(/g) || []).length >= 5);

// --- Accessibilité de base (texte ≥ 16 px, cibles ≥ 44 px, contraste ≥ 4,5:1, focus visible) ---
const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
const tailles = [...css.matchAll(/font-size:\s*([\d.]+)(rem|px|%)/g)].map((x) => ({ v: +x[1], u: x[2] }));
const tropPetit = tailles.filter((t) => (t.u === 'rem' && t.v < 1) || (t.u === 'px' && t.v < 16) || (t.u === '%' && t.v < 100));
check('M0-30 aucun texte sous 16 px', tailles.length > 0 && tropPetit.length === 0, JSON.stringify(tropPetit));
check('M0-31 cibles tactiles ≥ 44 px', /--cible:\s*44px/.test(css) && /\.cible \{[^}]*min-height: var\(--cible\)/.test(css) && /input\[type="search"\] \{[^}]*min-height: var\(--cible\)/.test(css));
check('M0-32 focus clavier visible', /:focus-visible[^{]*\{[^}]*outline:\s*3px/.test(css));
const v = Object.fromEntries([...css.matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((x) => [x[1], x[2]]));
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
const paires = [['texte', 'fond'], ['texte', 'surface'], ['texte', 'champagne'], ['texte-doux', 'fond'], ['texte-doux', 'surface'], ['texte-doux', 'champagne'], ['accent', 'fond'], ['accent', 'surface'], ['sur-accent', 'accent'], ['alerte', 'fond'], ['alerte', 'surface'], ['sur-alerte', 'alerte']];
for (const [a, b] of paires) {
  const r = v[a] && v[b] ? ratio(v[a], v[b]) : 0;
  check(`M0-33 contraste ${a} / ${b} ≥ 4,5:1 (${r.toFixed(2)})`, r >= 4.5);
}

// --- Confidentialité (complète le contrôle 6 de page.test.mjs) ---
const motifs = [/\b0[1-9]\d ?\d{3} ?\d{2} ?\d{2}\b/, /\+41/, /\bapp[A-Za-z0-9]{14}\b/, /\btbl[A-Za-z0-9]{14}\b/, /\bfld[A-Za-z0-9]{14}\b/, /hook\./i, /secret/i, /password|mot de passe/i, /\bsk-[A-Za-z0-9]/];
const trouves = motifs.filter((r) => r.test(html)).map(String);
check('M0-34 aucun téléphone réel, identifiant technique, ni secret', trouves.length === 0, trouves.join(', '));
check('M0-35 aucune note personnelle affichée', !/notesPersonnelles/.test(srcEcrans));
check('M0-36 aucun stockage ni envoi (localStorage, fetch, formulaire)', !/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|<form/i.test(html));

// ===== Mission M1 — rappels et agenda, création de contact, lien acheteur–bien =====
// Ajoutés dans ce fichier, déjà exécuté par ci et deploy : aucun test M0 retiré ni affaibli.
const m1 = M.creer(JSON.parse(srcDonnees), JOUR);
const avant = M.pastilles(m1);
check('M1-01 téléphone cliquable seulement avec accord (tel:, chiffres seuls)', M.lienTelephone(m1.index.personnes.p1) === 'tel:0000000001' && M.lienTelephone(m1.index.personnes.p6) === null);
check('M1-02 aucun appel automatique (pas de redirection tel: par script)', !/location(\.href)?\s*=\s*['"]?tel:|window\.open\(|\.click\(\)/.test(srcEcrans) && /href="' \+ esc\(tel\) \+ '"/.test(srcEcrans));
const sansEch = M.noterContact(m1, { personne: 'p1', type: 'Appel', resultat: 'A répondu', note: 'x', rappel: '' });
check('M1-03 échéance obligatoire : refus sans date, aucun changement', !sansEch.ok && sansEch.erreurs.some((e) => /obligatoire/.test(e)) && m1.contacts.length === 8 && m1.index.personnes.p1.etape === 'Nouvelle demande');
check('M1-04 échéance dans le passé refusée', !M.noterContact(m1, { personne: 'p1', type: 'Appel', resultat: 'A répondu', rappel: '2026-12-04' }).ok);
check('M1-05 date invalide refusée (31 février)', !M.noterContact(m1, { personne: 'p1', type: 'Appel', resultat: 'A répondu', rappel: '2027-02-31' }).ok);
check('M1-06 type ou résultat incohérent refusé', !M.noterContact(m1, { personne: 'p1', type: 'Fax', resultat: 'A répondu', rappel: '2026-12-08' }).ok && !M.noterContact(m1, { personne: 'p1', type: 'Visite', resultat: 'A répondu', rappel: '2026-12-08' }).ok);
check('M1-07 personne masquée ou inconnue refusée', !M.noterContact(m1, { personne: 'p7', type: 'Appel', resultat: 'A répondu', rappel: '2026-12-08' }).ok && !M.noterContact(m1, { personne: 'zz', type: 'Appel', resultat: 'A répondu', rappel: '2026-12-08' }).ok);
const ok1 = M.noterContact(m1, { personne: 'p1', type: 'Appel', resultat: 'A répondu', note: 'Visite souhaitée.', rappel: '2026-12-08' });
const apres1 = M.pastilles(m1);
check('M1-08 appel noté : ajouté à l\'historique de la fiche (en tête)', ok1.ok && M.fiche(m1, 'p1').contacts.some((c) => c.id === ok1.contact.id && c.date === JOUR && c.type === 'Appel'));
check('M1-09 sortie des Nouveaux : étape « À rappeler », pastille Nouvelles demandes 1 → 0', m1.index.personnes.p1.etape === 'À rappeler' && avant.nouvellesDemandes === 1 && apres1.nouvellesDemandes === 0, JSON.stringify(apres1));
check('M1-10 le rappel du jour de p1 est traité : À rappeler 3 → 2', avant.aRappeler === 3 && apres1.aRappeler === 2 && apres1.enRetard === 1, JSON.stringify(apres1));
check('M1-11 la nouvelle échéance apparaît dans les rappels à venir', M.rappels(m1).some((x) => x.personne.id === 'p1' && x.date === '2026-12-08' && x.groupe === 'avenir'));
M.noterContact(m1, { personne: 'p2', type: 'Message', resultat: 'Message envoyé', rappel: JOUR });
const apres2 = M.pastilles(m1);
check('M1-12 retard traité par un message : En retard 1 → 0, rappel du jour conservé', apres2.enRetard === 0 && apres2.aRappeler === 2 && M.rappels(m1).filter((x) => x.personne.id === 'p2').length === 1, JSON.stringify(apres2));
check('M1-13 visite notée : historique « Visite » et dernier contact à jour', M.noterContact(m1, { personne: 'p3', type: 'Visite', resultat: 'Visite faite', bien: 'b1', rappel: '2026-12-10' }).ok && m1.index.personnes.p3.dernierContact === JOUR && M.fiche(m1, 'p3').contacts[0].type === 'Visite');
check('M1-14 agenda cohérent : visite faite retirée, visites fixées conservées et triées', M.agenda(m1).length === 2 && M.agenda(m1)[0].contact.date <= M.agenda(m1)[1].contact.date);
check('M1-15 relations toujours cohérentes après saisies', M.verifierRelations(m1).length === 0, M.verifierRelations(m1).join(' ; '));
// Création de contact
const c0 = m1.personnes.length;
const nv1 = M.creerPersonne(m1, { nom: '', telephone: '12', role: '', rappel: '' });
check('M1-16 création : champs obligatoires signalés, rien n\'est créé', !nv1.ok && nv1.erreurs.length === 4 && m1.personnes.length === c0, JSON.stringify(nv1.erreurs));
const dbl1 = M.creerPersonne(m1, { nom: '  claire   DEMO ', telephone: '0000000003', role: 'acquereur', rappel: '2026-12-07' });
const dbl2 = M.creerPersonne(m1, { nom: 'Nouveau Nom', telephone: '0000000002', role: 'acquereur', rappel: '2026-12-07' });
check('M1-17 doublon avéré refusé (même téléphone, avec ou sans même nom)', !dbl1.ok && !dbl2.ok && m1.personnes.length === c0 && /existe déjà/.test(dbl1.erreurs[0]));
const nvA = M.creerPersonne(m1, { nom: 'Hugo Fictif', telephone: '000 000 00 08', role: 'acquereur', accord: true, rappel: '2026-12-07' });
check('M1-18 acheteur créé : Nouvelle demande, premier suivi planifié, retrouvé par la recherche', nvA.ok && nvA.personne.etape === 'Nouvelle demande' && M.rappels(m1).some((x) => x.personne.id === nvA.personne.id) && M.rechercher(m1, 'hugo').length === 1 && M.pastilles(m1).nouvellesDemandes === 1);
const nvE = M.creerPersonne(m1, { nom: 'Inès Exemple', telephone: '000 000 00 09', role: 'proprietaire', accord: false, rappel: '2026-12-09' });
check('M1-19 estimation immobilière créée, sans accord : pas de lien tel:', nvE.ok && nvE.personne.etapeVendeur === 'Estimation à faire' && M.lienTelephone(nvE.personne) === null);
check('M1-20 vocabulaire : Acheteur / Estimation immobilière', M.LIBELLES_ROLES.acquereur === 'Acheteur' && M.LIBELLES_ROLES.proprietaire === 'Estimation immobilière');
// Lien acheteur–bien et carte
check('M1-21 association acheteur–bien (une fois), refusée pour une estimation', M.associerBien(m1, 'p1', 'b1').ok && !M.associerBien(m1, 'p1', 'b1').ok && !M.associerBien(m1, 'p4', 'b1').ok && M.biensSuivis(m1, 'p1').map((b) => b.id).join() === 'b1');
const carte = M.lienCarte(m1.index.biens.b1);
check('M1-22 lien carte geo: sur l\'adresse, sans géolocalisation', /^geo:0,0\?q=/.test(carte) && decodeURIComponent(carte).includes('Rue des Exemples 1 (FICTIF)') && !/geolocation|getCurrentPosition|watchPosition/.test(html));
// Navigation et retour au contexte
const rn = M.resoudreRoute('#/a-rappeler/p2/noter');
check('M1-23 « Noter » depuis une liste : Retour vers la fiche, qui garde sa liste d\'origine', rn.ecran === 'noter' && rn.id === 'p2' && rn.retour === '#/a-rappeler/p2' && M.resoudreRoute(rn.retour).retour === '#/a-rappeler');
check('M1-24 #/contacts/nouveau → création, Retour vers Contacts rapides', M.resoudreRoute('#/contacts/nouveau').ecran === 'nouveau' && M.resoudreRoute('#/contacts/nouveau').retour === '#/contacts');
check('M1-25 écrans noter et nouveau définis, champs étiquetés, erreurs annoncées', /\bnoter: function/.test(srcEcrans) && /\bnouveau: function/.test(srcEcrans) && /role="alert"/.test(srcEcrans) && ['type', 'resultat', 'note', 'rappel', 'nom', 'telephone', 'role'].every((id) => srcEcrans.includes(`<label for="${id}">`)));
check('M1-26 saisie invalide sans perte : les champs ne sont pas réaffichés en cas d\'erreur', /if \(!res\.ok\) return afficherErreurs\(res\.erreurs\);/.test(srcEcrans));
check('M1-27 champs de saisie ≥ 44 px et texte ≥ 16 px', /input, select, textarea \{[^}]*min-height: var\(--cible\)[^}]*font-size: 1rem/.test(css));
check('M1-28 le jeu fictif d\'origine n\'est pas modifié par les saisies', JSON.stringify(JSON.parse(srcDonnees)) === JSON.stringify(jeu) && jeu.contacts.length === 8);

// Correction après refus du contrôleur — écart 1 : deux homonymes avec des numéros différents restent deux fiches.
const mh = M.creer(JSON.parse(srcDonnees), JOUR);
const hom = M.creerPersonne(mh, { nom: '  claire   DEMO ', telephone: '000 000 00 99', role: 'acquereur', rappel: '2026-12-07' });
check('M1-29 homonyme (même nom, autre numéro) : créé et signalé, deux fiches distinctes', hom.ok && /même nom/.test(hom.signalement || '') && hom.personne.id !== 'p3' && M.fiche(mh, 'p3') && M.fiche(mh, hom.personne.id) && M.rechercher(mh, 'claire demo').length === 2 && mh.index.personnes.p3.telephone === '000 000 00 03');
const sansHom = M.creerPersonne(mh, { nom: 'Hugo Fictif', telephone: '000 000 00 08', role: 'acquereur', rappel: '2026-12-07' });
check('M1-30 aucun signalement sans homonyme ; signalement affiché à l\'écran', sansHom.ok && !sansHom.signalement && /res\.signalement/.test(srcEcrans));
// Écart 2 : deux rappels pour deux biens, seul le rappel concerné est traité.
function deuxRappels() {
  const x = M.creer(JSON.parse(srcDonnees), JOUR);
  const k = { id: 'k9', type: 'Appel', personne: 'p2', bien: 'b1', date: '2026-12-01', resultat: 'A répondu', rappel: '2026-12-04', note: 'Second bien.' };
  x.contacts.push(k);
  x.index.contacts.k9 = k;
  return x;
}
const m2 = deuxRappels();
const k9Avant = JSON.stringify(m2.index.contacts.k9);
const t2 = M.noterContact(m2, { personne: 'p2', type: 'Appel', resultat: 'A répondu', rappel: '2026-12-10', rappelTraite: 'k2' });
const r2 = M.rappels(m2).filter((x) => x.personne.id === 'p2');
check('M1-31 deux rappels, deux biens : le premier traité et replanifié sur son bien', t2.ok && t2.contact.bien === 'b2' && m2.index.contacts.k2.rappel === null && m2.index.contacts.k2.rappelTraite === '2026-12-03' && r2.some((x) => x.contact.id === t2.contact.id && x.date === '2026-12-10' && x.groupe === 'avenir'));
check('M1-32 le second rappel reste actif, échéance et état inchangés (toujours en retard)', JSON.stringify(m2.index.contacts.k9) === k9Avant && r2.length === 2 && r2.some((x) => x.contact.id === 'k9' && x.date === '2026-12-04' && x.groupe === 'retard') && M.pastilles(m2).enRetard === 1);
const m3 = deuxRappels(), etat3 = JSON.stringify(m3.contacts);
const base3 = { personne: 'p2', type: 'Appel', resultat: 'A répondu', rappel: '2026-12-10' };
check('M1-33 plusieurs rappels sans choix, ou rappel d\'une autre personne : refus, rien ne change', !M.noterContact(m3, base3).ok && !M.noterContact(m3, { ...base3, rappelTraite: 'k3' }).ok && JSON.stringify(m3.contacts) === etat3);
check('M1-34 bien précisé : seul le rappel de ce bien est traité', M.noterContact(m3, { ...base3, bien: 'b1' }).ok && m3.index.contacts.k9.rappel === null && m3.index.contacts.k2.rappel === '2026-12-03');
const m4 = deuxRappels();
check('M1-35 « Aucun » : les deux rappels restent ouverts ; choix proposé à l\'écran', M.noterContact(m4, { ...base3, rappelTraite: 'aucun' }).ok && m4.index.contacts.k9.rappel === '2026-12-04' && m4.index.contacts.k2.rappel === '2026-12-03' && srcEcrans.includes('<label for="rappel-traite">') && /rappelTraite: valeur\('rappel-traite'\)/.test(srcEcrans));

if (failed) { console.log(`${failed} échec(s) sur ${total}`); process.exit(1); }
console.log(`${total}/${total} PASS`);
