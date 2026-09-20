# Import de photo véhicule — correctif « galerie au lieu de la caméra » (app de gestion)

> **Contexte.** Le dépôt `astounding-marigold-5bbed4` est le **site public** AHMED RED CARS : il ne
> contient **aucun** champ d'import (`grep` : zéro `<input type="file">`, zéro `capture`, zéro
> `getUserMedia`). Il se contente de **lire** `Vehicle."imageUrl"`. L'écran « nouvelle voiture /
> changer la photo » appartient à **l'application de gestion**, qui n'est pas dans ce dépôt.
> Ce document est donc le **correctif prêt à coller** côté application de gestion.

---

## 1. La cause (presque à coup sûr)

Sur mobile, le navigateur choisit *qui* ouvre le sélecteur en fonction de **deux attributs** du
`<input type="file">` :

| Attribut | Effet réel sur mobile |
|---|---|
| `capture` (ou `capture="environment"` / `"camera"` / `"rear"`) | **Force l'appareil photo**, sans proposer la galerie. C'est exactement le symptôme décrit. |
| `accept="image/*"` seul | **Pas de forçage** : iOS propose « Photothèque / Prendre une photo / Parcourir », Android propose la galerie (et souvent un bouton appareil photo). |
| `capture="user"` / `"front"` | Force la **caméra frontale** (encore pire pour une photo de voiture). |
| `accept` absent mais input dans un `<form enctype>` particulier, ou input rendu `hidden` + `display:none` | Peut empêcher tout opening du picker (surtout Safari iOS). |

Les 3 autres causes fréquentes du même symptôme :

