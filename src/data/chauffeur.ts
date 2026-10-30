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
 * La liste de villes précédemment proposée n'était pas validée par l'agence.
 * Garder les suggestions inactives jusqu'à validation; le champ libre reste disponible.
 */
export const CHAUFFEUR_DESTINATIONS: readonly string[] = [];

/** Prises en charge proposées en chips (étape 1). */
/** No pickup suggestions until the agency confirms the locations it serves. */
export const CHAUFFEUR_PICKUPS: readonly string[] = [];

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
    eyebrow: "FORMULAIRE DE DEMANDE AVEC CHAUFFEUR",
    eyebrowShort: "DEMANDE AVEC CHAUFFEUR",
    titleA: "Décrivez votre trajet.",
    titleB: "Transmettez la demande.",
    titleAccent: "demande.",
    intro:
      "Le formulaire permet de transmettre une demande de trajet avec chauffeur. Son envoi ne confirme ni disponibilité ni conditions.",
    photoAlt: "Véhicule présenté à titre illustratif pour le formulaire de demande.",
    chip: "Demande à étudier",
    routeLabel: "Types de demande proposés dans le formulaire",
    lines: [
      "Sélectionnez un type de demande.",
      "Indiquez la date, le lieu de départ et la destination.",
      "Ajoutez vos coordonnées pour transmettre le formulaire.",
    ],
    cta: "Préparer une demande",
    ctaSub: "Via le formulaire",
    whatsapp: "Ouvrir WhatsApp",
    micro: "L’envoi du formulaire ne vaut pas confirmation.",
    microTeaser: "Demande en ligne · confirmation séparée",
    photoSlot: "Visuel à fournir — 2400 × 3000, 4:5",
  },
  page: {
    eyebrow: "DEMANDE DE TRAJET AVEC CHAUFFEUR",
    heroTitle: "Décrivez votre trajet.",
    heroAccent: "trajet.",
    heroIntro: "Le formulaire transmet une demande de trajet avec chauffeur. Son envoi ne confirme ni disponibilité ni conditions.",
    heroAlt: "Visuel illustratif accompagnant un formulaire de demande avec chauffeur.",
    cta: "Préparer une demande",
    scroll: "DÉCOUVRIR",
    altFallback: "Visuel illustratif pour une demande avec chauffeur",
    waysEyebrow: "TYPES DE DEMANDE",
    waysTitle: "Choisissez le type de demande",
    idealFor: "À préciser dans la demande",
    choose: "Choisir",
    services: {
      transfert: {
        title: "Demande de transfert",
        description: "Décrivez un trajet en indiquant le lieu de départ, la destination, la date et l’heure souhaitées.",
        ideal: ["Depuis ou vers un aéroport", "Entre deux adresses", "Un autre trajet à préciser"],
      },
      dispo: {
        title: "Demande de mise à disposition",
        description: "Choisissez une durée dans le formulaire et transmettez les détails souhaités pour examen.",
        ideal: ["Demi-journée", "Journée", "Plusieurs jours"],
      },
      circuit: {
        title: "Demande d’itinéraire ou de circuit",
        description: "Décrivez les étapes dans le champ itinéraire. L’envoi ne confirme ni disponibilité ni conditions.",
        ideal: ["Étapes à préciser", "Trajet sur plusieurs jours", "Parcours à décrire dans le formulaire"],
      },
    },
    stepsEyebrow: "COMMENT UTILISER LE FORMULAIRE",
    stepsTitle: "Une demande, puis une réponse séparée",
    steps: [
      {
        title: "Renseignez le trajet",
        description: "Indiquez le type de demande, les date et heure, le départ, la destination et, si nécessaire, la durée, le nombre de passagers et de bagages.",
      },
      {
        title: "Transmettez le formulaire",
        description: "Les informations sont envoyées à l’agence par le système du site. Cet envoi ne confirme pas une réservation.",
      },
      {
        title: "Attendez une confirmation distincte",
        description: "La disponibilité, l’itinéraire et les conditions doivent être confirmés séparément avant toute organisation du trajet.",
      },
    ],
    trustEyebrow: "À SAVOIR",
    trustTitle: "Ce que l’envoi signifie",
    trust: [
      "Le formulaire recueille les informations de trajet et de contact saisies.",
      "L’envoi transmet une demande à l’agence via le site.",
      "Il ne confirme ni disponibilité ni conditions de service.",
    ],
    trustShort: [
      "Informations de trajet transmises",
      "Demande envoyée via le site",
      "Aucune disponibilité confirmée",
    ],
    noPayment: "Ce formulaire ne collecte pas de paiement.",
    formEyebrow: "VOTRE DEMANDE",
    formTitle: "Décrire votre trajet",
    formIntro: "Renseignez les champs puis transmettez votre demande. L’envoi ne confirme ni réservation ni disponibilité.",
    bandTitle: "Besoin d’un échange ?",
    bandText: "Vous pouvez transmettre les détails du trajet dans le formulaire ci-dessus.",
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
    phonePh: "Votre numéro",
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
      "Votre demande a été transmise. Ce message ne confirme ni réservation ni disponibilité.",
    successWhatsapp: "Ouvrir WhatsApp",
    newRequest: "Nouvelle demande",
    recap: "Récapitulatif",
    stickyCta: "Demander un chauffeur",
  },
  seo: {
    title: "Demande de trajet avec chauffeur",
    description:
      "Transmettez une demande de trajet avec chauffeur via le formulaire. L’envoi ne confirme ni disponibilité ni conditions de service.",
  },
  whatsappMessage: "Bonjour, je souhaite un chauffeur :",
};

