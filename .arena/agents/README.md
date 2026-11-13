# Agents ECC dans Arena

## Principe

Les 71 agents ECC sont des fichiers Markdown avec frontmatter (`name`, `description`,
`tools`, `model`) + instructions système. Arena n'a pas d'outil `subagent_type` :
l'agent Arena principal **charge l'agent et suit ses instructions** dans la même session.

## Utilisation

```bash
# Prompt complet pour un agent + une tâche
node .arena/scripts/ecc-arena.js agent planner "Ajouter la réservation WhatsApp"
node .arena/scripts/ecc-arena.js agent code-reviewer "Revoir les changements non commités"
node .arena/scripts/ecc-arena.js agent security-reviewer "Auditer /api/public/reservations"

# Lister
node .arena/scripts/ecc-arena.js list-agents
```

## Mapping d'outils

Voir `tool-map.json` : `Read→read_file`, `Grep/Glob→bash (rg/find)`, `Bash→bash`,
`Write→write_file`, `Edit→edit_file`, `WebFetch→fetch_page`, `WebSearch→web_search`.
`Task` (sous-agents parallèles) n'existe pas dans Arena : exécution séquentielle
selon `../workflows/orch-pipeline.md`.

## Honnêteté

Ce n'est **pas** une exécution native de sous-agent. C'est une adaptation manuelle
conforme à `docs/MANUAL-ADAPTATION-GUIDE.md` d'ECC : le comportement de l'agent
est reproduit par instructions, sans parallélisme ni isolation de contexte.
