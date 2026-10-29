# Presentation redesign protection audit

## Baseline and scope

- Baseline: `a7d10e26df29392ede80cb74c70a5f82872f3df7` (`site-public`), with a clean working tree before the redesign.
- The dedicated Arena task branch is `arena/471853ac-astounding-marigold-5bbed4`; the session branch name is fixed by the workspace. No separate branch was created.
- The site uses Next.js 15 (App Router), React 19, Tailwind CSS v4 and existing component/global CSS. No dependency, configuration, environment file, route or backend changes were made.
- The public route inventory includes the homepage, fleet and vehicle detail, reservation and confirmation, airport, chauffeur, services, about, contact, FAQ, legal, signature and localized not-found/catch-all surfaces in French, English and Arabic. Shared presentation changes apply where those routes use the existing shared components. The framework's separate global 404 retains its existing minimal layout. Development-only booking and fleet fixtures were used for safe checks.

## Protected from modification

- `prisma/**`, all database schemas and migrations.
- `src/app/api/**`, `src/lib/**`, `src/data/**`, `src/middleware.ts` and `src/instrumentation.ts`, including repository, pricing, availability, authentication, validation and integration code.
- Environment, deployment and dependency configuration: `.env*`, `next.config.mjs`, `vercel.json`, `package.json` and the lockfile.
- Route definitions and query contracts under `src/app/[lang]/**/page.tsx`.
- Booking, search, contact, chauffeur, signature, language, navigation and carousel handlers, state, data bindings and submission contracts inside mixed presentation/logic components.

The protected-path diff against the baseline is empty. The only changes outside the new stylesheet, its layout import and this audit are accessibility-only attributes:

- `src/components/site/contact-form.tsx`: five existing labels are associated with their existing fields using `htmlFor`/`id`.
- `src/components/site/fleet-focus-carousel.tsx`: the link's overriding `aria-label` and its now-unused formatting import were removed so the accessible name includes the visible vehicle, specifications and price. Link destinations, tab order, data, handlers, carousel state and clone accessibility are unchanged.
- `src/components/site/whatsapp-qr.tsx`: the decorative QR SVG is hidden from assistive technology because its enclosing link already has a translated accessible name. Its value and destination are unchanged.

## Verification performed

- `npx tsc --noEmit`, `npm run test:pricing`, `node scripts/check-i18n-keys.mjs`, `node scripts/check-contrast.mjs`, and `git diff --check` passed. The existing contrast script reports 88/88 tested token pairs passing; it is not a complete site-wide accessibility audit.
- A normal `ALLOW_BUILD_WITHOUT_DB=true npm run build` failed because this sandbox cannot reach `fonts.googleapis.com` (`ECONNRESET`). A **diagnostic**, non-deployable build succeeded with `ALLOW_BUILD_WITHOUT_DB=true` and temporary local mock responses containing the existing font families from the official Google Fonts repository. It generated 49/49 static pages, but had no database and did not prerender live vehicle slugs. A normal build with Google Fonts access and the real database remains required before release.
- `CI=1 npm run lint` could not run: the repository has no ESLint configuration/dependency and Next.js opened its interactive setup prompt. No lint configuration was added.
- Browser checks covered the main public routes and French/English/Arabic responsive homepages at widths 320–1440px, including RTL, with no observed horizontal document overflow, header overlap or page errors in the checked cases. Authentic font files were used in a temporary local test setup. Airport headings and fleet specifications were rechecked at 320px.
- Ten safe demo-journey checks passed: carousel navigation, airport selection, fleet search/filter/sort, vehicle-to-reservation navigation, three booking steps and validation, contact validation with an intercepted response, FAQ, mobile menu/language switching, and the mobile booking sheet/filter. No reservation was submitted and no real contact message was sent. The ten-check run preceded the final accessibility-only attribute adjustments; the affected fleet scenarios and accessibility checks were rerun afterwards.
- The existing fleet-loop suite's six French/Arabic 360/390/412px scenarios passed in separate batches (17 checks each), including wrapping, swipe and clone accessibility. Following the last accessibility-only changes, French 360px and Arabic 390px each passed 17/17 again. An earlier combined run was interrupted by a dev-server/resource timeout, and one later browser launch failed before a successful retry.
- The existing `booking-onboarding-e2e.mjs` failed because it expects `.booking-onboarding__stepper [aria-current="step"]`, a selector absent from both the current source and baseline. Independent browser checks passed booking step navigation, validation, invalid-field focus and optional second-driver controls in all three languages at 320px, without a reservation POST.
- An axe-core WCAG A/AA automated scan of seven sampled mobile routes found no violations after the accessibility refinements; some checks were marked incomplete and still require manual review. Reduced-motion and normal-motion hero transitions, autoplay, keyboard focus, JavaScript-disabled content visibility and real-photo fleet fixtures were also sampled.

## Review and limitations

Use the Arena live preview, or run `DEMO_MODE=true npm run dev -- --hostname 0.0.0.0` locally. The yellow demo banner identifies in-memory sample data: preview inventory and prices are not live. Explore the homepage, fleet, airport, booking and contact pages; switch languages and test mobile widths. `FLEET_TEST=on` permits the existing `/fleet-test?source=real` visual fixture.

Live database availability, real reservations, outbound email/WhatsApp, authentication, valid confirmation/signature tokens, physical-device/browser coverage and production deployment were not exercised. No production deployment was made.
