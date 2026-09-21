#!/usr/bin/env bash
# =============================================================================
# AHMED RED CARS — Application du correctif « import photo » sur l'app de gestion
#
# Ce que fait ce script (rien d'autre, et rien de destructif) :
#   1. clone la branche de l'application de gestion dans un dossier temporaire
#   2. applique le patch choisi (par défaut 02-complet-optimisation.patch)
#   3. vérifie le résultat (plus de `capture=` imposé, fichiers attendus présents)
#   4. crée une branche de correctif, la pousse, et ouvre une PR (si `gh` est dispo)
#   5. avec --nettoyer-next : déversionne .next/ (157 Mo, contient une copie du .env)
#
# Usage :
#   bash appliquer-sur-app.sh                      # PR vers oldtechnologic-code-patch-1
#   bash appliquer-sur-app.sh --direct             # pousse directement sur la branche app
#   bash appliquer-sur-app.sh --nettoyer-next      # + déversionne .next/
#   bash appliquer-sur-app.sh --patch 01-minimal-retrait-capture.patch
#   bash appliquer-sur-app.sh --dry-run            # clone + applique + vérifie, sans pousser
#
# Prérequis : git ; `gh` authentifié (optionnel, pour ouvrir la PR automatiquement).
# =============================================================================
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/oldtechnologic-code/astounding-marigold-5bbed4.git}"
APP_BRANCH="${APP_BRANCH:-oldtechnologic-code-patch-1}"
FIX_BRANCH="${FIX_BRANCH:-fix/import-photo-galerie-fichiers}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PATCH_NAME="02-complet-optimisation.patch"
WORKROOT="${WORKROOT:-}"
DIRECT=0
CLEAN_NEXT=0
DRY_RUN=0

for arg in "$@"; do
  case "$arg" in
    --direct)        DIRECT=1 ;;
    --nettoyer-next) CLEAN_NEXT=1 ;;
    --dry-run)       DRY_RUN=1 ;;
    --patch)         echo "Usage : --patch=NOM (ex. --patch=01-minimal-retrait-capture.patch)" >&2; exit 2 ;;
    --patch=*)       PATCH_NAME="${arg#--patch=}" ;;
    -h|--help)       sed -n '2,25p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *)               echo "Option inconnue : $arg" >&2; exit 2 ;;
  esac
done

PATCH_FILE="$SCRIPT_DIR/$PATCH_NAME"
[ -f "$PATCH_FILE" ] || { echo "❌ Patch introuvable : $PATCH_FILE" >&2; exit 1; }

log()  { printf '\n\033[1m→ %s\033[0m\n' "$*"; }
ok()   { printf '  \033[32m✔\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m⚠\033[0m %s\n' "$*"; }
die()  { printf '\n\033[31m❌ %s\033[0m\n' "$*" >&2; exit 1; }

echo "=============================================================="
echo " Correctif import photo — app de gestion AHMED RED CARS"
echo "=============================================================="
echo " dépôt        : $REPO_URL"
echo " branche app  : $APP_BRANCH"
echo " patch        : $PATCH_NAME"
echo " mode         : $([ "$DRY_RUN" = 1 ] && echo 'dry-run (aucun push)' || { [ "$DIRECT" = 1 ] && echo "push direct sur $APP_BRANCH" || echo "branche $FIX_BRANCH + PR"; })"
echo " .next        : $([ "$CLEAN_NEXT" = 1 ] && echo 'déversionné dans le même commit' || echo 'laissé tel quel')"

# ---------------------------------------------------------------- 1. clone
if [ -n "$WORKROOT" ]; then
  WORK="$WORKROOT"; mkdir -p "$WORK"; rm -rf "$WORK/repo"
else
  WORK="$(mktemp -d "${TMPDIR:-/tmp}/app-gestion-photo-XXXXXX")"
fi
log "Clone de $APP_BRANCH dans $WORK/repo"
git clone --quiet --branch "$APP_BRANCH" --single-branch "$REPO_URL" "$WORK/repo"
cd "$WORK/repo"
ok "clone effectué — $(git rev-list --count HEAD) commits, tip $(git rev-parse --short HEAD)"

