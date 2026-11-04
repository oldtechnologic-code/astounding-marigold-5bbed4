# Ahmed Red Cars — frontend foundation (Phase 1)

A clean frontend foundation for the Ahmed Red Cars public site. This phase deliberately stops at the app shell: no homepage hero/content, booking flow, fleet pages, Supabase integration, analytics, or claims about unverified design mockups are included.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS v4
- `next-intl` with `/fr`, `/ar`, `/en`; French is the default locale and Arabic sets `dir="rtl"`
- Locally bundled Newsreader, Hanken Grotesk, DM Mono, Noto Naskh Arabic, and IBM Plex Sans Arabic fonts
- Server-only repository contracts and an explicit in-memory mock implementation; no database or network calls
- Sharp-based static AVIF/WebP image pipeline; no remote image service

## Local development

```sh
corepack pnpm@12.16.1 install
corepack pnpm@12.16.1 dev
```

The root redirects to `/fr`. The app is served on port 3000. `DATA_SOURCE` defaults to `mock`; selecting `supabase` fails explicitly because the adapter is intentionally not implemented in v1.

## Checks

```sh
corepack pnpm@12.16.1 typecheck
corepack pnpm@12.16.1 lint
corepack pnpm@12.16.1 test
corepack pnpm@12.16.1 exec playwright install chromium  # one-time browser install for e2e
corepack pnpm@12.16.1 test:e2e
corepack pnpm@12.16.1 build
```

The build creates responsive image assets from the supplied photo, checks that production UI contains no mockup-image placeholder markers, then runs `next build`.

## Phase boundaries

This commit contains the design tokens, typography, locale routing/RTL, responsive header/footer shell, data contracts and mock data, supplied-image pipeline, tests, and foundation documentation. The supplied 736 × 920 SUV photo is kept as a general-use source only; it is not attributed to a fleet vehicle and is not upscaled. The full design mockups are not present in the workspace, so mockup fidelity has not been validated.

See `docs/FOUNDATIONS.md`, `docs/DATA-CONTRACT.md`, and `docs/ASSETS-AND-FONTS.md` for the implementation details.
