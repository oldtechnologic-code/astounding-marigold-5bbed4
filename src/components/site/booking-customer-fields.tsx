"use client";

import { useMemo } from "react";
import { AlertCircle, Building2, FileText, Home, IdCard, Mail, Phone, User, Users } from "lucide-react";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { useI18n } from "./i18n-provider";
import { cn } from "@/lib/utils";
import {
  NATIONALITY_CODES,
  isMoroccanNationality,
  type CustomerField,
  type CustomerValues,
  SECOND_DRIVER_FIELDS,
  type SecondDriverField,
  type SecondDriverValues,
} from "@/lib/reservation-customer";

/** Keep translated labels unchanged while styling every required marker alike. */
export function RedAsterisks({ text }: { text: string }) {
  return <>{text.split("*").map((part, index) => <span key={index}>{index > 0 && <span className="text-danger" aria-hidden="true">*</span>}{part}</span>)}</>;
}

export function BookingCustomerFields({
  values,
  errors,
  touched,
  onChange,
  onBlur,
  secondDriverValues,
  secondDriverEnabled,
  onSecondDriverToggle,
  onSecondDriverChange,
  onSecondDriverBlur,
}: {
  values: CustomerValues;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  onChange: (field: CustomerField, value: string) => void;
  onBlur: (field: CustomerField) => void;
  secondDriverValues: SecondDriverValues;
  secondDriverEnabled: boolean;
  onSecondDriverToggle: (enabled: boolean) => void;
  onSecondDriverChange: (field: SecondDriverField, value: string) => void;
  onSecondDriverBlur: (field: SecondDriverField) => void;
}) {
  const { t, locale } = useI18n();
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return ["MA", ...NATIONALITY_CODES.filter(code => code !== "MA")].map(code => ({ code, label: code === "MA" ? t.bookingForm.defaultNationality : names.of(code) || code }));
  }, [locale, t]);
  const moroccan = isMoroccanNationality(values.nationality);
  const labels: Record<CustomerField, string> = {
    firstName: t.booking.firstName, lastName: t.booking.lastName, nationality: t.booking.nationality, city: t.booking.city,
    phone: t.booking.phone, email: t.bookingForm.email, address: t.booking.address, cin: t.booking.cin,
    passportNumber: t.booking.passport, licenseNumber: t.booking.license, licenseCountry: t.booking.licenseCountry, message: t.bookingForm.message,
  };
  const ids: Partial<Record<CustomerField, string>> = { firstName: "bk-first-name", lastName: "bk-last-name", passportNumber: "bk-passport", licenseNumber: "bk-license", licenseCountry: "bk-license-country" };
  const required = new Set<CustomerField>(["firstName", "lastName", "phone", "email", "licenseNumber", moroccan ? "cin" : "passportNumber"]);
  // Placeholders neutres en gris clair — ne ressemblent plus à des valeurs remplies
  const placeholders: Partial<Record<CustomerField, string>> = {
    firstName: locale === "ar" ? "الاسم" : locale === "en" ? "First name" : "Prénom",
    lastName: locale === "ar" ? "النسب" : locale === "en" ? "Last name" : "Nom",
    city: locale === "ar" ? "المدينة" : locale === "en" ? "City" : "Ville",
    phone: "06 12 34 56 78",
    email: "vous@email.com",
    address: locale === "ar" ? "العنوان" : locale === "en" ? "Street address" : "Adresse",
    cin: locale === "ar" ? "رقم البطاقة" : locale === "en" ? "ID number" : "N° CIN",
    passportNumber: locale === "ar" ? "رقم الجواز" : locale === "en" ? "Passport no." : "N° passeport",
    licenseNumber: locale === "ar" ? "رقم الرخصة" : locale === "en" ? "Licence no." : "N° permis",
    message: t.booking.messagePh,
  };
  const autocomplete: Partial<Record<CustomerField, string>> = {
    firstName: "given-name",
    lastName: "family-name",
    city: "address-level2",
    phone: "tel",
    email: "email",
    address: "street-address",
    licenseNumber: "off",
  };
  const inputModeMap: Partial<Record<CustomerField, string>> = {
    phone: "tel",
  };
  const icons: Partial<Record<CustomerField, typeof Phone>> = { city: Building2, phone: Phone, email: Mail, address: Home, message: FileText };
  const field = (name: CustomerField) => {
    const id = ids[name] || `bk-${name}`;
    const invalid = !!errors[name] && !!touched[name];
    const Icon = icons[name];
    const props = {
      id, name, value: values[name], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(name, event.target.value),
      onBlur: () => onBlur(name), required: required.has(name), "aria-required": required.has(name),
      "aria-invalid": invalid, "aria-describedby": invalid ? `${id}-error` : undefined,
    };
    const typeMap: Partial<Record<CustomerField, string>> = { phone: "tel", email: "email" };
    const inputType = typeMap[name] || "text";
    const inputClass = cn("h-11 rounded-xl py-2 text-[16px] placeholder:text-foreground-faint/50", Icon && "ps-10 lg:ps-11", invalid && "border-danger focus:border-danger focus:ring-danger/10");
    return <div key={name} id={`field-${name}`} className={cn("space-y-1.5", (name === "address" || name === "message") && "sm:col-span-2")}>
      <FieldLabel htmlFor={id} className="text-[13px] font-medium">{labels[name].replace(/\s*\*/g, "")}{required.has(name) && <> <span className="text-danger" aria-hidden="true">*</span></>}{name === "message" && <span className="font-normal text-foreground-faint"> — {t.booking.optional}</span>}</FieldLabel>
      <div className="relative">
        {Icon && <Icon aria-hidden="true" className={cn("pointer-events-none absolute start-3.5 h-4 w-4 text-foreground-faint", name === "message" ? "top-3" : "top-1/2 -translate-y-1/2")} />}
        {name === "nationality" ? <Select {...props} selectClassName={inputClass}>{countries.map(country => <option key={country.code} value={country.code}>{country.label}</option>)}</Select>
          : name === "message" ? <textarea {...props} rows={3} placeholder={placeholders[name]} className={cn("w-full min-h-[80px] rounded-xl border border-border bg-surface px-3.5 py-2.5 ps-10 text-[16px] lg:ps-11 lg:min-h-[160px] placeholder:text-foreground-faint/50 focus:border-ink/60 focus:ring-[3px] focus:ring-ink/12 outline-none", invalid && "border-danger focus:border-danger")} style={{ resize: "none" }} />
          : <Input {...props} type={inputType} inputMode={inputModeMap[name] as any} placeholder={placeholders[name]} autoComplete={autocomplete[name]} dir={name === "phone" || name === "email" ? "ltr" : undefined} className={inputClass} />}
      </div>
      {invalid && <p id={`${id}-error`} className="flex items-start gap-1.5 text-[12px] font-medium text-danger"><AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />{errors[name]}</p>}
    </div>;
  };

  const secondDriverLabels: Record<SecondDriverField, string> = {
    firstName: t.booking.firstName,
    lastName: t.booking.lastName,
    idNumber: t.bookingForm.secondDriverIdNumber,
    licenseNumber: t.booking.license,
    phone: t.booking.phone,
  };
  const secondDriverIds: Record<SecondDriverField, string> = {
    firstName: "bk-second-driver-first-name",
    lastName: "bk-second-driver-last-name",
    idNumber: "bk-second-driver-id-number",
    licenseNumber: "bk-second-driver-license",
    phone: "bk-second-driver-phone",
  };
  const secondDriverPlaceholders: Record<SecondDriverField, string> = {
    firstName: locale === "ar" ? "الاسم" : locale === "en" ? "First name" : "Prénom",
    lastName: locale === "ar" ? "النسب" : locale === "en" ? "Last name" : "Nom",
    idNumber: locale === "ar" ? "رقم الوثيقة" : locale === "en" ? "ID number" : "N° CIN / passeport",
    licenseNumber: locale === "ar" ? "رقم الرخصة" : locale === "en" ? "Licence no." : "N° permis",
    phone: "06 12 34 56 78",
  };
  const secondDriverField = (name: SecondDriverField) => {
    const key = `secondDriver.${name}`;
    const id = secondDriverIds[name];
    const requiredField = name !== "phone";
    const invalid = !!errors[key] && !!touched[key];
    const Icon = name === "phone" ? Phone : undefined;
    const inputClass = cn("h-11 rounded-xl py-2 text-[16px] placeholder:text-foreground-faint/50", Icon && "ps-10 lg:ps-11", invalid && "border-danger focus:border-danger focus:ring-danger/10");
    return <div key={name} id={`field-${key}`} className="space-y-1.5">
      <FieldLabel htmlFor={id} className="text-[13px] font-medium">
        {secondDriverLabels[name].replace(/\s*\*/g, "")}
        {requiredField && <> <span className="text-danger" aria-hidden="true">*</span></>}
        {name === "phone" && <span className="font-normal text-foreground-faint"> — {t.booking.optional}</span>}
      </FieldLabel>
      <div className="relative">
        {Icon && <Icon aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />}
        <Input
          id={id}
          name={key}
          type={name === "phone" ? "tel" : "text"}
          inputMode={name === "phone" ? "tel" : undefined}
          value={secondDriverValues[name]}
          placeholder={secondDriverPlaceholders[name]}
          autoComplete={name === "firstName" ? "given-name" : name === "lastName" ? "family-name" : name === "phone" ? "tel" : undefined}
          dir={name === "phone" || name === "idNumber" || name === "licenseNumber" ? "ltr" : undefined}
          onChange={event => onSecondDriverChange(name, event.target.value)}
          onBlur={() => onSecondDriverBlur(name)}
          required={secondDriverEnabled && requiredField}
          aria-required={secondDriverEnabled && requiredField}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          disabled={!secondDriverEnabled}
          className={inputClass}
        />
      </div>
      {invalid && <p id={`${id}-error`} className="flex items-start gap-1.5 text-[12px] font-medium text-danger"><AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />{errors[key]}</p>}
    </div>;
  };

  return <>
    <div className="mb-5"><p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-foreground-faint"><User aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.identity}</p><div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{["firstName", "lastName", "nationality", "city"].map(name => field(name as CustomerField))}</div></div>
    <div className="mb-5"><p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-foreground-faint"><Phone aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.contactGroup}</p><div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{["phone", "email", "address"].map(name => field(name as CustomerField))}</div></div>
    <div className="mb-5"><p className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-foreground-faint"><IdCard aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.documents}</p><div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{["cin", "passportNumber", "licenseNumber", "licenseCountry"].map(name => field(name as CustomerField))}</div></div>

    <section aria-labelledby="second-driver-heading" className="mb-5" data-testid="second-driver-section">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h4 id="second-driver-heading" className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-foreground-faint">
          <Users aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.secondDriverTitle}
        </h4>
        <label htmlFor="bk-second-driver-toggle" className="inline-flex min-w-0 cursor-pointer items-center gap-2.5 text-[13px] font-medium text-foreground">
          <span>{t.bookingForm.secondDriverToggle}</span>
          <input
            id="bk-second-driver-toggle"
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={secondDriverEnabled}
            onChange={event => onSecondDriverToggle(event.target.checked)}
            aria-controls="bk-second-driver-fields"
            aria-expanded={secondDriverEnabled}
          />
          <span
            dir="ltr"
            aria-hidden="true"
            className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-ink/15 motion-reduce:transition-none", secondDriverEnabled ? "bg-ink" : "bg-border")}
          >
            <span className={cn("absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none", secondDriverEnabled && "translate-x-5")} />
          </span>
        </label>
      </div>
      <p className="mb-3 text-[12px] leading-5 text-foreground-faint">{t.bookingForm.secondDriverFree}</p>
      <div
        id="bk-second-driver-fields"
        aria-hidden={!secondDriverEnabled}
        className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none", secondDriverEnabled ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
            {SECOND_DRIVER_FIELDS.map(name => secondDriverField(name))}
          </div>
        </div>
      </div>
    </section>

    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{field("message")}</div>
  </>;
}
