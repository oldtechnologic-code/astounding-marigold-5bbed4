# Photos des tuiles aéroport

Deux fichiers sont attendus ici par `AirportHomeSection` :

| Fichier | Dimensions | Format | Usage |
| --- | --- | --- | --- |
| `rabat-sale.jpg` | 1200 × 1500 (4/5) | JPG optimisé, ~150–250 Ko | tuile « Rabat-Salé » (RBA) |
| `casablanca-mohammed-v.jpg` | 1200 × 1500 (4/5) | JPG optimisé, ~150–250 Ko | tuile « Casablanca · Mohammed V » (CMN) |

URL publique : `/images/aeroports/<fichier>`. Le nom du fichier est la seule clé :
`src/app/[lang]/page.tsx` vérifie sa présence au rendu et, s'il manque, la tuile
bascule automatiquement sur le repli ivoire → or 10 % (nom en encre) — aucun code
à modifier à la livraison.

Cadrage : vertical, sujet aéroportuaire (hall, avion, tarmac), le tiers bas restant
peu chargé pour recevoir le nom et la flèche. Un dégradé noir 0 → 70 % est appliqué
par-dessus la photo.
