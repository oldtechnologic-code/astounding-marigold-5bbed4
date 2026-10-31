# Phase 5 — Pages secondaires, arabe et RTL

Périmètre : Services, FAQ, À propos, Mentions légales, Aéroport, Location avec
chauffeur, et la 404. Aucune route supprimée, aucun contenu ajouté : les textes
et les formulaires existants sont conservés, seule la composition change.

## Une grammaire commune (`src/app/pages-2026.css`, espace `pg-`)

| Élément | Règle |
| --- | --- |
| En-tête | papier, sur-titre en petites capitales avec filet doré, titre serif `clamp(2rem → 3.25rem)`, ligne d'introduction bornée à 42 rem |
| Bandeau photo | supprimé (88 svh, halo, scrim) → photo 3:2 à côté du texte sur grand écran, dessous sur téléphone |
| Sections | séparées par un filet d'un pixel ; deux registres, papier `#F7F7F6` et encre `#0A0B0D` **à plat**, sans dégradé ni ombre |
| Listes | numérotées, à filets (services, services de la page chauffeur) |
| Colonnes | trois colonnes séparées par un filet, rang en petite capitale |
| Étapes | quatre colonnes pour l'aéroport, trois ailleurs |
| Boutons | rouge = action principale uniquement ; `.pg-btn-outline` pour l'action secondaire (plus de deuxième bouton plein) |
| Document légal | suite de sections numérotées, table libellé/valeur, marqueur « à compléter » en pointillés |

`PageHeader`, `PageBand` et `ClientPageHeader` — les trois en-têtes sombres
hérités — ne sont plus utilisés nulle part : **supprimés**.

## Page par page

- **Services** : en-tête clair, les six outils en liste à filets, parcours en
  trois temps sur bande d'encre, puis une ligne d'appel à l'action (agence).
- **FAQ** : en-tête clair, accordéon sur 52 rem, ligne d'appel à l'action.
  L'accordéon (composant existant) est inchangé.
- **À propos** : en-tête clair, trois valeurs en colonnes à filets, trois
  étapes sur bande d'encre, appel vers la flotte.
- **Mentions légales** : même document, composition allégée (fil d'Ariane,
  sections numérotées, fiches d'identité en table, contact). Les données
  juridiques manquantes restent marquées « à compléter » — rien n'est inventé.
- **Aéroport** : en-tête clair avec la photo existante, onglets Rabat-Salé /
  Casablanca (rôles `tablist` et navigation clavier conservés), quatre étapes,
  accueil + formulaire WhatsApp, FAQ. Le formulaire, ses validations et le
  message WhatsApp sont identiques au pixel de logique près.
- **Location avec chauffeur** : en-tête clair avec la photo existante, trois
  formules en colonnes, trois étapes, formulaire deux colonnes (réassurance à
  gauche, formulaire à droite). `ChauffeurForm`, la présélection `?service=`,
  les deux étapes et l'envoi ne changent pas.
- **404** : papier, un sur-titre, un titre, deux issues. Plus de bande noire
  pleine hauteur.

## Arabe et RTL

- Toutes les règles nouvelles utilisent des propriétés **logiques**
  (`margin-inline`, `padding-block`, `border-inline-start`, `inset-inline`) :
  le miroir est automatique.
- Les petites capitales et le crénage latin sont neutralisés en arabe
  (`[dir="rtl"] .pg-eyebrow`, `.pg-list__num`, `.pg-doc__num`) ; les titres
  arabes reçoivent un interlignage plus généreux (1,22 / 1,3 au lieu de 1,04).
- Les chiffres, numéros de téléphone, adresses e-mail, codes IATA et champs de
  date restent en `dir="ltr"`.
- Flèches : `rtl-flip` sur tous les chevrons et flèches d'action.
- Vérifié : `/ar/services`, `/ar/faq`, `/ar/a-propos`, `/ar/mentions-legales`,
  `/ar/aeroport`, `/ar/location-avec-chauffeur` — `lang="ar" dir="rtl"`,
  débordement horizontal **0 px**.
- `hreflang` correct sur les pages secondaires
  (`fr` / `ar` / `en` / `x-default`), liens internes préfixés dans la langue
  courante.

## Captures

`docs/refonte/phase-5/` — 28 fichiers WebP, pleine page, bandeau démo et barres
fixes masqués, FR et AR, 390 et 1440 :

| Page | FR 390 | FR 1440 | AR 390 | AR 1440 |
| --- | --- | --- | --- | --- |
| Services | 2 764 | 1 912 | 2 567 | 1 843 |
| FAQ | 1 754 | 1 248 | 1 675 | 1 271 |
| À propos | 2 731 | 1 646 | 2 557 | 1 643 |
| Mentions légales | 4 644 | 3 515 | 4 350 | 3 347 |
| Aéroport | 4 240 | 2 658 | 3 978 | 2 650 |
| Chauffeur | 4 922 | 2 941 | 4 614 | 2 937 |
| 404 | 1 316 | 1 000 | 1 242 | 1 000 |

## Contrôles

- `npx tsc --noEmit` : propre.
- `ALLOW_BUILD_WITHOUT_DB=true npx next build` : succès (mêmes replis base
  indisponible que les phases précédentes, aucune nouvelle variable).
- CLS mesuré sur visite répétée : **0,0000** sur les sept pages, aux deux
  largeurs.
- Contraste minimum après correction : **5,19:1** (le rang doré des colonnes
  et des sections légales est passé à l'encre secondaire — le doré ne sert plus
  qu'aux filets, jamais au texte).
- Aucune animation ajoutée hors `transform` / `opacity` ; les pages secondaires
  n'ont plus d'apparition au défilement.
- Cibles interactives : les boutons et champs nouveaux font ≥44 px ; les liens
  en ligne (fil d'Ariane, « Choisir ») restent des liens de texte, comme sur le
  reste du site.

## Notes

- Les deux photos de ces pages (avion, berline) sont celles déjà fournies ; le
  repli de la page chauffeur reste `public/veh-mercedes-classe-c.jpg` quand
  `chauffeur-hero.jpg` est absent, comme avant.
- `chauffeur.css` reste chargé pour le formulaire ; la carte du formulaire est
  passée du blanc pur au panneau `#FBFBFA` avec filet d'un pixel.
- Le bandeau d'encre des sections est pleine largeur : la marge négative
  compense exactement le retrait de la colonne, le texte reste aligné.
