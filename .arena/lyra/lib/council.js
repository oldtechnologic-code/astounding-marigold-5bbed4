'use strict';
/**
 * LYRA — conseil contradictoire (5 rôles).
 *
 * ═══ AVERTISSEMENT STRUCTUREL — NE PAS SUPPRIMER ═══
 * Dans Arena, TOUS les rôles sont joués par LE MÊME MODÈLE, dans la même session.
 * Ce n'est PAS un panel d'intelligences indépendantes. C'est une procédure de
 * contradiction par perspectives imposées. Toute sortie de ce module porte la
 * mention `independence: "procedural"`. Présenter ces rôles comme des agents
 * distincts serait une falsification.
 *
 * Garde-fous RÉELLEMENT IMPLÉMENTÉS (pas déclaratifs) :
 *   1. Le rôle FACTUEL doit joindre au moins une preuve exécutée (commande, fichier,
 *      sortie de test). Sans preuve, la synthèse est NON CONCLUANTE.
 *   2. Si la critique a une similarité Jaccard > 0.85 avec la proposition, le conseil
 *      la marque comme non indépendante (paraphrase) et la synthèse en tient compte.
 *   3. La synthèse ne peut conclure que sur les affirmations classées VRAI par le
 *      rôle FACTUEL. Les affirmations NON VÉRIFIABLES sont exclues de la conclusion.
 */
const fs = require('fs');
const path = require('path');
const { readJson, writeJson, nowIso, tokenize, jaccard, sha256 } = require('../../lib/core');
const ledger = require('./ledger');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Répertoire d'état configurable. Par défaut : l'état réel du dépôt.
// LYRA_DATA_DIR permet aux tests de travailler sur une copie isolée, sans
// polluer la mémoire durable ni les missions de l'utilisateur.
const LYRA_DATA_DIR = process.env.LYRA_DATA_DIR
  ? path.resolve(process.env.LYRA_DATA_DIR)
  : path.join(ROOT, '.arena', 'lyra', 'data');
const DATA = LYRA_DATA_DIR;
const COUNCIL_DIR = path.join(DATA, 'councils');

const ROLES = [
  {
    id: 'proposer',
    label: 'Proposant',
    instruction:
      'Propose une solution à la question. Liste EXPLICITEMENT tes hypothèses non vérifiées. '
      + 'Ne prétends pas que la solution fonctionne sans l’avoir testée.',
    requiredFields: ['proposal', 'assumptions'],
  },
  {
    id: 'critic',
    label: 'Critique',
    instruction:
      'Cherche la faille : cas limites, hypothèses fausses, effets de bord, risques de sécurité. '
      + 'INTERDIT de proposer une solution alternative — tu critiques seulement.',
    requiredFields: ['criticism'],
  },
  {
    id: 'factchecker',
    label: 'Vérificateur factuel',
    instruction:
      'Vérifie chaque affirmation du proposant PAR EXÉCUTION ou LECTURE de fichier. '
      + 'Classe chaque affirmation : VRAI | FAUX | NON VÉRIFIABLE. '
      + 'Joins OBLIGATOIREMENT la preuve (commande exécutée et sa sortie, ou fichier lu). '
      + 'Sans preuve, la conclusion du conseil sera NON CONCLUANTE.',
    requiredFields: ['claims', 'evidence'],
  },
  {
    id: 'devil',
    label: 'Avocat du diable',
    instruction:
      'Défends la solution la plus probablement rejetée, ou l’hypothèse inverse. '
      + 'Ton but est de rendre visible ce que le consensus étouffe.',
    requiredFields: ['counterPosition'],
  },
  {
    id: 'synthesis',
    label: 'Synthèse',
    instruction:
      'Confronte les positions. Tu ne peux conclure QUE sur les affirmations classées VRAI '
      + 'par le vérificateur factuel. Exclus les NON VÉRIFIABLES de la conclusion. '
      + 'Si une critique n’était pas indépendante (similarité élevée), dis-le.',
    requiredFields: ['conclusion'],
  },
];

function councilPath(id) {
  return path.join(COUNCIL_DIR, `${id}.json`);
}

function newId() {
  return `council_${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}_${Math.random().toString(36).slice(2, 6)}`;
}

