# Étape « Vos infos » — déclenchement des erreurs

17 octobre 2026. Mission commencée à 16:33:00 UTC, terminée en moins de 10 minutes.

## Lecture préalable

Lecture du formulaire (`booking-form.tsx`), du rendu conditionné par `touched` (`booking-customer-fields.tsx`), du schéma partagé (`reservation-customer.ts`) et du traitement/contrôle de la requête dans l’API des réservations.

## Correctif ciblé

Seul fichier applicatif modifié : **`src/components/site/booking-form.tsx`**.

- Tous les champs client possèdent explicitement un état `touched: false` au départ.
- La saisie d’une valeur ne marque plus le champ comme touched. Les erreurs restent donc masquées pendant la première saisie, même si la valeur est invalide.
- Le blur existant marque uniquement le champ quitté comme touched. Le rendu existant affiche alors son erreur et ses attributs d’accessibilité ; la validation partagée se recalcule ensuite à chaque saisie pour corriger ou réafficher l’erreur sans attendre un autre blur.
- Le bouton de validation final conserve son comportement : tous les champs sont marqués touched, toutes les erreurs sont affichées et le premier champ invalide est ciblé dans l’ordre visuel.
- Une soumission par Entrée depuis une étape précédente passe désormais par sa validation « Continuer », sans marquer prématurément les champs client avant l’arrivée à l’étape 4.

Aucun changement de libellé de bouton, de design, de traduction, de règle CIN/passeport ou de validation serveur/API.

## Tests exécutés

**`scripts/test/booking-customer-touched.cjs` : PASS** sur FR, EN et AR, Chromium mobile tactile 390 × 844.

- Arrivée normale à l’étape 4 et attente sans interaction : aucune erreur, aucun champ aria-invalid.
- Changement de nationalité sur des documents encore vierges : exigences mises à jour, pas d’erreur prématurée.
- Email incorrect pendant la première saisie : ni message, ni aria-invalid, ni aria-describedby.
- Blur : apparition de l’erreur ; correction puis nouvelle saisie invalide : mise à jour immédiate.
- Même contrôle blur/correction sur le prénom ; les champs voisins non touchés restent silencieux.
- Soumissions des étapes précédentes via événement submit/Entrée : navigation sans prévalidation des champs client.
- Validation finale à vide : six erreurs simultanées et focus sur le prénom.
- Tous les champs sont touched après validation, y compris les facultatifs : une ville trop longue saisie ensuite affiche immédiatement son erreur.
- Validation avec CIN et permis manquants : focus sur la CIN, premier champ invalide dans l’ordre visuel.
- Bascule de nationalité après validation : disparition de l’erreur CIN facultative et affichage du passeport devenu obligatoire.
- Arabe RTL, absence de débordement horizontal.
- Zéro requête POST de réservation : aucun email ni réservation créé.

Le test attend la réponse de disponibilité côté client avant de déclencher des événements submit synthétiques, afin de tester un formulaire effectivement hydraté.

**`scripts/test/reservation-customer.mts` : PASS**, schéma partagé inchangé (MA/autres codes, documents facultatifs, email/téléphone/permis, champs vides, limites de longueur, traductions).

**`npx tsc --noEmit` : PASS.**

**`git diff --check` : PASS.**

Résultats navigateur : `docs/booking-touched/results.json`. Outils QA externes dans `/tmp/touched-tools` ; aucune dépendance ajoutée au projet. Lint et build de production non relancés pour ce correctif ciblé.
