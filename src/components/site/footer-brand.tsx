"use client";

/**
 * Signature SVG du footer. Les deux versions responsives gardent le nom
 * entier accessible, et chaque SVG applique une opacité uniforme de 50 %.
 */
export function FooterBrand() {
  return (
    <div className="arcf-brand" role="img" aria-label="Ahmed Red Cars">
      <div className="arcf-brand__stack" aria-hidden="true">
        <div className="arcf-brand__line arcf-brand__line--1">
          <svg className="arcf-brand__svg" viewBox="0 0 1000 210" opacity="0.5" focusable="false" aria-hidden="true">
            <text className="arcf-brand__text arcf-brand__outline" x="10" y="195" textLength="980" lengthAdjust="spacingAndGlyphs">Ahmed</text>
          </svg>
        </div>
        <div className="arcf-brand__line arcf-brand__line--2">
          <svg className="arcf-brand__svg" viewBox="0 0 1000 250" opacity="0.5" focusable="false" aria-hidden="true">
            <text className="arcf-brand__text arcf-brand__italic" x="10" y="210" textLength="980" lengthAdjust="spacingAndGlyphs">
              <tspan fill="var(--color-brand-night, #EF4555)">Red</tspan>
              <tspan fill="#EEEEE4" xmlSpace="preserve">{" Cars"}</tspan>
            </text>
          </svg>
        </div>
      </div>

      <div className="arcf-brand__inline" aria-hidden="true">
        <div className="arcf-brand__line arcf-brand__line--1">
          <svg className="arcf-brand__svg" viewBox="0 0 1000 190" opacity="0.5" focusable="false" aria-hidden="true">
            <text className="arcf-brand__text" x="10" y="145" textLength="980" lengthAdjust="spacingAndGlyphs">
              <tspan className="arcf-brand__outline">Ahmed</tspan>
              <tspan className="arcf-brand__italic" fill="var(--color-brand-night, #EF4555)" xmlSpace="preserve">{" Red"}</tspan>
              <tspan className="arcf-brand__italic" fill="#EEEEE4" xmlSpace="preserve">{" Cars"}</tspan>
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
