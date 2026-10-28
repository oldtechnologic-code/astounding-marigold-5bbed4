"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  ArrowUpDown,
  Info,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { BookingCard } from "@/components/site/booking-card";
import { BookingLocationSelect } from "@/components/site/booking-location-select";
import {
  BookingResultsRegion,
  NativeDateCell,
  NativeTimeCell,
  TripModeSwitch,
  useBookingSearch,
  useBookingSearchOptional,
} from "@/components/site/fleet-search";
import { useI18n } from "@/components/site/i18n-provider";
import { DEFAULT_PICKUP_INDEX, locationAt } from "@/lib/content";
import { formatCompactBarRange } from "@/lib/format";
import "./hero-booking-bar.css";

const SHEET_ANIMATION_MS = 300;
const SWIPE_DISMISS_PX = 72;
const SWIPE_VELOCITY_PX_PER_MS = 0.45;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * FLÈCHE DIAGONALE — référence « Learn more » de la maquette.
 *
 * Une hampe fine (7,17 → 17,7) et une tête à angle DROIT en haut à
 * droite : le second segment (8,7 → 17,7 → 17,16) referme l'équerre.
 * `stroke-linecap: butt` et `stroke-linejoin: miter` : la pointe reste
 * sèche, sans arrondi — c'est ce qui distingue cette flèche de
 * `ArrowRight`.
 *
 * `aria-hidden` : le sens de l'action est porté par le libellé traduit du
 * bouton, l'icône est purement décorative.
 *
 * Réglages (taille, épaisseur de trait) : voir `.hbb-arrow__svg` dans
 * `hero-booking-bar.css` (`--hbb-arrow-stroke`).
 */
function DiagonalArrow() {
  return (
    <svg
      className="hbb-arrow__svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      {/* Hampe diagonale + tête en équerre (haut droite). */}
      <path d="M7 17L17 7M8 7h9v9" />
    </svg>
  );
}

/**
 * Deux copies de la flèche dans une fenêtre de 24 px : au repos, la
 * première est en place ; à l'appui / au survol / au focus, elle sort
 * vers le haut à droite (300 ms, ease-out) pendant que la seconde entre
 * par le bas à gauche. Mouvement neutralisé sous
 * `prefers-reduced-motion` (échange instantané, voir la feuille de style).
 * En RTL, le bloc est miroiré (`scaleX(-1)`) : la flèche pointe en haut à
 * gauche et le glissement s'inverse.
 */
function DiagonalArrowSwap() {
  return (
    <span className="hbb-arrow" aria-hidden="true">
      <span className="hbb-arrow__copy hbb-arrow__copy--in">
        <DiagonalArrow />
      </span>
      <span className="hbb-arrow__copy hbb-arrow__copy--out">
        <DiagonalArrow />
      </span>
    </span>
  );
}

/**
 * Barre de recherche compacte (< 1024 px) affichée sur les slides location
 * (slides 1 et 3) à l'emplacement exact de l'ancien bouton « Réserver ».
 */
