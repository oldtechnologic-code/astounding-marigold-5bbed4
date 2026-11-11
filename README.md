# Ahmed Red Cars — Site public Premium

Site web public, **Premium** et **Production-Ready**, pour l'agence de location de voitures
**Ahmed Red Cars**. Il sert de **portail client** connecté à la base Supabase existante de
l'application de gestion — **sans rien modifier** à celle-ci.

> 100% custom UI/UX (pas de template). Next.js 15 (App Router), React 19, Tailwind CSS v4,
> `pg` (node-postgres) vers PostgreSQL/Supabase. Mobile-first, SEO local Maroc, animations douces.
>
> 🎨 **Thème** : design system « **Ivoire & Encre** » — premium automobile discret (inspiration
> Apple/Stripe/Porsche, identité propre Ahmed Red Cars). Fond blanc `#FFFFFF`, surfaces blanches
> à filets neutres, encre `#08080A`/`#1A1A1F` pour les bandeaux de marque, bordeaux
> `#801222` réservé aux actions principales, états actifs, CTA et signaux de signature, et or
> champagne `#C9A44C` réservé aux filets et cerclages (jamais comme dégradé de fond). Typographie
> **Manrope** (titres) + **Inter** (interface), Tajawal en arabe (RTL). Tokens centralisés dans
> `src/app/globals.css` (Tailwind `@theme`) ; composants partagés dans `src/components/ui`
> (Button, Badge/états de flotte, champs, SectionHeading, skeletons, empty states). Mobile-first
> validé sur 360/390/412 px.

---

## Ce que fait le site

| Page | Contenu |
|---|---|
| `/` | Hero premium, moteur de réservation rapide, véhicules populaires, avantages, services, process, témoignages, FAQ, contact, CTA final |
| `/vehicules` | Flotte + filtres réels (catégorie, transmission, carburant, places, prix, tri) |
| `/vehicules/[slug]` | Détail véhicule : galerie, specs, tarifs dégressifs, conditions, CTA réserver, JSON-LD |
| `/reservation/[slug]` | Formulaire multi-étapes (dates/heures, lieux, options, infos client) + tarif live + dispo |
| `/reservation/confirme/[ref]` | Confirmation + récapitulatif |
| `/a-propos`, `/services`, `/faq`, `/contact` | Pages de contenu |
| `/sitemap.xml`, `/robots.txt` | SEO |

---

## Architecture (source de données unique)

```
Client (navigateur)
   │
   ▼
Next.js (site public + API routes publiques)      ← server components + client pour formulaires
   │  pg (serveur uniquement, jamais côté client)
   ▼
Supabase PostgreSQL  (MÊME base que l'application de gestion)
   ▲
   │
Application de gestion existante  (INCHANGÉE — reste la source principale)
```

- **Lectures publiques** (flotte, détail, hero) : Server Components / SSR qui lisent la base
  via `pg`. SEO optimisé.
- **Écriture (réservation)** : route publique `/api/public/reservations` avec validation Zod,
  vérification de disponibilité réelle, calcul tarifaire (logique existante), création client +
  réservation (statut `pending`).
