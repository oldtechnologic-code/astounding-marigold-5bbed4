/**
 * CHORÉGRAPHIE DU HERO — SOURCE UNIQUE DES RÉGLAGES
 * -------------------------------------------------
 * Toutes les durées, délais, courbes et paramètres par slide du mouvement
 * du carrousel d'accueil vivent ici (et nulle part ailleurs) : modifier un
 * chiffre ci-dessous suffit, les feuilles de style lisent ces valeurs via
 * des variables CSS posées par `heroSlideMotionVars()`.
 *
 * Repères du prototype reproduit à l'identique :
 *   · `DUR` (6 500 ms) rythme l'autoplay, la lame et le remplissage des
 *     pastilles ;
 *   · chaque slide possède son effet photo (glint / flare / dust), son
 *     zoom d'entrée (`zoom`) et sa dérive longue (`drift`) ;
 *   · la lame balaie l'écran 300 ms avant l'échange (`blade.swap`).
 *
 * Aucune dépendance : mouvement = keyframes CSS (`hero-motion.css`) +
 * ce module de réglages, pilotés par le contrôleur de `hero-slider.tsx`.
 */

/** Identifiants de slide, dans l'ordre du carrousel (= `SLIDE_KEYS`). */
export type HeroMotionSlideId = "suv-rouge" | "aeroport" | "coming-soon";

/** Effet photo propre à une slide. */
export type HeroMotionEffect = "glint" | "flare" | "dust";

/** Entrée de la première ligne du titre. */
export type HeroMotionLineEntry = "up" | "drop";

/** Soulignement du mot accentué. */
export type HeroMotionUnderline = "solid" | "none" | "road";

export interface HeroMotionZoom {
  /** Décalage horizontal de départ (`translateX`), ex. `"5%"`. */
  sx?: string;
  /** Décalage vertical de départ (`translateY`), ex. `"-6%"`. */
  sy?: string;
  /** Échelle de départ du zoom d'entrée. */
  ss: number;
}

export interface HeroMotionDrift {
  /** Décalage horizontal d'arrivée (`translateX`), ex. `"-1.5%"`. */
  dx?: string;
  /** Échelle d'arrivée de la dérive. */
  de: number;
}

export interface HeroMotionBlob {
  /** Position horizontale (en % de la largeur du visuel). */
  x: number;
  /** Position verticale (en % de la hauteur du visuel). */
  y: number;
  /** Diamètre du nuage (px). */
  size: number;
  /** Durée d'un cycle (s). */
  duration: number;
  /** Retard avant le premier cycle (s). */
  delay: number;
}

export interface HeroMotionSlide {
  id: HeroMotionSlideId;
  effect: HeroMotionEffect;
  zoom: HeroMotionZoom;
  drift: HeroMotionDrift;
  /** Entrée de la 1re ligne : « up » (masque) ou « drop » (descente, slide 2). */
  line1: HeroMotionLineEntry;
  underline: HeroMotionUnderline;
  /** Rotation « clé » du mot accentué (slide 2 : « clés. »). */
  jingle?: boolean;
}

