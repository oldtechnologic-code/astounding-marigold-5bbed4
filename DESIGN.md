# DESIGN.md — Le système visuel ACTUEL du « Centre de pilotage »

> **Mise à jour du 1er janvier 2027 : palette « Grenat et encre ».** Les mesures ci-dessous datent
> d'avant les couches Aurora. Règles en vigueur, dans `src/app/aurora-theme.css` :
>
> - **grenat** (`--aurora-brand`) : le logo et l'action principale de la page ;
> - **encre** (`--aurora-link`, `--aurora-solid`, `--hero-*`) : bandeau, liens, sélection ;
> - **bleu acier** (`--aurora-series`) : les données, dont les véhicules loués ;
> - **vert, ambre, rouge** (`--status-*`) : uniquement un statut ;
> - **fond clair** : `#F2F3F4`, le même que `bg-ck-bg` (PR #769) ;
> - **polices** : Manrope pour lire, JetBrains Mono pour plaques et références, IBM Plex Sans Arabic en arabe ;
> - **cartes** : fond uni, rayon 12 px, bordure 1 px. Les quatre indicateurs ont la même anatomie.
>
> Les couples texte / fond sont vérifiés par `tests/aurora-palette.test.ts`.

**Objet.** Consigner le système visuel **tel qu'il existe aujourd'hui**, mesuré sur le code réel —
avant d'en proposer la moindre évolution. Ce document est **descriptif**, pas prescriptif : il
enregistre, il ne redessine pas.

- **Base mesurée :** `main` @ `501d97dcaed3c3cdc89e143fc629904c4df4e70c`.
- **Méthode :** analyse programmatique de `src/app/*.css` (16 651 lignes, 24 fichiers) et de
  `src/app/tokens.css` (2 465 lignes, **683 déclarations `--ds-*`**), plus extraction DOM réelle.
- **Règle de lecture :** toute affirmation est mesurée. Ce qui n'est pas mesuré est marqué
  **NON MESURÉ** plutôt qu'estimé.

> **Verrou Brand DNA.** Direction artistique conservée : look premium, bandeau héro, codage
> couleur par bloc, **identité actuelles (grenat + vert sombre showroom)**. Raffiner et
> systématiser, pas remplacer. Tout changement de palette = proposition avant/après soumise à
> validation.

---

## 1. Modèle de thèmes — cinq couches réelles

Les jetons de rôle sont redéclarés par couche de portée dans `tokens.css`. La bascule se fait par
classe/attribut sur `<html>` ou `:root` : `.dark`, `html.midnight`, `:root.vivid`, `:root.signature`.

| Rôle | **PLEIN JOUR** (`:root` L347) | **dark** (`.dark` L556) | **midnight/showroom** (`html.midnight` L1872) | **vivid** (L1993) |
|---|---|---|---|---|
| `--ds-canvas` | `#FFFFFF` | `#0C0E12` | `var(--showroom-pearl)` | `var(--bg-page)` |
| `--ds-surface` | `#FFFFFF` | `#14181F` | `var(--showroom-white)` | `var(--surface)` |
| `--ds-ink` | `#101828` | `#F2F4F7` | `#172033` | `var(--text)` |
| `--ds-brand` | `var(--ds-brand-600)` | `#C22E42` | `var(--showroom-lime-ink)` | — |
| `--ds-line` | `#E8EAED` | `rgb(255 255 255 / 0.08)` | `var(--showroom-silver)` | `var(--border)` |
| `--ds-muted` | `#475467` | `#98A2B3` | `#626d80` | `var(--text-secondary)` |
| `--ds-subtle` | `#667085` | `#8A95A5` | `var(--ds-muted)` | `var(--text-secondary)` |

Le grenat primitif : `--ds-brand-600: oklch(0.4249 0.1491 19.48)` ≈ **#8E1B2B**.
Le vert sombre showroom : lime `--showroom-lime-ink` sur `#111318` / `#142932` / `#17231e`
(confirmé dans le CSS déployé).

> **Constat.** Les couches `vivid` et `midnight` **délèguent** à des primitives propres
> (`--bg-page`, `--surface`, `--showroom-*`) au lieu de redéclarer des littéraux. C'est le bon
> modèle ; toutes les couches ne le suivent pas.

---

## 2. Échelle typographique — 16 jetons, valeurs exactes

Densité assumée : **base 14 px**. C'est un système compact de type SaaS B2B, pas une échelle
marketing.

| Jeton | Valeur | px | Interligne |
|---|---|---|---|
| `--ds-text-xs` | `0.75rem` | 12 | 1.33 |
| `--ds-text-sm` | `0.8125rem` | 13 | 1.38 |
| `--ds-text-base` | `0.875rem` | **14** | 1.5 |
| `--ds-text-md` | `1rem` | 16 | 1.5 |
| `--ds-text-lg` | `1.25rem` | 20 | 1.4 |
| `--ds-text-xl` | `1.5rem` | 24 | 1.33 |
| `--ds-text-kpi` | `2rem` | 32 | 1.125 |
| `--ds-text-hero` | `2.75rem` | 44 | 1.09 |

Chaque taille possède son jeton d'interligne (`--ds-text-*-lh`) : l'interligne n'est jamais laissé
au navigateur. `--ds-tracking-display: -0.02em`, `--ds-tracking-tight: -0.01em`.

**Graisses :** `--ds-fw-regular 400`, `--ds-fw-medium 500`, `--ds-fw-semibold 600`, `--ds-fw-bold 700`.

**Polices :** `--ds-font-display` ← `--type-font-heading` ; `--ds-font-ui` ← `--type-font-ui` ;
`--ds-font-arabic` ← `--type-font-arabic` (**l'arabe a sa propre famille — le RTL est réel**) ;
`--ds-font-mono` ← `--type-font-id`.

> Une échelle à 8 crans avec des valeurs comme 13 px et 12 px est le signe d'un système **déjà
> affiné**, pas d'un système à refaire. PR #722 (fusionnée) a supprimé les tailles hors échelle qui
> subsistaient dans les composants.

---

## 3. Rayons — 3 jetons sémantiques

| Jeton | Valeur |
|---|---|
| `--ds-radius-card` | `var(--radius-card)` = **19 px** |
| `--ds-radius-control` | `var(--radius-control)` = **13 px** |
| `--ds-radius-pill` | `999 px` |

Trois crans seulement, volontairement : carte / contrôle / pastille. **19 px et 13 px ne sont pas
des valeurs « rondes »** — c'est une signature géométrique assumée, à préserver (elle n'est pas un
défaut d'arrondi).

---

## 4. Espacement et rythme

| Jeton | Valeur |
|---|---|
| `--ds-gap-section` | `24px` |
| `--ds-pad-card` | `20px` |
| `--ds-touch-min` | `44px` (cible tactile minimale) |

> **NON MESURÉ / incomplet.** Il n'existe **pas** d'échelle d'espacement complète (`--ds-space-1…n`) :
> seuls deux jetons de rythme sont définis. **5 295 valeurs `px` codées en dur** subsistent dans les
> feuilles (voir §11). C'est la lacune la plus lourde du système, et le principal levier de
> systématisation — sans toucher un seul chiffre affiché.

---

## 5. Élévation et ombres

| Jeton | Valeur |
|---|---|
| `--ds-elev-1`, `--ds-elev-2` | `none` |
| `--ds-elev-3` | `0 18px 40px -18px rgb(0 0 0 / 0.7), 0 2px 8px -2px rgb(0 0 0 / 0.4)` |
| `--ds-shadow-rest` | `var(--shadow-card)` = `0 1px 2px rgb(15 18 32 / .05), 0 12px 28px rgb(15 18 32 / .07)` |
| `--ds-shadow-hover` | `inset 0 1px 0 var(--ds-surface), 0 2px 5px rgb(23 32 51 / .06), 0 15px 30px -15px rgb(23 32 51 / .25)` |
| `--ds-shadow-tab` | `0 1px 3px rgb(23 32 51 / .10)` |

**Constat net :** l'élévation 1 et 2 valent `none`. Le système est **plat par défaut** — la
hiérarchie passe par la bordure, la surface et la typographie, pas par l'ombre. Une refonte
« premium » qui empile des ombres irait **contre** la direction existante. `--ds-shadow-hover`
compose un liseré interne (`inset`) : signature à conserver.

---

## 6. Mouvement

| Jeton | Valeur |
|---|---|
| `--ds-dur-1` | `200ms` |
| `--ds-dur-2` | `220ms` |
| `--ds-dur-3` | `250ms` |

Bande étroite **200–250 ms** : rapide, nerveux, pas démonstratif. Des jetons d'*easing* existent
en complément.

**Accessibilité du mouvement — bien couverte :** `prefers-reduced-motion` est traité dans
**20 feuilles CSS** et **7 fichiers TSX** (dont `count-up.tsx`, les shells et `cockpit-dashboard.tsx`).
À préserver intégralement lors de toute animation ajoutée.

---

## 7. Couleurs sémantiques et statuts

Rôles sombres mesurés : `--ds-success #7AD8A9`, `--ds-warning #F7C77A`, `--ds-danger #FDA29B`,
`--ds-info #53B1FD`, `--ds-muted #98A2B3`, `--ds-line rgb(255 255 255 / 0.08)`.

Tons métier exposés par le contrat de données (`Tone`) : `neutral | info | success | warning |
danger | brand` — et les tranches de flotte portent leur ton
(`rented: info`, `reserved: brand`, `available: success`, `maintenance: warning`, `out: danger`).

**Rapports de contraste : NON MESURÉ dans ce document.** Ils relèvent de l'audit (P1.3) et seront
calculés sur les valeurs réelles, paire par paire, jamais estimés à l'œil.

---

## 8. Points de rupture réellement utilisés — fragmentés

16 largeurs distinctes apparaissent dans les `@media` :

`600` ×18 · `739` ×13 · `640` ×13 · `767` ×11 · `1024` ×11 · `639` ×9 · `1023` ×6 · `700` ×6 ·
`420` ×6 · `1023.98` ×6 · `360` ×6 · `480` ×5 · `380` ×4 · `1150` ×4 · `900` ×3 · `767.98` ×2

**Constat.** Trois quasi-doublons cohabitent — `639`/`640`, `767`/`767.98`, `1023`/`1023.98`/`1024` —
et `739 px` n'appartient à aucune série connue. Il n'y a **pas** de jeu de points de rupture
canonique. C'est un défaut systémique réel, **entièrement dans la couche présentation** : le
consolider ne change ni un chiffre ni une règle métier.

---

## 9. Primitives `.ck-*` et dette des alias `--ck-*`

- Classes primitives `.ck-*` : **23 définies dans `tokens.css`**, puis réutilisées ailleurs
  (`cards.css` 3, `cockpit-elevation.css` 3, `command-shell.css` 2, `dispatch.css` 1,
  `globals.css` 1, `pilot.css` 1).
- **Alias hérités `--ck-*` : 170 déclarations** contre 683 en `--ds-*`. Deux générations de
  nommage coexistent.

> **Constat.** Les `--ck-*` sont les précurseurs de `--ds-*`. Ils restent nécessaires tant que des
> composants les lisent. **Aucun retrait n'est proposé ici** : c'est un chantier de dette, pas une
> décision de refonte, et le supprimer trop tôt casserait le rendu.

---

## 10. Où le système n'est PAS appliqué (mesuré, honnête)

Total sur l'ensemble du CSS : **5 295 `px` codés en dur · 2 464 littéraux hexadécimaux ·
192 `!important`**.

| Fichier | `--ds-*` | px en dur | `#hex` | `!important` |
|---|---|---|---|---|
| `workspace.css` | **1** | **915** | 140 | 4 |
| `command-operations.css` | 9 | 541 | 22 | 0 |
| `cockpit-elevation.css` | 8 | 526 | 77 | 3 |
| `dispatch.css` | 13 | 465 | 0 | 0 |
| `pilot.css` | **0** | 299 | 58 | **36** |
| `operational-panels.css` | **0** | 260 | 145 | 0 |
| `command-shell.css` | 3 | 241 | 85 | 1 |
| `rebirth-dashboard.css` | **0** | 235 | 61 | 4 |
| `globals.css` | 0 | 181 | 83 | **132** |
| `section-palettes.css` | **0** | 8 | **376** | 0 |
| `signature-atelier.css` | 62 | 65 | 338 | 0 |
| `forest-hero.css` | **0** | 132 | 14 | 3 |
| `hero-showroom.css` | **0** | 150 | 15 | 0 |
| `login.css` | **0** | 131 | 34 | 0 |

Trois profils de dette se dégagent, et ils n'appellent pas le même traitement :

1. **Feuilles sans aucun jeton** (`workspace.css`, `pilot.css`, `section-palettes.css`,
   `operational-panels.css`, `rebirth-dashboard.css`, `forest-hero.css`, `hero-showroom.css`,
   `login.css`) — elles fonctionnent en circuit fermé. `section-palettes.css` contient
   **376 hex pour 0 jeton** : c'est là que vivent des palettes non gouvernées.
2. **Sur-utilisation de `!important`** (`globals.css` 132, `pilot.css` 36) — signe de luttes de
   spécificité, pas de choix de conception.
3. **`tokens.css` lui-même** : 205 px et 638 hex — **attendu**, ce fichier *définit* les
   primitives en valeurs littérales. Ce n'est pas une dette.

> **Nuance essentielle.** Un `px` codé en dur dans une feuille qui **fait partie** du système
> (positionnement, épaisseurs de bordure de 1 px, tailles de point de graphique) n'est pas
> forcément une erreur. Le comptage ci-dessus est un **indicateur**, une piste de travail — pas un
> verdict. Chaque cas sera jugé au cas par cas, sans jamais modifier une valeur affichée.

---

## 11. Ce que la refonte doit préserver

1. Les **cinq couches de thème** et la bascule clair/sombre : les deux thèmes restent de premier ordre.
2. La **densité** : base 14 px, `sm` 13 px, `xs` 12 px. Ne pas « aérer » en agrandissant.
3. Le caractère **plat par défaut** (`elev-1/2 = none`) et la hiérarchie par bordure/typographie.
4. Les rayons **19 px / 13 px / 999 px** — signature, pas accident.
5. La bande de mouvement **200–250 ms** et **toutes** les protections `prefers-reduced-motion`.
6. Le **bilingue FR/AR** et la famille arabe dédiée : rien ne casse en RTL.
7. Le **grenat** `#8E1B2B`/`#C22E42` et le **vert sombre showroom** — les deux identités vivent
   aujourd'hui ; laquelle mettre au premier plan se décide en proposition avant/après, pas ici.
8. Aucun jeton, aucune classe, aucune feuille n'est supprimé sans validation explicite.

---

## 12. Ce que ce document n'est pas

- **Pas** une proposition de refonte (voir `design-system/MASTER.md`).
- **Pas** une liste d'améliorations (voir `REDESIGN_IDEAS.md`).
- **Pas** une autorisation de supprimer les alias `--ck-*` ou les feuilles non gouvernées.
- **Pas** une mesure de contraste ni un audit d'accessibilité — c'est la tâche P1.3.
