# Section famille — intégration à la page

## Avant → après

**Avant :** carte noire en retrait, rayon 28 px, bordure et ombre ; image voilée, textes blancs/dorés, prix display 44 px, bouton blanc, offre dans une pastille.

**Après :** section plate bord à bord sur le gris **#efefef déjà utilisé par le Showroom**. Conteneur transparent, sans bordure, ombre ni rayon. Photo naturelle pleine largeur, sans scrim, filtre ou coins arrondis ; texte **hors image**, sur le fond de page. Sur mobile, ratio configurable `--family-photo-ratio: 4 / 5`, point focal physique 54 % / 50 %. À 768 px, photo 3:2 au-dessus du texte ; à partir de 1024 px, photo et texte côte à côte, ordre adapté automatiquement au RTL, photo jamais miroirée.

Le contenu conserve une gouttière de lecture normale, mais aucune marge latérale n'isole un bloc de la page. La transition avec la route existante est conservée ; le fond rejoint celui du Showroom sans rupture. Les autres sections restent inchangées.

- Eyebrow et trait rouges ; aucun doré visible dans cette section.
- Titre sombre : **même `--font-display`, taille, graisse et interligne qu'avant** ; ombre de texte retirée.
- Sous-titre sombre atténué.
- Prix discret 14 px, une ligne, montant gras, chiffres tabulaires ; isolation `bdi` du montant pour l'arabe.
- Offre intacte, texte normal entre deux filets de 1 px ; pourcentage rouge.
- CTA : composant partagé **`Button asChild variant="primary"`** avec le même `Link` `/vehicules`, rayon partagé **12 px**, hauteur 52 px, pleine largeur mobile. Le primaire global est actuellement encre, pas rouge : surcharge **locale seulement** avec les tokens de marque existants, sans changer le bouton des autres sections.

## Pourquoi le titre paraît doublé

Il n'y a qu'un H2. Il contient le **titre complet masqué visuellement** pour les technologies d'assistance et les **mots animés `aria-hidden="true"`** pour l'affichage. Ce mécanisme est conservé : les lecteurs d'écran ne lisent le titre qu'une fois et l'arabe n'est jamais découpé en lettres. Les tests trouvent exactement un heading portant le nom attendu dans les 18 cas FR/AR/EN.

## Contenu, image et mouvement

Aucun texte commercial, tarif, lien ou traduction existante modifié/supprimé. Une seule nouvelle clé, **`home.familyPhotoAlt`**, fournit l'alt demandé en FR/AR/EN. Le même `<img>` WebP et les mêmes fichiers restent utilisés : dimensions, lazy et async conservés ; `sizes` reflète maintenant 100vw sous 1024 px et environ 52vw en deux colonnes.

Apparitions conservées : observer unique, fondu, photo qui se pose, titre mot par mot et cascade du contenu ; secours CSS 2,2 s et affichage sans JS. L'ancien zoom/parallaxe de défilement a été retiré pour ne pas rogner davantage les visages dans le nouveau portrait 4:5. Le léger zoom **d'entrée** reste présent. En mouvement réduit : pas de déplacement, fondu de 400 ms conservé.

## Couleurs / contraste WCAG

Valeurs relevées dans les styles réellement calculés du navigateur. Le texte n'est plus sur une photo : son fond est un aplat uniforme, donc les rapports s'appliquent à toutes ses lignes.

| Usage | Token / valeur existante | Contraste |
|---|---|---:|
| Titre, prix, offre | `--color-foreground` #171717 sur #efefef | **15,59:1** |
| Sous-titre | `--color-foreground-faint` #625e68 sur #efefef | **5,50:1** |
| Eyebrow, pourcentage | `--color-brand` #8B1224 sur #efefef | **8,26:1** |
| Texte CTA | `--color-primary-foreground` #fff sur `--color-brand` | **9,50:1** |

