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
      title: "Votre voiture vous attend à l'arrivée.",
      subtitle: "Rabat-Salé ou Casablanca : descendez de l'avion, on s'occupe du reste.",
      steps: ["Indiquez votre vol", "Nous vous attendons", "Prenez les clés et partez"],
      phaseLabels: ["Légende", "Étape 1", "Étape 2", "Étape 3", "Étape 4"],
      phasesGroupLabel: "Phases de l'arrivée",
      cardAria: "Découvrir l'arrivée à {airport}",
      reassurance: "Annulation gratuite jusqu'à 24 h · Sans carte de crédit",
    },
    page: {
      heroTitle: "Atterrissez. Prenez les clés. Partez.",
      heroSubtitle: "Votre voiture vous attend à Rabat-Salé ou à Casablanca.",
      heroAlt: "Avion au-dessus d'une piste d'aéroport au coucher du soleil",
      seeSteps: "Voir le parcours",
      selectorLabel: "Choisir un aéroport",
      stepsTitle: "Votre arrivée en quatre étapes",
      meetingTitle: "Point de rendez-vous",
      call: "Nous appeler à l'arrivée",
      whatsapp: "WhatsApp",
      faqTitle: "Questions fréquentes de l'arrivée",
    },
    steps: [
      { title: "Partagez votre vol", description: "Envoyez-nous votre numéro de vol et votre heure d'arrivée." },
      { title: "Nous préparons votre voiture", description: "Elle est prête à votre arrivée." },
      { title: "On vous attend", description: "Un membre de l'équipe vous attend à l'arrivée avec un panneau à votre nom." },
      { title: "Prenez les clés", description: "État des lieux simple et transparent, puis vous partez." },
    ],
    meeting: "Le point de rendez-vous exact vous est confirmé par WhatsApp avant votre arrivée.",
    meetingMessage: "Bonjour, je viens d'atterrir à {airport}, vol {flight}",
    faq: {
      delay: {
        q: "Mon vol a du retard, que se passe-t-il ?",
        a: "Partagez-nous votre numéro de vol : nous ajustons l'heure de rendez-vous en cas de retard.",
      },
      recognise: {
        q: "Comment vais-je vous reconnaître ?",
        a: "Un membre de l'équipe vous attend avec un panneau à votre nom. Le point de rendez-vous exact vous est confirmé par WhatsApp avant votre arrivée.",
      },
      oneWay: {
        q: "Puis-je rendre la voiture dans un autre lieu ?",
        a: "Oui, un lieu de restitution différent est possible : l'aller simple est à confirmer par l'agence.",
      },
      babySeat: {
        q: "Puis-je demander un siège bébé ?",
        a: "Oui, indiquez-le dans le formulaire d'arrivée : nous préparons votre demande.",
      },
      documents: { q: "Quels documents dois-je présenter ?" },
      payment: { q: "Paiement et annulation ?", a: "Annulation gratuite jusqu'à 24 h · Sans carte de crédit" },
    },
    form: {
      title: "Organiser mon arrivée",
      airport: "Aéroport",
      flight: "Numéro de vol",
      arrival: "Date et heure d'arrivée",
      name: "Nom",
      phone: "Numéro WhatsApp avec indicatif",
      car: "Voiture souhaitée (optionnel)",
      babySeat: "Siège bébé",
      noPreference: "Aucune préférence",
      yes: "Oui",
      no: "Non",
      unknownFlight: "[numéro]",
      messageIntro: "Bonjour, je souhaite organiser mon arrivée à l'aéroport.",
      send: "Envoyer sur WhatsApp",
      online: "Réserver en ligne avec ce lieu",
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
      title: "Arrivée aéroport à Rabat-Salé ou Casablanca",
      description: "Votre voiture vous attend à Rabat-Salé ou à Casablanca. Partagez votre numéro de vol et organisez votre arrivée.",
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
      title: "سيارتك بانتظارك عند الوصول.",
      subtitle: "الرباط-سلا أو الدار البيضاء: انزل من الطائرة، ونحن نتكفل بالباقي.",
      steps: ["أخبرنا برحلتك", "ننتظرك عند الوصول", "استلم المفاتيح وانطلق"],
      phaseLabels: ["نبذة الوصول", "الخطوة 1", "الخطوة 2", "الخطوة 3", "الخطوة 4"],
      phasesGroupLabel: "مراحل الوصول",
      cardAria: "اكتشف خدمة الوصول إلى {airport}",
      reassurance: "إلغاء مجاني حتى 24 ساعة · بدون بطاقة ائتمان",
    },
    page: {
      heroTitle: "اهبط. استلم المفاتيح. انطلق.",
      heroSubtitle: "سيارتك بانتظارك في الرباط-سلا أو الدار البيضاء.",
      heroAlt: "طائرة فوق مدرج مطار عند غروب الشمس",
      seeSteps: "اطّلع على الخطوات",
      selectorLabel: "اختر المطار",
      stepsTitle: "وصولك في أربع خطوات",
      meetingTitle: "نقطة اللقاء",
      call: "اتصل بنا عند الوصول",
      whatsapp: "واتساب",
      faqTitle: "أسئلة شائعة حول الوصول",
    },
    steps: [
      { title: "شاركنا معلومات رحلتك", description: "أرسل لنا رقم رحلتك ووقت وصولك." },
      { title: "نجهز سيارتك", description: "ستكون جاهزة عند وصولك." },
      { title: "ننتظرك", description: "ينتظرك أحد أفراد الفريق عند الوصول حاملًا لافتة باسمك." },
      { title: "استلم المفاتيح", description: "نتفقد السيارة معًا ببساطة وشفافية، ثم تنطلق." },
    ],
    meeting: "نؤكد لك نقطة اللقاء الدقيقة عبر واتساب قبل وصولك.",
    meetingMessage: "مرحبًا، لقد وصلت للتو إلى {airport}، رقم الرحلة {flight}",
    faq: {
      delay: {
        q: "تأخرت رحلتي، ماذا يحدث؟",
        a: "شاركنا رقم رحلتك: نعدل وقت اللقاء في حال التأخير.",
      },
      recognise: {
        q: "كيف سأتعرف عليكم؟",
        a: "ينتظرك أحد أفراد الفريق حاملًا لافتة باسمك. نؤكد لك نقطة اللقاء الدقيقة عبر واتساب قبل وصولك.",
      },
      oneWay: {
        q: "هل يمكنني إعادة السيارة في مكان آخر؟",
        a: "نعم، يمكن إرجاع السيارة في مكان مختلف: يجب تأكيد الرحلة باتجاه واحد مع الوكالة.",
      },
      babySeat: {
        q: "هل يمكنني طلب مقعد للطفل؟",
        a: "نعم، أشر إلى ذلك في استمارة الوصول: سنجهز طلبك.",
      },
      documents: { q: "ما الوثائق التي يجب أن أقدمها؟" },
      payment: { q: "الدفع والإلغاء؟", a: "إلغاء مجاني حتى 24 ساعة · بدون بطاقة ائتمان" },
    },
    form: {
      title: "نظّم وصولي",
      airport: "المطار",
      flight: "رقم الرحلة",
      arrival: "تاريخ ووقت الوصول",
      name: "الاسم",
      phone: "رقم واتساب مع رمز الدولة",
      car: "السيارة المطلوبة (اختياري)",
      babySeat: "مقعد للطفل",
      noPreference: "لا تفضيل",
      yes: "نعم",
      no: "لا",
      unknownFlight: "[رقم الرحلة]",
      messageIntro: "مرحبًا، أود تنظيم وصولي إلى المطار.",
      send: "إرسال عبر واتساب",
      online: "احجز عبر الإنترنت مع اختيار هذا المطار",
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
      title: "الوصول إلى مطار الرباط-سلا أو الدار البيضاء",
      description: "سيارتك بانتظارك في الرباط-سلا أو الدار البيضاء. شاركنا رقم رحلتك ونظّم وصولك.",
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
      title: "Your car is waiting when you land.",
      subtitle: "Rabat-Salé or Casablanca: step off the plane and we'll take care of the rest.",
      steps: ["Share your flight", "We'll be there", "Take the keys and go"],
      phaseLabels: ["Caption", "Step 1", "Step 2", "Step 3", "Step 4"],
      phasesGroupLabel: "Arrival phases",
      cardAria: "Explore arrival at {airport}",
      reassurance: "Free cancellation up to 24 h · No credit card required",
    },
    page: {
      heroTitle: "Land. Take the keys. Go.",
      heroSubtitle: "Your car is waiting for you at Rabat-Salé or Casablanca.",
      heroAlt: "Aircraft over an airport runway at sunset",
      seeSteps: "See how it works",
      selectorLabel: "Choose an airport",
      stepsTitle: "Your arrival in four steps",
      meetingTitle: "Meeting point",
      call: "Call us on arrival",
      whatsapp: "WhatsApp",
      faqTitle: "Airport arrival FAQs",
    },
    steps: [
      { title: "Share your flight", description: "Send us your flight number and arrival time." },
      { title: "We prepare your car", description: "It will be ready when you arrive." },
      { title: "We'll be there", description: "A team member will be waiting at arrivals with a sign bearing your name." },
      { title: "Take the keys", description: "A simple, transparent vehicle check, then you're on your way." },
    ],
    meeting: "The exact meeting point is confirmed to you on WhatsApp before you arrive.",
    meetingMessage: "Hello, I've just landed at {airport}, flight {flight}",
    faq: {
      delay: {
        q: "What happens if my flight is delayed?",
        a: "Share your flight number with us: we'll adjust the meeting time if your flight is delayed.",
      },
      recognise: {
        q: "How will I recognise you?",
        a: "A team member will be waiting with a sign bearing your name. The exact meeting point is confirmed to you on WhatsApp before you arrive.",
      },
      oneWay: {
        q: "Can I return the car to a different location?",
        a: "Yes, you can return it to a different location: a one-way rental must be confirmed by the agency.",
      },
      babySeat: {
        q: "Can I request a baby seat?",
        a: "Yes, indicate this on the arrival form: we'll prepare your request.",
      },
      documents: { q: "Which documents do I need to present?" },
      payment: { q: "Payment and cancellation?", a: "Free cancellation up to 24 h · No credit card required" },
    },
    form: {
      title: "Organise my arrival",
      airport: "Airport",
      flight: "Flight number",
      arrival: "Arrival date and time",
      name: "Name",
      phone: "WhatsApp number with country code",
      car: "Preferred car (optional)",
      babySeat: "Baby seat",
      noPreference: "No preference",
      yes: "Yes",
      no: "No",
      unknownFlight: "[flight number]",
      messageIntro: "Hello, I would like to organise my airport arrival.",
      send: "Send on WhatsApp",
      online: "Book online with this pick-up location",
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
      title: "Airport arrival at Rabat-Salé or Casablanca",
      description: "Your car is waiting at Rabat-Salé or Casablanca. Share your flight number and organise your arrival.",
    },
  },
};

/** Réutilise, sans copier, la réponse « Quels documents faut-il ? » dans chaque langue. */
export function airportFaq(locale: Locale) {
  const { delay, recognise, oneWay, babySeat, documents, payment } = airportTranslations[locale].faq;
  return [delay, recognise, oneWay, babySeat, { q: documents.q, a: dictionaries[locale].faq.items[0].a }, payment];
}