# Identité de commit : celle de la machine si elle existe, sinon repli explicite.
if ! git config user.email >/dev/null 2>&1 || [ -z "$(git config user.email)" ]; then
  git config user.email "correctif-photo@local"
  warn "git user.email non configuré sur cette machine → repli local « correctif-photo@local »"
fi
if ! git config user.name >/dev/null 2>&1 || [ -z "$(git config user.name)" ]; then
  git config user.name "Correctif import photo"
  warn "git user.name non configuré sur cette machine → repli local « Correctif import photo »"
fi

# ------------------------------------------------- 2. état des lieux attendu
log "Contrôle de l'arbre (on vérifie qu'il s'agit bien de l'app de gestion)"
for f in src/components/views/vehicles-view.tsx src/components/views/inspection-form.tsx; do
  [ -f "$f" ] || die "$f absent : ce n'est pas la branche de l'app de gestion ($APP_BRANCH ?)"
done
ok "les 2 fichiers ciblés par le patch sont présents"

AVANT=$(grep -rn 'capture="environment"' src/ | wc -l | tr -d ' ')
ok "inputs avec capture=\"environment\" avant correctif : $AVANT"
[ "$AVANT" -ge 2 ] || warn "attendu 2 ; le patch pourrait avoir déjà été appliqué"

# ---------------------------------------------------------------- 3. patch
log "Application du patch"
git apply --check "$PATCH_FILE" || die "le patch ne s'applique pas proprement (code déjà modifié ?)"
git apply "$PATCH_FILE"
ok "patch appliqué"

# ------------------------------------------------------------- 4. nettoyage
if [ "$CLEAN_NEXT" = 1 ]; then
  log "Déversionnage de .next/ (artefacts de build, ~157 Mo)"
  if git ls-files --error-unmatch .next >/dev/null 2>&1; then
    git rm -r --cached --quiet .next
    rm -rf .next
    grep -qxF '.next/' .gitignore 2>/dev/null || echo '.next/' >> .gitignore
    ok ".next/ retiré de l'index (les fichiers restent dans l'historique : voir la rotation du mot de passe)"
  else
    warn ".next/ n'était pas versionné, rien à faire"
  fi
fi

# ------------------------------------------------------------ 5. vérification
log "Vérification du résultat"
RESTE=$(grep -rn 'capture=' src/ | wc -l | tr -d ' ')
if [ "$PATCH_NAME" = "01-minimal-retrait-capture.patch" ]; then
  [ "$RESTE" -eq 0 ] || die "il reste $RESTE occurrence(s) de capture= dans src/"
  ok "plus aucun attribut capture= dans src/"
else
  [ "$RESTE" -eq 1 ] || die "attendu 1 seule occurrence (le bouton caméra dédié), trouvé $RESTE"
  ok "1 seule occurrence de capture= : le bouton « Prendre une photo », assumé"
  [ -f src/lib/image-import.ts ] || die "src/lib/image-import.ts manquant"
  ok "nouveau module src/lib/image-import.ts présent ($(wc -c < src/lib/image-import.ts) octets)"
fi
grep -q 'importImage' src/components/views/vehicles-view.tsx   || die "importImage absent de vehicles-view.tsx"
grep -q 'importImage' src/components/views/inspection-form.tsx || die "importImage absent de inspection-form.tsx"
ok "les 2 vues utilisent bien importImage"
git --no-pager diff --stat HEAD

# ------------------------------------------------------------------ 6. commit
MSG="fix(vehicules): import photo depuis galerie/fichiers/desktop

- retrait de capture=\"environment\" sur les inputs fichier (vehicles-view,
  inspection-form) : le système propose Galerie / Fichiers / Appareil photo sur
  mobile et l'explorateur sur desktop, au lieu d'imposer la caméra
- nouveau module src/lib/image-import.ts : redimensionnement (1600 px véhicule,
  1280 px inspection) + compression JPEG avant encodage base64, repli sur
  l'original si le canvas est indisponible, jamais plus lourd que l'original
