"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type TouchEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";
import "./airport-home-mobile.css";

const ROTATION_INTERVAL_MS = 3500;
const BAR_PAUSE_MS = 8000;
const USER_AIRPORT_PAUSE_MS = 10000;
const MAX_AUTO_CYCLES = 4;
const SWIPE_THRESHOLD_PX = 40;
const TEXT_TRANSITION_CLEANUP_MS = 380;
const DESKTOP_PHOTO_CLEANUP_MS = 620;
const MEETING_MIN_FS_PX = 20;
const MEETING_MAX_LINES = 4;
const MEETING_LINE_HEIGHT = 1.18;

/** Photos 1200 × 1500 (4/5) attendues dans /public/images/aeroports. */
const TILE_PHOTO: Record<AirportId, string> = {
  "rabat-sale": "/images/aeroports/rabat-sale.webp",
  casablanca: "/images/aeroports/casablanca-mohammed-v.webp",
};

type RotatorSlide =
  | { kind: "meeting"; text: string; ariaLabel: string }
  | { kind: "step"; num: string; title: string; description: string; ariaLabel: string };

type AirportTransitionMode = "idle" | "auto" | "user" | "reduced";
type PhaseTextStage = "idle" | "out-auto" | "out-user" | "in";

interface PhotoTransitionState {
  from: AirportId;
  to: AirportId;
  mode: Exclude<AirportTransitionMode, "idle">;
}

/** Empêche toute coupure à l'intérieur de « rendez-vous » (U+2011 + nowrap). */
function renderNonBreakingMeeting(text: string): ReactNode {
  if (!/rendez-vous/i.test(text)) return text;
  const parts = text.split(/(rendez-vous)/gi);
  return parts.map((part, idx) =>
    /^rendez-vous$/i.test(part) ? (
      <span key={idx} className="airport-rotator__nowrap">
        {part.replace("-", "\u2011")}
      </span>
    ) : (
      part
    ),
  );
}

function RotatorStepSlide({
  slide,
  phase,
}: {
  slide: Extract<RotatorSlide, { kind: "step" }>;
  phase: "idle" | "enter" | "exit";
}) {
  return (
    <div
      className={`airport-rotator__slide airport-rotator__slide--${phase}`}
      aria-hidden={phase === "exit" ? true : undefined}
    >
      <div className="airport-rotator__head">
        <span className="airport-rotator__num" dir="ltr" aria-hidden="true">
          {slide.num}
        </span>
        <span className="airport-rotator__step-title">{slide.title}</span>
      </div>
      <p className="airport-rotator__desc">{slide.description}</p>
    </div>
  );
}

/**
 * ARRIVÉE AÉROPORT — UN SEUL GRAND VISUEL (surface `light`).
 * ------------------------------------------------------------
 * · Desktop (≥ 768 px) : visuel, étapes horizontales et bouton primaire intacts.
 * · Mobile (< 768 px) :
 *   - Partie A : légende abaissée (zone 44 % – 70 %, ≥ 28 px sous l'avion),
 *     scrim radial centré à 56 %, voiles fixes sans variation de luminosité.
 *   - Partie B : 5 phases (légende + 4 étapes de « Votre arrivée en quatre
 *     étapes »), 5 barres tactiles 44 px (pause 8 s), bloc bas-gauche fixe
 *     (`padding-right: 88 px`) avec fondu + remontée 10 px (350 ms).
 *   - Partie C : alternance automatique Rabat-Salé ↔ Casablanca uniquement en
 *     fin de cycle complet (arrêt après 4 cycles / 2 allers-retours), transition
 *     séquencée après `img.decode()`, onglets `tablist` + swipe horizontal 40 px
 *     (pause 10 s), lien pré-sélectionné `?airport=`, préchargement différé.
 */
