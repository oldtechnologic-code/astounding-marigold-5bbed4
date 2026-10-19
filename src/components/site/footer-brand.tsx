"use client";

import { useId } from "react";

/* ============================================================
   SIGNATURE DE PIED DE PAGE — le nom de marque, en très grand.
   ------------------------------------------------------------
   Deux mises en page, un seul dessin :

     · empilée  (≤ 767 px) : « Ahmed » puis « Red Cars », deux
       lignes à l'interligne serré (0,9) ;
     · en ligne (≥ 768 px) : « Ahmed Red Cars » sur une seule ligne.

   Chaque ligne est un SVG inline avec `textLength` +
   `lengthAdjust="spacingAndGlyphs"` : le nom remplit exactement la
   largeur du conteneur, de 360 à 1440 px, sans jamais déborder ni
   être coupé. `x=10` et `textLength=980` réservent 10 unités de
   chaque côté pour le débord de l'italique.

   DÉGRADÉ : `linearGradient` en `userSpaceOnUse`, donc exprimé
   dans le repère du SVG (0 → hauteur du bloc) et non dans la boîte
   de chaque glyphe. La densité (`creamOpacity` / `redOpacity`) est
   définie UNE fois sur la hauteur du bloc ; chaque ligne n'en
   reçoit que son segment (0 → 0,4565 puis 0,4565 → 1). Le dégradé
   se lit donc comme un seul dégradé continu du haut du nom jusqu'en
   bas, alors même que les lignes sont des SVG distincts (ce qui
   permet de les animer séparément en pixels CSS).
   Aucune couleur n'est jamais pleinement opaque : c'est ce qui
   allège le rendu sur le fond #141414.

   Les identifiants de dégradé sont uniques (`useId`) : deux
   instances du pied de page ne se volent jamais leurs repères.
   ============================================================ */

const CREAM = "#EEEEE4";

/** Part du bloc occupée par la première ligne (210 / 460). */
const LINE_1_END = 210 / 460;

/** Opacité du crème le long du bloc : 80 % en haut, 60 % à 55 %, 18 % en bas. */
function creamOpacity(t: number) {
  return t <= 0.55
    ? 0.8 + (0.6 - 0.8) * (t / 0.55)
    : 0.6 + (0.18 - 0.6) * ((t - 0.55) / 0.45);
}

/** Opacité du rouge de marque : 90 % en haut, 75 % à 55 %, 28 % en bas. */
function redOpacity(t: number) {
  return t <= 0.55
    ? 0.9 + (0.75 - 0.9) * (t / 0.55)
    : 0.75 + (0.28 - 0.75) * ((t - 0.55) / 0.45);
}

/**
 * Cinq arrêts réguliers sur le segment [from, to] du bloc : le dégradé
 * reste lisse et continu d'une ligne à l'autre.
 */
function stops(from: number, to: number, opacity: (t: number) => number) {
  return [0, 0.25, 0.5, 0.75, 1].map((offset) => ({
    offset,
    opacity: opacity(from + (to - from) * offset),
  }));
}

function CreamStops({
  id,
  from,
  to,
  height,
}: {
  id: string;
  from: number;
  to: number;
  height: number;
}) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
      {stops(from, to, creamOpacity).map((stop) => (
        <stop key={stop.offset} offset={stop.offset} stopColor={CREAM} stopOpacity={stop.opacity} />
      ))}
    </linearGradient>
  );
}

function RedStops({
  id,
  from,
  to,
  height,
}: {
  id: string;
  from: number;
  to: number;
  height: number;
}) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
      {stops(from, to, redOpacity).map((stop) => (
        <stop
          key={stop.offset}
          offset={stop.offset}
          stopOpacity={stop.opacity}
          className="arcf-brand__stop--red"
        />
      ))}
    </linearGradient>
  );
}

export function FooterBrand() {
  // `useId` contient des « : » que les URL `url(#…)` n'aiment pas.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const line1StrokeId = `arcf-cream-stroke-${uid}`;
  const stackedCreamId = `arcf-cream-stacked-${uid}`;
  const stackedRedId = `arcf-red-stacked-${uid}`;
  const inlineCreamId = `arcf-cream-inline-${uid}`;
  const inlineRedId = `arcf-red-inline-${uid}`;

  return (
    <div className="arcf-brand">
      {/* ——— MOBILE / TABLETTE : deux lignes ——— */}
      <div className="arcf-brand__stack">
        <div className="arcf-brand__line arcf-brand__line--1">
          <svg
            className="arcf-brand__svg"
            viewBox="0 0 1000 210"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Ahmed Red Cars"
            focusable="false"
          >
            <defs>
              {/* Le trait suit le segment de dégradé de la ligne 1. */}
              <CreamStops id={line1StrokeId} from={0} to={LINE_1_END} height={210} />
            </defs>
            <text
              className="arcf-brand__text arcf-brand__outline"
              x="10"
              y="195"
              textLength="980"
              lengthAdjust="spacingAndGlyphs"
              stroke={`url(#${line1StrokeId})`}
              vectorEffect="non-scaling-stroke"
            >
              Ahmed
            </text>
          </svg>
        </div>

        <div className="arcf-brand__line arcf-brand__line--2">
          {/* La première ligne porte déjà le nom pour les lecteurs
              d'écran : la seconde n'est qu'un fragment visuel. */}
          <svg
            className="arcf-brand__svg"
            viewBox="0 0 1000 250"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <CreamStops id={stackedCreamId} from={LINE_1_END} to={1} height={250} />
              <RedStops id={stackedRedId} from={LINE_1_END} to={1} height={250} />
            </defs>
            <text
              className="arcf-brand__text"
              x="10"
              y="210"
              textLength="980"
              lengthAdjust="spacingAndGlyphs"
            >
              <tspan className="arcf-brand__italic" fill={`url(#${stackedRedId})`}>
                Red
              </tspan>
              <tspan
                className="arcf-brand__italic"
                fill={`url(#${stackedCreamId})`}
                xmlSpace="preserve"
              >
                {" Cars"}
              </tspan>
            </text>
          </svg>
        </div>
      </div>

      {/* ——— DESKTOP : une seule ligne ——— */}
      <div className="arcf-brand__inline">
        <div className="arcf-brand__line arcf-brand__line--1">
          <svg
            className="arcf-brand__svg"
            viewBox="0 0 1000 190"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Ahmed Red Cars"
            focusable="false"
          >
            <defs>
              <CreamStops id={inlineCreamId} from={0} to={1} height={190} />
              <RedStops id={inlineRedId} from={0} to={1} height={190} />
            </defs>
            {/* Un seul texte : `textLength` répartit la largeur sur les
                trois fragments. « Ahmed » garde le contour, « Red Cars »
                l'italique et ses deux remplissages — les styles de la
                version mobile, alignés sur une seule ligne de base. */}
            <text
              className="arcf-brand__text"
              x="10"
              y="118"
              textLength="980"
              lengthAdjust="spacingAndGlyphs"
            >
              <tspan
                className="arcf-brand__outline"
                stroke={`url(#${inlineCreamId})`}
                vectorEffect="non-scaling-stroke"
              >
                Ahmed
              </tspan>
              <tspan className="arcf-brand__italic" fill={`url(#${inlineRedId})`}>
                {" Red"}
              </tspan>
              <tspan
                className="arcf-brand__italic"
                fill={`url(#${inlineCreamId})`}
                xmlSpace="preserve"
              >
                {" Cars"}
              </tspan>
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
