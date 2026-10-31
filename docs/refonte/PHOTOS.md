# Photos de la flotte — convention

Aucune photo n'est générée, empruntée à un autre modèle ou inventée. Trois
sources, dans cet ordre de priorité :

1. **dossier du véhicule** — `public/fleet-real/<identifiant>/` ;
2. **photo gérée** — `Vehicle.imageUrl`, saisie dans l'app de gestion (blob
   base64 en base, servi par `/api/public/vehicles/<id>/image/<version>`) ;
3. **photo de modèle** — `public/fleet-real/*.jpg` pour les seuls modèles dont
   le fichier existe (Peugeot 208, Peugeot 308, Hyundai Tucson). La fiche
   rappelle alors « Photos non contractuelles ».

Dès qu'un dossier existe, **il remplace** `imageUrl` : la première photo du
dossier devient l'image principale des cartes et de la fiche.

---

## 1. Nom du dossier

Le nom du dossier est l'**identifiant du véhicule** en base, tel que renvoyé
par `/api/public/vehicles` (`id`) :

```
public/fleet-real/seed-vehicle-6/01-avant.webp
```

Pour le connaître : ouvrir la fiche du véhicule sur le site — l'identifiant
est le suffixe du slug (`/vehicules/peugeot-208-hicle6` → `hicle6`), ou le
champ `id` renvoyé par l'API publique.

## 2. Nommage des fichiers

`NN-<vue>.<ext>` — deux chiffres, un tiret, le nom de la vue en minuscules.

| Rang | Vue | Usage |
| --- | --- | --- |
| 01 | `avant` | 3/4 avant — **image principale** |
| 02 | `profil` | profil latéral |
| 03 | `arriere` | 3/4 arrière |
| 04 | `interieur` | planche de bord |
| 05 | `coffre` | coffre / volume de chargement |
| 06 | `detail` | détail (jante, sellerie, écran…) |

L'ordre alphabétique **est** l'ordre d'affichage : 01 d'abord. Les rangs sont
lus numériquement, pas alphabétiquement. Un fichier mal nommé est ignoré et
signalé à la console au build — il n'apparaît jamais sur le site.

## 3. Format

| | Exigence |
| --- | --- |
| Format | **WebP** (AVIF/JPEG acceptés, signalés au build) |
| Ratio | **3:2** — 16:10 toléré, jamais de portrait |
| Largeur | **≥ 1600 px** (2400 px recommandé pour l'agrandissement plein écran) |
| Cadrage | voiture entière, sans texte ni plaque lisible si possible |
| Poids | ≤ 250 Ko par photo après compression |

La galerie affiche un cadre **3:2** constant : une photo d'un autre ratio est
recadrée (`object-fit: cover`), jamais déformée.

## 4. Ajouter une photo

1. Déposer le fichier dans `public/fleet-real/<identifiant>/` en respectant le
   nommage.
2. Redéployer (`npm run build`) — ou relancer `npm run dev` en local.

Le script `scripts/build-fleet-photos.mjs` lit le dossier, trie les rangs et
écrit `src/generated/fleet-photos.ts` (committé, vide par défaut). Aucune
modification de code, aucune écriture en base, aucun accès réseau.

```
$ npm run build
[fleet-photos] 3 véhicule(s), 11 photo(s) → src/generated/fleet-photos.ts
```

## 5. Texte alternatif

Jamais vide. Celui fourni dans la donnée s'il existe ; sinon le site compose
**« Marque Modèle, vue N »** (`vehicleDetail.photoAlt`, FR / AR / EN).

## 6. Détection au build — et sa limite

La détection lit le système de fichiers **au moment du build**. C'est valable
pour tout hébergement qui construit le site à partir du dépôt (Vercel, Netlify,
CI, serveur Node) : les fichiers de `public/` sont présents pendant le build.

Ce qui ne fonctionnerait pas : un hébergement où `public/` est déposé **après**
le build (upload FTP d'un dossier statique déjà compilé), ou un stockage
externe (S3, Supabase Storage). Dans ces deux cas, le dossier n'existe pas au
moment du build, la détection renvoie une liste vide et le site retombe sur
`imageUrl`.

**Alternative, si ce cas se présente** (non implémentée, à valider avant code) :
un index JSON écrit par l'app de gestion (`public/fleet-real/index.json`),
lu à la place du système de fichiers ; le reste du code ne change pas, puisque
tout passe par `vehiclePhotos()`.

## 7. Ce que la base ne contient toujours pas

`Vehicle.imageUrl` reste la photo principale de secours. Aucune colonne
`photos` n'a été ajoutée : la galerie multi-photos vit entièrement dans le
dépôt. `imageUrl` n'est ni supprimée, ni renommée, ni modifiée.
