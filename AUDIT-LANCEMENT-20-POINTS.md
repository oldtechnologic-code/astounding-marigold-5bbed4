# Revue de lancement — 20 points
## Ahmed Red Cars · `ahmed-red-cars.ma`

**Date** : 13 novembre 2026 · **Branche** : `arena/fcc26649-astounding-marigold-5bbed4`
**Méthode** : lecture du code source + build de production + serveur local exploré au crawler.
**Aucune modification apportée au site.**

---

## ⚠️ Portée réelle de cet audit — à lire avant le score

Mon environnement d'exécution a un accès réseau **restreint à GitHub et npm**.
Conséquences mesurées, pas supposées :

```
$ curl -I http://ahmed-red-cars.ma
curl: (6) Could not resolve host: ahmed-red-cars.ma
```

| Ce que j'ai pu vérifier | Comment |
|---|---|
| Code source, configuration, secrets | lecture des fichiers, citations ligne par ligne |
| Rendu HTML réel de 13 pages | `next build` puis `next start` en local, crawler Node |
| Liens internes, statuts HTTP, métadonnées | requêtes HTTP réelles sur le serveur local |
| Contraste WCAG | exécution de `scripts/check-contrast.mjs` (88 paires calculées) |
| Poids et formats des images | mesure des fichiers dans `public/` |

| Ce que je **n'ai pas** pu vérifier | Pourquoi | Ce qu'il me faut |
|---|---|---|
| HTTPS réel, redirection 301, certificat | domaine non résolvable | rien : à faire depuis votre machine, commandes fournies §3 |
| **PageSpeed / Lighthouse** | non accessible | un rapport PageSpeed Insights (URL ou JSON) |
| Rendu à 390 px réel | pas de navigateur | captures ou test manuel, ou j'ajoute Playwright |
| Sitemap soumis à Search Console | accès compte | capture de l'écran « Sitemaps » |
| Existence de la base en production | pas d'accès | `curl -I https://ahmed-red-cars.ma/api/health` |

Deux **fausses alertes** que j'ai écartées après vérification, pour que vous ne les cherchiez pas :

- Une page inexistante renvoyait **500** dans mon premier test. Cause : **ma** base de données absente, pas votre code. En mode démo, la même URL renvoie bien **404**.
- Un `500` sur `/manifest.webmanifest`. Aucun manifeste n'est déclaré dans le HTML ; cette URL n'existe simplement pas, elle n'est jamais demandée.

---

## 1. Score et priorités

### Score : **12 / 18 points tranchés** (2 points non notés faute d'accès)

**Décompte mesuré dans le tableau** : ✅ 9 · ⚠️ 6 · ❌ 3 · ❓ 2.
Calcul : `9 + (6 × 0,5) = 12` sur 18 points tranchés.
Je ne note **pas** les 2 points ❓ (5 et 15) : leur attribuer une note serait une estimation déguisée en mesure.

Le socle technique est **nettement au-dessus de la moyenne** des sites d'agence : métadonnées complètes par page, Open Graph avec image 1200×630 réelle, hreflang trilingue, JSON-LD `AutoRental`, contraste vérifié par script, validation serveur Zod, rate limiting, en-têtes de sécurité.

Le risque de lancement n'est **pas technique**. Il est **juridique** : votre page de confidentialité est annoncée « en préparation » dans le pied de page, alors que vous collectez des noms, téléphones, e-mails et pièces d'identité pour les contrats.

### Les 5 problèmes les plus urgents

| # | Problème | Gravité | Point |
|---|---|---|---|
| **1** | **Politique de confidentialité absente** — le footer affiche « page en préparation » alors que des données personnelles sont collectées | 🔴 **Bloquant** | 1 |
| **2** | **Mentions légales vides** — 12 champs affichés « [À compléter] » : raison sociale, ICE, RC, IF, CNSS, hébergeur | 🔴 **Bloquant légal** | 2 |
| **3** | **Page 404 pauvre** — titre générique du site, un seul lien, aucune aide | 🟠 Élevé | 17 |
| **4** | **8 boutons primaires sur l'accueil** — aucune action dominante | 🟠 Élevé | 20 |
| **5** | **Secrets `change-me` dans `.env.example`** non rejetés par le code | 🟠 Élevé | 4 |

---

## 2. Tableau des 20 points

