# Hiérarchie des boutons — plein / contour

**Périmètre : styles uniquement.** Aucun contenu, aucune donnée, aucune logique
métier, aucun routing, aucune API n'a été touché. Les seuls fichiers modifiés
sont des feuilles de style, le composant de base `Button`, et les attributs
`className` des boutons concernés.

---

## 1 · Deux variantes, une seule géométrie

Une seule source de vérité : **`src/app/buttons.css`** (chargée en dernier,
après `globals.css`, `refonte.css`, `premium.css` et `premium-v2.css`).
Le composant partagé **`src/components/ui/button.tsx`** expose ces variantes
(`primary` / `secondary`, avec `outline` conservé comme alias).

| | **Primaire** (`.btn-primary`) | **Secondaire** (`.btn-secondary`) |
|---|---|---|
| Fond | `--color-ink` **#0A0A0A** | transparent (blanc sur photo claire) |
| Texte | **#ffffff** | `--color-ink` **#0A0A0A** |
| Bordure | 1,5 px transparente (même boîte) | **1,5 px solid #0A0A0A** |
| Survol | fond **#262626**, texte blanc | fond **#0A0A0A**, texte blanc |
| Hauteur | **52 px** — **48 px dans une carte** | identique |
| Padding horizontal | 24 px — 20 px dans une carte | identique |
| Rayon | **12 px** | identique |
| Graisse | **600** | identique |
| Focus clavier | `outline: 2px solid --color-brand` (9,50:1), `offset: 2px` | identique |
| Cible tactile | ≥ 44 px (52/48 px en pratique) | identique |

La bordure existe sur **les deux** variantes (transparente sur le plein) : en
échangeant la variante, ni la largeur du texte, ni la hauteur, ni le padding ne
bougent d'un pixel.

**Contrastes mesurés** : blanc sur #0A0A0A **19,80:1** · #0A0A0A sur blanc
**19,80:1** · blanc sur #262626 **15,13:1** · contour #0A0A0A sur blanc
**19,80:1** (seuil interface 3:1) · anneau de focus #8B1224 sur blanc
**9,50:1**. Tout est au-dessus de 4,5:1.
`node scripts/check-contrast.mjs` → **44/44 paires conformes** : les quatre
paires de la hiérarchie (plein #0A0A0A, survol #262626, texte et bordure du
contour) ont été ajoutées à l'outil, sous les jetons exacts `ink-solid` /
`ink-solid-hover`.

