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
   par `--vdm-p` (8 → 92 %, départ 72 %). Glisser (doigt, souris),
   toucher simple = bascule d'un côté à l'autre, flèches du clavier
   sur la poignée (role="slider"). `touch-action: pan-y` : le
   défilement vertical de la page reste libre sur la photo.
   Démo automatique UNE fois, quand la photo est visible à 50 %.
   Sous `prefers-reduced-motion` : ni démo, ni pulsation, ni rotation.
   La voiture (nom, prix, photos, lien) vient de lib/car-of-month.ts.
   ============================================================ */

const P_MIN = 8;
const P_MAX = 92;
const P_START = 72;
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
  const [month, setMonth] = useState("");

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
    if (touchedRef.current) return;
    touchedRef.current = true;
    setTouched(true);
  };

  // Démo unique à 50 % de visibilité (rien sous mouvement réduit).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        if (reduced) return;
        timer = window.setTimeout(() => {
          if (touchedRef.current) return;
          animateTo(26, 1100, () => {
            if (!touchedRef.current) animateTo(P_START, 1000);
          });
        }, 700);
      },
      { threshold: 0.5 },
    );
    io.observe(stage);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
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

  const sealWord = locale === "ar" ? c.mostRequested : c.mostRequested.toLocaleUpperCase(locale);
  const sealText = locale === "ar" ? `${sealWord} ✦ ${sealWord} ✦ ${sealWord} ✦ ` : `${sealWord} ✦ ${sealWord} ✦ `;
  const comma = locale === "ar" ? "،" : ",";

  return (
    <section
      id="voiture-du-mois"
      aria-labelledby="vdm-title"
      className="vdm-section bg-background pt-[22px] pb-6 sm:pt-6 sm:pb-8 lg:pt-8 lg:pb-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="vdm-card">
          <div
            ref={stageRef}
            dir="ltr"
            className={touched ? "vdm-stage is-touched" : "vdm-stage"}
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
                sizes="(min-width: 768px) 50vw, 100vw"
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
                sizes="(min-width: 768px) 50vw, 100vw"
                draggable={false}
              />
            </div>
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
            <p className="vdm-hint" dir={dir} aria-hidden={touched}>
              {c.hint}
            </p>
            <div className="vdm-labels" aria-hidden="true">
              <span dir={dir}>{c.exterior}</span>
              <span dir={dir}>{c.interior}</span>
            </div>
            <div className="vdm-seal" aria-hidden="true">
              <svg viewBox="0 0 100 100">
                <defs>
                  <path id="vdm-seal-path" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0" />
                </defs>
                <circle cx="50" cy="50" r="48" className="vdm-seal__disc" />
                <text className="vdm-seal__text">
                  <textPath href="#vdm-seal-path">{sealText}</textPath>
                </text>
              </svg>
              <b>N°1</b>
            </div>
          </div>

          <div className="vdm-info" dir={dir}>
            <p className="vdm-kicker">
              <i aria-hidden="true" />
              <span>
                {c.eyebrow}
                {month ? `${comma} ` : ""}
                <span className="vdm-month">{month}</span>
              </span>
            </p>
            <h2 id="vdm-title" className="vdm-title">
              <span dir="ltr">{carOfMonth.name}</span>
            </h2>
            <span className="sr-only">{c.mostRequested}</span>
            <div className="vdm-row">
              <p className="vdm-price">
                <small>{t.common.from}</small>
                <b className="tnum">{formatNumber(price, locale)}</b>
                <span>
                  {t.common.mad} {t.home.fleetCardPerDay}
                </span>
              </p>
              <a
                href={waHref}
                onClick={scrollToBooking}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary btn-primary--on-dark vdm-cta"
              >
                {t.common.reserve}
              </a>
            </div>
            <ul className="vdm-perks">
              {t.home.selectionPhotoOverlay.proofs.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