| # | Check | Statut | Preuve | Correctif |
|---|---|---|---|---|
| 1 | Politique de confidentialité | ❌ | `messages.ts:2236` → `privacySoon: "page en préparation"`. La page n'existe pas : `find src/app -path "*privacy*"` → rien. Textes partiels seulement (`dataText`, `dataPurposes`), **sans durée de conservation ni droits d'accès** | §3.1 |
| 2 | Mentions légales | ⚠️ | `mentions-legales-client.tsx:132-149` : `value: null` sur 12 champs (raison sociale, forme juridique, siège, IF, ICE, RC, CNSS, hébergeur×3…) → affichés « [À compléter] » | §3.2 |
| 3 | Bandeau cookies | ✅ | `layout.tsx:232-240` : `@vercel/analytics` + `@vercel/speed-insights`, **sans cookie**. Seul cookie : `arc_lang` (`i18n-provider.tsx:44`), technique, 1 an. Aucun script tiers dans le HTML rendu (`grep src="https?://"` → 0) | Rien à faire. **Ne pas ajouter** de GA sans bandeau |
| 4 | Clés API | ⚠️ | Aucun secret dans le code client : seules `NEXT_PUBLIC_*` expose `CONTACT_PHONE`, `CONTACT_EMAIL`, `ADDRESS`, `WHATSAPP`, `SITE_URL`. **Mais** `.env.example:90-112` livre `CRON_SECRET="change-me"`, `SIGNATURE_SECRET="change-me-strong-random"` ; aucun rejet dans le code (`grep "change-me" src/` → 0) | §3.3 |
| 5 | HTTPS / redirection | ❓ | Non vérifiable sans le domaine. Le code porte `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (en-tête observé en local) et `upgrade-insecure-requests`. `vercel.json` ne contient **aucune** règle de redirection | commande §3.4 |
| 6 | Validation serveur | ✅ | `reservations/route.ts:13-21` schéma Zod (`min/max` par champ), `:40` `safeParse`, `:50-52` `parseIsoDateTime` + `validateRentalPeriod`. Idem `/contact`, `/chauffeur`, `/quote-pro` | Rien |
| 7 | Anti-spam | ⚠️ | Rate limit sur **10 routes** (`rateLimit()`), honeypot sur `/contact` (`route.ts:19,42`) et `/chauffeur`. **Pas de honeypot sur `/reservations`** (`grep website` → aucun) | §3.5 |
| 8 | Titres + descriptions | ✅ | 13 pages testées : titres uniques (24 à 63 car.), descriptions 107 à 173 car., **1 seul `h1` par page** | Rien |
| 9 | Open Graph | ✅ | `og:title`, `og:description`, `og:image` = `/og/og-home.jpg` mesurée **1200×630** (parsing JPEG), `og:image:alt`, `twitter:*`, `og:locale` fr_MA/ar_MA/en_GB | Rien |
| 10 | Favicon | ✅ | 3 tailles déclarées (`48x48`, `192x192`, `180x180`), toutes en **200** (`/brand/favicon-CA0215.ico`, `icon`, `apple-icon`) | Rien |
| 11 | sitemap + robots | ⚠️ | `robots.ts` et `sitemap.ts` corrects, **27 URLs** avec hreflang. `robots.txt` sert bien `Sitemap: https://ahmed-red-cars.ma/sitemap.xml`. **Soumission Search Console : ❓** | §3.6 |
| 12 | Alt des images | ✅ | `<img>` sans `alt` : **0** sur 9 balises. 7 `alt=""` décoratifs (drapeaux, séparateurs), `hero-slide-layout.tsx:331` → `alt={imageAlt}` | Rien |
| 13 | Contraste | ✅ | `node scripts/check-contrast.mjs` → **88/88 paires ≥ 4,5:1**. Pire cas : 4,75:1 (`#d0d0d1` sur `#565659`) | Rien |
| 14 | Images optimisées | ⚠️ | `next.config.mjs:194` → `formats: ["image/avif","image/webp"]`, 19 `<Image>` avec `width`/`fill`. **Mais** `public/ahmed-red-cars-logo-officiel.png` = **1 677 799 octets** (1,6 Mo) et `hero-arche-*.jpg` 460/407 Ko | §3.7 |
| 15 | Vitesse | ❓ | **PageSpeed non exécutable** (réseau bloqué). Indicateurs locaux : `/` = 420 Ko de HTML, 7 fichiers JS | §3.8 : à mesurer |
| 16 | Responsive | ⚠️ | `viewport` correct (`width=device-width, initial-scale=1, viewport-fit=cover`). Points de rupture personnalisés **400px et 420px** seulement au-delà de Tailwind standard. **Rendu 390 px non vérifié visuellement** | test manuel §3.9 |
| 17 | Page 404 | ❌ | Statut **404** correct, mais : titre = celui du site (`<title>Ahmed Red Cars — Location de voitures au Maroc`), texte `404 / Page introuvable · Page not found · الصفحة غير موجودة`, **un seul lien** vers `/` (`not-found.tsx:16`). La version localisée (`[lang]/not-found.tsx`) a 2 liens mais n'est pas atteinte | §3.10 |
| 18 | Liens cassés | ✅ | Crawler sur **37 URLs** → **0 non-200**. 13 pages vérifiées une à une : toutes 200 avec métadonnées | Rien |
| 19 | Analytics | ✅ | `@vercel/analytics` + `@vercel/speed-insights` (`package.json`), **aucun cookie**, désactivés en mode démo (`layout.tsx:236`). Conforme sans bandeau | Rien |
| 20 | Action principale | ❌ | Accueil : **8 éléments `btn-primary`**, un seul secondaire. `/vehicules` : 16 primaires, 0 secondaire | §3.11 |

