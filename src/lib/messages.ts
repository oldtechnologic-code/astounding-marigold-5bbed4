// ============================================================
// Dictionnaire de traductions FR / AR (bascule instantanée)
// Langues : fr (par défaut), ar (RTL)
// ============================================================

export type Locale = "fr" | "ar";

export interface Dictionary {
  nav: {
    home: string;
    fleet: string;
    services: string;
    about: string;
    contact: string;
    book: string;
    tagline: string;
  };
  vehicleStatus: {
    available: string;
    rented: string;
    maintenance: string;
    reserved: string;
    out: string;
  };
  common: {
    discoverFleet: string;
    bookNow: string;
    seeDetails: string;
    reserve: string;
    back: string;
    allRights: string;
    locationPremium: string;
    perDay: string;
    from: string;
    jul: string;
    mad: string;
    readMore: string;
    home: string;
    company: string;
    categories: string[];
    a11yMenu: string;
    a11yWhatsapp: string;
    a11yLangue: string;
    whatsappMsg: string;
    fleetPreviewTitle: string;
    fleetPreviewDesc: string;
    noVehicle: string;
  };
  hero: {
    eyebrow: string;
    title1: string;
    title2: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    tagline: string;
    brandName: string;
    geo: string;
    live: string;
    /** Hero « immersion » : scène Rabat au coucher du soleil. */
    immersive: {
      kicker: string;
      title: string;
      sub: string;
      trust: string[];
      testimonialQuote: string;
      testimonialName: string;
      premiumTitle: string;
      premiumUnit: string;
      premiumVehicles: { name: string; price: string; img: string }[];
    };
  };
  /** Libellés propres à la page d'accueil (aucune donnée commerciale). */
  home: {
    available: string;
    /** Section « NOS VÉHICULES » (ex-« Signature ») : en-tête, photo de la
     *  flotte et carte d'offre de bienvenue. `vehiclesBrand` porte la même
     *  orthographe que le logo : 3 mots, sans S final. */
    vehiclesEyebrow: string;
    vehiclesBrand: string;
    vehiclesTitle: string;
    vehiclesSubtitle: string;
    vehiclesPhotoTitle: string;
    vehiclesPhotoSub: string;
    offerKicker: string;
    offerTitle: string;
    offerTerms: string;
    /** Cadre de présentation de la flotte (photo des véhicules 2026). */
    fleetCardPerDay: string;
    fleetPhotoAlt: string;
    locations: string;
    guarantees: string;
    guaranteeItems: string[];
    scrollHint: string;
    allFleet: string;
  };
  stats: {
    vehicles: string;
    categories: string;
    tva: string;
    support: string;
  };
  advantages: {
    eyebrow: string;
    title: string;
    desc: string;
    items: { title: string; desc: string }[];
  };
  services: {
    eyebrow: string;
    title: string;
    desc: string;
    items: { title: string; desc: string }[];
  };
  /**
   * BANDEAU « Réservez en 3 étapes, en 2 minutes » — recodé en HTML natif.
   * `titleA` / `titleB` forment les deux lignes du titre (titleB porte
   * l'accent rouge et le chrono).
   *
   * LE BANDEAU ANNONCE LE PARCOURS : `steps` alimente le stepper
   * horizontal qui a remplacé la maquette de téléphone — exactement
   * TROIS libellés courts (l'étape 1 est active, c'est le sélecteur de
   * lieu qui suit ; les étapes 2 et 3 sont en attente). Les badges
   * restent GÉNÉRIQUES : le panneau du sélecteur porte, lui, les
   * bénéfices SPÉCIFIQUES au lieu choisi — pas de doublon.
   */
  promo: {
    kicker: string;
    titleA: string;
    titleB: string;
    desc: string;
    /** Nom accessible du stepper (annoncé avant les trois étapes). */
    stepsLabel: string;
    /** Accroche CUITE dans l'écran du téléphone de la photographie
     *  (deux lignes) : le fond existe en variant FR et AR, ces clés en
     *  sont la source de traduction — voir public/banners/. */
    screenClaimA: string;
    screenClaimB: string;
    /** Les trois étapes du stepper : prise en charge, dates, confirmation. */
    steps: string[];
    /** Exactement trois badges de réassurance. */
    badges: string[];
  };
  /**
   * SÉLECTEUR DE LIEU DE PRISE EN CHARGE (page d'accueil) — ÉTAPE 1 du
   * parcours annoncé par le bandeau sombre.
   * Quatre points Rabat–Salé seulement — Casablanca n'y figure pas :
   * le site s'adresse d'abord au bassin Rabat–Salé (voir
   * `pickupSpots` dans lib/content.ts pour les icônes et l'index de
   * pré-sélection dans le tunnel de réservation).
   * `short` est le libellé du bouton, `sub` sa ligne secondaire (vide =
   * aucune ligne) ; `name` est le petit titre du panneau.
   * `cta` et `nextStep` sont COMMUNS aux quatre lieux : le parcours est
   * le même, seul le point de rendez-vous change.
   */
  pickupZone: {
    eyebrow: string;
    title: string;
    desc: string;
    /** Nom accessible du groupe de boutons. */
    a11yGroup: string;
    /** Badge « Étape 1 sur 3 », sous la barre de progression. */
    stepBadge: string;
    /** Nom accessible de la barre de progression (3 segments). */
    progressLabel: string;
    /** CTA unique du panneau — sans flèche : elle est rendue en icône
     *  (retournée en RTL). Il conduit au module de réservation en lui
     *  transmettant le lieu choisi. */
    cta: string;
    /** Mention grise sous le CTA : ce qui vient ensuite. */
    nextStep: string;
    spots: {
      id: string;
      short: string;
      /** Ligne secondaire du bouton (précision du lieu) ; vide = omise. */
      sub: string;
      name: string;
      title: string;
      desc: string;
      /** Exactement trois bénéfices : au-delà, le panneau s'allonge. */
      benefits: string[];
    }[];
  };
  process: {
    eyebrow: string;
    title: string;
    desc: string;
    steps: { title: string; desc: string }[];
  };
  testimonials: {
    eyebrow: string;
    title: string;
    desc: string;
    items: { name: string; role: string; quote: string }[];
  };
  faq: {
    eyebrow: string;
    title: string;
    desc: string;
    items: { q: string; a: string }[];
  };
  finalCta: {
    eyebrow: string;
    title: string;
    desc: string;
    cta: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    desc: string;
    sectionTitle: string;
    message: string;
    coordinates: string;
    address: string;
    phone: string;
    email: string;
    hours: string;
    deliveryTitle: string;
    deliveryDesc: string;
    zones: string[];
    whatsappQr: string;
    whatsappScan: string;
    mapTitle: string;
    openInMaps: string;
    send: string;
    form: {
      name: string;
      email: string;
      phone: string;
      subject: string;
      message: string;
      send: string;
      sending: string;
      sent: string;
      sentDesc: string;
      error: string;
      namePh: string;
      emailPh: string;
      phonePh: string;
      subjectPh: string;
      messagePh: string;
    };
  };
  about: {
    eyebrow: string;
    title: string;
    desc: string;
    sectionEyebrow: string;
    sectionTitle: string;
    sectionDesc: string;
    values: { title: string; desc: string }[];
    stepsEyebrow: string;
    stepsTitle: string;
    steps: { title: string; desc: string }[];
  };
  servicesPage: {
    eyebrow: string;
    title: string;
    desc: string;
    processEyebrow: string;
    processTitle: string;
  };
  faqPage: {
    eyebrow: string;
    title: string;
    desc: string;
  };
  fleet: {
    eyebrow: string;
    title: string;
    desc: string;
    filters: string;
    reset: string;
    category: string;
    all: string;
    transmission: string;
    allTrans: string;
    manual: string;
    automatic: string;
    fuel: string;
    allFuel: string;
    seats: string;
    allSeats: string;
    maxPrice: string;
    sort: string;
    defaultSort: string;
    priceAsc: string;
    priceDesc: string;
    newest: string;
    oldest: string;
    results: string;
    noResult: string;
    noResultDesc: string;
  };
  booking: {
    eyebrow: string;
    title: string;
    subt: string;
    period: string;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    pickup: string;
    dropoff: string;
    options: string;
    optional: string;
    yourInfo: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    cin: string;
    passport: string;
    license: string;
    licenseCountry: string;
    nationality: string;
    city: string;
    address: string;
    message: string;
    messagePh: string;
    cinPh: string;
    passportPh: string;
    licensePh: string;
    cityPh: string;
    addressPh: string;
    confirm: string;
    sending: string;
    unavailable: string;
    unavailableMsg: string;
    checkAvail: string;
    duration: string;
    vehicleHT: string;
    optionsHT: string;
    tva: string;
    totalTTC: string;
    deposit: string;
    selecting: string;
    bookBtn: string;
    errorDates: string;
    /** Moteur de recherche du hero : dates + lieux → liste des véhicules libres. */
    searchBtn: string;
    searching: string;
    searchError: string;
    retry: string;
    resultsTitle: string;
    resultsEmptyTitle: string;
    resultsEmptyDesc: string;
    chooseVehicle: string;
    editSearch: string;
    staleNotice: string;
    priceForPeriod: string;
    exclOptions: string;
    oneWayNote: string;
    vehicle: string;
    depart: string;
    retour: string;
    startHour: string;
    endHour: string;
    returnDate: string;
    pickupLocations: string[];
    optionLabels: Record<string, string>;
    day: string;
    days: string;
    estimatedDeposit: string;
    returned: string;
    /** RÉDUCTION « PREMIÈRE RÉSERVATION » — -10 % automatiques (dès 3 jours,
     *  identifiée par téléphone ou e-mail, AUCUN code promo). `{n}` est le
     *  nombre de jours manquants (1 ou 2). */
    discountBadge: string;
    discountMissingDays: string;
    discountLine: string;
    /** Assistant de réservation : étapes et navigation. */
    wizard: {
      locations: string;
      schedule: string;
      vehicle: string;
      options: string;
      yourInfo: string;
      next: string;
      back: string;
      step: string;
      of: string;
    };
  };
  vehicleDetail: {
    vehicleOf: string;
    about: string;
    equip: string;
    equipList: string[];
    terms: string;
    termsList: string[];
    bookThis: string;
    tarif: string;
    perDayHT: string;
    days3to6: string;
    days7: string;
    fuel: string;
    transmission: string;
    seats: string;
    doors: string;
    year: string;
    mileage: string;
  };
  confirmation: {
    title: string;
    lead: string;
    reference: string;
    summary: string;
    depart: string;
    retour: string;
    pickup: string;
    dropoff: string;
    duration: string;
    totalTTC: string;
    vehicle: string;
    tva: string;
    optionsHT: string;
    totalHT: string;
    question: string;
    detailsUnavailable: string;
    viewFleet: string;
    backHome: string;
  };
  signature: {
    title: string;
    lead: string;
    contractTitle: string;
    signHere: string;
    signBtn: string;
    signing: string;
    signed: string;
    signedDesc: string;
    error: string;
    invalid: string;
    reference: string;
    vehicle: string;
    period: string;
    total: string;
    deposit: string;
    termsTitle: string;
    termsText: string;
    back: string;
    padTitle: string;
    padEmpty: string;
    padSigned: string;
    padClear: string;
  };
}

