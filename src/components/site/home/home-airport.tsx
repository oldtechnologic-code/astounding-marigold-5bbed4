"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, Check, ExternalLink, Phone } from "lucide-react";
import { AIRPORTS, airportTranslations, type AirportId } from "@/data/airports";
import { homeExtra } from "@/data/home-extra";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { localizedPath } from "@/lib/i18n-routing";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import { fill } from "@/lib/messages";

/**
 * ARRIVÉE AÉROPORT — SECTIONS RESTAURÉE
 * ------------------------------------------------------------
 * Même logique que la page /aeroport, remise dans le système de design
 * de l'accueil :
 *   · le choix de l'aéroport (Rabat-Salé ou Mohammed V), en onglets
 *     radio avec navigation aux flèches ;
 *   · quatre étapes — aéroport, vol et heure, coordonnées, relecture ;
 *   · la génération du message WhatsApp, à partir des champs saisis,
 *     sur le même gabarit que la page dédiée ;
 *   · aucun envoi automatique, aucun stockage : seule la fenêtre
 *     WhatsApp s'ouvre, avec un brouillon que l'on relit.
 */

type VehicleOption = { id: string; brand: string; model: string };
type Field = "airport" | "flight" | "arrival" | "name" | "phone" | "car";
const FIELD_ORDER: Field[] = ["airport", "flight", "arrival", "name", "phone", "car"];

/** Les chiffres arabes saisis restent affichés ; seul le numéro validé est normalisé. */
function internationalPhone(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\s().-]/g, "");
}