export interface HeroMotionConfig {
  /** Durée d'affichage d'une slide (ms) — rythme aussi le remplissage. */
  DUR: number;
  /** Lame de transition. */
  blade: {
    /** Durée du balayage (ms). */
    duration: number;
    /** Délai entre le lancement de la lame et l'échange de slide (ms). */
    swap: number;
  };
  /** Sortie de la slide quittée. */
  leaving: {
    /** Durée du fondu de sortie (ms). */
    duration: number;
    /** Retour à l'état `idle` (ms). */
    idle: number;
  };
  /** Visuel (fondu, zoom, dérive). */
  media: {
    fadeIn: number;
    zoomIn: number;
    drift: number;
  };
  /** Reflet unique (slide 1). */
  glint: { duration: number; delay: number };
  /** Halo pulsant (slide 2). */
  flare: { duration: number; delay: number; opacity: number };
  /** Nuage de sable (slide 3). */
  dust: {
    /** Opacité maximale d'un nuage. */
    opacity: number;
    /** 9 foyers figés (pseudo-aléatoire déterministe, identique au prototype). */
    blobs: readonly HeroMotionBlob[];
  };
  /** Compteur « 0N / 03 ». */
  counter: {
    rule: { duration: number; delay: number };
    number: { duration: number; delay: number };
  };
  /** Titre en deux lignes + mot accentué. */
  headline: {
    line: { duration: number; delays: readonly [number, number] };
    accent: { duration: number; delay: number };
    underline: { duration: number; delay: number };
  };
  /** Actions (CTA + rangée de liens). */
  actions: {
    cta: { duration: number; delay: number };
    links: { duration: number; delay: number };
  };
  /** Boucles lancées après l'entrée. */
  loops: {
    nudge: { duration: number; delay: number };
    ping: { duration: number; delay: number };
    shine: { duration: number; delay: number };
  };
  /** Éléments persistants (premier chargement uniquement). */
  intro: { duration: number; delay: number };
  /** Réglages par slide. */
  slides: readonly [HeroMotionSlide, HeroMotionSlide, HeroMotionSlide];
}

/**
 * Nuages de sable de la slide 3 : mêmes valeurs que le prototype
 * (`Math.abs(Math.sin((j + 1) * k))`), figées ici pour rester déterministes
 * côté serveur comme côté client (aucun `Math.random()` au rendu).
 */
const DUST_BLOBS: readonly HeroMotionBlob[] = [
  { x: 88, y: 13, size: 109, duration: 7, delay: 1 },
  { x: 91, y: 16, size: 142, duration: 8, delay: 1.8 },
  { x: 27, y: 19, size: 148, duration: 6.3, delay: 2.5 },
  { x: 83, y: 23, size: 125, duration: 4.9, delay: 2.9 },
  { x: 94, y: 26, size: 80, duration: 7.5, delay: 3 },
  { x: 34, y: 29, size: 91, duration: 7.8, delay: 2.8 },
  { x: 79, y: 32, size: 132, duration: 5.5, delay: 2.3 },
  { x: 96, y: 36, size: 149, duration: 5.7, delay: 1.6 },
  { x: 41, y: 39, size: 137, duration: 7.8, delay: 0.7 },
];

export const HERO_MOTION: HeroMotionConfig = {
  DUR: 6500,
  blade: { duration: 750, swap: 300 },
  leaving: { duration: 550, idle: 650 },
  media: { fadeIn: 800, zoomIn: 1600, drift: 9000 },
  glint: { duration: 1500, delay: 1200 },
  flare: { duration: 4000, delay: 800, opacity: 0.85 },
  dust: { opacity: 1, blobs: DUST_BLOBS },
  counter: {
    rule: { duration: 800, delay: 100 },
    number: { duration: 800, delay: 250 },
  },
  headline: {
    line: { duration: 1000, delays: [150, 300] },
    accent: { duration: 900, delay: 620 },
    underline: { duration: 900, delay: 1200 },
  },
  actions: {
    cta: { duration: 900, delay: 950 },
    links: { duration: 900, delay: 1100 },
  },
  loops: {
    nudge: { duration: 2400, delay: 2600 },
    ping: { duration: 2800, delay: 2000 },
    shine: { duration: 1300, delay: 1900 },
  },
  intro: { duration: 900, delay: 700 },
  slides: [
    {
      id: "suv-rouge",
      effect: "glint",
      zoom: { ss: 1.16 },
      drift: { de: 1.06 },
      line1: "up",
      underline: "solid",
    },
    {
      id: "aeroport",
      effect: "flare",
      zoom: { sy: "-6%", ss: 1.14 },
      drift: { dx: "-1.5%", de: 1.03 },
      line1: "drop",
      underline: "none",
      jingle: true,
    },
    {
      id: "coming-soon",
      effect: "dust",
      zoom: { sx: "5%", ss: 1.22 },
      drift: { de: 1.1 },
      line1: "up",
      underline: "road",
    },
  ],
};

