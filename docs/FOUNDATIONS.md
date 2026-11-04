# Phase 1 — foundations

## Scope and route model

The public app is freshly structured under `src/app` and uses the locale-prefixed routes `/fr`, `/ar`, and `/en`. `/` redirects to `/fr`; `src/proxy.ts` delegates locale routing to `next-intl`. Locale messages live in `src/i18n/messages`. `lang` and `dir` are set on the document root, with `rtl` only for Arabic. Shared navigation uses locale-aware links and a Radix Dialog for the mobile menu.

The home route currently renders only an accessible, empty stage under the responsive header. This is intentional: homepage content and Hero work belong to the next approved phase, and the five expected visual references were not available for Phase 1.

## Shell and design tokens

`src/app/globals.css` is the sole active global stylesheet. It defines the requested ink, paper, panel, hairline, muted-copy, gold, and action-red tokens; logical spacing/direction styles; focus-visible treatment; reduced-motion support; and responsive header, locale switcher, mobile dialog, and footer. Arabic typography uses IBM Plex Sans Arabic for interface text and Noto Naskh Arabic for display headings.

The shell uses the existing Ahmed Red Cars wordmark asset at `public/brand/ahmed-red-cars-logo.png`. No legacy page or component implementation is imported.

## Data boundary

UI-facing domain models and repository/service interfaces are under `src/domain` and `src/data/repositories`. `getDataServices()` is server-only and defaults to `src/data/mock`. The Supabase adapter is deliberately unimplemented; choosing it throws rather than making a request. Booking fixtures explicitly return `persisted: false`; availability remains `unknown` without a calendar source; reviews/FAQs are empty rather than fabricated.

## Image source pipeline

The supplied SUV photo is retained at `assets/source/roadtrip-suv.jpg`. `pnpm images:build` creates AVIF and WebP variants up to the source's native 736 px width, plus a blur-data URL manifest. The larger 960/1440/2000 px requests are clamped to the source width and deduplicated: no upscaled detail is claimed. The source image is not associated with a demo fleet vehicle.

`pnpm check:assets` runs before production compilation and fails if the active app/shell contains `__placeholder` or the reserved mockup instruction “Photo de référence · à remplacer”.

## Verification

- Unit tests cover quote arithmetic, mock vehicle facts, placeholder visibility, unknown availability, and non-persisted booking responses.
- Playwright checks FR/AR/EN document language and direction, responsive shell screenshots at 390 px and 1440 px, mobile-dialog behavior, and axe WCAG 2.1 A/AA rules.
- No screenshot is considered produced unless the Playwright run actually completes and writes its artifacts.