Survol/pression : `--color-red-deep` ; filets : `--color-border-strong`. Le gris secondaire habituel `--color-foreground-soft` n'a pas été retenu : il n'offre pas 4,5:1 sur ce fond gris. Aucune modification de palette ou de composant partagé.

## Tests et captures

**36 captures avant/après**, FR + AR + EN, à **375, 390, 430, 768, 1024, 1440 px** : `before/` et `after/`. Le chrome fixe et le badge Next de développement sont masqués **uniquement dans les captures de section**, pas dans le site, pour ne pas recouvrir le contenu.

Exemples : [avant FR 390](before/fr-390.png) · [après FR 390](after/fr-390.png) · [après AR 390](after/ar-390.png) · [desktop FR](after/fr-1440.png) · [desktop AR](after/ar-1440.png).

**PASS** (`checks.json`) : 18 layouts sans débordement horizontal ; photo bord à bord, conteneur sans rayon/bordure/ombre/fond opaque, absence de scrim, ratio mobile 4:5, texte sous l'image, prix sur une ligne, bouton partagé 12 px et 52 px, offre sans bordures latérales, contrastes AA, titre accessible unique. Navigation vers la flotte par **Entrée** vérifiée pour les trois langues ; version sans JS FR et mouvement réduit AR vérifiés.

**Stabilité isolée** (`stability.json`) : FR/AR/EN à 390 et 1440 px, après stabilisation de la page et des polices : aucun layout-shift pendant la séquence et géométrie identique avant/après. Réservation de la photo également vérifiée avec source absente puis chargée : largeur/hauteur inchangées. Cela ne constitue **pas une mesure du CLS global de toute la page au premier chargement ni une garantie terrain**.

- `npx tsc --noEmit` : **PASS** ; aucun script typecheck n'existe dans package.json.
- `node scripts/check-i18n-keys.mjs` : **PASS**.
- `git diff --check` : **PASS**.
- `npm run lint` : **non vérifiable**, ESLint non configuré ; la commande ouvre l'assistant Next. Pas de configuration globale ajoutée.
- `ALLOW_BUILD_WITHOUT_DB=true npm run build` : **échec environnemental**, téléchargements Anton / Barlow Condensed bloqués vers `fonts.googleapis.com` (`ECONNRESET`). Le drapeau DB est l'échappatoire déjà prévue par le dépôt ; aucune fiche factice n'est ajoutée au build.

## Fichiers modifiés

- `src/components/site/family-journeys.tsx` : présentations du prix/offre, Button, alt ; titre accessible et contenu préservés.
- `src/components/site/family-journeys.css` : mise en page plate, photo et styles locaux.
- `src/lib/messages.ts`, `src/lib/messages-en.ts` : **ajout d'alt uniquement**, aucune valeur existante changée.
- `scripts/test/family-flat*.cjs`, `docs/family-flat/**` : tests, captures et rapport.

Aucune dépendance ajoutée. Aucun changement dans le Peugeot, les atouts, le Showroom, le header, la barre fixe, les routes, les API ou la logique métier.

## Non vérifié / actions manuelles restantes

1. Relancer le build en CI avec accès aux polices Google et à la base ; les captures peuvent utiliser les fontes de repli prévues par Next pour les familles Google indisponibles ici.
2. Exécuter le lint après configuration ESLint par le mainteneur, hors de cette retouche locale.
3. QA finale sur appareil Android/4G et lecteur d'écran réel ; tests actuels Chromium headless DPR1, aperçu en mode démo existant faute de base. Vérification sémantique automatisée, pas certification d'accessibilité complète ni mesure terrain de CLS.

Reproduction après démarrage du serveur local (outils de test installés séparément) :
```sh
PLAYWRIGHT_MODULE=/path/playwright PNGJS_MODULE=/path/pngjs CHROMIUM=/path/chromium node scripts/test/family-flat.cjs
PLAYWRIGHT_MODULE=/path/playwright CHROMIUM=/path/chromium node scripts/test/family-flat-stability.cjs
```
