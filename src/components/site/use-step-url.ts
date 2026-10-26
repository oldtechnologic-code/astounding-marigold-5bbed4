"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function parseStepParam(raw: string | null, totalSteps: number): number | null {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
  const parsed = Number(raw) - 1;
  return parsed >= 0 && parsed < totalSteps ? parsed : null;
}

/**
 * Sous-composant léger (à envelopper dans `<Suspense fallback={null}>`) qui lit
 * `?step=1|2|3` via `next/navigation` et réagit au geste Retour du navigateur/téléphone.
 */
export function BookingStepUrlSync({
  totalSteps,
  onUrlStep,
}: {
  totalSteps: number;
  onUrlStep: (stepIndex: number, hasParam: boolean) => void;
}) {
  const searchParams = useSearchParams();
  const rawStep = searchParams.get("step");
  /**
   * Dernière valeur d'URL DÉJÀ TRAITÉE. L'effet se relance à chaque rendu
   * (l'identité de `onUrlStep` change), or `router.push` n'a pas encore
   * commité la nouvelle URL à ce moment-là : rejouer l'ancienne valeur
   * `?step=2` était interprété comme un retour arrière et ramenait le
   * formulaire à l'étape précédente, avec un second défilement en sens
   * inverse (aller-retour visible = « secousse » à chaque changement
   * d'étape). On ne traite donc qu'une valeur réellement nouvelle.
   */
  const lastRawRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (lastRawRef.current === rawStep) return;
    lastRawRef.current = rawStep;
    const parsed = parseStepParam(rawStep, totalSteps);
    onUrlStep(parsed ?? 0, parsed !== null);
  }, [rawStep, totalSteps, onUrlStep]);

  useEffect(() => {
    const onPopState = () => {
      const sp = new URLSearchParams(window.location.search);
      const raw = sp.get("step");
      lastRawRef.current = raw;
      const parsed = parseStepParam(raw, totalSteps);
      onUrlStep(parsed ?? 0, parsed !== null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [totalSteps, onUrlStep]);

  return null;
}

/**
 * Synchronise l'étape active (`0..totalSteps-1`) avec `?step=1|2|3` via `next/navigation`
 * pour que le geste retour du téléphone revienne à l'étape précédente sans quitter le site.
 */
export function useStepUrlNavigation({
  step,
  setStep,
  totalSteps,
  onStepSynced,
}: {
  step: number;
  setStep: (next: number | ((prev: number) => number)) => void;
  totalSteps: number;
  onStepSynced?: (nextStep: number, isInitial: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const historyStackRef = useRef<number[]>([0]);
  const inAppDepthRef = useRef(0);
  const initializedRef = useRef(false);

  const buildStepHref = useCallback(
    (index: number) => {
      const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
      params.set("step", String(index + 1));
      const query = params.toString();
      const hash = typeof window !== "undefined" ? window.location.hash : "";
      return `${pathname}${query ? `?${query}` : ""}${hash}`;
    },
    [pathname],
  );

  const handleUrlStep = useCallback(
    (urlStepIndex: number, hasParam: boolean) => {
      if (!initializedRef.current) {
        initializedRef.current = true;
        historyStackRef.current = [urlStepIndex];
        inAppDepthRef.current = 0;
        if (hasParam && urlStepIndex !== 0) {
          setStep(urlStepIndex);
        }
        onStepSynced?.(urlStepIndex, true);
        return;
      }

      const stack = historyStackRef.current;
      if (stack[stack.length - 1] !== urlStepIndex) {
        if (stack.length >= 2 && stack[stack.length - 2] === urlStepIndex) {
          stack.pop();
          inAppDepthRef.current = Math.max(0, inAppDepthRef.current - 1);
        } else {
          stack.push(urlStepIndex);
        }
      }
      setStep((prev) => (prev === urlStepIndex ? prev : urlStepIndex));
      onStepSynced?.(urlStepIndex, false);
    },
    [onStepSynced, setStep],
  );

  const navigateStep = useCallback(
    (targetIndex: number) => {
      const clamped = Math.max(0, Math.min(targetIndex, totalSteps - 1));
      if (clamped === step) return false;

      const stack = historyStackRef.current;
      // Retour d'un cran après une avancée dans la session : `router.back()` dépile l'entrée poussée.
      if (clamped < step && inAppDepthRef.current > 0 && stack.length >= 2 && stack[stack.length - 2] === clamped) {
        stack.pop();
        inAppDepthRef.current = Math.max(0, inAppDepthRef.current - 1);
        setStep(clamped);
        router.back();
        return true;
      }

      // Accès direct à `?step=2|3` sans historique interne : `router.replace` évite de quitter le site.
      if (clamped < step && inAppDepthRef.current === 0) {
        stack[stack.length - 1] = clamped;
        setStep(clamped);
        router.replace(buildStepHref(clamped), { scroll: false });
        return true;
      }

      stack.push(clamped);
      inAppDepthRef.current += 1;
      setStep(clamped);
      router.push(buildStepHref(clamped), { scroll: false });
      return true;
    },
    [buildStepHref, router, setStep, step, totalSteps],
  );

  return { handleUrlStep, navigateStep, inAppDepthRef };
}
