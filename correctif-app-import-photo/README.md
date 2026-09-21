# Correctif — Import d'une photo de véhicule (application de gestion)

**Symptôme** : dans l'app de gestion, « Importer » / « Changer » la photo d'un véhicule (neuf ou
existant) ouvre directement la **caméra** — impossible de choisir une image déjà présente dans le
stockage interne, la galerie, Drive ou l'explorateur de fichiers.

**Cause** : l'attribut HTML `capture="environment"` posé sur les `<input type="file">`.
**Correctif** : suppression de cet attribut, plus deux améliorations optionnelles (compression
côté client et bouton caméra dédié).

| Fichier livré | Rôle |
|---|---|
| [`01-minimal-retrait-capture.patch`](./01-minimal-retrait-capture.patch) | Le bug seul : 2 fichiers modifiés |
| [`02-complet-optimisation.patch`](./02-complet-optimisation.patch) | Le bug **+** compression/redimensionnement **+** bouton « Prendre une photo » : 2 fichiers modifiés + 1 nouveau module |
| [`test-image-import.mjs`](./test-image-import.mjs) | Batterie de 24 vérifications du nouveau module (Node, sans navigateur) |

---

## 1. Où se trouve le code de l'application de gestion

**Même dépôt GitHub**, mais **pas sur la branche de cette session Arena** :

`https://github.com/oldtechnologic-code/astounding-marigold-5bbed4`

| Branche | Contenu | Dernier commit |
|---|---|---|
| **`oldtechnologic-code-patch-1`** | ✅ **L'app de gestion à la racine** (`src/components/views/*`, `src/app/api/*`, `prisma/`, `db/export/`) + le site dans le sous-dossier `site-public/` | `48ab311` — « Update vercel.json », 14/09/2026 00:48 (60 commits) |
| `website` | App de gestion, état plus ancien (ancêtre de `patch-1`) | `0f41fdf`, 10/09/2026 |
| `v0/web-architecture-analysis-13d77a95` | App de gestion, état initial v0 | `24e2dcf`, 10/09/2026 |
| `site-public` | Site public seul (branche active du site, 128 commits) | `478919e`, 20/09/2026 |
| `main` | ⚠️ **Site public seul** — l'app n'y est plus | `7314f3e` — PR #19, 14/09/2026 17:09 |

