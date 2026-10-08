"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type Lang = "fr" | "ar";

interface I18nContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  dir: "ltr" | "rtl";
}

const I18nContext = createContext<I18nContextType>({
  lang: "fr",
  setLang: () => {},
  t: (k: string) => k,
  dir: "ltr",
});

// ============ Traductions ============
const translations: Record<string, { fr: string; ar: string }> = {
  // Navigation
  "nav.dashboard": { fr: "Tableau de bord", ar: "لوحة التحكم" },
  "nav.vehicles": { fr: "Flotte", ar: "الأسطول" },
  "nav.fleet": { fr: "Flotte", ar: "الأسطول" },
  "nav.reservations": { fr: "Réservations", ar: "الحجوزات" },
  "nav.calendar": { fr: "Calendrier", ar: "التقويم" },
  "nav.invoices": { fr: "Factures", ar: "الفواتير" },
  "nav.maintenance": { fr: "Maintenance", ar: "الصيانة" },
  "nav.infractions": { fr: "Infractions", ar: "المخالفات" },
  "nav.sinistres": { fr: "Sinistres", ar: "الحوادث" },
  "nav.tasrih": { fr: "Déclarations préalables", ar: "التصاريح المسبقة" },
  "nav.clients": { fr: "Clients", ar: "العملاء" },
  "nav.blacklist": { fr: "Liste noire", ar: "القائمة السوداء" },
  "nav.settings": { fr: "Paramètres", ar: "الإعدادات" },
  "nav.audit": { fr: "Journal d'audit", ar: "سجل التدقيق" },
  "nav.fleet": { fr: "Flotte", ar: "الأسطول" },
  "nav.more": { fr: "Plus", ar: "المزيد" },
  "nav.tva": { fr: "TVA 20% appliquée automatiquement sur toutes les facturations", ar: "ضريبة القيمة المضافة 20% مطبقة تلقائيًا على جميع الفواتير" },
  "nav.group.overview": { fr: "Vue d'ensemble", ar: "نظرة عامة" },
  "nav.group.operations": { fr: "Opérations", ar: "العمليات" },
  "nav.group.finance": { fr: "Finance", ar: "المالية" },
  "nav.group.management": { fr: "Gestion", ar: "الإدارة" },

  // Menu de choix du « + » de la barre de navigation inférieure (mobile)
  "quickadd.trigger": { fr: "Ajouter", ar: "إضافة" },
  "quickadd.title": { fr: "Que souhaitez-vous ajouter ?", ar: "ماذا تريد أن تضيف؟" },
  "quickadd.reservation.title": { fr: "Nouvelle réservation", ar: "حجز جديد" },
  "quickadd.reservation.subtitle": { fr: "Créer une réservation pour un client", ar: "إنشاء حجز لأحد العملاء" },
  "quickadd.vehicle.title": { fr: "Nouveau véhicule", ar: "مركبة جديدة" },
  "quickadd.vehicle.subtitle": { fr: "Ajouter un véhicule à la flotte", ar: "إضافة مركبة إلى الأسطول" },

  // Login
  "login.title": { fr: "Connexion", ar: "تسجيل الدخول" },
  "login.subtitle": { fr: "Connectez-vous à votre espace de gestion", ar: "سجل الدخول إلى مساحة الإدارة الخاصة بك" },
  "login.email": { fr: "Email", ar: "البريد الإلكتروني" },
  "login.password": { fr: "Mot de passe", ar: "كلمة المرور" },
  "login.button": { fr: "Se connecter", ar: "تسجيل الدخول" },
  "login.connecting": { fr: "Connexion...", ar: "جاري الاتصال..." },
  "login.demo": { fr: "Comptes démo · mdp: atlas2026", ar: "حسابات تجريبية · كلمة المرور: atlas2026" },
  "login.success": { fr: "Connexion réussie", ar: "تم تسجيل الدخول بنجاح" },
  "login.continue": { fr: "Continuer vers l'application", ar: "المتابعة إلى التطبيق" },
  "login.hero.title": { fr: "Gérez votre flotte", ar: "أدر أسطولك" },
  "login.hero.subtitle": { fr: "en toute simplicité.", ar: "بكل سهولة." },
  "login.hero.desc": { fr: "Plateforme de gestion d'agence de location automobile. Conforme aux standards du marché marocain — TVA 20%, contrats PDF, états des lieux électroniques.", ar: "منصة لإدارة وكالة تأجير السيارات. متوافقة مع معايير السوق المغربي — ضريبة القيمة المضافة 20%، عقود PDF، محاضر استلام وتسليم إلكترونية." },
  "login.must_login": { fr: "Vous devez être connecté pour accéder à l'application", ar: "يجب تسجيل الدخول للوصول إلى التطبيق" },
  "login.go_login": { fr: "Aller à la page de connexion", ar: "الذهاب إلى صفحة تسجيل الدخول" },
  "login.welcome": { fr: "Bonjour", ar: "مرحبا" },
  "login.welcome_pm": { fr: "Bon après-midi", ar: "مساء الخير" },
  "login.welcome_eve": { fr: "Bonsoir", ar: "مساء الخير" },

  // Dashboard
  "dash.title": { fr: "Tableau de bord", ar: "لوحة التحكم" },
  "dash.subtitle": { fr: "Voici ce qui se passe avec votre flotte aujourd'hui", ar: "إليك ما يحدث مع أسطولك اليوم" },
  "dash.new_reservation": { fr: "Nouvelle réservation", ar: "حجز جديد" },
  "dash.revenue": { fr: "Revenus du mois", ar: "إيرادات الشهر" },
  "dash.available": { fr: "Véhicules disponibles", ar: "المركبات المتاحة" },
  "dash.payments": { fr: "Paiements reçus", ar: "المدفوعات المستلمة" },
  "dash.unpaid": { fr: "Impayés", ar: "غير مدفوعة" },
  "dash.revenue_chart": { fr: "Évolution des revenus", ar: "تطور الإيرادات" },
  "dash.fleet_category": { fr: "Flotte par catégorie", ar: "الأسطول حسب الفئة" },
  "dash.vehicles": { fr: "Véhicules", ar: "مركبات" },
  "dash.returns": { fr: "Retours prévus", ar: "الإرجاعات المتوقعة" },
  "dash.returns_desc": { fr: "Véhicules en location et temps restant", ar: "المركبات المؤجرة والوقت المتبقي" },
  "dash.maintenance_due": { fr: "Maintenance à venir", ar: "الصيانة القادمة" },
  "dash.fleet_status": { fr: "État de la flotte", ar: "حالة الأسطول" },
  "dash.expenses_vehicle": { fr: "Dépenses par véhicule", ar: "المصاريف حسب المركبة" },
  "dash.expenses_type": { fr: "Répartition par type", ar: "التوزيع حسب النوع" },
  "dash.accounting": { fr: "Comptabilité", ar: "المحاسبة" },
  "dash.fiscal_summary": { fr: "Synthèse fiscale", ar: "ملخص ضريبي" },
  "dash.top_clients": { fr: "Top clients", ar: "أفضل العملاء" },
  "dash.disponibles": { fr: "Disponibles", ar: "متاحة" },
  "dash.loues": { fr: "Loués", ar: "مؤجرة" },
  "dash.en_maintenance": { fr: "En maintenance", ar: "في الصيانة" },
  "dash.indisponibles": { fr: "Indisponibles", ar: "غير متاحة" },
  "dash.manage_fleet": { fr: "Gérer flotte", ar: "إدارة الأسطول" },
  "dash.view_all": { fr: "Voir tout", ar: "عرض الكل" },
  "dash.no_rentals": { fr: "Aucun véhicule en location", ar: "لا توجد مركبات مؤجرة" },
  "dash.all_available": { fr: "Tous les véhicules sont disponibles", ar: "جميع المركبات متاحة" },
  "dash.late": { fr: "En retard de", ar: "متأخر بـ" },
  "dash.in_hours": { fr: "Dans", ar: "خلال" },
  "dash.today_in": { fr: "Aujourd'hui dans", ar: "اليوم خلال" },
  "dash.in_days": { fr: "Dans", ar: "خلال" },
  "dash.days": { fr: "j", ar: "ي" },
  "dash.hours": { fr: "h", ar: "س" },
  "dash.return_expected": { fr: "Retour prévu", ar: "الإرجاع المتوقع" },
  "dash.total_ttc": { fr: "Total TTC", ar: "المجموع شامل الضريبة" },
  "dash.total_ht": { fr: "Total HT", ar: "المجموع قبل الضريبة" },
  "dash.tva_collected": { fr: "TVA collectée", ar: "ضريبة القيمة المضافة المحصلة" },
  "dash.invoices_count": { fr: "factures", ar: "فواتير" },

  // Common
  "common.search": { fr: "Rechercher...", ar: "بحث..." },
  "common.add": { fr: "Ajouter", ar: "إضافة" },
  "common.edit": { fr: "Modifier", ar: "تعديل" },
  "common.delete": { fr: "Supprimer", ar: "حذف" },
  "common.cancel": { fr: "Annuler", ar: "إلغاء" },
  "common.save": { fr: "Enregistrer", ar: "حفظ" },
  "common.close": { fr: "Fermer", ar: "إغلاق" },
  "common.loading": { fr: "Chargement...", ar: "جاري التحميل..." },
  "common.logout": { fr: "Se déconnecter", ar: "تسجيل الخروج" },
  "common.day": { fr: "jour(s)", ar: "يوم" },
  "common.at": { fr: "à", ar: "في" },
  "common.per_day": { fr: "/ jour", ar: "/ يوم" },

  // Vehicle status
  "status.available": { fr: "Disponible", ar: "متاحة" },
  "status.rented": { fr: "Loué", ar: "مؤجرة" },
  "status.maintenance": { fr: "En maintenance", ar: "في الصيانة" },
  "status.reserved": { fr: "Réservé", ar: "محجوزة" },
  "status.out_of_service": { fr: "Immobilisé", ar: "متوقفة" },

  // Reservation status
  "rstatus.pending": { fr: "En attente", ar: "في الانتظار" },
  "rstatus.confirmed": { fr: "Confirmée", ar: "مؤكدة" },
  "rstatus.active": { fr: "En cours", ar: "قيد التنفيذ" },
  "rstatus.completed": { fr: "Terminée", ar: "مكتملة" },
  "rstatus.cancelled": { fr: "Annulée", ar: "ملغاة" },

  // En-tête / drawer mobile
  "header.search": { fr: "Rechercher véhicule, client, réservation…", ar: "البحث عن مركبة، عميل، حجز…" },
  "header.open_search": { fr: "Ouvrir la recherche", ar: "فتح البحث" },
  "header.close_search": { fr: "Fermer la recherche", ar: "إغلاق البحث" },
  "header.search_label": { fr: "Recherche", ar: "البحث" },
  "header.expand_sidebar": { fr: "Déplier le menu", ar: "توسيع القائمة" },
  "header.collapse_sidebar": { fr: "Replier le menu", ar: "طي القائمة" },

  // Recherche globale de l'en-tête (menu déroulant de résultats)
  "search.group.vehicles": { fr: "Véhicules", ar: "المركبات" },
  "search.group.clients": { fr: "Clients", ar: "العملاء" },
  "search.group.reservations": { fr: "Réservations", ar: "الحجوزات" },
  "search.group.invoices": { fr: "Factures", ar: "الفواتير" },
  "search.empty": { fr: "Aucun résultat pour", ar: "لا توجد نتائج عن" },
  "header.preferences": { fr: "Préférences d’affichage", ar: "تفضيلات العرض" },
  "drawer.language": { fr: "Langue", ar: "اللغة" },
  "drawer.theme": { fr: "Thème", ar: "المظهر" },
  "drawer.theme_light": { fr: "Thème clair", ar: "المظهر الفاتح" },
  "drawer.theme_dark": { fr: "Thème sombre", ar: "المظهر الداكن" },
  "drawer.switch_lang": { fr: "Passer en arabe", ar: "التبديل إلى الفرنسية" },
  "drawer.tva_line": { fr: "TVA Maroc 20% appliquée automatiquement", ar: "ض.ق.م المغرب 20% مطبقة تلقائياً" },

  // Lien de signature — WhatsApp / copie
  "wa.send": { fr: "Envoyer par WhatsApp", ar: "إرسال عبر واتساب" },
  "wa.copy": { fr: "Copier le lien", ar: "نسخ الرابط" },
  "wa.copied": { fr: "Lien de signature copié", ar: "تم نسخ رابط التوقيع" },
  "wa.opening": { fr: "Ouverture…", ar: "جارٍ الفتح…" },
  "wa.invalid_phone": { fr: "Numéro de téléphone invalide ou manquant", ar: "رقم الهاتف غير صالح أو مفقود" },
  "wa.link_error": { fr: "Impossible de récupérer le lien de signature", ar: "تعذر الحصول على رابط التوقيع" },
  "wa.copy_error": { fr: "Impossible de copier le lien", ar: "تعذر نسخ الرابط" },
  "wa.signed_on": { fr: "Contrat signé le", ar: "تم توقيع العقد في" },
  "wa.message": {
    fr: "Bonjour {name}, voici le lien pour signer votre contrat de location Ahmed Red Cars : {link}",
    ar: "مرحبا {name}، إليك رابط توقيع عقد الإيجار الخاص بك لدى Ahmed Red Cars : {link}",
  },

  // TVA
  "tva.maroc": { fr: "TVA Maroc 20%", ar: "ض.ق.م المغرب 20%" },
  "nav.tva": { fr: "Gestion de location automobile conforme TVA 20%", ar: "إدارة تأجير السيارات متوافقة مع ض.ق.م 20%" },
  "tva.compliance": { fr: "Conformité fiscale appliquée automatiquement sur toutes les facturations.", ar: "الامتثال الضريبي مطبق تلقائياً على جميع الفوترات." },
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("app-lang") as Lang | null;
      if (saved === "fr" || saved === "ar") return saved;
    }
    return "fr";
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("app-lang", l);
  };

  const t = (key: string): string => {
    const entry = translations[key];
    if (!entry) return key;
    return entry[lang] || entry.fr || key;
  };

  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
