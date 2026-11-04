import { getTranslations } from "next-intl/server";
import { agency } from "@/config/agency";

export default async function HomePage() {
  const t = await getTranslations("foundation");

  return (
    <main
      id="main-content"
      className="foundation-stage"
      aria-label={t("label")}
    >
      <h1 className="sr-only">{agency.name}</h1>
    </main>
  );
}