function open(question, options = {}) {
  const council = {
    id: newId(),
    schema: 'lyra.council.v1',
    question,
    openedAt: nowIso(),
    closedAt: null,
    // Mention structurelle obligatoire, présente dès l'ouverture.
    independence: 'procedural',
    modelNotice: 'Tous les rôles sont joués par le même modèle, dans la même session. Ce n’est pas un panel d’intelligences indépendantes.',
    run: options.run || null,
    roles: ROLES.map(r => ({
      id: r.id, label: r.label, instruction: r.instruction,
      requiredFields: r.requiredFields,
      status: 'pending', output: null, submittedAt: null,
    })),
    verdict: null,
  };
  fs.mkdirSync(COUNCIL_DIR, { recursive: true });
  writeJson(councilPath(council.id), council);
  ledger.append('council-opened', { council: council.id, question: question.slice(0, 200) });
  return council;
}

function read(id) {
  return readJson(councilPath(id), null);
}

function list(limit = 20) {
  if (!fs.existsSync(COUNCIL_DIR)) return [];
  return fs.readdirSync(COUNCIL_DIR).filter(f => f.endsWith('.json'))
    .map(f => readJson(path.join(COUNCIL_DIR, f), null))
    .filter(Boolean)
    .sort((a, b) => String(b.openedAt).localeCompare(String(a.openedAt)))
    .slice(0, limit);
}

/**
 * Enregistre la contribution d'un rôle. Aucune contribution n'est inventée :
 * c'est l'agent Arena qui fournit le texte, LYRA le valide et le trace.
 */
function submit(id, roleId, output) {
  const council = read(id);
  if (!council) throw new Error(`conseil inconnu: ${id}`);
  const role = council.roles.find(r => r.id === roleId);
  if (!role) throw new Error(`rôle inconnu: ${roleId} (attendu: ${ROLES.map(r => r.id).join(', ')})`);
  // Un champ tableau VIDE est accepté : le garde-fou de clôture doit pouvoir
  // constater l'absence de preuve / d'affirmation et refuser de conclure.
  // Le bloquer ici masquerait ce diagnostic derrière une erreur de saisie.
  const missing = role.requiredFields.filter(f => {
    const v = output[f];
    if (Array.isArray(v)) return false;
    return v === undefined || v === null || String(v).trim() === '';
  });
  if (missing.length) throw new Error(`champs obligatoires manquants pour ${roleId}: ${missing.join(', ')}`);

  role.output = output;
  role.status = 'done';
  role.submittedAt = nowIso();
  role.outputHash = sha256(JSON.stringify(output));
  writeJson(councilPath(id), council);
  return council;
}

/**
 * Clôt le conseil et produit le verdict avec les garde-fous.
 * Ne conclut jamais si le vérificateur n'a pas de preuve.
 */
// Concatène le TEXTE d'une contribution (valeurs de chaînes, récursivement).
// On ne compare pas les clés JSON : « proposal » vs « criticism » gonflerait
// artificiellement la distance entre deux textes identiques.
function flattenText(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(flattenText).join(' ');
  if (value && typeof value === 'object') return Object.values(value).map(flattenText).join(' ');
  return '';
}

