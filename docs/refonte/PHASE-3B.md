# Phase 3 — correctif avant phase 4

Trois ajustements demandés sur les acquis de la phase 3 : galerie **1 à N**
photos, rythme de la grille, similaires sur mobile.
Captures : `docs/refonte/phase-3/` (les huit vues ont été refaites ;
`gal-*.webp` documentent la galerie multi-photos en local).

---

## 1. Photos : modèle de données 1 à N

### Ce qui est en place

| Couche | Fichier | Rôle |
| --- | --- | --- |
| Type | `src/lib/types.ts` → `VehiclePhoto` | `{ url, alt?, width?, height? }` ; `PublicVehicle.photos?: VehiclePhoto[]` |
| Résolution | `src/lib/vehicle-photos.ts` | `vehiclePhotos()` — liste base si elle existe, sinon `imageUrl` en **première** photo, sinon photo de modèle, sinon aucune |
| Lecture base | `src/lib/repo.ts` | colonne additive `Vehicle.photos` (jsonb) détectée via `information_schema` ; absente → `NULL`, aucune requête en échec |
| Interface | `src/components/site/vehicle-gallery.tsx` + `src/app/vehicle-gallery.css` | carrousel, vignettes, agrandissement |
| Cartes | `src/components/site/fleet-tile.tsx` | utilise `vehiclePhotos(vehicle)[0]` |

**Rétrocompatibilité.** La règle est écrite une seule fois : `imageUrl` est
injectée en tête de liste si elle n'y figure pas déjà. Une base sans liste
rend exactement ce qu'elle rendait hier ; une base avec liste n'a plus besoin
de `imageUrl`. La photo de modèle (208, 308, Tucson) reste le dernier repli et
porte `source: "model"`.

### Comportement de la galerie

| Cas | Rendu |
| --- | --- |
| 1 photo | l'image seule — **aucune vignette, aucun compteur, aucun bloc vide** |
| 2+ · < 768 px | carrousel au glissement (`scroll-snap`), compteur `2 / 5` |
| 2+ · ≥ 768 px | image principale + vignettes fines (80 × 54), filet doré sous l'active |
| Toutes tailles | agrandissement plein écran (`contain`, jamais rogné) |

- Ratio **3:2 constant** (358 × 239 à 390 px, 1 360 × 907 à 1 440 px).
- Clavier dans la visionneuse : `←` `→` (inversés en RTL), `Échap` ferme,
  `Tab` reste dans la boîte (piège à focus), focus rendu à la vignette d'origine.
- Première image `priority` + `eager`, les autres `loading="lazy"`, un `alt`
  par photo (alt fourni par la base, sinon « Peugeot 208 — Économique (2/5) »).
- Qualités d'image alignées sur `next.config.mjs` (`qualities`) : 82 / 70 / 85.
- `prefers-reduced-motion` : défilement instantané, plus de transition de vignette.

### Migration proposée — **en attente de votre feu vert**

Rien n'a été exécuté. L'application fonctionne aujourd'hui sans migration.

**Option A — recommandée, aucun code à écrire ensuite**

```sql
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "photos" JSONB;
-- exemple de valeur
-- [ { "url": "/fleet-real/peugeot-208-2024.jpg", "alt": "Peugeot 208, 3/4 avant" },
--   { "url": "/fleet-real/peugeot-208-profil.jpg", "alt": "Peugeot 208, profil" } ]
```

Le site lit cette colonne dès qu'elle existe (détection `information_schema`
déjà en place, revalidation ISR 60 s). Ajouter des photos = déposer les
fichiers dans `public/fleet-real/` (ou un bucket) et renseigner la liste dans
l'app de gestion. Aucun déploiement, aucun changement de code.

**Option B — si les photos doivent rester des blobs gérés en base**

```prisma
model VehiclePhoto {
  id        String   @id @default(cuid())
  vehicleId String
  vehicle   Vehicle  @relation(fields: [vehicleId], references: [id], onDelete: Cascade)
  position  Int      @default(0)
  alt       String?
  data      String            // data URL, comme Vehicle.imageUrl
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([vehicleId, position])
}
```

