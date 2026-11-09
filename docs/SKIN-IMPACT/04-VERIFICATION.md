# Phase 5 — Vérification et écarts restants

## 1. Ce qui a été vérifié

| Contrôle | Commande / méthode | Résultat |
| --- | --- | --- |
| Types | `npx tsc --noEmit` | ✅ 0 erreur |
| Build de production | `ALLOW_BUILD_WITHOUT_DB=true npx next build` | ✅ compile, 0 erreur CSS/TS |
| Import des polices | auto-hébergées (`@fontsource`) | ✅ plus aucune requête vers `fonts.googleapis.com` au build (elle bloquait totalement le build hors ligne) |
| Calcul de prix | `npm run test:pricing` | ✅ PASS (1/2/6/7/8 jours, remise TTC dès 7 j, entrées invalides) |
| Routes FR | `/`, `/vehicules`, `/vehicules/[slug]`, `/reservation/[slug]`, `/contact`, `/services`, `/a-propos`, `/faq`, `/aeroport`, `/mentions-legales`, `/location-avec-chauffeur` | ✅ 200 |
| Route inexistante | `/vehifules` | ✅ 404 |
| Routes AR / EN | `/ar`, `/ar/vehicules`, `/ar/contact`, `/ar/vehicules/[slug]`, `/en/vehicules/[slug]` | ✅ 200, `dir="rtl"` conservé |
| Feuille de peau servie | ordre du CSS compilé | ✅ `tokens.css` → `components.css` → `sections.css` en dernier |

> `next lint` n'est **pas configuré** dans ce dépôt (la commande ouvre un
> assistant interactif). Aucun linter n'a été ajouté : hors périmètre visuel.

## 2. Ce qui n'a pas pu être vérifié ici (et pourquoi)

| Contrôle | Raison | Comment le vérifier |
| --- | --- | --- |
| **Comparaison visuelle au pixel** | Aucune capture de la référence n'a été fournie et l'environnement n'a pas de navigateur (ni capture d'écran ni rendu). Les valeurs de la peau viennent du **CSS de production** de la référence, pas d'une comparaison d'images. | Ouvrir la preview et la référence côte à côte ; me signaler les écarts (marges, tailles de titre, hauteurs de tuiles) |
| Parcours de réservation de bout en bout | Pas de base de données dans cet environnement (le site tourne en `DEMO_MODE`, aucune écriture réelle). | Sur Vercel (preview/preprod) : agence + dates → véhicule → formulaire → confirmation |
| Analytics, e-mails, Sentry | Nécessitent les variables d'environnement de production | Sur Vercel |
| Lighthouse | Pas de navigateur dans l'environnement | PageSpeed sur la preview |
| Contrastes AA | Calculs de jetons inchangés (mêmes canaux HSL, mêmes couples texte/fond) ; les nouveaux couples introduits sont `encre / blanc` et `rouge / blanc` (déjà validés par `scripts/check-contrast.mjs`) — **non rejoué ici** | `node scripts/check-contrast.mjs` sur un poste avec la base |

## 3. Écarts restants entre mon site et la référence

1. **Thème.** La référence est claire (blanc pur) ; le site garde son alternance
   clair / chaud / encre et ses bandeaux d'encre. C'est la règle 4/6 appliquée :
   la hiérarchie visuelle est transposée, pas la palette.
2. **Bandeau d'annonce + compte à rebours.** Absent chez nous, non ajouté.
3. **Mega-menu.** La référence a des menus déroulants à tuiles ; notre
   navigation est une barre de liens simples. Non ajouté (ce serait une
   fonctionnalité, pas une apparence).
4. **Grille catalogue 4 colonnes avec onglets.** L'accueil utilise son carrousel
   de tuiles et la page flotte sa grille + panneau de filtres ; les composants
   sont habillés à l'identique (pilules, cartes, médias 4:3) mais la
   structure d'interaction existante est conservée (règle 2).
5. **Newsletter, panier, sélecteur de devise.** Sans équivalent — non ajoutés.
6. **Marquee d'athlètes / logos partenaires.** Nous avons un bandeau de marques
   automobile et une bande d'avis : habillés, non remplacés.
7. **Polices.** La référence utilise une famille de titrage sous licence
   (non identifiable depuis le CSS récupérable). Équivalent libre retenu :
   **Manrope 800** pour les titres, **Inter** pour l'interface,
   **Tajawal 700** en arabe.
8. **Animations de hero.** La référence n'a pas de carrousel animé ; le nôtre
   existe et est conservé (fondu de 500 ms, déjà sobre).
9. **Preuve sociale chiffrée.** La référence affiche « 14 857 reviews » sur
   chaque carte ; nous gardons nos notes Google/Trustpilot réelles.

## 4. Points à valider de ton côté

- **Captures de la référence** (accueil desktop + mobile, une carte produit,
  l'en-tête déroulé) : elles permettraient de caler les derniers écarts de
  marges et de tailles au pixel.
- **Hauteur du hero** (88 svh / 86 vh desktop) : à confirmer visuellement.
- **Échelle des titres de section** (28 → 42 px) : la référence monte plus haut ;
  je peux pousser à 48 px si tu valides.
- **En-tête toujours opaque** (au lieu de transparent sur le hero).
- **Typographie de titrage** (Manrope) vs une autre famille libre.
