import { notFound } from "next/navigation";

/** Toute URL inconnue affiche la page 404 dans la langue de la page ([lang]/not-found.tsx). */
export default function UnknownPage() {
  notFound();
}
