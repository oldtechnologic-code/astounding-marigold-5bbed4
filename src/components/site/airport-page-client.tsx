"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Phone } from "lucide-react";
import { AIRPORTS, airportFaq, airportFromParam, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

// Photo d'aéroport déjà publique. La remplacer par /images/aeroport-hero.webp
// dès que ce fichier sera fourni ; ne pas référencer une URL encore absente.
const HERO_IMAGE = "/travel-airport-rabat-sale.jpg";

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
  const waDigits = whatsappNumber.replace(/\D/g, "");
  const telHref = `tel:${phone.replace(/[^\d+]/g, "")}`;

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
    <p id={`arrival-${field}-error`} className="airport-form__error" role="alert">{errorFor(field)}</p>
  ) : null;

  const meetingText = copy.meetingMessage
    .replace("{airport}", copy.names[selected].full)
    .replace("{flight}", flight.trim() || copy.form.unknownFlight);
  const meetingHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(meetingText)}`;
  const onlineHref = `${localizedPath("/", locale)}?pickup=${airport.bookingIndex}#reservation`;

  const sendOnWhatsApp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
    <div className="airport-page">
      <section className="airport-hero" aria-labelledby="airport-hero-title">
        <div className="airport-hero__media">
          <Image
            src={HERO_IMAGE}
            alt={copy.page.heroAlt}
            fill
            sizes="100vw"
            priority
            className="airport-hero__photo"
          />
        </div>
        <div className="airport-shell airport-hero__content">
          <Eyebrow tone="dark" className="airport-arrival__eyebrow">{copy.eyebrow}</Eyebrow>
          <h1 id="airport-hero-title" className="airport-hero__title">{copy.page.heroTitle}</h1>
          <p className="airport-hero__subtitle">{copy.page.heroSubtitle}</p>
          <div className="airport-hero__actions">
            <Button asChild variant="primary" className="airport-hero__button btn-primary--on-dark">
              <a href="#arrivee">{copy.form.title}<ArrowRight className="rtl-flip" size={18} aria-hidden="true" /></a>
            </Button>
            <a className="airport-hero__secondary" href="#parcours">
              {copy.page.seeSteps}<ArrowRight className="rtl-flip" size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <div className="airport-selector">
        <div className="airport-shell">
          <div role="tablist" aria-label={copy.page.selectorLabel} aria-orientation="horizontal" className="airport-selector__tabs">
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
                className="airport-selector__tab"
                onClick={() => chooseAirport(option.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                <span>{copy.names[option.id].tab}</span>
                <span aria-hidden="true">·</span>
                <span dir="ltr">{option.code}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div id="airport-panel" role="tabpanel" aria-labelledby={`airport-tab-${selected}`} tabIndex={0}>
        <section id="parcours" className="airport-process" aria-labelledby="airport-process-title">
          <div className="airport-shell">
            <Eyebrow tone="dark" className="airport-arrival__eyebrow">{copy.eyebrow}</Eyebrow>
            <h2 id="airport-process-title" className="airport-process__title arc-section-title">{copy.page.stepsTitle}</h2>
            <ol className="airport-process__steps">
              {copy.steps.map((step, index) => (
                <li className="airport-process__step" key={index}>
                  <span className="airport-process__number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="airport-details">
          <div className="airport-shell airport-details__grid">
            <section className="airport-meeting" aria-labelledby="airport-meeting-title">
              <Eyebrow className="airport-meeting__eyebrow">{copy.eyebrow}</Eyebrow>
              <h2 id="airport-meeting-title" className="airport-meeting__title">{copy.page.meetingTitle}</h2>
              <div className="airport-meeting__location">
                <span className="airport-meeting__code" dir="ltr">{airport.code}</span>
                <p className="airport-meeting__airport">{copy.names[selected].full}</p>
              </div>
              <p className="airport-meeting__text">{copy.meeting}</p>
              <div className="airport-meeting__actions">
                <Button asChild variant="secondary" size="card">
                  <a href={telHref}><Phone size={17} aria-hidden="true" />{copy.page.call}</a>
                </Button>
                <Button asChild variant="primary" size="card">
                  <a href={meetingHref} target="_blank" rel="noopener noreferrer">
                    <WhatsAppGlyph className="airport-meeting__wa-icon" />{copy.page.whatsapp}
                  </a>
                </Button>
              </div>
            </section>

            <section id="arrivee" className="airport-form" aria-labelledby="airport-form-title">
              <Eyebrow className="airport-form__eyebrow">{copy.eyebrow}</Eyebrow>
              <h2 id="airport-form-title" className="airport-form__title">{copy.form.title}</h2>
              <form onSubmit={sendOnWhatsApp} noValidate className="airport-form__fields">
                <div className="airport-form__field">
                  <FieldLabel htmlFor="arrival-airport" className="airport-form__label">{copy.form.airport}</FieldLabel>
                  <Select
                    id="arrival-airport" value={selected} required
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
                  <FieldLabel htmlFor="arrival-flight" className="airport-form__label">{copy.form.flight}</FieldLabel>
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
                  <FieldLabel htmlFor="arrival-arrival" className="airport-form__label">{copy.form.arrival}</FieldLabel>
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
                  <FieldLabel htmlFor="arrival-name" className="airport-form__label">{copy.form.name}</FieldLabel>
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
                  <FieldLabel htmlFor="arrival-phone" className="airport-form__label">{copy.form.phone}</FieldLabel>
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
                  <FieldLabel htmlFor="arrival-car" className="airport-form__label">{copy.form.car}</FieldLabel>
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
                  <Button type="submit" variant="primary" className="airport-form__submit">
                    <WhatsAppGlyph className="airport-form__wa-icon" />{copy.form.send}
                  </Button>
                  <Link className="airport-form__online" href={onlineHref}>
                    {copy.form.online}<ArrowUpRight size={17} className="rtl-flip" aria-hidden="true" />
                  </Link>
                </div>
              </form>
            </section>
          </div>
        </div>
      </div>

      <section className="airport-faq" aria-labelledby="airport-faq-title">
        <div className="airport-shell airport-faq__inner">
          <div>
            <Eyebrow>{copy.eyebrow}</Eyebrow>
            <h2 id="airport-faq-title" className="arc-section-title airport-faq__title">{copy.page.faqTitle}</h2>
          </div>
          <FaqAccordion items={airportFaq(locale)} />
        </div>
      </section>
      <MobileBookingBar
        phone={phone}
        whatsappNumber={whatsappNumber}
        arrival={{ label: copy.form.title, whatsappHref: meetingHref }}
      />
    </div>
  );
}
