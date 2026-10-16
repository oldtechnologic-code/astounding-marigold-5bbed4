# Famille : fond blanc — 16 octobre 2026

## Modification minimale

**Un seul fichier applicatif modifié :** `src/components/site/family-journeys.css`.

```diff
 .family-journeys {
-  background: #efefef;
+  background: var(--color-background);
 }
```

Le conteneur gris lui-même est corrigé, sans calque blanc ajouté. `--color-background` est le token existant utilisé par `bg-background` dans Voiture du mois ; égalité des couleurs calculées vérifiée dans le navigateur. Un commentaire du CTA mentionnant l'ancien fond gris a aussi été actualisé, sans changement de comportement.

Photo, cadrage, textes, h2 d'introduction, h3 famille, bouton, offre, espacements, RTL, animations et autres sections sont inchangés. Le DOM complet du bloc et les rectangles de la photo, du panneau texte, des titres, du bouton, de l'offre et de Showroom ont été comparés avant/après : identiques aux 18 configurations.

### Bouton, filets et contrastes

- Bouton blanc à bordure encre conservé ; hover et active encre/blanc, focus visible marque 2 px vérifiés dans les 18 configurations.
- Deux filets décoratifs de l'offre conservés : ils utilisent déjà **`--color-border-strong`**, le token de bordure du site (`#cbd5e1`). Ils restent visibles sur blanc : contrôle visuel de captures représentatives et vérification de pixels peints pour les deux filets sur les 18 configurations. Aucun assombrissement arbitraire ajouté.
- Contrastes texte sur blanc : sous-titre **6,32:1**, prix/offre **17,93:1**, accent « -10 % » **9,50:1**, bouton normal et inversé environ **19,80:1**. Tous dépassent 4,5:1. Anneau de focus également vérifié au-dessus de 3:1.
- Marges du panneau et fond effectif de ses descendants vérifiés blancs, plus échantillonnage des pixels des marges jusqu'à Showroom. Les deux pixels de bord des zones sont exclus de cet échantillonnage pour éviter de compter l'anticrénelage de la photo ; le fond des conteneurs est contrôlé séparément.
- Showroom reste gris `#efefef`, sans nouvelle bordure ni ombre à la jonction.

## Espacement à signaler — non modifié

L'espace existant est nettement plus important sur grand écran : à 1440 px, fin du filet inférieur de l'offre → début du conteneur Showroom ≈ **139 px en FR / 171 px en EN et AR** ; jusqu'au début du bloc d'en-tête Showroom ≈ **235 / 267 px**. Sur mobile : **48 px** jusqu'au conteneur et **104 px** jusqu'au bloc d'en-tête. Ces distances préexistantes, liées notamment au centrage vertical du texte à côté de la photo et au padding Showroom, n'ont pas été modifiées.

## Tests et résultats

| Contrôle | Résultat |
|---|---|
| `npx tsc --noEmit` | PASS, avant et après tentative de build |
| `git diff --check` | PASS |
| `CI=1 npm run lint </dev/null` | Non validé : ESLint non configuré ; Next ouvre son assistant, sortie 1. Pas d'ajout de configuration hors périmètre. |
| `ALLOW_BUILD_WITHOUT_DB=true npm run build` | Échec : Google Fonts Anton / Barlow Condensed non téléchargeables (`fonts.googleapis.com`, `ECONNRESET`). |
| FR/EN/AR × 375, 390, 430, 768, 1024, 1440 px | **18/18 PASS**, 36 captures avant/après |
| Fond identique VDM, marges sans bande grise, filets peints, textes AA | PASS sur les 18 configurations |
| Bouton normal / hover / focus visible / active | PASS sur les 18 configurations |
| DOM et géométrie avant/après | Identiques, y compris cadrage photo et position relative de Showroom |

Preuves : `before.json`, `after.json`, dossiers `before/` et `after/`. Test reproductible : `scripts/test/family-white.cjs` (outillage externe uniquement, aucune dépendance applicative ajoutée).

```sh
npm ci
npm install --prefix /tmp/family-white-tools playwright @sparticuz/chromium pngjs
DEMO_MODE=true npm run dev -- --hostname 0.0.0.0
# Depuis un autre terminal, à la racine du dépôt :
NODE_PATH=/tmp/family-white-tools/node_modules node scripts/test/family-white.cjs after
```

Le mode `before` sert uniquement sur la version initiale : ne pas écraser les baselines depuis le code final.

### Captures

| Langue | Largeurs — avant | Largeurs — après |
|---|---|---|
| FR | [375](before/fr-375.png) · [390](before/fr-390.png) · [430](before/fr-430.png) · [768](before/fr-768.png) · [1024](before/fr-1024.png) · [1440](before/fr-1440.png) | [375](after/fr-375.png) · [390](after/fr-390.png) · [430](after/fr-430.png) · [768](after/fr-768.png) · [1024](after/fr-1024.png) · [1440](after/fr-1440.png) |
| EN | [375](before/en-375.png) · [390](before/en-390.png) · [430](before/en-430.png) · [768](before/en-768.png) · [1024](before/en-1024.png) · [1440](before/en-1440.png) | [375](after/en-375.png) · [390](after/en-390.png) · [430](after/en-430.png) · [768](after/en-768.png) · [1024](after/en-1024.png) · [1440](after/en-1440.png) |
| AR | [375](before/ar-375.png) · [390](before/ar-390.png) · [430](before/ar-430.png) · [768](before/ar-768.png) · [1024](before/ar-1024.png) · [1440](before/ar-1440.png) | [375](after/ar-375.png) · [390](after/ar-390.png) · [430](after/ar-430.png) · [768](after/ar-768.png) · [1024](after/ar-1024.png) · [1440](after/ar-1440.png) |

## Limites explicites

- Tests sous Chromium automatisé, données démo et ressources externes bloquées ; actifs et polices locales disponibles. Anton/Barlow utilisent les replis existants : production avec ces polices réellement chargées non vérifiée ici.
- Pas de certification Safari/iOS, appareil Android physique, lecteur d'écran ou réseau mobile ; pas de nouvelle mesure CLS de chargement global. L'absence de déplacement contrôlée ici est la comparaison géométrique avant/après de cette modification de fond uniquement.
- Les éléments fixes/sticky et l'indicateur Next sont masqués **uniquement pour les captures**, sans aucune modification du header ni de la barre basse en production.
- Lint et build production restent non validés pour les raisons ci-dessus.
