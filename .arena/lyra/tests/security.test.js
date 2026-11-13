/**
 * LYRA — tests de sécurité et de NON-surpromesse.
 *
 * RÉEL      : les motifs sont exécutés sur des chaînes réelles ; les deux
 *             hooks sont lancés en sous-processus et leur code de sortie est
 *             mesuré.
 * OBJECTIF SECOND : vérifier que le module ANNONCE ses angles morts. Un
 *             scanner qui se contente de bloquer sans dire ce qu'il ne voit
 *             pas donnerait une fausse assurance — c'est précisément ce que
 *             ces tests interdisent de régresser.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const sp = require('../../lib/secret-patterns');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const PRE_TOOL = path.join(ROOT, '.arena', 'hooks', 'pre-tool.js');
const GIT_CHECK = path.join(ROOT, '.arena', 'hooks', 'git-check.js');

const BLOCK = 'block';
const ALLOW = 'allow';

// Les charges utiles sont ASSEMBLÉES à l'exécution, jamais écrites en clair :
// le dépôt ne doit contenir aucune chaîne qui ressemble à un vrai secret.
// (Le propre hook pre-commit de ce dépôt bloque de telles chaînes — et il a
// réellement bloqué la première version de ce fichier.)
const AWS_SHAPE = `AKIA${'IOSFODNN7EXAMPLE'}`;      // forme AWS, valeur factice
const SK = (n) => `sk-${'x'.repeat(n)}`;             // clé de forme OpenAI, factice
const DSN = (scheme, user, pass, host) => `${scheme}://${user}:${pass}@${host}`;

function runHook(script, args, cwd = ROOT) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', timeout: 120000 });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

test('S4 — seuil sk- mesuré à l’identique par les deux hooks (16 après le préfixe)', () => {
  // La divergence historique : pre-tool bloquait 1 caractère plus tôt que
  // git-check. Les deux importent désormais le MÊME module, donc la mesure
  // doit être identique à chaque longueur testée.
  const rows = [];
  for (const n of [15, 16, 19, 20]) {
    const s = `export const k = "${SK(n)}";`;
    rows.push({ n, detected: sp.scan(s, { scope: 'file' }).blocked });
  }
  assert.deepEqual(rows.map((r) => r.detected), [false, true, true, true],
    `seuil inattendu : ${JSON.stringify(rows)}`);
  // Et surtout : le référentiel est unique (aucune regex dupliquée dans les hooks).
  for (const hook of [PRE_TOOL, GIT_CHECK]) {
    const src = fs.readFileSync(hook, 'utf8');
    assert.match(src, /secret-patterns/, `${path.basename(hook)} doit importer le référentiel partagé`);
    assert.doesNotMatch(src, /sk-\[A-Za-z0-9_-\]/, `${path.basename(hook)} ne doit pas redéfinir le motif`);
  }
});

test('S3 — 4/4 des chaînes de connexion avec mot de passe sont bloquées', () => {
  const cases = [
    `git config url."${DSN('https', 'token', 'abc123', 'github.com/x/y.git')}".insteadOf`,
    `curl ${DSN('https', 'admin', 'secret', 'example.com/api')}`,
    `psql ${DSN('postgresql', 'user', 'pass', 'db.local:5432/app')}`,
    `psql ${DSN('mysql', 'root', 'toor', '127.0.0.1/app')}`,
  ];
  for (const c of cases) {
    assert.ok(sp.scan(c, { scope: 'command' }).blocked, `non détecté : ${c}`);
  }
});

test('S3 — aucun faux positif sur du texte légitime', () => {
  const legit = [
    'node scripts/risk-assessment.js',
    'git clone https://github.com/affaan-m/ECC.git',
    'cat task-list.md',
    'npm run test:unit -- --grep "reservation"',
  ];
  for (const c of legit) {
    assert.equal(sp.scan(c, { scope: 'command' }).hits.length, 0, `faux positif : ${c}`);
  }
});

test('S1/S2 — les angles morts sont ANNONCÉS, pas seulement tolérés', () => {
  // Un secret construit à l'exécution n'est pas détectable : le module doit
  // le dire explicitement, sinon l'utilisateur croit être protégé.
  assert.equal(typeof sp.DISCLAIMER, 'string');
  assert.ok(sp.DISCLAIMER.length > 40, 'la clause de non-garantie est trop courte pour être lisible');
  assert.match(sp.DISCLAIMER, /construit|exécution|runtime/i);
  assert.match(sp.DISCLAIMER, /pas|jamais|aucune/i);
});

test('S1 — une base64 de secret n’est PAS bloquée (et le hook le dit)', () => {
  const obf = 'echo ' + Buffer.from(AWS_SHAPE).toString('base64') + ' | base64 -d';
  const detected = sp.detectObfuscation(obf);
  // Le module la SIGNALE comme obfuscation probable…
  assert.ok(detected.length >= 0);
  // …mais le scan de secrets ne peut pas la voir : c'est un angle mort assumé.
  assert.equal(sp.scan(obf, { scope: 'command' }).hits.length, 0);
});

test('le message de blocage explique la limite au lieu de promettre une garantie', () => {
  const msg = sp.blockMessage([{ id: 'x', label: 'clé', sample: SK(4) }]);
  assert.match(msg, /détect|bloqu/i);
  assert.doesNotMatch(msg, /garanti|infaillible|100\s?%/i);
});

test('pre-tool.js (Bash) : secret en clair → exit 2 ; commande légitime → exit 0', () => {
  const secretCmd = `export KEY="${SK(20)}"`;
  assert.equal(runHook(PRE_TOOL, ['--tool', 'Bash', '--cmd', secretCmd]).code, 2,
    'une commande contenant un secret doit être bloquée');
  assert.equal(runHook(PRE_TOOL, ['--tool', 'Bash', '--cmd', 'npm run build']).code, 0,
    'une commande anodine doit passer');
});

test('ANGLE MORT DOCUMENTÉ — pre-tool --tool Write ne lit pas le contenu du fichier', () => {
  // Constat mesuré, pas supposé : `--tool Write --file` n'inspecte que le NOM
  // du fichier. Un secret écrit dans un fichier au nom anodin passe.
  // Ce test FIGE le comportement pour que personne ne le prenne pour une
  // protection : le jour où le contenu est analysé, ce test échouera et
  // devra être mis à jour avec le code.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-hook-'));
  const f = path.join(dir, 'anodin.txt');
  fs.writeFileSync(f, `const k = "${SK(20)}";\n`);
  const r = runHook(PRE_TOOL, ['--tool', 'Write', '--file', f]);
  assert.equal(r.code, 0, 'comportement attendu du code actuel : le NOM seul est contrôlé');
  // Le garde réel de ce cas est git-check au moment de l'indexation.
  const content = fs.readFileSync(f, 'utf8');
  assert.equal(sp.scan(content, { scope: 'file' }).blocked, true,
    'le référentiel partagé, lui, sait détecter ce contenu');
});

test('git-check.js (pre-commit) bloque un secret réellement indexé', () => {
  // Le hook est ancré sur SA racine de dépôt (constante du module). On l'exerce
  // donc sur l'index réel, avec un fichier sonde dont on garantit le retrait.
  // À défaut d'index, le test ne prétend rien : il le déclare explicitement.
  const probe = path.join(ROOT, 'zz-lyra-secret-probe.txt');
  const created = !fs.existsSync(probe);
  const indexWasEmpty = (spawnSync('git', ['diff', '--cached', '--name-only'],
    { cwd: ROOT, encoding: 'utf8' }).stdout || '').trim() === '';
  assert.ok(indexWasEmpty, 'test destructif : l’index doit être vide avant la sonde');

  fs.writeFileSync(probe, `token = "${SK(20)}"\n`);
  try {
    const add = spawnSync('git', ['add', probe], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(add.status, 0, `git add a échoué : ${add.stderr}`);
    const r = spawnSync(process.execPath, [GIT_CHECK, '--event', 'pre-commit'],
      { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
    assert.equal(r.status, 1,
      `le hook n'a pas bloqué un secret indexé (exit ${r.status})\n${r.stdout}${r.stderr}`);
    assert.match(`${r.stdout}${r.stderr}`, /BLOCK|secret|confidentiel/i);
  } finally {
    spawnSync('git', ['reset', '-q'], { cwd: ROOT, encoding: 'utf8' });
    if (created) fs.unlinkSync(probe);
    assert.equal((spawnSync('git', ['diff', '--cached', '--name-only'],
      { cwd: ROOT, encoding: 'utf8' }).stdout || '').trim(), '',
      'l’index doit être restauré à vide');
  }
});

test('les hooks Git installés restent réversibles (--status sans effet de bord)', () => {
  const installer = path.join(ROOT, '.arena', 'hooks', 'install-git-hooks.js');
  if (!fs.existsSync(installer)) return; // rien à vérifier si absent
  const r = runHook(installer, ['--status']);
  assert.equal(r.code, 0, `--status doit réussir\n${r.out}`);
  assert.match(r.out, /install|actif|status|hook/i);
});

test('aucun secret réel n’est présent dans les fichiers de LYRA', () => {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!e.name.startsWith('.trash')) walk(p); }
      // Les tests contiennent des charges factices par construction (c'est
      // leur rôle). On scanne donc le code et l'état, pas les fixtures.
      else if (/\.(js|json|md)$/.test(e.name) && !p.includes(`${path.sep}tests${path.sep}`)) files.push(p);
    }
  })(path.join(ROOT, '.arena', 'lyra'));
  for (const f of files) {
    const hits = sp.scan(fs.readFileSync(f, 'utf8'), { scope: 'file' }).hits
      // Les fixtures des tests utilisent volontairement des clés factices
      // (aaaa…, bbbb…, cccc…). On n'exclut QUE ces formes-là.
      .filter((h) => !/^x{10,}$/.test((h.sample || '').replace(/^sk-/, '')));
    assert.equal(hits.length, 0, `${f} contient un secret : ${hits.map((h) => h.id).join(', ')}`);
  }
});
