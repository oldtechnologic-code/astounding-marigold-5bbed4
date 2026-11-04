import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileMenu } from "./mobile-menu";

const items = [
  { key: "fleet", href: "/vehicules" },
  { key: "rates", href: "/tarifs" },
  { key: "services", href: "/services" },
  { key: "agency", href: "/agence" },
  { key: "contact", href: "/contact" },
] as const;

export async function SiteHeader() {
  const t = await getTranslations("navigation");

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t("skip")}
      </a>
      <header className="site-header">
        <Link
          href="/"
          className="site-header__logo"
          aria-label="Ahmed Red Cars — accueil"
          dir="ltr"
        >
          <Image
            src="/brand/ahmed-red-cars-logo.png"
            alt="Ahmed Red Cars"
            width={1910}
            height={472}
            priority
            unoptimized
          />
        </Link>
        <nav className="site-header__nav" aria-label={t("main")}>
          {items.map(({ key, href }) => (
            <Link key={key} href={href}>
              {t(key)}
            </Link>
          ))}
        </nav>
        <LocaleSwitcher />
        <MobileMenu />
      </header>
    </>
  );
}
