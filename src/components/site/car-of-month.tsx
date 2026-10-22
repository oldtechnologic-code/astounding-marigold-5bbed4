"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { Eyebrow } from "@/components/site/eyebrow";
import { useI18n } from "@/components/site/i18n-provider";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { carOfMonth, carOfMonthPrice } from "@/lib/car-of-month";
import { fill } from "@/lib/messages";
import { formatNumber } from "@/lib/format";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   VOITURE DU MOIS — « la plus demandée » (accueil, sous « Notre flotte »).
   ------------------------------------------------------------
   Curseur oblique extérieur / intérieur : la photo extérieure est
   le fond, l'intérieur est révélé par un clip-path oblique piloté
   par `--vdm-p` (8 → 92 %, départ 50 %). Glisser (doigt, souris),
   toucher simple = bascule d'un côté à l'autre, flèches du clavier
   sur la poignée (role="slider"). `touch-action: pan-y` : le
   défilement vertical de la page reste libre sur la photo.
   Indice automatique UNE fois, quand la photo est visible à 50 %.
   Sous `prefers-reduced-motion` : ni indice, ni animation.
   La voiture (nom, prix, photos, lien) vient de lib/car-of-month.ts.

   RTL : la scène reste LTR (le comparateur est une image, pas du
   texte) ; les libellés « Extérieur » / « Intérieur » restent donc
   à gauche / à droite, du même côté que la photo qu'ils nomment.
   Leurs textes, eux, suivent la direction de la langue.
   ============================================================ */

const P_MIN = 8;
const P_MAX = 92;
/** Position initiale : AU CENTRE (50 %) — moitié extérieur à gauche,
 *  moitié intérieur à droite, trait et poignée centrés. */
const P_START = 50;
const KEY_STEP = 6;
const FALLBACK_PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

const clamp = (v: number) => Math.max(P_MIN, Math.min(P_MAX, v));
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

const MONTH_LOCALES = { fr: "fr-FR", en: "en-GB", ar: "ar-MA-u-nu-latn" } as const;

