# Peugeot 208 — finition Atlantic Noir

## Périmètre et résultat

Carte seule finalisée : surface encre, rayon 28 px, bordure ivoire 8 %, ombre chaude demandée, ratio 5:4. Capsule flottante, badge, motif, bordure rouge, sol synthétique et boucle panoramique supprimés. Informations intégrées en bas, padding 20 px, titre 20/1.15 en casse normale sans point, prix existant 14/1.4, flèche horizontale ivoire sur cercle rouge de 48 px.

Un seul lien vers **la destination existante** `/vehicules/peugeot-208`, sans contrôle imbriqué ; nom accessible composé du titre et du prix visibles, image décorative. Photo jamais miroirée ; flèche inversée en arabe, chiffres occidentaux et montant isolé avec `bdi`, interlettrage arabe nul et interligne 1.6. Focus ivoire 2 px et halo rouge 4 px extérieur. Pression .98, zoom photo 1.03 / 400 ms et déplacement de flèche 4 px sur pointeur fin. IntersectionObserver à .25, apparition unique 500 ms et informations décalées de 60 ms ; mouvement réduit sans animation ni scale. Le contenu reste présent sans JS.

## Analyse de l'existant / décisions

- Next.js 15, React 19, Tailwind 4 et feuilles CSS dédiées ; FR/EN/AR, direction portée par le document.
- Le rayon 28 px était déjà correct. Les autres traitements diagnostiqués étaient encore présents.
- `peugeot-208-studio.webp` est **un collage fusionné**, pas des calques séparés. Fichier inchangé (71 280 octets), recadré en CSS sur le profil entier dans la zone supérieure. Les pointes des panneaux d'origine restent visibles : ce n'est pas une nouvelle photo showroom. Aucun fichier image retouché/regradé.
- Image `object-fit: cover` dans une zone pleine largeur de 72 % ; point focal physique 50 % / 100 % identique FR/AR. La voiture entière reste au-dessus du texte, dans les ~62 % supérieurs. L'encre remplit la zone interface ; scrim vertical indépendant de la direction.
- Les familles installées sont **Inter/Tajawal**, pas Manrope/Cairo. Réutilisation de `--font-sans` : pas de nouvelle police ni de titre condensé sur cette carte.
- La clé `selectionTitle` n'a qu'un consommateur : suppression du point dans les valeurs FR/EN, sans renommer de clé ; traduction arabe existante conservée.
- Enveloppe, fond, espacements verticaux et max-width 560 px existants conservés. La carte seule gagne 4 px de retrait interne par côté sur mobile pour atteindre le gutter 20 px. Aucun remaniement desktop de section.
- Pas de slider/pagination sur ce teaser : P2 sans objet. Le carrousel de flotte voisin n'a pas été touché.
- Aucun échantillon de logo séparément mesuré : rouge fixé à la valeur contractuelle #D91F2A. Les quatre tokens courts manquants ont été ajoutés sans écraser les palettes existantes.

## Vérifications

`before/` : dix captures de l'état du dépôt avant modification (pas de capture jointe disponible séparément). `after/` : dix captures après, FR + AR, **360×800, 390×844, 430×932, 768×1024, 1440×900**, carte centrée. Le header et la barre fixe restent présents et inchangés. Comparaison : le profil auparavant masqué par la capsule est désormais visible entièrement ; aucun texte ne couvre la carrosserie ou les roues.

`scripts/test/fleet-teaser.cjs` et `checks.json` : **PASS** sur les dix formats : document sans débordement horizontal, titre sur une ligne (donc ≤2), rayon 28 px, cercle 48 px, alt vide, destination inchangée, aucune interaction imbriquée. Navigation vérifiée en cliquant l'image, la zone d'information et via Entrée ; reduced-motion et focus-visible vérifiés. La disponibilité commerciale de la fiche cible n'est pas validée ici (base absente).