```sql
INSERT INTO "VehiclePhoto" ("id","vehicleId","position","data","updatedAt")
SELECT 'vp_' || "id", "id", 0, "imageUrl", now()
FROM "Vehicle" WHERE "imageUrl" IS NOT NULL;
```

Dans ce cas j'ajoute : lecture de la table dans `repo.ts`, route
`/api/public/vehicles/[id]/photos/[photoId]` (même stratégie de cache `immutable`
+ ETag que la photo actuelle), et l'écriture côté app de gestion. ~40 lignes
côté site ; à valider avant exécution.

## 2. Rythme de la grille

Plan calculé sur le nombre réel de véhicules (`gridSpans()`,
`fleet-explorer.tsx`), six colonnes :

- cycle `4 + 2` · `3 + 3` · `2 + 4` → deux rangées pleines par cycle ;
- **jamais plus de deux tuiles du même format** : les seules répétitions sont
  le `3+3` du cycle et le `4 | 4` de la jonction ;
- **dernière rangée toujours pleine**, selon `n % 6` :

| `n % 6` | Fin de grille | Rangées |
| --- | --- | --- |
| 0 | — | pleines |
| 1 | `6` | 1 tuile pleine largeur |
| 2 | `3 + 3` | 1 |
| 3 | `2 + 4` | 1 |
| 4 | `3 + 3` + `6` | 2 |
| 5 | `2 + 4` + `2 + 4` + `6` | 3 |

Mesure sur la flotte réelle (14 véhicules) : `901 · 443 · 672 · 672 · 443 ·
901 | 901 · 443 · 672 · 672 · 442 · 901 | 671 · 671` — chaque rangée somme 6
colonnes, aucun trou, aucun orphelin.

**Mobile** : colonne unique, formats alternés strictement — large `3:2`, puis
carré `1:1` (mesuré : 358 × 239 puis 358 × 358). Dans les cartes carrées et les
cartes étroites (`span 2` en desktop), la photo passe en `object-fit: contain`
sur plaque encre : **la voiture entière reste visible**, on ne rogne pas la
carrosserie.

## 3. Similaires sur mobile

Après la description, les informations sur la demande et l'année/kilométrage,
en bas de page : **rangée à défilement horizontal** (`scroll-snap`), cartes à
78 % de largeur pour laisser voir la suivante, marges alignées sur la page.
À partir de 640 px : grille de trois tuiles à hauteur fixe, comme avant.

## 4. Mesures après correctif

| | Flotte 390 | Flotte 1440 | Fiche 390 | Fiche 1440 |
| --- | --- | --- | --- | --- |
| Hauteur | 5 731 px | 3 090 px | 3 173 px | 2 598 px |
| CLS | 0,0000 | 0,0012 | 0,0013 | 0,0003 |
| Débordement horizontal | 0 px | 0 px | 0 px | 0 px |
| Galerie | — | — | 1 photo, 3:2, sans vignette | 1 photo, 3:2, sans vignette |

AR : 5 649 px (flotte 390) · CLS 0,0024 · 0 px de débordement.
`npx tsc --noEmit` : 0 erreur. `next build` : EXIT=0.

## 5. Fichiers touchés

Créés : `src/lib/vehicle-photos.ts`, `src/components/site/vehicle-gallery.tsx`,
`src/app/vehicle-gallery.css`.

Modifiés : `src/lib/types.ts`, `src/lib/repo.ts`,
`src/components/site/vehicle-detail-client.tsx`,
`src/components/site/fleet-tile.tsx`,
`src/components/site/fleet-explorer.tsx`,
`src/app/fleet-2026.css`, `src/lib/messages.ts`, `src/lib/messages-en.ts`
(clés `a11y.gallery*` FR/AR/EN).

## 6. À valider

1. La migration **A** (colonne `photos` jsonb) vous convient-elle, ou préférez-vous
   **B** (table `VehiclePhoto` + route de service) ?
2. Les cartes carrées en mobile : `contain` (voiture entière, bandes encre)
   ou `cover` recadré sur la voiture (plus plein, mais carrosserie rognée) ?
3. La galerie doit-elle s'ouvrir en plein écran au premier clic sur l'image,
   ou seulement via un bouton « Agrandir » explicite ?
