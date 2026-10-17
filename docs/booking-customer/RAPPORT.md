# Réservation — validation de « Vos infos »

17 octobre 2026. Début de mission : 16:04:17 UTC. Aucun ajout de dépendance, aucune modification des styles globaux ou de la logique métier des étapes précédentes.

## Lecture préalable

Avant modification : lecture de `booking-form.tsx`, de `lib/validation.ts`, du composant de champs `ui/input.tsx`, des dictionnaires et de `api/public/reservations/route.ts`. Le formulaire validait uniquement la présence du prénom, du nom et du téléphone ; la nationalité était un texte libre traduit. L’API avait déjà des erreurs Zod indexées dans `details`, mais Email/CIN/passeport/permis étaient facultatifs et le front n’exploitait pas ces erreurs.

## Fichiers applicatifs

- **`src/lib/reservation-customer.ts`** : schéma Zod partagé front/API, codes d’erreurs stables et liste des 249 codes pays ISO 3166-1 alpha-2. Comparaison exclusivement avec `MA` : CIN obligatoire pour MA, passeport obligatoire sinon ; email et permis obligatoires dans tous les cas. Les champs facultatifs gardent leurs limites de longueur. Nettoyage des espaces avant validation.
- **`src/components/site/booking-customer-fields.tsx`** : champs de l’étape 4, mêmes groupes et composants Input/Select du design system ; marqueurs réutilisant `text-danger` et la variable existante `--color-danger`. Nationalité sélectionnée par code, affichée dans la langue courante ; le libellé marocain existant est conservé. Messages sous chaque champ, bordure rouge, `aria-invalid`, `aria-describedby`, `required` et `aria-required` cohérents.
- **`src/components/site/booking-form.tsx`** : validation partagée, affichage simultané des erreurs, suppression à la correction, effacement des erreurs documents dépendantes lors d’un changement de nationalité, traitement des erreurs API par nom de champ. Défilement/focus vers le premier champ invalide dans l’ordre visuel. `noValidate` empêche les bulles natives de bloquer l’affichage de toutes les erreurs. Les erreurs réseau/métier non liées à un champ conservent le bandeau existant. Les astérisques déjà présents dans les libellés du formulaire utilisent aussi le rouge existant.
- **`src/app/api/public/reservations/route.ts`** : composition avec le même schéma client ; réponse 400 avec `fieldErrors` indexé par nom de champ. `details` reste disponible avec le même contenu pour compatibilité. Rate limiting, contrôles de période/disponibilité, persistance et notifications inchangés.
- **`src/lib/messages.ts`**, **`src/lib/messages-en.ts`** : messages spécifiques FR/AR/EN pour les champs obligatoires, téléphone/email invalides, nationalité et dépassements de longueur. Aucun message serveur brut en français n’est injecté dans les erreurs par champ des pages AR/EN.

### Contrat nationalité

La valeur envoyée est désormais un code pays (ex. `MA`, `FR`, `GB`), pas « Marocaine », « Moroccan » ou « مغربية ». Si la clé est absente d’un appel API, le défaut reste `MA`, comme le formulaire. Un libellé traduit envoyé à la place d’un code est rejeté ; il n’est pas interprété selon une langue.

## Tests exécutés

### Schéma partagé — `scripts/test/reservation-customer.mts`

**PASS** :
- Marocain : CIN requise, passeport vide accepté.
- Étranger : passeport requis même avec une CIN ; CIN vide acceptée avec passeport.
- Vérification des 248 codes étrangers, chacun exigeant un passeport et acceptant un passeport fourni.
- Champs vides / espaces seuls, email invalide, téléphone invalide, permis vide.
- Limites de longueur, nettoyage des espaces, rejet des libellés de nationalité traduits.
- Parité des clés de messages FR/AR/EN.

Commande : `/tmp/customer-tools/node_modules/.bin/tsx scripts/test/reservation-customer.mts`.

### Navigateur mobile — `scripts/test/booking-customer.cjs`

Chromium, 390 × 844, contexte tactile, sur les pages FR/EN/AR : **PASS**.

- Parcours des trois premières étapes avant « Vos infos ».
- Formulaire vide : six erreurs affichées ensemble ; focus sur le prénom ; pas de bandeau général de validation.
- Bordures réellement rouges, messages reliés par `aria-describedby`, `aria-invalid` et astérisques rouges.
- Correction immédiate du prénom, nom, téléphone, email et permis.
- Téléphone invalide et email invalide, messages dans la langue courante.
- Changement `MA → FR → MA` : marqueurs, `required` et erreurs conditionnelles mis à jour immédiatement.
- CIN et permis vides simultanément : focus sur la CIN, qui vient avant le permis dans le DOM.
- Réponse API simulée indexée sur `email`, `licenseNumber`, `city`, `cin` : affichage sous les bons champs, traduction des codes, focus dans l’ordre visuel et suppression à la correction.
- Erreur CIN provenant de l’API supprimée au passage à une nationalité étrangère.
- Arabe : direction RTL, libellés alignés correctement, téléphone/email en LTR ; aucun débordement horizontal.

Captures : `fr/en/ar-empty-mobile.png` et `fr/en/ar-mobile.png`. Pour rendre les captures longues de la section lisibles, le header fixe est masqué **uniquement dans le test au moment de la capture**, pas dans l’application.

### Vraie API — sans écriture de réservation

**PASS** :
- Rejet 400 d’une CIN manquante pour MA.
- Rejet 400 d’un passeport manquant pour FR.
- Rejet 400 d’un email invalide et d’un permis vide.
- Réponse du formulaire client vide : toutes les erreurs requises présentes simultanément.
- Cas client marocain valide sans passeport / étranger valide sans CIN : acceptés par la validation client de l’API, puis arrêtés volontairement par une date invalide. Cela vérifie l’acceptation des documents facultatifs **sans appeler la persistance ni les notifications**.
- `fieldErrors` et `details` renvoient les mêmes erreurs indexées.

Les simulations d’erreurs API du test navigateur sont distinctes de ces vraies requêtes à l’API. Aucune réservation créée, aucun email envoyé.

Commande : `NODE_PATH=/tmp/customer-tools/node_modules node scripts/test/booking-customer.cjs`.

## Vérifications techniques

- `npx tsc --noEmit` : **PASS**, relancé après les dernières modifications.
- `git diff --check` : **PASS**.
- `CI=1 npm run lint </dev/null` : **non validé**, sortie 1 ; Next demande une configuration ESLint interactive inexistante dans le dépôt (`lint.log`).
- `ALLOW_BUILD_WITHOUT_DB=true npm run build` : **échec réseau externe** ; téléchargement d’Anton et de Barlow Condensed depuis Google Fonts impossible (`ECONNRESET`, `build.log`). Aucun changement des polices pour contourner ce blocage.

Les outils QA Playwright/Chromium/tsx sont installés uniquement dans `/tmp/customer-tools`, pas dans les dépendances du projet. Aperçu lancé en mode démo ; pas de test de notification ou de persistance en production.
