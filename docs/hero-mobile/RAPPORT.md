# Hero — premier slide téléphone

## Périmètre et analyse préalable

Le composant actif est `src/components/site/hero-slider.tsx`, appelé par `HeroSection` dans `sections.tsx`. Les styles historiques sont dans `premium-v2.css`. Le breakpoint de la photo téléphone et du nouveau design est **< 640 px**, distinct du breakpoint 1024 px du menu global.

Le carousel actuel comporte **trois** slides : voiture rouge, famille, Coming soon. L'ordre, les images et le délai de **5 secondes** sont conservés : le compteur dynamique est donc **01 / 03**, pas 01 / 02. HeroUI n'est pas installé et n'a pas été ajouté.

Le plan annoncé avant modification était de conserver le picture prioritaire, d'isoler les styles téléphone/slide 1, de réutiliser les tokens rouge par rôle, et de relier les stories à l'autoplay existant avec pause au toucher et mouvement réduit.

## Implémentation

- `<picture>`, sources WebP `hero-1-mobile-750.webp` / 1080, alt traduit, `loading="eager"`, `fetchPriority="high"` et preloads media-exclusifs conservés. Aucun actif image nouveau ou retouché.
- Cadre portrait mobile en `object-cover`, pleine largeur, voiture placée dans la moitié haute ; le sol sombre se prolonge vers le bas en encre. Dégradé local sur les 60 % inférieurs, depuis `rgb(10 10 10 / .95)` vers transparent.
- Contenu aligné en bas, `padding-block-end: max(1.5rem, env(safe-area-inset-bottom))`.
- Stories : un bouton par slide, cible d'au moins 44 px, noms accessibles existants, remplissage 5 s lié à l'état de lecture, compteur issu du nombre de slides. Cette nouvelle interface est propre au premier slide ; les contrôles historiques restent sur les autres.
- Chip avec `MapPin`, phrase d'origine divisée en deux parties dans **le même h1**, prix 300 MAD en police display, séparateur et coche « Sans carte de crédit ».
- Réserver : lien `#reservation`, 56 px, rayon 16 px, flèche et fond `--color-brand` (bordeaux existant). Lien WhatsApp carré 56 px, surface blanche 12 %, label FR exact « Écrire sur WhatsApp ».
- WhatsApp reprend **exactement l'URL et le message de demande de location de la barre mobile existante** (`t.common.whatsappMsg`), numéro `212661412759`. Le WhatsApp Coming soon reste inchangé.
- Lien flotte souligné, cible 44 px ; trait et trois mentions sur une ligne en FR, traductions EN/AR ajoutées via le dictionnaire existant.
- Titre accentué : **`--color-brand-night`**, le rouge existant prévu sur photographie sombre. Employer le bordeaux d'action pour ce texte aurait dégradé son contraste. Aucun token global ni palette modifié.
- Timer existant conservé à 5 s, remplacé par un timeout gardant le temps restant pendant les pauses mobiles pour synchroniser la barre. Le comportement desktop de remise à zéro du délai après pause est conservé. Pause au toucher/pointer, swipe horizontal avec sens RTL, hover/focus et onglet caché ; autoplay désactivé en mouvement réduit.

### Deux arbitrages à valider

1. **Hauteur du cadre commun mobile : `max(100svh, 780px)`.** Cette réserve reste constante pendant la rotation pour éviter de déplacer le widget de réservation. Les images, textes, liens et styles propres aux slides 2/3 ne sont pas modifiés ; **leur cadre mobile bénéficie néanmoins de cette hauteur commune plus grande**. Le rendu desktop ne change pas. C'est le point à confirmer si « slide 2 identique » doit aussi signifier une hauteur de cadre identique à l'ancienne version.
2. **360×640 : défilement vertical nécessaire.** Compresser voiture, titre, prix et contrôles au-dessus de la barre flottante existante aurait créé des chevauchements. Le petit écran dispose d'une capture initiale et d'une capture après 180 px de défilement. Dans cette dernière, bouton, lien et mentions passent au-dessus de la barre flottante. La carte de réservation conserve son chevauchement historique de 48 px : une marge de dégagement interne au slide évite qu'elle recouvre les mentions. Ni la carte ni la barre globale n'ont été retouchées.

## Fichiers applicatifs

| Fichier | Rôle |
|---|---|
| `src/components/site/hero-slider.tsx` | Présentation mobile, stories, pause tactile et swipe, même h1 et mêmes liens historiques |
| `src/components/site/hero-mobile-first.css` | Nouveau fichier local : affichage <640 px, géométrie, dégradé, contrôles et mouvement réduit |
| `src/lib/messages.ts` | Type commun et nouvelles légendes FR/AR |
| `src/lib/messages-en.ts` | Nouvelles légendes EN |

Aucune modification du header, du widget de réservation, des actifs, des tokens globaux, du package/lockfile ou d'autres sections.

## Vérifications exécutées