export function HomeAirport({
  phone,
  whatsappNumber,
  vehicles,
  initialAirport = "rabat-sale",
}: {
  phone?: string;
  whatsappNumber?: string;
  vehicles: VehicleOption[];
  initialAirport?: AirportId;
}) {
  const { locale, dir } = useI18n();
  const copy = airportTranslations[locale];
  const chrome = homeExtra[locale].airport;

  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<AirportId>(initialAirport);
  const [flight, setFlight] = useState("");
  const [arrival, setArrival] = useState("");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [carId, setCarId] = useState("");
  const [babySeat, setBabySeat] = useState(false);
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    airport: false,
    flight: false,
    arrival: false,
    name: false,
    phone: false,
    car: false,
  });

  const panelRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<AirportId, HTMLButtonElement | null>>({
    "rabat-sale": null,
    casablanca: null,
  });

  const airport = AIRPORTS.find((item) => item.id === selected) ?? AIRPORTS[0];
  const waDigits = configuredWhatsAppDigits(whatsappNumber || phone || "");
  const telNumber = configuredTelNumber(phone || "");
  const telHref = telNumber ? `tel:${telNumber}` : null;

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

  /** Champs exigés par étape : 1 aéroport (choisi), 2 vol + heure, 3 nom + téléphone. */
  const stepFields: Field[][] = [[], ["flight", "arrival"], ["name", "phone"], []];
  const stepComplete = stepFields[step].every((field) => !errors[field]);

  const markTouched = (field: Field) => setTouched((prev) => ({ ...prev, [field]: true }));
  const errorFor = (field: Field) => (touched[field] ? errors[field] : undefined);

  const selectedCar = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === carId) ?? null,
    [carId, vehicles],
  );

  /** Même gabarit de message que /aeroport : une ligne par information. */
  const message = useMemo(() => {
    if (!flight.trim() || !arrival || !name.trim() || !whatsapp.trim()) return "";
    return [
      copy.form.messageIntro,
      `${copy.form.airport}: ${copy.names[selected].full} (${airport.code})`,
      `${copy.form.flight}: ${flight.trim()}`,
      `${copy.form.arrival}: ${arrival.replace("T", " ")}`,
      `${copy.form.name}: ${name.trim()}`,
      `${copy.form.phone}: ${internationalPhone(whatsapp)}`,
      `${copy.form.car}: ${selectedCar ? `${selectedCar.brand} ${selectedCar.model}` : copy.form.noPreference}`,
      `${copy.form.babySeat}: ${babySeat ? copy.form.yes : copy.form.no}`,
    ].join("\n");
  }, [
    airport.code,
    arrival,
    babySeat,
    copy.form,
    copy.names,
    flight,
    name,
    selected,
    selectedCar,
    whatsapp,
  ]);

  const waHref = waDigits && message
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`
    : null;

  /* Le choix reste local à la section : aucun paramètre d'URL n'est écrit,
     le lien profond vers /aeroport?airport=… vivant sur la page dédiée. */
  const chooseAirport = (id: AirportId) => {
    if (id === selected) return;
    setSelected(id);
    markTouched("airport");
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = AIRPORTS.length - 1;
    else if (event.key === "ArrowRight") next = (index + (dir === "rtl" ? -1 : 1) + AIRPORTS.length) % AIRPORTS.length;
    else if (event.key === "ArrowLeft") next = (index + (dir === "rtl" ? 1 : -1) + AIRPORTS.length) % AIRPORTS.length;
    else return;
    event.preventDefault();
    const id = AIRPORTS[next].id;
    setSelected(id);
    tabRefs.current[id]?.focus();
  };

  /** Le focus suit l'étape : on le pose sur le titre, jamais dans le vide. */
  useEffect(() => {
    const heading = panelRef.current?.querySelector<HTMLElement>("[data-step-heading]");
    heading?.focus({ preventScroll: true });
  }, [step]);

  const goNext = () => {
    const missing = stepFields[step].filter((field) => errors[field]);
    if (missing.length > 0) {
      setTouched((prev) => {
        const next = { ...prev };
        for (const field of missing) next[field] = true;
        return next;
      });
      const first = missing[0];
      panelRef.current?.querySelector<HTMLElement>(`#arrival-${first}`)?.focus();
      return;
    }
    setStep((prev) => Math.min(prev + 1, 3));
  };
  const goBack = () => setStep((prev) => Math.max(prev - 1, 0));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < 3) {
      goNext();
      return;
    }
    const invalid = FIELD_ORDER.find((field) => errors[field]);
    if (invalid) {
      setTouched({ airport: true, flight: true, arrival: true, name: true, phone: true, car: true });
      setStep(invalid === "flight" || invalid === "arrival" ? 1 : 2);
      return;
    }
    if (!waHref) return;
    window.open(waHref, "_blank", "noopener,noreferrer");
  };

  const errorLine = (field: Field) =>
    errorFor(field) ? (
      <p id={`arrival-${field}-error`} className="hm-air__error" role="alert">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{errorFor(field)}</span>
      </p>
    ) : null;

  const stepTitles = copy.steps.map((item) => item.title);

  return (
    <section className="hm-air" aria-labelledby="home-airport-title" id="arrivee">
      <div className="hm-air__inner">
        <div className="hm-head">
          <p className="hm-head__label">{chrome.label}</p>
          <h2 id="home-airport-title" className="hm-head__title">
            {chrome.title}
          </h2>
          <p className="hm-head__desc">{chrome.desc}</p>
        </div>

        <div className="hm-air__layout">
          <form className="hm-air__form" noValidate onSubmit={onSubmit}>
            <div
              role="tablist"
              aria-label={copy.page.selectorLabel}
              aria-orientation="horizontal"
              className="hm-air__tabs"
            >
              {AIRPORTS.map((option, index) => (
                <button
                  key={option.id}
                  ref={(node) => {
                    tabRefs.current[option.id] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`home-airport-tab-${option.id}`}
                  aria-selected={option.id === selected}
                  aria-controls="home-airport-panel"
                  tabIndex={option.id === selected ? 0 : -1}
                  className="hm-air__tab"
                  onClick={() => chooseAirport(option.id)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                >
                  <span className="hm-air__tab-name">{copy.names[option.id].tab}</span>
                  <span className="hm-air__tab-code" dir="ltr">
                    {option.code}
                  </span>
                  {option.id === selected ? (
                    <Check className="hm-air__tab-check" size={14} strokeWidth={2.4} aria-hidden="true" />
                  ) : null}
                </button>
              ))}
            </div>

            <ol className="hm-air__steps" aria-label={chrome.stepsLabel}>
              {stepTitles.map((title, index) => {
                const state = index === step ? "current" : index < step ? "done" : "todo";
                return (
                  <li
                    key={title}
                    className={`hm-air__step hm-air__step--${state}`}
                    aria-current={state === "current" ? "step" : undefined}
                  >
                    <span className="hm-air__step-num" aria-hidden="true">
                      {state === "done" ? <Check size={12} strokeWidth={3} /> : String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="hm-air__step-label">{title}</span>
                  </li>
                );
              })}
            </ol>

            <p className="sr-only" aria-live="polite">
              {fill(chrome.stepOf, { n: String(step + 1), total: "4" })} — {stepTitles[step]}
            </p>

            <div
              id="home-airport-panel"
              role="tabpanel"
              aria-labelledby={`home-airport-tab-${selected}`}
              className="hm-air__panel"
              ref={panelRef}
            >
              <h3 className="hm-air__panel-title" data-step-heading tabIndex={-1}>
                {stepTitles[step]}
              </h3>
              <p className="hm-air__panel-desc">{copy.steps[step].description}</p>

              {step === 0 ? (
                <div className="hm-air__choice">
                  <p className="hm-air__choice-name">{copy.names[selected].full}</p>
                  <p className="hm-air__choice-meta">
                    <span className="hm-air__code" dir="ltr">
                      {airport.code}
                    </span>
                    {copy.home.reassurance}
                  </p>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="hm-air__fields">
                  <div className="hm-air__field">
                    <FieldLabel htmlFor="arrival-flight">{copy.form.flight}</FieldLabel>
                    <Input
                      id="arrival-flight"
                      name="flight"
                      value={flight}
                      onChange={(event) => setFlight(event.target.value)}
                      onBlur={() => markTouched("flight")}
                      aria-invalid={Boolean(errorFor("flight"))}
                      aria-describedby={errorFor("flight") ? "arrival-flight-error" : undefined}
                      autoComplete="off"
                      dir="ltr"
                      placeholder="AT 123"
                    />
                    {errorLine("flight")}
                  </div>
                  <div className="hm-air__field">
                    <FieldLabel htmlFor="arrival-datetime">{copy.form.arrival}</FieldLabel>
                    <Input
                      id="arrival-datetime"
                      name="arrival"
                      type="datetime-local"
                      value={arrival}
                      onChange={(event) => setArrival(event.target.value)}
                      onBlur={() => markTouched("arrival")}
                      aria-invalid={Boolean(errorFor("arrival"))}
                      aria-describedby={errorFor("arrival") ? "arrival-arrival-error" : undefined}
                    />
                    {errorLine("arrival")}
                  </div>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="hm-air__fields">
                  <div className="hm-air__field">
                    <FieldLabel htmlFor="arrival-name">{copy.form.name}</FieldLabel>
                    <Input
                      id="arrival-name"
                      name="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      onBlur={() => markTouched("name")}
                      aria-invalid={Boolean(errorFor("name"))}
                      aria-describedby={errorFor("name") ? "arrival-name-error" : undefined}
                      autoComplete="name"
                    />
                    {errorLine("name")}
                  </div>
                  <div className="hm-air__field">
                    <FieldLabel htmlFor="arrival-phone">{copy.form.phone}</FieldLabel>
                    <Input
                      id="arrival-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      value={whatsapp}
                      onChange={(event) => setWhatsapp(event.target.value)}
                      onBlur={() => markTouched("phone")}
                      aria-invalid={Boolean(errorFor("phone"))}
                      aria-describedby={errorFor("phone") ? "arrival-phone-error" : undefined}
                      autoComplete="tel"
                      dir="ltr"
                      placeholder="+212 6 00 00 00 00"
                    />
                    {errorLine("phone")}
                  </div>
                  <div className="hm-air__field">
                    <FieldLabel htmlFor="arrival-car">{copy.form.car}</FieldLabel>
                    <Select
                      id="arrival-car"
                      name="car"
                      value={carId}
                      onChange={(event) => setCarId(event.target.value)}
                    >
                      <option value="">{copy.form.noPreference}</option>
                      {vehicles.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.brand} {vehicle.model}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <label className="hm-air__check">
                    <input
                      type="checkbox"
                      checked={babySeat}
                      onChange={(event) => setBabySeat(event.target.checked)}
                    />
                    <span>{copy.form.babySeat}</span>
                  </label>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="hm-air__review">
                  {message ? (
                    <pre className="hm-air__message" dir="auto">
                      {message}
                    </pre>
                  ) : (
                    <p className="hm-air__empty">{chrome.previewEmpty}</p>
                  )}
                  <p className="hm-air__meeting">{copy.meeting}</p>
                </div>
              ) : null}

              <div className="hm-air__actions">
                {step > 0 ? (
                  <button type="button" className="hm-air__back" onClick={goBack}>
                    <ArrowLeft className="rtl-flip" size={16} aria-hidden="true" />
                    {chrome.back}
                  </button>
                ) : null}

                {step < 3 ? (
                  <button type="button" className="hm-air__next" onClick={goNext}>
                    {chrome.next}
                    <ArrowRight className="rtl-flip" size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="submit" className="hm-air__next" disabled={!waHref}>
                    <WhatsAppGlyph className="size-4" />
                    {copy.form.send}
                  </button>
                )}
              </div>

              {step === 3 && !waDigits ? (
                <p className="hm-air__error" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.form.whatsappUnavailable}</span>
                </p>
              ) : null}
            </div>
          </form>

          <aside className="hm-air__aside" aria-label={chrome.preview}>
            <p className="hm-air__aside-label">{chrome.preview}</p>
            {message ? (
              <p className="hm-air__aside-text" dir="auto">
                {message.split("\n").map((line, index) => (
                  <span key={`${index}-${line.slice(0, 12)}`}>{line}</span>
                ))}
              </p>
            ) : (
              <p className="hm-air__aside-text hm-air__aside-text--empty">{chrome.previewEmpty}</p>
            )}

            <div className="hm-air__aside-actions">
              {waHref ? (
                <a
                  className="hm-air__wa"
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppGlyph className="size-4" />
                  {copy.page.whatsapp}
                </a>
              ) : null}
              {telHref ? (
                <a className="hm-air__tel" href={telHref}>
                  <Phone size={15} aria-hidden="true" />
                  {copy.page.call}
                </a>
              ) : null}
            </div>

            <Link className="hm-air__page-link" href={localizedPath("/aeroport", locale)}>
              {chrome.pageCta}
              <ExternalLink size={14} aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
