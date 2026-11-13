'use strict';
/**
 * LYRA — contexte global borné.
 *
 * Un « contexte global » sans budget est un mensonge : la fenêtre est finie.
 * Ce module assemble le contexte utile et ÉCRIT EXPLICITEMENT ce qu'il a coupé.
 *
 * Composition :
 *   1. objectif en cours + avancement
 *   2. décisions actives (les plus récentes d'abord)
 *   3. mémoires pertinentes (recherche BM25 existante) + leur carte de confiance
 *   4. agents routés pour la tâche (router existant)
 *   5. dernières erreurs connues
 * Sortie : { text, budget, used, items, truncated[] }
 */
const path = require('path');
const router = require('../../lib/router');
const memory = require('../../lib/memory');
const mission = require('./mission');
const decisions = require('./decisions');
const trust = require('./trust');

const DEFAULT_BUDGET = 8000;

function build({ task, missionId = null, budget = DEFAULT_BUDGET, memoryLimit = 5, decisionLimit = 6 } = {}) {
  const parts = [];
  const truncated = [];
  let used = 0;
  const items = [];

  const push = (label, text, priority) => {
    const block = `\n## ${label}\n${text}\n`;
    if (used + block.length > budget) {
      truncated.push({ label, priority, reason: `budget dépassé (${block.length} > ${budget - used} restants}` });
      return false;
    }
    parts.push(block);
    used += block.length;
    items.push({ label, priority, bytes: block.length });
    return true;
  };

  // 1. Mission
  if (missionId || mission.list().length) {
    const r = mission.resume(missionId);
    if (r.found) {
      const m = r.mission;
      push('Objectif en cours', [
        `- id : ${m.id}`,
        `- but : ${m.goal}`,
        `- statut : ${m.status}`,
        `- critères : ${m.acceptance.map((a, i) => `${i + 1}. ${a}`).join(' ; ')}`,
        `- avancement : ${Object.entries(r.progress).filter(([, v]) => v.length).map(([k, v]) => `${k}=${v.join(',')}`).join(' · ')}`,
        r.nextTask ? `- prochaine tâche : ${r.nextTask.id} « ${r.nextTask.label} » (${r.nextTask.state})` : '- prochaine tâche : aucune',
      ].join('\n'), 1);
    }
  }

  // 2. Décisions actives
  const active = decisions.list('active').slice(-decisionLimit).reverse();
  if (active.length) {
    push('Décisions actives', active.map(d => `- [${d.id}] ${d.topic} → **${d.choice}**\n  raison : ${d.rationale}\n  écarté : ${d.rejected.join(' / ')}`).join('\n'), 2);
  }

  // 3. Mémoires pertinentes + confiance
  if (task) {
    let res;
    try {
      res = memory.search(task, { limit: memoryLimit });
    } catch (e) {
      res = { results: [], error: e.message };
    }
    if (res.results && res.results.length) {
      const lines = res.results.map(m => {
        const card = trust.readCard(m.id);
        const conf = card ? `conf=${card.confidence} validation=${card.validation}` : 'confiance: non documentée';
        return `- [${m.kind}] ${m.title} — ${conf}\n  ${(m.excerpt || '').slice(0, 180)}`;
      });
      push('Mémoires pertinentes (vault ECC + confiance LYRA)', lines.join('\n'), 3);
    } else {
      push('Mémoires pertinentes', '(aucune mémoire pertinente trouvée)', 3);
    }
  }

  // 4. Agents routés
  if (task) {
    try {
      const r = router.route(task, {});
      const agents = r.agents.slice(0, 5).map(a => `- ${a.name} (${a.score}) : ${a.reasons.join('; ')}`);
      const skills = r.skills.slice(0, 5).map(s => `- ${s.name} (${s.score})`);
      push('Agents et skills routés', `${agents.join('\n')}\n\nSkills :\n${skills.join('\n')}`, 4);
    } catch (e) {
      push('Agents et skills routés', `(routage indisponible: ${e.message})`, 4);
    }
  }

  // 5. Erreurs récentes
  const errs = memory.listErrors(5);
  if (errs.length) {
    push('Erreurs récentes connues', errs.map(e => `- ${e.at} : ${e.title || e.body || '(sans titre)'}`).join('\n'), 5);
  }

  return {
    text: parts.join('\n').trim(),
    budget,
    used,
    remaining: budget - used,
    items,
    truncated,
    note: truncated.length
      ? `⚠️ ${truncated.length} section(s) omise(s) faute de budget — voir .truncated`
      : 'Contexte complet dans le budget.',
  };
}

module.exports = { DEFAULT_BUDGET, build };
