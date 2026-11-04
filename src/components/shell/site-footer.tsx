import { getTranslations } from "next-intl/server";
import { agency, whatsappUrl } from "@/config/agency";

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="site-footer">
      <section className="site-footer__brand" aria-labelledby="footer-brand">
        <h2 id="footer-brand">{t("copyright")}</h2>
        <p>{agency.address.line1}</p>
        <p>
          {agency.address.district}, {agency.address.city}{" "}
          {agency.address.postalCode}
        </p>
      </section>
      <section aria-labelledby="footer-address">
        <h2 id="footer-address">{t("serviceArea")}</h2>
        <p>{t("coverage")}</p>
      </section>
      <section aria-labelledby="footer-contact">
        <h2 id="footer-contact">{t("contact")}</h2>
        <div className="site-footer__links">
          <a href={`tel:${agency.phoneE164}`}>{agency.phoneDisplay}</a>
          <a href={whatsappUrl()} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <a href={`mailto:${agency.email}`}>{agency.email}</a>
        </div>
      </section>
      <div className="site-footer__legal">
        <span>
          © {new Date().getFullYear()} {t("copyright")}
        </span>
        <span>{agency.address.countryCode}</span>
      </div>
    </footer>
  );
}