> ⚠️ **Point d'attention indépendant du bug** : le PR #19 (« premium automotive upgrade »,
> 14/09/2026) a remplacé le contenu de `main` par le **site public seul** (100 fichiers, racine
> `src/` = le site). Le dernier état complet de l'**app de gestion** est donc la branche
> **`oldtechnologic-code-patch-1`**.
>
> 👉 **État vérifié des déploiements Vercel/Netlify, risque sur `main`, options de remise en
> ordre et secret de base exposé** : voir
> [`ETAT-BRANCHES-ET-DEPLOIEMENTS.md`](../ETAT-BRANCHES-ET-DEPLOIEMENTS.md) (contrôlé le
> 21/09/2026 : l'app est bien en production sur
> `https://astounding-marigold-5bbed4.vercel.app`, mais sa build précède le PR #19).

Les patchs sont calculés sur `oldtechnologic-code-patch-1` (chemins depuis la **racine de l'app**,
donc hors du sous-dossier `site-public/`).

---

## 2. Le bug, précisément

Grep exhaustif de la branche de l'app : ce sont les **deux seuls** `<input type="file">` de tout
le code, et les deux portent l'attribut fautif.

| Fichier | Ligne | Composant | Écran concerné |
|---|---|---|---|
| `src/components/views/vehicles-view.tsx` | 909 | `VehiclePhotoInput` | Champ « Photo du véhicule » du formulaire **nouveau véhicule** et **modification d'un véhicule** |
| `src/components/views/inspection-form.tsx` | 421 | `PhotoUploader` | Photos de l'**état des lieux / inspection** (départ et retour) |

```tsx
// ❌ Avant — `capture` ordonne au système d'ouvrir la caméra
<input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />

// ✅ Après — le système propose toutes les sources
<input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
```

`capture` est une directive de la spec *HTML Media Capture* : dès qu'elle est présente, Android et
iOS **court-circuitent le sélecteur de fichiers** et lancent l'appareil photo. La retirer rétablit
le comportement standard, sans rien changer d'autre.

---

## 3. Les deux patchs — lequel choisir

| | `01-minimal` | `02-complet` |
|---|---|---|
| Retrait de `capture` (le bug) | ✅ | ✅ |
| Re-sélection du **même** fichier possible (`e.target.value = ""`) | ✅ | ✅ |
| Fichier non-image refusé avec un toast clair | ✅ | ✅ |
| Toast si la lecture du fichier échoue (`reader.onerror`) | ✅ | ✅ |
| **Compression / redimensionnement** avant encodage base64 | — | ✅ nouveau module `src/lib/image-import.ts` |
| Photos de téléphone de 5 à 20 Mo acceptées (au lieu d'être refusées à 5 Mo / 2 Mo) | — | ✅ |
| **Bouton « Prendre une photo »** dédié, affiché seulement sur mobile | — | ✅ |
| État « Traitement… » + bouton désactivé pendant la conversion | — | ✅ |
| `flex-wrap` sur la ligne du champ (pas de débordement à 360 px) | — | ✅ |
| Fichiers touchés | 2 | 2 + 1 créé |
| Risque | minimal | faible (aucune logique serveur touchée) |

⚠️ **Appliquer l'un OU l'autre** — ils modifient les mêmes lignes. Recommandé : **`02-complet`**,
parce que les photos sont stockées en **base64 dans la base** : sans compression, chaque photo de
téléphone ajoute 4 à 10 Mo à `Vehicle."imageUrl"`, aux exports `db/export/vehicles.json`, aux
sauvegardes et au temps d'affichage (app **et** site public, qui sert cette colonne via
`/api/public/vehicles/[id]/image`).

### Réglages du patch complet

| | Véhicule | Inspection |
|---|---|---|
| Côté max après redimensionnement | 1600 px | 1280 px |
| Qualité JPEG | 0,85 | 0,82 |
| Fichier source accepté jusqu'à | 20 Mo | 20 Mo |
| Poids base64 enregistré max | 5 Mo (limite actuelle, inchangée) | 2 Mo (limite actuelle, inchangée) |

Ordre de grandeur observé : une photo 4000 × 3000 de 6 Mo → **1600 × 1200, ~200 à 350 Ko**.

### Garanties du module `src/lib/image-import.ts`

1. **Jamais plus lourd que l'original** : si le canvas produit un fichier plus gros, l'original est
   conservé tel quel.
2. **Jamais dégradé silencieusement** : les formats que le canvas ré-encode mal (`HEIC`, `GIF`
   animé, `SVG`, `TIFF`…) sont transmis **intacts**.
3. **Transparence respectée** : `PNG` et `WebP` restent en PNG (pas de fond noir) ; le JPEG reçoit
   un fond blanc explicite, puisque ce format n'a pas de canal alpha.
4. **Repli systématique** : canvas indisponible, image non décodable, rendu serveur → l'image
   d'origine est renvoyée, jamais une page cassée.
5. **Erreurs parlantes** : `ImageImportError` avec un message français affiché directement en toast
   (`not-an-image`, `input-too-big`, `output-too-big`, `unreadable`).
6. **Aucune dépendance ajoutée** : `FileReader` + `<canvas>` natifs, rien à installer. Le module
   est purement client et ne change **ni** l'API, **ni** le schéma Prisma, **ni** le format stocké
   (toujours une data URL base64 dans `imageUrl`).

### Bouton caméra

Le champ principal n'impose plus la caméra, mais le geste direct reste disponible : sur mobile
(`useIsMobile()` de `@/hooks/use-mobile`, déjà présent dans l'app), un bouton icône 📷 « Prendre une
photo » jouant sur un second `<input capture="environment">` est affiché à côté d'« Importer ».
Sur desktop il n'apparaît pas (`capture` y est ignoré, le bouton ferait doublon). Dans
`inspection-form`, l'espace est trop contraint (vignette 36 px) : un seul bouton « Photo », qui
ouvre le sélecteur complet — la caméra y reste proposée par le système.

---

## 4. Application

### Option A0 — le script (une commande, recommandé)

[`appliquer-sur-app.sh`](./appliquer-sur-app.sh) clone la branche de l'app, applique le patch,
**vérifie** le résultat, crée la branche de correctif, la pousse et ouvre la PR (si `gh` est
authentifié) — puis affiche la checklist Vercel / mot de passe de base.

```bash
bash correctif-app-import-photo/appliquer-sur-app.sh --dry-run          # voir sans rien pousser
bash correctif-app-import-photo/appliquer-sur-app.sh                    # branche + PR
bash correctif-app-import-photo/appliquer-sur-app.sh --direct           # pousse sur la branche app
bash correctif-app-import-photo/appliquer-sur-app.sh --direct --nettoyer-next   # + déversionne .next/
```

Options : `--patch=01-minimal-retrait-capture.patch` (correctif minimal), `APP_BRANCH=…`,
`FIX_BRANCH=…`, `REPO_URL=…`. Le script s'arrête proprement si l'arbre n'est pas celui de l'app ou
si le patch a déjà été appliqué. Testé en dry-run, mode PR et mode direct (clone réel, push réel
sur dépôt de test).

### Option A — avec le patch, à la main

```bash
git clone https://github.com/oldtechnologic-code/astounding-marigold-5bbed4.git app-gestion
cd app-gestion
git checkout oldtechnologic-code-patch-1

# au choix (jamais les deux)
cp /chemin/vers/02-complet-optimisation.patch .
git apply --check 02-complet-optimisation.patch   # doit ne rien afficher
git apply        02-complet-optimisation.patch

# vérification : seul le bouton caméra dédié doit subsister
grep -rn "capture=" src/

git status          # 2 fichiers modifiés + src/lib/image-import.ts (nouveau)
git add -A
git commit -m "fix(vehicules): import photo depuis galerie/fichiers/desktop + optimisation client

- retrait de capture=\"environment\" sur les 2 inputs (vehicles-view, inspection-form)
- nouveau module src/lib/image-import.ts : redimensionnement 1600/1280 px + JPEG 0.85/0.82
- bouton « Prendre une photo » dédié sur mobile, état « Traitement… »
- re-sélection du même fichier, refus des non-images, erreurs de lecture remontées"
git push origin oldtechnologic-code-patch-1
```

Puis redéploiement Vercel/Netlify de l'app depuis cette branche.

### Option B — à la main (2 minutes, correctif minimal)

`src/components/views/vehicles-view.tsx`, composant `VehiclePhotoInput` :

```tsx
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";                       // ← ajouté
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Fichier non image — choisissez une photo"); return; }  // ← ajouté
    if (file.size > 5_000_000) { toast.error("Image trop volumineuse (max 5MB)"); return; }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setPhoto(dataUrl);
      onChange(dataUrl);
    };
    reader.onerror = () => toast.error("Lecture de l'image impossible — réessayez");   // ← ajouté
    reader.readAsDataURL(file);
  };
```

puis retirer `capture="environment"` de l'`<input>` du même composant.
Mêmes 3 ajouts + retrait de `capture` dans `PhotoUploader` (`inspection-form.tsx`, limite 2 Mo).

---

## 5. Vérifications déjà effectuées sur ces patchs

| Contrôle | Résultat |
|---|---|
| `git apply --check` sur les fichiers réels de `oldtechnologic-code-patch-1` | ✅ les 2 patchs s'appliquent sans conflit |
| Compilation esbuild des 3 fichiers (TSX/TS) | ✅ aucune erreur |
| `tsc --noEmit` en mode `strict` sur `src/lib/image-import.ts` | ✅ 0 erreur de type |
| `tsc --noEmit` sur les 2 vues, avant vs après correctif | ✅ jeux d'erreurs **identiques** (aucune régression introduite) |
| Batterie de tests du module (`test-image-import.mjs`) | ✅ **24/24** |
| `grep -rn "capture=" src/` après application | ✅ 0 occurrence (patch 01) / 1 seule, le bouton caméra assumé (patch 02) |

Ce que couvrent les 24 vérifications : refus des non-images, refus au-delà de `maxInputBytes`,
échec de lecture, image déjà petite non retouchée, redimensionnement exact au côté max, encodage
JPEG q=0.85, fond blanc posé pour le JPEG, PNG conservé en PNG sans fond forcé, résultat jamais
plus lourd que l'original, refus si le résultat dépasse `maxOutputBytes`, HEIC/GIF/SVG transmis
tels quels, canvas indisponible, `<img>` non décodable, exactitude de `dataUrlBytes`, comportement
sans `document` (SSR), réglages réels véhicule et inspection.

Les relancer :

```bash
cd app-gestion            # après application du patch 02
npx esbuild src/lib/image-import.ts --outfile=/tmp/image-import.mjs --format=esm
IMAGE_IMPORT_JS=/tmp/image-import.mjs node /chemin/vers/test-image-import.mjs
```

---

## 6. Recette de test manuel

| Cas | Attendu |
|---|---|
| Android (Chrome) → Nouveau véhicule → **Importer** | Menu *Fichiers / Galerie / Appareil photo* — la caméra ne s'ouvre **pas** toute seule |
| Android → même écran → bouton **📷** | La caméra s'ouvre directement (geste court conservé) |
| Android → Modifier un véhicule → **Changer** | Idem ; l'aperçu se met à jour et la valeur est bien enregistrée |
| iPhone / iPad (Safari) → Importer | *Bibliothèque photos / Prendre une photo / Parcourir* |
| Desktop (Chrome, Edge, Firefox, Safari) | Explorateur de fichiers ; **pas** de bouton caméra ; aperçu + enregistrement |
| Photo de téléphone de 6 à 12 Mo | Acceptée (patch 02), aperçu net, poids stocké ~200-350 Ko |
| Re-sélectionner **le même** fichier | L'image est bien rechargée |
| Fichier non-image (PDF, APK…) | Toast « Fichier non image — choisissez une photo » |
| Inspection (état des lieux) → **Photo** | Même comportement, limite 2 Mo |
| Réseau/base lente après enregistrement | La photo réapparaît à la réouverture de la fiche |

---

## 7. Aller plus loin (non inclus, sur demande)

- **Migration vers Supabase Storage + URL** dans `imageUrl` (déjà recommandée par
  `INTEGRATION.md` §2) : le site public sait déjà gérer une URL (`redirect 302`) comme un base64
  (`src/lib/repo.ts` → `getVehicleImage`). C'est la vraie solution de fond : plus de base64 en
  base, CDN, et des originaux pleine résolution disponibles.
- **Galerie multi-photos** par véhicule (la table ne stocke aujourd'hui qu'une seule `imageUrl`) :
  colonne `photos jsonb` ou table `VehicleImage`, avec réordonnancement et photo principale.
- **Reprise des photos existantes** : script de recompression des `imageUrl` base64 déjà en base
  (gain de place immédiat sur les véhicules importés avant ce correctif).
- **Recadrage 16:9** optionnel avant enregistrement, pour une grille de flotte homogène côté site
  public.
