import type { Locale } from "@/lib/messages";

/**
 * « Chauffeur privé & circuits touristiques » — configuration et textes.
 *
 * Rien n'est inventé : aucun tarif, délai, avis, chiffre, garantie, langue
 * parlée ni partenaire. Les points à confirmer par le propriétaire portent
 * `// TODO(owner)` et sont rendus avec un libellé neutre.
 */

export const CHAUFFEUR_SLUGS: Record<Locale, string> = {
  fr: "/location-avec-chauffeur",
  ar: "/location-avec-chauffeur",
  en: "/car-rental-with-driver",
};

export type ChauffeurServiceId = "transfert" | "dispo" | "circuit";

export const CHAUFFEUR_SERVICES: readonly ChauffeurServiceId[] = [
  "transfert",
  "dispo",
  "circuit",
];

export function chauffeurServiceFromParam(
  value: string | string[] | undefined,
): ChauffeurServiceId | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return CHAUFFEUR_SERVICES.includes(raw as ChauffeurServiceId)
    ? (raw as ChauffeurServiceId)
    : null;
}

/**
 * Destinations proposées en chips (remplissent le champ itinéraire).
 * TODO(owner) : valider la liste des villes desservies avant publication.
 */
export const CHAUFFEUR_DESTINATIONS = [
  "Rabat",
  "Casablanca",
  "Marrakech",
  "Fès",
  "Chefchaouen",
  "Essaouira",
] as const;

/** Prises en charge proposées en chips (étape 1). */
export const CHAUFFEUR_PICKUPS = [
  "Aéroport Rabat-Salé",
  "Aéroport Mohammed V",
  "Rabat",
  "Casablanca",
] as const;

/**
 * Visuels attendus — à déposer dans /public.
 * TODO(owner) : fournir les fichiers (brief photo dans le rapport de PR).
 *   2400×3000 (4:5, mobile) et 2400×1350 (16:9, desktop), AVIF/WebP.
 * Tant qu'ils sont absents, `ImageSlot` affiche un dégradé ink + grain,
 * sans aucune image distante ni CLS.
 */
export const CHAUFFEUR_MEDIA = {
  /** Berline noire, portière arrière ouverte, chauffeur de dos. */
  portrait: "/images/chauffeur/chauffeur-portrait.jpg",
  /** Détail intérieur cuir (incrustation desktop, optionnelle). */
  interior: "/images/chauffeur/chauffeur-interieur.jpg",
  /** Visuel du hero de la page dédiée (plein cadre). */
  pageHero: "/images/chauffeur/chauffeur-hero.jpg",
  /** Repli : meilleure photo de flotte existante si rien n'est déposé. */
  fallback: "/veh-mercedes-classe-c.jpg",
} as const;

export type ChauffeurCopy = {
  nav: string;
  home: {
    eyebrow: string;
    /** Variante courte du sur-titre, sur une seule ligne (mobile). */
    eyebrowShort: string;
    titleA: string;
    titleB: string;
    titleAccent: string;
    intro: string;
    photoAlt: string;
    chip: string;
    routeLabel: string;
    lines: [string, string, string];
    cta: string;
    ctaSub: string;
    whatsapp: string;
    micro: string;
    /** Teaser (mobile) : « Devis sur demande · Sans engagement ». */
    microTeaser: string;
    photoSlot: string;
  };
  page: {
    eyebrow: string;
    heroTitle: string;
    heroAccent: string;
    heroIntro: string;
    heroAlt: string;
    cta: string;
    scroll: string;
    altFallback: string;
    waysEyebrow: string;
    waysTitle: string;
    idealFor: string;
    choose: string;
    services: Record<
      ChauffeurServiceId,
      { title: string; description: string; ideal: [string, string, string] }
    >;
    stepsEyebrow: string;
    stepsTitle: string;
    steps: [
      { title: string; description: string },
      { title: string; description: string },
      { title: string; description: string },
    ];
    trustEyebrow: string;
    trustTitle: string;
    trust: [string, string, string];
    /** Pastilles de réassurance (mobile) : partie avant le tiret. */
    trustShort: [string, string, string];
    /** Ligne de réassurance sous les 3 étapes (mobile). */
    noPayment: string;
    formEyebrow: string;
    formTitle: string;
    formIntro: string;
    bandTitle: string;
    bandText: string;
  };
  form: {
    step1: string;
    step2: string;
    step1Title: string;
    step2Title: string;
    service: string;
    services: Record<ChauffeurServiceId, string>;
    date: string;
    time: string;
    pickup: string;
    pickupPh: string;
    destination: string;
    destinationPh: string;
    destinationsHint: string;
    duration: string;
    durations: [string, string, string];
    days: string;
    passengers: string;
    bags: string;
    decrement: string;
    increment: string;
    name: string;
    namePh: string;
    phone: string;
    phonePh: string;
    email: string;
    emailPh: string;
    emailOptional: string;
    replyLang: string;
    message: string;
    messagePh: string;
    messageOptional: string;
    consent: string;
    back: string;
    next: string;
    submit: string;
    submitting: string;
    required: string;
    invalidDate: string;
    invalidPhone: string;
    errorTitle: string;
    errorText: string;
    successTitle: string;
    successText: string;
    successWhatsapp: string;
    newRequest: string;
    recap: string;
    stickyCta: string;
  };
  seo: { title: string; description: string };
  whatsappMessage: string;
};