const ar: ChauffeurCopy = {
  nav: "سائق خاص",
  home: {
    eyebrow: "نموذج طلب رحلة مع سائق",
    eyebrowShort: "طلب رحلة مع سائق",
    titleA: "صفوا مساركم.",
    titleB: "أرسلوا الطلب.",
    titleAccent: "أرسلوا الطلب.",
    intro: "يتيح هذا النموذج إرسال طلب رحلة مع سائق. إرسال الطلب لا يؤكد التوفر أو شروط الخدمة.",
    photoAlt: "صورة توضيحية مرافقة لنموذج طلب رحلة مع سائق.",
    chip: "طلب قيد المراجعة",
    routeLabel: "أنواع الطلبات المتاحة في النموذج",
    lines: [
      "اختاروا نوع الطلب.",
      "أدخلوا التاريخ ونقطة الانطلاق والوجهة.",
      "أضيفوا بيانات التواصل لإرسال النموذج.",
    ],
    cta: "إعداد طلب",
    ctaSub: "عبر النموذج",
    whatsapp: "فتح واتساب",
    micro: "إرسال النموذج لا يؤكد الحجز.",
    microTeaser: "طلب إلكتروني · تأكيد منفصل",
    photoSlot: "صورة توضيحية",
  },
  page: {
    eyebrow: "طلب رحلة مع سائق",
    heroTitle: "صفوا مساركم.",
    heroAccent: "مساركم.",
    heroIntro: "يتيح النموذج إرسال طلب رحلة مع سائق. إرسال الطلب لا يؤكد التوفر أو شروط الخدمة.",
    heroAlt: "صورة توضيحية مرافقة لنموذج طلب رحلة مع سائق.",
    cta: "إعداد طلب",
    scroll: "اكتشفوا",
    altFallback: "صورة توضيحية لطلب رحلة مع سائق",
    waysEyebrow: "أنواع الطلبات",
    waysTitle: "اختاروا نوع الطلب",
    idealFor: "يمكن توضيحه في الطلب",
    choose: "اختيار",
    services: {
      transfert: {
        title: "طلب انتقال",
        description: "صفوا الرحلة مع تحديد نقطة الانطلاق والوجهة والتاريخ والوقت المطلوبين.",
        ideal: ["من المطار أو إليه", "بين عنوانين", "رحلة أخرى توضحونها في الطلب"],
      },
      dispo: {
        title: "طلب سائق لمدة محددة",
        description: "اختاروا المدة من الخيارات المتاحة في النموذج وأرسلوا التفاصيل للمراجعة.",
        ideal: ["نصف يوم", "يوم كامل", "عدة أيام"],
      },
      circuit: {
        title: "طلب مسار أو جولة",
        description: "صفوا المحطات في خانة المسار. الإرسال لا يؤكد التوفر أو شروط الخدمة.",
        ideal: ["محطات يتم تحديدها", "مسار لعدة أيام", "مسار تصفونه في النموذج"],
      },
    },
    stepsEyebrow: "كيفية استخدام النموذج",
    stepsTitle: "طلب ثم رد منفصل",
    steps: [
      {
        title: "أدخلوا تفاصيل الرحلة",
        description: "حددوا نوع الطلب والتاريخ والوقت ونقطة الانطلاق والوجهة، والمدة عند الحاجة، وعدد الركاب والأمتعة.",
      },
      {
        title: "أرسلوا النموذج",
        description: "تُرسل المعلومات إلى الوكالة عبر نظام الموقع. هذا الإرسال لا يؤكد الحجز.",
      },
      {
        title: "انتظروا تأكيداً منفصلاً",
        description: "يجب تأكيد التوفر والمسار وشروط الخدمة بشكل منفصل قبل تنظيم الرحلة.",
      },
    ],
    trustEyebrow: "معلومات مهمة",
    trustTitle: "ماذا يعني إرسال الطلب؟",
    trust: [
      "يجمع النموذج معلومات الرحلة والتواصل التي أدخلتموها.",
      "يُرسل الطلب إلى الوكالة عبر الموقع.",
      "الإرسال لا يؤكد التوفر أو شروط الخدمة.",
    ],
    trustShort: [
      "إرسال معلومات الرحلة",
      "طلب عبر الموقع",
      "دون تأكيد التوفر",
    ],
    noPayment: "لا يجمع هذا النموذج أي أداء.",
    formEyebrow: "طلبكم",
    formTitle: "صفوا رحلتكم",
    formIntro: "أدخلوا المعلومات ثم أرسلوا الطلب. الإرسال لا يؤكد الحجز أو التوفر.",
    bandTitle: "هل لديكم سؤال؟",
    bandText: "يمكنكم إرسال تفاصيل الرحلة عبر النموذج أعلاه.",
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
    phonePh: "رقم هاتفكم",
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
      "تم إرسال طلبكم. هذه الرسالة لا تؤكد الحجز أو توفر الخدمة.",
    successWhatsapp: "فتح واتساب",
    newRequest: "طلب جديد",
    recap: "الملخص",
    stickyCta: "اطلبوا سائقاً",
  },
  seo: {
    title: "طلب رحلة مع سائق",
    description:
      "أرسلوا طلب رحلة مع سائق عبر النموذج. الإرسال لا يؤكد التوفر أو شروط الخدمة.",
  },
  whatsappMessage: "مرحباً، أرغب في الاستعانة بسائق :",
};