**Règle appliquée** : un seul bouton noir plein par carte **et** par écran
visible (l'action principale) ; tout le reste passe en contour.

---

## 2 · Bouton par bouton — ancienne variante → nouvelle

### Boutons pleins (primaires)

| Fichier | Bouton | Avant | Après |
|---|---|---|---|
| `src/components/site/vehicle-card.tsx` | **« Réserver »** des cartes de véhicules disponibles (ligne prix, bureau) | Plein **52 px**, rayon 10 px (`buttonVariants primary` + `btn-main`) | Plein **48 px**, rayon 12 px, graisse 600 (`.vcard__cta.btn-primary`) |
| `src/components/site/vehicle-card.tsx` | **« Réserver »** de la carte au téléphone (section « Nos véhicules ») | Plein 52 px (`btn-satin btn-main`) | Plein **48 px**, rayon 12 px |
| `src/components/site/mobile-booking-bar.tsx` (barre inférieure, styles dans `premium.css` / `premium-v2.css`) | **« Réserver »** de la barre inférieure mobile | Plein 52 px, rayon 14 px puis 10 px, **sans bordure** | Plein **52 px**, rayon 12 px, **bordure 1,5 px** (de la couleur du fond), focus 2 px `--color-brand` |
| `src/components/site/fleet-search.tsx` | **« Suivant »** du formulaire de réservation (assistant, accueil) | Plein (`primary` + `btn-satin btn-ink btn-main`) | Plein `.btn-primary` **52 px** |
| `src/components/site/booking-form.tsx` | **« Suivant »** et **« Confirmer la réservation »** (page de réservation) | Plein, 52 px, rayon pilule | Plein `.btn-primary` **52 px**, rayon 12 px |
| `src/components/site/hero-slider.tsx` | **« Réserver »** du hero (sur photo) | Plein 48 px (`btn-main btn-main--on-dark`) + bordure `rgba(255,255,255,.28)` | Plein 52 px + **liseré clair 1 px `rgba(255,255,255,.35)` en `box-shadow`** (point 4 : détaché de la photo, sans changer la boîte) |
| `src/components/site/sections.tsx` | **« Voir ma recommandation »** (configurateur « La voiture idéale ») | Plein (`btn-satin btn-ink`) | Plein `.btn-primary` |
| `src/components/site/sections.tsx` | **« Voir la flotte et réserver »** (dernière action, bandeau d'encre) | Plein, 44/48 px, rayon pilule, focus or | Plein `.btn-primary--on-dark` **52 px**, rayon 12 px, anneau de focus de marque |
| `src/components/site/pickup-selector.tsx` | **« Réserver »** (choix de la zone de prise en charge) | Plein, 44 px, rayon pilule | Plein **52 px**, rayon 12 px |
| `src/components/site/vehicle-detail-client.tsx` | **« Réserver ce véhicule »** (fiche véhicule) | Plein, 48/52 px, rayon pilule | Plein **52 px**, rayon 12 px |
| `src/components/site/contact-form.tsx` | **« Envoyer le message »** | Plein (`lg`, 48/56 px) | Plein **52 px** (action principale du formulaire) |
| `src/components/site/mentions-legales-client.tsx` | **« Nous contacter »** | Plein, 44 px, rayon pilule + anneau or | Plein **52 px**, rayon 12 px |
| `src/components/site/confirmation-client.tsx` | **« Retour à l'accueil »** | Plein, 44 px, rayon pilule | Plein **52 px** (2 actions visibles : 1 plein + 1 contour) |
| `src/components/site/signature-portal-client.tsx` | **« Signer »** et **« Retour à l'accueil »** | Plein, 44 px / `lg` | Plein **52 px** |
| `src/components/site/pro-quote-form.tsx` (`btn-pro`, espace Pro) | **« Demander un Devis Pro »** | Plein 44/48 px, rayon pilule | Plein **52 px**, rayon 12 px, graisse 600 — **liseré champagne conservé** (l'anti-satin de l'espace B2B) |

### Boutons contour (secondaires)

| Fichier | Bouton | Avant | Après |
|---|---|---|---|
| `src/components/site/sections.tsx` | **« Voir toute la flotte »** (section « Nos véhicules », au-dessus du bandeau « -10 % ») | **Plein** (`btn-main`) — alors que `premium-v2.css` le dessinait déjà en contour, écrasé par l'alias plein | **Contour** 1,5 px encre, 52 px, rayon 12 px |
| `src/components/site/sections.tsx` | **« Voir toute la flotte »** (section « Notre flotte », sous le bloc Peugeot 208) | **Plein** (`btn-main`) | **Contour** 1,5 px encre, 52 px |
| `src/components/site/sections.tsx` | **« En savoir plus »** du bloc Peugeot 208 | Plein (`btn-main btn-main--on-dark`, puis aplat encre `bg-ink` après la refonte du bloc en PR #296) | **Contour noir**, texte encre, 52 px, rayon 12 px — le bloc est passé en **photo studio sur carte blanche** (#296) : le bouton n'est plus posé sur une photo sombre, le contour encre est donc la bonne variante (le contour blanc `--on-dark` reste réservé aux fonds sombres) ; survol : fond encre, texte blanc |
| `src/components/site/vehicle-card.tsx` | **« Voir le détail »** des cartes indisponibles (bureau) | Contour 48 px, rayon 12 px, hauteur différente du plein | **Contour 48 px**, rayon 12 px, graisse 600 — **aligné sur les nouvelles valeurs** : les deux variantes de la carte mesurent exactement la même boîte |
| `src/components/site/vehicle-card.tsx` | **« Voir le détail »** des cartes indisponibles (téléphone) | Contour sans mesures propres (héritait de `border border-ink`) | **Contour 48 px**, rayon 12 px, texte encre (l'ancienne règle mobile forçait `color:#fff`) |
| `src/components/site/fleet-search.tsx` | **« Modifier la recherche »** | Contour gris 36 px, rayon pilule | **Contour** 1,5 px encre, **52 px**, rayon 12 px |
| `src/components/site/fleet-search.tsx` + `booking-form.tsx` | **« Retour »** (assistant) | Contour gris 44/48 px, rayon pilule | **Contour** 1,5 px encre, **52 px** |
| `src/components/site/fleet-explorer.tsx` | **« Filtres »** (mobile) | Contour gris 40 px, rayon pilule | **Contour** 1,5 px encre, **52 px** |
| `src/components/site/fleet-explorer.tsx` | **« Réinitialiser »** (critères actifs et état « aucun résultat ») | Soulignement discret / contour gris 44 px | **Contour** 1,5 px encre, **52 px** |
| `src/components/site/signature-pad.tsx` | **« Effacer »** (pavé de signature) | Lien-gris 24 px sans matière | **Contour** compact (`.btn-secondary--compact`), **44 px** — plancher tactile, seule exception de taille admise avec les outils |
| `src/components/site/confirmation-client.tsx` | **« Voir la flotte »** | Contour gris (bordure `--color-border-strong`) | **Contour** 1,5 px encre, 52 px |
| `src/components/site/vehicle-detail-client.tsx` | **« Indisponible »** (bouton désactivé) | Contour générique `lg` | **Contour** 52 px, désactivé (opacité 45 %) |
| `src/components/ui/dialog.tsx` | **« Close »** (dialogue) | `variant="outline"` (contour d'encre 44 px) | `variant="secondary"` — même famille, géométrie partagée |

### Volontairement inchangés (hors périmètre, styles d'origine conservés)

- **En-tête flottant** : « Réserver » (bureau) et le bouton du menu mobile —
  alias `.btn-satin` / `.btn-main`, même matière qu'avant (rayon 12 px, graisse
  600/650, liseré or).
- **Bouton WhatsApp (vert)** et **bouton téléphone** : couleurs et styles
  intacts.
- **Statuts** « Disponible » (vert) et « En location » (bleu) : intacts.
- **Logo, sélecteur de langue, touches rouges de marque** (filet d'en-tête,
  trait de titre, prix du hero « 300 MAD », pastille active du carrousel) :
  intacts.
- Les alias historiques (`btn-satin`, `btn-main`, `btn-ink`, `btn-luxe`,
  `btn-pro`, `btn-outline`, `btn-ghost`) **existent toujours** et pointent vers
  la même géométrie : aucun écran non listé ne peut se retrouver sans style.

---

## 3 · Cas particuliers traités

- **« Réserver » du hero sur photo sombre** : liseré `1px rgba(255,255,255,0.35)`
  posé en `box-shadow inset` — le bouton se détache de la photo et sa boîte ne
  change pas (aucun décalage de mise en page). Le **contour blanc**
  (`.btn-secondary--on-dark`) reste armé pour tout bouton secondaire posé sur
  une photo sombre : la branche d'intégration a remis le bloc Peugeot 208 sur
  fond blanc (PR #296), ce bouton-là est donc en **contour noir**.
- **Carte sans véhicule disponible** : aucun bouton plein ; « Voir le détail »
  en contour. Vérifié sur la flotte réelle : Dacia Logan, Clio 5, i10, 208,
  Mégane, Tucson, Sportage, Classe C, Série 3 et Kangoo → plein ;
  Sandero, Polo, 308 et Duster → contour.
- **Un seul bouton plein par carte** : la carte véhicule n'en contient jamais
  deux (le bouton « Réserver » **est** l'action principale, il change de
  variante selon le statut).
- **Fond clair / fond sombre** : `.btn-secondary--on-dark` (contour blanc) et
  `.btn-primary--on-dark` (liseré clair) sont les deux seuls modificateurs ;
  ils ne changent jamais la géométrie.

---

## 4 · Vérifications (mesures réelles, pas d'appréciation)

Script : **`scripts/test/buttons-hierarchy-e2e.mjs`**
(Chromium `@sparticuz/chromium` + puppeteer-core, comme le harnais du carrousel).

```bash
DEMO_MODE=true npm run dev            # port 3000
npm i --no-save @sparticuz/chromium puppeteer-core
node scripts/test/buttons-hierarchy-e2e.mjs
```

**22/22 vérifications conformes**, aux deux largeurs demandées (390 px et
360 px) :

| Vérification | Résultat |
|---|---|
| Primaire : fond #0A0A0A, texte blanc, bordure 1,5 px, rayon 12 px, graisse 600 | OK — 52 px hors carte, **48 px dans une carte** |
| Secondaire : contour encre, texte encre, même boîte | OK (+ variante blanche sur photo) |
| Zone tactile ≥ 44 px | OK — minimum mesuré **48 px** |
| Un seul bouton plein par carte véhicule | OK — **10 cartes mesurées, 10 avec un seul plein** |
| **Permutation plein ↔ contour** (le test échange la classe sur un bouton réel) | OK — hauteur **et** largeur identiques à 0,5 px près, rayon 12 px, padding 20 px, texte 14 px dans les deux cas |
| Survol du primaire → #262626, texte blanc | OK (règle derrière `@media (hover:hover) and (pointer:fine)`) |
| Survol du secondaire → fond encre, texte blanc | OK |
| Focus clavier : `2px solid #8B1224`, offset 2 px | OK |
| Carte disponible / indisponible → variante correcte | OK |
| Cartes de recherche (résultats datés) | OK — plein si réservable, contour sinon, 48 px |

Captures : `/home/user/verification-boutons/` (accueil à 390 et 360 px,
page véhicules, rapport JSON chiffré).
`npx tsc --noEmit` : aucune erreur. `node scripts/check-contrast.mjs` :
44/44 paires conformes (40 d'origine + les 4 paires des boutons).

---

## 5 · Fichiers modifiés

**Nouveaux**
- `src/app/buttons.css` — le système (deux variantes, une géométrie)
- `scripts/test/buttons-hierarchy-e2e.mjs` — la vérification chiffrée
- `BOUTONS-HIERARCHIE.md` — ce document

**Composants**
- `src/components/ui/button.tsx`
- `src/components/site/vehicle-card.tsx`
- `src/components/site/hero-slider.tsx`
- `src/components/site/sections.tsx`
- `src/components/site/fleet-search.tsx`
- `src/components/site/fleet-explorer.tsx`
- `src/components/site/booking-form.tsx`
- `src/components/site/vehicle-detail-client.tsx`
- `src/components/site/confirmation-client.tsx`
- `src/components/site/signature-portal-client.tsx`
- `src/components/site/signature-pad.tsx`
- `src/components/site/pickup-selector.tsx`
- `src/components/site/contact-form.tsx`
- `src/components/site/mentions-legales-client.tsx`

**Outillage**
- `scripts/check-contrast.mjs` (4 paires boutons ajoutées — 40 → 44)

**Styles**
- `src/app/layout.tsx` (import de `buttons.css` en dernier — un seul ajout)
- `src/app/globals.css` (retrait de l'ancien style de `.arc-fleet__reset`)
- `src/app/premium.css` (bordure 1,5 px et focus du bouton de la barre basse)
- `src/app/premium-v2.css` (règles de boutons remplacées par un renvoi au système)
- `src/app/refonte.css` (la carte mobile ne force plus la couleur du bouton)