export function HeroMobileCompactBar({
  isActive = false,
  run = 0,
}: {
  isActive?: boolean;
  /**
   * Compteur d'activations de la slide : le bouton est remonté à chaque
   * rejeu, il faut donc réenregistrer le déclencheur du panneau.
   */
  run?: number;
}) {
  const { t, locale } = useI18n();
  const ctx = useBookingSearchOptional();
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!ctx || !isActive) return;
    ctx.registerDefaultTrigger(btnRef.current);
  }, [ctx, isActive, run]);

  const defaultPickup = locationAt(t.booking.pickupLocations, DEFAULT_PICKUP_INDEX);
  const controller = ctx?.controller;
  const pickup = controller?.pickup || defaultPickup;
  const startDate = controller?.startDate ?? "";
  const endDate = controller?.endDate ?? "";
  const hasDates = Boolean(startDate && endDate);

  const locationLine =
    controller?.locationsDiffer && controller.dropoff
      ? `${controller.locationOptions[controller.pickupIdx]?.short ?? pickup} ${locale === "ar" ? "←" : "→"} ${controller.locationOptions[controller.effectiveDropoffIdx]?.short ?? controller.dropoff}`
      : pickup;

  const datesLine = hasDates
    ? formatCompactBarRange(startDate, endDate, locale)
    : t.booking.onboarding.chooseDates;

  return (
    <button
      ref={btnRef}
      type="button"
      data-hero-cta=""
      data-hero-booking-bar=""
      className="hbb-mobile hero-slide__cta"
      aria-haspopup="dialog"
      aria-expanded={Boolean(ctx?.sheetOpen)}
      aria-controls="hero-booking-sheet"
      aria-label={`${locationLine} — ${datesLine}`}
      onClick={(event) => {
        ctx?.openSheet(event.currentTarget);
      }}
    >
      <span className="hbb-mobile__pin hero-slide__cta-pin" aria-hidden="true">
        <MapPin size={20} strokeWidth={2.15} />
      </span>
      <span className="hbb-mobile__texts hero-slide__cta-texts">
        <span className="hbb-mobile__location hero-slide__cta-line1">
          {locationLine}
        </span>
        <span
          className="hbb-mobile__dates hero-slide__cta-line2 tnum"
          data-filled={hasDates ? "true" : undefined}
        >
          {datesLine}
        </span>
      </span>
      <span
        className="hbb-mobile__cta-disc hero-slide__cta-disc"
        aria-hidden="true"
      >
        <DiagonalArrowSwap />
      </span>
    </button>
  );
}

/**
 * Panneau inférieur mobile (< 1024 px) s'ouvrant du bas vers le haut et
 * réutilisant <BookingCard /> tel quel (zéro code dupliqué, zéro dépendance).
 */
