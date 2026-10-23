"use client";

import {
  useCallback,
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
import { Check, Fuel, Luggage, Settings2, Users } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { useI18n } from "@/components/site/i18n-provider";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import {
  carOfMonth,
  carOfMonthAvailable,
  carOfMonthPrice,
  carOfMonthSpecs,
} from "@/lib/car-of-month";
import { specLabels } from "@/lib/vehicle-labels";
import { fill } from "@/lib/messages";
import { formatDateShortMonth, formatNumber } from "@/lib/format";
import { readBookingDates } from "@/lib/booking-dates";
import { cn } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   VOITURE DU MOIS — « la plus demandée » (accueil, sous « Notre flotte »).
   ------------------------------------------------------------
   Curseur oblique extérieur / intérieur : la photo extérieure est
   le fond, l'intérieur est révélé par un clip-path oblique piloté
   par `--vdm-p` (8 → 92 %, départ 50 %). Glisser (doigt, souris),
   toucher simple = bascule d'un côté à l'autre, flèches du clavier
   sur la poignée (role="slider", aria-label). `touch-action: pan-y`
   (car-of-month.css) : le défilement vertical de la page reste libre
   sur la photo.
   Au PREMIER affichage dans le viewport, la poignée fait UN court
   va-et-vient (droite → gauche → centre) : une seule fois, jamais
   sous `prefers-reduced-motion`, et interrompu au premier geste.
   Les pastilles « Extérieur » / « Intérieur » suivent la position du
   curseur ; un clic glisse vers le côté choisi.

   Sous la photo : la rangée des 4 caractéristiques (places, boîte,
   carburant, bagages). Les valeurs viennent du véhicule de la flotte
   rapproché (mêmes règles que le prix) ; les champs absents sont
   déclarés dans lib/car-of-month.ts (`specs`) et jamais inventés.
   La pastille « Disponible dès aujourd'hui », près du prix, n'apparaît
   que si les données portent une disponibilité.

   « Réserver » ouvre WhatsApp dans un nouvel onglet : le message contient
   le nom de la voiture et, quand le formulaire en a une, la sélection de
   dates courante (lib/booking-dates.ts — aucune date inventée).

   RTL : la scène reste LTR (le comparateur est une image, pas du
   texte) ; les libellés « Extérieur » / « Intérieur » restent donc
   à gauche / à droite, du même côté que la photo qu'ils nomment.
   Leurs textes, eux, suivent la direction de la langue — comme la
   rangée de caractéristiques et le bloc prix / bouton.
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

/** Côté lisible du comparateur. `null` au centre exact : les deux photos
 *  sont visibles à parts égales, aucune pastille n'est « enfoncée ». */
type Side = "ext" | "int";
const sideFromPosition = (p: number): Side | null => (p > 50 ? "ext" : p < 50 ? "int" : null);

export function CarOfMonthSection({ vehicles, phone }: { vehicles: PublicVehicle[]; phone?: string }) {
  const { t, locale, dir } = useI18n();
  const c = t.carOfMonth;
  const labels = specLabels(locale);
  const liveVehicles = useLiveVehicles(vehicles);
  const price = useMemo(() => carOfMonthPrice(liveVehicles), [liveVehicles]);
  const specs = useMemo(() => carOfMonthSpecs(liveVehicles), [liveVehicles]);
  const available = useMemo(() => carOfMonthAvailable(liveVehicles), [liveVehicles]);

  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const pos = useRef(P_START);
  const raf = useRef(0);
  const drag = useRef<{ x0: number; p0: number; moved: boolean } | null>(null);
  const touchedRef = useRef(false);
  const [touched, setTouched] = useState(false);
  /** Indice de découverte : un seul passage à l'entrée dans l'écran. */
  const [hinting, setHinting] = useState(false);
  const [month, setMonth] = useState("");
  /** Côté affiché par le comparateur : pilote les libellés-sélecteurs. */
  const [side, setSide] = useState<Side | null>(null);

  // Mois courant, dans la langue active, chiffres latins (après hydratation :
  // aucun écart serveur / navigateur au changement de mois).
  useEffect(() => {
    setMonth(
      new Intl.DateTimeFormat(MONTH_LOCALES[locale], { month: "long", year: "numeric" }).format(new Date()),
    );
  }, [locale]);

  const set = useCallback((v: number) => {
    const next = clamp(v);
    pos.current = next;
    stageRef.current?.style.setProperty("--vdm-p", String(next));
    handleRef.current?.setAttribute("aria-valuenow", String(Math.round(next)));
    const nextSide = sideFromPosition(next);
    setSide((prev) => (prev === nextSide ? prev : nextSide));
  }, []);

  const animateTo = useCallback(
    (to: number, ms: number, done?: () => void) => {
      cancelAnimationFrame(raf.current);
      /* Mouvement réduit : on va directement au côté choisi — le geste
         reste possible, seule l'animation disparaît. */
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        set(to);
        done?.();
        return;
      }
      const from = pos.current;
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        set(from + (to - from) * ease(k));
        if (k < 1) raf.current = requestAnimationFrame(step);
        else done?.();
      };
      raf.current = requestAnimationFrame(step);
    },
    [set],
  );

  const markUsed = useCallback(() => {
    setHinting(false);
    if (touchedRef.current) return;
    touchedRef.current = true;
    setTouched(true);
  }, []);

  // Indice UNIQUE à la première apparition dans le viewport (rien sous
  // mouvement réduit) : un court va-et-vient de la poignée, droite → gauche
  // → centre, environ 1,6 s. Le moindre geste l'interrompt pour de bon.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    let hintTimer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        if (reduced.matches) return;
        timer = window.setTimeout(() => {
          if (touchedRef.current || reduced.matches) return;
          setHinting(true);
          hintTimer = window.setTimeout(() => setHinting(false), 1600);
          animateTo(60, 460, () => {
            if (touchedRef.current) return;
            animateTo(40, 640, () => {
              if (!touchedRef.current) animateTo(P_START, 460);
            });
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
  }, [animateTo]);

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

  const digits = (phone || FALLBACK_PHONE).replace(/[^0-9]/g, "");

  /* Message WhatsApp pré-rempli : nom de la voiture, puis les dates
     choisies dans le formulaire quand elles sont présentes. */
  const whatsappHref = useCallback(
    (dates: { from: string; to: string } | null) => {
      const message = [
        fill(c.whatsappMsg, { car: carOfMonth.name }),
        dates
          ? fill(c.whatsappDates, {
              from: formatDateShortMonth(dates.from, locale),
              to: formatDateShortMonth(dates.to, locale),
            })
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    },
    [c.whatsappMsg, c.whatsappDates, digits, locale],
  );

  /* WhatsApp est l'action du bouton « Réserver » (nom de la voiture +
     dates réellement choisies). Sans JavaScript, le href statique ouvre
     déjà WhatsApp avec le nom, sans les dates. */
  const onReserve = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    /* Dates réellement sélectionnées dans le formulaire (null si aucune
       n'est disponible) — voir lib/booking-dates.ts. Le href rendu par le
       serveur porte déjà le message sans dates : on ne l'enrichit que
       quand il y a quelque chose à ajouter. */
    const chosen = readBookingDates();
    if (!chosen) return;
    event.currentTarget.href = whatsappHref({ from: chosen.start, to: chosen.end });
  };

  /* Nom en superposition : marque en petites capitales, modèle en gros. */
  const [brand = "", model = ""] = carOfMonth.name.split(" ");

  const switchSide = (p: number) => {
    markUsed();
    animateTo(p, 700);
  };

  /* Rangée de caractéristiques : libellé court + valeur issue des données
     du véhicule. Valeur absente = « — » (jamais une valeur inventée). */
  const specItems = [
    { key: "seats", Icon: Users, label: c.specs.seats, value: specs.seats != null ? formatNumber(specs.seats, locale) : null },
    { key: "gearbox", Icon: Settings2, label: c.specs.gearbox, value: specs.gearbox ? labels.trans(specs.gearbox) : null },
    { key: "fuel", Icon: Fuel, label: c.specs.fuel, value: specs.fuel ? labels.fuel(specs.fuel) : null },
    { key: "luggage", Icon: Luggage, label: c.specs.luggage, value: specs.luggage != null ? formatNumber(specs.luggage, locale) : null },
  ] as const;

  const stageClassName = ["vdm-stage", touched && "is-touched", hinting && "is-hinting"]
    .filter(Boolean)
    .join(" ");

  return (
    <section id="voiture-du-mois" aria-labelledby="vdm-title" className="vdm-section" data-surface="dark" data-weight="major">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="vdm-title" eyebrow={month} title={c.eyebrow} description={c.subtitle} />
        <p className="vdm-tagline">{c.tagline}</p>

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

          {/* Panneau posé sur le bas de l'image (desktop) / sous l'image
              (mobile) : caractéristiques 2 × 2 + barre prix / Réserver. */}
          <div className="vdm-panel">
          {/* Caractéristiques : 2 × 2. */}
          <dl className="vdm-specs" dir={dir}>
            {specItems.map(({ key, Icon, label, value }) => (
              <div className="vdm-spec" key={key}>
                <Icon className="vdm-spec__icon" size={18} strokeWidth={1.9} aria-hidden="true" />
                <div className="vdm-spec__text">
                  <dt className="vdm-spec__label">{label}</dt>
                  <dd className={cn("vdm-spec__value", value == null && "is-missing")}>{value ?? "—"}</dd>
                </div>
              </div>
            ))}
          </dl>

          {/* Bloc d'infos : prix (et disponibilité) à gauche, « Réserver » sur
              tout le reste, puis la réassurance alignée sur la marge du prix. */}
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
                {available && (
                  <p className="vdm-available">
                    <span className="vdm-available__dot" aria-hidden="true" />
                    {c.availableNow}
                  </p>
                )}
              </div>
              {/* Sans JavaScript, le lien ouvre déjà WhatsApp avec le nom de
                  la voiture ; avec JavaScript, le clic y ajoute les dates
                  choisies dans le formulaire (voir `onReserve`). */}
              <a
                href={whatsappHref(null)}
                onClick={onReserve}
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
      </div>
    </section>
  );
}