const en: ChauffeurCopy = {
  nav: "With driver",
  home: {
    eyebrow: "CHAUFFEUR JOURNEY REQUEST FORM",
    eyebrowShort: "CHAUFFEUR REQUEST",
    titleA: "Describe your journey.",
    titleB: "Send your request.",
    titleAccent: "Send your request.",
    intro: "Use this form to submit a chauffeur journey request. Sending it does not confirm availability or service terms.",
    photoAlt: "Illustrative image accompanying a chauffeur journey request form.",
    chip: "Request for review",
    routeLabel: "Request types available in this form",
    lines: [
      "Choose a request type.",
      "Enter the date, pick-up point and destination.",
      "Add your contact details to submit the form.",
    ],
    cta: "Prepare a request",
    ctaSub: "Using the form",
    whatsapp: "Open WhatsApp",
    micro: "Submitting the form does not confirm a booking.",
    microTeaser: "Online request · separate confirmation",
    photoSlot: "Illustrative image",
  },
  page: {
    eyebrow: "CHAUFFEUR JOURNEY REQUEST",
    heroTitle: "Describe your journey.",
    heroAccent: "journey.",
    heroIntro: "Use this form to submit a chauffeur journey request. Sending it does not confirm availability or service terms.",
    heroAlt: "Illustrative image accompanying a chauffeur journey request form.",
    cta: "Prepare a request",
    scroll: "DISCOVER",
    altFallback: "Illustrative image for a chauffeur request",
    waysEyebrow: "REQUEST TYPES",
    waysTitle: "Choose a request type",
    idealFor: "Details to include in your request",
    choose: "Choose",
    services: {
      transfert: {
        title: "Transfer request",
        description: "Describe a journey by entering the pick-up point, destination, requested date and time.",
        ideal: ["To or from an airport", "Between two addresses", "Another journey to describe"],
      },
      dispo: {
        title: "Request a driver for a period",
        description: "Choose a duration in the form and submit the details for review.",
        ideal: ["Half day", "Full day", "Several days"],
      },
      circuit: {
        title: "Itinerary or tour request",
        description: "Describe the stops in the itinerary field. Sending the form does not confirm availability or terms.",
        ideal: ["Stops to be specified", "A journey over several days", "A route described in the form"],
      },
    },
    stepsEyebrow: "USING THE FORM",
    stepsTitle: "A request, followed by a separate reply",
    steps: [
      {
        title: "Enter the journey details",
        description: "Choose a request type and enter the date, time, pick-up point, destination and, where needed, duration, passenger and luggage counts.",
      },
      {
        title: "Submit the form",
        description: "The website sends the information to the agency. Submitting the form does not confirm a booking.",
      },
      {
        title: "Wait for separate confirmation",
        description: "Availability, itinerary and service terms must be confirmed separately before the journey is arranged.",
      },
    ],
    trustEyebrow: "PLEASE NOTE",
    trustTitle: "What submitting the form means",
    trust: [
      "The form collects the journey and contact details you enter.",
      "Your request is sent to the agency through the website.",
      "Submission does not confirm availability or service terms.",
    ],
    trustShort: [
      "Journey details submitted",
      "Request sent through the website",
      "Availability not confirmed",
    ],
    noPayment: "This form does not collect payment.",
    formEyebrow: "YOUR REQUEST",
    formTitle: "Describe your journey",
    formIntro: "Enter the details and submit your request. Submission does not confirm a booking or availability.",
    bandTitle: "Need to add details?",
    bandText: "You can include the journey information in the form above.",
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
    phonePh: "Your phone number",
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
    successText: "Your request has been sent. This message does not confirm a booking or availability.",
    successWhatsapp: "Open WhatsApp",
    newRequest: "New request",
    recap: "Summary",
    stickyCta: "Request a chauffeur",
  },
  seo: {
    title: "Chauffeur journey request",
    description:
      "Submit a chauffeur journey request using the form. Submission does not confirm availability or service terms.",
  },
  whatsappMessage: "Hello, I would like a chauffeur:",
};

export const chauffeurCopy: Record<Locale, ChauffeurCopy> = { fr, ar, en };
