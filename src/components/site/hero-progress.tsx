"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { fill } from "@/lib/messages";
import { useI18n } from "./i18n-provider";

/** Presentation only: reads the existing carousel clock, never drives it. */
export function HeroProgress({ index, count, duration, running, reduced, select }: {
  index: number; count: number; duration: number; running: boolean; reduced: boolean; select: (index: number) => void;
}) {
  const { t } = useI18n();
  const [cycle, setCycle] = useState(0);
  // The existing interval restarts (rather than resumes) after a pause.
  useEffect(() => { if (running) setCycle(value => value + 1); }, [running]);
  return <div className="hero-progress" role="group" aria-label={t.a11y.heroImages}>
    <div className="hero-progress__bars">
      {Array.from({ length: count }, (_, i) => <button key={i} type="button" className="hero-progress__button" aria-label={fill(t.a11y.heroImageN, { n: i + 1, total: count })} aria-pressed={i === index} onClick={() => select(i)}>
        <span className="hero-progress__track"><span key={`${index}-${cycle}`} className="hero-progress__fill" data-complete={i < index} data-current={i === index} data-static={reduced} style={{ "--hero-duration": `${duration}ms`, animationPlayState: running ? "running" : "paused" } as CSSProperties} /></span>
      </button>)}
    </div>
    <span className="hero-progress__counter" aria-hidden="true">{String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
  </div>;
}
