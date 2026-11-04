export const agency = {
  name: "Ahmed Red Cars",
  address: {
    line1: "20 rue Ghana, App N2, 1er étage",
    district: "Diour Jamaa",
    city: "Rabat",
    postalCode: "10000",
    countryCode: "MA",
  },
  phoneDisplay: "+212 661-412759",
  phoneE164: "+212661412759",
  whatsappDigits: "212661412759",
  email: "ahmed.redcars@gmail.com",
  serviceCities: ["Rabat", "Salé"] as const,
  airportCodes: ["RBA", "CMN"] as const,
} as const;

export const whatsappUrl = (message?: string) => {
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${agency.whatsappDigits}${query}`;
};
