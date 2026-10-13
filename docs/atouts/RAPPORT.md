# Section « Atouts » — vérification visuelle

Nouvelle section d'accueil **« Des atouts qui font la différence »** insérée
juste après « Réservez en 3 étapes » (`ProcessSection`) et avant les
témoignages. Trois cartes-liens (photo flotte / rouge réservation / blanche
WhatsApp), esprit « smart features ».

## Fichiers modifiés

- `src/lib/messages.ts` — clés `atouts.*` FR + AR (dictionnaire typé `Dictionary`)
- `src/components/site/sections.tsx` — composant `AtoutsSection` (+ flèche SVG inline)
- `src/app/page.tsx` — insertion `<AtoutsSection agency={agency} />` après `<ProcessSection />`
- `src/app/globals.css` — styles `.atouts-*` (fin de fichier, hors couche, préfixés)
- `public/images/atouts-flotte-208-{1200,640}.webp` — photo de flotte Peugeot 208
  (recadrée depuis `peugeot-208-2026.webp`, 1200 px / 76 Ko et 640 px / 37 Ko, < 200 Ko)
- `scripts/atouts-screenshots.cjs`, `scripts/atouts-interactions.cjs` — outillage de capture

## Mesures (navigateur, getComputedStyle)

| Critère | Attendu | Mesuré |
| --- | --- | --- |
| Hauteur cartes mobile (375 px) | min-height 240 | 240 / 240 / 240 px, même hauteur |
| Hauteur cartes desktop (1440 px) | min-height 264 | 264 / 264 / 264 px, même ligne |
| Grille ≥ 900 px | 1.6fr 1fr 1fr | oui (476 / 298 / 298 px) ; gap 16 px |
| Gap mobile | 12 px | 12 px |
| Rayon cartes / pastille / carré | 16 / 10 / 10 px | 16 / 10 / 10 px |
| Pastille + carré flèche | 44 px | 44 × 44 px |
| Hover carte | translateY(-3px), 200 ms ease-out | `matrix(1,0,0,1,0,-3)`, 0.2 s |
| Hover flèche | +2 px haut-droite | `matrix(1,0,0,1,2,-2)` |
| :focus-visible | or 2 px, offset 3 px | rgb(201,162,75) `solid 2px`, offset 3 px |
| prefers-reduced-motion | aucune animation | transform: none, reveal visible |
| Overflow horizontal | aucun | 0 px |
| Erreurs console | aucune | 0 (hors avis CSP report-only préexistant) |
| CLS mobile | non dégradé | 0.0006 |
| Contraste légende photo | ≥ 4.5:1 | blanc sur scrim rgba(0,0,0,.65) : fond mesuré ≈ #18180A → ratio > 14 |

## Vérifications manuelles sur captures

- FR/AR 375, 768, 1440 px : aucune coupure de texte, grille RTL inversée
  (photo à droite), textes alignés à droite, flèches ↗ → ↖ en RTL, bouton
  de la carte blanche en bas à gauche en RTL.
- Carte 1 : légende blanche lisible sur dégradé noir ; `srcset`, `sizes`,
  `loading="lazy"`, `width`/`height` définis ; lien `/vehicules`.
- Carte 2 : lien `#reservation` ; carte 3 : lien `https://wa.me/…` (numéro
  du site).
- Aucune affirmation nouvelle : « Dès 300 MAD / jour », « sans carte de
  crédit », « annulation gratuite 24 h », « WhatsApp 7j/7 » existent déjà
  (héros `sliderSub`, bandeau de réassurance).
- Pas de bandeau de logos de marques.

Note sandbox : Google Fonts inaccessible ici, les captures utilisent la
fonte de repli ; la cascade Barlow Condensed/Tajawal s'applique en production.

## Captures

- `before/` — raccord Process → Témoignages sans la section
- `after/`  — la section, 375/768/1440 px en FR et AR
- `console-errors.json` — journal des erreurs console (vide)