export function AirportHomeSection({
  hasPhoto,
  tilePhotos,
}: {
  hasPhoto: boolean;
  tilePhotos: Record<AirportId, boolean>;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const copy = airportTranslations[locale];
  const path = localizedPath("/aeroport", locale);
  const isRtl = locale === "ar";

  const [selected, setSelected] = useState<AirportId>(AIRPORTS[0].id);
  const [desktopPrevAirport, setDesktopPrevAirport] = useState<AirportId | null>(null);
  const selectedRef = useRef<AirportId>(AIRPORTS[0].id);
  const desktopPhotoCleanupRef = useRef<number | null>(null);

  // Mobile 5-phase slides reusing `copy.steps` ("Votre arrivée en quatre étapes") without duplicating copy
  const slides: RotatorSlide[] = [
    { kind: "meeting", text: copy.meeting, ariaLabel: copy.home.phaseLabels[0] },
    ...copy.steps.map((step, index): RotatorSlide => {
      const num = String(index + 1).padStart(2, "0");
      const phaseLabel = copy.home.phaseLabels[(index + 1) as 1 | 2 | 3 | 4];
      return {
        kind: "step",
        num,
        title: step.title,
        description: step.description,
        ariaLabel: phaseLabel,
      };
    }),
  ];
  const slidesCount = slides.length; // 5 (Légende + 4 étapes)

  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingIndex, setExitingIndex] = useState<number | null>(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [transitionTick, setTransitionTick] = useState(0);

  // Runtime & visibility flags
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [shouldPreloadSecondary, setShouldPreloadSecondary] = useState(false);
  const [isCardVisible, setIsCardVisible] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);
  const [isFingerDown, setIsFingerDown] = useState(false);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [autoStopped, setAutoStopped] = useState(false);

  // Sequenced airport transition state (Partie C.2)
  const [isTransitioningAirport, setIsTransitioningAirport] = useState(false);
  const [photoTransition, setPhotoTransition] = useState<PhotoTransitionState | null>(null);
  const [phaseTextStage, setPhaseTextStage] = useState<PhaseTextStage>("idle");
  const [barsResetting, setBarsResetting] = useState(false);

  // Polite live announcement ONLY on user-initiated changes (Partie C.6)
  const [politeAnnouncement, setPoliteAnnouncement] = useState("");

  const activeRef = useRef(0);
  const isMobileRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const completedCyclesRef = useRef(0);
  const cleanupTimerRef = useRef<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const transitionTimersRef = useRef<number[]>([]);
  const transitionRunIdRef = useRef(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const stepViewportRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const imgRefs = useRef<Partial<Record<AirportId, HTMLImageElement | null>>>({});

  const gestureRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    active: boolean;
  } | null>(null);
  const didSwipeRef = useRef(false);

  const clearTransitionTimers = useCallback(() => {
    for (const timerId of transitionTimersRef.current) {
      window.clearTimeout(timerId);
    }
    transitionTimersRef.current = [];
  }, []);

  const scheduleTransitionTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    transitionTimersRef.current.push(id);
    return id;
  }, []);

  const pauseAutoFor = useCallback((durationMs: number) => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
    }
    setIsPausedByUser(true);
    pauseTimerRef.current = window.setTimeout(() => {
      pauseTimerRef.current = null;
      setIsPausedByUser(false);
    }, durationMs);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mqMobile = window.matchMedia("(max-width: 767.98px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncMobile = () => {
      isMobileRef.current = mqMobile.matches;
      setIsMobile(mqMobile.matches);
    };
    const syncMotion = () => {
      reducedMotionRef.current = mqMotion.matches;
      setReducedMotion(mqMotion.matches);
    };

    syncMobile();
    syncMotion();
    mqMobile.addEventListener("change", syncMobile);
    mqMotion.addEventListener("change", syncMotion);
    return () => {
      mqMobile.removeEventListener("change", syncMobile);
      mqMotion.removeEventListener("change", syncMotion);
    };
  }, []);

  // Pause automatic changes when browser tab is hidden (visibilitychange)
  useEffect(() => {
    if (typeof document === "undefined") return;
    const syncHidden = () => setIsPageHidden(document.hidden);
    syncHidden();
    document.addEventListener("visibilitychange", syncHidden);
    return () => document.removeEventListener("visibilitychange", syncHidden);
  }, []);

  // IntersectionObserver: (1) preload the other airport's photo as soon as card becomes visible
  // (never on initial page load); (2) pause auto-rotation while card is off-screen.
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof IntersectionObserver === "undefined") {
      setShouldPreloadSecondary(true);
      setIsCardVisible(true);
      return;
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldPreloadSecondary(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: "0px", threshold: 0.01 },
    );

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsCardVisible(entry.isIntersecting && entry.intersectionRatio >= 0.15);
        }
      },
      { threshold: [0, 0.15, 0.5] },
    );

    preloadObserver.observe(stageEl);
    visibilityObserver.observe(stageEl);

    return () => {
      preloadObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  // Pre-decode secondary bitmap as soon as the card enters the viewport
  useEffect(() => {
    if (!shouldPreloadSecondary) return;
    for (const item of AIRPORTS) {
      const imgEl = imgRefs.current[item.id];
      if (imgEl && typeof imgEl.decode === "function") {
        imgEl.decode().catch(() => {});
      }
    }
  }, [shouldPreloadSecondary]);

  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
      if (desktopPhotoCleanupRef.current !== null) window.clearTimeout(desktopPhotoCleanupRef.current);
      if (pauseTimerRef.current !== null) window.clearTimeout(pauseTimerRef.current);
      clearTransitionTimers();
    };
  }, [clearTransitionTimers]);

  // Fit centered caption inside 44%–70% zone without exceeding 4 lines
  const fitCaption = useCallback(() => {
    if (typeof window === "undefined") return;
    const centerEl = centerRef.current;
    if (!centerEl) return;

    if (!window.matchMedia("(max-width: 767.98px)").matches) {
      centerEl.style.removeProperty("--meeting-fit-fs");
      return;
    }
    const pEl = centerEl.querySelector<HTMLElement>(".airport-rotator__meeting");
    if (!pEl) return;

    centerEl.style.removeProperty("--meeting-fit-fs");
    const zoneHeight = centerEl.clientHeight;
    if (zoneHeight <= 0) return;

    const baseFs = parseFloat(window.getComputedStyle(pEl).fontSize);
    if (!Number.isFinite(baseFs) || baseFs <= MEETING_MIN_FS_PX) return;

    const maxLinesHeight = (fs: number) => Math.ceil(MEETING_MAX_LINES * fs * MEETING_LINE_HEIGHT + 2);
    const fitsAt = (fs: number) =>
      pEl.scrollHeight <= maxLinesHeight(fs) && pEl.scrollHeight <= Math.max(64, zoneHeight - 2);

    if (fitsAt(baseFs)) return;

    let fs = Math.floor(baseFs * 2) / 2;
    while (fs > MEETING_MIN_FS_PX) {
      fs = Math.max(MEETING_MIN_FS_PX, fs - 0.5);
      centerEl.style.setProperty("--meeting-fit-fs", `${fs}px`);
      if (fitsAt(fs)) break;
    }
  }, []);

  // Fit step Line 1 (1 line, ~22px) and Line 2 (14px base, <= 2 lines) across 360px/390px & high Android zoom
  const fitStepTypography = useCallback(() => {
    if (typeof window === "undefined") return;
    const viewportEl = stepViewportRef.current;
    if (!viewportEl) return;
    if (!window.matchMedia("(max-width: 767.98px)").matches) return;

    const heads = viewportEl.querySelectorAll<HTMLElement>(".airport-rotator__head");
    heads.forEach((headEl) => {
      const titleEl = headEl.querySelector<HTMLElement>(".airport-rotator__step-title");
      const numEl = headEl.querySelector<HTMLElement>(".airport-rotator__num");
      if (!titleEl) return;

      titleEl.style.removeProperty("font-size");
      if (numEl) numEl.style.removeProperty("font-size");

      const availW = headEl.clientWidth;
      if (availW <= 0) return;

      let fs = 22;
      titleEl.style.fontSize = `${fs}px`;
      if (numEl) numEl.style.fontSize = `${fs}px`;

      let guard = 0;
      while (
        guard < 18 &&
        fs > 15 &&
        (headEl.scrollWidth > availW + 0.5 || titleEl.scrollWidth > titleEl.clientWidth + 0.5)
      ) {
        fs = Math.max(15, fs - 0.5);
        titleEl.style.fontSize = `${fs}px`;
        if (numEl) numEl.style.fontSize = `${fs}px`;
        guard += 1;
      }
    });

    const descs = viewportEl.querySelectorAll<HTMLElement>(".airport-rotator__desc");
    descs.forEach((descEl) => {
      descEl.style.removeProperty("font-size");
      descEl.style.webkitLineClamp = "unset";

      let fs = 14;
      descEl.style.fontSize = `${fs}px`;
      const maxTwoLines = (px: number) => Math.ceil(px * 1.4 * 2 + 2);

      let guard = 0;
      while (guard < 10 && fs > 11.5 && descEl.scrollHeight > maxTwoLines(fs)) {
        fs = Math.max(11.5, fs - 0.5);
        descEl.style.fontSize = `${fs}px`;
        guard += 1;
      }
      descEl.style.webkitLineClamp = "2";
    });
  }, []);

  useLayoutEffect(() => {
    fitCaption();
    fitStepTypography();
  }, [fitCaption, fitStepTypography, locale, activeIndex, exitingIndex, isMobile]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      fitCaption();
      fitStepTypography();
    };

    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) handleResize();
    });

    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(handleResize) : null;
    if (centerRef.current) ro?.observe(centerRef.current);
    if (stepViewportRef.current) ro?.observe(stepViewportRef.current);
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      cancelled = true;
      ro?.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [fitCaption, fitStepTypography]);

  const decodeAirportBitmap = useCallback(async (id: AirportId) => {
    let imgEl = imgRefs.current[id];
    if (!imgEl) {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      imgEl = imgRefs.current[id];
    }
    if (imgEl && typeof imgEl.decode === "function") {
      await Promise.race([
        imgEl.decode().catch(() => {}),
        new Promise<void>((resolve) => window.setTimeout(resolve, 350)),
      ]);
    }
  }, []);

  const advanceTo = useCallback((nextIndex: number) => {
    const prev = activeRef.current;
    if (nextIndex === prev) return;
    activeRef.current = nextIndex;

    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }

    if (reducedMotionRef.current) {
      setExitingIndex(null);
      setActiveIndex(nextIndex);
      setHasAnimated(true);
      setTransitionTick((t) => t + 1);
      return;
    }

    setExitingIndex(prev);
    setActiveIndex(nextIndex);
    setHasAnimated(true);
    setTransitionTick((t) => t + 1);
    cleanupTimerRef.current = window.setTimeout(() => {
      setExitingIndex(null);
      cleanupTimerRef.current = null;
    }, TEXT_TRANSITION_CLEANUP_MS);
  }, []);

  // Sequenced airport switch (Partie C.2):
  // - Auto (~950ms): t=0 text out (250ms) -> t=100ms photo crossfade (800ms) + zoom (1100ms) + tab thumb (450ms) + tab colors (250ms) -> t=600ms Légende enters (350ms) + 5 bars reset (200ms).
  // - User (fast):   t=0 text out (150ms) -> t=50ms  photo crossfade (500ms) + zoom (680ms)  + tab thumb (300ms) + tab colors (200ms) -> t=350ms Légende enters (350ms) + 5 bars reset (200ms).
  // - Reduced motion: simple 200ms fade, zero scale/translate.
  const triggerAirportSwitch = useCallback(
    async (nextId: AirportId, mode: "auto" | "user", stopAutoAfter = false) => {
      const prevId = selectedRef.current;
      if (nextId === prevId) return;

      // Desktop (>= 768px): keep original behavior untouched
      if (!isMobileRef.current) {
        selectedRef.current = nextId;
        if (desktopPhotoCleanupRef.current !== null) {
          window.clearTimeout(desktopPhotoCleanupRef.current);
          desktopPhotoCleanupRef.current = null;
        }
        setShouldPreloadSecondary(true);
        setDesktopPrevAirport(prevId);
        setSelected(nextId);
        if (mode === "user") {
          setPoliteAnnouncement(copy.names[nextId].full);
        }
        desktopPhotoCleanupRef.current = window.setTimeout(() => {
          setDesktopPrevAirport(null);
          desktopPhotoCleanupRef.current = null;
        }, DESKTOP_PHOTO_CLEANUP_MS);
        return;
      }

      const runId = ++transitionRunIdRef.current;
      clearTransitionTimers();
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current);
        cleanupTimerRef.current = null;
      }

      if (!shouldPreloadSecondary) {
        setShouldPreloadSecondary(true);
      }

      // Gate start of transition on `img.decode()` (Partie C.2)
      await decodeAirportBitmap(nextId);
      if (transitionRunIdRef.current !== runId) return;

      if (stopAutoAfter) {
        setAutoStopped(true);
      }

      if (reducedMotionRef.current) {
        setIsTransitioningAirport(true);
        setExitingIndex(null);
        selectedRef.current = nextId;
        setSelected(nextId);
        setPhotoTransition({ from: prevId, to: nextId, mode: "reduced" });
        activeRef.current = 0;
        setActiveIndex(0);
        setHasAnimated(true);
        setTransitionTick((t) => t + 1);
        setPhaseTextStage("in");
        setBarsResetting(true);
        if (mode === "user") {
          setPoliteAnnouncement(`${copy.names[nextId].full} — ${copy.meeting}`);
        }
        scheduleTransitionTimer(() => {
          setPhotoTransition(null);
          setPhaseTextStage("idle");
          setBarsResetting(false);
          setIsTransitioningAirport(false);
        }, 210);
        return;
      }

      const isAuto = mode === "auto";
      const photoStartMs = isAuto ? 100 : 50;
      const captionEnterMs = isAuto ? 600 : 350;
      const cleanupMs = isAuto ? 1220 : 750;

      // t = 0 ms: current phase content fades out (250ms auto / 150ms user)
      setIsTransitioningAirport(true);
      setExitingIndex(null);
      setPhaseTextStage(isAuto ? "out-auto" : "out-user");

      // t = 100 ms (50 ms user): photo crossfade + scale + tab thumb slide + tab text color crossfade
      scheduleTransitionTimer(() => {
        selectedRef.current = nextId;
        setSelected(nextId);
        setPhotoTransition({ from: prevId, to: nextId, mode });
        if (mode === "user") {
          setPoliteAnnouncement(`${copy.names[nextId].full} — ${copy.meeting}`);
        }
      }, photoStartMs);

      // t = 600 ms (350 ms user): new cycle's Légende enters (350ms) + 5 bars reset in 200ms fade
      scheduleTransitionTimer(() => {
        activeRef.current = 0;
        setActiveIndex(0);
        setHasAnimated(true);
        setTransitionTick((t) => t + 1);
        setPhaseTextStage("in");
        setBarsResetting(true);
      }, captionEnterMs);

      scheduleTransitionTimer(() => {
        setBarsResetting(false);
      }, captionEnterMs + 220);

      // Remove will-change & transition attributes after zoom completes
      scheduleTransitionTimer(() => {
        setPhotoTransition(null);
        setPhaseTextStage("idle");
        setIsTransitioningAirport(false);
      }, cleanupMs);
    },
    [
      clearTransitionTimers,
      copy.meeting,
      copy.names,
      decodeAirportBitmap,
      scheduleTransitionTimer,
      shouldPreloadSecondary,
    ],
  );

  // Automatic 5-phase rotation & end-of-cycle airport alternation (stops after 4 cycles / 2 round-trips)
  useEffect(() => {
    if (
      !isMobile ||
      reducedMotion ||
      autoStopped ||
      isPausedByUser ||
      isFingerDown ||
      !isCardVisible ||
      isPageHidden ||
      isTransitioningAirport ||
      slidesCount <= 1
    ) {
      return;
    }

    const timerId = window.setTimeout(() => {
      const current = activeRef.current;
      if (current < slidesCount - 1) {
        advanceTo(current + 1);
        return;
      }

      // End of a complete 5-phase cycle (Légende + 4 steps)
      const nextCycles = completedCyclesRef.current + 1;
      completedCyclesRef.current = nextCycles;
      const nextAirportId: AirportId =
        selectedRef.current === "rabat-sale" ? "casablanca" : "rabat-sale";
      const stopAfterSwitch = nextCycles >= MAX_AUTO_CYCLES;
      void triggerAirportSwitch(nextAirportId, "auto", stopAfterSwitch);
    }, ROTATION_INTERVAL_MS);

    return () => window.clearTimeout(timerId);
  }, [
    activeIndex,
    advanceTo,
    autoStopped,
    isCardVisible,
    isFingerDown,
    isMobile,
    isPageHidden,
    isPausedByUser,
    isTransitioningAirport,
    reducedMotion,
    slidesCount,
    triggerAirportSwitch,
  ]);

  const handleUserAirportSelect = useCallback(
    (nextId: AirportId) => {
      if (isMobileRef.current) {
        pauseAutoFor(USER_AIRPORT_PAUSE_MS);
      }
      if (nextId === selectedRef.current) return;
      void triggerAirportSwitch(nextId, "user");
    },
    [pauseAutoFor, triggerAirportSwitch],
  );

  const handleAirportTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowRight") {
        nextIdx = (index + (isRtl ? -1 : 1) + AIRPORTS.length) % AIRPORTS.length;
      } else if (event.key === "ArrowLeft") {
        nextIdx = (index + (isRtl ? 1 : -1) + AIRPORTS.length) % AIRPORTS.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = AIRPORTS.length - 1;
      }
      if (nextIdx === null) return;
      event.preventDefault();
      const target = AIRPORTS[nextIdx];
      if (target) {
        tabRefs.current[nextIdx]?.focus();
        handleUserAirportSelect(target.id);
      }
    },
    [handleUserAirportSelect, isRtl],
  );

  const handleBarSelect = useCallback(
    (index: number) => {
      if (isTransitioningAirport) return;
      advanceTo(index);
      const chosen = slides[index];
      if (chosen) {
        setPoliteAnnouncement(
          chosen.kind === "meeting"
            ? chosen.text
            : `${chosen.num} ${chosen.title} — ${chosen.description}`,
        );
      }
      pauseAutoFor(BAR_PAUSE_MS);
    },
    [advanceTo, isTransitioningAirport, pauseAutoFor, slides],
  );

  const handleBarKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      let next: number | null = null;
      if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = slidesCount - 1;
      } else if (event.key === "ArrowRight") {
        next = (index + (isRtl ? -1 : 1) + slidesCount) % slidesCount;
      } else if (event.key === "ArrowLeft") {
        next = (index + (isRtl ? 1 : -1) + slidesCount) % slidesCount;
      }
      if (next === null) return;
      event.preventDefault();
      handleBarSelect(next);
      barRefs.current[next]?.focus();
    },
    [handleBarSelect, isRtl, slidesCount],
  );

  // Horizontal swipe (threshold 40px, touch-action: pan-y, direction inverted in RTL)
  const commitSwipe = useCallback(
    (dx: number, dy: number) => {
      if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) <= Math.abs(dy) * 1.15) {
        return;
      }
      didSwipeRef.current = true;
      // LTR: swipe left (dx < 0) advances 0 -> 1, swipe right (dx > 0) returns 1 -> 0
      // RTL: inverted — swipe right (dx > 0) advances 0 -> 1, swipe left (dx < 0) returns 1 -> 0
      const logicalDelta = isRtl ? (dx > 0 ? 1 : -1) : dx < 0 ? 1 : -1;
      const currentIdx = AIRPORTS.findIndex((a) => a.id === selectedRef.current);
      const targetAirport = AIRPORTS[currentIdx + logicalDelta];
      pauseAutoFor(USER_AIRPORT_PAUSE_MS);
      if (targetAirport && targetAirport.id !== selectedRef.current) {
        void triggerAirportSwitch(targetAirport.id, "user");
      }
    },
    [isRtl, pauseAutoFor, triggerAirportSwitch],
  );

  const handleTouchStart = useCallback((event: TouchEvent<HTMLDivElement>) => {
    setIsFingerDown(true);
    didSwipeRef.current = false;
    const t = event.touches[0];
    if (!t) return;
    gestureRef.current = {
      startX: t.clientX,
      startY: t.clientY,
      lastX: t.clientX,
      lastY: t.clientY,
      active: true,
    };
  }, []);

  const handleTouchMove = useCallback((event: TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    const t = event.touches[0];
    if (!g || !g.active || !t) return;
    g.lastX = t.clientX;
    g.lastY = t.clientY;
    if (Math.abs(g.lastX - g.startX) >= 14 && Math.abs(g.lastX - g.startX) > Math.abs(g.lastY - g.startY)) {
      didSwipeRef.current = true;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    setIsFingerDown(false);
    const g = gestureRef.current;
    gestureRef.current = null;
    if (!g || !g.active) return;
    commitSwipe(g.lastX - g.startX, g.lastY - g.startY);
  }, [commitSwipe]);

  const handleTouchCancel = useCallback(() => {
    setIsFingerDown(false);
    gestureRef.current = null;
  }, []);

  const handlePointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    setIsFingerDown(true);
    didSwipeRef.current = false;
    gestureRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      active: true,
    };
  }, []);

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const g = gestureRef.current;
    if (!g || !g.active) return;
    g.lastX = event.clientX;
    g.lastY = event.clientY;
    if (Math.abs(g.lastX - g.startX) >= 14 && Math.abs(g.lastX - g.startX) > Math.abs(g.lastY - g.startY)) {
      didSwipeRef.current = true;
    }
  }, []);

  const handlePointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "touch") return;
      setIsFingerDown(false);
      const g = gestureRef.current;
      gestureRef.current = null;
      if (!g || !g.active) return;
      commitSwipe(g.lastX - g.startX, g.lastY - g.startY);
    },
    [commitSwipe],
  );

  const handlePointerCancel = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    setIsFingerDown(false);
    gestureRef.current = null;
  }, []);

  const buildAirportHref = useCallback(
    (airportId: AirportId) => `${path}?airport=${airportId}`,
    [path],
  );

  const handleCardLinkClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (didSwipeRef.current) {
        event.preventDefault();
        event.stopPropagation();
        didSwipeRef.current = false;
        return;
      }
      if (
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      ) {
        const liveId = selectedRef.current;
        if (liveId !== selected) {
          event.preventDefault();
          router.push(buildAirportHref(liveId));
        }
      }
    },
    [buildAirportHref, router, selected],
  );

  const handleMobileCtaClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isMobileRef.current) return;
      if (
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
      ) {
        const liveId = selectedRef.current;
        if (liveId !== selected) {
          event.preventDefault();
          router.push(buildAirportHref(liveId));
        }
      }
    },
    [buildAirportHref, router, selected],
  );

  const selectedAirportIndex = Math.max(
    0,
    AIRPORTS.findIndex((item) => item.id === selected),
  );
  const airport = AIRPORTS[selectedAirportIndex] ?? AIRPORTS[0];
  const name = copy.names[airport.id].short;

  const photoByAirport: Record<AirportId, string | null> = {
    "rabat-sale": tilePhotos["rabat-sale"]
      ? TILE_PHOTO["rabat-sale"]
      : hasPhoto
        ? "/images/arrivee-aeroport.jpg"
        : null,
    casablanca: tilePhotos.casablanca
      ? TILE_PHOTO.casablanca
      : hasPhoto
        ? "/images/arrivee-aeroport.jpg"
        : null,
  };

  const safeActive = activeIndex < slidesCount ? activeIndex : 0;
  const safeExiting = exitingIndex !== null && exitingIndex < slidesCount ? exitingIndex : null;
  const isMeetingActive = safeActive === 0;
  const isMeetingExiting = safeExiting === 0;
  const meetingPhase: "idle" | "enter" | "exit" | "hidden" = isMeetingActive
    ? hasAnimated
      ? "enter"
      : "idle"
    : isMeetingExiting
      ? "exit"
      : "hidden";
  const meetingKey = isMeetingActive
    ? `meeting-active-${transitionTick}`
    : isMeetingExiting
      ? `meeting-exit-${transitionTick}`
      : "meeting-hidden";

  const activeAirportHref = buildAirportHref(airport.id);
  const cardAriaLabel = copy.home.cardAria.replace("{airport}", copy.names[airport.id].full);
  const transitionModeAttr: AirportTransitionMode = photoTransition?.mode ?? "idle";

  return (
    <section
      className="airport-home home-airport"
      data-surface="light"
      aria-labelledby="airport-home-title"
    >
      <div className="home-shell">
        <SectionHeading
          id="airport-home-title"
          eyebrow={copy.eyebrow}
          title={copy.home.title}
          description={copy.home.subtitle}
        />

        <div
          className="airport-shot"
          data-airport-transition={transitionModeAttr}
          data-transitioning={isTransitioningAirport ? "true" : "false"}
        >
          <div
            ref={stageRef}
            className="airport-shot__stage"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
          >
            {/* Deux photos empilées : la photo secondaire est montée & décodée dès que
                la carte devient visible (jamais au chargement initial de la page). */}
            <div className="airport-shot__media" aria-hidden="true">
              {AIRPORTS.map((item, idx) => {
                const src = photoByAirport[item.id];
                if (!src) return null;
                if (idx > 0 && !shouldPreloadSecondary && item.id !== airport.id) {
                  return null;
                }

                const isActive = item.id === airport.id;
                let layerState: "active" | "entering" | "leaving" | "hidden" = isActive
                  ? "active"
                  : "hidden";
                if (photoTransition) {
                  if (item.id === photoTransition.to) layerState = "entering";
                  else if (item.id === photoTransition.from) layerState = "leaving";
                } else if (!isMobile && desktopPrevAirport === item.id && !isActive) {
                  layerState = "leaving";
                }

                const isRabat = item.id === "rabat-sale";
                const framingStyle = {
                  "--airport-photo-scale": String(item.mobileFraming.scale),
                  "--airport-photo-pos": isRabat ? "45% 0%" : item.mobileFraming.objectPosition,
                  "--airport-photo-pos-desktop": item.mobileFraming.objectPosition,
                  "--airport-photo-origin": isRabat
                    ? "50% 96.82%"
                    : item.mobileFraming.transformOrigin,
                  "--airport-photo-ty": isRabat ? "-3.5%" : "0%",
                } as CSSProperties;

                return (
                  <div
                    key={item.id}
                    className="airport-shot__photo-layer"
                    data-photo-state={layerState}
                  >
                    <div
                      className="airport-shot__photo-canvas"
                      data-bleed={isRabat ? "true" : "false"}
                      style={framingStyle}
                    >
                      <Image
                        ref={(el) => {
                          imgRefs.current[item.id] = el;
                        }}
                        src={src}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 1200px, 100vw"
                        quality={82}
                        loading="eager"
                        className="airport-shot__img"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Voile permanent : identique dans toutes les phases et transitions. */}
            <span className="airport-shot__scrim" aria-hidden="true" />

            {/* Segmented control RBA / CMN — role="tablist" avec aria-selected à jour. */}
            <div
              className="airport-seg"
              role="tablist"
              aria-label={copy.page.selectorLabel}
              data-active-index={selectedAirportIndex}
            >
              <span className="airport-seg__thumb" aria-hidden="true" />
              {AIRPORTS.map((item, idx) => {
                const itemName = copy.names[item.id].tab;
                const active = item.id === airport.id;
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    className="airport-seg__btn"
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => handleUserAirportSelect(item.id)}
                    onKeyDown={(e) => handleAirportTabKeyDown(e, idx)}
                  >
                    <span className="airport-seg__code" dir="ltr">
                      {item.code}
                    </span>
                    <span className="airport-seg__name">{itemName}</span>
                  </button>
                );
              })}
            </div>

            {/* Annonce polie uniquement lorsque le changement vient de l'utilisateur */}
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {politeAnnouncement}
            </span>

            {/* Lien plein-cadre mobile (< 768 px) vers la page « Votre arrivée »
                pré-sélectionnée sur l'aéroport affiché. */}
            <Link
              className="airport-shot__card-link"
              href={activeAirportHref}
              draggable={false}
              onClick={handleCardLinkClick}
              aria-label={cardAriaLabel}
            />

            {/* Légende sans numéro (mobile < 768 px) : abaissée dans la zone 44 % – 70 %
                (>= 28 px sous l'avion), scrim radial centré à 56 % et fixe. */}
            <div
              ref={centerRef}
              className="airport-shot__center"
              data-active={isMeetingActive ? "true" : "false"}
              data-text-stage={phaseTextStage}
            >
              <p
                key={meetingKey}
                className={`airport-rotator__meeting airport-rotator__meeting--${meetingPhase}`}
                aria-hidden={meetingPhase === "hidden" || meetingPhase === "exit" ? true : undefined}
              >
                {renderNonBreakingMeeting(copy.meeting)}
              </p>
            </div>

            {/* Bas de carte :
                · Desktop (≥ 768 px) : phrase d'accueil statique d'origine.
                · Mobile (< 768 px) : 5 barres tactiles 44 px + étapes 01..04 alignées
                  sur « Votre arrivée en quatre étapes ». */}
            <div className="airport-shot__caption">
              <p className="airport-shot__meeting airport-shot__meeting--desktop">{copy.meeting}</p>

              <div
                className="airport-rotator"
                data-bars-reset={barsResetting ? "true" : "false"}
              >
                <div
                  className="airport-rotator__bars"
                  role="tablist"
                  aria-label={copy.home.phasesGroupLabel}
                >
                  {slides.map((slide, index) => {
                    const active = index === safeActive;
                    return (
                      <button
                        key={index}
                        ref={(el) => {
                          barRefs.current[index] = el;
                        }}
                        type="button"
                        role="tab"
                        className="airport-rotator__bar"
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        aria-label={slide.ariaLabel}
                        onClick={() => handleBarSelect(index)}
                        onKeyDown={(e) => handleBarKeyDown(e, index)}
                      >
                        <span className="airport-rotator__bar-line" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>

                <div
                  ref={stepViewportRef}
                  className="airport-rotator__viewport"
                  data-text-stage={phaseTextStage}
                >
                  {safeExiting !== null && slides[safeExiting]?.kind === "step" ? (
                    <RotatorStepSlide
                      key={`exit-${safeExiting}-${transitionTick}`}
                      slide={slides[safeExiting] as Extract<RotatorSlide, { kind: "step" }>}
                      phase="exit"
                    />
                  ) : null}
                  {slides[safeActive]?.kind === "step" ? (
                    <RotatorStepSlide
                      key={`active-${safeActive}-${transitionTick}`}
                      slide={slides[safeActive] as Extract<RotatorSlide, { kind: "step" }>}
                      phase={hasAnimated ? "enter" : "idle"}
                    />
                  ) : null}
                </div>
              </div>
            </div>

            {/* Indicateur visuel rond blanc sur mobile (< 768 px), sans 2e lien. */}
            <span className="airport-shot__link airport-shot__arrow-badge" aria-hidden="true">
              <span className="airport-shot__link-arrow">
                <ArrowUpRight size={20} strokeWidth={1.8} className="rtl-flip" />
              </span>
            </span>

            {/* Lien rond desktop (≥ 768 px) : strictement identique à l'origine. */}
            <Link
              className="airport-shot__link airport-shot__link--desktop"
              href={activeAirportHref}
              aria-label={`${name}, ${airport.code}`}
            >
              <span className="airport-shot__link-arrow" aria-hidden="true">
                <ArrowUpRight size={20} strokeWidth={1.8} className="rtl-flip" />
              </span>
            </Link>
          </div>

          {/* Étapes 01 / 02 / 03 — puces horizontales défilables (desktop ≥ 768 px). */}
          <ol className="airport-steps" aria-label={copy.eyebrow}>
            {copy.home.steps.map((step, index) => (
              <li className="airport-steps__item" key={index}>
                <span className="airport-steps__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="airport-steps__text">{step}</span>
              </li>
            ))}
          </ol>

          <div className="airport-home__action" data-booking-cta>
            <Button asChild variant="primary" className="airport-home__button">
              <Link
                href={isMobile ? activeAirportHref : path}
                onClick={handleMobileCtaClick}
              >
                {copy.form.title}
                <ArrowUpRight
                  size={18}
                  strokeWidth={1.8}
                  className="rtl-flip airport-home__button-arrow"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