**Décompte vérifié** : ✅ 9 · ⚠️ 6 · ❌ 3 · ❓ 2 = 20 points.
Score : `9 + (6 × 0,5) = 12` sur les 18 points tranchés → **12 / 18**.
Les 2 points ❓ (5 : HTTPS, 15 : vitesse) ne sont **pas notés** : je ne les ai pas mesurés. Vous pouvez espérer mieux, je ne peux pas le certifier.

---

## 3. Les 5 correctifs, avec le code

### 3.1 Politique de confidentialité (point 1) — 🔴 le plus urgent

**Le problème, texte exact du code** (`src/lib/messages.ts:2235-2236`) :

```ts
privacyLabel: "Politique de confidentialité",
privacySoon: "page en préparation",
```

Et le rendu (`mentions-legales-client.tsx:252-254`) affiche ce lien suivi de « (page en préparation) ». Un lien qui annonce sa propre absence est pire que pas de lien.

**Ce qui manque, au regard de la loi 09-08 (CNDP)** : la **durée de conservation**, les **droits** (accès, rectification, opposition), l'**identité du responsable de traitement**, la **base légale**, et le **sort des données après la location** (permis, CIN — données sensibles au sens de l'article 1er).

**Correctif — créer `src/app/[lang]/confidentialite/page.tsx`** :

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALES, type RouteLocale } from "@/lib/i18n-routing";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return buildMetadata({
    locale: lang as RouteLocale,
    path: "/confidentialite",
    title: "Politique de confidentialité",
    description: "Quelles données nous collectons, pourquoi, combien de temps, et comment exercer vos droits (loi 09-08, CNDP).",
  });
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!LOCALES.includes(lang as RouteLocale)) notFound();
  return (
    <main className="container mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold">Politique de confidentialité</h1>
      {/* sections ci-dessous */}
    </main>
  );
}
```

**Sections obligatoires à rédiger** (je ne peux pas inventer vos données) :

| Section | Contenu à fournir par vous |
|---|---|
| Responsable | Raison sociale + ICE (voir §3.2) |
| Données collectées | Nom, téléphone, e-mail, dates, véhicule ; **permis et CIN** pour le contrat |
| Finalités | Gestion de réservation, contrat, facturation, support |
| Base légale | Exécution du contrat (art. 4) / consentement (art. 4) |
| **Durée de conservation** | Ex. : réservations 3 ans après la dernière location ; pièces d'identité **purgées 90 jours après restitution** |
| Destinataires | Hébergeur, prestataire e-mail (Resend), WhatsApp Business (GreenAPI) |
| **Droits** | Accès, rectification, opposition, suppression → adresse e-mail dédiée |
| Réclamation | **CNDP** — https://www.cndp.ma |

**Puis remplacer le lien mort** dans `messages.ts:2236` :

```diff
- privacySoon: "page en préparation",
+ privacySoon: "",
```

et dans `mentions-legales-client.tsx:254`, retirer l'affichage conditionnel de `privacySoon`, en pointant `legalPrivacy` du footer (`footer.tsx:60`) vers `/confidentialite` au lieu de `/mentions-legales#donnees`.

