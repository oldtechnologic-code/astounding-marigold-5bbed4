/** Deliberate, reduced-motion-aware choreography for the homepage Hero. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function createHeroMotion(root: HTMLElement): () => void {
  const media = root.querySelector<HTMLElement>(".arc-hero__media");
  const brand = root.querySelector<HTMLElement>(".arc-hero__brand");
  const eyebrow = root.querySelector<HTMLElement>(".arc-hero__eyebrow");
  const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-arc-line]"));
  const sub = root.querySelector<HTMLElement>(".arc-hero__sub");
  const controls = Array.from(root.querySelectorAll<HTMLElement>(
    ".arc-hero__bar--sheet, .arc-hero__bar--glance, .arc-hero__cta, .arc-hero__categories",
  ));
  const cta = root.querySelector<HTMLElement>(".arc-hero__cta");

  let removePointerListeners: (() => void) | undefined;
  const context = gsap.context(() => {
    const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });
    if (media) {
      entrance.fromTo(
        media,
        { clipPath: "inset(0 0 0 100%)" },
        { clipPath: "inset(0 0 0 0)", duration: 1.25, ease: "power2.inOut" },
        0,
      );
    }
    if (brand) entrance.fromTo(brand, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.62 }, 0.22);
    if (eyebrow) entrance.fromTo(eyebrow, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55 }, 0.38);
    if (lines.length) {
      entrance.fromTo(
        lines,
        { yPercent: 110, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: 0.86, stagger: 0.13, ease: "power4.out" },
        0.48,
      );
    }
    if (sub) entrance.fromTo(sub, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.64 }, 0.82);
    if (controls.length) {
      entrance.fromTo(
        controls,
        { y: 14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.58, stagger: 0.1 },
        1.02,
      );
    }

    if (media) {
      gsap.fromTo(
        media,
        { yPercent: 0 },
        {
          yPercent: -2.4,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        },
      );
    }

    const fadeOut = (target: HTMLElement | null, distance: number, end: string) => {
      if (!target) return;
      gsap.to(target, {
        opacity: 0,
        yPercent: distance,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end, scrub: 0.45 },
      });
    };
    fadeOut(root.querySelector<HTMLElement>(".arc-hero__copy"), -5, "64% top");
    fadeOut(root.querySelector<HTMLElement>(".arc-hero__foot"), -8, "58% top");

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (cta && finePointer.matches) {
      const xTo = gsap.quickTo(cta, "x", { duration: 0.38, ease: "power3.out" });
      const yTo = gsap.quickTo(cta, "y", { duration: 0.38, ease: "power3.out" });
      const onMove = (event: PointerEvent) => {
        const rect = cta.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        xTo(gsap.utils.clamp(-1, 1, dx) * 3);
        yTo(gsap.utils.clamp(-1, 1, dy) * 2);
      };
      const onLeave = () => { xTo(0); yTo(0); };
      cta.addEventListener("pointermove", onMove);
      cta.addEventListener("pointerleave", onLeave);
      cta.addEventListener("blur", onLeave);
      removePointerListeners = () => {
        cta.removeEventListener("pointermove", onMove);
        cta.removeEventListener("pointerleave", onLeave);
        cta.removeEventListener("blur", onLeave);
      };
    }
  }, root);

  return () => {
    removePointerListeners?.();
    context.revert();
    ScrollTrigger.refresh();
  };
}