const fr: ChauffeurCopy = {
  nav: "Chauffeur",
  home: {
    eyebrow: "LOCATION AVEC CHAUFFEUR · CIRCUITS TOURISTIQUES",
    eyebrowShort: "LOCATION AVEC CHAUFFEUR",
    titleA: "Installez-vous.",
    titleB: "Nous conduisons.",
    titleAccent: "conduisons.",
    intro:
      "Transferts aéroport, journées à disposition et circuits touristiques, au départ de Rabat-Salé et Casablanca.",
    photoAlt:
      "Berline noire, portière arrière ouverte, chauffeur en costume sombre — location avec chauffeur Ahmed Red Cars.",
    chip: "Rabat-Salé · Casablanca",
    routeLabel: "Nos services avec chauffeur",
    lines: [
      "Prise en charge à l’aéroport ou à l’adresse de votre choix.",
      "À l’heure ou à la journée : rendez-vous, événements, visites.",
      "Des itinéraires sur mesure pour découvrir le Maroc à votre rythme.",
    ],
    cta: "Découvrir le service",
    ctaSub: "Devis sur demande",
    whatsapp: "Écrire sur WhatsApp",
    micro: "Demande sans engagement.",
    microTeaser: "Devis sur demande · Sans engagement",
    photoSlot: "Visuel à fournir — 2400 × 3000, 4:5",
  },
  page: {
    eyebrow: "LOCATION AVEC CHAUFFEUR",
    heroTitle: "Le Maroc, côté passager.",
    heroAccent: "passager.",
    heroIntro:
      "Un chauffeur, une berline, un itinéraire : vous voyagez sans conduire, au départ de Rabat-Salé et Casablanca.",
    heroAlt: "Berline noire premium à l’arrêt, chauffeur ouvrant la portière arrière.",
    cta: "Demander un chauffeur",
    scroll: "DÉCOUVRIR",
    altFallback: "Berline de la flotte Ahmed Red Cars",
    waysEyebrow: "TROIS FAÇONS DE VOYAGER",
    waysTitle: "Trois façons de voyager",
    idealFor: "Idéal pour",
    choose: "Choisir",
    services: {
      transfert: {
        title: "Transferts aéroport",
        description:
          "Prise en charge à l’aéroport ou à l’adresse de votre choix, et trajet direct vers votre destination.",
        ideal: [
          "Arrivées et départs de vol",
          "Transferts hôtel ou gare",
          "Déplacements professionnels",
        ],
      },
      dispo: {
        title: "Chauffeur à disposition",
        description:
          "À l’heure ou à la journée : votre chauffeur reste à proximité et suit votre programme.",
        ideal: [
          "Enchaînement de rendez-vous",
          "Journées d’événement",
          "Visites à la carte",
        ],
      },
      circuit: {
        title: "Circuits touristiques",
        description:
          "Des itinéraires sur mesure pour découvrir le Maroc à votre rythme, sur une ou plusieurs journées.",
        ideal: [
          "Itinéraires de plusieurs jours",
          "Étapes à votre rythme",
          "Groupes et familles",
        ],
      },
    },
    stepsEyebrow: "COMMENT ÇA MARCHE",
    stepsTitle: "Comment ça marche",
    steps: [
      {
        title: "Vous envoyez votre demande",
        description:
          "Vous décrivez le trajet, la date et l’horaire. Aucun paiement n’est demandé à cette étape.",
      },
      {
        title: "Nous confirmons itinéraire et tarif",
        description:
          "Nous revenons vers vous par téléphone ou WhatsApp pour valider chaque point du trajet.",
      },
      {
        title: "Votre chauffeur vous attend",
        description:
          "Le chauffeur et le véhicule sont au lieu et à l’heure convenus.",
      },
    ],
    trustEyebrow: "RÉASSURANCE",
    trustTitle: "Ce que nous pouvons affirmer",
    trust: [
      "Chauffeur professionnel — un chauffeur dédié à chaque trajet.",
      "Trajets sur mesure — itinéraire et horaires définis avec vous.",
      "Échange simple par WhatsApp — une conversation, pas un formulaire.",
    ],
    trustShort: [
      "Chauffeur professionnel",
      "Trajets sur mesure",
      "Échange simple par WhatsApp",
    ],
    noPayment: "Aucun paiement n'est demandé à cette étape.",
    formEyebrow: "VOTRE DEMANDE",
  
    formTitle: "Demander un chauffeur",
    formIntro:
      "Décrivez votre trajet en deux étapes. Nous vous répondons par téléphone ou WhatsApp.",
    bandTitle: "Une question ?",
    bandText: "Écrivez-nous sur WhatsApp, nous répondons directement.",
  },
  form: {
    step1: "Votre trajet",
    step2: "Vos coordonnées",
    step1Title: "Votre trajet",
    step2Title: "Vos coordonnées",
    service: "Service",
    services: {
      transfert: "Transfert",
      dispo: "À disposition",
      circuit: "Circuit",
    },
    date: "Date",
    time: "Heure",
    pickup: "Prise en charge",
    pickupPh: "Aéroport, hôtel ou adresse",
    destination: "Destination / itinéraire",
    destinationPh: "Ville, étapes ou adresse d’arrivée",
    destinationsHint: "Suggestions",
    duration: "Durée",
    durations: ["Demi-journée", "Journée", "Plusieurs jours"],
    days: "Nombre de jours",
    passengers: "Passagers",
    bags: "Bagages",
    decrement: "Retirer",
    increment: "Ajouter",
    name: "Nom",
    namePh: "Nom et prénom",
    phone: "Téléphone / WhatsApp",
    phonePh: "+212 6 00 00 00 00",
    email: "E-mail",
    emailPh: "prenom@exemple.com",
    emailOptional: "facultatif",
    replyLang: "Langue de réponse",
    message: "Message",
    messagePh: "Précisions utiles (vols, étapes, contraintes)",
    messageOptional: "facultatif",
    consent:
      "J’accepte que ces informations soient utilisées pour répondre à ma demande de chauffeur.",
    back: "Retour",
    next: "Continuer",
    submit: "Envoyer la demande",
    submitting: "Envoi en cours",
    required: "Ce champ est requis.",
    invalidDate: "Choisissez une date aujourd’hui ou ultérieure.",
    invalidPhone: "Numéro de téléphone invalide.",
    errorTitle: "Vérifiez le formulaire",
    errorText: "Corrigez les champs signalés puis réessayez.",
    successTitle: "Demande envoyée",
    successText:
      "Merci. Nous revenons vers vous par téléphone ou WhatsApp pour confirmer votre trajet.",
    successWhatsapp: "Poursuivre sur WhatsApp",
    newRequest: "Nouvelle demande",
    recap: "Récapitulatif",
    stickyCta: "Demander un chauffeur",
  },
  seo: {
    title: "Location avec chauffeur à Rabat et Casablanca",
    description:
      "Chauffeur privé et circuits touristiques au départ de Rabat-Salé et Casablanca : transferts aéroport, journées à disposition, itinéraires sur mesure.",
  },
  whatsappMessage: "Bonjour, je souhaite un chauffeur :",
};