**Vérifier** :

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://ahmed-red-cars.ma/confidentialite   # 200
curl -s https://ahmed-red-cars.ma/confidentialite | grep -c "conservation\|CNDP"     # >= 2
```

> ⚖️ **Ceci est une liste de contrôle, pas un avis juridique.** Textes de référence : loi 09-08 (CNDP, https://www.cndp.ma), et le RGPD (art. 13 pour l'information, art. 6 pour la base légale) **si** vous recevez des visiteurs de l'UE. La CNDP exige en outre une **déclaration préalable** du traitement — à vérifier de votre côté.

---

### 3.2 Mentions légales vides (point 2) — 🔴

**Preuve** (`src/components/site/mentions-legales-client.tsx:132-149`) :

```tsx
{ label: t.legal.fRaisonSociale, value: null },
{ label: t.legal.fFormeJuridique, value: null },
{ label: t.legal.fAdresseSiege, value: null },
{ label: t.legal.fVille, value: null },
{ label: t.legal.fIf, value: null },
{ label: t.legal.fIce, value: null },
{ label: t.legal.fRc, value: null },
{ label: t.legal.fCnss, value: null },
{ label: t.legal.fHost, value: null },
```

Les composants affichent alors une pastille « **[À compléter]** ». C'est honnête — le code refuse d'inventer une donnée juridique, ce qui est la bonne décision — mais **en production, une page légale pleine de trous est un risque**, pas une preuve de rigueur.

**Correctif** : renseigner les valeurs réelles. Le commentaire du fichier indique déjà où :

```tsx
// Ligne 24-26 : "AUCUNE donnée juridique n'est inventée, tout se renseigne
// dans `legal` (lib/messages.ts) ou dans les paramètres de l'agence."
const RC = "123456";        // Registre de commerce
const ICE = "002XXXXXXXXXXXXX";  // 15 chiffres
```

Le plus propre : ajouter ces champs à la table `Agency` (déjà utilisée par `getAgency()`) plutôt que de les coder en dur, puis :

```tsx
const legalFields = [
  { label: t.legal.fRaisonSociale, value: agency.legalName },
  { label: t.legal.fIce, value: agency.ice },
  { label: t.legal.fRc, value: agency.rc },
  // …
];
```

**Vérifier** :

```bash
curl -s https://ahmed-red-cars.ma/mentions-legales | grep -c "À compléter"   # doit être 0
```

---

### 3.3 Secrets `change-me` (point 4) — 🟠

**Preuve** (`.env.example:90-112`) :

```
CRON_SECRET="change-me"
SIGNATURE_SECRET="change-me-strong-random"
SIGNATURE_SEND_SECRET="change-me-too"
REVALIDATE_SECRET="change-me-revalidate"
```

Aucune de ces quatre valeurs n'est rejetée par le code (`grep -rn "change-me" src/` → **0 résultat**). Le risque est concret : si quelqu'un copie `.env.example` en `.env` sans changer ces lignes, `SIGNATURE_SECRET` devient une valeur **publiquement connue dans le dépôt**, et n'importe qui peut forger un lien de signature de contrat.

À noter : `SIGNATURE_SECRET` **lève une erreur** s'il est absent en production (`signature-token.ts:17-19`), et `CRON_SECRET` retourne 503 (`reminders/route.ts:137-140`). Le garde-fou protège contre l'**absence**, pas contre la **valeur d'exemple**.

**Correctif** — ajouter un garde-fou central. Dans `src/lib/security.ts` :

```ts
const PLACEHOLDER = /^(change-me|changeme|todo|xxx+|test|dev)$/i;

/** Refuse un secret manifestement non configuré. */
export function assertSecret(name: string, value: string | undefined): void {
  if (isProduction() && (!value || PLACEHOLDER.test(value.trim()) || value.trim().length < 32)) {
    throw new Error(`${name} n'est pas configuré (valeur d'exemple ou trop courte) — démarrage refusé`);
  }
}
```

Puis dans `signature-token.ts`, `revalidate/route.ts` et `cron/reminders/route.ts` :

```ts
assertSecret("SIGNATURE_SECRET", process.env.SIGNATURE_SECRET);
```

Et générer les vraies valeurs :

```bash
openssl rand -hex 32   # une fois par secret
```

**Vérifier** :

```bash
# doit échouer au démarrage si la valeur est restée "change-me"
SIGNATURE_SECRET="change-me-strong-random" NODE_ENV=production npm start
```

---

### 3.4 HTTPS et redirection 301 (point 5) — ❓ à vérifier en 2 minutes

Depuis **votre** machine :

```bash
# 1. La redirection http → https
curl -sSI http://ahmed-red-cars.ma | head -n 3
# Attendu : HTTP/1.1 301 (ou 308) + location: https://ahmed-red-cars.ma/

