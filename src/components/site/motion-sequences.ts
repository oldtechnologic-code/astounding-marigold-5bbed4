import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* This module is dynamically imported only for motion-enabled public pages. */
gsap.registerPlugin(ScrollTrigger);

function seconds(name: string, fallback: number) {
  const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}

/** Sections already on screen are left alone: a late chunk must never hide or
 * jump content that a visitor has already started reading. */
function stillAhead(element: Element) {
  return element.getBoundingClientRect().top > window.innerHeight * 0.9;
}

export function createMotionSequences(): () => void {
  const main = document.querySelector("main");
  if (!main) return () => {};

  const reveal = seconds("--arc-motion-reveal", 0.72);
  const cinematic = seconds("--arc-motion-cinematic", 1.15);
  const stagger = seconds("--arc-motion-stagger", 0.08);
  const direction = document.documentElement.dir === "rtl" ? -1 : 1;
  const ease = "power3.out";

  // A mask entrance and a scrub may share a visual. GSAP's individual
  // revert snapshots can otherwise restore an intermediate transform when
  // motion is turned off mid-scroll. Remember just the presentation
  // properties we own, before either animation is installed.
  const properties = ["transform", "transform-origin", "translate", "rotate", "scale", "opacity", "clip-path", "--arc-route-progress"];
  const targets = main.querySelectorAll<HTMLElement>([
    ".fleet-section .arc-section-head__title", ".fleet-section .arc-section-head__eyebrow", ".fleet-section .fleet-tile__media",
    ".airport-home .arc-section-head__title", ".airport-home .arc-section-head__desc", ".airport-card__visual",
    ".vdm-section .arc-section-head__title", ".vdm-layer img",
    ".showroom .arc-section-head__title", ".showroom__stage", ".showroom__details-inner",
    ".arc-intent__photo", ".atouts-section .atouts-card__media",
    ".frise__step", ".frise__num", ".frise__body",
    ".ch-media__frame", ".ch-photo__frame",
  ].join(","));
  const originals = [...targets].map((element) => ({
    element,
    values: properties.map((property) => ({
      property,
      value: element.style.getPropertyValue(property),
      priority: element.style.getPropertyPriority(property),
    })),
  }));
  const context = gsap.context(() => {}, main);
  const restore = () => {
    context.revert();
    for (const { element, values } of originals) {
      for (const { property, value, priority } of values) {
        if (value) element.style.setProperty(property, value, priority);
        else element.style.removeProperty(property);
      }
    }
  };
  try {
    context.add(() => {
      /* 01 / Collection: the editorial rule leads the headline; the actual
         vehicle photographs open in sequence, independently of their links. */
      const fleet = main.querySelector<HTMLElement>(".fleet-section");
      if (fleet && stillAhead(fleet)) {
        const title = fleet.querySelector(".arc-section-head__title");
        const eyebrow = fleet.querySelector(".arc-section-head__eyebrow");
        const photos = fleet.querySelectorAll(".fleet-tile:not([data-fleet-clone]) .fleet-tile__media");
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: fleet, start: "top 86%", once: true },
          defaults: { ease, immediateRender: false },
        });
        if (eyebrow) timeline.from(eyebrow, { x: -18 * direction, opacity: 0.75, duration: reveal }, 0);
        if (title) timeline.from(title, { x: -26 * direction, opacity: 0.82, duration: cinematic }, 0.08);
        if (photos.length) timeline.from(photos, {
          clipPath: "inset(12% 0% 0% 0% round 10px)",
          duration: cinematic,
          stagger: { each: stagger, amount: Math.min(0.32, Math.max(0, photos.length - 1) * stagger) },
        }, 0.2);
      }

      /* 02 / Arrival: a directional curtain on the image only, plus a subtle
         scroll-linked drift behind the carousel's fully usable controls. */
      const airport = main.querySelector<HTMLElement>(".airport-home");
      const airportVisual = airport?.querySelector<HTMLElement>(".airport-card__visual");
      if (airport && airportVisual) {
        if (stillAhead(airport)) {
          const title = airport.querySelector(".arc-section-head__title");
          const desc = airport.querySelector(".arc-section-head__desc");
          const timeline = gsap.timeline({
            scrollTrigger: { trigger: airport, start: "top 84%", once: true },
            defaults: { ease, immediateRender: false },
          });
          if (title) timeline.from(title, { y: 24, opacity: 0.82, duration: cinematic }, 0);
          if (desc) timeline.from(desc, { y: 15, opacity: 0.82, duration: reveal }, 0.14);
          timeline.from(airportVisual, {
            clipPath: direction === 1 ? "inset(0% 20% 0% 0%)" : "inset(0% 0% 0% 20%)",
            duration: cinematic,
          }, 0.05);
        }
        gsap.fromTo(airportVisual, { yPercent: -4, scale: 1.1 }, {
          yPercent: 4,
          scale: 1.1,
          ease: "none",
          immediateRender: false,
          scrollTrigger: { trigger: airport, start: "top bottom", end: "bottom top", scrub: 0.65 },
        });
      }

      /* 03 / Car of the month: two existing photographs settle together. The
         comparison mask, slider, drag handlers and price are never touched. */
      const month = main.querySelector<HTMLElement>(".vdm-section");
      if (month && stillAhead(month)) {
        const photos = month.querySelectorAll(".vdm-layer img");
        const title = month.querySelector(".arc-section-head__title");
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: month, start: "top 85%", once: true },
          defaults: { ease, immediateRender: false },
        });
        if (title) timeline.from(title, { y: 18, opacity: 0.84, duration: reveal }, 0);
        if (photos.length) timeline.from(photos, { scale: 1.08, duration: cinematic, stagger }, 0.12);
      }

      /* 04 / Showroom: the 3D wheel is revealed as a framed object; its live
         details settle after the scene. Keyboard, swipe and autoplay controls
         remain fully interactive throughout. */
      const showroom = main.querySelector<HTMLElement>(".showroom");
      if (showroom && stillAhead(showroom)) {
        const title = showroom.querySelector(".arc-section-head__title");
        const stage = showroom.querySelector<HTMLElement>(".showroom__stage");
        const details = showroom.querySelector(".showroom__details-inner");
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: showroom, start: "top 84%", once: true },
          defaults: { ease, immediateRender: false },
        });
        if (title) timeline.from(title, { x: -22 * direction, opacity: 0.82, duration: reveal }, 0);
        if (stage) timeline.from(stage, { clipPath: "inset(0% 0% 12% 0% round 14px)", duration: cinematic }, 0.12);
        if (details) timeline.from(details, { y: 16, opacity: 0.82, duration: reveal }, 0.22);
      }

      /* 05 / Travel advisor: actual destination photography opens with a
         directional mask, one image after another, without moving the form. */
      const advisor = main.querySelector<HTMLElement>(".arc-advisor");
      if (advisor && stillAhead(advisor)) {
        const photos = advisor.querySelectorAll<HTMLElement>(".arc-intent__photo");
        if (photos.length) {
          gsap.from(photos, {
            clipPath: direction === 1 ? "inset(0% 0% 0% 28%)" : "inset(0% 28% 0% 0%)",
            duration: cinematic,
            stagger: { each: stagger, amount: Math.min(0.36, Math.max(0, photos.length - 1) * stagger) },
            immediateRender: false,
            scrollTrigger: { trigger: advisor, start: "top 82%", once: true },
          });
        }
      }

      /* 06 / Atouts: the fleet photograph gets one short aperture reveal. */
      const atouts = main.querySelector<HTMLElement>(".atouts-section");
      const atoutsPhoto = atouts?.querySelector<HTMLElement>(".atouts-card__media");
      if (atouts && atoutsPhoto && stillAhead(atouts)) {
        gsap.from(atoutsPhoto, {
          clipPath: "inset(0% 0% 18% 0%)",
          duration: cinematic,
          immediateRender: false,
          scrollTrigger: { trigger: atouts, start: "top 84%", once: true },
        });
      }

      /* 07 / The booking steps: each number and its copy take their turn while
         the connecting route draws with the visitor's scroll. */
      const process = main.querySelector<HTMLElement>(".frise-section");
      if (process && stillAhead(process)) {
        process.querySelectorAll<HTMLElement>(".frise__step").forEach((step) => {
          const number = step.querySelector(".frise__num");
          const body = step.querySelector(".frise__body");
          const timeline = gsap.timeline({
            scrollTrigger: { trigger: step, start: "top 88%", once: true },
            defaults: { ease, immediateRender: false },
          });
          if (number) timeline.from(number, { y: 24, opacity: 0.74, duration: reveal }, 0);
          if (body) timeline.from(body, { x: 20 * direction, opacity: 0.82, duration: reveal }, 0.08);
          if (!step.hasAttribute("data-last")) {
            gsap.fromTo(step, { "--arc-route-progress": 0.12 }, {
              "--arc-route-progress": 1,
              ease: "none",
              immediateRender: false,
              scrollTrigger: { trigger: step, start: "top 78%", end: "bottom 45%", scrub: 0.35 },
            });
          }
        });
      }

      /* 08 / Chauffeur: a restrained depth shift inside the existing crop. */
      const chauffeur = main.querySelector<HTMLElement>(".ch-section");
      if (chauffeur) {
        const visual = [...chauffeur.querySelectorAll<HTMLElement>(".ch-media__frame, .ch-photo__frame")]
          .find((element) => element.getBoundingClientRect().height > 0);
        if (visual) gsap.fromTo(visual, { yPercent: -3.5, scale: 1.1 }, {
          yPercent: 3.5,
          scale: 1.1,
          ease: "none",
          immediateRender: false,
          scrollTrigger: { trigger: chauffeur, start: "top bottom", end: "bottom top", scrub: 0.65 },
        });
      }
    });
    ScrollTrigger.refresh();
    main.dataset.motionReady = "true";
    return () => {
      restore();
      delete main.dataset.motionReady;
    };
  } catch (error) {
    // Restore any styles/triggers installed before a partial setup failed.
    restore();
    throw error;
  }
}