- `npx tsc --noEmit` : **PASS**.
- `node scripts/check-i18n-keys.mjs` : **PASS**, aucune clé FR→EN/AR manquante.
- `git diff --check` : **PASS**.
- `npm run lint` : **non exécutable comme validation**, le dépôt n'a pas de configuration ESLint ; Next affiche l'assistant interactif. Aucune configuration globale ajoutée.
- `ALLOW_BUILD_WITHOUT_DB=true npm run build` : **bloqué** au téléchargement Google Fonts (Anton/Barlow Condensed du layout, `ECONNRESET` vers fonts.googleapis.com, hôte non autorisé ici). Pas de contournement des garde-fous ni de modification du layout. À relancer dans la CI autorisée.
- Aperçu et captures via le **mode démo existant**, sans base ni modification des API/routes.

### Contraste et performance

Mesure WCAG sur les pixels de captures 360 FR/AR, texte masqué temporairement pour échantillonner le vrai fond photo+scrim, formule sRGB linéarisée. Minima conservateurs sur les rectangles complets :

| Élément | FR | AR |
|---|---:|---:|
| Titre ivoire | 17.83:1 | 16.18:1 |
| Prix secondaire ivoire 82 % | 11.94:1 | 11.94:1 |

Flèche ivoire sur #D91F2A : **4.51:1**. Borne analytique même sur photo blanche sous scrim encre 94 % : titre **15.92:1**, prix secondaire **10.96:1**. Détails : `contrast.json`.

Le composant Next Image génère un vrai `img`, WebP, srcset/sizes, dimensions 1122×1402, lazy + async (carte loin sous le hero). Réponse optimisée mesurée à 640w/q82 : **43 201 octets** ; original entier 71 280 octets, sous les deux budgets. Aucun nouvel asset ou dépendance de production. Zone réservée dès le HTML par aspect-ratio ; image absolue, animations opacity/transform uniquement : aucun déplacement de layout requis par la carte. **Pas de revendication de CLS nul pour toute la page**, qui contient d'autres composants animés hors périmètre ; pas de mesure terrain 4G/Android physique.

## Fichiers

- `src/components/site/fleet-teaser-card.tsx` : composant isolé et observer.
- `src/components/site/sections.tsx` : insertion de ce composant, prix commercial existant transmis sans changement.
- `src/app/selection-window.css` : styles exclusivement carte et tokens absents.
- `src/lib/messages.ts`, `src/lib/messages-en.ts` : retrait du point du nom.
- `scripts/test/fleet-teaser.cjs`, `docs/fleet-teaser/**` : preuves et rapport.

## REPORT-ONLY — non implémenté

1. **Brief image à produire** : véritable Peugeot 208 de la flotte, 3/4 avant, angle bas, centrée dans les deux tiers inférieurs, studio sombre ou crépuscule à Rabat ; haut 35 % sombre et calme ; aucun texte ni motif incrusté. Grade commun aux cartes : hautes lumières chaudes, ombres noir chaud profond, saturation −8 %, grain fin. Masters **5:4 2000×1600** et **16:9 3200×1800**. Prévoir un cadrage secondaire avec la voiture suffisamment haute pour laisser l'interface libre en bas ; une carrosserie centrée trop bas entrerait en conflit avec la zone de texte.
2. **Header** : remplacer ultérieurement motif/bord rouge/3 drapeaux par transparent sur hero, encre + blur après scroll ; sélecteur texte `FR | EN | العربية`, cibles 44 px. Chevauchement sticky à mi-scroll normal, non corrigé.
3. **Reste du site à auditer** : `navbar.tsx` / `mobile-nav.css` (zellige, liseré rouge), `mobile-booking-bar.tsx` / `premium.css` (même motif/liseré), `premium-v2.css` `.booking-card` (étoile et cadre rouge). Titres condensés encore configurés globalement dans `globals.css`/layout, hero uppercase dans `.hero-slider__title`, titres des cartes de `fleet-focus.css` et `car-of-month.css`. Ces éléments n'ont pas été restylés.
