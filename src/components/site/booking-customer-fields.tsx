"use client";

import { useMemo } from "react";
import { AlertCircle, Building2, FileText, Home, IdCard, Mail, Phone, User } from "lucide-react";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { useI18n } from "./i18n-provider";
import { cn } from "@/lib/utils";
import { NATIONALITY_CODES, isMoroccanNationality, type CustomerField, type CustomerValues } from "@/lib/reservation-customer";

/** Keep translated labels unchanged while styling every required marker alike. */
export function RedAsterisks({ text }: { text: string }) {
  return <>{text.split("*").map((part, index) => <span key={index}>{index > 0 && <span className="text-danger" aria-hidden="true">*</span>}{part}</span>)}</>;
}

export function BookingCustomerFields({ values, errors, touched, onChange, onBlur }: {
  values: CustomerValues; errors: Record<string, string>; touched: Record<string, boolean>;
  onChange: (field: CustomerField, value: string) => void; onBlur: (field: CustomerField) => void;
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
  const placeholders: Partial<Record<CustomerField, string>> = { firstName: "Youssef", lastName: "El Amrani", city: t.booking.cityPh, phone: "+212 6 61 23 45 67", email: t.bookingForm.emailPh, address: t.booking.addressPh, cin: t.booking.cinPh, passportNumber: t.booking.passportPh, licenseNumber: t.booking.licensePh, message: t.booking.messagePh };
  const autocomplete: Partial<Record<CustomerField, string>> = { firstName: "given-name", lastName: "family-name", city: "address-level2", phone: "tel", email: "email", address: "street-address" };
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
    const inputClass = cn("h-11 rounded-xl py-2 text-[14px]", Icon && "ps-10 lg:ps-11", invalid && "border-danger focus:border-danger focus:ring-danger/10");
    return <div key={name} id={`field-${name}`} className={cn("space-y-1.5", (name === "address" || name === "message") && "sm:col-span-2")}>
      <FieldLabel htmlFor={id} className="text-[13px] font-medium">{labels[name].replace(/\s*\*/g, "")}{required.has(name) && <> <span className="text-danger" aria-hidden="true">*</span></>}{name === "message" && <span className="font-normal text-foreground-faint"> — {t.booking.optional}</span>}</FieldLabel>
      <div className="relative">
        {Icon && <Icon aria-hidden="true" className={cn("pointer-events-none absolute start-3.5 h-4 w-4 text-foreground-faint", name === "message" ? "top-3" : "top-1/2 -translate-y-1/2")} />}
        {name === "nationality" ? <Select {...props} selectClassName={inputClass}>{countries.map(country => <option key={country.code} value={country.code}>{country.label}</option>)}</Select>
          : name === "message" ? <textarea {...props} rows={3} placeholder={placeholders[name]} className={cn("w-full min-h-[80px] rounded-xl border border-border bg-surface px-3.5 py-2.5 ps-10 text-[14px] lg:ps-11 lg:min-h-[160px] placeholder:text-foreground-faint/80 focus:border-ink/60 focus:ring-[3px] focus:ring-ink/12 outline-none", invalid && "border-danger focus:border-danger")} />
          : <Input {...props} type={name === "phone" ? "tel" : name === "email" ? "email" : "text"} placeholder={placeholders[name]} autoComplete={autocomplete[name]} dir={name === "phone" || name === "email" ? "ltr" : undefined} className={inputClass} />}
      </div>
      {invalid && <p id={`${id}-error`} className="flex items-start gap-1.5 text-[12px] font-medium text-danger"><AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />{errors[name]}</p>}
    </div>;
  };
  return <>
    <div className="mb-5"><p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><User aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.identity}</p><div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{["firstName", "lastName", "nationality", "city"].map(name => field(name as CustomerField))}</div></div>
    <div className="mb-5"><p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><Phone aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.contactGroup}</p><div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{["phone", "email", "address"].map(name => field(name as CustomerField))}</div></div>
    <div><p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><IdCard aria-hidden="true" className="h-3.5 w-3.5" />{t.bookingForm.documents}</p><div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">{["cin", "passportNumber", "licenseNumber", "licenseCountry", "message"].map(name => field(name as CustomerField))}</div></div>
  </>;
}
