# Repli des photos de véhicules

> **Suite du 31 octobre 2026 :** l'optimiseur Vercel est tombé pour l'ensemble
> du site (`402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED`). Les images ne
> passent plus par `/_next/image` ; voir
> [`incidents/2026-10-31-images-402.md`](./incidents/2026-10-31-images-402.md).
> Le repli décrit ci-dessous reste en place et sert d'ultime filet pour les
> photos de véhicules.

## Constat

Le 29 octobre 2026, sur le déploiement Vercel public référencé dans le dépôt, des photos originales de véhicules testées étaient accessibles, mais plusieurs variantes optimisées ne l'étaient pas. Pour certaines images optimisées, Vercel renvoyait `402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED`. La facturation ou le quota d'optimisation reste à vérifier dans le compte Vercel : ce correctif ne règle pas cette cause.

## Comportement

Les composants de photo de véhicule essaient d'abord l'image optimisée comme auparavant. Si elle échoue et que sa source est le chemin same-origin `/api/public/vehicles/{id}/image[/version]`, ils essaient une fois l'URL d'origine de **la même photo**. Si l'original échoue aussi, la vignette de repli existante est conservée. Une nouvelle URL de photo recommence par l'optimiseur ; une photo supprimée n'est pas conservée à l'écran.

Aucune photo de substitution, donnée de flotte, API ou configuration d'hébergement n'est ajoutée ou modifiée. Les originaux peuvent être plus lourds et augmenter la consommation réseau et l'egress de la base. Les autres images du site ne bénéficient pas de ce repli. Comme il repose sur la gestion d'erreur côté client, il ne rétablit pas les photos lorsque JavaScript est désactivé et que l'optimiseur est indisponible.

## Vérification locale

- `node --experimental-strip-types scripts/test/vehicle-image-fallback.mts` vérifie la politique de repli et son périmètre.
- Avec un serveur **local** `DEMO_MODE=true` utilisant le repli hors ligne, `scripts/test/vehicle-image-fallback-e2e.mjs` intercepte les requêtes dans le navigateur pour simuler les erreurs 402 et 404. Il vérifie l'optimiseur fonctionnel, le chargement de l'original, l'échec des deux images, les mises à jour et suppressions de photos, les tuiles et le showroom. Le script exige les véhicules seed et refuse un serveur non local. Comme les autres tests navigateur du dépôt, il utilise `@sparticuz/chromium` et `puppeteer-core` installés pour les tests uniquement.
- Un essai navigateur séparé avec une base simulée locale en lecture seule a aussi vérifié les images rendues côté serveur, y compris une erreur avant hydratation, la fiche véhicule et la réservation, sans soumission.
- Le build diagnostique a réussi sans base avec des réponses de polices locales ; il n'est pas un build de production. La base réelle, le build normal et le résultat après déploiement restent à vérifier.
