# Guides de road-trip : brouillon, ne pas publier

Les textes FR, AR et EN et les itinéraires sont des propositions à valider. Les pages portent `noindex` et ne sont pas ajoutées au sitemap pendant la révision. Ne pas fusionner la branche dans la branche de production avant validation et tests.

## Faits à vérifier

- Pour chaque itinéraire : faisabilité de chaque journée, kilométrage et temps de conduite par étape et pour l'aller-retour, itinéraire exact, nature et état des routes, péages, conditions météorologiques et saison conseillée.
- Rabat–Chefchaouen : durée proposée de 2 jours, route d'accès et temps de conduite, stationnement.
- Casablanca–Oualidia–Safi–Essaouira–Casablanca : durée proposée de 4 jours, tracé côtier et faisabilité de la journée de retour.
- Rabat–Meknès–Volubilis–Fès–Marrakech–Rabat : durée proposée de 7 jours ; vérifier en particulier la faisabilité de Fès–Marrakech et prévoir une nuit supplémentaire si nécessaire ; vérifier l'accès et les horaires de Volubilis.
- Casablanca–Marrakech–Haut Atlas–Marrakech–Casablanca : durée proposée de 4 jours ; choisir et vérifier une destination de montagne accessible par route goudronnée, ses conditions saisonnières et le trajet aller-retour. La carte externe reste désactivée tant que la destination n'est pas choisie.
- Vérifier auprès de l'agence : conditions d'utilisation des véhicules sur ces routes, documents, couverture, kilométrage et restitution. Aucun droit de circuler sur piste n'est affirmé.
- Contrôler les identifiants de véhicules de l'export avec la flotte de production. Le prix, le statut et les caractéristiques doivent provenir des données réelles et non de l'export statique. La disponibilité pour des dates précises reste à vérifier par le parcours de réservation existant.
- Faire relire les traductions AR et EN par un locuteur compétent. Vérifier tous les textes, titres et descriptions avant publication.

## Images

Les illustrations générées pour les quatre guides ont été livrées séparément et ne sont pas encore intégrées au dépôt. Les images du code sont des visuels génériques existants, pas des photos documentaires des destinations. Avant publication : ajouter les quatre fichiers WebP approuvés au dépôt et les référencer ; distinguer les illustrations générées des photographies de lieux réels ; préparer les images Open Graph dédiées.

## Tests de mise en ligne

- Installer les dépendances dans un environnement disposant d'un accès réseau ; lancer le build, la vérification TypeScript et le lint. Résoudre tous les échecs avant fusion.
- Tester accueil → guide → fiche et réservation avec le véhicule attendu, dans les trois langues et sur mobile et ordinateur, sans créer de réservation réelle accidentellement.
- Vérifier chaque guide à 390, 768 et 1440 px, en FR, AR/RTL et EN, au clavier et avec mouvement réduit ; vérifier contrastes, focus, hiérarchie des titres, repli des images et carte.
- Vérifier le déploiement de production à froid : images, réseau, console, aucune 400/404, clignotement ou décalage de mise en page ; mesurer Lighthouse mobile, LCP et CLS. Ces résultats ne sont pas garantis sans mesure.
- Après validation seulement : retirer noindex, ajouter les pages au sitemap avec les versions linguistiques et vérifier canonical, hreflang, Open Graph et JSON-LD.
