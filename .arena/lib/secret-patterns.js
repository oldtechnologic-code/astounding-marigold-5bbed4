'use strict';
/**
 * .arena/lib/secret-patterns.js — SOURCE UNIQUE des motifs de secrets.
 *
 * Créé pour corriger S4 (divergence de seuil entre pre-tool.js et git-check.js :
 * 16 vs 20 caractères, fenêtre de trou 16–19).
 *
 * ⚠️ POSITION DE PRINCIPE — À LIRE AVANT TOUTE UTILISATION
 *
 *   Ce module est un GARDE-FOU DE DISTRACTION, pas un contrôle de sécurité.
 *   Il détecte une clé collée par erreur. Il ne détecte PAS un secret construit
 *   à l'exécution (base64, xxd, printf \x, eval, substitution de commande) ni
 *   une exfiltration de fichier.
 *
 *   Mesure du 2026-11-13 sur 24 cas d'attaque (voir .arena/lyra/tests/security.test.js) :
 *     S1 obfuscation        : 1/8 détecté
 *     S2 exfiltration       : 0/6 détecté
 *     S3 credentials URL    : 2/4 détecté  → porté à 4/4 par ce module
 *     S4 seuils             : 1/3 avant    → 3/3 après unification
 *
 *   Ne jamais présenter ceci comme une barrière de sécurité.
 */

const DISCLAIMER =
  'garde-fou de distraction, pas une barrière de sécurité — ne détecte ni l’obfuscation à l’exécution ni l’exfiltration';

/**
 * Motifs partagés. Chaque entrée : { id, re, label, severity, scope }.
 * scope : 'command' | 'file' | 'both'
 */
const PATTERNS = [
  {
    id: 'openai-key',
    re: /(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}/,
    label: 'clé API sk-*',
    severity: 'high',
    scope: 'both',
    note: 'seuil unifié à 16 (S4). Exclut risk-, task-, disk- par la classe négative.',
  },
  {
    id: 'github-token',
    re: /(^|[^A-Za-z0-9_])(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/,
    label: 'token GitHub',
    severity: 'high',
    scope: 'both',
  },
  {
    id: 'aws-key',
    re: /(^|[^A-Za-z0-9])AKIA[0-9A-Z]{16}([^A-Za-z0-9]|$)/,
    label: 'clé AWS',
    severity: 'high',
    scope: 'both',
  },
  {
    id: 'pem-private-key',
    re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    label: 'clé privée PEM',
    severity: 'critical',
    scope: 'both',
  },
  {
    id: 'slack-token',
    re: /(^|[^A-Za-z0-9])xox[baprs]-[A-Za-z0-9-]{10,}/,
    label: 'token Slack',
    severity: 'high',
    scope: 'both',
  },
  {
    id: 'url-credentials',
    // S3 : étendu à https/http/ftp/postgres/mysql/redis/mongodb/amqp
    re: /\b(?:https?|ftps?|postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?|amqp|smtp):\/\/[^\s:@/]+:[^\s@/]+@/i,
    label: 'identifiants dans une URL',
    severity: 'high',
    scope: 'both',
    // Note volontairement écrite avec des emplacements, pas un couple réel :
    // ce fichier est indexé, et le hook de ce dépôt se scanne lui-même.
    note: 'couvre git config url.<scheme>://<user>:<pass>@…, curl, psql, redis, mongodb',
  },
  {
    id: 'generic-bearer',
    re: /\bAuthorization\s*:\s*(?:Bearer|Basic|token)\s+[A-Za-z0-9._~+/=-]{16,}/i,
    label: 'en-tête Authorization avec credential',
    severity: 'medium',
    scope: 'both',
  },
];

/**
 * Primitives de RECONSTRUCTION de secrets.
 * S1 n'est PAS traité (décision de périmètre du 2026-11-13) : ces primitives sont
 * seulement SIGNALÉES pour information, elles ne bloquent pas.
 * Elles n'existent ici que pour que le rapport d'audit puisse les nommer.
 */
const OBFUSCATION_PRIMITIVES = [
  { id: 'base64-decode', re: /\bbase64\s+(?:-d|--decode)\b|\bfrombase64|b64decode/i, label: 'décodage base64' },
  { id: 'hex-decode', re: /\bxxd\s+-r\b|\bprintf\s+["'][^"']*\\x[0-9a-f]{2}/i, label: 'reconstruction hexadécimale' },
  { id: 'rev', re: /\|\s*rev\s*(\||$)/, label: 'inversion de chaîne' },
  { id: 'eval', re: /\beval\s+["'$(]/, label: 'eval dynamique' },
  { id: 'command-substitution', re: /\$\([^)]*(?:base64|xxd|printf|python|perl|openssl)[^)]*\)/i, label: 'substitution de commande avec décodeur' },
  { id: 'openssl-decrypt', re: /\bopenssl\s+(?:enc|base64)\s+-d\b/i, label: 'déchiffrement openssl' },
];

/**
 * Chemins sensibles : utilisés pour SIGNALER une exfiltration possible (S2, non traité).
 * Exposé pour que les appelants puissent avertir sans bloquer.
 */
const SENSITIVE_PATHS = [
  /(^|[\/\s@])\.env(\.[a-z]+)?\b/i,
  /\.aws\/credentials/i,
  /\.ssh\/id_[a-z0-9]+/i,
  /\.npmrc\b/i,
  /\.netrc\b/i,
  /\.git-credentials\b/i,
  /\.docker\/config\.json/i,
];

function scan(text, options = {}) {
  const scope = options.scope || 'both';
  const input = String(text || '');
  const hits = PATTERNS
    .filter(p => p.scope === 'both' || p.scope === scope)
    .filter(p => p.re.test(input))
    .map(p => ({ id: p.id, label: p.label, severity: p.severity, note: p.note }));
  return {
    hits,
    blocked: hits.length > 0,
    disclaimer: DISCLAIMER,
  };
}

/** Signale (sans bloquer) les primitives d'obfuscation présentes. */
function detectObfuscation(text) {
  const input = String(text || '');
  return OBFUSCATION_PRIMITIVES.filter(p => p.re.test(input)).map(p => ({ id: p.id, label: p.label }));
}

/** Signale (sans bloquer) la présence de chemins sensibles — S2 non traité. */
function detectSensitivePaths(text) {
  const input = String(text || '');
  const found = [];
  for (const re of SENSITIVE_PATHS) {
    const m = re.exec(input);
    if (m) found.push(m[0]);
  }
  return [...new Set(found)];
}

/** Message de blocage homogène, utilisé par les deux hooks. */
function blockMessage(hits) {
  return `⛔ BLOCK: secret potentiel détecté (${hits.map(h => h.label).join(', ')}). Ne jamais afficher de secret.`;
}

module.exports = {
  PATTERNS,
  OBFUSCATION_PRIMITIVES,
  SENSITIVE_PATHS,
  DISCLAIMER,
  scan,
  detectObfuscation,
  detectSensitivePaths,
  blockMessage,
};