const ar: ChauffeurCopy = {
  nav: "سائق خاص",
  home: {
    eyebrow: "كراء مع سائق · رحلات سياحية",
    eyebrowShort: "كراء مع سائق",
    titleA: "استريحوا أنتم.",
    titleB: "ونحن نقود.",
    titleAccent: "ونحن نقود.",
    intro:
      "تنقلات من المطار، سائق رهن الإشارة بالساعة أو باليوم، ورحلات سياحية انطلاقاً من الرباط-سلا والدار البيضاء.",
    photoAlt:
      "سيارة سوداء فاخرة وأبوابها الخلفية مفتوحة مع سائق يرتدي بذلة داكنة — كراء مع سائق، أحمد ريد كارز.",
    chip: "الرباط-سلا · الدار البيضاء",
    routeLabel: "خدماتنا مع سائق",
    lines: [
      "الاستقبال في المطار أو في العنوان الذي تختارونه.",
      "بالساعة أو باليوم: مواعيد، مناسبات وزيارات.",
      "مسارات مفصلة على المقاس لاكتشاف المغرب على وتيرتكم.",
    ],
    cta: "اكتشفوا الخدمة",
    ctaSub: "عرض سعر عند الطلب",
    whatsapp: "راسلونا على واتساب",
    micro: "الطلب لا يلزمكم بشيء.",
    microTeaser: "عرض سعر عند الطلب · دون أي التزام",
    photoSlot: "صورة مطلوبة — 2400 × 3000، 4:5",
  },
  page: {
    eyebrow: "كراء مع سائق",
    heroTitle: "المغرب، من مقعد الراكب.",
    heroAccent: "الراكب.",
    heroIntro:
      "سائق، سيارة فاخرة ومسار واضح: تسافرون دون أن تقودوا، انطلاقاً من الرباط-سلا والدار البيضاء.",
    heroAlt: "سيارة سوداء فاخرة واقفة والسائق يفتح الباب الخلفي.",
    cta: "اطلبوا سائقاً",
    scroll: "اكتشفوا",
    altFallback: "سيارة من أسطول أحمد ريد كارز",
    waysEyebrow: "ثلاث طرق للسفر",
    waysTitle: "ثلاث طرق للسفر",
    idealFor: "مناسب لـ",
    choose: "اختيار",
    services: {
      transfert: {
        title: "تنقلات من المطار",
        description:
          "الاستقبال في المطار أو في العنوان الذي تختارونه، ثم التوجه مباشرة إلى وجهتكم.",
        ideal: ["الوصول والمغادرة في الرحلات", "التنقل إلى الفندق أو المحطة", "التنقلات المهنية"],
      },
      dispo: {
        title: "سائق رهن الإشارة",
        description:
          "بالساعة أو باليوم: يبقى السائق قريباً منكم ويتبع برنامجكم.",
        ideal: ["تتابع المواعيد", "أيام المناسبات", "زيارات حسب الرغبة"],
      },
      circuit: {
        title: "رحلات سياحية",
        description:
          "مسارات مفصلة على المقاس لاكتشاف المغرب على وتيرتكم، ليوم واحد أو عدة أيام.",
        ideal: ["مسارات على عدة أيام", "محطات على وتيرتكم", "المجموعات والعائلات"],
      },
    },
    stepsEyebrow: "كيف يتم الأمر",
    stepsTitle: "كيف يتم الأمر",
    steps: [
      {
        title: "ترسلون طلبكم",
        description:
          "تحددون المسار والتاريخ والوقت. لا يطلب منكم أي أداء في هذه المرحلة.",
      },
      {
        title: "نتفق على المسار والثمن",
        description:
          "نتصل بكم هاتفياً أو عبر واتساب لتأكيد كل تفاصيل الرحلة.",
      },
      {
        title: "السائق في انتظاركم",
        description: "السائق والسيارة في المكان والوقت المتفق عليهما.",
      },
    ],
    trustEyebrow: "ما نضمنه",
    trustTitle: "ما يمكننا تأكيده",
    trust: [
      "سائق مهني — سائق مخصص لكل رحلة.",
      "مسارات على المقاس — المسار والتوقيت بالاتفاق معكم.",
      "تواصل بسيط عبر واتساب — محادثة واحدة، لا نماذج معقدة.",
    ],
    trustShort: ["سائق مهني", "مسارات على المقاس", "تواصل بسيط عبر واتساب"],
    noPayment: "لا يُطلب أي أداء في هذه المرحلة.",

    formEyebrow: "طلبكم",
    formTitle: "اطلبوا سائقاً",
    formIntro:
      "صفوا رحلتكم في خطوتين، ونرد عليكم هاتفياً أو عبر واتساب.",
    bandTitle: "استفسار؟",
    bandText: "راسلونا على واتساب، ونرد عليكم مباشرة.",
  },
  form: {
    step1: "رحلتكم",
    step2: "معلوماتكم",
    step1Title: "رحلتكم",
    step2Title: "معلوماتكم",
    service: "الخدمة",
    services: {
      transfert: "تنقل",
      dispo: "رهن الإشارة",
      circuit: "رحلة",
    },
    date: "التاريخ",
    time: "الوقت",
    pickup: "نقطة الانطلاق",
    pickupPh: "المطار، الفندق أو العنوان",
    destination: "الوجهة / المسار",
    destinationPh: "المدينة، المحطات أو عنوان الوصول",
    destinationsHint: "اقتراحات",
    duration: "المدة",
    durations: ["نصف يوم", "يوم كامل", "عدة أيام"],
    days: "عدد الأيام",
    passengers: "الركاب",
    bags: "الأمتعة",
    decrement: "إنقاص",
    increment: "زيادة",
    name: "الاسم",
    namePh: "الاسم واللقب",
    phone: "الهاتف / واتساب",
    phonePh: "+212 6 00 00 00 00",
    email: "البريد الإلكتروني",
    emailPh: "prenom@exemple.com",
    emailOptional: "اختياري",
    replyLang: "لغة الرد",
    message: "ملاحظات",
    messagePh: "تفاصيل مفيدة (رحلات، محطات، قيود)",
    messageOptional: "اختياري",
    consent: "أوافق على استخدام هذه المعطيات للرد على طلب السائق.",
    back: "رجوع",
    next: "متابعة",
    submit: "إرسال الطلب",
    submitting: "جارٍ الإرسال",
    required: "هذه الخانة مطلوبة.",
    invalidDate: "اختاروا تاريخ اليوم أو تاريخاً لاحقاً.",
    invalidPhone: "رقم الهاتف غير صحيح.",
    errorTitle: "تحققوا من الطلب",
    errorText: "صححوا الخانات المشار إليها ثم أعيدوا المحاولة.",
    successTitle: "تم إرسال الطلب",
    successText:
      "شكراً لكم. سنتصل بكم هاتفياً أو عبر واتساب لتأكيد رحلتكم.",
    successWhatsapp: "متابعة على واتساب",
    newRequest: "طلب جديد",
    recap: "الملخص",
    stickyCta: "اطلبوا سائقاً",
  },
  seo: {
    title: "كراء سيارة مع سائق في الرباط والدار البيضاء",
    description:
      "سائق خاص ورحلات سياحية انطلاقاً من الرباط-سلا والدار البيضاء: تنقلات من المطار، سائق رهن الإشارة، ومسارات مفصلة على المقاس.",
  },
  whatsappMessage: "مرحباً، أرغب في الاستعانة بسائق :",
};

