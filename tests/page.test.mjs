// Tests sans dépendance, exécutés sur le paquet construit (dist/)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const html = readFileSync('dist/index.html', 'utf8');
const version = JSON.parse(readFileSync('dist/version.json', 'utf8'));
let failed = 0;
function check(name, ok) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}

check('1. titre « Atelier — page de test »', html.includes('<title>Atelier — page de test</title>'));
check('2. pied de page = SHA de version.json', html.includes(`<code id="sha">${version.sha}</code>`));
check('3. aucun marqueur __SHA__ restant', !html.includes('__SHA__'));
check('4. empreinte SHA-256 de index.html = version.json',
  createHash('sha256').update(readFileSync('dist/index.html')).digest('hex') === version.index_sha256);
check('5. aucune ressource externe (http/https)', !/(src|href)=["']https?:/i.test(html));
const interdits = ['klahorn', 'genesis', 'if capital', 'dog wallstreet', 'dws', '@', 'api_key', 'token'];
check('6. aucun nom interne, adresse ni secret', !interdits.some((m) => html.toLowerCase().includes(m)));

if (failed) { console.log(`${failed} échec(s)`); process.exit(1); }
console.log('6/6 PASS');
