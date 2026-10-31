# Phase 4 — Réservation et contact

Périmètre : la page de réservation (`/[lang]/reservation/[slug]`) et la page
contact (`/[lang]/contact`). Aucune route supprimée, aucune donnée inventée,
aucune intégration modifiée : le tunnel de réservation envoie toujours vers
`/api/public/reservations`, le contact toujours vers `/api/public/contact`.

## Réservation — 3 étapes, récapitulatif collant

| Étape | Contenu | Ce qui change |
| --- | --- | --- |
| 01 Lieux | véhicule choisi + lieux de prise en charge / restitution | carte véhicule compacte (« Changer de véhicule »), deux sélecteurs |
| 02 Dates | créneaux de prise en charge / restitution | grille deux colonnes |
| 03 Vos infos | identité, contact, options | formulaire |

- **Barre d'étapes** (`bk-steps`) : trois colonnes, numéro en petit-caps, filet
  or sous l'étape courante, étapes futures en gris ; état lu par les lecteurs
  d'écran (`aria-current="step"`).
- **Récapitulatif** (`bk-summary`) : collant à partir de 1024 px, sous l'en-tête
  (`top: calc(var(--ahd-h,64px) + 1.5rem)`). Il affiche lieu, retour, durée,
  total TTC en MAD, une ligne unique « TVA 20 % incluse · Caution indiquée :
  … MAD » (aucun frais caché, aucun supplément ajouté), puis l'action
  principale et le repli WhatsApp (`configuredWhatsAppDigits`).
- **Mobile** : le récapitulatif devient une barre fixe (`bk-bar`) en bas de
  l'écran — prix à gauche, « Retour » puis « Suivant » (44 px de haut minimum).
  Elle disparaît à la dernière étape au profit du bouton d'envoi du formulaire.
- **Même logique de prix** : `computeBookingPrice`, `defaultPickupSlot`,
  `checkAvailability` inchangés. Seul l'habillage change.
- La page serveur affiche `{vehicle.brand} {vehicle.model}` (plus d'appel à un
  utilitaire client depuis un composant serveur) et passe `whatsappNumber` au
  formulaire.

## Contact — coordonnées réelles uniquement

- **Trois tuiles d'action** en haut : WhatsApp, Appeler, Adresse — construites
  seulement si la valeur est configurée (`getAgency`). Une tuile sans donnée
  n'est pas rendue.
- **Colonne formulaire** (nom, e-mail, téléphone, sujet, message) puis bouton
  « Envoyer le message » ; états d'erreur / succès conservés.
- **Colonne coordonnées** : lignes libellé/valeur (adresse, téléphone, e-mail,
  horaires), lien « Ouvrir dans Google Maps », carte (hauteur fixe, iframe en
  `loading="lazy"`), QR WhatsApp et rappel e-mail.
- Aucune coordonnée n'est écrite en dur : tout vient de `getAgency()`.

## Captures (390 / 1440, FR et AR)

`docs/refonte/phase-4/` — fichiers WebP, pleine page, bandeau démo masqué :

| Page | FR 390 | FR 1440 | AR 390 | AR 1440 |
| --- | --- | --- | --- | --- |
| Réservation | 1 667 px | 1 123 px | 1 615 px | 1 137 px |
| Contact | 2 943 px | 1 689 px | 2 875 px | 1 660 px |

Débordement horizontal : **0 px** sur les huit captures.

## Contrôles

- `npx tsc --noEmit` : propre.
- `ALLOW_BUILD_WITHOUT_DB=true npx next build` : succès (aucune variable ajoutée).
- CLS mesuré sur une visite répétée (cookies en place) : **0,0000** sur la
  réservation et sur le contact.
- Contraste minimum des nouveaux composants : **6,2:1** (AA respecté partout,
  y compris le texte secondaire sur blanc cassé).
- Cibles interactives : aucune sous **44 px** dans les composants de la phase 4
  (« Retour », « Changer de véhicule » remontés de 32/34 px à 44 px).
- Langue : la maquette de capture force `NEXT_LOCALE` et vide `localStorage` —
  sans cela, une visite arabe précédente fait basculer les pages sans préfixe
  (le serveur, lui, rend bien le français).

## Notes

- La carte Google reste vide dans les captures (le bac à sable n'a pas accès à
  `google.com`) ; la hauteur est fixe dans un conteneur, donc pas de CLS quand
  l'iframe arrive.
- Aucune animation ajoutée hors `transform` / `opacity` ; `prefers-reduced-motion`
  coupe les transitions de la barre d'étapes.
- Fichiers : `src/app/booking-2026.css` (espaces de noms `bk-` / `ct-`),
  `src/components/site/booking-form.tsx`,
  `src/components/site/contact-page-client.tsx`,
  `src/app/[lang]/reservation/[slug]/page.tsx`, `src/app/[lang]/contact/page.tsx`,
  `chrome.agency.hoursLabel` (FR/AR/EN).