- La réservation apparaît dans l'application de gestion (même base). L'admin la gère depuis
  l'app existante = **synchronisation** automatique (statuts partagés : `pending → confirmed →
  active → completed | cancelled`).

---

## Connexion à la base (Vercel / production)

Le site utilise les **mêmes identifiants Supabase** que l'application de gestion. Vous devez
renseigner ces variables d'environnement sur Vercel (Project settings → Environment Variables) :

| Variable | Usage |
|---|---|
| `DATABASE_URL` | Pooler Supabase (port 6543) — requêtes |
| `DIRECT_URL` | Connexion directe (port 5432) — migrations |
| `NEXT_PUBLIC_SITE_URL` | URL de production |
| `NEXT_PUBLIC_WHATSAPP` / `NEXT_PUBLIC_CONTACT_EMAIL` / `NEXT_PUBLIC_CONTACT_PHONE` | Coordonnées publiques |

### Notifications (optionnel — à brancher avec vos clés)

Le site écrit **dans l'application** (table `Notification`) et prépare les canaux externes.
Aucune clé n'est requise pour que le site fonctionne. Pour activer l'envoi réel :

| Variable | Canal | Service |
|---|---|---|
| `RESEND_API_KEY` | Email | Resend |
| `RESEND_FROM` | Email | Expéditeur (ex: `Ahmed Red Cars <no-reply@…>`) |
| `AGENCY_NOTIFY_EMAIL` | Email | Adresse de réception des notifications |
| `WHATSAPP_TOKEN` | WhatsApp | WhatsApp Cloud API |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp | Numéro WhatsApp business |
| `WHATSAPP_TO` | WhatsApp | Numéro de réception |

San filière SMS/Push prête (adaptateurs `sms` / `push` à relier à Twilio/FCM).

Aucun secret n'est dans le repo. Le fichier `.env` local est gitignoré.

### Ajouter la table `Notification` (additive, optionnelle mais recommandée)

Pour les notifications « dans l'application », le site écrit dans une table `Notification`.
Cette table **n'existe pas** dans votre base actuelle. Elle est **additive** (aucune table
existante modifiée). Pour la créer, exécutez dans le SQL Editor Supabase :

```sql
CREATE TABLE IF NOT EXISTS "Notification" (
  id            TEXT PRIMARY KEY,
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
```

> Sans cette table, le site fonctionne quand même : les réservations se créent dans `Reservation`
> (table existante) et la traçabilité est assurée par `AuditLog` (table existante). L'écriture de
> notification est alors ignorée silencieusement.

### Ajouter un champ `description` aux véhicules (additif, optionnel)

Pour que les descriptions soient **gérées via l'API / votre application** (au lieu de générées
automatiquement), ajoutez une colonne `description` sur la table `Vehicle` :

```sql
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS description TEXT;
```

Le site lit alors cette colonne en priorité (`repo.ts` détecte automatiquement sa présence) ; à
défaut il génère une description à partir des données réelles du véhicule.

---

## Couche de données & « repli »

`src/lib/repo.ts` interroge la base réelle. Le repli sur les **données de démonstration**
(issues des enregistrements réels exportés de votre base, `db/export/*.json`) n'est **plus
implicite** : il est activé uniquement par la variable `DEMO_MODE=true` (voir ci-dessous).
Sans ce flag — en développement comme en production — une base injoignable renvoie une
**erreur 503 explicite** (« Service de réservation temporairement indisponible ») au lieu de
basculer silencieusement sur des données fictives.

### Mode démonstration (`DEMO_MODE=true`)

Activé par `DEMO_MODE=true` **et rien d'autre** (comparaison stricte ; `NODE_ENV` n'a plus aucune
influence sur ce comportement). Réservé au développement et aux préviews hors-ligne :

- **Bannière visible** sur toutes les pages : « Données fictives : aucune réservation réelle ».
- **Aucune écriture en base**, même si la base est joignable : réservations, clients, signatures,
  notifications et audit vivent dans un store mémoire (perdu au redémarrage).
- **Lectures réelles** tant que la base répond (flotte, disponibilité, agence) ; repli sur les
  seeds si elle est injoignable.
- **Références préfixées `DEMO-RES-`** (au lieu de `RES-`) : une réservation fictive ne peut pas
  être confondue avec une réelle.
- **Désindexation** : `<meta name="robots" content="noindex, nofollow">` + en-tête
  `X-Robots-Tag: noindex` sur toutes les réponses.
- **Aucun email ni WhatsApp envoyé** (confirmations, rappels, alertes agence) — tout est
  journalisé côté serveur.

⚠️ **Interdit en production** : le build et le démarrage sont **refusés** si
`NODE_ENV=production` et `DEMO_MODE=true` (`next.config.mjs` lève une erreur explicite). Le mode
démo ne peut donc pas servir accidentellement un site de production bridé et non indexé.

⚠️ Définissez `DEMO_MODE` **identiquement au build et au runtime** (la bannière et le `noindex`
des pages prérendues sont figés au build).

### Hygiène de build — aucune fiche seed en production (`next build`)

Hors `DEMO_MODE=true`, un `next build` (`NODE_ENV=production`) ne doit **jamais** figer de
fausses fiches véhicule (seed) dans le site généré :

- `generateStaticParams` (fiche véhicule) interroge la vraie base. Si elle est injoignable, il
  renvoie **`[]`** — jamais les slugs du jeu de données fictif — et `dynamicParams` reste activé :
  chaque fiche réelle se génère à la demande (ISR) dès que la base répond ; un slug inconnu reste
  une 404 normale.
- `static-fallbacks.ts` ne sert plus de données seed pendant un build de production.
- Si la base est injoignable pendant `next build` (`NODE_ENV=production`, `DEMO_MODE` désactivé),
  **le build échoue** avec le message `[BUILD_DB_UNREACHABLE]` plutôt que de livrer silencieusement
  un site sans aucune fiche.

**`ALLOW_BUILD_WITHOUT_DB`** (variable d'environnement, **absente par défaut**) : passée à
`true`, elle autorise explicitement un build sans base joignable (déploiement dégradé, CI sans
accès réseau à la base, etc.). Un avertissement clair est affiché dans les logs de build. Dans ce
mode, le site compile mais **aucune page ne contient de donnée seed** : `generateStaticParams`
renvoie `[]`, et les fiches se généreront à la demande une fois la base disponible (404/503 en
attendant). Ne jamais laisser cette variable active pour une mise en production définitive sans
vérifier ensuite que la base répond réellement.

### ⚠️ Données réelles — points à corriger dans votre application
Pour un rendu public optimal, nous recommandons (côté **application de gestion**, non touchée ici) :
1. **Images** : actuellement stockées en **base64** dans `imageUrl` (très lourdes). Migrez vers un
   stockage objet (Supabase Storage / CDN) et stockez les **URLs**.
2. **Catégories** : tous les véhicules sont actuellement dans une seule catégorie. Affectez des
   catégories réalistes (Économique / Citadine / Berline / SUV / Premium / Utilitaire).
3. **Descriptions véhicules** : le champ `description` n'existe pas. Ajoutez-le (additif) ou
   utilisez les descriptions générées automatiquement.

---

## Développement

```bash
npm install
cp .env.example .env   # remplissez vos identifiants Supabase
npm run dev            # http://localhost:3000

# Développement sans base de données (site de démonstration fictif) :
DEMO_MODE=true npm run dev
```

## Déploiement (Vercel)

1. Poussez ce dossier dans un dépôt GitHub **séparé** (il n'est PAS dans le repo de l'app).
2. Vercel → New Project → importez ce dépôt.
3. Framework : Next.js. Ajoutez les variables d'environnement ci-dessus.
4. Deploy. Domain + HTTPS activés.

---

## Surveillance

Observabilité minimale ajoutée côté production, sans dépendance supplémentaire au-delà des
trois packages listés ci-dessous.

### Statistiques de visites

[`@vercel/analytics`](https://www.npmjs.com/package/@vercel/analytics) et
[`@vercel/speed-insights`](https://www.npmjs.com/package/@vercel/speed-insights) sont montés dans
`src/app/layout.tsx`. **Aucun cookie posé.** Désactivés automatiquement en mode démonstration
(`DEMO_MODE=true`) : un environnement de démo ne doit jamais remonter de statistiques. Aucune
variable d'environnement requise — actifs dès que le site tourne (hors démo). En production sur
Vercel, le script et les mesures transitent en *same-origin* via le proxy de la plateforme
(`/_vercel/insights/…`, `/_vercel/speed-insights/…`) ; la CSP (Report-Only) autorise en plus
`https://va.vercel-scripts.com` (script-src) et `https://vitals.vercel-insights.com`
(connect-src), nécessaires uniquement en développement local ou hors du proxy Vercel.

### Suivi des erreurs (Sentry, serveur uniquement)

[`@sentry/nextjs`](https://www.npmjs.com/package/@sentry/nextjs) est initialisé **côté serveur
seulement** (routes API, composants serveur, cron) via `src/instrumentation.ts` — aucun Sentry
côté navigateur (pas de `sentry.client.config`, pas de wrapping de `next.config.mjs`), pour ne
jamais alourdir le JavaScript envoyé au client.

- **`SENTRY_DSN`** (absente par défaut) : sans cette variable, Sentry n'a strictement aucun
  effet — aucune requête réseau, aucune erreur, build et dev identiques à avant.
- Désactivé automatiquement en `DEMO_MODE=true`.
- `sendDefaultPii: false`, aucune session replay, `tracesSampleRate` faible (0,05 maximum).
- `beforeSend` masque systématiquement emails, téléphones (≥ 9 chiffres), data-URL base64 et
  en-têtes sensibles (`Authorization`, `Cookie`…) — même logique de masquage que
  `src/lib/log.ts` (factorisée dans `src/lib/redact.ts`). Le corps des requêtes et les cookies
  ne sont jamais envoyés.
- Les logs applicatifs de niveau `critical` (`src/lib/log.ts` — ex. `NOTIFY_ALL_FAILED`,
  `REMINDER_DEDUPE_UNAVAILABLE`) déclenchent en plus un événement Sentry taggé avec le code
  stable (`code`) et la référence de réservation (`reference`) ; le log console reste strictement
  identique.

### Endpoint de santé

`GET /api/health` renvoie `{ ok, db: "up" | "down", mode: "normal" | "demo" }` — rien d'autre
(pas de version, pas de variables d'environnement, pas de message d'erreur). Vérifie la base avec
un `SELECT 1` et un timeout de 2 secondes : `200` si elle répond, `503` sinon. Jamais mis en cache
(`dynamic = "force-dynamic"`). Exclu de l'indexation via `Disallow: /api/health` dans
`src/app/robots.ts` (qui génère `/robots.txt` ; l'adresse du sitemap y suit `NEXT_PUBLIC_SITE_URL`).

---

## Sécurité

- `pg` est utilisé **uniquement côté serveur** (server components & API routes). Jamais dans le
  bundle client.
- Validation **Zod** côté serveur sur toutes les entrées publiques.
- **Anti-double-réservation** : logique de chevauchement sur les statuts
  `pending/confirmed/active` (identique à l'app), vérifiée avant insertion.
- Aucun secret côté client. `.env` gitignoré.
- RLS Supabase : si vous l'activez, prévoyez des politiques de lecture pour les tables publiques
  et de protection sur `Reservation`/`Client` (écrites par la couche serveur).

---

## Tests effectués

- Création d'une réservation ✓
- Vérification de disponibilité ✓
- **Double réservation bloquée (HTTP 409)** ✓
- Confirmation & récapitulatif ✓
- Pages toutes en HTTP 200 (mobile/desktop responsive) ✓
- SEO : metadata dynamiques, canonical, Open Graph, sitemap.xml, robots.txt, JSON-LD ✓