/** Index de la slide dans la configuration (secours : ordre du tableau). */
export function heroMotionSlide(index: number): HeroMotionSlide {
  const count = HERO_MOTION.slides.length;
  return HERO_MOTION.slides[((index % count) + count) % count];
}

/**
 * Variables CSS posées sur la section (durées, délais) : la feuille de
 * style n'a ainsi aucune valeur en dur, tout se règle dans `HERO_MOTION`.
 * Elles descendent ensuite sur chaque slide, la lame et les pastilles.
 */
export function heroMotionVars(): Record<string, string> {
  const { media, glint, flare, counter, headline, actions, loops, intro, blade, leaving } =
    HERO_MOTION;
  return {
    "--hm-dur": `${HERO_MOTION.DUR}ms`,
    "--hm-media-in": `${media.fadeIn}ms`,
    "--hm-zin": `${media.zoomIn}ms`,
    "--hm-drift": `${media.drift}ms`,
    "--hm-drift-delay": `${media.zoomIn}ms`,
    "--hm-glint": `${glint.duration}ms`,
    "--hm-glint-delay": `${glint.delay}ms`,
    "--hm-flare": `${flare.duration}ms`,
    "--hm-flare-delay": `${flare.delay}ms`,
    "--hm-flare-opacity": String(flare.opacity),
    "--hm-rule": `${counter.rule.duration}ms`,
    "--hm-rule-delay": `${counter.rule.delay}ms`,
    "--hm-num": `${counter.number.duration}ms`,
    "--hm-num-delay": `${counter.number.delay}ms`,
    "--hm-line": `${headline.line.duration}ms`,
    "--hm-line-1-delay": `${headline.line.delays[0]}ms`,
    "--hm-line-2-delay": `${headline.line.delays[1]}ms`,
    "--hm-accent": `${headline.accent.duration}ms`,
    "--hm-accent-delay": `${headline.accent.delay}ms`,
    "--hm-underline": `${headline.underline.duration}ms`,
    "--hm-underline-delay": `${headline.underline.delay}ms`,
    "--hm-cta": `${actions.cta.duration}ms`,
    "--hm-cta-delay": `${actions.cta.delay}ms`,
    "--hm-links": `${actions.links.duration}ms`,
    "--hm-links-delay": `${actions.links.delay}ms`,
    "--hm-nudge": `${loops.nudge.duration}ms`,
    "--hm-nudge-delay": `${loops.nudge.delay}ms`,
    "--hm-ping": `${loops.ping.duration}ms`,
    "--hm-ping-delay": `${loops.ping.delay}ms`,
    "--hm-shine": `${loops.shine.duration}ms`,
    "--hm-shine-delay": `${loops.shine.delay}ms`,
    "--hm-intro": `${intro.duration}ms`,
    "--hm-intro-delay": `${intro.delay}ms`,
    "--hm-out": `${leaving.duration}ms`,
    "--hm-idle": `${leaving.idle}ms`,
    "--hm-blade": `${blade.duration}ms`,
  };
}

/**
 * Variables CSS propres à une slide (zoom, dérive), posées sur son
 * enveloppe : seules ces cinq valeurs changent d'un visuel à l'autre.
 */
export function heroMotionSlideVars(
  slide: HeroMotionSlide,
): Record<string, string> {
  return {
    "--hm-ss": String(slide.zoom.ss),
    "--hm-de": String(slide.drift.de),
    "--hm-sx": slide.zoom.sx ?? "0%",
    "--hm-sy": slide.zoom.sy ?? "0%",
    "--hm-dx": slide.drift.dx ?? "0%",
  };
}

/**
 * Variables d'un nuage de sable (position, taille, cycle), posées sur
 * chaque foyer de la slide 03.
 */
export function heroMotionBlobVars(blob: HeroMotionBlob): Record<string, string> {
  return {
    "--hm-x": String(blob.x),
    "--hm-y": String(blob.y),
    "--hm-s": String(blob.size),
    "--hm-t": `${blob.duration}s`,
    "--hm-w": `${blob.delay}s`,
  };
}
