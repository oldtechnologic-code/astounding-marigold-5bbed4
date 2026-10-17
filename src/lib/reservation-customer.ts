import { z } from "zod";
import { PHONE_REGEX } from "./validation";

/** ISO 3166-1 alpha-2 values, independent of translated country labels. */
export const NATIONALITY_CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ") as [string, ...string[]];
export const isMoroccanNationality = (code: string) => code === "MA";
const emptyToUndefined = (value: unknown) => typeof value === "string" && !value.trim() ? undefined : value;
const required = (code: string, max: number) => z.preprocess(
  value => value === undefined ? "" : value,
  z.string({ invalid_type_error: "invalid" }).trim().min(1, code).max(max, "tooLong"),
);
const optional = (max: number) => z.preprocess(emptyToUndefined, z.string({ invalid_type_error: "invalid" }).trim().max(max, "tooLong").optional());

/** Stable message codes are translated by the existing dictionary on the client. */
export const reservationCustomerSchema = z.object({
  firstName: required("firstNameRequired", 80),
  lastName: required("lastNameRequired", 80),
  phone: z.preprocess(value => value === undefined ? "" : value,
    z.string({ invalid_type_error: "invalid" }).trim().min(1, "phoneRequired").min(6, "phoneInvalid").max(20, "phoneInvalid").regex(PHONE_REGEX, "phoneInvalid")),
  email: z.preprocess(value => value === undefined ? "" : value,
    z.string({ invalid_type_error: "invalid" }).trim().min(1, "emailRequired").email("emailInvalid").max(254, "tooLong")),
  cin: optional(40),
  passportNumber: optional(40),
  licenseNumber: required("licenseRequired", 40),
  nationality: z.enum(NATIONALITY_CODES, { errorMap: () => ({ message: "nationalityInvalid" }) }).default("MA"),
  licenseCountry: optional(80),
  city: optional(80),
  address: optional(200),
  message: optional(2000),
}).superRefine((data, ctx) => {
  if (isMoroccanNationality(data.nationality) && !data.cin) ctx.addIssue({ code: "custom", path: ["cin"], message: "cinRequired" });
  if (!isMoroccanNationality(data.nationality) && !data.passportNumber) ctx.addIssue({ code: "custom", path: ["passportNumber"], message: "passportRequired" });
});

/** One optional additional driver; its fields are validated only when enabled. */
export const secondDriverSchema = z.object({
  firstName: required("secondDriverFirstNameRequired", 80),
  lastName: required("secondDriverLastNameRequired", 80),
  idNumber: required("secondDriverIdNumberRequired", 40),
  licenseNumber: required("secondDriverLicenseNumberRequired", 40),
  phone: z.preprocess(
    emptyToUndefined,
    z.string({ invalid_type_error: "invalid" }).trim()
      .min(6, "secondDriverPhoneInvalid")
      .max(20, "secondDriverPhoneInvalid")
      .regex(PHONE_REGEX, "secondDriverPhoneInvalid")
      .optional(),
  ),
});

export const SECOND_DRIVER_FIELDS = ["firstName", "lastName", "idNumber", "licenseNumber", "phone"] as const;
export type SecondDriverField = typeof SECOND_DRIVER_FIELDS[number];
export type SecondDriverValues = Record<SecondDriverField, string>;

export const CUSTOMER_FIELDS = ["firstName", "lastName", "nationality", "city", "phone", "email", "address", "cin", "passportNumber", "licenseNumber", "licenseCountry", "message"] as const;
export type CustomerField = typeof CUSTOMER_FIELDS[number];
export type CustomerValues = Record<CustomerField, string>;