export const fr: Dictionary = {
  nav: {
    home: "Accueil",
    fleet: "Nos véhicules",
    services: "Services",
    about: "À propos",
    contact: "Contact",
    book: "Réserver",
    tagline: "Location de voiture premium · Maroc",
  },
  vehicleStatus: { available: "Disponible", rented: "En location", maintenance: "En maintenance", reserved: "Réservé", out: "Hors service" },
  common: {
    discoverFleet: "Découvrir la flotte",
    bookNow: "Réserver",
    seeDetails: "Voir le détail",
    reserve: "Réserver",
    back: "Retour",
    allRights: "Tous droits réservés.",
    locationPremium: "Location de voiture premium · Maroc",
    perDay: "/ jour HT",
    from: "À partir de",
    jul: "/j",
    mad: "MAD",
    readMore: "En savoir plus",
    home: "Accueil",
    company: "Entreprise",
    categories: ["CITADINE", "BERLINE", "SUV", "PREMIUM", "UTILITAIRE"],
    a11yMenu: "Menu",
    a11yWhatsapp: "Contacter sur WhatsApp",
    a11yLangue: "Langue",
    whatsappMsg: "Bonjour AHMED-RED-CARS, je souhaite des informations sur une location de voiture.",
    fleetPreviewTitle: "Nos véhicules disponibles",
    fleetPreviewDesc: "Choisissez le véhicule qui vous convient.",
    noVehicle: "Aucun véhicule disponible pour le moment.",
  },
  hero: {
    eyebrow: "Location de voiture · Rabat-Salé",
    title1: "Prenez le volant.",
    title2: "Nous nous occupons du reste.",
    subtitle: "Louez simplement. Conduisez sereinement.",
    ctaPrimary: "Réserver",
    ctaSecondary: "Voir la flotte",
    tagline: "La route, c'est nous.",
    brandName: "AHMED RED CARS",
    geo: "Rabat-Salé · Maroc",
    live: "Disponibilité en temps réel",
    immersive: {
      kicker: "Location de voiture à Rabat et Salé, en toute simplicité.",
      title: "Votre voyage commence ici.",
      sub: "Luxe, Transparence, Sérénité.",
      trust: [
        "Assistance 24/7",
        "Véhicules récents",
        "Équipe à votre écoute",
      ],
      testimonialQuote:
        "Excellente expérience, véhicule impeccable et service attentionné.",
      testimonialName: "Yassir B.",
      premiumTitle: "Découvrez Rabat avec élégance",
      premiumUnit: "MAD / jour HT",
      premiumVehicles: [
        { name: "Mercedes Classe C", price: "900", img: "/veh-mercedes-classe-c.jpg" },
        { name: "BMW Série 5", price: "1100", img: "/veh-bmw-serie-5.jpg" },
      ],
    },
  },
  home: {
    available: "Disponibles",
    vehiclesEyebrow: "Nos véhicules",
    vehiclesBrand: "AHMED RED CAR",
    vehiclesTitle: "La route, c'est nous.",
    vehiclesSubtitle: "Des véhicules modernes pour tous vos déplacements.",
    vehiclesPhotoTitle: "Notre flotte",
    vehiclesPhotoSub: "Citadines prêtes à partir",
    offerKicker: "Offre exceptionnelle",
    offerTitle: "-10 % sur votre première réservation.",
    offerTerms: "Dès 3 jours de location · Offre valable sur notre site.",
    fleetCardPerDay: "/ jour",
    fleetPhotoAlt: "La flotte AHMED RED CAR — Opel Corsa, Peugeot, Seat et Volkswagen T-Roc 2026",
    locations: "Lieux de prise en charge",
    guarantees: "Garanties",
    guaranteeItems: [
      "Tarifs HT clairs, TVA détaillée",
      "Annulation gratuite jusqu'à 24 h",
      "Assistance routière",
    ],
    scrollHint: "Faites défiler pour explorer",
    allFleet: "Voir toute la flotte",
  },
  stats: {
    vehicles: "Véhicules récents",
    categories: "Catégories",
    tva: "TVA 20 % détaillée",
    support: "Assistance client",
  },
  advantages: {
    eyebrow: "Pourquoi nous choisir",
    title: "Une location haut de gamme, simple et transparente",
    desc: "Transparence, qualité et simplicité pour une location sereine.",
    items: [
      { title: "Tarifs transparents", desc: "Aucun frais caché. Tarifs HT affichés, TVA 20 % et total TTC clairement détaillés. Options et caution transparentes." },
      { title: "Flotte entretenue avec soin", desc: "Véhicules récents, contrôlés et entretenus avec soin avant chaque départ." },
      { title: "Réservation simple en ligne", desc: "Réservez en quelques minutes. Disponibilité vérifiée en temps réel." },
      { title: "Caution et documents clairs", desc: "Contrat clair, état des lieux numérique, aucune mauvaise surprise." },
      { title: "Assistance réactive", desc: "Une équipe disponible avant, pendant et après votre location." },
      { title: "Prise en charge flexible", desc: "Prise en charge et restitution en agence ou livraison sur demande." },
    ],
  },
  services: {
    eyebrow: "Nos services",
    title: "Des services complets pour votre mobilité",
    desc: "Pour les particuliers et les professionnels, partout au Maroc.",
    items: [
      { title: "Location à la journée", desc: "Louez à la durée souhaitée, avec tarifs dégressifs dès 3 jours." },
      { title: "Longue durée", desc: "Formules avantageuses dès 7 jours, idéales pour les professionnels." },
      { title: "Livraison aéroport et hôtel", desc: "Votre véhicule vous attend à l'aéroport ou à votre hôtel. Prise en charge simplifiée." },
      { title: "Véhicules récents et entretenus", desc: "Flotte moderne, contrôlée et entretenue pour votre sécurité et votre confort." },
      { title: "Options et accessoires", desc: "Siège bébé, GPS, conducteur additionnel, coffre de toit : les options utiles à votre trajet." },
      { title: "Assistance routière", desc: "Assistance réactive et aide routière tout au long de votre location." },
    ],
  },
  promo: {
    kicker: "Simple · Rapide · Sécurisé",
    titleA: "Réservez en 3 étapes,",
    titleB: "en 2 minutes",
    desc: "Choisissez votre lieu, vos dates et votre voiture. Nous nous occupons du reste.",
    stepsLabel: "Les 3 étapes de la réservation",
    screenClaimA: "Réservez en",
    screenClaimB: "2 minutes",
    steps: ["Prise en charge", "Dates et voiture", "Confirmation"],
    badges: ["3 étapes seulement", "Sans carte de crédit", "Confirmation immédiate"],
  },
  pickupZone: {
    eyebrow: "Votre arrivée, notre priorité",
    title: "Où souhaitez-vous récupérer votre voiture ?",
    desc: "Aéroport, gare ou centre-ville : nous vous livrons à Rabat et Salé.",
    a11yGroup: "Choisir un lieu de prise en charge",
    stepBadge: "Étape 1 sur 3",
    progressLabel: "Progression de la réservation",
    cta: "Continuer : choisir mes dates",
    nextStep: "Prochaine étape : dates et véhicule (≈ 1 min)",
    spots: [
      {
        id: "airport",
        short: "Aéroport",
        sub: "Rabat-Salé",
        name: "Aéroport Rabat-Salé",
        title: "Votre voiture vous attend dès votre arrivée.",
        desc: "Organisez votre prise en charge directement à l’aéroport de Rabat-Salé et partez sereinement.",
        benefits: [
          "Accueil sur place à l’aéroport",
          "Horaires adaptés à votre vol",
          "Véhicule prêt dès votre arrivée",
        ],
      },
      {
        id: "train",
        short: "Gare",
        sub: "Rabat Ville / Agdal",
        name: "Gare",
        title: "Prenez la route dès la sortie du train.",
        desc: "Rendez-vous à la gare de votre choix, à Rabat ou Salé, à l’heure de votre arrivée.",
        benefits: [
          "Rendez-vous à la sortie de la gare",
          "Horaire adapté à votre train",
          "Remise des clés en 5 minutes",
        ],
      },
      {
        id: "rabat",
        short: "Centre Rabat",
        sub: "",
        name: "Centre Rabat",
        title: "Livraison au cœur de Rabat.",
        desc: "Hôtel, bureau ou domicile : indiquez l’adresse, nous venons à vous.",
        benefits: [
          "Livraison à l’adresse de votre choix",
          "Créneau horaire flexible",
          "Retour possible au même endroit",
        ],
      },
      {
        id: "sale",
        short: "Centre Salé",
        sub: "",
        name: "Centre Salé",
        title: "Livraison au cœur de Salé.",
        desc: "Hôtel, bureau ou domicile : indiquez l’adresse, nous venons à vous.",
        benefits: [
          "Livraison à l’adresse de votre choix",
          "Créneau horaire flexible",
          "Retour possible au même endroit",
        ],
      },
    ],
  },
  process: {
    eyebrow: "Comment ça marche",
    title: "Réservation en 4 étapes",
    desc: "Réservez en quelques minutes, directement en ligne.",
    steps: [
      { title: "Choisissez votre véhicule", desc: "Parcourez la flotte et filtrez par catégorie, carburant, transmission ou tarif." },
      { title: "Sélectionnez vos dates", desc: "Indiquez vos dates, heures et lieux de prise en charge et de restitution." },
      { title: "Renseignez vos informations", desc: "Renseignez vos coordonnées et vos documents (CIN, permis)." },
      { title: "Confirmez et récupérez", desc: "Votre demande est confirmée. Récupérez votre véhicule, prêt à partir." },
    ],
  },
  testimonials: {
    eyebrow: "Témoignages",
    title: "Ils nous ont fait confiance",
    desc: "La satisfaction de nos clients est notre meilleure référence.",
    items: [
      { name: "Youssef El Amrani", role: "Professionnel · Casablanca", quote: "Service impeccable, véhicule récent et propre, prise en charge rapide. Réservation en ligne simple et efficace." },
      { name: "Sophie Dubois", role: "Touriste · France", quote: "Location sans difficulté au Maroc. Équipe accueillante, tarifs clairs et contrat transparent. Véhicule parfait pour nos déplacements." },
      { name: "Karim Berrada", role: "Entrepreneur · Rabat", quote: "Je loue régulièrement pour mes déplacements professionnels. Suivi sérieux et disponibilité fiable. Service de qualité." },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: "Questions fréquentes",
    desc: "Les réponses aux questions les plus courantes.",
    items: [
      { q: "Quels documents sont nécessaires pour louer un véhicule ?", a: "Pour les Marocains : CIN et permis de conduire en cours de validité. Pour les étrangers : passeport et permis international (ou permis étranger valide). Une caution est demandée selon la catégorie du véhicule." },
      { q: "Quel âge minimum pour louer un véhicule ?", a: "21 ans minimum, avec permis détenu depuis au moins 1 an. Pour les catégories Premium et SUV, 2 ans d'expérience de conduite peuvent être demandés." },
      { q: "Quels sont les tarifs et la TVA ?", a: "Nos tarifs sont affichés HT. TVA marocaine de 20 % en sus, total TTC détaillé avant confirmation. Options facturées séparément. Aucun frais caché." },
      { q: "Puis-je annuler ou modifier ma réservation ?", a: "Oui. Annulation gratuite jusqu'à 24 h avant la prise en charge. Au-delà, des frais peuvent s'appliquer selon la catégorie et la période. Contactez-nous pour toute modification." },
      { q: "Le kilométrage est-il limité ?", a: "Généralement illimité selon la formule. Pour certaines catégories, un forfait kilométrique journalier peut s'appliquer. Voir conditions du contrat." },
      { q: "Proposez-vous la livraison du véhicule ?", a: "Oui, livraison à l'aéroport, à l'hôtel ou à domicile à Casablanca, Rabat et dans les grandes villes, selon disponibilité." },
    ],
  },
  finalCta: {
    eyebrow: "Prêt à prendre la route ?",
    title: "Réservez votre véhicule",
    desc: "Choisissez parmi notre flotte récente. Tarifs HT affichés, TVA 20 % et total TTC détaillés.",
    cta: "Voir la flotte et réserver",
  },
  contact: {
    eyebrow: "Contact",
    title: "Contactez-nous",
    desc: "Une question, une demande particulière ou un suivi de réservation ? Notre équipe vous répond rapidement.",
    sectionTitle: "Envoyez-nous un message",
    message: "Réponse sous quelques heures pendant nos horaires d'ouverture.",
    coordinates: "Coordonnées",
    address: "Adresse",
    phone: "Téléphone",
    email: "E-mail",
    hours: "Horaires",
    deliveryTitle: "Livraison et prise en charge",
    deliveryDesc: "Livraison à l'aéroport, à l'hôtel ou à domicile à Casablanca, Rabat et dans les grandes villes, selon disponibilité.",
    zones: ["Aéroport Mohammed V", "Aéroport Rabat-Salé", "Centre-ville Casablanca", "Centre-ville Rabat", "Gare Casa-Voyageurs", "Gare de Rabat"],
    whatsappQr: "WhatsApp",
    whatsappScan: "Scannez le code pour nous écrire sur WhatsApp ou appelez-nous directement.",
    mapTitle: "Où nous trouver",
    openInMaps: "Ouvrir dans Google Maps",
    send: "Envoyer un message",
    form: {
      name: "Nom complet *",
      email: "E-mail *",
      phone: "Téléphone",
      subject: "Sujet",
      message: "Message *",
      send: "Envoyer le message",
      sending: "Envoi en cours…",
      sent: "Message envoyé",
      sentDesc: "Merci {name}. Nous vous répondrons rapidement.",
      error: "Erreur lors de l'envoi. Veuillez réessayer.",
      namePh: "Votre nom",
      emailPh: "vous@exemple.com",
      phonePh: "+212 6…",
      subjectPh: "Objet de votre message",
      messagePh: "Décrivez votre demande…",
    },
  },
  about: {
    eyebrow: "À propos",
    title: "Votre partenaire mobilité au Maroc",
    desc: "AHMED-RED-CARS vous accompagne avec une flotte récente et un service soigné, à Casablanca, Rabat et partout au Maroc.",
    sectionEyebrow: "Qui sommes-nous",
    sectionTitle: "Une agence exigeante sur la qualité",
    sectionDesc: "Une agence de location construite autour de valeurs simples : transparence, qualité et attention portée au client.",
    values: [
      { title: "Notre mission", desc: "Offrir une location simple, transparente et haut de gamme, pour les particuliers comme pour les professionnels." },
      { title: "Notre vision", desc: "Devenir une référence de la location de voiture au Maroc, par la qualité de service et une flotte moderne." },
      { title: "Notre engagement", desc: "Tarifs clairs, véhicules contrôlés et entretenus, assistance réactive." },
    ],
    stepsEyebrow: "Nos engagements",
    stepsTitle: "Pourquoi nous choisir",
    steps: [
      { title: "Le client d'abord", desc: "Une équipe à l'écoute, attentive à la satisfaction de chaque client." },
      { title: "Une flotte moderne", desc: "Véhicules récents, révisés et préparés pour votre sécurité et votre confort." },
      { title: "Fiabilité et transparence", desc: "Contrats clairs, gestion rigoureuse et conformité fiscale (TVA 20 %)." },
    ],
  },
  servicesPage: {
    eyebrow: "Services",
    title: "Des services pensés pour vous",
    desc: "Courte ou longue durée, avec livraison à l'aéroport ou à l'hôtel : la location s'adapte à vos besoins.",
    processEyebrow: "Processus",
    processTitle: "Comment réserver",
  },
  faqPage: {
    eyebrow: "FAQ",
    title: "Questions fréquentes",
    desc: "L'essentiel à savoir avant de louer votre véhicule.",
  },
  fleet: {
    eyebrow: "La flotte",
    title: "Nos véhicules",
    desc: "Choisissez le véhicule adapté à votre besoin.",
    filters: "Filtres",
    reset: "Réinitialiser",
    category: "Catégorie",
    all: "Toutes",
    transmission: "Transmission",
    allTrans: "Toutes",
    manual: "Manuelle",
    automatic: "Automatique",
    fuel: "Carburant",
    allFuel: "Tous",
    seats: "Places",
    allSeats: "Toutes",
    maxPrice: "Tarif max. / jour",
    sort: "Trier",
    defaultSort: "Ordre par défaut",
    priceAsc: "Tarif croissant",
    priceDesc: "Tarif décroissant",
    newest: "Plus récents",
    oldest: "Plus anciens",
    results: "véhicule(s)",
    noResult: "Aucun véhicule ne correspond à vos critères",
    noResultDesc: "Essayez d'ajuster vos filtres.",
  },
  booking: {
    eyebrow: "Réservation en ligne",
    title: "Réservez votre véhicule",
    subt: "Période de location",
    period: "Période de location",
    startDate: "Date de prise en charge",
    endDate: "Date de restitution",
    startTime: "Heure de prise en charge",
    endTime: "Heure de restitution",
    pickup: "Lieu de prise en charge",
    dropoff: "Lieu de restitution",
    options: "Options",
    optional: "Facultatif",
    yourInfo: "Vos informations",
    firstName: "Prénom *",
    lastName: "Nom *",
    phone: "Téléphone *",
    email: "E-mail",
    cin: "CIN",
    passport: "Passeport",
    license: "N° permis",
    licenseCountry: "Pays du permis",
    nationality: "Nationalité",
    city: "Ville",
    address: "Adresse",
    message: "Message (optionnel)",
    messagePh: "Précisions, demandes particulières…",
    cinPh: "N° CIN (Maroc)",
    passportPh: "N° passeport (étranger)",
    licensePh: "N° de permis",
    cityPh: "Casablanca",
    addressPh: "Rue, n°…",
    confirm: "Confirmer la réservation",
    sending: "Envoi en cours…",
    unavailable: "Indisponible",
    unavailableMsg: "Ce véhicule n'est pas disponible sur cette période.",
    checkAvail: "Vérification de la disponibilité…",
    duration: "Durée",
    vehicleHT: "Véhicule HT",
    optionsHT: "Options HT",
    tva: "TVA 20 %",
    totalTTC: "Total TTC",
    deposit: "Caution estimée",
    selecting: "Choisissez vos options",
    bookBtn: "Réserver",
    errorDates: "La date de restitution doit être après la date de prise en charge.",
    searchBtn: "Vérifier la disponibilité",
    searching: "Recherche des disponibilités…",
    searchError: "Recherche indisponible. Réessayez ou contactez-nous.",
    retry: "Réessayer",
    resultsTitle: "Véhicules disponibles",
    resultsEmptyTitle: "Aucun véhicule disponible sur cette période",
    resultsEmptyDesc:
      "Modifiez vos dates ou votre lieu de prise en charge. Vous pouvez aussi explorer l'ensemble de la flotte.",
    chooseVehicle: "Choisir ce véhicule",
    editSearch: "Modifier la recherche",
    staleNotice: "Vos critères ont changé — relancez la recherche pour actualiser la disponibilité.",
    priceForPeriod: "Total pour la période",
    exclOptions: "hors options",
    oneWayNote: "Lieu de restitution différent : aller simple à confirmer par l'agence.",
    vehicle: "Véhicule",
    depart: "Prise en charge",
    retour: "Restitution",
    startHour: "Heure de prise en charge",
    endHour: "Heure de restitution",
    returnDate: "Restitution",
    pickupLocations: [
      "Aéroport Mohammed V — Casablanca",
      "Aéroport de Rabat-Salé",
      "Centre-ville de Casablanca",
      "Centre-ville de Rabat",
      "Gare Casa-Voyageurs",
      "Gare de Rabat",
    ],
    optionLabels: {
      gps: "GPS",
      baby_seat: "Siège bébé",
      additional_driver: "Conducteur additionnel",
      unlimited_km: "Kilométrage illimité",
      full_insurance: "Assurance tous risques",
      airport_pickup: "Prise en charge aéroport",
      roof_box: "Coffre de toit",
    },
    day: "jour",
    days: "jours",
    estimatedDeposit: "Caution estimée",
    returned: "(restituée à la restitution)",
    discountBadge: "-10 % appliqué",
    discountMissingDays: "Plus que {n} jour(s) pour profiter de -10 %",
    discountLine: "Réduction première réservation : -10 %",
    wizard: {
      locations: "Lieux",
      schedule: "Dates & horaires",
      vehicle: "Véhicule",
      options: "Options",
      yourInfo: "Vos infos",
      next: "Suivant",
      back: "Retour",
      step: "Étape",
      of: "sur",
    },
  },
  vehicleDetail: {
    vehicleOf: "Fiche véhicule",
    about: "À propos du véhicule",
    equip: "Équipements et confort",
    equipList: ["Climatisation", "Airbags", "ABS", "Bluetooth", "Régulateur de vitesse", "Direction assistée"],
    terms: "Conditions de location",
    termsList: [
      "CIN ou passeport et permis de conduire valide",
      "Âge minimum 21 ans, permis depuis au moins 1 an",
      "Caution estimée, restituée à la restitution",
      "Kilométrage selon formule, souvent illimité",
      "TVA 20 % détaillée, total TTC affiché",
    ],
    bookThis: "Réserver ce véhicule",
    tarif: "Tarif",
    perDayHT: "/ jour HT",
    days3to6: "3 à 6 jours",
    days7: "7 jours et plus",
    fuel: "Carburant",
    transmission: "Transmission",
    seats: "Places",
    doors: "Portes",
    year: "Année",
    mileage: "Kilométrage",
  },
  confirmation: {
    title: "Réservation enregistrée",
    lead: "Votre demande a été transmise. Notre équipe vous contactera rapidement pour confirmation. Conservez cette référence :",
    reference: "Référence",
    summary: "Récapitulatif",
    depart: "Prise en charge",
    retour: "Restitution",
    pickup: "Lieu de prise en charge",
    dropoff: "Lieu de restitution",
    duration: "Durée",
    totalTTC: "Total TTC",
    vehicle: "Véhicule",
    tva: "TVA 20 %",
    optionsHT: "Options HT",
    totalHT: "Total HT",
    question: "Une question ? Contactez-nous au",
    detailsUnavailable: "Détails momentanément indisponibles. Actualisez la page.",
    viewFleet: "Voir la flotte",
    backHome: "Retour à l'accueil",
  },
  signature: {
    title: "Signature du contrat",
    lead: "Consultez le résumé de votre location puis signez électroniquement. Aucun compte ni application nécessaire.",
    contractTitle: "Contrat de location",
    signHere: "Signez ici avec le doigt, un stylet ou la souris",
    signBtn: "Signer le contrat",
    signing: "Enregistrement en cours…",
    signed: "Contrat signé",
    signedDesc: "Merci. Votre signature a bien été enregistrée. Vous pouvez fermer cette page.",
    error: "Une erreur est survenue. Veuillez réessayer.",
    invalid: "Lien de signature invalide ou expiré.",
    reference: "Référence",
    vehicle: "Véhicule",
    period: "Période",
    total: "Total TTC",
    deposit: "Caution",
    padTitle: "Signature",
    padEmpty: "Aucune signature",
    padSigned: "Signature enregistrée",
    padClear: "Effacer",
    termsTitle: "Conditions de location",
    termsText: "En signant, le locataire reconnaît avoir pris possession du véhicule en bon état, s'engage à le restituer à la date convenue et accepte les conditions générales de location d'AHMED-RED-CARS, régies par le droit marocain.",
    back: "Retour",
  },
};

export const ar: Dictionary = {
  nav: { home: "الرئيسية", fleet: "أسطولنا", services: "خدماتنا", about: "من نحن", contact: "اتصل بنا", book: "احجز", tagline: "تأجير فاخر · المغرب" },
  vehicleStatus: { available: "متاحة", rented: "قيد التأجير", maintenance: "قيد الصيانة", reserved: "محجوزة", out: "خارج الخدمة" },
  common: {
    discoverFleet: "اكتشف الأسطول",
    bookNow: "احجز",
    seeDetails: "عرض التفاصيل",
    reserve: "احجز",
    back: "رجوع",
    allRights: "جميع الحقوق محفوظة.",
    locationPremium: "تأجير فاخر · المغرب",
    perDay: "/ يوم (بدون ضريبة)",
    from: "ابتداءً من",
    jul: "/ي",
    mad: "درهم",
    readMore: "اقرأ المزيد",
    home: "الرئيسية",
    company: "الشركة",
    categories: ["سيارات المدينة", "سيدان", "SUV", "فاخرة", "نفعية"],
    a11yMenu: "القائمة",
    a11yWhatsapp: "تواصل معنا عبر واتساب",
    a11yLangue: "اللغة",
    whatsappMsg: "مرحبًا AHMED-RED-CARS، أود الحصول على معلومات حول استئجار سيارة.",
    fleetPreviewTitle: "سياراتنا المتاحة",
    fleetPreviewDesc: "اختر السيارة التي تناسبك.",
    noVehicle: "لا توجد سيارة متاحة حاليًا.",
  },
  hero: {
    eyebrow: "تأجير السيارات · الرباط سلا",
    title1: "تولَّ القيادة.",
    title2: "ونتولّى نحن الباقي.",
    subtitle: "استأجر بسهولة، وقُد براحة بال.",
    ctaPrimary: "احجز الآن",
    ctaSecondary: "استكشف الأسطول",
    tagline: "الطريق هو نحن.",
    brandName: "AHMED RED CARS",
    geo: "الرباط سلا · المغرب",
    live: "التوفّر في الوقت الحقيقي",
    immersive: {
      kicker: "تأجير السيارات في الرباط وسلا، ببساطة.",
      title: "رحلتك تبدأ من هنا.",
      sub: "فخامة، شفافية، طمأنينة.",
      trust: ["مساعدة 24/7", "سيارات حديثة", "رضا 4.8/5 (250+ تقييم)"],
      testimonialQuote: "تجربة ممتازة! السيارة المثالية وخدمة لا تشوبها شائبة.",
      testimonialName: "ياسر ب.",
      premiumTitle: "اكتشف الرباط بأناقة",
      premiumUnit: "درهم / يوم",
      premiumVehicles: [
        { name: "مرسيدس كلاسي C", price: "900", img: "/veh-mercedes-classe-c.jpg" },
        { name: "بي إم دبليو سيري 5", price: "1100", img: "/veh-bmw-serie-5.jpg" },
      ],
    },
  },
  home: {
    available: "متوفرة الآن",
    vehiclesEyebrow: "سياراتنا",
    vehiclesBrand: "AHMED RED CAR",
    vehiclesTitle: "الطريق هو نحن.",
    vehiclesSubtitle: "سيارات حديثة لجميع تنقلاتك.",
    vehiclesPhotoTitle: "أسطولنا",
    vehiclesPhotoSub: "سيارات المدينة جاهزة للانطلاق",
    offerKicker: "عرض استثنائي",
    offerTitle: "خصم 10% على حجزك الأول.",
    offerTerms: "ابتداءً من 3 أيام تأجير · العرض سارٍ على موقعنا.",
    fleetCardPerDay: "/ يوم",
    fleetPhotoAlt: "أسطول AHMED RED CAR — أوبل كورسا وبيجو و_seat وفولكس فاجن تي-روك 2026",
    locations: "نقاط الاستلام",
    guarantees: "الضمانات",
    guaranteeItems: ["ضريبة 20% مشمولة", "إلغاء مجاني قبل 24 ساعة", "مساعدة على الطريق"],
    scrollHint: "اسحب للاستكشاف",
    allFleet: "عرض كل الأسطول",
  },
  stats: { vehicles: "سيارات حديثة", categories: "فئات السيارات", tva: "الضريبة مشمولة", support: "دعم العملاء" },
  advantages: {
    eyebrow: "لماذا تختارنا",
    title: "تجربة تأجير راقية",
    desc: "نضع الشفافية والجودة والبساطة في صميم خدمتنا لتكون تجربة تأجيرك خالية من التوتر.",
    items: [
      { title: "أسعار شفافة", desc: "بدون رسوم خفية. الضريبة 20% مشمولة، خيارات واضحة، وضمان مفصّل." },
      { title: "أسطول فاخر ومُصان", desc: "سيارات حديثة، مفحوصة ومصانة بعناية قبل كل تأجير." },
      { title: "حجز إلكتروني بسيط", desc: "احجز في دقائق مع التحقق من التوفر في الوقت الفعلي." },
      { title: "ضمان ووثائق واضحة", desc: "عقود مطابقة، محضر تسليم إلكتروني، وبدون مفاجآت." },
      { title: "دعم عملاء سريع", desc: "فريق متاح للإجابة على استفساراتك قبل وأثناء وبعد التأجير." },
      { title: "استلام مرن", desc: "استلام وإعادة في وكالاتنا أو توصيل عند الطلب." },
    ],
  },
  services: {
    eyebrow: "خدماتنا",
    title: "كل شيء لتنقلك",
    desc: "خدمات مصممة للأفراد والمهنيين في جميع أنحاء المغرب.",
    items: [
      { title: "تأجير يومي", desc: "استأجر للمدة التي تحتاجها مع أسعار تنازلية ابتداءً من 3 أيام." },
      { title: "مدة طويلة", desc: "عروض مزايا للتأجير لـ 7 أيام أو أكثر، مثالية للمهنيين." },
      { title: "التوصيل إلى المطار والفندق", desc: "سيارتك في انتظارك في المطار أو الفندق. استلام بدون توتر." },
      { title: "سيارات حديثة ومُصانة", desc: "أسطول عصري، مفحوص ومُصان لأجل سلامتك وراحتك." },
      { title: "خيارات وإكسسوارات", desc: "مقعد أطفال، GPS، سائق إضافي، صندوق سقف وخيارات أخرى." },
      { title: "مساعدة ودعم", desc: "دعم سريع ومساعدة على الطريق لمرافقتك طوال فترة التأجير." },
    ],
  },
  promo: {
    kicker: "بسيط · سريع · آمن",
    titleA: "احجزوا في 3 خطوات،",
    titleB: "في دقيقتين",
    desc: "اختاروا المكان والتواريخ والسيارة، ونحن نتكفّل بالباقي.",
    stepsLabel: "خطوات الحجز الثلاث",
    screenClaimA: "احجزوا في",
    screenClaimB: "دقيقتين",
    steps: ["الاستلام", "التواريخ والسيارة", "التأكيد"],
    badges: ["3 خطوات فقط", "بدون بطاقة بنكية", "تأكيد فوري"],
  },
  pickupZone: {
    eyebrow: "وصولكم، أولويتنا",
    title: "أين تودّون استلام سيارتكم؟",
    desc: "المطار أو المحطة أو وسط المدينة: نوصل إليكم السيارة في الرباط وسلا.",
    a11yGroup: "اختيار مكان الاستلام",
    stepBadge: "الخطوة 1 من 3",
    progressLabel: "مسار الحجز",
    cta: "متابعة: اختيار التواريخ",
    nextStep: "الخطوة التالية: التواريخ والسيارة (≈ دقيقة واحدة)",
    spots: [
      {
        id: "airport",
        short: "المطار",
        sub: "الرباط-سلا",
        name: "مطار الرباط-سلا",
        title: "سيارتكم في انتظاركم منذ لحظة وصولكم.",
        desc: "رتّبوا استلام سيارتكم مباشرة في مطار الرباط-سلا وانطلقوا براحة بال.",
        benefits: [
          "استقبال داخل المطار",
          "أوقات تتلاءم مع رحلتكم",
          "سيارتكم جاهزة فور وصولكم",
        ],
      },
      {
        id: "train",
        short: "المحطة",
        sub: "الرباط المدينة / أكدال",
        name: "المحطة",
        title: "انطلقوا في طريقكم مباشرة بعد نزولكم من القطار.",
        desc: "التقوا بنا في المحطة التي تختارونها، في الرباط أو سلا، في ساعة وصولكم.",
        benefits: [
          "لقاء عند مخرج المحطة",
          "موعد يتلاءم مع قطاركم",
          "تسليم المفاتيح في 5 دقائق",
        ],
      },
      {
        id: "rabat",
        short: "وسط الرباط",
        sub: "",
        name: "وسط الرباط",
        title: "توصيل السيارة إلى قلب الرباط.",
        desc: "فندق أو مكتب أو منزل: حدّدوا العنوان ونحن نأتي إليكم.",
        benefits: [
          "توصيل إلى العنوان الذي تختارونه",
          "موعد مرن",
          "إمكانية الإرجاع في المكان نفسه",
        ],
      },
      {
        id: "sale",
        short: "وسط سلا",
        sub: "",
        name: "وسط سلا",
        title: "توصيل السيارة إلى قلب سلا.",
        desc: "فندق أو مكتب أو منزل: حدّدوا العنوان ونحن نأتي إليكم.",
        benefits: [
          "توصيل إلى العنوان الذي تختارونه",
          "موعد مرن",
          "إمكانية الإرجاع في المكان نفسه",
        ],
      },
    ],
  },
  process: {
    eyebrow: "كيف تعمل الخدمة",
    title: "الحجز في 4 خطوات",
    desc: "احجز سيارتك في دقائق، مباشرة عبر الإنترنت.",
    steps: [
      { title: "اختر سيارتك", desc: "تصفح أسطولنا وصفِّ حسب الفئة أو الوقود أو ناقل الحركة أو السعر." },
      { title: "حدد التواريخ", desc: "أدخل تواريخ وأوقات الانطلاق والعودة، وأماكن الاستلام." },
      { title: "أدخل معلوماتك", desc: "املأ بياناتك ووثائقك (البطاقة الوطنية، رخصة السياقة، الاتصال)." },
      { title: "أكّد واستلم", desc: "يتم تسجيل طلبك وتأكيده. استلم سيارتك بالمفاتيح." },
    ],
  },
  testimonials: {
    eyebrow: "آراء العملاء",
    title: "لقد وثقوا بنا",
    desc: "رضا عملائنا هو أفضل إعلان لنا.",
    items: [
      { name: "يوسف العمراني", role: "مهني · الدار البيضاء", quote: "خدمة ممتازة، سيارة حديثة ونظيفة، واستلام سريع. الحجز عبر الإنترنت كان سهلًا جدًا. أنصح بها بشدة." },
      { name: "صوفي دوبوا", role: "سياحة · فرنسا", quote: "تأجير بدون عناء في المغرب. فريق مرحّب، أسعار شفافة وعقد واضح." },
      { name: "كريم برادة", role: "مقاول · الرباط", quote: "أستأجر سيارات SUV بانتظام لتنقلاتي المهنية. المتابعة والتوفر ممتازان، خدمة راقية حقًا." },
    ],
  },
  faq: {
    eyebrow: "الأسئلة الشائعة",
    title: "أسئلة متكررة",
    desc: "إجابات على الأسئلة الأكثر شيوعًا.",
    items: [
      { q: "ما الوثائق اللازمة لاستئجار سيارة؟", a: "للمغاربة: البطاقة الوطنية + رخصة سياقة سارية. للأجانب: جواز السفر + رخصة دولية (أو رخصة فرنسية/أجنبية صالحة). يُطلب ضمان حسب فئة السيارة." },
      { q: "ما هو الحد الأدنى لسن الاستئجار؟", a: "الحد الأدنى 21 سنة مع رخصة سياقة منذ سنة على الأقل. للفئتين الفاخرة وSUV قد يُطلب خبرة سنتين." },
      { q: "ما هي الرسوم والضريبة؟", a: "أسعارنا بدون ضريبة مع ضريبة مغربية 20%. الخيارات (مقعد أطفال، GPS، سائق إضافي) تُحسَب منفصلة. بدون رسوم خفية." },
      { q: "هل يمكنني إلغاء أو تعديل الحجز؟", a: "نعم. الإلغاء مجاني حتى 24 ساعة قبل بدء التأجير. بعد ذلك قد تُطبق رسوم. اتصل بنا لأي تعديل." },
      { q: "هل الأميال محدودة؟", a: "عادةً غير محدودة في عروضنا. لبعض الفئات قد يُحدد حد يومي حسب العقد." },
      { q: "هل تقدمون توصيل السيارة؟", a: "نعم، نوفر التوصيل إلى المطار أو الفندق أو المنزل في الدار البيضاء والرباط والمدن الكبرى حسب التوفر." },
    ],
  },
  finalCta: {
    eyebrow: "مستعد للانطلاق؟",
    title: "احجز الآن سيارتك المثالية",
    desc: "اختر من أسطولنا الحديث واستفد من سعر شفاف مع ضريبة 20% مشمولة.",
    cta: "عرض الأسطول والحجز",
  },
  contact: {
    eyebrow: "اتصل بنا",
    title: "لنتحدث عن تأجيرك",
    desc: "سؤال، طلب خاص أو حجز جارٍ؟ فريقنا يرد عليك بسرعة.",
    sectionTitle: "أرسل لنا رسالة",
    message: "نرد عادةً خلال ساعات قليلة في أوقات العمل.",
    coordinates: "معلومات الاتصال",
    address: "العنوان",
    phone: "الهاتف",
    email: "البريد الإلكتروني",
    hours: "أوقات العمل",
    deliveryTitle: "التوصيل والاستلام",
    deliveryDesc: "نوصل سيارتك إلى المطار أو الفندق أو المنزل في الدار البيضاء والرباط والمدن الكبرى حسب التوفر.",
    zones: ["مطار محمد الخامس", "مطار الرباط-سلا", "وسط الدار البيضاء", "وسط الرباط", "محطة القطار كازا-فواياجور", "محطة الرباط"],
    whatsappQr: "واتساب",
    whatsappScan: "امسح الرمز للدردشة معنا عبر واتساب، أو اتصل بنا مباشرة.",
    mapTitle: "أين تجدنا",
    openInMaps: "افتح في خرائط جوجل",
    send: "أرسل رسالة",
    form: {
      name: "الاسم الكامل *",
      email: "البريد الإلكتروني *",
      phone: "الهاتف",
      subject: "الموضوع",
      message: "الرسالة *",
      send: "إرسال الرسالة",
      sending: "جارٍ الإرسال…",
      sent: "تم إرسال الرسالة!",
      sentDesc: "شكرًا {name}. سنرد عليك قريبًا.",
      error: "خطأ أثناء الإرسال. أعد المحاولة.",
      namePh: "اسمك",
      emailPh: "you@email.com",
      phonePh: "+212 6…",
      subjectPh: "موضوع رسالتك",
      messagePh: "صف طلبك…",
    },
  },
  about: {
    eyebrow: "من نحن",
    title: "شريكك في التنقل بالمغرب",
    desc: "ترافقكم AHMED-RED-CARS بأسطول حديث وخدمة راقية في الدار البيضاء والرباط وكل أنحاء المغرب.",
    sectionEyebrow: "من نحن",
    sectionTitle: "وكالة تهدف إلى التميّز",
    sectionDesc: "بنينا وكالة كراء السيارات على قيم بسيطة: الشفافية، الجودة، والاهتمام بالعميل.",
    values: [
      { title: "مهمتنا", desc: "تقديم تجربة كراء بسيطة وشفافة وراقية لكل عميل، أفرادًا ومهنيين." },
      { title: "رؤيتنا", desc: "أن نصبح وكالة كراء السيارات المرجعية في المغرب، بجودة الخدمة ومركبات حديثة." },
      { title: "التزامنا", desc: "شفافية الأسعار، مركبات مفحوصة وصيانتها، ودعم عملاء سريع الاستجابة." },
    ],
    stepsEyebrow: "التزاماتنا",
    stepsTitle: "لماذا تختارنا",
    steps: [
      { title: "العملاء أولًا", desc: "فريق يستمع ويهتم برضا كل عميل." },
      { title: "أسطول حديث", desc: "مركبات حديثة ومفحوصة وجاهزة لأمانكم وراحتكم." },
      { title: "الموثوقية والثقة", desc: "عقود واضحة، إدارة صارمة، والتزام ضريبي (ضريبة 20%)." },
    ],
  },
  servicesPage: {
    eyebrow: "الخدمات",
    title: "خدمات مصمّمة من أجلك",
    desc: "بالنسبة اليومية أو الطويلة، مع التوصيل إلى المطار أو الفندق، نكيّف الكراء مع احتياجاتك.",
    processEyebrow: "المراحل",
    processTitle: "كيف تحجز",
  },
  faqPage: {
    eyebrow: "الأسئلة الشائعة",
    title: "أسئلة متكررة",
    desc: "كل ما تحتاج معرفته قبل كراء سيارتك.",
  },
  fleet: {
    eyebrow: "الأسطول",
    title: "سياراتنا",
    desc: "اختر السيارة المناسبة لاحتياجك.",
    filters: "التصفية",
    reset: "إعادة تعيين",
    category: "الفئة",
    all: "الكل",
    transmission: "ناقل الحركة",
    allTrans: "الكل",
    manual: "يدوي",
    automatic: "أوتوماتيكي",
    fuel: "الوقود",
    allFuel: "الكل",
    seats: "المقاعد (الأقل)",
    allSeats: "الكل",
    maxPrice: "السعر الأقصى/اليوم",
    sort: "ترتيب",
    defaultSort: "الترتيب الافتراضي",
    priceAsc: "السعر تصاعديًا",
    priceDesc: "السعر تنازليًا",
    newest: "الأحدث",
    oldest: "الأقدم",
    results: "سيارة",
    noResult: "لا توجد سيارة تطابق معاييرك",
    noResultDesc: "حاول تعديل التصفية.",
  },
  booking: {
    eyebrow: "الحجز عبر الإنترنت",
    title: "احجز سيارتك",
    subt: "فترة التأجير",
    period: "فترة التأجير",
    startDate: "تاريخ الانطلاق",
    endDate: "تاريخ العودة",
    startTime: "وقت الانطلاق",
    endTime: "وقت العودة",
    pickup: "مكان الاستلام",
    dropoff: "مكان الإعادة",
    options: "الخيارات",
    optional: "اختياري",
    yourInfo: "معلوماتك",
    firstName: "الاسم *",
    lastName: "النسب *",
    phone: "الهاتف *",
    email: "البريد الإلكتروني",
    cin: "البطاقة الوطنية",
    passport: "جواز السفر",
    license: "رقم الرخصة",
    licenseCountry: "بلد الرخصة",
    nationality: "الجنسية",
    city: "المدينة",
    address: "العنوان",
    message: "رسالة (اختياري)",
    messagePh: "تفاصيل أو طلبات خاصة…",
    cinPh: "رقم البطاقة الوطنية (المغرب)",
    passportPh: "رقم جواز السفر (أجنبي)",
    licensePh: "رقم رخصة السياقة",
    cityPh: "الدار البيضاء",
    addressPh: "الشارع، رقم…",
    confirm: "تأكيد الحجز",
    sending: "جارٍ إرسال الطلب…",
    unavailable: "غير متاح",
    unavailableMsg: "هذه السيارة محجوزة في هذه الفترة.",
    checkAvail: "جارٍ التحقق من التوفر…",
    duration: "المدة",
    vehicleHT: "السيارة (بدون ضريبة)",
    optionsHT: "الخيارات (بدون ضريبة)",
    tva: "الضريبة 20%",
    totalTTC: "المجموع شاملاً الضريبة",
    deposit: "الضمان التقديري",
    selecting: "اختر خياراتك",
    bookBtn: "احجز",
    errorDates: "يجب أن يكون تاريخ العودة بعد تاريخ الانطلاق.",
    searchBtn: "بحث",
    searching: "جارٍ البحث عن التوفر…",
    searchError: "فشل البحث. أعد المحاولة أو تواصل معنا.",
    retry: "إعادة المحاولة",
    resultsTitle: "سيارات متاحة",
    resultsEmptyTitle: "لا توجد سيارة متاحة في هذه الفترة",
    resultsEmptyDesc:
      "وسّع التواريخ أو غيّر مكان الاستلام. يمكنك أيضًا تصفح الأسطول بالكامل.",
    chooseVehicle: "اختر هذه السيارة",
    editSearch: "تعديل البحث",
    staleNotice: "تغيّرت معاييرك — أعد البحث للحصول على توفر محدّث.",
    priceForPeriod: "إجمالي الفترة",
    exclOptions: "بدون خيارات",
    oneWayNote: "الإعادة في مكان مختلف: رسوم الاتجاه الواحد تحتاج تأكيد الوكالة.",
    vehicle: "المركبة",
    depart: "الانطلاق",
    retour: "العودة",
    startHour: "وقت الانطلاق",
    endHour: "وقت العودة",
    returnDate: "العودة",
    pickupLocations: [
      "مطار محمد الخامس — الدار البيضاء",
      "مطار الرباط-سلا",
      "وسط الدار البيضاء",
      "وسط الرباط",
      "محطة القطار كازا-فواياجور",
      "محطة القطار الرباط",
    ],
    optionLabels: {
      gps: "GPS / ملاحة",
      baby_seat: "مقعد أطفال",
      additional_driver: "سائق إضافي",
      unlimited_km: "أميال غير محدودة",
      full_insurance: "تأمين شامل",
      airport_pickup: "استلام من المطار",
      roof_box: "صندوق سقف",
    },
    day: "يوم",
    days: "أيام",
    estimatedDeposit: "الضمان التقديري",
    returned: "(يُعاد عند الإرجاع)",
    discountBadge: "تم تطبيق خصم 10%",
    discountMissingDays: "بقي {n} يوم (أيام) فقط للاستفادة من خصم 10%",
    discountLine: "خصم الحجز الأول: -10%",
    wizard: {
      locations: "الأماكن",
      schedule: "التواريخ والأوقات",
      vehicle: "السيارة",
      options: "الإضافات",
      yourInfo: "معلوماتك",
      next: "التالي",
      back: "رجوع",
      step: "الخطوة",
      of: "من",
    },
  },
  vehicleDetail: {
    vehicleOf: "تفاصيل السيارة",
    about: "عن هذه السيارة",
    equip: "التجهيزات والراحة",
    equipList: ["تكييف", "وسائد هوائية", "نظام ABS", "بلوتوث", "مثبت سرعة", "مقود مساعد"],
    terms: "شروط التأجير",
    termsList: [
      "بطاقة وطنية أو جواز سفر + رخصة سياقة صالحة",
      "الحد الأدنى 21 سنة ورخصة منذ سنة",
      "ضمان تقديري (يُعاد عند الإرجاع)",
      "أميال حسب الصيغة (غالبًا غير محدودة)",
      "الضريبة 20% مشمولة في المجموع",
    ],
    bookThis: "احجز هذه السيارة",
    tarif: "السعر ابتداءً من",
    perDayHT: "/ يوم (بدون ضريبة) · ضريبة 20%",
    days3to6: "3 إلى 6 أيام",
    days7: "7 أيام فأكثر",
    fuel: "الوقود",
    transmission: "ناقل الحركة",
    seats: "المقاعد",
    doors: "الأبواب",
    year: "السنة",
    mileage: "الأميال",
  },
  confirmation: {
    title: "تم تسجيل طلبك!",
    lead: "تم إرسال طلب الحجز إلى فريقنا. سنتواصل معك قريبًا لتأكيده. احتفظ بهذا المرجع:",
    reference: "المرجع",
    summary: "الملخص",
    depart: "الانطلاق",
    retour: "العودة",
    pickup: "الاستلام",
    dropoff: "الإعادة",
    duration: "المدة",
    totalTTC: "المجموع شاملاً الضريبة",
    vehicle: "المركبة",
    tva: "الضريبة 20%",
    optionsHT: "الخيارات (بدون ضريبة)",
    totalHT: "المجموع (بدون ضريبة)",
    question: "لأي استفسار، اتصل بنا على",
    detailsUnavailable: "التفاصيل غير متوفرة. إذا أُنشئ هذا الطلب للتو، فحدّث الصفحة.",
    viewFleet: "عرض الأسطول",
    backHome: "العودة إلى الرئيسية",
  },
  signature: {
    title: "توقيع العقد",
    lead: "اطّلع على ملخص كرائك ثم وقّع العقد إلكترونيًا. لا حاجة لأي حساب أو تطبيق.",
    contractTitle: "عقد الكراء",
    signHere: "✍️ وقّع هنا بالإصبع أو القلم أو الفأرة",
    signBtn: "توقيع العقد",
    signing: "جارٍ الحفظ…",
    signed: "تم توقيع العقد ✓",
    signedDesc: "شكرًا! تم تسجيل توقيعك. يمكنك الآن إغلاق هذه الصفحة.",
    error: "حدث خطأ. أعد المحاولة.",
    invalid: "رابط التوقيع هذا غير صالح أو انتهت صلاحيته.",
    reference: "المرجع",
    vehicle: "السيارة",
    period: "الفترة",
    total: "المجموع شامل الضريبة",
    deposit: "الضمان",
    padTitle: "التوقيع",
    padEmpty: "لا يوجد توقيع",
    padSigned: "تم تسجيل التوقيع",
    padClear: "مسح",
    termsTitle: "شروط الكراء",
    termsText: "بتوقيعه، يقرّ المستأجر بأنه تسلّم السيارة في حالة جيدة، ويلتزم بإرجاعها في الموعد المحدد، ويقبل الشروط العامة لكراء AHMED-RED-CARS الخاضعة للقانون المغربي.",
    back: "رجوع",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { fr, ar };
