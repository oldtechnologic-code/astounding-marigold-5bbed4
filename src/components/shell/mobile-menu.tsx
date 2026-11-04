"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";

type MenuItem = {
  key: "fleet" | "rates" | "services" | "agency" | "contact";
  href: string;
};

const items: MenuItem[] = [
  { key: "fleet", href: "/vehicules" },
  { key: "rates", href: "/tarifs" },
  { key: "services", href: "/services" },
  { key: "agency", href: "/agence" },
  { key: "contact", href: "/contact" },
];

export function MobileMenu() {
  const t = useTranslations("navigation");

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          className="mobile-menu__trigger site-header__menu"
          type="button"
          aria-label={t("menu")}
        >
          <span className="mobile-menu__icon" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="mobile-menu__overlay" />
        <Dialog.Content className="mobile-menu__panel">
          <Dialog.Title className="sr-only">{t("menu")}</Dialog.Title>
          <Dialog.Close
            className="mobile-menu__close"
            type="button"
            aria-label={t("close")}
          >
            <span aria-hidden="true">×</span>
          </Dialog.Close>
          <nav aria-label={t("menu")}>
            {items.map(({ key, href }) => (
              <Link key={key} href={href}>
                {t(key)}
              </Link>
            ))}
          </nav>
          <LocaleSwitcher />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
