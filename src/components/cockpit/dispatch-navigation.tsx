"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tooltip from "@radix-ui/react-tooltip";
import Image from "next/image";
import { Building2, ChevronDown, ChevronRight, LogOut, MapPin, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { AppIcon } from "@/components/shared/app-icon";
import type { Locale } from "@/lib/cockpit/dashboard-types";
import type { NavGroup } from "./ck-shell";

type NavigationProps = {
  groups: NavGroup[];
  active: string;
  lang: Locale;
  onSelect: (id: string) => void;
};

export function SignOutConfirmDialog({
  open,
  lang,
  onOpenChange,
  onConfirm,
  returnFocus,
}: {
  open: boolean;
  lang: Locale;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  returnFocus?: HTMLButtonElement | null;
}) {
  const fr = lang === "fr";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dispatch-drawer-overlay" />
        <Dialog.Content
          dir={fr ? "ltr" : "rtl"}
          role="alertdialog"
          onCloseAutoFocus={returnFocus ? (event) => {
            event.preventDefault();
            returnFocus.focus();
          } : undefined}
          className="dispatch-confirm-dialog"
        >
          <div className="dispatch-confirm-head">
            <span className="dispatch-confirm-icon" aria-hidden="true">
              <LogOut size={18} />
            </span>
            <div>
              <Dialog.Title>
                {fr ? "Se déconnecter de l’espace agence ?" : "تسجيل الخروج من مساحة الوكالة؟"}
              </Dialog.Title>
              <Dialog.Description>
                {fr
                  ? "Votre session en cours sera fermée sur cet appareil."
                  : "سيتم إنهاء جلستك الحالية على هذا الجهاز."}
              </Dialog.Description>
            </div>
          </div>
          <div className="dispatch-confirm-actions">
            <Dialog.Close asChild>
              <button type="button" className="dispatch-confirm-cancel">
                {fr ? "Annuler" : "إلغاء"}
              </button>
            </Dialog.Close>
            <button
              type="button"
              className="dispatch-confirm-submit"
              onClick={() => {
                onOpenChange(false);
                onConfirm();
              }}
            >
              <LogOut size={15} aria-hidden="true" />
              {fr ? "Se déconnecter" : "تسجيل الخروج"}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function NavigationGroup({ group, active, lang, compact, onSelect }: Omit<NavigationProps, "groups"> & {
  group: NavGroup; compact?: boolean;
}) {

  const selected = group.items.some(item => item.id === active);
  const [expanded, setExpanded] = React.useState(selected);
  // Les autres groupes repliables s'ouvrent lorsque l'un de leurs liens devient actif.
  const [lastActive, setLastActive] = React.useState(active);
  if (active !== lastActive) {
    setLastActive(active);
    if (selected) setExpanded(true);
  }

  const items = <ul>{group.items.map(item => {
    const count = item.count || 0;
    const label = count ? `${item.label} (${count})` : item.label;
    const button = (
      <button type="button" aria-current={active === item.id ? "page" : undefined}
        aria-label={compact || count ? label : undefined} onClick={() => onSelect(item.id)}>
        <AppIcon name={item.icon} size="sm" tone="current" />
        {!compact && <span className="dispatch-nav-label">{item.label}</span>}
        {count > 0 && <span className="dispatch-nav-count" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
      </button>
    );
    return <li key={item.id}>{compact ? (
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="dispatch-nav-tooltip" side={lang === "ar" ? "left" : "right"} sideOffset={10}>
            {label}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    ) : button}</li>;
  })}</ul>;
  if (compact) return <div className="dispatch-nav-group" role="group" aria-label={group.label}>{items}</div>;
  if (group.key === "ops" || group.key === "money") return <div className="dispatch-nav-group" role="group" aria-label={group.label}>
    <div className="dispatch-nav-heading">{group.label}</div>{items}
  </div>;
  return <details className="dispatch-nav-group" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary aria-label={lang === "fr" ? `Section : ${group.label}` : `القسم: ${group.label}`}>
      <span>{group.label}</span><ChevronDown size={12} aria-hidden="true"/>
    </summary><div inert={!expanded}>{items}</div>
  </details>;
}

function Directory({ groups, ...props }: NavigationProps & { compact?: boolean }) {
  return <nav className="dispatch-directory" aria-label={props.lang === "fr" ? "Navigation principale" : "التنقل الرئيسي"}>
    {groups.filter(group=>group.items.length).map(group=><NavigationGroup key={group.key} group={group} {...props}/>)}
  </nav>;
}

function WorkspaceBrand({ compact }: { compact?: boolean }) {
  return <div className="dispatch-brand-lock" title={compact ? "AHMED RED CARS" : undefined}>
    <Image src="/logo-agence-violet.png" width={26} height={26} alt="" />
    <span className={compact ? "sr-only" : undefined}>Ahmed Red Cars</span>
  </div>;
}

function AgencyIdentity({ agency, lang, compact }: { agency: string; lang: Locale; compact?: boolean }) {
  return <div className="rail-passport" title={agency}>
    <span className="passport-mark"><Building2 size={17} aria-hidden="true" /></span>
    <div className={compact ? "sr-only" : "passport-copy"}>
      <strong><bdi>{agency}</bdi></strong>
      <small>{lang === "fr" ? "Espace agence" : "مساحة الوكالة"}</small>
    </div>
  </div>;
}

const platformSubscribe = () => () => {};
const isMac = () => /Mac/i.test(navigator.platform);

export function DispatchHeader({
  groups, active, lang, agency, onSelect, searchLabel, onSearch, onSignOut,
  right, className, compact, onToggle, account, detail,
}: NavigationProps & {
  agency: string;
  searchLabel: string;
  onSearch: () => void;
  onSignOut?: () => void;
  right: React.ReactNode;
  className?: string;
  compact?: boolean;
  onToggle?: () => void;
  account?: React.ReactNode;
  detail?: string;
}) {
  const railToggle = React.useRef<HTMLButtonElement>(null);
  const [drawer, setDrawer] = React.useState(false);
  const [confirmSignOut, setConfirmSignOut] = React.useState(false);
  const directoryLabel = lang === "fr" ? "Toutes les sections" : "جميع الأقسام";

  const mac = React.useSyncExternalStore(platformSubscribe, isMac, () => false);
  const group = groups.find(group => group.items.some(item => item.id === active));
  const current = group?.items.find(item => item.id === active);
  const toggleLabel = compact
    ? lang === "fr" ? "Déplier la navigation" : "توسيع القائمة"
    : lang === "fr" ? "Replier la navigation" : "طي القائمة";
  const Panel = compact ? PanelLeftOpen : PanelLeftClose;

  React.useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => { if (breakpoint.matches) setDrawer(false); };
    breakpoint.addEventListener("change", closeOnDesktop);
    return () => breakpoint.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <header className="dispatch-header midnight-topbar arc-mast" data-has-detail={Boolean(detail) || undefined}>
      <div className={["dispatch-masthead", className].filter(Boolean).join(" ")}>
        <Dialog.Root open={drawer} onOpenChange={setDrawer}>
          <Dialog.Trigger asChild>
            <button className="dispatch-mobile-menu" type="button" aria-label={lang === "fr" ? "Ouvrir le menu" : "فتح القائمة"}><Menu size={21} /></button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="dispatch-drawer-overlay" />
            <Dialog.Content
              dir={lang === "ar" ? "rtl" : "ltr"}
              className="dispatch-drawer arc-directory"
              inert={!drawer}
              data-dashboard={active === "dashboard" || undefined}
              onCloseAutoFocus={event => {
                if (railToggle.current && window.matchMedia("(min-width: 1024px)").matches) {
                  event.preventDefault();
                  railToggle.current.focus();
                }
              }}
            >
              <div className="dispatch-drawer-heading">
                <Dialog.Title className="sr-only">{directoryLabel}</Dialog.Title>
                <WorkspaceBrand />
                <Dialog.Close className="dispatch-plain-icon" aria-label={lang === "fr" ? "Fermer le menu" : "إغلاق القائمة"}><X size={20} /></Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">{lang === "fr" ? "Choisissez une section de votre espace de travail." : "اختر قسمًا من مساحة عملك."}</Dialog.Description>
              {agency && <AgencyIdentity agency={agency} lang={lang}/>}
              <Directory groups={groups} active={active} lang={lang} onSelect={id => { onSelect(id); setDrawer(false); }} />
              {onSignOut && <button className="dispatch-drawer-signout" type="button" onClick={() => { setDrawer(false); setConfirmSignOut(true); }}>
                <AppIcon name="logout" size="sm" tone="current" />
                {lang === "fr" ? "Déconnexion" : "تسجيل الخروج"}
              </button>}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        {onToggle && <button ref={railToggle} className="rail-collapse" type="button" title={toggleLabel}
          aria-label={toggleLabel} aria-expanded={!compact} onClick={onToggle}>
          <Panel size={18} aria-hidden="true" />
        </button>}
        <div className="mobile-header-brand">
          <Image src="/logo-agence-violet.png" width={34} height={34} alt="" />
          <div><strong>Ahmed Red Cars</strong><span><MapPin className="reference-location" size={12} aria-hidden="true" /><bdi>{agency}</bdi></span></div>
        </div>
        <div className="dispatch-header-context">
          {current && group && <nav className="dispatch-breadcrumb" aria-label={lang === "fr" ? "Fil d’Ariane" : "مسار التنقل"}>
            <ol>
              <li className="dispatch-crumb-group">{group.label}</li>
              <li className={detail ? "dispatch-crumb-parent" : "dispatch-crumb-current"}>
                <ChevronRight size={13} aria-hidden="true" />
                {detail ? <button type="button" onClick={() => onSelect(current.id)}>{current.label}</button>
                  : <span aria-current="page" title={current.label}>{current.label}</span>}
              </li>
              {detail && <li className="dispatch-crumb-current">
                <ChevronRight size={13} aria-hidden="true" />
                <span aria-current="page" title={detail}>{detail}</span>
              </li>}
            </ol>
          </nav>}
        </div>
        <button className="dispatch-search" type="button" onClick={onSearch} aria-label={searchLabel}
          title={searchLabel} aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}>
          <Search size={17} aria-hidden="true" />
          <span>{lang === "fr" ? "Rechercher dans l’agence" : "البحث في الوكالة"}</span>
          <kbd dir="ltr" aria-hidden="true">{mac ? "⌘ K" : "Ctrl K"}</kbd>
        </button>
        <div className="dispatch-tools">{right}{account}</div>
      </div>
      {onSignOut && (
        <SignOutConfirmDialog
          open={confirmSignOut}
          lang={lang}
          onOpenChange={setConfirmSignOut}
          onConfirm={onSignOut}
        />
      )}
    </header>
  );
}

export function DispatchRail({ groups, active, lang, onSelect, compact, agency, onSignOut, extra, account }: NavigationProps & {
  compact: boolean;
  agency: string;
  onSignOut?: () => void;
  extra?: React.ReactNode;
  account?: React.ReactNode;
}) {
  const [confirmSignOut, setConfirmSignOut] = React.useState(false);
  return (
    <aside className="dispatch-rail midnight-sidebar arc-directory" data-compact={compact}>
      <div className="dispatch-rail-identity">
        <WorkspaceBrand compact={compact} />
        {agency && <AgencyIdentity agency={agency} lang={lang} compact={compact} />}
      </div>
      <Tooltip.Provider delayDuration={220}>
        <Directory groups={groups} active={active} lang={lang} onSelect={onSelect} compact={compact} />
      </Tooltip.Provider>
      {(account || extra || onSignOut) && <div className="rail-utilities">
        {account}{extra}
        {onSignOut && <button className="dispatch-plain-icon" type="button" onClick={() => setConfirmSignOut(true)}
          aria-label={lang === "fr" ? "Déconnexion" : "تسجيل الخروج"} title={lang === "fr" ? "Déconnexion" : "تسجيل الخروج"}>
          <LogOut size={17} aria-hidden="true" />
        </button>}
      </div>}
      {onSignOut && (
        <SignOutConfirmDialog
          open={confirmSignOut}
          lang={lang}
          onOpenChange={setConfirmSignOut}
          onConfirm={onSignOut}
        />
      )}
    </aside>
  );
}
