import type { Locale } from "@/lib/messages";

/**
 * CONTENUS DES SECTIONS RESTAURÉES DE L'ACCUEIL
 * ------------------------------------------------------------
 * Trois sections rendues à l'accueil après la refonte :
 *   · « Voiture du mois »      (libellés ; la voiture vit dans lib/car-of-month.ts)
 *   · « Showroom + sélection » (carrousel unique de la flotte)
 *   · « Par usage »            (famille / affaires / plaisir)
 *   · « Arrivée aéroport »     (formulaire en 4 étapes, message WhatsApp)
 *
 * Pourquoi un fichier et non `lib/messages.ts` : les textes de l'arrivée
 * vivent déjà dans `data/airports.ts`, ceux du chauffeur dans
 * `data/chauffeur.ts`. On suit le même chemin — un fichier de contenu
 * par domaine, trois langues, aucune chaîne écrite dans un composant.
 *
 * Ce qui n'est PAS ici : les faits. Prix, places, boîte, carburant et
 * disponibilité viennent de la flotte ; les aéroports, de `data/airports`.
 */

export interface UsageCard {
  key: "family" | "business" | "leisure";
  title: string;
  text: string;
  cta: string;
  /** Destination existante : la flotte filtrée par catégorie. */
  href: string;
  /** Catégorie dont on emprunte une photo de flotte, si elle en a une. */
  category: string;
}

export interface HomeExtraCopy {
  showcase: {
    label: string;
    title: string;
    desc: string;
    note: string;
    counter: string;
    prev: string;
    next: string;
    groupLabel: string;
    reserve: string;
    seeFleet: string;
  };
  usages: {
    label: string;
    title: string;
    desc: string;
    cards: UsageCard[];
  };
  month: {
    label: string;
    title: string;
    desc: string;
    sliderLabel: string;
    hint: string;
    exterior: string;
    interior: string;
    reserve: string;
    note: string;
  };
  airport: {
    label: string;
    title: string;
    desc: string;
    stepsLabel: string;
    stepOf: string;
    next: string;
    back: string;
    preview: string;
    previewEmpty: string;
    pageCta: string;
  };
}

const CARD_HREFS = {
  family: "/vehicules?categorie=SUV",
  business: "/vehicules?categorie=Premium",
  leisure: "/vehicules?categorie=Premium",
} as const;

