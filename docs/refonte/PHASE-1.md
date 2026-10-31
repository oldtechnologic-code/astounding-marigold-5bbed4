# Phase 1 — Système de design, en-tête, pied de page

Branche : `arena/1768b3fa-astounding-marigold-5bbed4`
Captures : `docs/refonte/phase-1/`

---

## 1. Décisions prises (suite à la phase 0)

| Question de la phase 0 | Décision appliquée |
| --- | --- |
| « Tarifs et conditions » | **Page `/tarifs` créée**, alimentée par les tarifs réels des catégories et les conditions réellement appliquées |
| `/a-propos` | Fusion dans « Agence et contact » — **redirection 301 en phase 4**, quand la page fusionnée portera le contenu de l'agence (aucune perte entre-temps) |
| `selection-seltos.webp` | Éditorial uniquement, avec la mention « photos non contractuelles » (déjà en place sur `/tarifs`) |
| Photos véhicules | Emplacements sobres en attendant ; aucune image inventée |
| Avis | Section masquée tant qu'aucun profil vérifié n'est fourni |
| Analytics | Vercel Analytics + Speed Insights sont déjà installés ; les événements CTA seront émis en phase 2 |

---

## 2. Tokens — une seule palette

`src/app/globals.css` (primitives + thème Tailwind) et `src/app/tokens.css`
(`--ds-*`) portent désormais l'identité demandée, partout à la fois.

| Rôle | Avant | Après |
| --- | --- | --- |
| Encre | `#17191B` | **`#0A0B0D`** |
| Fond clair | `#F7F6F3` (crème) | **`#F7F7F6`** |
| Surfaces (cartes, champs) | `#FFFFFF` | **`#FBFBFA`** |
| Séparateurs | `#DEDEDE` | **`#E4E4E2`** |
| Texte sur encre | `#FFFFFF` | **`#F2F2F0`** |
| Texte secondaire | `ink / 62 %` | **`#5B5D61`** |
| Doré | `#B7A17D` | **`#B9A27A`** |
| Rouge | `#D92332` | **`#D4202F`** |

Trois points techniques :

1. **Plus de blanc pur.** `--color-white` du thème Tailwind pointe sur `#FBFBFA` :
   tous les utilitaires `bg-white` basculent d'un coup, et `text-white` sur
   l'encre passe de 19,2:1 à 18,4:1 — invisible à l'œil, toujours AAA.
2. **Plus de crème.** La variante `[data-warm="cream"]` est neutralisée (elle ne
   casse rien, elle ne teinte plus).
3. **En-tête plus fin** : `--header-h` passe de 80/72 px à 60/64 px, ce qui
   remonte d'autant le premier contenu de toutes les pages (une seule variable).

### Contrastes mesurés

| Paire | Ratio |
| --- | --- |
| Texte principal sur encre | 17,6:1 |
| Lien de navigation (58 % sur encre) | 6,2:1 |
| Lien de pied de page (76 % sur encre) | 10,2:1 |
| Texte secondaire `#5B5D61` sur papier | 6,2:1 |
| Doré sur encre | 8,0:1 |
| Blanc sur rouge `#D4202F` | 5,2:1 |

Toutes les paires passent AA, la plupart AAA.

---

## 3. En-tête

`src/components/site/site-header.tsx` + `src/app/site-chrome.css` (préfixes
`ahd-` / `aft-`, aucun conflit avec les feuilles historiques).

- **60 px mobile / 64 px desktop**, transparent sur la photo, encre pleine dès
  8 px de défilement (et toujours pleine hors accueil).
- **Gauche** : logo officiel, seul traitement de marque.
- **Centre (desktop)** : Flotte · Tarifs · Services · Agence — l'entrée courante
  est soulignée d'un filet doré de 1 px.
- **Droite** : FR · AR · EN en texte (pas de drapeaux : un drapeau ne désigne pas
  une langue), le numéro cliquable, puis « Réserver » et « Menu ».
- Sur la photo, le bouton « Réserver » du bandeau est **contourné** pour laisser
  le rouge au bouton principal du hero ; il devient rouge une fois la barre
  opaque.
- **Téléphone** : logo, Appeler, WhatsApp, Menu — WhatsApp et le téléphone ne
  sont jamais à plus d'un geste.

### Menu plein écran

- Cinq entrées — Flotte · Tarifs · Services · Agence · Contact — en serif
  d'affichage (Amiri en arabe), 44 px sur desktop, 28–44 px sur téléphone.
- Colonne de contact : téléphone, WhatsApp, adresse de l'agence, langues.
- Ouverture en fondu 300 ms, entrées décalées de 45 ms, `transform` + `opacity`
  uniquement.
- `Échap` ferme, le focus revient au bouton ; piège de focus dans le panneau ;
  défilement du corps verrouillé ; `aria-expanded`, `aria-controls`,
  `role="dialog"`, `aria-modal`.
- Sous `prefers-reduced-motion: reduce`, aucune transition.

---

## 4. Pied de page

- Encre, filet de 1 px, trois colonnes de liens (Explorer · Agence ·
  Informations légales) + bloc marque avec Réserver, WhatsApp et téléphone.
- Dernière ligne : © année + agence, ICE réel, langues.
- Aucun dégradé, aucune ombre, aucune icône décorative.

---

## 5. Page `/tarifs`

Créée parce que le menu y renvoie déjà et qu'elle n'existait pas.

- **Grille tarifaire** : une ligne par catégorie réelle de la base
  (`basePriceDay`, TTC), plus la remise longue durée calculée par le serveur
  (`discountedDailyRate`, −10 %) — aucune valeur écrite à la main.
- **Conditions** : documents, âge minimum, caution, kilométrage, annulation,
  livraison — reprises des règles déjà publiées par l'agence.
- Mention « Photos non contractuelles » et CTA Réserver / WhatsApp.
- FR / AR / EN dans les trois dictionnaires ; RTL vérifié.

---

## 6. Ménage

- `navbar.tsx`, `footer.tsx` et `footer.css` supprimés : plus aucun composant ne
  les utilisait après le remplacement.
- `mobile-nav.css` conservé : `mobile-booking-bar.tsx` utilise encore
  `.arc-nav__zellige`.

---

## 7. Vérifications

| Contrôle | Résultat |
| --- | --- |
| `npx tsc --noEmit` | propre |
| Captures 390 / 1440, FR et AR | `docs/refonte/phase-1/` |
| Menu clavier (Échap, focus, ordre) | OK |
| Contrastes | ≥ 5,2:1 partout (voir § 2) |
| RTL | en-tête, menu, tarifs, pied de page vérifiés |

## 8. Reste à faire (phases suivantes)

- Les pages historiques (flotte, fiche, réservation, services, contact) gardent
  leurs cartes blanches et leurs pilules : elles sont reprises en phases 3–5.
- L'ancien accueil (16 blocs) est intact : phase 2.
- Redirection `/a-propos` → `/contact` : phase 4.
