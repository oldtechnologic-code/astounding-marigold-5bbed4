# Photos des tuiles aéroport

Deux fichiers sont attendus ici par `AirportHomeSection` :

| Fichier | Dimensions | Format | Usage |
| --- | --- | --- | --- |
| `rabat-sale.webp` | 1200 × 1500 (4/5) | WebP optimisé, ~150–250 Ko | tuile « Rabat-Salé » (RBA) |
| `casablanca-mohammed-v.webp` | 1200 × 1500 (4/5) | WebP optimisé, ~150–250 Ko | tuile « Casablanca · Mohammed V » (CMN) |

URL publique : `/images/aeroports/<fichier>`. Le nom du fichier est la seule clé :
`src/app/[lang]/page.tsx` vérifie sa présence au rendu et, s'il manque, la tuile
bascule automatiquement sur le repli noir 4 % (nom en noir) — aucun code
à modifier à la livraison.

Cadrage : vertical, sujet aéroportuaire (hall, avion, tarmac), le tiers bas restant
peu chargé pour recevoir le nom et la flèche. Un dégradé noir 0 → 70 % est appliqué
par-dessus la photo.