- bouton « Prendre une photo » dédié sur mobile, état « Traitement… »
- re-sélection du même fichier possible, fichiers non-image refusés, erreurs de
  lecture remontées en toast"
[ "$CLEAN_NEXT" = 1 ] && MSG="$MSG
- chore: déversionne .next/ (artefacts de build)"

log "Commit"
if [ "$DIRECT" = 1 ]; then
  git add -A
  git commit --quiet -m "$MSG"
  ok "commit $(git rev-parse --short HEAD) sur $APP_BRANCH"
else
  git checkout --quiet -b "$FIX_BRANCH"
  git add -A
  git commit --quiet -m "$MSG"
  ok "commit $(git rev-parse --short HEAD) sur $FIX_BRANCH"
fi

if [ "$DRY_RUN" = 1 ]; then
  warn "dry-run : rien n'est poussé. Le clone est dans $WORK/repo"
  exit 0
fi

# ------------------------------------------------------------------- 7. push
log "Push"
if [ "$DIRECT" = 1 ]; then
  git push --quiet origin "$APP_BRANCH"
  ok "poussé sur $APP_BRANCH → Vercel/Netlify redéploient l'app si cette branche est la Production Branch"
else
  git push --quiet -u origin "$FIX_BRANCH"
  ok "branche $FIX_BRANCH poussée"
  if command -v gh >/dev/null 2>&1 && [[ "$REPO_URL" == *github.com* ]]; then
    log "Ouverture de la PR"
    if PR_URL=$(gh pr create --base "$APP_BRANCH" --head "$FIX_BRANCH" \
        --title "fix(app): import photo depuis galerie / fichiers / desktop (retrait de capture=caméra)" \
        --body "Correctif préparé et vérifié (git apply --check, esbuild, tsc strict, 24 tests).
Détails : \`correctif-app-import-photo/README.md\` sur la branche du site.

- Bug : \`capture=\"environment\"\` sur les 2 inputs fichier → la caméra s'ouvrait au lieu du sélecteur (galerie, stockage interne, explorateur desktop).
- Ajouts : compression/redimensionnement côté client (\`src/lib/image-import.ts\`), bouton « Prendre une photo » sur mobile, état « Traitement… ».
- Aucun changement serveur, API, schéma Prisma ni format stocké (toujours base64 dans \`imageUrl\`)." 2>&1); then
      ok "PR créée : $PR_URL"
    else
      warn "gh pr create a échoué : $PR_URL"
      warn "ouvrez la PR à la main : base $APP_BRANCH ← head $FIX_BRANCH"
    fi
  else
    warn "\`gh\` indisponible : ouvrez la PR à la main (base $APP_BRANCH ← head $FIX_BRANCH)"
  fi
fi

# ---------------------------------------------------------------- 8. suite
cat <<'EOF'

==============================================================
 ✅ Correctif en place — reste à faire de votre côté
==============================================================
 1. VERCEL (2 min, réversible) — sinon le prochain déploiement publiera le SITE à la place de l'APP :
      vercel.com → équipe oldtechnologic-8691 → projet astounding-marigold-5bbed4
      → Settings → Git → Production Branch = oldtechnologic-code-patch-1 → Save
      (idem pour le projet ahmedredcars.ma s'il sert l'app ; supprimer ou repointer
       le projet « site-public » qui échoue à chaque push)
 2. 🔴 MOT DE PASSE DE LA BASE (urgent) : .next/standalone/.env est versionné sur les
    branches de l'app et contient DATABASE_URL / DIRECT_URL Supabase complètes.
      Supabase → Settings → Database → Reset database password
      → mettre à jour les variables Vercel/Netlify + .env locaux → redéployer
 3. Vérifier en production : ouvrir l'app sur mobile, fiche véhicule → « Importer »
    (galerie/fichiers proposés, caméra non imposée) et bouton 📷 (caméra directe).
 Détails : ETAT-BRANCHES-ET-DEPLOIEMENTS.md et correctif-app-import-photo/README.md
==============================================================
EOF