export function HeroBookingSheet() {
  const { t, dir } = useI18n();
  const { sheetOpen, closeSheet, getRestoreFocusTarget } = useBookingSearch();
  const titleId = useId();

  const [rendered, setRendered] = useState(false);
  const [entered, setEntered] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);

  const sheetRef = useRef<HTMLDialogElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  const gestureRef = useRef<{
    active: boolean;
    startY: number;
    startTime: number;
    fromHeader: boolean;
  } | null>(null);

  useEffect(() => {
    if (sheetOpen) {
      wasOpenRef.current = true;
      setDragOffset(0);
      setRendered(true);
      if (prefersReducedMotion()) {
        setEntered(true);
        return;
      }
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setEntered(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        if (raf2) cancelAnimationFrame(raf2);
      };
    }

    setEntered(false);
    setDragOffset(0);
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const restoreEl = getRestoreFocusTarget();
      requestAnimationFrame(() => {
        restoreEl?.focus({ preventScroll: true });
      });
    }
    if (prefersReducedMotion()) {
      setRendered(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, SHEET_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [getRestoreFocusTarget, sheetOpen]);

  /* Verrouillage du défilement arrière-plan + inert sur le document derrière la modale. */
  useEffect(() => {
    if (!sheetOpen || !rendered) return;
    const { body, documentElement } = document;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverflow = documentElement.style.overflow;
    body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";
    body.dataset.heroBookingSheetOpen = "true";

    const landmarks = Array.from(
      document.querySelectorAll<HTMLElement>("header, main, footer"),
    );
    const prevInert = landmarks.map((el) => el.inert);
    for (const el of landmarks) {
      el.inert = true;
    }

    const focusTimer = requestAnimationFrame(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (event: KeyboardEvent) => {
      /* Si la sous-feuille de sélection de lieu (z-index 140) est ouverte, elle gère Escape/Tab. */
      if (document.querySelector(".booking-location-layer")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeSheet();
        return;
      }

      if (event.key === "Tab" && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (el) =>
            !el.closest("[inert]") &&
            (el.offsetParent !== null || el === document.activeElement),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !sheetRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !sheetRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      body.style.overflow = prevBodyOverflow;
      documentElement.style.overflow = prevHtmlOverflow;
      delete body.dataset.heroBookingSheetOpen;
      landmarks.forEach((el, idx) => {
        el.inert = prevInert[idx] ?? false;
      });
    };
  }, [closeSheet, rendered, sheetOpen]);

  const startGesture = (clientY: number, fromHeader: boolean) => {
    if (!fromHeader && (bodyRef.current?.scrollTop ?? 0) > 2) return;
    gestureRef.current = {
      active: true,
      startY: clientY,
      startTime: performance.now(),
      fromHeader,
    };
  };

  const moveGesture = (clientY: number) => {
    const g = gestureRef.current;
    if (!g || !g.active) return;
    if (!g.fromHeader && (bodyRef.current?.scrollTop ?? 0) > 2) {
      g.active = false;
      setDragOffset(0);
      return;
    }
    const dy = clientY - g.startY;
    if (dy <= 0) {
      setDragOffset(0);
      return;
    }
    setDragOffset(dy);
  };

  const endGesture = (clientY: number) => {
    const g = gestureRef.current;
    gestureRef.current = null;
    if (!g || !g.active) {
      setDragOffset(0);
      return;
    }
    const dy = clientY - g.startY;
    const elapsed = Math.max(1, performance.now() - g.startTime);
    const velocity = dy / elapsed;
    if (dy >= SWIPE_DISMISS_PX || (dy > 24 && velocity >= SWIPE_VELOCITY_PX_PER_MS)) {
      setDragOffset(0);
      closeSheet();
    } else {
      setDragOffset(0);
    }
  };

  const onBodyTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, select, textarea")) return;
    startGesture(touch.clientY, false);
  };

  if (!rendered || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="hbb-layer"
      data-open={entered ? "true" : "false"}
      dir={dir}
    >
      <div
        className="hbb-layer__backdrop"
        aria-hidden="true"
        onClick={closeSheet}
      />
      <dialog
        ref={sheetRef}
        open
        id="hero-booking-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="hbb-sheet"
        data-dragging={dragOffset > 0 ? "true" : undefined}
        style={
          dragOffset > 0
            ? { transform: `translate3d(0, ${dragOffset}px, 0)` }
            : undefined
        }
      >
        <div
          className="hbb-sheet__head"
          onTouchStart={(event) => {
            const touch = event.touches[0];
            if (touch) startGesture(touch.clientY, true);
          }}
          onTouchMove={(event) => {
            const touch = event.touches[0];
            if (touch) moveGesture(touch.clientY);
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0];
            endGesture(touch ? touch.clientY : 0);
          }}
          onTouchCancel={() => {
            gestureRef.current = null;
            setDragOffset(0);
          }}
        >
          <span className="hbb-sheet__grabber" aria-hidden="true" />
          <div className="hbb-sheet__bar">
            <h2 id={titleId} className="hbb-sheet__title">
              {t.booking.onboarding.titles[0]}
            </h2>
            <button
              ref={closeBtnRef}
              type="button"
              className="hbb-sheet__close"
              aria-label={t.common.close}
              onClick={closeSheet}
            >
              <X size={20} strokeWidth={2.1} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div
          ref={bodyRef}
          className="hbb-sheet__body"
          onTouchStart={onBodyTouchStart}
          onTouchMove={(event) => {
            const touch = event.touches[0];
            if (touch) moveGesture(touch.clientY);
          }}
          onTouchEnd={(event) => {
            const touch = event.changedTouches[0];
            endGesture(touch ? touch.clientY : 0);
          }}
          onTouchCancel={() => {
            gestureRef.current = null;
            setDragOffset(0);
          }}
        >
          <BookingCard id={null} idPrefix="sheet" className="hbb-sheet__card" />
        </div>
      </dialog>
    </div>,
    document.body,
  );
}

/**
 * Barre horizontale ordinateur (>= 1024 px) posée en bas du Hero, à cheval sur
 * son bord inférieur : lieu | départ | retour | popover (« Restituer ailleurs »
 * + heures) | bouton rouge « Voir les voitures disponibles ».
 */
export function HeroDesktopBookingBar() {
  const { t, locale } = useI18n();
  const copy = t.booking.onboarding;
  const { controller, desktopPopoverOpen, setDesktopPopoverOpen } = useBookingSearch();

  const {
    locationOptions,
    sameLocation,
    pickupIdx,
    oneWayDropoffIdx,
    dropoff,
    locationsDiffer,
    startDate,
    endDate,
    startTime,
    endTime,
    minStart,
    minEnd,
    state,
    notice,
    touched,
    swapFlip,
    errors,
    missingDepartureOrReturn,
    setTripType,
    swapLocations,
    selectPickupIdx,
    selectOneWayDropoffIdx,
    handleStartDateChange,
    handleEndDateChange,
    handleStartTimeChange,
    handleEndTimeChange,
    markTouched,
    runSearch,
    resetResults,
  } = controller;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const optionsWrapRef = useRef<HTMLDivElement | null>(null);
  const optionsBtnRef = useRef<HTMLButtonElement | null>(null);
  const popoverId = useId();
  const popoverTitleId = useId();

  useEffect(() => {
    if (!desktopPopoverOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (optionsWrapRef.current?.contains(target)) return;
      setDesktopPopoverOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (optionsWrapRef.current?.querySelector(".booking-location[data-open='true']")) {
        return;
      }
      event.preventDefault();
      setDesktopPopoverOpen(false);
      optionsBtnRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [desktopPopoverOpen, setDesktopPopoverOpen]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setDesktopPopoverOpen(false);
    if (missingDepartureOrReturn) return;
    void runSearch();
  };

  const focusDesktopBar = useCallback(() => {
    resetResults();
    const container = rootRef.current;
    container?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "center",
    });
  }, [resetResults]);

  const optionsSummary = !sameLocation
    ? locationOptions[oneWayDropoffIdx]?.short ?? dropoff
    : `${startTime} – ${endTime}`;

  const optionsCustomized = !sameLocation || startTime !== "10:00" || endTime !== "10:00";

  return (
    <div
      ref={rootRef}
      className="reservation-widget reservation-widget--light hbb-desktop"
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-booking-active={state.kind !== "idle" ? "true" : undefined}
      role="region"
      aria-label={t.booking.title}
    >
      <div className="hbb-desktop__shell">
        <form
          onSubmit={handleSubmit}
          data-arc-console=""
          className="hbb-desktop__form"
          aria-label={t.booking.title}
        >
          {/* 1. Lieu de prise en charge */}
          <div className="hbb-desktop__slot hbb-desktop__slot--location">
            <BookingLocationSelect
              id="hero-pickup"
              label={t.booking.pickup}
              value={String(pickupIdx)}
              options={locationOptions}
              takenValue={sameLocation ? undefined : String(oneWayDropoffIdx)}
              onChange={(value) => selectPickupIdx(Number(value))}
              invalid={Boolean(errors.pickup && touched.pickup)}
            />
          </div>

          {/* 2. Date de départ */}
          <div className="hbb-desktop__slot">
            <NativeDateCell
              id="hero-start-date"
              compact
              label={`${t.booking.depart} · ${startTime}`}
              ariaLabel={t.booking.startDate}
              placeholder={copy.datePlaceholder}
              value={startDate}
              min={minStart}
              locale={locale}
              invalid={Boolean(errors.startDate && touched.startDate)}
              onChange={handleStartDateChange}
              onBlur={() => markTouched("startDate")}
            />
          </div>

          {/* 3. Date de retour */}
          <div className="hbb-desktop__slot">
            <NativeDateCell
              id="hero-end-date"
              compact
              label={`${t.booking.retour} · ${endTime}`}
              ariaLabel={t.booking.endDate}
              placeholder={copy.datePlaceholder}
              value={endDate}
              min={minEnd}
              locale={locale}
              invalid={Boolean(errors.endDate && touched.endDate)}
              onChange={handleEndDateChange}
              onBlur={() => markTouched("endDate")}
            />
          </div>

          {/* 4. Popover « Restituer ailleurs » et heures */}
          <div ref={optionsWrapRef} className="hbb-desktop__options-wrap">
            <button
              ref={optionsBtnRef}
              type="button"
              className="hbb-desktop__options-btn"
              data-customized={optionsCustomized ? "true" : undefined}
              aria-haspopup="dialog"
              aria-expanded={desktopPopoverOpen}
              aria-controls={desktopPopoverOpen ? popoverId : undefined}
              onClick={() => setDesktopPopoverOpen(!desktopPopoverOpen)}
            >
              <SlidersHorizontal
                className="hbb-desktop__options-icon"
                size={17}
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="hbb-desktop__options-texts">
                <span className="hbb-desktop__options-label">
                  {!sameLocation ? copy.tripSwitchOneWay : copy.tripAndTimes}
                </span>
                <span className="hbb-desktop__options-value tnum">
                  {optionsSummary}
                </span>
              </span>
            </button>

            {desktopPopoverOpen ? (
              <div
                id={popoverId}
                role="dialog"
                aria-labelledby={popoverTitleId}
                className="hbb-popover"
              >
                <div className="hbb-popover__head">
                  <p id={popoverTitleId} className="hbb-popover__title">
                    {copy.tripAndTimes}
                  </p>
                  <button
                    type="button"
                    className="hbb-popover__close"
                    aria-label={t.common.close}
                    onClick={() => {
                      setDesktopPopoverOpen(false);
                      optionsBtnRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    <X size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>

                <TripModeSwitch
                  id="hero-trip-type"
                  label={copy.tripSwitchLabel}
                  value={sameLocation ? "same" : "oneway"}
                  options={[
                    { value: "same", label: copy.tripSwitchSame },
                    { value: "oneway", label: copy.tripSwitchOneWay },
                  ]}
                  onChange={setTripType}
                />

                {!sameLocation ? (
                  <div className="hbb-popover__dropoff">
                    <div className="hbb-popover__dropoff-row">
                      <BookingLocationSelect
                        id="hero-dropoff"
                        label={t.booking.dropoff}
                        value={String(oneWayDropoffIdx)}
                        options={locationOptions}
                        takenValue={String(pickupIdx)}
                        onChange={(value) => selectOneWayDropoffIdx(Number(value))}
                        invalid={Boolean(errors.dropoff && touched.dropoff)}
                      />
                      <button
                        type="button"
                        className="hbb-popover__swap"
                        aria-label={copy.swapLocations}
                        onClick={swapLocations}
                      >
                        <ArrowUpDown
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                          style={{
                            transform: swapFlip ? "rotate(180deg)" : "rotate(0deg)",
                          }}
                        />
                      </button>
                    </div>
                    {locationsDiffer ? (
                      <p className="booking-onboarding__info">
                        <Info size={15} strokeWidth={2} aria-hidden="true" />
                        <span>{t.booking.oneWayNote}</span>
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="hbb-popover__times">
                  <NativeTimeCell
                    id="hero-start-time"
                    label={t.booking.startTime}
                    ariaLabel={t.booking.startTime}
                    value={startTime}
                    invalid={Boolean(errors.startTime && touched.startTime)}
                    onChange={handleStartTimeChange}
                    onBlur={() => markTouched("startTime")}
                  />
                  <NativeTimeCell
                    id="hero-end-time"
                    label={t.booking.endTime}
                    ariaLabel={t.booking.endTime}
                    value={endTime}
                    invalid={Boolean(errors.endTime && touched.endTime)}
                    onChange={handleEndTimeChange}
                    onBlur={() => markTouched("endTime")}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* 5. Bouton rouge « Voir les voitures disponibles » */}
          <div className="hbb-desktop__slot" data-booking-cta="">
            <button
              type="submit"
              disabled={state.kind === "loading" || missingDepartureOrReturn}
              aria-busy={state.kind === "loading"}
              className="btn-primary hbb-desktop__submit"
            >
              {state.kind === "loading" ? (
                <span
                  className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                />
              ) : (
                <Search size={18} strokeWidth={2.2} aria-hidden="true" />
              )}
              <span>
                {state.kind === "loading" ? t.booking.searching : copy.search}
              </span>
            </button>
          </div>
        </form>
      </div>

      {notice ? (
        <p
          role="alert"
          className="booking-onboarding__error booking-onboarding__notice hbb-desktop__feedback"
        >
          <AlertCircle size={17} aria-hidden="true" />
          <span>{notice}</span>
        </p>
      ) : null}

      <BookingResultsRegion
        controller={controller}
        onEditForm={focusDesktopBar}
        className="hbb-desktop__results"
      />
    </div>
  );
}
