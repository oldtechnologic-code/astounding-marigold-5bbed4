# Indicateur d'étapes de la réservation → palette lime `#D4FF00`

Implémentation locale du 20 octobre 2026, depuis `db75015` (`site-public`).

Périmètre : **uniquement les couleurs** des trois pastilles « Lieux / Dates / Vos infos »
(`src/components/ui/stepper.tsx`, posé dans le bandeau sticky de `booking-form.tsx`). Le
`ProcessStepper` de la page d'accueil (`process-stepper.css`) et le `PromoStepper` de la
bannière promo ne sont pas concernés et n'ont pas été touchés.

## Résultat

- **Jeton unique** : `--accent-lime: #D4FF00` dans `:root` (`globals.css`), avec un alias de
  thème `--color-accent-lime` dans `@theme` (donc `bg-accent-lime` / `text-accent-lime`
  existent côté Tailwind, pour le même prix : l'alias n'est émis que s'il est utilisé).
  Quatre valeurs dérivées évitent de recoder le lime où que ce soit :
  `--accent-lime-ink`, `--accent-lime-ring`, `--accent-lime-edge`, `--accent-lime-line`
  (obtenue par `color-mix`, donc littéralement calculée depuis le jeton).
- **Étape active** : cercle plein lime, numéro `#0a0a0a` en gras (700), bordure 1 px
  `rgba(0,0,0,0.85)`, anneau `box-shadow: 0 0 0 4px rgba(212,255,0,0.25)`, échelle de repos
  **1,08** (`--step-scale-active`). L'animation d'arrivée `arc-dot-in` est conservée, ses deux
  bornes étant désormais lues sur l'élément (`0,93 → 1,08`) : la fin du geste est exactement
  l'échelle de repos, aucune valeur dupliquée.
- **Étape terminée** : cercle plein lime, coche noire (l'icône `Check` hérite de `color`),
  même bordure d'encre que l'active.
- **Étape à venir** : cercle transparent, bordure 1 px `rgba(0,0,0,0.2)`, numéro gris
  `--text-muted-on-light` (#646462, le gris de référence du site).
- **Libellés** : étape active en encre (#0A0A0A) et gras ; les deux autres en gris de
  référence. La graisse et la couleur sont portées par `.arc-step-label*`, plus par des
  utilitaires (sinon la couche `utilities` aurait écrasé le CSS du composant).
- **Traits** : 1 px, inchangés en géométrie. Segment parcouru = `--accent-lime-line`
  (#738905, voir « Lisibilité »), segment à venir = `--color-border-strong` (#cbd5e1, le gris
  clair déjà en place). Les deux segments extérieurs (avant le pas 1, après le pas 3) restent
  invisibles.
- **Transitions** : 250 ms, courbe du site `--ease-soft`, sur `background-color`,
  `border-color`, `color`, `box-shadow` et `transform` pour les pastilles ; 250 ms sur le fond
  des traits et la couleur des libellés. Un bloc `prefers-reduced-motion: reduce` local coupe
  transitions et animation (en plus de la règle globale existante) — l'état actif reste
  identifiable par la couleur, le contour, le libellé gras et l'échelle au repos.
- **RTL** : rien à changer. La grille (`repeat(3, minmax(0,1fr))`) et le flex de chaque pas
  suivent `dir` ; les conditions restent logiques (`i === 0` masque le trait amont,
  `i === last` masque le trait aval), donc l'ordre des pas et le sens des filets sont
  cohérents en arabe. Vérifié sur `/ar/booking-test` (`dir="rtl"`, libellés
  الأماكن / التواريخ والأوقات / معلوماتك dans cet ordre).
- **Non touché** : navigation (`goTo`, `maxVisited`, `onSelect`), validation, sticky, scroll,
  `aria-current="step"`, région `sr-only` « Étape n sur 3 », cibles tactiles
  (`min-h-[44px] min-w-[44px]`), anneau de focus `focus-visible:ring-ink/30`, tailles des
  pastilles (`h-7 w-7` / `lg:h-9 lg:w-9`, variante `compact`), textes, mise en page. Les
  boutons (Réserver, Confirmer, Retour, WhatsApp), le bordeaux et l'or gardent leurs couleurs :
  le lime n'apparaît nulle part ailleurs (`grep -rni "d4ff00" src/` → une seule occurrence,
  la déclaration du jeton ; `grep -rn "accent-lime" src/` → `globals.css` seul, le composant ne
  référence que des noms de classes).
- Les trois états partagent la même bordure de 1 px : aucune pastille ne change de taille en
  changeant d'état (pas de saut de mise en page pendant la transition).

## Avant → après

| Élément | Avant | Après |
|---|---|---|
| Pastille active | fond `--color-ink` #0A0A0A, numéro blanc, `shadow-[0_1px_3px_rgba(10,10,10,0.35)]`, sans bordure, échelle de repos 1 | fond `--accent-lime`, numéro #0a0a0a **gras**, bordure 1 px `--accent-lime-edge`, anneau 4 px `--accent-lime-ring`, échelle de repos **1,08** |
| Pastille terminée | fond `--color-surface-muted` #f5f5f5, bordure `--color-ink` à 40 %, coche #0A0A0A | fond `--accent-lime`, bordure 1 px `--accent-lime-edge`, coche #0a0a0a |
| Pastille à venir | fond `--color-surface` (blanc), bordure `--color-border-strong` #cbd5e1, numéro #646462 | fond transparent, bordure 1 px `rgba(0,0,0,0.2)`, numéro #646462 |
| Libellé actif | `text-foreground` #171717, graisse 500 | `--color-ink` #0A0A0A, graisse **700** |
| Libellés terminés / à venir | `text-foreground-soft` / `text-foreground-faint` (#646462 tous les deux) | `--step-idle-text` (#646462 — même gris de référence) |
| Trait parcouru | `bg-ink/35` | `--accent-lime-line` (#738905, lime assombri à 52 % d'encre) |
| Trait à venir | `bg-border-strong` #cbd5e1 | `--step-idle-line` = `--color-border-strong` #cbd5e1 (inchangé) |
| Transitions | `transition-colors duration-300` (pastilles), `duration-500` (traits) | 250 ms sur couleur + bordure + échelle + anneau (pastilles), 250 ms sur traits et libellés, `--ease-soft` |
| Animation active | `arc-dot-in` 0,86 → 1 | `arc-dot-in` 0,93 → 1,08 (bornes lues sur `--arc-step-scale`) |
| Mouvement réduit | règle globale uniquement | règle globale + bloc local `.arc-step-*` (transitions et animation coupées) |

Découverte au passage : l'ancien `.arc-step-dot--active` déclarait en CSS un cerne d'or
(`0 0 0 4px rgba(201,164,76,0.14)`) et une ombre bordeaux, **mais l'utilitaire Tailwind
`shadow-[0_1px_3px_rgba(10,10,10,0.35)]` du composant l'écrasait** (la couche `utilities`
passe après `components`) : le halo d'or décrit en commentaire n'a jamais été rendu. L'ombre
est désormais déclarée à un seul endroit (le CSS du composant), ce qui supprime ce piège.

## Fichiers applicatifs modifiés

| Fichier | Modification |
|---|---|
| `src/app/globals.css` | `:root` : jetons `--accent-lime`, `--accent-lime-ink/-ring/-edge/-line`, `--step-idle-edge/-line/-text`, `--step-scale-active`. `@theme` : alias `--color-accent-lime`. `@layer components` : `.arc-step-dot` + `--active/--done/--todo`, `.arc-step-track` + `--done/--todo/--hidden`, `.arc-step-label` + `--active`, bloc `prefers-reduced-motion`. `@keyframes arc-dot-in` : bornes lues sur `--arc-step-scale`. |
| `src/components/ui/stepper.tsx` | Aucune couleur en dur : les utilitaires de couleur/graisse/transition (`bg-ink text-white shadow-[…]`, `border-ink/40 bg-surface-muted`, `border-border-strong bg-surface`, `bg-ink/35`, `text-foreground*`, `font-medium`, `transition-colors duration-*`, `opacity-0`) sont remplacés par les noms d'états `arc-step-dot*`, `arc-step-track*`, `arc-step-label*`. Structure, tailles, conditions (`done` / `active` / `reachable`), accessibilité et variante `compact` inchangées. |
| `scripts/check-contrast.mjs` | 4 jetons lime + 5 paires « stepper » (le script est l'outil de référence de la palette : à relancer après toute modification). |

Aucun autre fichier : `booking-form.tsx` (qui pose le bandeau `bg-white/90 backdrop-blur-md`),
les messages FR/AR/EN, les boutons et le reste de la palette sont intacts.

## Lisibilité du lime sur le fond actuel — avis

Le bandeau sticky est **blanc à 90 % + `backdrop-blur-md`**, donc clair. Or :

| Couple | Rapport | Seuil | Verdict |
|---|---|---|---|
| #D4FF00 (lime pur) sur #ffffff | **1,16:1** | 3:1 (WCAG 1.4.11) | **illisible seul** — le cercle se dissout dans le blanc |
| #0a0a0a sur #D4FF00 (numéro / coche) | 17,07:1 | 4,5:1 | excellent |
| rgba(0,0,0,0.85) → #262626 sur #ffffff (contour) | 15,13:1 | 3:1 | excellent |
| #738905 (`--accent-lime-line`) sur #ffffff (trait) | 3,96:1 | 3:1 | conforme |
| #0A0A0A sur #ffffff (libellé actif) | 19,80:1 | 4,5:1 | excellent |
| #646462 sur #ffffff (libellé / numéro à venir) | 5,93:1 | 4,5:1 | conforme (gris de référence du site) |

Le diagnostic du cahier des charges est donc juste, et il est appliqué tel quel : **le contour
d'encre de 1 px est ce qui rend le lime lisible ici**. C'est lui qui porte le contraste de la
pastille (15,13:1) ; le lime reste la couleur de remplissage « fluo » demandée, le numéro noir
dessus est à 17,07:1. Sans ce contour, il faudrait passer le lime à une teinte plus sombre et
perdre l'effet « vert fluo jaune » de la référence Framer.

Un point n'était pas prévu par le brief : **les traits**. Un filet de 1 px en lime pur sur
blanc (1,16:1) est pratiquement invisible, et on ne peut pas le cercler d'encre sans changer sa
hauteur (donc la mise en page, interdite de modification). Trois options :

1. **Appliquée** — `--accent-lime-line = color-mix(in srgb, lime 52 %, encre 48 %)` = #738905 :
   même famille de teinte (jaune-vert saturé), 3,96:1 sur blanc, toujours 1 px. Le trait
   parcouru se lit comme une version dense du lime des pastilles.
2. Alternative « lime pur » — garder `#D4FF00` et lui ajouter une ombre d'encre de 1 px sous le
   filet (`box-shadow: 0 1px 0 rgba(0,0,0,0.25)`) : le lime reste exact, mais le trait paraît
   alors épais de 2 px et bicolore, et l'ombre peut baver sur les fonds non blancs.
3. Alternative « encre » — trait parcouru en `--color-ink` (comme avant, mais plein) : contraste
   maximal, mais le lime ne signe plus la progression.

Si le bandeau passe un jour sur un fond sombre, deux jetons suffisent :
`--accent-lime-edge: transparent` (plus de contour) et `--accent-lime-line: var(--accent-lime)`
(le lime pur tient sur l'encre : 17,07:1). Rien d'autre ne bouge.

## Vérifications

- `npx tsc --noEmit` : 0 erreur.
- `node scripts/check-contrast.mjs` : **67/67 paires conformes WCAG AA** (62 avant, + 5 paires
  stepper).
- `node scripts/check-i18n-keys.mjs` : 38 clés manquantes, **toutes préexistantes** (19 en EN,
  19 en AR — `bookingForm.*`, `confirmation.*`, `vehicleDetail.priceNote`). Aucune ne concerne
  l'indicateur d'étapes : `booking.wizard.*` est complet dans les trois langues, et aucun
  fichier de messages n'a été modifié ici.
- Compilation Tailwind/PostCSS de `globals.css` : les jetons sont bien émis dans `:root`
  (`--accent-lime`, dérivés, `--step-idle-*`), `--step-idle-line: var(--color-border-strong)`
  résout (`--color-border-strong` est émis), `--color-accent-lime` n'est pas émis tant qu'aucun
  utilitaire ne l'appelle (coût nul) et l'est dès qu'on l'utilise. Les règles `.arc-step-*`
  sont dans `@layer components`, donc sous les utilitaires : plus aucun utilitaire de couleur
  ne les contredit dans le composant.
- `next dev` (`DEMO_MODE=true BOOKING_TEST=on`, la page de vérification du dépôt qui ne demande
  aucune base) : `/fr/booking-test` et `/ar/booking-test` en **200**. Balisage SSR contrôlé :
  3 pastilles (`--active` sur le pas 1, `--todo` sur les 2 et 3), 6 traits (2 `--hidden`,
  4 `--todo`), 3 libellés (1 `--active`), `aria-current="step"` sur la `<li>` du pas courant,
  région `sr-only` « Étape 1 sur 3 — Lieux » intacte, cibles `min-h-[44px] min-w-[44px]`
  intactes, aucun utilitaire de couleur résiduel sur les pastilles. CSS servi vérifié
  (`.arc-step-dot--active { background-color: var(--accent-lime); … }`).
- **Largeur des libellés** (mesurée avec HarfBuzz sur les polices auto-hébergées du dépôt,
  Inter latin 500/700 et Tajawal arabic 500/700, 12 px majuscule, interlettre 0,04em, colonne
  = (largeur d'écran − 32 px de gouttières − 8 px de `gap-x-1`) ÷ 3) :
  - 360 / 390 / 430 px : **tout tient**, dans les trois langues, en medium comme en gras
    (pire cas : التواريخ والأوقات 97,3 px pour 106,7 px disponibles).
  - 320 px (93,3 px par colonne) : `DATES & TIMES` débordait **déjà** avant ce changement
    (96,0 px en medium) ; le gras ajoute 0,9 px. Côté arabe, التواريخ والأوقات passe de
    91,6 px (medium, tenant de justesse) à 97,3 px en gras, soit ~2 px de débord de part et
    d'autre dans la gouttière de 4 px — sans collision avec le libellé voisin (26 px de jeu)
    et sans défilement horizontal (`html { overflow-x: clip }`). Ce n'est pas une régression de
    mise en page (le gras était demandé), mais c'est le seul point à surveiller si 320 px doit
    rester une cible stricte : les deux sorties sans changer le design seraient de ramener
    l'interlettre du libellé actif à 0 sous 360 px, ou de raccourcir le libellé arabe
    (`التواريخ`). Ni l'un ni l'autre n'a été appliqué — les textes et la mise en page étaient
    hors périmètre.
- Les captures avant/après ne sont pas jointes : aucun navigateur n'est disponible dans cet
  environnement (les scripts `*.cjs` / `*.mjs` du dépôt exigent un binaire Chromium, et les
  polices `next/font/google` retombent sur leurs replis faute d'accès réseau). Le rendu reste à
  valider visuellement dans l'aperçu live (`/fr/booking-test`, `/ar/booking-test`).