export const homeExtra: Record<Locale, HomeExtraCopy> = {
  fr: {
    showcase: {
      label: "Showroom",
      title: "Faites tourner la flotte.",
      desc: "Les voitures disponibles, une par une : catégorie, boîte, places et tarif journalier TTC. Réservez directement depuis le panneau.",
      note: "Photos non contractuelles : elles présentent le modèle, pas nécessairement le véhicule mis à disposition.",
      counter: "{n} / {total}",
      prev: "Véhicule précédent",
      next: "Véhicule suivant",
      groupLabel: "Carrousel de la flotte disponible",
      reserve: "Réserver",
      seeFleet: "Voir toute la flotte",
    },
    usages: {
      label: "Nos véhicules",
      title: "Une voiture pour chaque usage.",
      desc: "Trois entrées directes vers la flotte filtrée : la famille, les déplacements d'affaires, le plaisir de conduire.",
      cards: [
        {
          key: "family",
          title: "En famille",
          text: "Les SUV de la flotte : cinq places, un coffre pour les valises de tout le monde.",
          cta: "Voir les SUV",
          href: CARD_HREFS.family,
          category: "SUV",
        },
        {
          key: "business",
          title: "Affaires",
          text: "Berlines et modèles premium automatiques, pour un rendez-vous ou une arrivée à l'aéroport.",
          cta: "Voir les premium",
          href: CARD_HREFS.business,
          category: "Premium",
        },
        {
          key: "leisure",
          title: "Plaisir",
          text: "Les modèles premium de la flotte, pour le plaisir de conduire sur la côte.",
          cta: "Voir les premium",
          href: CARD_HREFS.leisure,
          category: "Premium",
        },
      ],
    },
    month: {
      label: "Voiture du mois",
      title: "Deux vues, une seule voiture.",
      desc: "L'extérieur et l'intérieur, sur la même image : faites glisser le curseur.",
      sliderLabel: "Comparer l'extérieur et l'intérieur",
      hint: "Glissez pour voir l'intérieur",
      exterior: "Extérieur",
      interior: "Intérieur",
      reserve: "Réserver cette voiture",
      note: "Photos de modèle non contractuelles : le véhicule mis à disposition peut différer (finition, couleur, sellerie).",
    },
    airport: {
      label: "Arrivée aéroport",
      title: "Demande de prise en charge à l'aéroport",
      desc: "Rabat-Salé ou Mohammed V : quatre étapes, puis un message WhatsApp prêt à relire avant l'envoi.",
      stepsLabel: "Étapes de la demande d'arrivée",
      stepOf: "Étape {n} sur {total}",
      next: "Continuer",
      back: "Retour",
      preview: "Message préparé",
      previewEmpty: "Complétez les étapes : le message se construit au fur et à mesure.",
      pageCta: "Ouvrir la page Arrivée aéroport",
    },
  },

  ar: {
    showcase: {
      label: "المعرض",
      title: "دوّر الأسطول.",
      desc: "السيارات المتوفرة واحدة بعد الأخرى: الفئة، ناقل الحركة، عدد المقاعد والسعر اليومي شامل الرسوم. احجز مباشرة من البطاقة.",
      note: "الصور غير تعاقدية: تعرض الطراز، وليس بالضرورة السيارة التي ستُسلَّم.",
      counter: "{n} / {total}",
      prev: "السيارة السابقة",
      next: "السيارة التالية",
      groupLabel: "شريط السيارات المتوفرة",
      reserve: "احجز",
      seeFleet: "كل الأسطول",
    },
    usages: {
      label: "سياراتنا",
      title: "سيارة لكل استعمال.",
      desc: "ثلاثة مداخل مباشرة إلى الأسطول المصفّى: العائلة، العمل، ومتعة القيادة.",
      cards: [
        {
          key: "family",
          title: "مع العائلة",
          text: "سيارات SUV من الأسطول: خمسة مقاعد وصندوق يتّسع لحقائب الجميع.",
          cta: "سيارات SUV",
          href: CARD_HREFS.family,
          category: "SUV",
        },
        {
          key: "business",
          title: "للعمل",
          text: "سيارات سيدان وطرازات بريميوم أوتوماتيكية، لموعد عمل أو وصول من المطار.",
          cta: "طرازات بريميوم",
          href: CARD_HREFS.business,
          category: "Premium",
        },
        {
          key: "leisure",
          title: "للمتعة",
          text: "طرازات بريميوم من الأسطول، لمتعة القيادة على الطريق الساحلي.",
          cta: "طرازات بريميوم",
          href: CARD_HREFS.leisure,
          category: "Premium",
        },
      ],
    },
    month: {
      label: "سيارة الشهر",
      title: "مشهدان لسيارة واحدة.",
      desc: "الخارج والداخل في صورة واحدة: حرّك المؤشّر.",
      sliderLabel: "مقارنة الخارج بالداخل",
      hint: "حرّك لرؤية الداخل",
      exterior: "الخارج",
      interior: "الداخل",
      reserve: "احجز هذه السيارة",
      note: "صور الطراز غير تعاقدية: السيارة المسلَّمة قد تختلف (التجهيز، اللون، التنجيد).",
    },
    airport: {
      label: "الاستقبال في المطار",
      title: "طلب استقبال في المطار",
      desc: "الرباط-سلا أو محمد الخامس: أربع خطوات، ثم رسالة واتساب جاهزة لمراجعتها قبل الإرسال.",
      stepsLabel: "خطوات طلب الاستقبال",
      stepOf: "الخطوة {n} من {total}",
      next: "متابعة",
      back: "رجوع",
      preview: "الرسالة المُعدّة",
      previewEmpty: "أكمل الخطوات: تُبنى الرسالة تدريجيًا.",
      pageCta: "فتح صفحة الاستقبال في المطار",
    },
  },

  en: {
    showcase: {
      label: "Showroom",
      title: "Spin through the fleet.",
      desc: "The available cars, one at a time: category, gearbox, seats and daily rate incl. VAT. Book straight from the panel.",
      note: "Non-contractual photos: they show the model, not necessarily the car you will be given.",
      counter: "{n} / {total}",
      prev: "Previous vehicle",
      next: "Next vehicle",
      groupLabel: "Available fleet carousel",
      reserve: "Book",
      seeFleet: "See the whole fleet",
    },
    usages: {
      label: "Our cars",
      title: "A car for every use.",
      desc: "Three direct entries into the filtered fleet: family, business and driving pleasure.",
      cards: [
        {
          key: "family",
          title: "Family",
          text: "The fleet's SUVs: five seats and a boot for everyone's luggage.",
          cta: "See the SUVs",
          href: CARD_HREFS.family,
          category: "SUV",
        },
        {
          key: "business",
          title: "Business",
          text: "Automatic saloons and premium models, for a meeting or an airport arrival.",
          cta: "See the premium cars",
          href: CARD_HREFS.business,
          category: "Premium",
        },
        {
          key: "leisure",
          title: "Pleasure",
          text: "The fleet's premium models, for the pleasure of driving along the coast.",
          cta: "See the premium cars",
          href: CARD_HREFS.leisure,
          category: "Premium",
        },
      ],
    },
    month: {
      label: "Car of the month",
      title: "Two views, one car.",
      desc: "Outside and inside on a single image: drag the handle.",
      sliderLabel: "Compare the exterior and the interior",
      hint: "Drag to see the interior",
      exterior: "Exterior",
      interior: "Interior",
      reserve: "Book this car",
      note: "Non-contractual model photos: the car you are given may differ (trim, colour, upholstery).",
    },
    airport: {
      label: "Airport arrival",
      title: "Airport pick-up request",
      desc: "Rabat-Salé or Mohammed V: four steps, then a WhatsApp message ready to review before sending.",
      stepsLabel: "Airport request steps",
      stepOf: "Step {n} of {total}",
      next: "Continue",
      back: "Back",
      preview: "Prepared message",
      previewEmpty: "Complete the steps: the message builds up as you go.",
      pageCta: "Open the airport arrival page",
    },
  },
};
