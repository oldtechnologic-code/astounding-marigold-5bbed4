import { dictionaries, type Locale } from "@/lib/messages";

export type AirportMobileFraming = {
  /** Facteur de zoom mobile (ancré en bas via `transformOrigin`). */
  scale: number;
  /** Point focal `object-position` plaçant le sujet dans le tiers haut. */
  objectPosition: string;
  /** Origine du zoom (`50% 100%` pour remonter le sujet sans découvrir le bas). */
  transformOrigin: string;
};

/** Les index pointent vers la liste de lieux du parcours de réservation existant. */
export const AIRPORTS = [
  {
    id: "rabat-sale",
    code: "RBA",
    bookingIndex: 1,
    mobileFraming: {
      scale: 1.22,
      objectPosition: "45% 68%",
      transformOrigin: "50% 100%",
    },
  },
  {
    id: "casablanca",
    code: "CMN",
    bookingIndex: 0,
    mobileFraming: {
      scale: 1.22,
      objectPosition: "60% 50%",
      transformOrigin: "50% 100%",
    },
  },
] as const;

export type AirportId = (typeof AIRPORTS)[number]["id"];

export function airportFromParam(value: string | string[] | undefined): AirportId {
  return value === "casablanca" ? "casablanca" : "rabat-sale";
}

type AirportCopy = {
  nav: string;
  eyebrow: string;
  names: Record<AirportId, { full: string; short: string; tab: string }>;
  home: {
    title: string;
    subtitle: string;
    steps: [string, string, string];
    phaseLabels: [string, string, string, string, string];
    phasesGroupLabel: string;
    cardAria: string;
    reassurance: string;
  };
  page: {
    heroTitle: string;
    heroSubtitle: string;
    heroAlt: string;
    seeSteps: string;
    selectorLabel: string;
    stepsTitle: string;
    meetingTitle: string;
    call: string;
    whatsapp: string;
    faqTitle: string;
  };
  steps: [
    { title: string; description: string },
    { title: string; description: string },
    { title: string; description: string },
    { title: string; description: string },
  ];
  meeting: string;
  meetingMessage: string;
  faq: {
    delay: { q: string; a: string };
    recognise: { q: string; a: string };
    oneWay: { q: string; a: string };
    babySeat: { q: string; a: string };
    documents: { q: string };
    payment: { q: string; a: string };
  };
  form: {
    title: string;
    airport: string;
    flight: string;
    arrival: string;
    name: string;
    phone: string;
    car: string;
    babySeat: string;
    noPreference: string;
    yes: string;
    no: string;
    unknownFlight: string;
    messageIntro: string;
    send: string;
    whatsappUnavailable: string;
    online: string;
    errors: {
      airport: string;
      flight: string;
      arrival: string;
      name: string;
      phoneRequired: string;
      phoneInvalid: string;
      car: string;
    };
  };
  seo: { title: string; description: string };
};

