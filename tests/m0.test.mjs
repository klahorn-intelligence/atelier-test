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

if (failed) { console.log(`${failed} échec(s) sur ${total}`); process.exit(1); }
console.log(`${total}/${total} PASS`);
