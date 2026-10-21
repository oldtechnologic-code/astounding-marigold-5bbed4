# Audit egress Supabase — lectures `Vehicle` / `Reservation` / `Inspection`

> Objectif : arrêter de faire sortir de Supabase la colonne `"Vehicle"."imageUrl"`
> (data URL base64, **557 359 octets mesurés** par véhicule), borner toutes les
> listes publiques et documenter ce qui est exécuté à chaque visite.
>
> **Aucune modification de schéma, aucune modification de données.** Le site ne
> fait que lire la base : les seules écritures existantes (`Reservation`,
> `Client`, `AuditLog`, `Notification`) sont celles du tunnel de réservation,
> inchangées. `"Vehicle"` reste en lecture seule stricte (aucun `UPDATE`,
> aucun `INSERT`, aucun `DELETE`).
>
> **Note de portée :** cet audit est un instantané historique de l'audit egress. Ses références
> aux anciens champs de tarifs dégressifs et à la remise « première réservation » ne décrivent
> plus le calcul courant. Pour la règle tarifaire actuelle, consulter `INTEGRATION.md` et
> `src/lib/booking-pricing.ts`.

---

## 1. Les 3 requêtes qui touchaient `imageUrl` (et ce qu'elles coûtaient)

| # | Emplacement | Avant | Coût réel |
|---|---|---|---|
| 1 | `vehicleSelect()` — toutes les listes et fiches | `CASE WHEN TRIM(v."imageUrl") ILIKE 'data:%' … md5(TRIM(v."imageUrl"))` | Postgres devait **détoaster la photo entière** de chaque véhicule à chaque appel de liste : ~557 Ko lus × N véhicules. Aucun octet ne partait sur le réseau (le `md5` était calculé côté serveur), mais chaque rendu de page relisait tous les blobs. Mesure sur le banc d'essai : **56 ms → 3 ms**, 1 759 → 1 313 octets transférés. |
| 2 | `getVehicleImage()` — endpoint image | `SELECT "imageUrl", "updatedAt" FROM "Vehicle" WHERE id = $1` | **557 561 octets transférés à CHAQUE requête**, y compris quand la réponse était un `304` (l'ETag était calculé sur le buffer, donc le blob était relu juste pour dire « pas modifié »). |
| 3 | `getVehicleBySlug()` — fiche `/vehicules/<slug>` | Repli sur `getVehicles()` complet pour résoudre un slug | La fiche d'**un** véhicule chargeait la flotte entière (jointure catégorie + détourage de toutes les photos) pour retrouver une ligne. |

Les requêtes n° 1 et n° 3 ne coûtaient pas d'egress réseau mais du **détoastage
systématique** (I/O + CPU côté base, comptabilisé comme activité base chez
Supabase). La n° 2 était la fuite d'egress : ~557 Ko par affichage de photo,
par revalidation d'optimiseur d'image, par miss de CDN.

---

## 2. Inventaire complet des requêtes SQL (état après)

Tout le SQL vit dans `src/lib/repo.ts` (helpers `q()` / `qOne()` de
`src/lib/db.ts`) et `src/lib/notifications.ts`. **Aucune autre requête SQL
n'existe dans le dépôt.** Toutes les sélections sont désormais **explicites** :
il n'y a plus aucun `SELECT *` dans `src/` (vérifié : `grep -rniE "select +\*" src/`).

### `Vehicle` — lecture seule

| Ligne | Fonction | Colonnes lues | Statut |
|---|---|---|---|
| 134 | `descriptionColumnExists()` | `information_schema.columns` (table `Vehicle`, colonne `description`) | Sonde de colonne additive, **mémoïsée par process** (`descColCache`), pas par requête |
| 150-166 | `vehicleSelect()` (base des listes + fiches) | `id, plate, brand, model, "year", color, description, "fuelType", "transmission", seats, doors, mileage, status, "updatedAt", ("imageUrl" IS NOT NULL) AS "hasImage", "categoryId"` + colonnes catégorie (`id, name, basePriceDay, price3to6Days, price7plusDays, icon`) | **`imageUrl` n'est plus jamais sélectionné** : `IS NOT NULL` est un test de présence qui ne détoaste pas la colonne. `LIMIT`/`OFFSET` obligatoires (plafond `PUBLIC_FLEET_MAX_ROWS = 200`) |
| 304 | `findVehicleIdBySlug()` | `id, brand, model` (sans JOIN) — `LIMIT 200` | Nouveau : remplace le chargement de la flotte entière |
| 377 | `getVehicleImageMeta()` | `"updatedAt", ("imageUrl" IS NOT NULL)` | Nouveau : 1re étape de l'endpoint image (127 octets mesurés) |
| 454 | `getVehicleImage()` | `"imageUrl"` | **Seul chemin qui lit le blob**, atteint uniquement si l'ETag ne correspond pas |
| 528 | `checkAvailability()` | `status` | Disponibilité d'un véhicule (tunnel) |

### `Reservation`

| Ligne | Fonction | Colonnes lues / écrites | Statut |
|---|---|---|---|
| 545 | `checkAvailability()` | `COUNT(*)` — `"vehicleId"`, `status`, `"endDate"`, `"startDate"` | Bornée par véhicule + période |
| 621 | `busyVehicleIds()` | `DISTINCT "vehicleId"` | Une seule requête groupée pour toute la flotte (pas de N+1) |
| 752 | `clientHasPriorReservation()` | `c.id` (JOIN `Reservation`) — `status`, `"clientId"` | `LIMIT 1` |
| 964 | `reservationColExists()` | `information_schema.columns` | Mémoïsé (`_resColCache`) |
| 1051 | `persistReservation()` | `INSERT` + `RETURNING` (colonnes explicites) | Écriture du tunnel |
| 1185 | `getReservationByReference()` | `id, reference, "vehicleId", "clientId", "startDate", "endDate", "dailyPriceHT", days, "subtotalHT", "tvaRate", "tvaAmount", "totalTTC", "depositAmount", status, "paymentStatus", options, "createdAt"` | Colonnes explicites, `WHERE reference = $1` |
| 1218 | `saveClientSignature()` | `UPDATE` `"clientSignature"`, `"signedAt"` `RETURNING id` | Signature du contrat |
| 1253 | `getRecentReservations()` | liste explicite — `ORDER BY "createdAt" DESC LIMIT $1` | ⚠️ **non appelée aujourd'hui** (aucun import). Si elle est un jour branchée : 1 requête + N `getVehicleById` (N+1) — à surveiller |
| 1281 | `getUpcomingReservations()` | liste explicite — `WHERE "startDate" BETWEEN … AND status = ANY($2)` | Cron quotidien |
| — | `Client`, `AuditLog`, `Notification` | `SELECT`/`INSERT` colonnes explicites | Tunnel de réservation |

### `Inspection`

**Aucune requête.** Le dépôt ne référence la table `Inspection` nulle part :
`grep -rn "Inspection" src/ prisma/` ne remonte que le champ
`technicalInspection` du modèle `Vehicle` (contrôle technique du véhicule,
recopié dans `prisma/schema.prisma` pour refléter la base de gestion). Le site
public ne la lit pas, ne l'écrit pas, ne la joint pas.

---

## 3. Endpoint image — conception après

```
GET /api/public/vehicles/<id>/image/<version>        (et /image, sans version)

  1. SELECT "updatedAt", ("imageUrl" IS NOT NULL) FROM "Vehicle" WHERE id = $1
       → ~127 octets. ETag = "img-<updatedAt ms>".
       If-None-Match correspond ?  →  304, terminé.
                                     (le blob n'est JAMAIS lu)
  2. sinon : SELECT "imageUrl" WHERE id = $1  → décodage base64 → image
       Content-Type détecté sur les octets (JPEG/PNG/GIF/WEBP/BMP/HEIC/AVIF/SVG)
       Cache-Control: public, max-age=31536000, s-maxage=31536000, immutable
```

| Cas | Réponse | `Cache-Control` |
|---|---|---|
| Version d'URL = `updatedAt` courant | `200` image + `ETag` | `public, max-age=31536000, s-maxage=31536000, immutable` |
| `If-None-Match` = ETag courant (version courante) | `304` sans corps | idem |
| Version d'URL obsolète (`<ms>` ancien ou ancien format `<ms>-<md5>`) | `200` **photo courante** + `ETag` | `public, max-age=60, s-maxage=60, must-revalidate` (jamais figée un an) |
| URL sans version (HTML déjà en cache) | `200` image + `ETag` | `public, …, immutable` |
| Véhicule sans photo (`imageUrl IS NULL`) / inconnu | `404` | `no-store` |
| `version` malformée | `400` | `no-store` |
| Photo hébergée hors base (`http(s)://`) | `302` vers l'URL distante | `public, max-age=300` |

`If-None-Match` est lu selon la RFC 9110 : liste séparée par des virgules,
préfixe faible `W/`, joker `*`.

### Mesures (banc d'essai local, photo de 557 359 octets de data URL → 418 000 octets binaires)

| Scénario | Avant | Après |
|---|---|---|
| 1er affichage de la photo | 557 561 octets sortis de la base | 557 561 octets (une fois) |
| **Revalidation / 2e visite** | **557 561 octets** (ETag calculé sur le buffer) | **127 octets** (304, blob non lu) |
| Liste `/api/public/vehicles` (3 véhicules, 2 photos) | ~1,7 Ko mais détourage de 2 photos | 1 373 octets, aucun blob |
| Page `/vehicules` complète | idem | 1 756 octets, HTML 101 Ko, **0 data URL** |

### Contrepartie assumée

La version d'image repose sur `updatedAt` (Prisma `@updatedAt`) et non plus sur
un `md5(imageUrl)` : si une photo était remplacée par un `UPDATE` SQL brut **qui
ne toucherait pas `updatedAt`**, l'URL et l'ETag ne changeraient pas — donc les
caches (1 an) garderaient l'ancienne photo. C'est le prix de ne plus jamais lire
le blob ; il faut que l'app de gestion écrive via l'ORM (cas normal) ou mette à
jour `updatedAt` en même temps que `imageUrl`.

---

## 4. Listes publiques : bornage et cache

| Route | Cache | Requêtes SQL par visite | Statut |
|---|---|---|---|
| `/` (accueil) | ISR `revalidate = 60` | 1 (flotte bornée) + 1 (`AgencySettings`) — mutualisées sur 60 s | ✅ caché |
| `/vehicules` | ISR 60 s | 1 (flotte `LIMIT 200`) + 1 (catégories) | ✅ caché |
| `/vehicules/[slug]` | ISR 60 s | 1 (`id`) ou 1 (slug léger) + 1 (fiche) — **dédupliqué** par `cache()` React entre `generateMetadata` et la page | ✅ caché (avant : + 1 flotte complète) |
| `/reservation/[slug]` | ISR 60 s | idem fiche | ✅ caché |
| `/reservation/confirme/[reference]` | dynamique | 1 `Reservation` + 1 `Vehicle` + 1 `Client` | ⚠️ volontairement non caché (données personnelles) |
| `/api/public/categories` | `revalidate = 60` + `s-maxage=60, stale-while-revalidate=300` | 1 / 60 s | ✅ caché |
| `/api/public/vehicles` | **`s-maxage=30, stale-while-revalidate=60`** (avant : `no-store`) + `LIMIT` | 1 / 30 s **et par point de présence**, plus une par visiteur | ⚠️→✅ c'était la requête « à chaque visite » : le hook client la pollait toutes les 30 s, par onglet, sans aucun cache. Le CDN absorbe maintenant le trafic ; la fraîcheur perçue est identique (30 s) |
| `/api/public/search` | `no-store` (`force-dynamic`) | **2** par recherche : flotte bornée + `busyVehicleIds` | ⚠️ non caché **par nécessité** (disponibilité temps réel) ; déjà rate-limité à 40/min/IP |
| `/api/public/availability` | non caché | **3** : véhicule + statut + `COUNT` réservations | ⚠️ non caché par nécessité (une par changement de dates dans le tunnel), rate-limit 60/min/IP |
| `/api/public/vehicles/[id]/image[/version]` | `immutable` + `ETag` | **1** (métadonnées seules) ; la 2e (blob) uniquement au 1er chargement | ✅ |
| `/api/public/signature/[token]` | non caché | **3** : réservation + véhicule + client | ⚠️ non caché (lien signé, à usage unique) |
| `POST /api/public/reservations` | non caché | écritures (client, réservation, audit, notification) | ⚠️ normal |
| `POST /api/public/contact` | non caché | 1 `INSERT` notification | ⚠️ normal |
| `/api/cron/reminders` | appel quotidien (Vercel Cron) | 1 + N `Vehicle` + N `Client` (`getUpcomingReservations`) | ⚠️ 1×/jour, acceptable ; N+1 à surveiller si la fenêtre grandit |
| `/sitemap.xml` | généré au build | 1 (flotte bornée) | ✅ |

**À retenir** : les seules requêtes réellement exécutées « à chaque visite sans
cache » sont `/api/public/search` (2), `/api/public/availability` (3) et
l'endpoint image (1 requête de métadonnées). Toutes les autres pages publiques
sont en ISR/`revalidate = 60`, et l'API de flotte est désormais absorbée par le
CDN.

---

## 5. Fichiers modifiés

| Fichier | Nature |
|---|---|
| `src/lib/vehicle-image-url.ts` | **nouveau** — source de vérité de la version (`updatedAt` ms), de l'URL publique et de l'ETag d'une photo ; ne lit jamais le blob |
| `src/lib/repo.ts` | `vehicleSelect()` sans `imageUrl` (+ `"updatedAt"`, `"hasImage"`), `LIMIT`/`OFFSET` sur toutes les listes, `findVehicleIdBySlug()` légère, `getVehicleImageMeta()`, `getVehicleImage()` allégée, `cache()` sur `getVehicleBySlug` |
| `src/lib/serve-vehicle-image.ts` | endpoint image en 2 temps : ETag sur `updatedAt` → `304` sans lire le blob ; sinon décodage base64 + `Content-Type` + `immutable` |
| `src/app/api/public/vehicles/[id]/image/[version]/route.ts` | accepte `<ms>` (nouveau) **et** `<ms>-<md5>` (legacy, HTML en cache) |
| `src/app/api/public/vehicles/[id]/image/route.ts` | URL historique : même chemin conditionnel, plus de cache court « par défaut » |
| `src/app/api/public/vehicles/route.ts` | `?limit=` (1..200, défaut 100) + `?offset=`, `s-maxage=30`, en-têtes `X-Fleet-*` |
| `src/components/site/vehicle-card.tsx` | repli visuel (`onError`) quand la photo renvoie 404 — les listes ne connaissent que la présence d'une photo, plus son contenu |
| `AUDIT-EGRESS-SUPABASE.md` | ce document |

## 6. Vérifications exécutées

Banc d'essai local (Postgres WASM PGlite sur socket TCP, base jetable dans
`/tmp`, **hors dépôt**) avec 3 véhicules dont 2 photos de 557 359 octets, et un
compteur d'octets serveur → application :

* liste publique : JSON 1 161 octets, `0` data URL, URLs versionnées, `limit` respecté ;
* image : `200` + `image/jpeg` + `Cache-Control: … immutable` + ETag `"img-<ms>"` ; 1er appel 557 561 octets base→app ;
* **revalidation : `304`, 0 octet de corps, 127 octets base→app** ;
* `W/"…"` → 304, `*` → 304, ETag inconnu → 200, version obsolète → 200 + cache court, version invalide → 400, véhicule sans photo → 404 ;
* pages `/`, `/vehicules`, `/vehicules/<slug>`, `/vehicules/<id>`, `/reservation/<slug>`, `/sitemap.xml` : 200 et **0 data URL** dans le HTML ;
* `npx tsc --noEmit` : aucune erreur.
