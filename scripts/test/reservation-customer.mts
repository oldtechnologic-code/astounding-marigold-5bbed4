import assert from "node:assert/strict";
import { reservationCustomerSchema, NATIONALITY_CODES } from "../../src/lib/reservation-customer";
import { dictionaries } from "../../src/lib/messages";

const base = { firstName: " Youssef ", lastName: "Test", phone: "+212661234567", email: "test@example.com", licenseNumber: "TEST-123", nationality: "MA" };
const issues = (data: unknown) => {
  const result = reservationCustomerSchema.safeParse(data);
  assert(!result.success);
  return result.error.flatten().fieldErrors;
};
assert.deepEqual(issues(base).cin, ["cinRequired"]);
assert(reservationCustomerSchema.safeParse({ ...base, cin: "AB123" }).success);
assert.deepEqual(issues({ ...base, nationality: "FR" }).passportNumber, ["passportRequired"]);
assert.deepEqual(issues({ ...base, nationality: "FR", cin: "AB123" }).passportNumber, ["passportRequired"]);
assert.deepEqual(issues({ ...base, passportNumber: "P123" }).cin, ["cinRequired"]);
assert(reservationCustomerSchema.safeParse({ ...base, nationality: "FR", passportNumber: "P123" }).success);
assert(reservationCustomerSchema.safeParse({ ...base, nationality: "FR", passportNumber: "P123", cin: "" }).success);
assert(reservationCustomerSchema.safeParse({ ...base, cin: "AB123", passportNumber: "" }).success);
assert.deepEqual(issues({ ...base, cin: " " }).cin, ["cinRequired"]);
assert.deepEqual(issues({ ...base, cin: "AB123", email: "invalid" }).email, ["emailInvalid"]);
assert.deepEqual(issues({ ...base, cin: "AB123", phone: "abcdef" }).phone, ["phoneInvalid"]);
assert.deepEqual(issues({ ...base, cin: "AB123", licenseNumber: "  " }).licenseNumber, ["licenseRequired"]);
const empty = issues({});
for (const key of ["firstName", "lastName", "phone", "email", "cin", "licenseNumber"]) assert(key in empty, key);
for (const label of ["Marocaine", "Moroccan", "مغربية"]) assert(issues({ ...base, nationality: label }).nationality);
assert.deepEqual(issues({ ...base, cin: "AB123", city: "x".repeat(81) }).city, ["tooLong"]);
assert.deepEqual(issues({ ...base, cin: "AB123", firstName: "x".repeat(81) }).firstName, ["tooLong"]);
assert.equal(new Set(NATIONALITY_CODES).size, 249);
for (const nationality of NATIONALITY_CODES) {
  if (nationality === "MA") continue;
  assert.deepEqual(issues({ ...base, nationality, cin: "AB123" }).passportNumber, ["passportRequired"]);
  assert(reservationCustomerSchema.safeParse({ ...base, nationality, passportNumber: "P123" }).success);
}
const keys = Object.keys(dictionaries.fr.bookingForm.customerErrors);
for (const lang of ["fr", "ar", "en"] as const) {
  assert.deepEqual(Object.keys(dictionaries[lang].bookingForm.customerErrors).sort(), [...keys].sort());
  for (const code of Object.values(empty).flat()) assert(dictionaries[lang].bookingForm.customerErrors[code!]);
}
assert.equal(reservationCustomerSchema.parse({ ...base, cin: " AB123 " }).firstName, "Youssef");
console.log("PASS shared customer schema: Moroccan/foreign/optional documents/whitespace/empty/email/phone/licence/codes/i18n");
