"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, Phone } from "lucide-react";
import { AIRPORTS, airportFaq, airportFromParam, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { PageIntro } from "@/components/site/page-intro";
import Image from "next/image";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { localizedPath } from "@/lib/i18n-routing";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import "./airport-arrival.css";
import "@/app/pages-2026.css";

type VehicleOption = { id: string; brand: string; model: string };
type Field = "airport" | "flight" | "arrival" | "name" | "phone" | "car";
const FIELDS: Field[] = ["airport", "flight", "arrival", "name", "phone", "car"];

/** Conserve les chiffres arabes saisis dans les textes, normalise seulement le numéro destiné à la validation. */
function internationalPhone(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\s().-]/g, "");
}

export function AirportPageClient({
  initialAirport,
  phone,
  whatsappNumber,
  vehicles,
}: {
  initialAirport: AirportId;
  phone: string;
  whatsappNumber: string;
  vehicles: VehicleOption[];
}) {
  const { locale, dir } = useI18n();
  const copy = airportTranslations[locale];
  const [selected, setSelected] = useState<AirportId>(initialAirport);
  const [flight, setFlight] = useState("");
  const [arrival, setArrival] = useState("");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [carId, setCarId] = useState("");
  const [babySeat, setBabySeat] = useState(false);
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    airport: false, flight: false, arrival: false, name: false, phone: false, car: false,
  });
  const tabRefs = useRef<Record<AirportId, HTMLButtonElement | null>>({ "rabat-sale": null, casablanca: null });
  const airport = AIRPORTS.find((item) => item.id === selected) ?? AIRPORTS[0];
  const waDigits = configuredWhatsAppDigits(whatsappNumber);
  const telNumber = configuredTelNumber(phone);
  const telHref = telNumber ? `tel:${telNumber}` : null;

  // Le retour navigateur et les changements de langue conservent ?airport=.
  useEffect(() => {
    const sync = () => setSelected(airportFromParam(new URLSearchParams(window.location.search).get("airport") ?? undefined));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => setSelected(initialAirport), [initialAirport]);

  const chooseAirport = (id: AirportId) => {
    if (id === selected) return;
    setSelected(id);
    const url = new URL(window.location.href);
    url.searchParams.set("airport", id);
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = AIRPORTS.length - 1;
    else if (event.key === "ArrowRight") next = (index + (dir === "rtl" ? -1 : 1) + AIRPORTS.length) % AIRPORTS.length;
    else if (event.key === "ArrowLeft") next = (index + (dir === "rtl" ? 1 : -1) + AIRPORTS.length) % AIRPORTS.length;
    else return;
    event.preventDefault();
    chooseAirport(AIRPORTS[next].id);
    tabRefs.current[AIRPORTS[next].id]?.focus();
  };

  const errors: Partial<Record<Field, string>> = {
    airport: AIRPORTS.some((item) => item.id === selected) ? undefined : copy.form.errors.airport,
    flight: flight.trim() ? undefined : copy.form.errors.flight,
    arrival: arrival && !Number.isNaN(new Date(arrival).getTime()) ? undefined : copy.form.errors.arrival,
    name: name.trim() ? undefined : copy.form.errors.name,
    phone: !whatsapp.trim()
      ? copy.form.errors.phoneRequired
      : /^\+[1-9]\d{6,14}$/.test(internationalPhone(whatsapp))
        ? undefined
        : copy.form.errors.phoneInvalid,
    car: !carId || vehicles.some((vehicle) => vehicle.id === carId) ? undefined : copy.form.errors.car,
  };
  const markTouched = (field: Field) => setTouched((prev) => ({ ...prev, [field]: true }));
  const errorFor = (field: Field) => touched[field] ? errors[field] : undefined;
  const errorElement = (field: Field) => errorFor(field) ? (
    <p id={`arrival-${field}-error`} className="airport-form__error" role="alert">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{errorFor(field)}</span>
    </p>
  ) : null;

  const meetingText = copy.meetingMessage
    .replace("{airport}", copy.names[selected].full)
    .replace("{flight}", flight.trim() || copy.form.unknownFlight);
  const meetingHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(meetingText)}`
    : null;
  const onlineHref = `${localizedPath("/", locale)}?pickup=${airport.bookingIndex}#reservation`;

  const sendOnWhatsApp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!waDigits) return;
    const invalid = FIELDS.find((field) => errors[field]);
    if (invalid) {
      setTouched({ airport: true, flight: true, arrival: true, name: true, phone: true, car: true });
      document.getElementById(`arrival-${invalid}`)?.focus();
      return;
    }
    const selectedCar = vehicles.find((vehicle) => vehicle.id === carId);
    const message = [
      copy.form.messageIntro,
      `${copy.form.airport}: ${copy.names[selected].full} (${airport.code})`,
      `${copy.form.flight}: ${flight.trim()}`,
      `${copy.form.arrival}: ${arrival.replace("T", " ")}`,
      `${copy.form.name}: ${name.trim()}`,
      `${copy.form.phone}: ${internationalPhone(whatsapp)}`,
      `${copy.form.car}: ${selectedCar ? `${selectedCar.brand} ${selectedCar.model}` : copy.form.noPreference}`,
      `${copy.form.babySeat}: ${babySeat ? copy.form.yes : copy.form.no}`,
    ].join("\n");
    // Pas d'endpoint ni de stockage côté serveur : seule la fenêtre WhatsApp s'ouvre.
    window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="pg">
      <div className="pg__inner">
        <PageIntro
          eyebrow={copy.eyebrow}
          title={copy.page.heroTitle}
          lead={copy.page.heroSubtitle}
          media={
            <Image
              src="/travel-airport-rabat-sale.jpg"
              alt={copy.page.heroAlt}
              width={1200}
              height={800}
              priority
              sizes="(min-width: 900px) 42vw, 92vw"
            />
          }
          actions={
            <>
              <a className="btn-primary" href="#arrivee">
                {copy.form.title}
                <ArrowUpRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              </a>
              <a className="pg-btn-outline" href="#parcours">
                {copy.page.seeSteps}
              </a>
            </>
          }
        />

        <div role="tablist" aria-label={copy.page.selectorLabel} aria-orientation="horizontal" className="pg-tabs">
          {AIRPORTS.map((option, index) => (
            <button
              key={option.id}
              ref={(node) => { tabRefs.current[option.id] = node; }}
              type="button"
              role="tab"
              id={`airport-tab-${option.id}`}
              aria-selected={option.id === selected}
              aria-controls="airport-panel"
              tabIndex={option.id === selected ? 0 : -1}
              className="pg-tab"
              onClick={() => chooseAirport(option.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {copy.names[option.id].tab} · <span dir="ltr">{option.code}</span>
            </button>
          ))}
        </div>

        <div id="airport-panel" role="tabpanel" aria-labelledby={`airport-tab-${selected}`} tabIndex={0}>
          {/* 1. Déroulé — quatre temps. */}
          <section id="parcours" className="pg-sect" aria-labelledby="airport-process-title">
            <div className="pg-sect__head">
              <p className="pg-eyebrow">{copy.eyebrow}</p>
              <h2 className="pg-h2" id="airport-process-title">
                {copy.page.stepsTitle}
              </h2>
            </div>
            <ol className="pg-steps pg-steps--4">
              {copy.steps.map((step, index) => (
                <li className="pg-step" key={step.title}>
                  <span className="pg-step__num">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="pg-step__title">{step.title}</h3>
                  <p className="pg-step__desc">{step.description}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* 2. Accueil à l'aéroport + formulaire de message WhatsApp. */}
          <div className="pg-sect pg-sect--line pg-grid-form">
            <section aria-labelledby="airport-meeting-title">
              <p className="pg-eyebrow">{copy.eyebrow}</p>
              <h2 className="pg-h2" id="airport-meeting-title">
                {copy.page.meetingTitle}
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBlockStart: "1rem" }}>
                <span className="pg-code" dir="ltr">
                  {airport.code}
                </span>
                <p style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 500 }}>{copy.names[selected].full}</p>
              </div>
              <p className="pg-sect__lead">{copy.meeting}</p>
              <div className="pg-actions">
                {telHref ? (
                  <a className="pg-btn-outline" href={telHref}>
                    <Phone size={16} aria-hidden="true" />
                    {copy.page.call}
                  </a>
                ) : null}
                {meetingHref ? (
                  <a className="btn-primary" href={meetingHref} target="_blank" rel="noopener noreferrer">
                    <WhatsAppGlyph className="h-4 w-4" />
                    {copy.page.whatsapp}
                  </a>
                ) : null}
              </div>
            </section>

            <section id="arrivee" aria-labelledby="airport-form-title" className="pg-card" style={{ scrollMarginBlockStart: "calc(var(--ahd-h, 64px) + 1rem)" }}>
              <p className="pg-eyebrow">{copy.eyebrow}</p>
              <h2 className="pg-h2" id="airport-form-title">
                {copy.form.title}
              </h2>
              <form onSubmit={sendOnWhatsApp} noValidate className="airport-form__fields" style={{ marginBlockStart: "1.25rem" }}>
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-airport">{copy.form.airport}</FieldLabel>
                  <Select
                    id="arrival-airport"
                    value={selected}
                    required
                    onChange={(event) => { chooseAirport(airportFromParam(event.target.value)); markTouched("airport"); }}
                    onBlur={() => markTouched("airport")}
                    aria-invalid={Boolean(errorFor("airport"))}
                    aria-describedby={errorFor("airport") ? "arrival-airport-error" : undefined}
                  >
                    {AIRPORTS.map((option) => (
                      <option key={option.id} value={option.id}>{copy.names[option.id].full} · {option.code}</option>
                    ))}
                  </Select>
                  {errorElement("airport")}
                </div>
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-flight">{copy.form.flight}</FieldLabel>
                  <Input
                    id="arrival-flight" value={flight} required maxLength={40} dir="auto"
                    onChange={(event) => setFlight(event.target.value)}
                    onBlur={() => markTouched("flight")}
                    aria-invalid={Boolean(errorFor("flight"))}
                    aria-describedby={errorFor("flight") ? "arrival-flight-error" : undefined}
                  />
                  {errorElement("flight")}
                </div>
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-arrival">{copy.form.arrival}</FieldLabel>
                  <Input
                    id="arrival-arrival" type="datetime-local" value={arrival} required dir="ltr"
                    onChange={(event) => setArrival(event.target.value)}
                    onBlur={() => markTouched("arrival")}
                    aria-invalid={Boolean(errorFor("arrival"))}
                    aria-describedby={errorFor("arrival") ? "arrival-arrival-error" : undefined}
                  />
                  {errorElement("arrival")}
                </div>
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-name">{copy.form.name}</FieldLabel>
                  <Input
                    id="arrival-name" value={name} required maxLength={100} autoComplete="name" dir="auto"
                    onChange={(event) => setName(event.target.value)}
                    onBlur={() => markTouched("name")}
                    aria-invalid={Boolean(errorFor("name"))}
                    aria-describedby={errorFor("name") ? "arrival-name-error" : undefined}
                  />
                  {errorElement("name")}
                </div>
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-phone">{copy.form.phone}</FieldLabel>
                  <Input
                    id="arrival-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr"
                    value={whatsapp} required maxLength={32}
                    onChange={(event) => setWhatsapp(event.target.value)}
                    onBlur={() => markTouched("phone")}
                    aria-invalid={Boolean(errorFor("phone"))}
                    aria-describedby={errorFor("phone") ? "arrival-phone-error" : undefined}
                  />
                  {errorElement("phone")}
                </div>
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-car">{copy.form.car}</FieldLabel>
                  <Select
                    id="arrival-car" value={carId}
                    onChange={(event) => { setCarId(event.target.value); markTouched("car"); }}
                    onBlur={() => markTouched("car")}
                    aria-invalid={Boolean(errorFor("car"))}
                    aria-describedby={errorFor("car") ? "arrival-car-error" : undefined}
                  >
                    <option value="">{copy.form.noPreference}</option>
                    {vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>{vehicle.brand} {vehicle.model}</option>
                    ))}
                  </Select>
                  {errorElement("car")}
                </div>
                <label className="airport-form__checkbox">
                  <input type="checkbox" checked={babySeat} onChange={(event) => setBabySeat(event.target.checked)} />
                  <span>{copy.form.babySeat}</span>
                </label>
                <div className="airport-form__actions" data-airport-cta>
                  {waDigits ? (
                    <button type="submit" className="btn-primary">
                      <WhatsAppGlyph className="h-4 w-4" />
                      {copy.form.send}
                    </button>
                  ) : (
                    <p className="pg-sect__lead" role="note">
                      {copy.form.whatsappUnavailable}
                    </p>
                  )}
                  <Link className="link-accent text-sm" href={onlineHref}>
                    {copy.form.online}
                    <ArrowUpRight size={17} className="rtl-flip" aria-hidden="true" />
                  </Link>
                </div>
              </form>
            </section>
          </div>
        </div>

        <section className="pg-sect pg-sect--line" aria-labelledby="airport-faq-title">
          <div className="pg-faq">
            <div>
              <p className="pg-eyebrow">{copy.eyebrow}</p>
              <h2 className="pg-h2" id="airport-faq-title">
                {copy.page.faqTitle}
              </h2>
            </div>
            <FaqAccordion items={airportFaq(locale)} />
          </div>
        </section>
      </div>

      <MobileBookingBar
        phone={phone}
        whatsappNumber={whatsappNumber}
        arrival={meetingHref ? { label: copy.form.title, whatsappHref: meetingHref } : undefined}
      />
    </div>
  );
}