# 2. La variante www
curl -sSI https://www.ahmed-red-cars.ma | head -n 3

# 3. Validité et expiration du certificat
echo | openssl s_client -servername ahmed-red-cars.ma -connect ahmed-red-cars.ma:443 2>/dev/null \
  | openssl x509 -noout -subject -dates
```

**Si `vercel.json` ne contient aucune règle de redirection** (c'est le cas aujourd'hui : il n'a que le `crons`), le comportement dépend entièrement du réglage de domaine sur Vercel. Pour forcer, ajouter :

```json
{
  "redirects": [
    { "source": "/(.*)", "has": [{ "type": "header", "key": "x-forwarded-proto", "value": "http" }],
      "destination": "https://ahmed-red-cars.ma/$1", "permanent": true }
  ]
}
```

> À faire seulement si le test 1 ne renvoie pas 301 — sinon vous créez une boucle.

---

### 3.5 Honeypot sur les réservations (point 7) — 🟠

`/contact` et `/chauffeur` ont un honeypot (`route.ts:19,42` : champ `website`). **`/reservations` n'en a pas** — vérifié par `grep website src/app/api/public/reservations/route.ts` → aucun résultat. C'est la route la plus attractive pour un spammeur : elle écrit en base et envoie un e-mail.

**Correctif** — `src/app/api/public/reservations/route.ts`, après `schema.safeParse` :

```ts
const schema = z.object({
  // …
  website: z.string().trim().max(200).optional().default(""),
}).and(reservationCustomerSchema);

// après safeParse, avant createReservation :
if (d.website) {
  // Réponse identique à un succès : le bot n'apprend rien.
  return NextResponse.json({ ok: true, reference: "ARC-000000" }, { status: 201 });
}
```

Et dans le formulaire, ajouter le champ caché (repris de `chauffeur-form.tsx:632`) :

```tsx
<input
  type="text" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)}
  tabIndex={-1} autoComplete="off" aria-hidden="true"
  style={{ position: "absolute", left: "-9999px" }}
/>
```

**Vérifier** :

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://ahmed-red-cars.ma/api/public/reservations \
  -H "content-type: application/json" -d '{"website":"spam","vehicleId":"x"}'
# Attendu : 201 sans écriture en base (vérifier le journal serveur, aucune ligne créée)
```

---

### 3.6 Sitemap dans Search Console (point 11) — ⚠️ 5 minutes

Le sitemap est correct (27 URLs, hreflang complet). Il reste à le **déclarer** :

1. https://search.google.com/search-console → propriété `ahmed-red-cars.ma` (validation par DNS recommandée, elle survit aux changements d'hébergeur).
2. Menu **Sitemaps** → saisir `sitemap.xml` → Envoyer.
3. Vérifier après 24 h : statut « Réussite », nombre d'URL découvertes ≈ 27.

Test local que j'ai exécuté :

```bash
curl -s http://localhost:3102/sitemap.xml | grep -c "<loc>"   # 27
curl -s http://localhost:3102/robots.txt                       # Sitemap: https://ahmed-red-cars.ma/sitemap.xml
```

---

### 3.7 Images lourdes (point 14) — 🟠

**Preuve mesurée** :

```
1 677 799  public/ahmed-red-cars-logo-officiel.png   ← 1,6 Mo
  460 217  public/hero-arche-mobile-hd.jpg
  407 494  public/hero-arche-wide-hd.jpg
  387 387  public/travel-card-arrival.jpg
```

Bonne nouvelle : le logo de 1,6 Mo **n'est référencé nulle part** dans `src/` (`grep -rn "ahmed-red-cars-logo-officiel" src/` → 0). Il n'est donc pas servi. En revanche, `hero-arche-*.jpg` sont des images de héros, donc affichées **immédiatement** — c'est le pire endroit pour 460 Ko.