export function CarOfMonthSection({ vehicles, phone }: { vehicles: PublicVehicle[]; phone?: string }) {
  const { t, locale, dir } = useI18n();
  const c = t.carOfMonth;
  const liveVehicles = useLiveVehicles(vehicles);
  const price = useMemo(() => carOfMonthPrice(liveVehicles), [liveVehicles]);

  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const pos = useRef(P_START);
  const raf = useRef(0);
  const drag = useRef<{ x0: number; p0: number; moved: boolean } | null>(null);
  const [touched, setTouched] = useState(false);
  const touchedRef = useRef(false);
  /** Indice de découverte : un seul passage à l'entrée dans l'écran. */
  const [hinting, setHinting] = useState(false);
  const [month, setMonth] = useState("");
  /** Côté affiché par le comparateur : pilote les libellés-sélecteurs. */
  const [side, setSide] = useState<"ext" | "int">(P_START > 50 ? "ext" : "int");

  // Mois courant, dans la langue active, chiffres latins (après hydratation :
  // aucun écart serveur / navigateur au changement de mois).
  useEffect(() => {
    setMonth(
      new Intl.DateTimeFormat(MONTH_LOCALES[locale], { month: "long", year: "numeric" }).format(new Date()),
    );
  }, [locale]);

  const set = (v: number) => {
    pos.current = clamp(v);
    stageRef.current?.style.setProperty("--vdm-p", String(pos.current));
    handleRef.current?.setAttribute("aria-valuenow", String(Math.round(pos.current)));
    const nextSide: "ext" | "int" = pos.current > 50 ? "ext" : "int";
    if (nextSide !== side) setSide(nextSide);
  };

  const animateTo = (to: number, ms: number, done?: () => void) => {
    cancelAnimationFrame(raf.current);
    const from = pos.current;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      set(from + (to - from) * ease(k));
      if (k < 1) raf.current = requestAnimationFrame(step);
      else done?.();
    };
    raf.current = requestAnimationFrame(step);
  };

  const markUsed = () => {
    setHinting(false);
    if (touchedRef.current) return;
    touchedRef.current = true;
    setTouched(true);
  };

  // Indice unique à 50 % de visibilité (rien sous mouvement réduit).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    let hintTimer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        if (reduced) return;
        timer = window.setTimeout(() => {
          if (touchedRef.current) return;
          /* Petit mouvement unique 50 → 58 → 50 : la poignée montre qu'elle
             est glissable, sans jamais partir de 0 % ou de 100 %. */
          setHinting(true);
          hintTimer = window.setTimeout(() => setHinting(false), 1500);
          animateTo(58, 650, () => {
            if (!touchedRef.current) animateTo(P_START, 650);
          });
        }, 700);
      },
      { threshold: 0.5 },
    );
    io.observe(stage);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      window.clearTimeout(hintTimer);
      cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    cancelAnimationFrame(raf.current);
    drag.current = { x0: e.clientX, p0: pos.current, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    markUsed();
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    if (Math.abs(dx) > 5) d.moved = true;
    if (d.moved) set(d.p0 + (dx / e.currentTarget.offsetWidth) * 100);
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (d && !d.moved) animateTo(pos.current > 50 ? 18 : 82, 700);
    drag.current = null;
  };
  const onPointerCancel = () => {
    drag.current = null;
  };
  /* Flèches : la scène est LTR dans toutes les langues, la carte
     (gauche) reste donc associée à « Extérieur » et la droite à
     « Intérieur » — même repère visuel en FR, EN et AR. */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = pos.current - KEY_STEP;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = pos.current + KEY_STEP;
    else if (e.key === "Home") next = P_MIN;
    else if (e.key === "End") next = P_MAX;
    if (next === null) return;
    e.preventDefault();
    cancelAnimationFrame(raf.current);
    markUsed();
    set(next);
  };

  // « Réserver » : même action que la barre fixe (défilement vers le
  // formulaire #reservation). Si le formulaire est absent de la page (ou
  // sans JavaScript), le lien ouvre WhatsApp avec un message pré-rempli
  // mentionnant la voiture du mois, dans la langue active.
  const scrollToBooking = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const target = carOfMonth.bookingHref.replace(/^#/, "");
    const card = document.getElementById(target);
    if (!card) return;
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (window.location.hash !== carOfMonth.bookingHref) {
      window.history.pushState(null, "", carOfMonth.bookingHref);
    }
  };

  const digits = (phone || FALLBACK_PHONE).replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(fill(c.whatsappMsg, { car: carOfMonth.name }))}`;

  /* Nom en superposition : marque en petites capitales, modèle en gros. */
  const [brand = "", model = ""] = carOfMonth.name.split(" ");

  const switchSide = (p: number) => {
    markUsed();
    animateTo(p, 700);
  };

  const stageClassName = ["vdm-stage", touched && "is-touched", hinting && "is-hinting"]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      id="voiture-du-mois"
      aria-labelledby="vdm-title"
      className="vdm-section section-y--bottom bg-background pt-0"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* En-tête de section, même langage que « Notre flotte ». */}
        <div className="fleet-head">
          <div className="fleet-head__text">
            <Eyebrow className="fleet-section__eyebrow">{month}</Eyebrow>
            <h2 id="vdm-title" className="arc-section-title fleet-head__title">
              {c.eyebrow}
            </h2>
            <p className="fleet-section__description fleet-head__desc">{c.subtitle}</p>
          </div>
        </div>

        <div className="vdm-card">
          <div
            ref={stageRef}
            dir="ltr"
            className={stageClassName}
            style={{ "--vdm-p": P_START } as CSSProperties}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          >
            <div className="vdm-layer vdm-layer--ext">
              <Image
                src={carOfMonth.exterior.src}
                width={carOfMonth.exterior.width}
                height={carOfMonth.exterior.height}
                alt={c.exteriorAlt}
                loading="lazy"
                decoding="async"
                sizes="(min-width: 1280px) 1152px, 100vw"
                draggable={false}
              />
            </div>
            <div className="vdm-layer vdm-layer--int">
              <Image
                src={carOfMonth.interior.src}
                width={carOfMonth.interior.width}
                height={carOfMonth.interior.height}
                alt={c.interiorAlt}
                loading="lazy"
                decoding="async"
                sizes="(min-width: 1280px) 1152px, 100vw"
                draggable={false}
              />
            </div>
            {/* Dégradé sombre : assoit le titre, les libellés et la poignée
                sur la photo, quel que soit l'endroit où le curseur s'arrête. */}
            <div className="vdm-scrim" aria-hidden="true" />
            <div className="vdm-line" aria-hidden="true">
              <i />
            </div>
            <div
              ref={handleRef}
              className="vdm-handle"
              tabIndex={0}
              role="slider"
              aria-label={c.sliderLabel}
              aria-valuemin={P_MIN}
              aria-valuemax={P_MAX}
              aria-valuenow={P_START}
              aria-orientation="horizontal"
              onKeyDown={onKeyDown}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
              </svg>
            </div>
            <p className="vdm-badge" dir={dir}>
              <span className="vdm-badge__star" aria-hidden="true">★</span>
              {c.mostRequested}
            </p>
            <p className="vdm-hint" dir={dir} aria-hidden={touched}>
              {c.hint}
            </p>
            <div className="vdm-labels">
              <button
                type="button"
                className="vdm-pill"
                dir={dir}
                aria-pressed={side === "ext"}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => switchSide(82)}
              >
                {c.exterior}
              </button>
              <button
                type="button"
                className="vdm-pill"
                dir={dir}
                aria-pressed={side === "int"}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => switchSide(18)}
              >
                {c.interior}
              </button>
            </div>
            <div className="vdm-caption" dir="ltr" aria-hidden="true">
              <span className="vdm-caption__brand">{brand}</span>
              <span className="vdm-caption__model">{model}</span>
            </div>
          </div>

          {/* Bloc d'infos : prix à gauche, « Réserver » sur tout le reste,
              puis la réassurance alignée à gauche sur la marge du prix. */}
          <div className="fleet-slide__info" dir={dir}>
            <div className="fleet-slide__buy">
              <div className="vdm-price">
                <p className="vdm-price__from">{t.common.from}</p>
                {/* Prix : MÊMES classes que la section Showroom
                    (showroom.css) — aucun style dupliqué. */}
                <p className="showroom__price">
                  <span className="tnum">{formatNumber(price, locale)}</span>{" "}
                  <span className="showroom__unit">
                    {t.common.mad} {t.home.fleetCardPerDay}
                  </span>
                </p>
              </div>
              <a
                href={waHref}
                onClick={scrollToBooking}
                target="_blank"
                rel="noopener noreferrer"
                /* Même pilule dorée que tous les boutons principaux du site
                   (`.btn-primary` — dégradé --gold-light → --gold, texte noir).
                   SANS cette classe, la règle gabarit `.fleet-slide__cta` ne
                   pose que mesures et rayon : le fond doré n'était pas peint. */
                className="fleet-slide__cta btn-primary"
              >
                {t.common.reserve}
              </a>
            </div>
            <p className="fleet-slide__reassure">
              <Check className="vdm-reassure__icon" size={14} strokeWidth={2.6} aria-hidden="true" />
              <span>{t.home.fleetReassurance}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