const en: ChauffeurCopy = {
  nav: "With driver",
  home: {
    eyebrow: "CAR RENTAL WITH DRIVER · TOUR ITINERARIES",
    eyebrowShort: "CAR RENTAL WITH DRIVER",
    titleA: "Take your seat.",
    titleB: "We drive.",
    titleAccent: "We drive.",
    intro:
      "Airport transfers, chauffeur by the hour or the day, and tailor-made tours from Rabat-Salé and Casablanca.",
    photoAlt:
      "Black saloon car with the rear door open, chauffeur in a dark suit — car rental with driver, Ahmed Red Cars.",
    chip: "Rabat-Salé · Casablanca",
    routeLabel: "Our chauffeur services",
    lines: [
      "Pick-up at the airport or at the address of your choice.",
      "By the hour or the day: meetings, events, visits.",
      "Tailor-made itineraries to discover Morocco at your own pace.",
    ],
    cta: "Discover the service",
    ctaSub: "Quote on request",
    whatsapp: "Message us on WhatsApp",
    micro: "No obligation when enquiring.",
    microTeaser: "Quote on request · No commitment",
    photoSlot: "Image to supply — 2400 × 3000, 4:5",
  },
  page: {
    eyebrow: "CAR RENTAL WITH DRIVER",
    heroTitle: "Morocco, from the passenger seat.",
    heroAccent: "passenger seat.",
    heroIntro:
      "A chauffeur, a saloon car, an itinerary: you travel without driving, from Rabat-Salé and Casablanca.",
    heroAlt: "Premium black saloon car, chauffeur opening the rear door.",
    cta: "Request a chauffeur",
    scroll: "DISCOVER",
    altFallback: "Saloon car from the Ahmed Red Cars fleet",
    waysEyebrow: "THREE WAYS TO TRAVEL",
    waysTitle: "Three ways to travel",
    idealFor: "Ideal for",
    choose: "Choose",
    services: {
      transfert: {
        title: "Airport transfers",
        description:
          "Pick-up at the airport or at the address of your choice, then a direct ride to your destination.",
        ideal: ["Flight arrivals and departures", "Hotel or station transfers", "Business travel"],
      },
      dispo: {
        title: "Chauffeur at your disposal",
        description:
          "By the hour or the day: your chauffeur stays nearby and follows your schedule.",
        ideal: ["Back-to-back meetings", "Event days", "Visits on demand"],
      },
      circuit: {
        title: "Tour itineraries",
        description:
          "Tailor-made routes to discover Morocco at your own pace, over one or several days.",
        ideal: ["Multi-day itineraries", "Stops at your own pace", "Groups and families"],
      },
    },
    stepsEyebrow: "HOW IT WORKS",
    stepsTitle: "How it works",
    steps: [
      {
        title: "You send your request",
        description:
          "You describe the route, the date and the time. No payment is requested at this stage.",
      },
      {
        title: "We confirm the itinerary and the price",
        description:
          "We come back to you by phone or WhatsApp to validate every step of the journey.",
      },
      {
        title: "Your chauffeur is waiting",
        description: "The chauffeur and the vehicle are there at the agreed place and time.",
      },
    ],
    trustEyebrow: "REASSURANCE",
    trustTitle: "What we can state",
    trust: [
      "Professional chauffeur — one dedicated driver per journey.",
      "Tailor-made journeys — route and timings agreed with you.",
      "Straightforward WhatsApp exchange — one conversation, no forms.",
    ],
    trustShort: [
      "Professional chauffeur",
      "Tailor-made journeys",
      "Straightforward WhatsApp exchange",
    ],
    noPayment: "No payment is required at this stage.",

    formEyebrow: "YOUR REQUEST",
    formTitle: "Request a chauffeur",
    formIntro: "Describe your journey in two steps. We reply by phone or WhatsApp.",
    bandTitle: "A question?",
    bandText: "Message us on WhatsApp and we answer directly.",
  },
  form: {
    step1: "Your journey",
    step2: "Your details",
    step1Title: "Your journey",
    step2Title: "Your details",
    service: "Service",
    services: {
      transfert: "Transfer",
      dispo: "At disposal",
      circuit: "Tour",
    },
    date: "Date",
    time: "Time",
    pickup: "Pick-up",
    pickupPh: "Airport, hotel or address",
    destination: "Destination / itinerary",
    destinationPh: "City, stops or arrival address",
    destinationsHint: "Suggestions",
    duration: "Duration",
    durations: ["Half day", "Full day", "Several days"],
    days: "Number of days",
    passengers: "Passengers",
    bags: "Luggage",
    decrement: "Remove",
    increment: "Add",
    name: "Name",
    namePh: "Full name",
    phone: "Phone / WhatsApp",
    phonePh: "+212 6 00 00 00 00",
    email: "Email",
    emailPh: "name@example.com",
    emailOptional: "optional",
    replyLang: "Reply language",
    message: "Message",
    messagePh: "Useful details (flights, stops, constraints)",
    messageOptional: "optional",
    consent: "I agree that these details are used to answer my chauffeur request.",
    back: "Back",
    next: "Continue",
    submit: "Send the request",
    submitting: "Sending",
    required: "This field is required.",
    invalidDate: "Pick today or a later date.",
    invalidPhone: "Invalid phone number.",
    errorTitle: "Please check the form",
    errorText: "Fix the highlighted fields and try again.",
    successTitle: "Request sent",
    successText: "Thank you. We will call you or message you on WhatsApp to confirm your journey.",
    successWhatsapp: "Continue on WhatsApp",
    newRequest: "New request",
    recap: "Summary",
    stickyCta: "Request a chauffeur",
  },
  seo: {
    title: "Car rental with driver in Rabat and Casablanca",
    description:
      "Private chauffeur and tour itineraries from Rabat-Salé and Casablanca: airport transfers, chauffeur at your disposal, tailor-made routes.",
  },
  whatsappMessage: "Hello, I would like a chauffeur:",
};

export const chauffeurCopy: Record<Locale, ChauffeurCopy> = { fr, ar, en };