Le format WebP existe déjà à côté (`hero-bg-01-wide.webp`), mais **pas** pour `hero-arche`.

**Correctif** :

```bash
# 1. Convertir les héros en AVIF + WebP
for f in public/hero-arche-mobile-hd.jpg public/hero-arche-wide-hd.jpg; do
  npx sharp-cli -i "$f" -o "${f%.jpg}.avif" --format avif --quality 55
  npx sharp-cli -i "$f" -o "${f%.jpg}.webp" --format webp --quality 72
done

# 2. Supprimer le logo inutilisé (après confirmation)
git rm public/ahmed-red-cars-logo-officiel.png
```

Puis servir via `<picture>` ou `next/image` (qui négocie déjà AVIF/WebP, cf. `next.config.mjs:194`).

**Vérifier** :

```bash
ls -la public/hero-arche-*.{avif,webp}
# puis, une fois en ligne :
curl -sI https://ahmed-red-cars.ma/hero-arche-wide-hd.jpg | grep -i content-length
```

---

### 3.8 PageSpeed (point 15) — ❓ la seule mesure qui manque

Je ne peux pas l'exécuter (réseau bloqué vers Google). Voici quoi faire et quoi corriger selon les résultats :

```bash
# Option A — ligne de commande
npm i -g lighthouse
lighthouse https://ahmed-red-cars.ma --preset=desktop --output=json --output-path=./lh-desktop.json --chrome-flags="--headless"
lighthouse https://ahmed-red-cars.ma --form-factor=mobile --output=json --output-path=./lh-mobile.json --chrome-flags="--headless"
```

| Symptôme dans le rapport | Cause probable chez vous | Correctif |
|---|---|---|
| LCP > 2,5 s sur mobile | `hero-arche-mobile-hd.jpg` (460 Ko) | §3.7 |
| « Éléments d'image sans dimensions » | `<img>` nus dans `hero-slide-layout.tsx` | passer à `next/image` |
| TBT élevé | 7 fichiers JS, 103 Ko partagés | déjà raisonnable ; vérifier les polices |
| CLS > 0,1 | `hero-slider` avec changement de hauteur | `aspect-ratio` fixe sur le conteneur |

Envoyez-moi le JSON, je vous liste les 5 postes de coût réels.

---

### 3.9 Responsive 390 px (point 16) — ⚠️ 3 tests manuels

Le `viewport` et les tailles tactiles sont bons (boutons 52/48 px, largement > 44 px). Les seuls points de rupture personnalisés au-delà de Tailwind sont `400px` et `420px` — donc **390 px tombe dans la même branche que 375 px**, ce qui est cohérent.

À vérifier à la main (DevTools, iPhone 12 = 390×844) :

1. Le héros ne déborde pas horizontalement (`document.body.scrollWidth === window.innerWidth`).
2. La barre du bas (Appeler / WhatsApp) ne masque pas le bouton « Réserver ».
3. Le sélecteur de langue reste cliquable.

```js
// à coller dans la console, sur chaque page, en 390 px
console.log(document.body.scrollWidth, window.innerWidth); // doivent être égaux
```

---

### 3.10 Page 404 (point 17) — 🟠

**Preuve du rendu réel** :

```
code = 404  ✅
<title>Ahmed Red Cars — Location de voitures au Maroc</title>   ← générique
"404" + "Page introuvable · Page not found · الصفحة غير موجودة"
1 seul lien : <Link href="/">Ahmed Red Cars</Link>
```

Le titre est celui du site : quelqu'un qui a suivi un vieux lien voit un onglet « Location de voitures au Maroc » et peut croire que la page existe.