| Contrôle | Résultat |
|---|---|
| `npx tsc --noEmit` | PASS après tentative de build |
| `node scripts/check-i18n-keys.mjs` | PASS, aucune clé manquante/incomplète EN/AR |
| `git diff --check` | PASS |
| `CI=1 npm run lint </dev/null` | Non validé : absence de configuration ESLint, assistant Next et sortie 1. Pas de configuration hors périmètre ajoutée. |
| `ALLOW_BUILD_WITHOUT_DB=true npm run build` | Échec environnement : `next/font`, Anton et Barlow Condensed, téléchargement Google Fonts `ECONNRESET`. |
| 360×640, 390×844, 430×932 | PASS : source/alt/chargement préservés, pas de débordement horizontal, commandes du slide 1 ≥44 px, compteur et liens corrects ; contrôle visuel des captures |
| Témoin desktop 1440×1000 | **0 pixel modifié sur 979 200 pixels du hero** ; rectangles hero/photo/titre/contenu/réservation identiques avant/après |
| Progression réelle | PASS, scale X 0,127 → 0,230 pendant la lecture |
| Pause au toucher | PASS, scale X 0,240 → 0,240 pendant 1 s ; reprise et rotation ensuite |
| Swipe tactile | PASS : navigation vers slide famille |
| Stabilité à la rotation | PASS : rectangle du hero et position du widget identiques pendant le passage 1→2, à 390 px |
| Mouvement réduit | PASS : aucun changement de slide pendant >5 s, animation stories désactivée |
| FR/EN/AR à 390×844 | PASS : aucun débordement, un h1 dans le hero, même phrase complète, prix et lien WhatsApp localisés, titre sous la zone voiture contrôlée |
| Réservation | PASS : clic vers l'ancre `#reservation` et défilement natif de l'application |
| WhatsApp | PASS : URL strictement égale à la barre mobile existante, message compris ; aucun message réellement envoyé |

### Contraste sur les fonds réellement composés

Une capture est prise avec les textes temporairement transparents **uniquement dans le test** pour échantillonner les fonds sous les zones textuelles. Mesures à 390×844, police de repli, aucun changement de style en production. Le liseré décoratif du bouton WhatsApp est exclu de la zone de mesure du glyphe.

| Texte / contrôle | Minimum mesuré |
|---|---:|
| Première phrase blanche | 19,08:1 |
| Deuxième phrase rouge | **5,24:1** |
| Prix | 19,70:1 |
| Sans carte de crédit | 19,71:1 |
| Réserver blanc sur marque | **9,50:1** |
| Glyphe WhatsApp sur surface 12 % | 14,74:1 |
| Flotte / mentions | 19,80:1 |
| Compteur | 16,75:1 |
| Chip | 6,00:1 |

Ce sont des contrôles ciblés AA, pas une certification globale du site.

## Captures et preuves

| Format | Avant | Après |
|---|---|---|
| 360×640 | [écran](before/360x640.png) · [hero](before/360x640-hero.png) | [écran initial](after/360x640.png) · [hero](after/360x640-hero.png) · [après défilement](after/360x640-scrolled.png) |
| 390×844 | [écran](before/390x844.png) · [hero](before/390x844-hero.png) | [écran](after/390x844.png) · [hero](after/390x844-hero.png) |
| 430×932 | [écran](before/430x932.png) · [hero](before/430x932-hero.png) | [écran](after/430x932.png) · [hero](after/430x932-hero.png) |
| Desktop 1440×1000 | [hero](before/1440x1000-hero.png) | [hero](after/1440x1000-hero.png) |

Compléments : [FR](after/fr-390x844.png), [EN](after/en-390x844.png), [AR](after/ar-390x844.png).

Données : `before.json`, `after.json`, `interactions.json`, `contrast.json`, `regressions.json`.
Tests : `scripts/test/hero-mobile.cjs`, `hero-mobile-interactions.cjs`, `hero-mobile-contrast.cjs`.

Outillage installé uniquement hors dépôt :

```sh
npm ci
npm install --prefix /tmp/hero-tools playwright @sparticuz/chromium pngjs
DEMO_MODE=true npm run dev -- --hostname 0.0.0.0
# Dans un autre terminal, depuis la racine :
NODE_PATH=/tmp/hero-tools/node_modules node scripts/test/hero-mobile.cjs after
NODE_PATH=/tmp/hero-tools/node_modules node scripts/test/hero-mobile-interactions.cjs
NODE_PATH=/tmp/hero-tools/node_modules node scripts/test/hero-mobile-contrast.cjs
```

Ne pas écraser les baselines avec le mode `before` depuis le code final.

## Non vérifié / validation utilisateur

- Anton/Barlow Condensed non téléchargeables dans ce sandbox : captures avec les replis existants. La phrase rouge peut occuper deux lignes supplémentaires visuellement ; confirmer la composition en production avec les vraies polices. Aucun remplacement de police global effectué.
- Validation du petit écran 360×640 avec défilement vertical, et de la hauteur commune mobile décrite plus haut.
- iOS/Safari physique, zones sûres réelles (encoche/home indicator), Android physique, lecteurs d'écran et réseau mobile réel non certifiés ; tester les cibles et focus au doigt/clavier sur appareils.
- Campagne LCP/CLS terrain non effectuée. Image LCP prioritaire conservée et stabilité géométrique à la rotation vérifiée localement, sans promesse de métriques de production.
- Relecture des nouvelles légendes arabe/anglaise recommandée. Les mentions sont compactes (10 px) pour tenir sur une ligne : à valider ergonomiquement.
- Lint et build à relancer dans un environnement configuré/autorisant les polices. Les éléments Next dev sont masqués seulement dans les captures ; header, barre mobile et bannière démo restent visibles.
