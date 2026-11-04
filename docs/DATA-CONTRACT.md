# UI-facing data contracts

`src/domain/types.ts` is the consumer-facing model boundary. It describes vehicle, category, location, pricing, availability, booking-request, airport-request, review, and FAQ data without asserting a database schema. `src/data/repositories/contracts.ts` defines asynchronous repository/service interfaces consumed by server-rendered UI.

## Facts represented in the fixture

- Peugeot 208: 300 MAD/day, automatic, diesel, 4 seats.
- Dacia Stepway: 400 MAD/day, manual, petrol, 5 seats.
- BMW M5: 900 MAD/day from, Premium category, 5 seats.
- Mercedes-Benz Classe C: 900 MAD/day from, Premium category, 5 seats.
- Categories: Citadine, Premium, SUV, Utilitaire.
- Pickup/service coverage: Rabat and Salé; RBA airport; CMN on request.
- “Livrée où vous êtes”, included airport meet-and-greet, and website-listed MAD prices TTC are product facts; the mock layer does not derive any extra rental rules from them.

Unconfirmed vehicle years, images, luggage capacities, and other specifications remain `null` or empty. A supplied SUV photo is not treated as one of these vehicles. Six unresolved slots carry `placeholder: true` and are excluded from normal list results; they have no vehicle identity, rates, availability, or photos.

## Behavior boundaries

`calculatePricingQuote` accepts a caller-supplied positive integer `billableDays` and a positive daily TTC rate, then multiplies them. It intentionally does not decide how partial days are rounded or which rental-day policy applies. The returned quote exposes the supplied rate, subtotal, zero additional fees in the mock contract, total, and VAT-included flag.

Mock availability always returns `unknown` (or a placeholder-specific reason). A mock booking returns a `MOCK-…` reference with `persisted: false`; it stores or sends nothing. Airport requests only prepare a WhatsApp URL and return `sent: false`. No client-side booking, availability, or Supabase request is made.

To add a real provider later, implement every repository/service contract behind the server-only `getDataServices()` boundary. Do not infer or migrate a database schema as part of that adapter.