**Correctif** — `src/app/not-found.tsx` (21 lignes aujourd'hui) :

```tsx
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page introuvable (404) — Ahmed Red Cars",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main style={{ minHeight: "60vh", display: "grid", placeItems: "center", textAlign: "center", padding: "24px" }}>
      <div>
        <p style={{ fontSize: 64, margin: 0 }}>404</p>
        <h1 style={{ fontSize: 24, margin: "8px 0" }}>Cette page n&apos;existe pas</h1>
        <p style={{ marginBottom: 24 }}>
          Elle a peut-être été déplacée. Voici où aller :
        </p>
        <p style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link className="btn-primary" href="/">Accueil</Link>
          <Link className="btn-secondary" href="/vehicules">Nos véhicules</Link>
          <Link className="btn-secondary" href="/contact">Nous contacter</Link>
        </p>
      </div>
    </main>
  );
}
```

**Vérifier** :

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://ahmed-red-cars.ma/nexiste-pas        # 404
curl -s https://ahmed-red-cars.ma/nexiste-pas | grep -c "btn-primary"                 # >= 1
curl -s https://ahmed-red-cars.ma/nexiste-pas | grep -o "<title>[^<]*"                # contient "404"
```

---

### 3.11 Un seul bouton principal (point 20) — 🟠

**Preuve mesurée sur le HTML rendu** :

| Page | `btn-primary` | `btn-secondary` |
|---|---|---|
| `/` | **8** | 1 |
| `/vehicules` | **16** | 0 |
| `/contact` | 3 | 1 |
| `/services` | 2 | 0 |

Huit boutons pleins noirs sur l'accueil, c'est huit fois « cliquez ici » : l'œil ne hiérarchise plus.

**Correctif** : garder **un** `btn-primary` par section visible, et rétrograder les autres.

```diff
- <Link className="btn-primary" href="/#reservation">Réserver</Link>
+ <Link className="btn-secondary" href="/#reservation">Réserver</Link>
```
*(sur toutes les occurrences sauf celle du héros)*

Le fichier `BOUTONS-HIERARCHIE.md` décrit déjà la règle ; il s'agit de l'appliquer. Cible : **1 primaire visible par écran**, 2 maximum par page.

**Vérifier** :

```bash
curl -s https://ahmed-red-cars.ma/ | grep -o 'btn-primary' | wc -l   # cible : <= 2
```

---

## 4. À revérifier après les correctifs

| Après | Commande | Attendu |
|---|---|---|
| §3.1 | `curl -s https://ahmed-red-cars.ma/confidentialite \| grep -c "CNDP"` | ≥ 1 |
| §3.1 | `curl -s https://ahmed-red-cars.ma/ \| grep -c "page en préparation"` | **0** |
| §3.2 | `curl -s …/mentions-legales \| grep -c "À compléter"` | **0** |
| §3.3 | démarrage avec `SIGNATURE_SECRET=change-me-strong-random` | **échoue** |
| §3.4 | `curl -sSI http://ahmed-red-cars.ma \| head -1` | `301` |
| §3.5 | POST réservation avec `website:"spam"` | 201, **0 ligne créée** |
| §3.6 | Search Console → Sitemaps | « Réussite », 27 URL |
| §3.7 | `curl -sI …/hero-arche-wide-hd.avif` | 200, < 150 Ko |
| §3.8 | PageSpeed mobile | à comparer au relevé initial |
| §3.9 | console en 390 px | `scrollWidth === innerWidth` |
| §3.10 | `curl -s -o /dev/null -w "%{http_code}" …/nexiste-pas` | `404` |
| §3.11 | `curl -s …/ \| grep -c btn-primary` | ≤ 2 |

Et relancer la vérification de contraste après tout changement de couleur :

```bash
node scripts/check-contrast.mjs    # doit rester 88/88
```

---

## 5. Ce qu'il me manque pour finir

1. **Le rapport PageSpeed** (mobile + desktop, JSON ou URL) → points 15, et affinage du 14.
2. **La sortie des 3 commandes `curl`** du §3.4 → point 5.
3. **Une capture Search Console** → point 11.
4. **Le rendu à 390 px** (capture) si vous voulez que je tranche le point 16 sans Playwright.
5. **Vos données légales** (raison sociale, ICE, RC, IF, CNSS, hébergeur) → point 2. Je ne les inventerai pas.

---

## 6. Ce que je n'ai pas fait, et pourquoi

- **Aucune modification** du dépôt : `git status` → 0 fichier modifié.
- **Aucun formulaire envoyé**, aucune donnée réelle transmise. Les tests anti-spam du §3.5 sont des commandes à exécuter par vous, en production, avec une charge inoffensive.
- **Aucun secret demandé.** Les variables d'environnement sont citées par leur **nom** uniquement.
- **Aucune donnée de production lue** : le site a été exploré en `DEMO_MODE=true`, donc sur des données fictives et sans écriture en base.
- **Aucune garantie juridique** : les points 1, 2 et 3 renvoient aux textes (loi 09-08 / CNDP, RGPD) et à votre conseil, pas à mon avis.