1. **Input caché de façon agressive** (`display:none` sur l'`<input>`, ou `pointer-events:none`
   sur son wrapper, ou `overflow:hidden` + `opacity:0` **associé à un `z-index`** qui met le bouton
   *au-dessus* de l'input) → sur Safari iOS le clic est capté par le mauvais élément et retombe sur
   le raccourci caméra.
2. **Webview / TWA / wrapper natif** (Capacitor, Cordova, WebView Android, application ajoutée à
   l'écran d'accueil sur iOS) → le pont natif intercepte `onShowPicker` et renvoie **toujours** à la
   caméra s'il n'a pas la permission/le `intent` de galerie.
3. **Un seul bouton « Appareil photo »** dans l'UI, le choix galerie n'ayant jamais été implémenté
   (souvent hérité d'un tutoriel « take photo upload »).

### Localiser les lignes fautives dans le dépôt de l'app de gestion

```bash
# 1) tous les champs fichiers + attributs de capture
grep -rniE 'capture|type=.file.|accept=.*image' src app pages components 2>/dev/null

# 2) ouverture programmatique d'un picker (les pièges iOS sont là)
grep -rniE 'click\(\)|showPicker\(|createObjectURL|FileReader|getUserMedia' src app pages components

# 3) si l'app est un wrapper Capacitor/Cordova
grep -rniE 'Camera\.|getPhoto|chooseImage|imagePicker|AndroidManifest' .
```

Toute ligne qui contient `capture` **dans un input destiné à une photo de véhicule** est à supprimer
(ou à réserver à un bouton secondaire « Appareil photo »).

---

## 2. Correctif minimal (le plus petit changement qui règle le problème)

**Avant :**

```html
<input type="file" accept="image/*" capture="environment" />
```

**Après :**

```html
<input
  type="file"
  accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.png,.jpg,.jpeg,.webp,.heic,image/*;capture"
/>
```

- `capture` retiré de l'attribut → la galerie redevient possible.
- `image/*;capture` dans `accept` → **Android 14+ / Chrome** : ce fichier n'est pas un type
  « photo picker » pur, ce qui **rétablit le choix Appareil photo** dans le menu (bug connu
  Chrome/Android 14 avec `accept="image/*"` seul, où l'onglet caméra disparaît). Les fichiers
  non image sont de toute façon rejetés côté JS (§3, étape `validate()`).

> Si vous préférez du très explicite (recommandé) : **deux boutons**, « Galerie / Fichiers »
> (input sans `capture`) et « Appareil photo » (input avec `capture="environment"`). C'est la
> seule façon de garantir les deux chemins sur **tous** les navigateurs mobiles, et ça marche
> aussi en PWA/webview. Le composant du §3 le fait déjà.

---

## 3. Composant React prêt à l'emploi (mobile **et** desktop)

`components/ImagePicker.tsx` — galerie + appareil photo + drag & drop desktop + compression
(base64 compatible avec `Vehicle."imageUrl"` tel que le lit le site public), et repli clair si
iOS bloque le picker (mode écran d'accueil).

```tsx
"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

type Props = {
  /** data URL base64 (format lu par le site public) ou URL http(s) */
  value?: string | null;
  onChange: (dataUrl: string | null) => void;
  label?: string;
  /** max en Mo avant refus (défaut 12) */
  maxMb?: number;
  /** dimensions max après recadrage auto (défaut 1600) */
  maxSize?: number;
  quality?: number; // défaut 0.82
  disabled?: boolean;
};

const IMAGE_TYPES = [
  "image/png", "image/jpeg", "image/webp", "image/heic", "image/heif", "image/avif",
];

function isImage(f: File) {
  const n = f.name.toLowerCase();
  return (
    IMAGE_TYPES.includes(f.type) ||
    /\.(jpe?g|png|webp|heic|heif|avif|gif|bmp)$/i.test(n)
  );
}

/** Redimensionne + recompile en JPEG : photo légère, base64 raisonnable en base. */
async function fileToDataUrl(
  file: File,
  maxSize = 1600,
  quality = 0.82
): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return await readAsDataUrl(file); // GIF/HEIC non décodables → brut

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return await readAsDataUrl(file);
  ctx.fillStyle = "#ffffff"; // fond opaque : pas de noir sur PNG transparent
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return canvas.toDataURL("image/jpeg", quality);
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(new Error("lecture impossible"));
    fr.readAsDataURL(file);
  });
}

export function ImagePicker({
  value,
  onChange,
  label = "Photo du véhicule",
  maxMb = 12,
  maxSize = 1600,
  quality = 0.82,
  disabled,
}: Props) {
  const id = useId();
  const galleryRef = useRef<HTMLInputElement>(null); // PAS de capture → galerie + fichiers
  const cameraRef = useRef<HTMLInputElement>(null); // capture → appareil photo direct
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [iOSStandalone, setIOSStandalone] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const iOS = /iP(hone|ad|od)/.test(ua) || (navigator.maxTouchPoints > 1 && ua.includes("Mac"));
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    setIOSStandalone(iOS && standalone);
  }, []);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      setError(null);
      const file = files?.[0];
      if (!file) return;
      if (!isImage(file)) {
        setError("Fichier non reconnu comme image. Choisissez un JPG, PNG, WEBP ou HEIC.");
        return;
      }
      if (file.size > maxMb * 1024 * 1024) {
        setError(`Image trop lourde (max ${maxMb} Mo).`);
        return;
      }
      setBusy(true);
      try {
        onChange(await fileToDataUrl(file, maxSize, quality));
      } catch {
        setError("Impossible de lire cette image. Réessayez ou prenez une nouvelle photo.");
      } finally {
        setBusy(false);
        // indispensable : sinon "annuler" 2× bloque le même input sur iOS
        if (galleryRef.current) galleryRef.current.value = "";
        if (cameraRef.current) cameraRef.current.value = "";
      }
    },
    [maxMb, maxSize, quality, onChange]
  );

  const btn =
    "inline-flex h-10 items-center gap-2 rounded-lg border border-black/10 bg-white px-3 text-sm font-semibold text-neutral-900 shadow-sm transition hover:bg-neutral-50 disabled:opacity-50";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {value && (
          <button
            type="button"
            className="text-sm font-medium text-red-700 underline-offset-2 hover:underline"
            onClick={() => onChange(null)}
          >
            Retirer
          </button>
        )}
      </div>

      {/* Inputs : visibles et activables, jamais display:none (casse Safari iOS) */}
      <input
        ref={galleryRef}
        id={id}
        type="file"
        className="sr-only"
        accept="image/png,image/jpeg,image/webp,image/heic,image/heif,.png,.jpg,.jpeg,.webp,.heic,image/*;capture"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={cameraRef}
        type="file"
        className="sr-only"
        accept="image/*"
        capture="environment"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={[
          "rounded-xl border border-dashed p-4",
          dragging ? "border-red-600 bg-red-50" : "border-black/15 bg-neutral-50",
        ].join(" ")}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn} disabled={busy || disabled} onClick={() => galleryRef.current?.click()}>
            {busy ? "Traitement…" : "Choisir depuis la galerie / fichiers"}
          </button>
          <button type="button" className={btn} disabled={busy || disabled} onClick={() => cameraRef.current?.click()}>
            Appareil photo
          </button>
          <span className="text-xs text-neutral-500">
            JPG, PNG, WEBP, HEIC — {maxSize} px max, compression auto
          </span>
        </div>

        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt="Aperçu"
            className="mt-3 aspect-[3/2] w-full rounded-lg object-cover"
          />
        )}
      </div>

      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}

      {iOSStandalone && (
        <p className="mt-2 text-xs text-neutral-600">
          iOS : si « Photothèque » ne s'ouvre pas depuis l'app installée, ouvrez la page dans
          <b> Safari</b> (c'est une limitation WebKit du mode écran d'accueil, pas un bug du champ).
        </p>
      )}
    </div>
  );
}
```

Utilisation dans le formulaire véhicule :

```tsx
<ImagePicker
  label={isEdit ? "Changer la photo" : "Photo du véhicule"}
  value={form.imageUrl}
  onChange={(dataUrl) => form.setFieldValue("imageUrl", dataUrl)}
/>
```

`sr-only` (Tailwind) cache visuellement l'input **sans** `display:none` → le `click()` programmatique
reste autorisé sur tous les navigateurs.

---

## 4. Version sans React (HTML + JS, à adapter à n'importe quel front)

```html
<button type="button" id="pick">Choisir depuis la galerie</button>
<button type="button" id="snap">Appareil photo</button>
<input id="gallery" type="file" hidden
       accept="image/png,image/jpeg,image/webp,image/heic,.png,.jpg,.jpeg,.webp,.heic,image/*;capture">
<input id="camera" type="file" hidden accept="image/*" capture="environment">
<img id="preview" alt="Aperçu" style="max-width:320px;display:none">

<script>
  const MAX = 1600, Q = 0.82, MAX_MB = 12;
  const toDataUrl = (f) => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(f);
  });

  async function compress(file) {
    if (file.type === "image/gif") return await toDataUrl(file);
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await img.decode().catch(() => {});
    const s = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    return c.toDataURL("image/jpeg", Q);
  }

  async function onFiles(files) {
    const f = files && files[0];
    if (!f) return;
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name))
      return alert("Image non reconnue (JPG, PNG, WEBP, HEIC).");
    if (f.size > MAX_MB * 1024 * 1024) return alert("Image trop lourde (max " + MAX_MB + " Mo).");
    const dataUrl = await compress(f);
    const p = document.getElementById("preview");
    p.src = dataUrl; p.style.display = "block";
    document.forms[0].imageUrl.value = dataUrl; // ← votre champ/état
    document.getElementById("gallery").value = "";
    document.getElementById("camera").value = "";
  }

  gallery.addEventListener("change", (e) => onFiles(e.target.files));
  camera.addEventListener("change", (e) => onFiles(e.target.files));
  pick.addEventListener("click", () => gallery.click());
  snap.addEventListener("click", () => camera.click());
  // drag & drop desktop
  document.addEventListener("dragover", (e) => e.preventDefault());
  document.addEventListener("drop", (e) => { e.preventDefault(); onFiles(e.dataTransfer.files); });
</script>
```

---

## 5. Si l'app de gestion est empaquetée (Capacitor / Cordova / WebView / TWA)

- **Android (Capacitor)** : sans déclaration d'intent, le webview n'ouvre que la caméra ou que le
  gestionnaire de fichiers. Ajouter dans `android/app/src/main/AndroidManifest.xml` :

  ```xml
  <queries>
    <intent><action android:name="android.media.action.IMAGE_CAPTURE" /></intent>
    <intent><action android:name="android.intent.action.GET_CONTENT" />
           <data mime-type="image/*" /></intent>
    <intent><action android:name="android.intent.action.PICK_IMAGES" /></intent>
  </queries>
  ```

  et les permissions utiles : `CAMERA`, `READ_MEDIA_IMAGES` (Android 13+) /
  `READ_EXTERNAL_STORAGE` ≤ 12 (`maxSdkVersion="32"`).
- **Cordova** : ne pas mettre `capture` dans l'input et laisser `Camera.getPicture` avec
  `destinationType: FILE_URI, sourceType: PictureSourceType.PHOTOLIBRARY` pour le bouton galerie.
- **iOS en mode « ajout à l'écran d'accueil »** : le `PHPicker` d'un input fichier est capricieux en
  `display-mode: standalone` (dialogue qui ne se rouvre plus après un « Annuler », parfois retour
  direct à l'appareil photo). Correctifs : (1) `input.value = ""` après chaque choix, (2) ne jamais
  laisser `capture` sur l'input principal, (3) afficher le repli du §3, (4) en dernier recours faire
  ouvrir la page dans Safari.
- **TWA/WebView avec WebViewClient** : il faut implémenter `onShowFileChooser` (Android), sinon
  aucun picker ne s'ouvre et la caméra « semble » être la seule option.

---

## 6. Côté données : rien à changer, mais attention à la taille

L'app de gestion stocke la photo **en base64 (`data:` URL) dans `Vehicle."imageUrl"`**, et le site
public la sert en binaire via `/api/public/vehicles/[id]/image` (avec cache 60 s) —
`src/lib/repo.ts` :

```ts
if (/^https?:\/\//i.test(raw)) return { redirect: raw };
const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(raw);
```

Conséquences pratiques :

- Toujours **compresser avant d'écrire** (le §3/§4 le fait : 1600 px, JPEG q≈0.82 → ≈150–400 ko de
  base64). Une photo brute d'appareil (4–8 Mo) en base64 → 6–11 Mo dans la ligne, lent sur 4G et
  coûteux en base.
- Si la colonne est un `text`, ça passe ; si elle est bornée (`varchar(n)`), vérifier `n` :
  ```sql
  SELECT character_maximum_length FROM information_schema.columns
  WHERE table_name = 'Vehicle' AND column_name = 'imageUrl';
  ```
- Alternative plus propre : **Supabase Storage** (bucket `vehicle-photos`, objet = `vehicleId.jpg`)
  et écrire l'URL `https://…/object/public/…` dans `imageUrl`. Le site public suit déjà les URLs
  `http(s)` (redirection 302), donc **aucune modification du site n'est nécessaire** — et la base
  n'est plus gonflée de base64.
- Après changement de photo depuis l'app de gestion, le site affiche la nouvelle en **≤ 60 s**
  (cache CDN) ; sinon toucher `updatedAt` du véhicule ou appeler `/api/revalidate`.

---

## 7. Checklist de validation (5 min)

| # | Test | Attendu |
|---|---|---|
| 1 | Android / Chrome — bouton « galerie » | menu avec galerie **et** appareil photo |
| 2 | Android 14 / Chrome — `accept="image/*"` seul | caméra absente du menu → garder `image/*;capture` |
| 3 | iPhone / Safari | « Photothèque / Prendre une photo / Parcourir » |
| 4 | iPhone / app installée (écran d'accueil) | picker OK ; sinon message de repli §3 |
| 5 | **Deux « Annuler » consécutifs** puis nouveau choix | le picker se rouvre (bug iOS classique sans `value=""`) |
| 6 | Bureau (Chrome/Edge/Safari/Firefox) | sélecteur de fichiers + **glisser-déposer** |
| 7 | HEIC (iPhone) | importé, converti en JPEG, aperçu correct |
| 8 | Sauvegarde → fiche `/vehicules/[slug]` du site public | photo mise à jour en ≤ 60 s |
| 9 | Fichier non image (PDF) | refusé avec message, base non touchée |

---

## 8. Si vous voulez que j'écrive le patch moi-même

Ouvrez une session Arena sur **le dépôt de l'application de gestion** (ou donnez-moi accès au repo).
Je m'occupe alors de : retirer `capture` des inputs concernés, ajouter le composant
galerie/appareil photo + drag & drop, la compression avant écriture en base64, et les tests des
points 1 à 9. Dans ce dépôt-ci (site public) il n'y a **rien à corriger** : le flux d'import n'y
existe pas.