function close(id) {
  const council = read(id);
  if (!council) throw new Error(`conseil inconnu: ${id}`);
  // Un conseil déjà clos est renvoyé tel quel : re-clore ne doit ni changer le
  // verdict, ni le ré-horodater, ni ajouter une seconde entrée au journal.
  if (council.closedAt && council.verdict) return council;
  const get = rid => (council.roles.find(r => r.id === rid) || {}).output;
  const proposer = get('proposer');
  const critic = get('critic');
  const fact = get('factchecker');
  const devil = get('devil');
  const synthesis = get('synthesis');

  const pending = council.roles.filter(r => r.status !== 'done').map(r => r.id);
  const findings = [];

  // — Garde-fou 1 : preuve du vérificateur factuel
  const hasEvidence = Boolean(fact && Array.isArray(fact.evidence) && fact.evidence.length > 0
    && fact.evidence.some(e => e && (e.command || e.file)));
  if (!hasEvidence) {
    findings.push({ guard: 'no-evidence', severity: 'blocking', detail: 'Le vérificateur factuel n’a joint aucune preuve exécutée (commande ou fichier). Conclusion impossible.' });
  }

  // — Garde-fou 2 : indépendance réelle de la critique
  let critiqueSimilarity = null;
  if (proposer && critic) {
    const a = tokenize(flattenText(proposer));
    const b = tokenize(flattenText(critic));
    critiqueSimilarity = jaccard(a, b);
    if (critiqueSimilarity > 0.85) {
      findings.push({
        guard: 'paraphrase', severity: 'warning',
        detail: `Similarité proposition/critique = ${critiqueSimilarity.toFixed(2)} (> 0.85) : la critique paraphrase la proposition, elle n’est pas indépendante.`,
      });
    }
  }

  // — Garde-fou 3 : les affirmations non vérifiables ne concluent pas
  const claims = (fact && Array.isArray(fact.claims)) ? fact.claims : [];
  const verifiedTrue = claims.filter(c => /^vrai$/i.test(String(c.verdict || '')));
  const unverifiable = claims.filter(c => /non v[ée]rifiable/i.test(String(c.verdict || '')));
  const falsified = claims.filter(c => /^faux$/i.test(String(c.verdict || '')));
  if (claims.length === 0) {
    findings.push({ guard: 'no-claims', severity: 'blocking', detail: 'Le vérificateur n’a classé aucune affirmation.' });
  }

  let verdict;
  const blocking = findings.filter(f => f.severity === 'blocking');
  if (pending.length > 0) verdict = 'INCOMPLET';
  else if (blocking.length > 0) verdict = 'NON CONCLUANTE';
  else if (falsified.length > 0) verdict = 'RÉFUTÉE';
  else if (verifiedTrue.length === 0) verdict = 'NON CONCLUANTE';
  else verdict = 'CORROBORÉE';

  council.verdict = {
    code: verdict,
    at: nowIso(),
    pendingRoles: pending,
    guards: findings,
    claims: { total: claims.length, true: verifiedTrue.length, false: falsified.length, unverifiable: unverifiable.length },
    critiqueSimilarity: critiqueSimilarity === null ? null : Number(critiqueSimilarity.toFixed(2)),
    independence: 'procedural',
    caveat: 'Verdict produit par UN modèle jouant 5 rôles. Ce n’est pas une validation externe.',
    synthesisProvided: Boolean(synthesis),
    devilPositionPresent: Boolean(devil),
    proposerAssumptions: (proposer && proposer.assumptions) || [],
  };
  council.closedAt = nowIso();
  writeJson(councilPath(id), council);
  ledger.append('council-closed', { council: id, verdict, guards: findings.length });
  return council;
}

/** Paquet d'exécution pour un rôle : à donner à l'agent Arena. */
function packet(id, roleId) {
  const council = read(id);
  if (!council) throw new Error(`conseil inconnu: ${id}`);
  const role = council.roles.find(r => r.id === roleId);
  if (!role) throw new Error(`rôle inconnu: ${roleId}`);
  const lines = [
    `# LYRA — conseil contradictoire ${id}`,
    '',
    `**Question :** ${council.question}`,
    '',
    `> ⚠️ ${council.modelNotice}`,
    '> Indépendance : **procédurale**, pas architecturale.',
    '',
    `## Rôle : ${role.label} (\`${role.id}\`)`,
    '',
    role.instruction,
    '',
    '## Champs obligatoires à produire',
    ...role.requiredFields.map(f => `- \`${f}\``),
    '',
    '## Contributions déjà reçues',
  ];
  for (const r of council.roles) {
    if (r.status === 'done' && r.id !== roleId) {
      lines.push(`### ${r.label}`, '```json', JSON.stringify(r.output, null, 2).slice(0, 2000), '```');
    }
  }
  lines.push(
    '',
    '## Enregistrement',
    `node .arena/scripts/lyra.js council submit ${id} ${roleId} --file <fichier.json>`,
    '',
    'Rappel : ne prétends pas avoir vérifié ce que tu n’as pas exécuté.',
  );
  return lines.join('\n');
}

module.exports = { ROLES, COUNCIL_DIR, open, read, list, submit, close, packet, councilPath };
