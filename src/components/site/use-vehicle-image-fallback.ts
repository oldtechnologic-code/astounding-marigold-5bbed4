"use client";

import { useCallback, useState } from "react";

/** Only retry the same-origin photo endpoint; never substitute another vehicle's image. */
const PUBLIC_VEHICLE_IMAGE = /^\/api\/public\/vehicles\/[^/?#\\]+\/image(?:\/[^/?#\\]+)?(?:[?#].*)?$/;

type ImageAttempt = "optimized" | "original" | "failed";
type ErrorResult = Exclude<ImageAttempt, "optimized">;

/** The original is tried once after an optimizer error, then the existing placeholder remains. */
export function nextVehicleImageAttempt(src: string, attempt: ImageAttempt): ErrorResult {
  return attempt === "optimized" && PUBLIC_VEHICLE_IMAGE.test(src) ? "original" : "failed";
}

/** Keep failures tied to the URL so a newly versioned photo starts with the optimizer again. */
export function useVehicleImageFallback(src: string | null) {
  const [fallback, setFallback] = useState<{ src: string; attempt: ErrorResult } | null>(null);
  const attempt: ImageAttempt = src && fallback?.src === src ? fallback.attempt : "optimized";

  const onError = useCallback(() => {
    if (src) setFallback({ src, attempt: nextVehicleImageAttempt(src, attempt) });
  }, [src, attempt]);

  return {
    useOriginal: attempt === "original",
    failed: attempt === "failed",
    onError,
  };
}
