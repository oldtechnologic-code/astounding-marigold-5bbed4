# Correctif — Import d'une photo de véhicule (application de gestion)

**Symptôme** : dans l'app de gestion, « Importer » / « Changer » la photo d'un véhicule (neuf ou
existant) ouvre directement la **caméra** — impossible de choisir une image depuis le stockage
interne, la galerie ou l'explorateur de fichiers.

**Cause** : l'attribut HTML `capture="environment"` sur les `<input type="file">`.
**Correctif** : suppression de cet attribut (+ 3 fiabilisations). Patch prêt à appliquer :
[`app-gestion-import-photo.patch`](./app-gestion-import-photo.patch).

---

## 1. Où se trouve le code de l'application de gestion

**Même dépôt GitHub**, mais **pas sur la branche de cette session** :

`https://github.com/oldtechnologic-code/astounding-marigold-5bbed4`

| Branche | Contenu | Dernier commit |
|---|---|---|
| **`oldtechnologic-code-patch-1`** | ✅ **L'app de gestion à la racine** (`src/components/views/*`, `src/app/api/*`, `prisma/`, `db/export/`) + le site dans le sous-dossier `site-public/` | `48ab311` — « Update vercel.json », 14/09/2026 00:48 (60 commits) |
| `website` | App de gestion (état plus ancien, ancêtre de `patch-1`) | `0f41fdf`, 10/09/2026 |
| `v0/web-architecture-analysis-13d77a95` | App de gestion (état initial v0) | `24e2dcf`, 10/09/2026 |
| `site-public` | Site public uniquement (branche active du site, 128 commits) | `478919e`, 20/09/2026 |
| `main` | ⚠️ **Site public uniquement** — l'app n'y est plus | `7314f3e` — PR #19, 14/09/2026 17:09 |

> ⚠️ **Point d'attention indépendant du bug** : le PR #19 (« premium automotive upgrade »,
> 14/09/2026) a remplacé le contenu de `main` par le **site public seul** (100 fichiers). Le
> dernier état complet de l'**app de gestion** est donc la branche
> **`oldtechnologic-code-patch-1`**. Si votre projet Vercel de l'app build depuis `main`, il
> déploie désormais le site et non l'application — à vérifier.

Cette session Arena est branchée sur `main` (site public) : c'est pourquoi le code de l'app n'est
pas visible ici, et pourquoi le correctif est livré sous forme de **patch vérifié** plutôt que
d'un commit direct sur la branche de l'app.

---

## 2. Le bug, précisément

Deux fichiers, même erreur (grep exhaustif de la branche `oldtechnologic-code-patch-1` : ce sont
les **seuls** `<input type="file">` de toute l'app) :

| Fichier | Ligne | Composant | Écran concerné |
|---|---|---|---|
| `src/components/views/vehicles-view.tsx` | 909 | `VehiclePhotoInput` | Champ « Photo du véhicule » du formulaire **nouveau véhicule** et **modification d'un véhicule** |
| `src/components/views/inspection-form.tsx` | 421 | `PhotoUploader` | Photos de l'**état des lieux / inspection** |

```tsx
// ❌ Avant — `capture` ordonne au système d'ouvrir la caméra
<input ref={inputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />

// ✅ Après — le système propose toutes les sources
<input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
```

`capture` est une directive de la spec HTML Media Capture : quand elle est présente, Android et
iOS **court-circuitent le sélecteur de fichiers** et lancent l'appareil photo. La retirer redonne
le comportement standard, sans rien changer d'autre.

---

## 3. Ce que le correctif change

1. **Suppression de `capture="environment"`** sur les deux inputs.
   - 📱 **Mobile** : le système propose le choix complet — *Galerie / Photos*, *Fichiers
     (stockage interne, Drive, Files)*, et *Appareil photo* reste disponible dans la liste.
   - 💻 **Desktop** : l'explorateur de fichiers s'ouvre normalement (Chrome, Edge, Firefox, Safari).
2. **`e.target.value = ""`** après sélection : re-choisir **le même fichier** redéclenche bien
   `onChange` (sinon rien ne se passe la 2ᵉ fois).
3. **Contrôle du type** : un fichier non-image est refusé avec un toast clair.
4. **`reader.onerror`** : toast si la lecture du fichier échoue (au lieu d'un silence).

**Inchangé** : `accept="image/*"`, le stockage en base64 dans `imageUrl`, les limites de taille
(5 Mo pour un véhicule, 2 Mo pour une inspection), l'aperçu, le bouton `X` de suppression, les
libellés « Importer » / « Changer », le champ caché `#imageUrl` et le reste du formulaire.

---

## 4. Application du correctif

### Option A — avec le patch (recommandé)

```bash
git clone https://github.com/oldtechnologic-code/astounding-marigold-5bbed4.git app-gestion
cd app-gestion
git checkout oldtechnologic-code-patch-1

# contrôle puis application
git apply --check /chemin/vers/app-gestion-import-photo.patch
git apply        /chemin/vers/app-gestion-import-photo.patch

# vérification : ne doit rien renvoyer
grep -rn "capture=" src/

git commit -am "fix(vehicules): import photo depuis galerie/fichiers (retrait de capture=caméra)"
git push origin oldtechnologic-code-patch-1
```

### Option B — à la main (2 minutes)

`src/components/views/vehicles-view.tsx` — composant `VehiclePhotoInput` :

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

puis, dans le JSX du même composant : retirer `capture="environment"` de l'input.

`src/components/views/inspection-form.tsx` — composant `PhotoUploader` : les 3 mêmes ajouts
(`e.target.value = ""`, contrôle `image/`, `reader.onerror`) et retrait de `capture="environment"`.

---

## 5. Recette de test

| Cas | Attendu |
|---|---|
| Android (Chrome) → Nouveau véhicule → Importer | Menu *Fichiers / Galerie / Appareil photo* — la caméra ne s'ouvre pas toute seule |
| Android → Modifier un véhicule → Changer | Idem, l'aperçu se met à jour, la valeur est bien enregistrée |
| iPhone/iPad (Safari) → Importer | *Bibliothèque photos / Prendre une photo / Parcourir* |
| Desktop (Chrome, Firefox, Safari, Edge) | Explorateur de fichiers, aperçu, enregistrement |
| Re-sélectionner **le même** fichier | L'image est bien rechargée |
| Fichier > 5 Mo / non-image | Toast d'erreur, aucune image cassée |
| Inspection (état des lieux) → photo | Même comportement (limite 2 Mo) |

---

## 6. Améliorations possibles ensuite (non incluses, sur demande)

- **Compression/redimensionnement côté client** (ex. max 1600 px, JPEG ~85 %) avant l'encodage
  base64 : photos de téléphone de 4 à 8 Mo → ~200 Ko, moins de rejets « trop volumineuse », base
  allégée, affichage plus rapide dans l'app **et** sur le site public.
- **Migration vers Supabase Storage + URL** dans `imageUrl` (déjà recommandée dans
  `INTEGRATION.md` §2) : le site sait déjà gérer une URL (`redirect 302`) comme un base64.
- **Bouton « Prendre une photo » explicite** à côté de « Importer » (input distinct avec
  `capture="environment"`), pour garder l'accès caméra direct en un geste.
- **Galerie multi-photos** par véhicule (la table ne stocke aujourd'hui qu'une seule `imageUrl`).
