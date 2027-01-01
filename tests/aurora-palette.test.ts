import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/* Palette « Grenat et encre » : les couples texte / fond réellement utilisés
   restent lisibles (WCAG AA) dans les deux thèmes. */
const css = readFileSync(resolve(process.cwd(), "src/app/aurora-theme.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const block = (selector: string) => {
  const body = css.split(`\n${selector} {`)[1]?.split("\n}")[0];
  if (!body) throw new Error(`bloc ${selector} introuvable`);
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(match => [match[1], match[2]]));
};
const light = block(":root");
const themes = { clair: light, sombre: { ...light, ...block(":root:is(.midnight, .dark)") } };

const luminance = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

describe.each(Object.entries(themes))("palette, thème %s", (_, color) => {
  it.each([
    ["--aurora-text", "--aurora-bg"], ["--aurora-text", "--aurora-card"], ["--aurora-text", "--aurora-inset"],
    ["--aurora-muted", "--aurora-bg"], ["--aurora-muted", "--aurora-card"], ["--aurora-muted", "--aurora-inset"],
    ["--aurora-link", "--aurora-card"], ["--aurora-link", "--aurora-selected"], ["--aurora-on-solid", "--aurora-solid"],
    ["--status-success-ink", "--status-success-soft"], ["--status-warning-ink", "--status-warning-soft"], ["--status-danger-ink", "--status-danger-soft"],
    ["--hero-text", "--hero-b"], ["--hero-muted", "--hero-b"],
  ])("%s se lit sur %s", (ink, ground) => {
    expect(contrast(color[ink], color[ground])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--aurora-brand", "--aurora-brand-hover", "--aurora-brand-press", "--hero-cta", "--hero-cta-hover"])("le blanc se lit sur %s", ground => {
    expect(contrast("#ffffff", color[ground])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--aurora-series", "--status-success", "--status-warning", "--status-danger"])("%s se distingue sur une carte", mark => {
    expect(contrast(color[mark], color["--aurora-card"])).toBeGreaterThanOrEqual(3);
  });
});
