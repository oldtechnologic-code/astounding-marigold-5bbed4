/**
 * Moteur d'animation de Framer Motion — chargé À PART, à la demande.
 *
 * Ce fichier n'est importé que par `import()` dynamique (voir
 * `motion-engine.ts`) : le moteur (rendu DOM + animations + gestes) vit
 * dans son propre fichier JavaScript, téléchargé une fois la page affichée
 * et interactive. Il ne pèse donc jamais sur le premier affichage (LCP) ni
 * sur l'hydratation.
 *
 * `domAnimation` suffit à tout ce que fait le site : animations, variantes,
 * ressorts des entrées, valeurs liées au défilement et au pointeur. `domMax`
 * (glisser-déposer, animations de mise en page) n'est volontairement PAS
 * chargé.
 */
export { domAnimation as default } from "framer-motion";
