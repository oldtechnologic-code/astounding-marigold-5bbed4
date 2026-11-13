"use client";

import Image from "next/image";
import { useState } from "react";

/** One fallback, a reserved aspect ratio and a single opacity transition. */
export function GuideImage({ src, alt, priority = false, sizes = "100vw" }: { src: string; alt: string; priority?: boolean; sizes?: string }) {
  const [current, setCurrent] = useState<string | null>(src);
  const [loaded, setLoaded] = useState(false);
  return <div className="rt-image" data-loaded={loaded ? "true" : undefined}>
    {current && <Image src={current} alt={alt} fill sizes={sizes} priority={priority} className="rt-image__asset" onLoad={() => setLoaded(true)} onError={() => { setLoaded(false); setCurrent(current === "/travel-card-roadtrip.jpg" ? null : "/travel-card-roadtrip.jpg"); }} />}
  </div>;
}
