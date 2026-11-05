"use client";

import { useEffect, useRef, useState } from "react";
import "./testimonial-switcher.css";

/**
 * The design's single timing source.
 *
 * 6 s (au lieu de 1,5 s) : une citation de 150 caractères se lit en 6 à 8
 * secondes. À 1 500 ms, le texte changeait sous les yeux du lecteur et les
 * transitions (700 ms) occupaient la moitié du cycle — d'où l'impression de
 * deux avis superposés en permanence. Une seule constante à rebaisser si la
 * cadence d'origine doit revenir.
 */
export const INTERVAL = 6_000;

export type TestimonialSlide = {
  quote: string;
  name: string;
  role: string;
  avatarColor?: string;
};

const AVATAR_COLORS = ["hsl(var(--avatar-olive))", "var(--brand-fill)", "var(--brand-deep)"] as const;

export const DEFAULT_TESTIMONIALS: TestimonialSlide[] = [
  {
    quote: "They shipped in a week what our last vendor quoted for a quarter. I keep re-reading the invoice.",
    name: "Noor Haddad",
    role: "HEAD OF PRODUCT",
    avatarColor: "hsl(var(--avatar-olive))",
  },
  {
    quote: "It survived our worst launch day without a single rollback. That is the whole review.",
    name: "Tomas Iriarte",
    role: "STAFF ENGINEER",
    avatarColor: "var(--brand-fill)",
  },
  {
    quote: "We stopped arguing about the design system and started using it.",
    name: "Priya Raman",
    role: "DESIGN LEAD",
    avatarColor: "var(--brand-deep)",
  },
];

type TestimonialSwitcherProps = {
  items?: TestimonialSlide[];
  lang?: string;
  dir?: "ltr" | "rtl";
  ariaLabel?: string;
  controlsLabel?: string;
};

/**
 * Switches one testimonial at a time. Pass localized items, language and
 * direction to reuse the same accessible UI in each site locale.
 */
export function TestimonialSwitcher({
  items = DEFAULT_TESTIMONIALS,
  lang = "en",
  dir = "ltr",
  ariaLabel = "Customer testimonials",
  controlsLabel = "Choose a testimonial",
}: TestimonialSwitcherProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [timerReset, setTimerReset] = useState(0);
  const [motionAllowed, setMotionAllowed] = useState(true);

  // Keep automatic rotation off when the visitor asks for reduced motion.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotionAllowed(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // INTERVAL is a fixed cadence; a manual avatar pick restarts the cadence.
  useEffect(() => {
    if (!motionAllowed || items.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % items.length);
    }, INTERVAL);
    return () => window.clearInterval(timer);
  }, [items.length, motionAllowed, timerReset]);

  if (items.length === 0) return null;
  const currentIndex = activeIndex % items.length;

  const choose = (nextIndex: number) => {
    setActiveIndex(nextIndex);
    setTimerReset((value) => value + 1);
  };

  /* Balayage horizontal (tactile) : un glissement franc fait passer au
     témoignage précédent / suivant. Le sens suit la direction du document
     (en RTL, glisser vers la droite avance). Le balayage vertical reste
     rendu au navigateur : on ne verrouille le geste qu'une fois l'axe
     horizontal clairement engagé. */
  const swipe = useRef<{ x: number; y: number; locked: boolean } | null>(null);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;
    swipe.current = { x: event.clientX, y: event.clientY, locked: false };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.locked && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
      start.locked = true;
    }
  };

  const endSwipe = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
    const forward = dir === "rtl" ? dx > 0 : dx < 0;
    choose((currentIndex + (forward ? 1 : -1) + items.length) % items.length);
  };

  return (
    <section
      id="temoignages"
      aria-labelledby="testimonial-title"
      data-surface="dark"
      className="testimonial-switcher group/testimonial bg-background py-14 text-ink sm:py-20"
      lang={lang}
      dir={dir}
      aria-label={ariaLabel}
    >
      <div
        className="testimonial-switcher__card"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endSwipe}
        onPointerCancel={() => {
          swipe.current = null;
        }}
      >
        <div className="testimonial-switcher__stack">
          {/* UNE SEULE CELLULE DE GRILLE : toutes les citations y vivent, la
              plus haute donne la hauteur du bloc. Aucune mesure JS, aucun
              empilement absolu — donc aucun décalage (CLS) et plus aucun
              débordement de la citation sur le nom et les points. */}
          <div className="testimonial-switcher__quote-region">
            <span className="testimonial-switcher__ornament testimonial-switcher__ornament--open" aria-hidden="true">“</span>
            {items.map((item, index) => (
              <blockquote
                key={`${item.name}-${index}`}
                className="testimonial-switcher__quote"
                data-active={index === currentIndex}
                aria-hidden={index !== currentIndex}
              >
                {item.quote}
              </blockquote>
            ))}
            <span className="testimonial-switcher__ornament testimonial-switcher__ornament--close" aria-hidden="true">”</span>
          </div>

          <div className="testimonial-switcher__meta" aria-live="off">
            <div className="testimonial-switcher__role-region">
              {items.map((item, index) => (
                <p
                  className="testimonial-switcher__role"
                  data-active={index === currentIndex}
                  aria-hidden={index !== currentIndex}
                  key={`role-${item.name}-${index}`}
                >
                  {item.role}
                </p>
              ))}
            </div>
          </div>

          <div className="testimonial-switcher__rail-wrap">
            <div className="testimonial-switcher__rail" role="group" aria-label={controlsLabel}>
              {items.map((item, index) => (
                <button
                  className={`testimonial-switcher__avatar${index === currentIndex ? " is-active" : ""}`}
                  type="button"
                  aria-label={`${item.name} — ${item.role}`}
                  aria-pressed={index === currentIndex}
                  key={`avatar-${item.name}-${index}`}
                  onClick={() => choose(index)}
                >
                  <span
                    className="testimonial-switcher__avatar-face"
                    style={{
                      backgroundColor:
                        item.avatarColor || AVATAR_COLORS[index % AVATAR_COLORS.length],
                    }}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="testimonial-switcher__person"
                      focusable="false"
                    >
                      <circle cx="12" cy="8" r="4" fill="currentColor" />
                      <path d="M4.5 20a7.5 7.5 0 0 1 15 0v1h-15z" fill="currentColor" />
                    </svg>
                  </span>
                  <span
                    className="testimonial-switcher__name"
                    aria-hidden={index !== currentIndex}
                  >
                    {item.name}
                  </span>
                </button>
              ))}
            </div>

            {/* Le nom du témoin actif : une copie EN FLUX, centrée sous la
                rangée de points. Les boutons portent déjà le nom et le rôle
                dans leur `aria-label` ; ce bloc est Purement visuel.
                (Variante « carte noire » : masqué par défaut dans
                testimonial-switcher.css, activé par home-layout.css.) */}
            <div className="testimonial-switcher__name-region" aria-hidden="true">
              {items.map((item, index) => (
                <p
                  className="testimonial-switcher__name-current"
                  data-active={index === currentIndex}
                  key={`current-name-${item.name}-${index}`}
                >
                  {item.name}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
