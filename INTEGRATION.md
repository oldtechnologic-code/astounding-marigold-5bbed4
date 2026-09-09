# Intégration Site ↔ Application de gestion — état & actions

Ce document liste précisément les **liaisons** entre le site public AHMED-RED-CARS et votre
application de gestion (même base Supabase), ce qui est **cohérent**, et ce qui reste à faire
**côté application** (je n'y touche jamais).

---

## ✅ Déjà cohérent (le site lit/écrit dans la même base)

| Lien | Comment |
|---|---|
| **Véhicules** | `Vehicle` + `VehicleCategory` via `pg` (Server Components) |
| **Catégories & prix dégressifs** | `VehicleCategory.basePriceDay / price3to6Days / price7plusDays` |
| **TVA 20%** | Calculée côté site (`tvaRate=0.2`) comme dans l'app |
| **Clients** | Créés/associés via `Client` (par CIN/téléphone) |
| **Réservations** | `Reservation` créée avec statut `pending`, référence, prix, TVA, caution |
| **Anti-double-réservation** | Même logique de chevauchement (`pending/confirmed/active`) que l'app |
| **Disponibilité** | Basée sur les réservations **+** le statut réel du véhicule (`maintenance`/`out_of_service`) |
| **Traçabilité** | Écrit dans `AuditLog` → visible dans le module Audit de l'app |
| **Coordonnées** | Navbar/Footer/Contact/WhatsApp lisent `AgencySettings` |
| **Descriptions** | Colonne `description` si présente, sinon générées |

---

## ⚠️ Points traités côté SITE (déjà corrigés dans le code)

1. **Lieux de prise en charge / restitution** : votre table `Reservation` n'a pas de colonnes
   dédiées. Le site les encode dans le champ **`options` (JSON)** :
   ```json
   {
     "pickupLocation": "...",
     "dropoffLocation": "...",
     "licenseNumber": "...",
     "licenseCountry": "...",
     "nationality": "...",
     "source": "website"
   }
   ```
   → L'app reste **inchangée** et peut lire `options` (déjà affiché dans les vues).

2. **Disponibilité** : un véhicule en `maintenance` / `out_of_service` n'est **plus réservable**.

3. **Blacklist** : un client inscrit dans la liste noire ne peut pas réserver (HTTP 403).

4. **Coordonnées centralisées** : le site lit `AgencySettings` (votre source de vérité).

---

## 🟡 À faire côté APPLICATION (je n'y touche pas — données)

### 1. Affecter les vraies catégories véhicules
Actuellement **tous** vos véhicules sont dans une seule catégorie (export). Affectez des catégories
réalistes (Économique, Citadine, Berline, SUV, Premium, Utilitaire) dans votre UI admin
→ cela aligne filtres, prix et rendu public sur la réalité.

### 2. Migrer les images vers Supabase Storage + CDN
Les images sont en **base64** dans `imageUrl` (très lourdes). Le site les **vide** si > 300 Ko
(perf). Migrez vers des **URLs** (bucket public + CDN) et mettez les URLs dans `imageUrl`.

### 3. (Optionnel) Gérer les descriptions via votre UI
Ajoutez la colonne `description` (SQL ci-dessous) et un champ d'édition dans votre admin.
Le site l'utilisera en priorité.

### 4. (Optionnel) Notification dans l'app
Le site écrit dans `Notification` (table qui n'existe pas encore, SQL ci-dessous). Pour que
l'app l'affiche, ajoutez un petit feed/badge qui lit `Notification` (statut `unread`). Sans cela,
la traçabilité reste assurée par `AuditLog`.

---

## 🧾 SQL additif (à exécuter dans Supabase SQL Editor)

Tout est **additif** : aucune table existante n'est modifiée.

```sql
-- 1) Lieux de prise en charge / restitution (colonnes dédiées, optionnelles)
ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "pickupLocation" TEXT;
ALTER TABLE "Reservation" ADD COLUMN IF NOT EXISTS "dropoffLocation" TEXT;

-- 2) Description véhicule (lue en priorité par le site)
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS description TEXT;

-- 3) Notifications (le site y écrit ; à lire dans un feed admin)
CREATE TABLE IF NOT EXISTS "Notification" (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  type          TEXT NOT NULL DEFAULT 'reservation_new',
  title         TEXT NOT NULL,
  message       TEXT NOT NULL,
  "reservationId" TEXT,
  reference     TEXT,
  "vehicleLabel" TEXT,
  status        TEXT NOT NULL DEFAULT 'unread',
  meta          TEXT,
  "createdAt"   TIMESTAMP NOT NULL DEFAULT now(),
  "readAt"      TIMESTAMP
);

-- 4) (Recommandé) Index pour la vérification de disponibilité
CREATE INDEX IF NOT EXISTS "idx_reservation_vehicle_dates"
  ON "Reservation" ("vehicleId", "startDate", "endDate");
```

> Si vous ajoutez les colonnes `pickupLocation`/`dropoffLocation`, le site les **écrit directement**
> (détection automatique en production) en plus du JSON `options` (rétrocompatible).

---

## 🔐 Sécurité & secrets

- Aucun secret dans le repo. `.env` gitignoré.
- Le site utilise `pg` **uniquement côté serveur**.
- Validation Zod + rate-limiting sur les API publiques.
