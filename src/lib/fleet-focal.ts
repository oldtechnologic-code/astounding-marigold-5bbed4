export const DEFAULT_FLEET_FOCAL = "60% 55%";

/** Cadrage portrait par identifiant exact (différencie deux millésimes d'un même modèle). */
export const FLEET_FOCAL_BY_ID: Record<string, string> = {
  cmtp4mh77000jr0xhmu28bzzo: "83% 55%", // HYUNDAI Tucson 2026 — 3/4 avant droit
  cmtp4mh78000lr0xhogjdvejk: "6% 55%",  // Peugeot 308 2024 — profil orienté à gauche
  cmtp4mh76000hr0xh9oyhttto: "88% 55%", // PEUGEOT 208 2024 — 3/4 avant droit rapproché
  cmuc375cg0003jt04dsgom8p1: "49% 55%", // PEUGEOT 208 2026 — face avant centrée, portes ouvertes
  cmtp4mh75000fr0xhxvbimgf9: "83% 55%", // SEAT ATECA 2026 — 3/4 avant droit
  cmtp4mh7f000xr0xhk814k549: "84% 55%", // SEAT ATECA 2025 — 3/4 avant droit Black Edition
  cmubkp3w00002l0043cmz0104: "60% 55%", // OPEL CORSA 2026
  cmtp4mh6z0009r0xhxj3ph1pr: "88% 55%", // PEUGEOT 208 2025
  cmtp4mh70000br0xhxw9oc4om: "60% 55%", // PEUGEOT 208 2026
  cmtp4mh7b000rr0xhzvs7tpy9: "60% 55%", // PEUGEOT 208 2026
  cmtp4mh7d000vr0xha181ye9e: "60% 55%", // VOLKSWAGEN T-roc 2026
};

/** Repli par modèle normalisé (« marque modèle »). */
export const FLEET_FOCAL_BY_MODEL: Record<string, string> = {
  "hyundai tucson": "83% 55%",
  "peugeot 308": "6% 55%",
  "peugeot 208": "88% 55%",
  "seat ateca": "83% 55%",
  "opel corsa": "60% 55%",
  "volkswagen t-roc": "60% 55%",
};

export function resolveFleetFocal(input: {
  id?: string;
  brand?: string;
  model?: string;
  focal?: string | null;
}): string {
  const explicit = input.focal?.trim();
  if (explicit) return explicit;
  if (input.id && FLEET_FOCAL_BY_ID[input.id]) return FLEET_FOCAL_BY_ID[input.id];
  const key = `${input.brand ?? ""} ${input.model ?? ""}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return FLEET_FOCAL_BY_MODEL[key] ?? DEFAULT_FLEET_FOCAL;
}
