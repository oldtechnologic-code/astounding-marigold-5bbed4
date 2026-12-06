# Rapport final — cockpit Ahmed Red Cars

## Résumé d’exécution

Travail réalisé sur `feature/cockpit-product-quality`, depuis la base locale #673 (`53121c3`). Le brief pointait #672, mais `origin/main` avait avancé au merge #673 avant la création de branche. Build local Next.js standalone utilisé pour les captures et contrôles.

La branche contient le harnais de capture Playwright, un audit initial, des corrections sur la barre d’espace (qui masquait la section finance), le Gantt mobile, plusieurs états visuels bordeaux, le contraste du libellé de marque, et le nom accessible du bouton de profil. Le contrôle lint préexistant dans la vue Maintenance a été levé en différant le lancement du chargement initial depuis l’effet ; pas de changement de comportement métier.

## Preuves livrées

- Captures avant : `qa/before/` (12 combinaisons matrice, captures viewport et longues).
- Captures après : `qa/after/` (12 combinaisons matrice, captures viewport et longues).
- Audit initial : `qa/AUDIT_COCKPIT.md`.
- Outils : `scripts/capture-cockpit.mjs`, `scripts/assert-cockpit.mjs`.

La matrice Playwright finale rapporte 12/12 variantes capturées, 0 erreur JavaScript, une largeur document et main égale au viewport à 375/768/1440, et les directions LTR/RTL attendues. Le conteneur interne du Gantt reste horizontalement défilant par conception.

Le script d’assertion a passé les 12 combinaisons : contrôles de doublons sur plaques/actions/statuts visibles, overflow du document/main, direction RTL, focus clavier initial et axe-core WCAG 2.1 AA. La toute dernière matrice après retouche du texte avatar rapporte 0 violation axe-core (aucun impact de gravité).

## Résultats des vérifications

| Contrôle | Résultat final | Comparaison / observation |
|---|---|---|
| Build local `npm run build` | Réussi | Avertissement Next.js non bloquant sur la convention `middleware` dépréciée |
| `npm run lint` | Réussi | Le seul échec de baseline a été résolu dans `maintenance-view.tsx` sans changement métier |
| `npx tsc --noEmit` | Réussi | Sans sortie ni nouvelles erreurs |
| `npm test` | 497 réussis / 512 ; 15 échecs | Identique à la baseline : les 15 échecs sont dans `tests/reservation-dates.test.ts`, liés aux écarts date/heure de fuseau |
| Assertions Playwright + axe | Réussi, 12/12 | Aucun overflow externe, doublon ciblé ni violation axe-core dans les vues contrôlées |

## Éléments corrigés

1. **Empilement finance** : la barre `.desk-filter` n’est plus sticky ; elle ne recouvre donc plus le début des panneaux quand l’utilisateur rejoint une section.
2. **Lecture du planning** : l’indice de défilement est renforcé en mobile, l’identité du véhicule est ancrée avec propriétés logiques et le track reçoit une hauteur minimale de 44 px.
3. **Accents et thèmes** : ajouts bordeaux sur des états actifs de navigation et de période, neutralisation du fond vert bouteille du bandeau principal, et différenciation des surfaces Midnight (gris argenté froid) et Signature (gris rosé, non ivoire). Le rail Signature partage maintenant la surface claire de son thème.
4. **Accessibilité** : contraste du petit libellé de marque et du texte d’avatar sur fond bordeaux ; nom accessible du bouton profil de prévisualisation. La dernière analyse axe-core ne relève aucune violation.
5. **CI** : ajout de `.github/workflows/ci.yml` avec install, lint, TypeScript, tests, build et artefact de matrice visuelle/accessibilité.

## Défauts du brief non reproduits ou encore ouverts

Les cas concrets « 3 280 MAD » dupliqué, Disponible en double, Merlin Saurik écrit deux fois, les véhicules répétés/casse incohérente, et « 8 sur 14 » ne se reproduisent pas dans les données fictives de la base #673. Les données visibles sont cohérentes (27+6+3+2=38 véhicules et 8 lignes de planning). Aucun correctif spéculatif n’a été apporté aux données ni aux règles métier.

**Dernière passe visuelle validée** : le rail Midnight est gris argenté avec accent bordeaux ; le rail Signature, gris rosé clair avec un bordeaux distinct. Aucun lime ni vert bouteille d’habillage. La surface du parc et le bandeau du registre des priorités sont maintenant neutres et différenciés par thème, sans ton ivoire ; les couleurs sémantiques du parc (loué, réservé, disponible, maintenance) restent présentes. Le bandeau principal demeure graphite. Les deux thèmes ont été recapturés après correction finale des contrastes. Le libellé « Signature Light » visible sur la capture Midnight est la destination de la bascule (pas le thème actif). Le harnais attend l’unique classe de thème effectivement appliquée avant chaque capture.

Le scénario `permission refusée` n’a pas pu être exercé dans `/cockpit` public sans contexte d’autorisations live. Les contrôles de doublons s’appuient sur le snapshot fictif nominal et ne remplacent pas une validation sur flux live non client.

## PR et commits

Les commits de la branche comprennent `136e0f7` (harnais visuel/accessibilité), `91437c2` (hiérarchie et accessibilité), `be40ba7` (constat intermédiaire), `58f158e` (palettes et contrastes), `7592f75` (assertions du harnais), plus les commits finaux de rapport et d’ajustement ciblé de surface. Deux PR brouillon empilées sont ouvertes : [Wave 1 — audit et harnais QA (#675)](https://github.com/oldtechnologic-code/astounding-marigold-5bbed4/pull/675) vers `main`, puis [Wave 2 — finition produit (#676)](https://github.com/oldtechnologic-code/astounding-marigold-5bbed4/pull/676) vers `feature/cockpit-qa-wave1` ; fusionner la première avant la seconde. La matrice PNG complète reste dans l’espace de travail (le dossier QA est exclu par le `.gitignore`) ; des captures desktop et mobile RTL représentatives avant/après sont jointes à la Wave 2. Aucune dépendance runtime n’a été ajoutée. Les deux PR sont en brouillon car 15 tests préexistants échouent encore sur les dates/fuseaux horaires.

## Fichiers principaux touchés

`package.json`, `package-lock.json`, `scripts/capture-cockpit.mjs`, `scripts/assert-cockpit.mjs`, `.github/workflows/ci.yml`, `src/app/command-shell.css`, `src/app/cockpit-elevation.css`, `src/components/cockpit/workspace.css`, `src/components/cockpit/cockpit-app.tsx`, `src/components/views/maintenance-view.tsx`, `qa/AUDIT_COCKPIT.md`, `qa/REPORT_FINAL.md`.
