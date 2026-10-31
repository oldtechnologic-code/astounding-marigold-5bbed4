# Migration « photos » — vérification, SQL et retour arrière

Statut : **non exécutée**. Le point 1 de vos conditions a déclenché l'arrêt :
`Vehicle.imageUrl` ne stocke pas un chemin de fichier, il stocke un **blob
base64 en base**, servi par une route applicative.

---

## 1. Ce que pointe `imageUrl` aujourd'hui — preuves

| Emplacement | Constat |
| --- | --- |
| `prisma/schema.prisma` | `imageUrl String?` sur `Vehicle` — colonne texte unique |
| `src/lib/repo.ts` → `rowToVehicle()` | la colonne n'est **pas** renvoyée telle quelle : le site renvoie une URL versionnée `/api/public/vehicles/<id>/image/<version>` |
| `src/lib/repo.ts` → `getVehicleImage()` | `SELECT "imageUrl" FROM "Vehicle"`, puis `data:...;base64,` décodé en `Buffer` — **le blob vient de Postgres** |
| `src/lib/serve-vehicle-image.ts` | sert ces octets en deux temps (ETag `img-<updatedAt>`, puis lecture du blob) |
| Cas `http(s)` | toléré seulement en **redirection 302** (`REDIRECT_CACHE`), vestige, pas le mode de stockage |
| `INTEGRATION.md` / `DEPLOY.md` | la photo est décrite comme une data URL d'environ 557 Ko par véhicule |

Autrement dit : **route qui lit des blobs en base** → votre condition 1 est
remplie, je m'arrête.

## 2. Conséquences

1. L'option A telle que formulée ne peut couvrir que des photos **hors base**
   (fichiers `public/fleet-real/…` ou URL de bucket). La photo principale
   actuelle resterait un blob en base, servi par la route existante.
2. Cette cohabitation fonctionne sans code supplémentaire : le résolveur
   met `imageUrl` en tête de liste, puis les angles supplémentaires listés
   dans `photos`. Mais elle crée **deux modèles de stockage** pour une même
   galerie : c'est la décision qui vous revient.
3. Je **ne peux pas** exécuter la migration dans cet atelier même avec votre
   feu vert : aucun `DATABASE_URL` n'y est configuré (seul `.env.example`
   existe), il n'y a ni snapshot ni branche de test accessibles. Toute
   exécution devra se faire de votre côté, ou depuis un environnement où vous
   m'aurez donné l'accès.

## 3. Outil de migration en place

Le projet **n'utilise pas Prisma Migrate** : il n'y a pas de dossier
`prisma/migrations`, et `prisma` n'est pas dans les dépendances. La pratique
documentée (`DEPLOY.md`, `INTEGRATION.md`) est un **script SQL versionné**,
appliqué à la main :

```sql
ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "pickupLocation" TEXT;
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS description TEXT;
```

Je suivrais exactement ce format, dans un fichier committé
(`prisma/sql/2026-10-31-vehicle-photos.sql`).

## 4. SQL proposé — non exécuté

### 4.1 Contrôle préalable (lecture seule)

```sql
SELECT
  count(*)                                                        AS vehicules,
  count(*) FILTER (WHERE "imageUrl" IS NULL)                      AS sans_photo,
  count(*) FILTER (WHERE "imageUrl" LIKE 'data:%')                AS blobs_data_url,
  count(*) FILTER (WHERE "imageUrl" ~* '^https?://')              AS url_http,
  count(*) FILTER (WHERE "imageUrl" LIKE '/%')                    AS chemins_fichier
FROM "Vehicle";
```

### 4.2 Sauvegarde

- Snapshot Supabase (backup ou restauration à un instant donné) **avant** toute
  écriture ; ou, hors Supabase : `pg_dump -Fc "$DIRECT_URL" > avant-photos.dump`.
- Si une base de test / branche existe : appliquer d'abord là, vérifier, puis
  production.

### 4.3 Migration (additive, nullable, sans défaut)

```sql
BEGIN;

ALTER TABLE "Vehicle"
  ADD COLUMN IF NOT EXISTS "photos" JSONB;

COMMENT ON COLUMN "Vehicle"."photos" IS
  'Liste ordonnée de photos [{url, alt}] ; imageUrl reste la photo principale de repli.';

-- Contrôle : la colonne doit être vide partout
SELECT count(*) AS photos_non_nulles FROM "Vehicle" WHERE "photos" IS NOT NULL;

COMMIT;
```

Contrainte facultative (recommandée si l'app de gestion écrit directement) :

```sql
ALTER TABLE "Vehicle"
  ADD CONSTRAINT "Vehicle_photos_is_array"
  CHECK ("photos" IS NULL OR jsonb_typeof("photos") = 'array');
```

Aucun `UPDATE`, aucun `DELETE`, aucun renommage : `imageUrl` n'est pas touché.

### 4.4 Vérification après coup

```sql
\d+ "Vehicle"::"photos"                       -- jsonb, nullable, sans défaut

SELECT count(*) AS total,
       count(*) FILTER (WHERE "imageUrl" IS NOT NULL) AS avec_photo,   -- inchangé
       count(*) FILTER (WHERE "photos"    IS NOT NULL) AS avec_liste   -- 0
FROM "Vehicle";
```

Le nombre `avec_photo` doit être **identique** à sa valeur relevée avant la
migration.

### 4.5 Retour arrière

```sql
ALTER TABLE "Vehicle" DROP CONSTRAINT IF EXISTS "Vehicle_photos_is_array";
ALTER TABLE "Vehicle" DROP COLUMN IF EXISTS "photos";
```

Aucune donnée métier n'est concernée : la colonne est neuve et vide, et
`imageUrl` n'a jamais été modifiée. Un retour arrière est donc sans perte.
Le code, lui, retombe automatiquement sur `imageUrl` (colonne détectée absente
→ `NULL`).

## 5. Côté code — déjà en place

- `vehiclePhotos()` : liste base si renseignée → sinon `imageUrl` en première
  position → sinon photo de modèle → sinon aucune.
- Forme validée : `url` obligatoire, `alt` optionnel ; un élément invalide est
  ignoré (jamais d'exception, jamais d'image cassée).
- Ordre de la liste = ordre d'affichage ; la première est l'image principale.
- `alt` : celui de la donnée s'il existe, sinon **« Marque Modèle, vue N »**
  (FR/AR/EN) — appliqué dans ce correctif, indépendamment de la base.
