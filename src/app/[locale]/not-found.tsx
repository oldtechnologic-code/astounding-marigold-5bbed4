import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function LocaleNotFound() {
  const t = await getTranslations("notFound");

  return (
    <main id="main-content" className="foundation-stage">
      <section aria-labelledby="not-found-title">
        <p className="font-mono">404</p>
        <h1 id="not-found-title" className="font-display">
          {t("title")}
        </h1>
        <Link href="/">{t("home")}</Link>
      </section>
    </main>
  );
}