/** Seule source des contenus de l'arrivée (FR / AR / EN) ; service identique aux deux aéroports. */
export const airportTranslations: Record<Locale, AirportCopy> = {
  fr: {
    nav: "Aéroport",
    eyebrow: "ARRIVÉE AÉROPORT",
    names: {
      "rabat-sale": { full: "Aéroport Rabat-Salé", short: "Rabat-Salé", tab: "Rabat-Salé" },
      casablanca: { full: "Aéroport Mohammed V, Casablanca", short: "Casablanca · Mohammed V", tab: "Casablanca" },
    },
    home: {
      title: "Demande de prise en charge à l'aéroport",
      subtitle: "Choisissez l'aéroport et indiquez les informations de votre arrivée pour préparer une demande via WhatsApp.",
      steps: ["Choisissez un aéroport", "Indiquez vos informations", "Préparez votre demande"],
      phaseLabels: ["Aperçu", "Étape 1", "Étape 2", "Étape 3", "Étape 4"],
      phasesGroupLabel: "Étapes du formulaire d'arrivée",
      cardAria: "Préparer une demande pour {airport}",
      reassurance: "Le formulaire prépare un message WhatsApp à relire avant l'envoi.",
    },
    page: {
      heroTitle: "Préparez votre demande d'arrivée",
      heroSubtitle: "Sélectionnez l'une des options d'aéroport et renseignez les détails de votre arrivée.",
      heroAlt: "Avion au-dessus d'une piste d'aéroport au coucher du soleil",
      seeSteps: "Voir les étapes",
      selectorLabel: "Choisir un aéroport",
      stepsTitle: "Comment fonctionne le formulaire",
      meetingTitle: "Votre demande d'arrivée",
      call: "Appeler l'agence",
      whatsapp: "Ouvrir WhatsApp",
      faqTitle: "Questions sur le formulaire d'arrivée",
    },
    steps: [
      { title: "Choisissez l'aéroport", description: "Sélectionnez Rabat-Salé ou Mohammed V, Casablanca." },
      { title: "Renseignez votre arrivée", description: "Indiquez le numéro de vol, la date et l'heure d'arrivée." },
      { title: "Ajoutez vos coordonnées", description: "Saisissez votre nom et votre numéro WhatsApp." },
      { title: "Relisez le message", description: "Le formulaire prépare un message dans WhatsApp; vous choisissez ensuite de l'envoyer." },
    ],
    meeting: "Remplissez le formulaire pour préparer un message WhatsApp avec les informations saisies. L'envoi reste à votre initiative.",
    meetingMessage: "Bonjour, je souhaite envoyer une demande concernant mon arrivée à {airport}, vol {flight}.",
    faq: {
      delay: {
        q: "Comment envoyer ma demande d'arrivée ?",
        a: "Complétez le formulaire. Il prépare un message WhatsApp avec les informations saisies; vous pouvez le relire avant de l'envoyer.",
      },
      recognise: {
        q: "Quelles informations le formulaire demande-t-il ?",
        a: "Il demande l'aéroport, le numéro de vol, la date et l'heure d'arrivée, votre nom et votre numéro WhatsApp. Le choix d'un véhicule est facultatif.",
      },
      oneWay: {
        q: "Quels aéroports puis-je sélectionner ?",
        a: "Le formulaire propose l'aéroport Rabat-Salé et l'aéroport Mohammed V à Casablanca.",
      },
      babySeat: {
        q: "Le formulaire confirme-t-il une réservation ?",
        a: "Non. Il ouvre un message prérempli dans WhatsApp; l'envoi du message ne constitue pas une confirmation de réservation.",
      },
      documents: { q: "Comment rechercher un véhicule ?" },
      payment: { q: "Le message WhatsApp est-il envoyé automatiquement ?", a: "Non. WhatsApp s'ouvre avec un brouillon que vous pouvez modifier et envoyer vous-même." },
    },
    form: {
      title: "Préparer une demande d'arrivée",
      airport: "Aéroport",
      flight: "Numéro de vol",
      arrival: "Date et heure d'arrivée",
      name: "Nom",
      phone: "Numéro WhatsApp avec indicatif",
      car: "Véhicule souhaité (optionnel)",
      babySeat: "Demande de siège bébé",
      noPreference: "Aucune préférence",
      yes: "Oui",
      no: "Non",
      unknownFlight: "[numéro]",
      messageIntro: "Bonjour, je souhaite envoyer une demande concernant mon arrivée à l'aéroport.",
      send: "Ouvrir le brouillon WhatsApp",
      whatsappUnavailable: "Le numéro WhatsApp de l’agence n’est pas configuré.",
      online: "Rechercher en ligne avec ce lieu",
      errors: {
        airport: "Choisissez un aéroport.",
        flight: "Indiquez votre numéro de vol.",
        arrival: "Indiquez une date et une heure d'arrivée valides.",
        name: "Indiquez votre nom.",
        phoneRequired: "Indiquez votre numéro WhatsApp avec indicatif.",
        phoneInvalid: "Saisissez un numéro WhatsApp valide avec indicatif (+).",
        car: "Choisissez une voiture de la liste.",
      },
    },
    seo: {
      title: "Formulaire de demande d'arrivée à l'aéroport",
      description: "Choisissez Rabat-Salé ou Mohammed V à Casablanca et préparez un message WhatsApp avec les informations de votre arrivée.",
    },
  },
  ar: {
    nav: "المطار",
    eyebrow: "الاستقبال في المطار",
    names: {
      "rabat-sale": { full: "مطار الرباط-سلا", short: "الرباط-سلا", tab: "الرباط-سلا" },
      casablanca: { full: "مطار محمد الخامس، الدار البيضاء", short: "الدار البيضاء · محمد الخامس", tab: "الدار البيضاء" },
    },
    home: {
      title: "طلب متعلق بالوصول إلى المطار",
      subtitle: "اختاروا المطار وأدخلوا معلومات الوصول لإعداد طلب عبر واتساب.",
      steps: ["اختيار المطار", "إدخال المعلومات", "إعداد الطلب"],
      phaseLabels: ["نظرة عامة", "الخطوة 1", "الخطوة 2", "الخطوة 3", "الخطوة 4"],
      phasesGroupLabel: "خطوات نموذج الوصول",
      cardAria: "إعداد طلب لمطار {airport}",
      reassurance: "يُعدّ النموذج مسودة رسالة واتساب لمراجعتها قبل الإرسال.",
    },
    page: {
      heroTitle: "أعدّوا طلب الوصول",
      heroSubtitle: "اختاروا أحد خياري المطار وأدخلوا تفاصيل الوصول.",
      heroAlt: "طائرة فوق مدرج مطار عند غروب الشمس",
      seeSteps: "عرض الخطوات",
      selectorLabel: "اختر المطار",
      stepsTitle: "طريقة استخدام النموذج",
      meetingTitle: "طلب الوصول",
      call: "الاتصال بالوكالة",
      whatsapp: "فتح واتساب",
      faqTitle: "أسئلة حول نموذج الوصول",
    },
    steps: [
      { title: "اختاروا المطار", description: "اختاروا مطار الرباط-سلا أو مطار محمد الخامس بالدار البيضاء." },
      { title: "أدخلوا تفاصيل الوصول", description: "اكتبوا رقم الرحلة وتاريخ ووقت الوصول." },
      { title: "أضيفوا معلومات التواصل", description: "أدخلوا الاسم ورقم واتساب." },
      { title: "راجعوا الرسالة", description: "يُعدّ النموذج رسالة في واتساب؛ ويمكنكم اختيار إرسالها بعد مراجعتها." },
    ],
    meeting: "أكملوا النموذج لإعداد رسالة واتساب تتضمن المعلومات المدخلة. الإرسال باختياركم.",
    meetingMessage: "مرحبًا، أود إرسال طلب بخصوص وصولي إلى {airport}، رقم الرحلة {flight}.",
    faq: {
      delay: {
        q: "كيف أرسل طلب الوصول؟",
        a: "أكملوا النموذج. سيُعدّ رسالة واتساب بالمعلومات المدخلة ويمكنكم مراجعتها قبل إرسالها.",
      },
      recognise: {
        q: "ما المعلومات التي يطلبها النموذج؟",
        a: "يطلب المطار ورقم الرحلة وتاريخ ووقت الوصول والاسم ورقم واتساب. اختيار السيارة اختياري.",
      },
      oneWay: {
        q: "ما المطارات التي يمكن اختيارها؟",
        a: "يعرض النموذج مطار الرباط-سلا ومطار محمد الخامس في الدار البيضاء.",
      },
      babySeat: {
        q: "هل يؤكد النموذج الحجز؟",
        a: "لا. يفتح النموذج مسودة رسالة في واتساب؛ وإرسالها لا يُعدّ تأكيدًا للحجز.",
      },
      documents: { q: "كيف أبحث عن سيارة؟" },
      payment: { q: "هل تُرسل رسالة واتساب تلقائيًا؟", a: "لا. يفتح واتساب مسودة يمكنكم تعديلها وإرسالها بأنفسكم." },
    },
    form: {
      title: "إعداد طلب الوصول",
      airport: "المطار",
      flight: "رقم الرحلة",
      arrival: "تاريخ ووقت الوصول",
      name: "الاسم",
      phone: "رقم واتساب مع رمز الدولة",
      car: "السيارة المطلوبة (اختياري)",
      babySeat: "طلب مقعد للطفل",
      noPreference: "لا تفضيل",
      yes: "نعم",
      no: "لا",
      unknownFlight: "[رقم الرحلة]",
      messageIntro: "مرحبًا، أود إرسال طلب بخصوص وصولي إلى المطار.",
      send: "فتح مسودة واتساب",
      whatsappUnavailable: "رقم واتساب الوكالة غير مضبوط على الموقع.",
      online: "البحث عبر الإنترنت بهذا الموقع",
      errors: {
        airport: "اختر مطارًا.",
        flight: "أدخل رقم رحلتك.",
        arrival: "أدخل تاريخ ووقت وصول صالحين.",
        name: "أدخل اسمك.",
        phoneRequired: "أدخل رقم واتساب مع رمز الدولة.",
        phoneInvalid: "أدخل رقم واتساب صالحًا مع رمز الدولة (+).",
        car: "اختر سيارة من القائمة.",
      },
    },
    seo: {
      title: "نموذج طلب الوصول إلى المطار",
      description: "اختاروا مطار الرباط-سلا أو محمد الخامس في الدار البيضاء وأعدّوا رسالة واتساب بتفاصيل الوصول.",
    },
  },
  en: {
    nav: "Airport",
    eyebrow: "AIRPORT ARRIVAL",
    names: {
      "rabat-sale": { full: "Rabat-Salé Airport", short: "Rabat-Salé", tab: "Rabat-Salé" },
      casablanca: { full: "Mohammed V Airport, Casablanca", short: "Casablanca · Mohammed V", tab: "Casablanca" },
    },
    home: {
      title: "Airport arrival enquiry",
      subtitle: "Choose an airport and enter your arrival details to prepare an enquiry through WhatsApp.",
      steps: ["Choose an airport", "Enter your details", "Prepare the enquiry"],
      phaseLabels: ["Overview", "Step 1", "Step 2", "Step 3", "Step 4"],
      phasesGroupLabel: "Arrival form steps",
      cardAria: "Prepare an enquiry for {airport}",
      reassurance: "The form prepares a WhatsApp message for you to review before sending.",
    },
    page: {
      heroTitle: "Prepare an airport arrival enquiry",
      heroSubtitle: "Select one of the airport options and enter your arrival details.",
      heroAlt: "Aircraft over an airport runway at sunset",
      seeSteps: "View the steps",
      selectorLabel: "Choose an airport",
      stepsTitle: "How the form works",
      meetingTitle: "Your arrival enquiry",
      call: "Call the agency",
      whatsapp: "Open WhatsApp",
      faqTitle: "Questions about the arrival form",
    },
    steps: [
      { title: "Choose an airport", description: "Select Rabat-Salé or Mohammed V Airport in Casablanca." },
      { title: "Enter arrival details", description: "Add your flight number and arrival date and time." },
      { title: "Add contact details", description: "Enter your name and WhatsApp number." },
      { title: "Review the message", description: "The form prepares a WhatsApp message; you decide whether to send it." },
    ],
    meeting: "Complete the form to prepare a WhatsApp message with the details you entered. Sending it is up to you.",
    meetingMessage: "Hello, I would like to send an enquiry about my arrival at {airport}, flight {flight}.",
    faq: {
      delay: {
        q: "How do I send an arrival enquiry?",
        a: "Complete the form. It prepares a WhatsApp message with the details you entered, which you can review before sending.",
      },
      recognise: {
        q: "What information does the form ask for?",
        a: "It asks for the airport, flight number, arrival date and time, your name and WhatsApp number. Choosing a vehicle is optional.",
      },
      oneWay: {
        q: "Which airports can I select?",
        a: "The form lists Rabat-Salé Airport and Mohammed V Airport in Casablanca.",
      },
      babySeat: {
        q: "Does the form confirm a booking?",
        a: "No. It opens a pre-filled WhatsApp message; sending the message is not a reservation confirmation.",
      },
      documents: { q: "How do I search for a vehicle?" },
      payment: { q: "Is the WhatsApp message sent automatically?", a: "No. WhatsApp opens a draft that you can edit and send yourself." },
    },
    form: {
      title: "Prepare an arrival enquiry",
      airport: "Airport",
      flight: "Flight number",
      arrival: "Arrival date and time",
      name: "Name",
      phone: "WhatsApp number with country code",
      car: "Preferred vehicle (optional)",
      babySeat: "Baby-seat request",
      noPreference: "No preference",
      yes: "Yes",
      no: "No",
      unknownFlight: "[flight number]",
      messageIntro: "Hello, I would like to send an enquiry about my airport arrival.",
      send: "Open WhatsApp draft",
      whatsappUnavailable: "The agency’s WhatsApp number is not configured on this site.",
      online: "Search online with this location",
      errors: {
        airport: "Choose an airport.",
        flight: "Enter your flight number.",
        arrival: "Enter a valid arrival date and time.",
        name: "Enter your name.",
        phoneRequired: "Enter your WhatsApp number with country code.",
        phoneInvalid: "Enter a valid WhatsApp number with country code (+).",
        car: "Choose a car from the list.",
      },
    },
    seo: {
      title: "Airport arrival enquiry form",
      description: "Choose Rabat-Salé or Mohammed V Airport in Casablanca and prepare a WhatsApp message with your arrival details.",
    },
  },
};

/** Réutilise, sans copier, la réponse « Quels documents faut-il ? » dans chaque langue. */
export function airportFaq(locale: Locale) {
  const { delay, recognise, oneWay, babySeat, documents, payment } = airportTranslations[locale].faq;
  return [delay, recognise, oneWay, babySeat, { q: documents.q, a: dictionaries[locale].faq.items[0].a }, payment];
}
