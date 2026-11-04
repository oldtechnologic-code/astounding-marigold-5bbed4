// ============================================================
// Dictionnaire de traductions FR / AR (bascule instantanée)
// Langues : fr (par défaut), ar (RTL)
// ============================================================

import { en } from "./messages-en";

export type Locale = "fr" | "ar" | "en";

export interface Dictionary {
  nav: {
    home: string;
    fleet: string;
    services: string;
    /** Lien vers la section B2B de la page d'accueil (ancre /#pro). */
    pro: string;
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
    /** Variante courte pour les cartes compactes : « dès » / « from ». */
    fromShort: string;
    jul: string;
    mad: string;
    readMore: string;
    home: string;
    company: string;
    categories: string[];
    a11yMenu: string;
    /** Nom accessible de la croix de fermeture (feuille du sélecteur de lieu). */
    close: string;
    a11yWhatsapp: string;
    /** Libellé court visible (pilule d'actions mobile) : Appeler / WhatsApp. */
    callLabel: string;
    whatsappLabel: string;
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
    /** Sous-titre court du diaporama du héros. */
    sliderSub: string;
    /** Visuel 03 du diaporama : « Coming soon » (nouvel arrivage). */
    /** Texte alternatif de la photographie du visuel 01 du héros. */
    mobileFirst: {
      location: string;
      from: string;
      perDay: string;
      noCard: string;
      whatsappLabel: string;
      trust: string[];
    };
    slide1Alt: string;
    /** Texte alternatif du visuel 02 : départ en famille en voiture rouge. */
    slide2Alt: string;
    /**
     * BADGES D'AVIS du héros (Google / Trustpilot). Les notes, volumes et
     * URL ne sont PAS ici : ils vivent dans `src/lib/reviews.ts`. Ici,
     * seulement les libellés. `{source}`, `{rating}` et `{count}` sont
     * remplacés au rendu.
     */
    reviews: {
      /** Nom accessible de la rangée. */
      label: string;
      /** Surtitre du panneau mobile d'avis (« Ils nous recommandent »). */
      recommendedBy: string;
      /** « {count} avis » — affiché en petit sous la note. */
      count: string;
      /** « Note {source} : {rating} sur 5 ». */
      ariaRating: string;
      /** « voir les avis » — fin du libellé accessible. */
      ariaSee: string;
    };
    comingSoon: {
      kicker: string;
      title: string;
      titleAccent: string;
      text: string;
      cta: string;
      /** Message prérempli du bouton WhatsApp « Être prévenu ». */
      whatsappMsg: string;
      alt: string;
    };
    slide3Mobile: {
      title1: string;
      title2: string;
      location: string;
      alt: string;
    };
    airportSlide: {
      title1: string;
      title2: string;
    };
    rentalSlide: {
      title1: string;
      title2: string;
    };
    /**
     * HERO CINÉMATIQUE DE L'ACCUEIL — textes propres à la scène BMW.
     * Ton : luxe éditorial, sobre, deux phrases courtes au titre.
     */
    cinema: {
      /** Première ligne du titre (ivoire, romain). */
      title1: string;
      /** Seconde ligne (or sourd, italique en latin). */
      title2: string;
      /** Sous-titre : une phrase, jamais plus. */
      subtitle: string;
      /** Bouton principal — mène à la flotte (`#flotte`). */
      cta: string;
      /** Étiquette « lieu » de la barre de réservation. */
      barLocation: string;
      /** Étiquette « dates » de la barre de réservation. */
      barDates: string;
      /** Valeur de dates quand rien n'est encore choisi. */
      chooseDates: string;
      /** Début du nom accessible de la barre (suivi du lieu et des dates). */
      barAria: string;
    };
    scrollCue: {
      label: string;
      ariaLabel: string;
    };
    /**
     * LES DEUX SCÈNES DU HÉROS — chaque photographie a SON texte.
     * Elles s'affichent exactement le même temps et se croisent en
     * fondu (hero-slides.tsx) :
     *   · [0] « corniche dorée »  → le voyage, la sérénité ;
     *   · [1] « famille »           → les voyages en famille.
     * `title` de la scène 0 est le H1 de la page d'accueil : il reste
     * dans le DOM en permanence (référencement). Le titre de la scène 1
     * est une accroche visuelle, pas un second H1.
     */
    slides: {
      eyebrow: string;
      title: string;
      titleAccent?: string;
      subtitle: string;
      trust: string[];
    }[];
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
    /** Barre fixe mobile (accueil) : prix d'appel affiché à côté du bouton. */
    stickyPrice: string;
    /** Intro to fleet-derived category links on the homepage. */
    categoriesEyebrow: string;
    categoriesTitle: string;
    categoriesDesc: string;
    /**
     * Carte de catégorie sans photographie : mention discrète sous le nom
     * (la catégorie existe, son visuel arrivera).
     */
    categoriesMediaHint: string;
    /** Nombre de véhicules d'une catégorie : {n} = effectif réel. */
    categoriesCount: string;
    /** Variante au singulier (le français et l'anglais distinguent 1 et 2). */
    categoriesCountOne: string;
    /** Surtitre du chapitre famille (au-dessus de « Votre voyage, notre passion. »). */
    vehiclesEyebrow: string;
    /** Section photo famille en route : eyebrow (au-dessus du titre). */
    vehiclesSectionEyebrow: string;
    /** Titre de la section photo : se termine par un point, rendu en rouge
     *  (`--nv-red`) — le seul rouge de la section. */
    vehiclesTitle: string;
    vehiclesSubtitle: string;
    familyJourneyTitle: string;
    familyJourneyHeading: string;
    familyFleetTitle: string;
    familyPhotoAlt: string;
    backSoonTitle: string;
    backSoonCount: string;
    backSoonEyebrow: string;
    backSoonText: string;
    backSoonExpectedReturn: string;
    familyJourneySubtitle: string;
    /** Sous-titre du chapitre véhicules : « Famille, affaires ou plaisir… »
     *  (sous le H2 « Votre voyage, notre passion. »). */
    journeyPickerSubtitle: string;
    /** Trois intentions de voyage, sous la photo du chapitre véhicules.
     *  Chaque carte mène au CATALOGUE filtré sur sa catégorie. */
    journeyCards: {
      family: { title: string; text: string };
      elegance: { title: string; text: string; desktopText?: string };
      sensations: { title: string; text: string };
    };
    /** Bouton doré « Voir les véhicules » → défilement vers #showroom. */
    journeyCta: string;
    vehiclesPhotoTitle: string;
    offerTitle: string;
    offerTerms: string;
    /** Pastille promo compacte « −10 % dès la 1ʳᵉ réservation · 7 jours min. »
     *  (remplace l'encadré doré de la section « Votre voyage »). */
    offerPill: string;
    /** Cadre de présentation de la flotte (photo des véhicules 2026). */
    fleetCardPerDay: string;
    fleetPhotoAlt: string;
    locations: string;
    guarantees: string;
    guaranteeItems: string[];
    scrollHint: string;
    allFleet: string;
    /** Clés propres à la section d'accueil « Notre sélection » (ex-« Notre flotte »). */
    fleet: {
      title: string;
      cta: string;
    };
    /** Carrousel « Notre flotte à la une » — flèches grand écran. */
    fleetPrev: string;
    fleetNext: string;
    /** Réassurance sous la ligne prix + « Réserver » du carrousel « Notre flotte ». */
    fleetReassurance: string;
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
   * ESPACE PRO — section B2B de la page d'accueil (ancre #pro).
   * Registre d'encre anthracite (rupture visuelle avec les sections
   * grand public) ; mêmes polices, mêmes icônes que le reste du site.
   *
   * PREUVE SOCIALE : `stats.companiesValue` est un PLACEHOLDER à
   * remplacer par le chiffre réel de l'agence (voir le commentaire
   * au bloc `pro` du dictionnaire FR). La valeur « flotte » est
   * calculée en direct depuis la base (nombre de véhicules réels).
   *
   * `benefits` est ordonné par force d'argument : la facturation
   * centralisée (tarifs TTC, loyers déductibles) d'abord — c'est
   * l'argument décisif pour les décideurs et les comptables.
   */
  pro: {
    eyebrow: string;
    /** Texte alternatif de la photo d'en-tête de la section Pro. */
    photoAlt: string;
    /** Libellé du bouton qui déplie la carte de devis Pro. */
    cta: string;
    /** Titre en trois morceaux : pré + accent + suite. */
    titlePre: string;
    titleAccent: string;
    titlePost: string;
    lede: string;
    /** Ligne de chiffres clés (preuve sociale B2B). */
    stats: {
      /** ⚠️ PLACEHOLDER — remplacer par le nombre réel d'entreprises clientes. */
      companiesValue: string;
      companiesLabel: string;
      /** La valeur est le compte réel de véhicules (calculé, pas traduit). */
      fleetLabel: string;
      responseValue: string;
      responseLabel: string;
      /** 3e chiffre clé (barème fiscal B2B) — valeur et légende. */
      deductibleValue: string;
      deductibleLabel: string;
    };
    benefits: { title: string; desc: string }[];
    /** Bloc de réassurance à gauche du formulaire. */
    reassurance: string[];
    formTitle: string;
    formDesc: string;
    form: {
      company: string;
      companyPh: string;
      contactName: string;
      contactNamePh: string;
      phone: string;
      phonePh: string;
      email: string;
      emailPh: string;
      fleetSize: string;
      /** Puces « véhicules souhaités » — `value` est traduit en NOMBRE
       *  (borne basse) avant l'envoi à l'API, qui n'accepte qu'un entier. */
      fleetSizes: { value: string; label: string }[];
      duration: string;
      /** Puces « durée estimée » — `value` est la clé ENVOYÉE à l'API
       *  (enum `short` | `1-3` | `3-12`, contrat serveur inchangé). */
      durations: { value: string; label: string }[];
      message: string;
      messagePh: string;
      /** Bouton du bloc repliable e-mail + message. */
      optionalToggle: string;
      /** Mention sous le bouton d'envoi. */
      requiredNote: string;
      /** Erreurs en ligne (validation côté client). */
      errorRequired: string;
      errorPhone: string;
      submit: string;
      sending: string;
      sent: string;
      sentDesc: string;
      error: string;
      orWhatsapp: string;
      /** Message pré-rempli du lien WhatsApp Pro. */
      whatsappMsg: string;
    };
    heroFigure: {
      value: string;
      sub: string;
      metaResponse: string;
      metaFleet: string;
    };
    roadmap: {
      title: string;
      badge?: string;
      desc: string;
    }[];
    quickForm: {
      companyLabel: string;
      phoneLabel: string;
      addDetail: string;
      needLabel: string;
      needPh: string;
    };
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
  travelAdvisor: {
    eyebrow: string;
    titleMain: string;
    titleAccent: string;
    desc: string;
    journeyLabel: string;
    journeySteps: string[];
    intents: {
      title: string;
      aria: string;
    }[];
    configEyebrow: string;
    configTitle: string;
    configDesc: string;
    groups: {
      voyage: {
        label: string;
        short: string;
        options: Record<string, string>;
      };
      personnes: {
        label: string;
        short: string;
        options: Record<string, string>;
      };
      priorite: {
        label: string;
        short: string;
        options: Record<string, string>;
      };
    };
    criteriaKicker: string;
    /** Pilule noire de la carte repliable, avant tout choix touché. */
    findCar: string;
    /** Action secondaire de la carte repliable (ouvre les trois questions). */
    modify: string;
    cta: string;
    resultsLabel: string;
    fuelLabels: Record<string, string>;
    seatsLabel: string;
    recommendationFlag: string;
    /** Message WhatsApp prérempli (marque/modèle + critères choisis). */
    advisorWhatsapp: string;
    advisorWhatsappLabel: string;
    advisorWhatsappAria: string;
    alsoAvailable: string;
    perDay: string;
    viewAllFleet: string;
    seeVehicle: string;
    brandsShortNote: string;
    advisorRows: {
      id: "arrival" | "discover" | "escapade" | "roadtrip";
      title: string;
      carType: string;
      criteria: [string, string, string];
    }[];
  };
  /** Section « Showroom » (accueil, entre « Nos véhicules » et « Réservez
   *  en 3 étapes ») : roue de panneaux 3D des véhicules disponibles. */
  showroom: {
    eyebrow: string;
    title: string;
    subtitle: string;
    /** Libellé accessible de la roue (role="group"). */
    wheelLabel: string;
    pause: string;
    play: string;
  };
  /** Section « Voiture du mois » (accueil, juste sous « Notre flotte »).
   *  La voiture elle-même (nom, prix, photos) vit dans lib/car-of-month.ts. */
  carOfMonth: {
    eyebrow: string;
    /** Sous-titre de la section (même en-tête que « Notre flotte »). */
    subtitle: string;
    /** Instruction describing the exterior/interior image comparison. */
    tagline: string;
    hint: string;
    exterior: string;
    interior: string;
    /** Libellé accessible du curseur extérieur / intérieur (role="slider"). */
    sliderLabel: string;
    exteriorAlt: string;
    interiorAlt: string;
    /** Libellés courts des 4 caractéristiques affichées sous le slider. */
    specs: {
      seats: string;
      gearbox: string;
      fuel: string;
      luggage: string;
    };
    /** Pastille de disponibilité, près du prix. */
    availableNow: string;
    /** Message WhatsApp pré-rempli ; {car} = nom de la voiture du mois. */
    whatsappMsg: string;
    /** Complément du message quand des dates sont choisies ; {from} / {to} = dates. */
    whatsappDates: string;
  };
  /**
   * Section « Réservez en 3 étapes » (accueil) — STEPPER HORIZONTAL
   * INTERACTIF (référence HorizonX, inversée sur fond blanc).
   *
   * `steps` reste la source unique du contenu : TROIS étapes, un titre
   * et une courte description chacune (le titre et la description de la
   * section, `title` / `desc`, ne bougent pas). `stepper` porte tout ce
   * que l'interaction ajoute : les deux boutons de navigation
   * (« Précédent » discret / « Continuer » en pilule d'encre, qui
   * devient « Terminer » sur la dernière étape et ramène à l'étape 1)
   * et les textes accessibles (nom de la liste, nom d'une étape,
   * annonce `aria-live` de la zone de texte).
   */
  process: {
    eyebrow: string;
    title: string;
    desc: string;
    steps: { title: string; desc: string }[];
    stepper: {
      /** Bouton de gauche — masqué à l'étape 1. */
      previous: string;
      /** Bouton de droite — pilule pleine, étapes 1 et 2. */
      next: string;
      /** Même bouton, dernière étape : revient à l'étape 1. */
      finish: string;
      /** Nom accessible du `<ol>` du rail. */
      listLabel: string;
      /** Nom accessible d'une puce : {n} = numéro, {title} = titre de l'étape. */
      stepLabel: string;
      /** Annonce `aria-live` : {n} = étape, {total} = nombre d'étapes. */
      live: string;
    };
  };
  /**
   * Section « Atouts » (accueil, juste après « Réservez en 3 étapes ») :
   * trois cartes-liens — photo de flotte, carte rouge réservation, carte
   * blanche assistance WhatsApp. Chaque affirmation (300 MAD/jour, sans
   * carte de crédit, annulation 24 h, WhatsApp 7j/7) est déjà présente
   * ailleurs sur le site (héros, bande de réassurance).
   */
  atouts: {
    title: string;
    subtitle: string;
    cardFleet: { text: string; aria: string; imgAlt: string };
    cardBooking: { title: string; text: string; aria: string };
    cardWhatsapp: { title: string; text: string; aria: string };
    livingContract: {
      headerTitle: string;
      headerNumber: string;
      stepperLabel: string;
      articles: {
        art1: { code: string; title: string; desc: string };
        art2: { code: string; title: string; desc: string };
        art3: { code: string; title: string; desc: string };
        art4: { code: string; title: string; desc: string };
      };
      footerSigned: string;
      stampLine1: string;
      stampLine2: string;
      sample: {
        title: string;
        fictionalBadge: string;
        signedBadge: string;
        fields: {
          renter: { label: string; value: string };
          vehicle: { label: string; value: string };
          dates: { label: string; value: string };
          total: { label: string; value: string };
        };
      };
    };
    brands: { label: string; note: string };
  };
  /**
   * DEUX SECTIONS MOBILES UNIQUEMENT (`sm:hidden`) — le bureau reste
   * porté par `advantages` et `process`. Titres XXL sur fond blanc,
   * registre éditorial : d'abord la PROMESSE (« Plus qu'une location »,
   * trois blocs numérotés 01–03), puis le PARCOURS (« Roulez en
   * 3 étapes », trois cartes à pastille rouge).
   */
  reassurance: {
    label: string;
    items: string[];
  };
  moreThanARental: {
    title: string;
    items: { title: string; desc: string }[];
  };
  ride3Steps: {
    title: string;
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
    /** Étiquette de section calculée : « {n} véhicules · dès {prix} MAD / jour ». */
    summary: string;
    title: string;
    desc: string;
    filters: string;
    reset: string;
    category: string;
    all: string;
    allCategories: string;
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
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortNewest: string;
    /**
     * Libellés COURTS affichés par les deux boutons de filtre de
     * l'étape « Véhicules disponibles » (réservation) — le menu
     * déroulant, lui, garde les libellés complets ci-dessus.
     */
    filterShort: {
      categories: string;
      priceAsc: string;
      priceDesc: string;
      newest: string;
    };
    results: string;
    /** Compteur de la page flotte — « {n} véhicules » / « {n} véhicule ». */
    countMany: string;
    countOne: string;
    /** Action de la tuile véhicule (aria-label). */
    seeVehicle: string;
    /** Note sous la grille : photos de modèle, jamais le parc réel. */
    photoNote: string;
    /** Interrupteur d'affichage : liste compacte ou grille 2 colonnes. */
    viewMode: string;
    viewList: string;
    viewGrid: string;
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
    editShort: string;
    cardTotalTTC: string;
    vehicleCount: {
      zero: string;
      one: string;
      two: string;
      few: string;
      many: string;
      other: string;
    };
    durationDays: {
      zero: string;
      one: string;
      two: string;
      few: string;
      many: string;
      other: string;
    };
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
    /** SÉLECTEUR DE LIEU — présentation seule (la valeur envoyée reste
     *  `pickupLocations[index]`). Les deux tableaux sont alignés sur
     *  `pickupLocations` : `cities[i]` = ville du lieu i, `short[i]` = nom
     *  court affiché dans la feuille / le menu. */
    locationPicker: {
      cities: string[];
      short: string[];
      popularHeading: string;
      popularLabels: [string, string, string, string, string];
      searchPlaceholder: string;
      clearSearch: string;
      noResults: string;
    };
    optionLabels: Record<string, string>;
    day: string;
    days: string;
    estimatedDeposit: string;
    discountBadge: string;
    discountMissingDays: string;
    discountLine: string;
    /** Assistant de réservation : étapes et navigation. */
    onboarding: {
      titles: [string, string, string];
      subtitles: [string, string, string];
      sameLocation: string;
      duration: string;
      durations: [string, string, string, string];
      filters: [string, string, string, string];
      date: string;
      time: string;
      datePlaceholder: string;
      chooseDates: string;
      tripAndTimes: string;
      search: string;
      searchNote: string;
      reassurance: [string, string];
      confirmed: string;
      errors: Record<string, string>;
      /** Commutateur « type de trajet » — UI dérivée de pickup/dropoff, aucun champ envoyé. */
      tripSwitchLabel: string;
      tripSwitchSame: string;
      tripSwitchOneWay: string;
      /** aria-label du bouton d'inversion prise en charge ↔ restitution. */
      swapLocations: string;
      editDatesLocations: string;
      backToStep: string;
    };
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
    terms: string;
    termsList: string[];
    bookThis: string;
    tarif: string;
    discountFrom7: string;
    vatIncluded: string;
    fuel: string;
    transmission: string;
    seats: string;
    doors: string;
    year: string;
    mileage: string;
    /** Aucune photo enregistrée pour ce véhicule. */
    photoPending: string;
    /** Alt de repli d'une photo : « Peugeot 208, vue 2 ». */
    photoAlt: string;
    /** Panneau de dates : intitulé du bloc. */
    yourDates: string;
    /** « {n} jours » */
    forDays: string;
    total: string;
    /** Ligne sous le prix unitaire : le total dépend des dates choisies. */
    totalHint: string;
    similar: string;
    whatsapp: string;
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
    question: string;
    detailsUnavailable: string;
    viewFleet: string;
    backHome: string;
    /** Nouveau parcours — confirmation après envoi */
    whatsappContact?: string;
    totalToPayOnSite?: string;
    backToFleet?: string;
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
  /** Page « Mentions légales » (/mentions-legales) — FR/AR.
   *  AUCUNE donnée juridique n'est inventée : les informations non
   *  confirmées portent le libellé `placeholder` ([À compléter]). */
  legal: {
    eyebrow: string;
    title: string;
    desc: string;
    breadcrumbA11y: string;
    placeholder: string;
    country: string;
    editorTitle: string;
    editorDesc: string;
    fRaisonSociale: string;
    fNomCommercial: string;
    fFormeJuridique: string;
    fAdresseSiege: string;
    fVille: string;
    fPays: string;
    fTelephone: string;
    fEmail: string;
    fIf: string;
    fIce: string;
    fRc: string;
    fCnss: string;
    activityTitle: string;
    activityText: string;
    directorTitle: string;
    directorNameLabel: string;
    hostingTitle: string;
    hostingDesc: string;
    fHost: string;
    fHostAddress: string;
    fHostSite: string;
    ipTitle: string;
    ipText: string;
    dataTitle: string;
    dataText: string;
    dataPurposes: string[];
    dataOutro: string;
    privacyLabel: string;
    privacySoon: string;
    cookiesTitle: string;
    cookiesText: string;
    liabilityTitle: string;
    liabilityText1: string;
    liabilityText2: string;
    contactTitle: string;
    contactQuestion: string;
    contactText: string;
    contactCta: string;
  };
  // ------------------------------------------------------------
  // Textes auparavant écrits en dur dans les composants (déplacés ici).
  // Variables entre accolades : {n}, {total}, {phone}, {label}, {name},
  // {category}, {price}.
  // ------------------------------------------------------------
  /** Pied de page — quatre colonnes de liens, deux boutons, une signature. */
  footer: {
    /** aria-label du bloc de navigation du pied de page. */
    navAria: string;
    navTitle: string;
    servicesTitle: string;
    informationTitle: string;
    citiesTitle: string;
    legalTitle: string;
    serviceAirport: string;
    serviceAssistance: string;
    serviceConcierge: string;
    /** Seule ville traduite : Casablanca / Rabat sont des noms propres. */
    cityAirports: string;
    legalNotice: string;
    legalPrivacy: string;
    legalCookies: string;
    /** Bouton plein (vers la réservation) et bouton contour (WhatsApp). */
    bookCta: string;
    whatsappCta: string;
  };
  /** Accessibilité (aria-label, alt, placeholder) et petits libellés. */
  a11y: {
    carousel: string;
    slide: string;
    slideN: string;
    heroImages: string;
    heroImageN: string;
    mainNav: string;
    closeMenu: string;
    callAgency: string;
    callNumber: string;
    removeFilter: string;
    vehicleN: string;
    /** « Véhicule {n} sur {total} » — annonce de la progression du carrousel. */
    vehicleNOf: string;
    specs: string;
    vehicleAlt: string;
    logoAlt: string;
    reservationHeroAlt: string;
    datePlaceholder: string;
    /** Galerie de la fiche véhicule. */
    gallery: string;
    galleryOpen: string;
    galleryClose: string;
    galleryPrev: string;
    galleryNext: string;
  };
  /** Carrousel d'avis. */
  testimonialsUi: {
    region: string;
    choose: string;
    itemN: string;
    prev: string;
    next: string;
    stars: string;
    source: string;
    verified: string;
    quoteOpen: string;
    quoteClose: string;
  };
  /** Accueil : note, sélection Peugeot, horaires. */
  homeExtra: {
    ratingAria: string;
    ratingCount: string;
    fromPricePerDay: string;
    hoursValue: string;
  };
  /** Formulaire de réservation détaillé (/reservation/[slug]). */
  bookingForm: {
    stepLocations: string;
    pickupRequired: string;
    dropoffRequired: string;
    stepDates: string;
    liveAvailability: string;
    startDateShort: string;
    startTimeShort: string;
    endDateShort: string;
    endTimeShort: string;
    chosenVehicle: string;
    yourChoice: string;
    dailyRate: string;
    dayShort: string;
    requiredFields: string;
    identity: string;
    contactGroup: string;
    email: string;
    emailPh: string;
    /** Valeurs pré-remplies (modifiables) : pays du permis et nationalité. */
    defaultLicenseCountry: string;
    defaultNationality: string;
    documents: string;
    secondDriverTitle: string;
    secondDriverToggle: string;
    secondDriverFree: string;
    secondDriverIdNumber: string;
    secondDriverIdNumberPh: string;
    secondDriverSummaryLabel: string;
    secondDriverErrors: Record<string, string>;
    message: string;
    finalConfirmation: string;
    finalCheck: string;
    pickupShort: string;
    returnShort: string;
    securePayment: string;
    formNav: string;
    selected: string;
    priceSummary: string;
    dailyRateTTC: string;
    deposit: string;
    noHiddenFees: string;
    finalSummary: string;
    pickupLabel: string;
    returnLabel: string;
    vehicleLabel: string;
    guarantees: string[];
    customerErrors: Record<string, string>;
    errors: { firstName: string; lastName: string; phone: string; timeOrder: string };
    optionDescriptions: Record<string, string>;
    /** Nouveau parcours 3 étapes (mobile-first) */
    changeVehicle?: string;
    miniSummaryDuration?: string;
    miniSummaryPrice?: string;
    totalPayOnPickup?: string;
    depositDetailed?: string;
    noOnlinePayment?: string;
    savingsLabel?: string;
    discountProgressSingular?: string;
    discountProgressPlural?: string;
    discountApplied?: string;
    vatIncluded?: string;
    discountLine?: string;
    durationLabel?: string;
    economyLabel?: string;
    whatsappContact?: string;
    reservationRecorded?: string;
    reservationRecordedLead?: string;
  };
  /** Erreurs réseau / serveur affichées dans les formulaires (FR : message du serveur inchangé). */
  errors: {
    network: string;
    generic: string;
    send: string;
    tooManyRequests: string;
    invalidRequest: string;
    serviceUnavailable: string;
    notFound: string;
    blacklisted: string;
  };
  /** Page 404. */
  notFound: { kicker: string; title: string; text: string; home: string; fleet: string };
  /** Page de signature : états d'erreur + libellé TVA. */
  signaturePage: {
    tooManyTitle: string;
    tooManyText: string;
    unavailableTitle: string;
    unavailableText: string;
    invalidTitle: string;
    invalidText: string;
    contactAgency: string;
  };
  /** Données de la base (catégories, couleurs) : libellé affiché par langue, repli sur la valeur d'origine. */
  vehicleData: { categories: Record<string, string>; colors: Record<string, string> };
  /** Référencement : titres, descriptions et mots-clés par page (balises title, meta, Open Graph). */
  seo: {
    siteTitleSuffix: string;
    siteDescription: string;
    ogDescription: string;
    keywords: string[];
    about: { title: string; description: string };
    contact: { title: string; description: string };
    faq: { title: string; description: string };
    legal: { title: string; description: string };
    services: { title: string; description: string };
    fleet: { title: string; description: string };
    vehicle: { title: string; description: string; fallbackTitle: string; jsonLdDescription: string };
    reservation: { title: string; description: string; fallbackTitle: string };
    confirmation: { title: string; description: string };
    signature: { title: string; description: string };
  };
  /**
   * En-tête, menu plein écran et pied de page — le « chrome » du site.
   * Regroupé ici pour que les trois langues soient ajoutées d'un seul geste.
   */
  chrome: {
    menu: string;
    close: string;
    navLabel: string;
    language: string;
    languageNames: Record<Locale, string>;
    call: string;
    whatsapp: string;
    book: string;
    contactUs: string;
    brandFallback: string;
    nav: {
      fleet: string;
      pricing: string;
      services: string;
      agency: string;
      contact: string;
      chauffeur: string;
      airport: string;
      pro: string;
    };
    footer: { explore: string; agency: string; legal: string; tagline: string; ice: string };
    /** Rangée d'outils sous le hero : quatre actions utiles. */
    tools: {
      label: string;
      book: string;
      bookMeta: string;
      whatsapp: string;
      whatsappMeta: string;
      call: string;
      callMeta: string;
      agency: string;
      agencyMeta: string;
    };
    /** Sélection éditoriale des véhicules. */
    selection: {
      label: string;
      title: string;
      desc: string;
      cta: string;
      note: string;
      moreLabel: string;
      moreCount: string;
      moreCta: string;
    };
    /** Pourquoi nous : une photo, trois faits vérifiables. */
    why: {
      label: string;
      title: string;
      photoAlt: string;
      photoCaption: string;
      facts: { title: string; desc: string }[];
    };
    /** Parcours de réservation (réutilise `process.steps`). */
    steps: { label: string; title: string; desc: string; cta: string; ctaFrom: string };
    reviews: { label: string; title: string };
    /** Agence : coordonnées réelles et carte. */
    agency: {
      label: string;
      title: string;
      desc: string;
      address: string;
      phone: string;
      email: string;
      delivery: string;
      contactCta: string;
      openMap: string;
      /** Intitulé de la ligne d'horaires (contact). */
      hoursLabel: string;
    };
  };
  /** Page « Tarifs et conditions » — ne cite que des règles réellement appliquées. */
  pricing: {
    eyebrow: string;
    title: string;
    intro: string;
    tableTitle: string;
    colCategory: string;
    colDay: string;
    colWeek: string;
    perDay: string;
    discount: string;
    taxNote: string;
    conditionsTitle: string;
    conditions: { title: string; text: string }[];
    note: string;
    cta: string;
    ctaWhatsapp: string;
  };
}

export const fr: Dictionary = {
  nav: {
    home: "Accueil",
    fleet: "Nos véhicules",
    services: "Services",
    pro: "Pro / Entreprises",
    about: "À propos",
    contact: "Contact",
    book: "Réserver",
    tagline: "Location de voiture premium · Maroc",
  },
  chrome: {
    menu: "Menu",
    close: "Fermer",
    navLabel: "Navigation principale",
    language: "Langue",
    languageNames: { fr: "Français", ar: "العربية", en: "English" },
    call: "Appeler",
    whatsapp: "WhatsApp",
    book: "Réserver",
    contactUs: "Nous joindre",
    brandFallback: "Ahmed Red Cars",
    nav: {
      fleet: "Flotte",
      pricing: "Tarifs",
      services: "Services",
      agency: "Agence",
      contact: "Contact",
      chauffeur: "Location avec chauffeur",
      airport: "Aéroport",
      pro: "Entreprises",
    },
    footer: {
      explore: "Explorer",
      agency: "Agence",
      legal: "Informations légales",
      tagline:
        "Location de voitures à Rabat et Salé. Citadines, SUV et véhicules premium, livrés à l’aéroport, à la gare ou à votre hôtel.",
      ice: "ICE",
    },
    tools: {
      label: "Actions rapides",
      book: "Réserver",
      bookMeta: "Choisir un véhicule",
      whatsapp: "WhatsApp",
      whatsappMeta: "Une question, une réponse",
      call: "Appeler",
      callMeta: "Du lundi au dimanche",
      agency: "Notre agence",
      agencyMeta: "Rabat · Salé",
    },
    selection: {
      label: "La sélection",
      title: "Quelques voitures, choisies.",
      desc:
        "Une voiture par catégorie, celle que nous conseillons le plus souvent. Le tarif affiché est le tarif journalier TTC.",
      cta: "Voir toute la flotte",
      note:
        "Photos non contractuelles : elles présentent le modèle, pas nécessairement le véhicule mis à disposition.",
      moreLabel: "Le reste de la flotte",
      moreCount: "{n} autres véhicules",
      moreCta: "Voir toute la flotte",
    },
    why: {
      label: "Pourquoi nous",
      title: "Ce qui compte, une fois sur la route.",
      photoAlt: "Quatre voitures de la flotte alignées au coucher du soleil, au-dessus de Rabat",
      photoCaption: "Une partie de la flotte, à Rabat.",
      facts: [
        {
          title: "Prix TTC annoncé",
          desc: "Le total est calculé sur vos dates, TVA 20 % incluse, avant la confirmation. Aucun frais ajouté au comptoir.",
        },
        {
          title: "Sans carte de crédit",
          desc: "La réservation se fait en ligne sans carte bancaire. La caution est réglée à la remise des clés.",
        },
        {
          title: "Livré où vous êtes",
          desc: "Aéroport Rabat-Salé, gares, hôtel ou domicile à Rabat et Salé. Casablanca sur demande.",
        },
      ],
    },
    steps: {
      label: "Réserver",
      title: "Trois étapes, aucune surprise.",
      desc: "Les lieux et les dates, le véhicule et son tarif, puis vos informations. Le total reste visible jusqu’à la confirmation.",
      cta: "Voir les véhicules",
      ctaFrom: "Dès {price} par jour — voir les véhicules",
    },
    reviews: {
      label: "Avis",
      title: "Ce qu’en disent les clients.",
    },
    agency: {
      label: "Agence",
      title: "Rabat, à votre écoute.",
      desc: "Nous répondons sur WhatsApp et au téléphone, avant comme pendant la location.",
      address: "Adresse",
      phone: "Téléphone",
      email: "E-mail",
      delivery: "Livraison",
      contactCta: "Nous contacter",
      openMap: "Ouvrir dans Google Maps",
      hoursLabel: "Horaires",
    },
  },
  pricing: {
    eyebrow: "Tarifs",
    title: "Tarifs et conditions",
    intro:
      "Le prix affiché est le prix payé : TTC, TVA 20 % incluse, sans frais cachés. Le total est calculé sur vos dates avant la confirmation.",
    tableTitle: "Tarif journalier par catégorie",
    colCategory: "Catégorie",
    colDay: "Tarif journalier TTC",
    colWeek: "Dès 7 jours",
    perDay: "par jour",
    discount: "−10 %",
    taxNote: "TVA 20 % incluse",
    conditionsTitle: "Conditions de location",
    conditions: [
      {
        title: "Documents demandés",
        text: "Marocains : CIN et permis de conduire valides. Étrangers : passeport et permis international, ou permis étranger valide.",
      },
      {
        title: "Âge minimum",
        text: "21 ans, avec au moins un an de permis. Deux ans de permis pour les SUV.",
      },
      {
        title: "Caution",
        text: "Demandée selon la catégorie du véhicule et réglée à la remise des clés, en espèces ou par virement. Aucune carte de crédit n’est exigée pour réserver.",
      },
      {
        title: "Kilométrage",
        text: "Illimité sur la plupart des véhicules. Les exceptions sont indiquées sur la fiche du véhicule.",
      },
      {
        title: "Annulation",
        text: "Gratuite jusqu’à 24 heures avant la prise en charge. Au-delà, des frais peuvent s’appliquer.",
      },
      {
        title: "Livraison",
        text: "Aéroport Rabat-Salé, gares, hôtel ou domicile à Rabat et Salé. Casablanca sur demande.",
      },
    ],
    note:
      "Photos non contractuelles : les visuels présentent la catégorie de véhicule, pas nécessairement le modèle exact mis à disposition.",
    cta: "Réserver un véhicule",
    ctaWhatsapp: "Poser une question sur WhatsApp",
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
    perDay: "/ jour TTC",
    from: "À partir de",
    fromShort: "dès",
    jul: "/j",
    mad: "MAD",
    readMore: "En savoir plus",
    home: "Accueil",
    company: "Entreprise",
    categories: ["CITADINE", "BERLINE", "SUV", "PREMIUM", "UTILITAIRE"],
    a11yMenu: "Menu",
    close: "Fermer",
    a11yWhatsapp: "Contacter sur WhatsApp",
    callLabel: "Appeler",
    whatsappLabel: "WhatsApp",
    a11yLangue: "Langue",
    whatsappMsg: "Bonjour Ahmed Red Cars, je souhaite des informations sur une location de voiture.",
    fleetPreviewTitle: "Nos véhicules disponibles",
    fleetPreviewDesc: "Choisissez le véhicule qui vous convient.",
    noVehicle: "Aucun véhicule disponible pour le moment.",
  },
  hero: {
    eyebrow: "Ahmed Red Cars · Location de voitures",
    title1: "Prenez le volant.",
    title2: "Nous nous occupons du reste.",
    subtitle: "Louez simplement. Conduisez sereinement.",
    ctaPrimary: "Réserver",
    ctaSecondary: "Voir la flotte",
    tagline: "La route, c'est nous.",
    brandName: "Ahmed Red Cars",
    geo: "",
    live: "Disponibilité vérifiée pour les dates sélectionnées",
    sliderSub: "Consultez la flotte et les tarifs calculés selon vos dates.",
    mobileFirst: {
      location: "Rabat-Salé · Livraison aéroport", from: "Dès", perDay: "/ jour",
      noCard: "Sans carte de crédit", whatsappLabel: "Écrire sur WhatsApp",
      trust: ["Annulation gratuite 24 h", "WhatsApp 7j/7", "Prix TTC"],
    },
    slide1Alt: "SUV gris sur la corniche de Rabat au coucher du soleil",
    slide2Alt: "Une famille charge ses bagages dans une voiture rouge au bord de la mer, au coucher du soleil",
    reviews: {
      label: "Avis clients",
      recommendedBy: "Ils nous recommandent",
      count: "{count} avis",
      ariaRating: "Note {source} : {rating} sur 5",
      ariaSee: "voir les avis",
    },
    comingSoon: {
      kicker: "Nouveauté · Hiver 2026",
      title: "Bientôt",
      titleAccent: "Dans notre flotte.",
      text: "Nouveaux véhicules en approche. Soyez les premiers informés.",
      cta: "Être prévenu",
      whatsappMsg: "Bonjour, je souhaite être informé des prochains arrivages de véhicules.",
      alt: "Nouveau SUV bientôt disponible dans la flotte Ahmed Red Cars",
    },
    slide3Mobile: {
      title1: "DÉCOUVREZ LE MAROC.",
      title2: "PRENEZ LA ROUTE.",
      location: "Rabat-Salé · Casablanca · Livraison aéroport",
      alt: "Range Rover noir vu du ciel, filant dans les dunes du désert marocain dans un nuage de sable",
    },
    airportSlide: {
      title1: "ATTERRISSEZ.",
      title2: "PRENEZ LES CLÉS.",
    },
    rentalSlide: {
      title1: "LOUEZ SIMPLEMENT.",
      title2: "CONDUISEZ SEREINEMENT.",
    },
    cinema: {
      title1: "L’élégance de choisir.",
      title2: "Le plaisir de conduire.",
      subtitle:
        "Citadines, SUV et véhicules premium\u00a0: trouvez la voiture qui correspond à votre trajet.",
      cta: "Découvrir nos véhicules",
      barLocation: "Prise en charge",
      barDates: "Dates",
      chooseDates: "Choisir vos dates",
      barAria: "Ouvrir la réservation",
    },
    scrollCue: {
      label: "Découvrir",
      ariaLabel: "Découvrir — défiler vers la section suivante",
    },
    // ------------------------------------------------------------
    // SCÈNE 01 — « corniche dorée » : LE VOYAGE, LA SÉRÉNITÉ.
    // SCÈNE 02 — « famille » : LES VOYAGES EN FAMILLE (photo client).
    // Le visuel 02 reprend les informations tarifaires et les actions
    // existantes de `mobileFirst` ; aucune promesse additionnelle n'est faite.
    // ------------------------------------------------------------
    slides: [
      {
        eyebrow: "Location de voiture · Rabat-Salé",
        title: "Votre voyage commence ici.",
        subtitle:
          "Réservez en deux minutes, récupérez vos clés à l'aéroport, à la gare ou devant votre hôtel. Dès 300 MAD / jour.",
        trust: ["Sans carte de crédit", "Annulation gratuite jusqu'à 24 h", "Assistance 24/7", "Livraison aéroport & hôtel"],
      },
      {
        eyebrow: "Voyages en famille · Rabat-Salé",
        title: "Voyagez en famille.",
        titleAccent: "Sans souci.",
        subtitle: "Dès 300 MAD / jour · Sans carte de crédit.",
        trust: ["Sans carte de crédit", "Livraison aéroport"],
      },
    ],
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
      premiumUnit: "MAD / jour TTC",
      premiumVehicles: [
        { name: "Mercedes Classe C", price: "900", img: "/veh-mercedes-classe-c.jpg" },
        { name: "BMW Série 5", price: "1100", img: "/veh-bmw-serie-5.jpg" },
      ],
    },
  },
  home: {
    available: "Disponibles",
    stickyPrice: "",
    categoriesEyebrow: "La flotte",
    categoriesTitle: "Parcourir par catégorie",
    categoriesDesc: "Les catégories affichées sont celles représentées dans la flotte de l’agence.",
    categoriesMediaHint: "Visuel à venir",
    categoriesCount: "{n} véhicules",
    categoriesCountOne: "{n} véhicule",
    vehiclesEyebrow: "Nos véhicules",
    vehiclesSectionEyebrow: "Votre tranquillité",
    familyPhotoAlt: "Une famille avec deux enfants en voiture sur une route de montagne",
    familyJourneyHeading: "Votre voyage, notre passion.",
    familyFleetTitle: "La route est plus belle en famille.",
    backSoonTitle: "Bientôt de retour",
    backSoonCount: "{count} véhicules",
    backSoonEyebrow: "{count} VÉHICULES · BIENTÔT DISPONIBLES",
    backSoonText: "En location ou en entretien, de retour très bientôt.",
    backSoonExpectedReturn: "Retour prévu : {date}",
    familyJourneyTitle: "La route est plus belle en famille.",
    familyJourneySubtitle: "Votre voiture est prête. Il ne manque que vous.",
    journeyPickerSubtitle: "Famille, affaires ou plaisir : choisissez la voiture qui correspond à votre route.",
    journeyCards: {
      family: { title: "En famille", text: "SUV spacieux et confortables pour les longs trajets." },
      elegance: {
        title: "Élégance",
        text: "Une allure raffinée pour vos déplacements professionnels.",
        desktopText: "Berline raffinée pour vos déplacements professionnels.",
      },
      sensations: { title: "Sensations", text: "Performance et caractère au volant." },
    },
    journeyCta: "Voir les véhicules",
    vehiclesTitle: "Chaque trajet mérite un sourire\u202F.",
    vehiclesSubtitle: "Des véhicules modernes pour tous vos déplacements.",
    vehiclesPhotoTitle: "Notre flotte",
    offerTitle: "-10 % dès 7 jours.",
    offerTerms: "Dès 7 jours de location · Offre valable sur notre site.",
    offerPill: "−10 % dès 7 jours",
    fleetCardPerDay: "/ jour",
    fleetPhotoAlt: "La flotte Ahmed Red Cars — Opel Corsa, Peugeot, Seat et Volkswagen T-Roc 2026",
    locations: "Lieux de prise en charge",
    guarantees: "Garanties",
    guaranteeItems: [
      "Prix TTC clairs, TVA 20 % incluse",
      "Annulation gratuite jusqu'à 24 h",
      "Assistance routière",
    ],
    scrollHint: "Faites défiler pour explorer",
    allFleet: "Voir toute la flotte",
    fleet: {
      title: "Notre sélection",
      cta: "Découvrir nos véhicules",
    },
    fleetPrev: "Véhicule précédent",
    fleetNext: "Véhicule suivant",
    fleetReassurance: "Annulation gratuite jusqu'à 24 h · Sans carte de crédit",
  },
  stats: {
    vehicles: "Véhicules récents",
    categories: "Catégories",
    tva: "TVA incluse",
    support: "Assistance client",
  },
  advantages: {
    eyebrow: "Fonctionnalités",
    title: "Des repères concrets avant votre demande",
    desc: "Parcourez la flotte, recherchez selon vos dates et transmettez une demande en ligne.",
    items: [
      { title: "Flotte publiée par l’agence", desc: "Les fiches affichent les véhicules et les caractéristiques renseignés dans le système de l’agence." },
      { title: "Tarif calculé pour la période", desc: "Le montant est calculé selon le véhicule choisi et la durée de location." },
      { title: "Disponibilité contrôlée", desc: "Le système vérifie le véhicule et les dates demandées avant d’enregistrer une réservation." },
      { title: "Demande en ligne", desc: "Le formulaire transmet les informations saisies au système de réservation." },
    ],
  },
  services: {
    eyebrow: "Services et demandes",
    title: "Parcourir, rechercher et envoyer une demande",
    desc: "Les fonctionnalités disponibles sur le site, sans engagement sur les conditions de location non affichées.",
    items: [
      { title: "Consulter la flotte", desc: "Parcourez les véhicules et leurs caractéristiques publiés par l’agence." },
      { title: "Rechercher selon les dates", desc: "Choisissez une période pour rechercher les véhicules correspondant aux critères saisis." },
      { title: "Vérifier la disponibilité", desc: "La disponibilité est contrôlée pour le véhicule et la période sélectionnés." },
      { title: "Calculer le tarif", desc: "Le calcul applique une réduction de 10 % aux locations de sept jours ou plus." },
      { title: "Envoyer une demande de réservation", desc: "Le système vérifie les dates, la disponibilité et le montant avant l’enregistrement." },
      { title: "Demander un devis professionnel", desc: "Le formulaire professionnel transmet une demande de devis à l’agence." },
    ],
  },
  pro: {
    eyebrow: "ESPACE PROFESSIONNEL",
    photoAlt: "Intérieur de véhicule",
    cta: "Envoyer une demande",
    titlePre: "Une demande",
    titleAccent: "professionnelle",
    titlePost: "de location",
    lede: "Décrivez le besoin de votre entreprise via le formulaire de demande.",
    // ⚠️ PREUVE SOCIALE — `companiesValue` est un PLACEHOLDER :
    // remplacer par le nombre réel d'entreprises clientes de l'agence.
    // Le nombre de véhicules, lui, est calculé en direct depuis la base.
    stats: {
      companiesValue: "+50",
      companiesLabel: "entreprises nous font confiance",
      fleetLabel: "véhicules pour vos flottes professionnelles",
      responseValue: "2 h",
      responseLabel: "de délai de réponse maximum",
      deductibleValue: "100 %",
      deductibleLabel: "loyers déductibles, TVA incluse dans le prix affiché",
    },
    // Ordre par force d'argument : la facturation centralisée d'abord
    // (décideurs / comptables), puis la flexibilité, puis le service.
    benefits: [
      { title: "Facturation centralisée", desc: "Loyers 100% déductibles, TVA 20 % incluse dans le prix affiché." },
      { title: "Court & Moyen terme", desc: "De 1 jour à 12 mois sans engagement long terme." },
      { title: "Service VIP & Livraison", desc: "Livraison sur site / aéroport & assistance 7j/7." },
    ],
    reassurance: ["Réponse sous 2 h ouvrées", "Devis gratuit & sans engagement", "TVA 20 % incluse dans le prix affiché"],
    formTitle: "Parlez-nous de votre besoin",
    formDesc: "Votre demande sera transmise à l'agence.",
    form: {
      company: "Nom de l'entreprise *",
      companyPh: "Raison sociale…",
      contactName: "Nom du contact *",
      contactNamePh: "Prénom et nom",
      phone: "Téléphone *",
      phonePh: "+212 6…",
      email: "E-mail",
      emailPh: "vous@entreprise.ma",
      fleetSize: "Véhicules souhaités",
      fleetSizes: [
        { value: "1", label: "1" },
        { value: "2-3", label: "2–3" },
        { value: "4-10", label: "4–10" },
        { value: "10+", label: "10+" },
      ],
      duration: "Durée estimée *",
      durations: [
        { value: "short", label: "1 sem." },
        { value: "1-3", label: "1 mois" },
        { value: "3-12", label: "3 mois+" },
      ],
      message: "Message (optionnel)",
      messagePh: "Catégories de véhicules, lieux de livraison, contraintes…",
      optionalToggle: "+ Ajouter un e-mail ou un message",
      requiredNote: "* Champs obligatoires",
      errorRequired: "Ce champ est obligatoire.",
      errorPhone: "Numéro de téléphone invalide.",
      submit: "Envoyer ma demande",
      sending: "Envoi en cours…",
      sent: "Demande envoyée",
      sentDesc: "Merci {company}. Votre demande a été transmise à l'agence.",
      error: "Erreur lors de l'envoi. Réessayez ou contactez-nous directement.",
      orWhatsapp: "Ou écrivez-nous sur WhatsApp",
      whatsappMsg: "Bonjour Ahmed Red Cars, je souhaite un devis professionnel pour mon entreprise.",
    },
    heroFigure: {
      value: "100 % déductible",
      sub: "TVA incluse dans le prix affiché",
      metaResponse: "Réponse sous 2 h",
      metaFleet: "{count} véhicules pour flottes pro",
    },
    roadmap: [
      {
        title: "Demande",
        desc: "Court et moyen terme, de 1 jour à 12 mois.",
      },
      {
        title: "Devis gratuit",
        desc: "Offre sur mesure, sans engagement.",
      },
      {
        title: "Livraison VIP sur site ou aéroport",
        desc: "Remise des clés et assistance 7j/7.",
      },
      {
        title: "Facture mensuelle unique",
        desc: "Un seul relevé clair pour votre comptabilité.",
      },
    ],
    quickForm: {
      companyLabel: "Société",
      phoneLabel: "Téléphone",
      addDetail: "+ Ajouter un détail",
      needLabel: "Besoin",
      needPh: "Ex. : type de véhicule et durée souhaités…",
    },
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
  travelAdvisor: {
    eyebrow: "VOTRE VOYAGE COMMENCE ICI",
    titleMain: "Une voiture. Une destination.",
    titleAccent: "Nous préparons le reste.",
    desc: "Nous vous aidons à choisir la bonne voiture selon votre voyage au Maroc.",
    journeyLabel: "Le parcours",
    journeySteps: ["Découvrir", "Affiner", "Choisir"],
    intents: [
      {
        title: "J’arrive à Rabat",
        aria: "Aller à la réservation avec prise en charge à l’Aéroport Rabat-Salé",
      },
      {
        title: "Je découvre Rabat",
        aria: "Aller à la réservation avec prise en charge au centre-ville de Rabat",
      },
      {
        title: "Je pars en escapade",
        aria: "Aller à la réservation pour une escapade (Salé, Bouznika, Kénitra, Asilah)",
      },
      {
        title: "Je fais un road-trip",
        aria: "Ouvrir le configurateur « Trouvez votre voiture idéale » pour un road-trip",
      },
    ],
    configEyebrow: "VOTRE PROCHAINE ROUTE",
    configTitle: "Trouvez votre voiture idéale",
    configDesc: "Trois choix suffisent : nous vous orientons vers le véhicule disponible le plus juste.",
    groups: {
      voyage: {
        label: "VOTRE VOYAGE",
        short: "Voyage",
        options: {
          "Ville": "Ville",
          "Plage": "Plage",
          "Road-trip": "Road-trip",
          "Famille": "Famille",
          "Business": "Business",
        },
      },
      personnes: {
        label: "COMBIEN DE PERSONNES",
        short: "Personnes",
        options: {
          "1–2": "1–2",
          "3–4": "3–4",
          "5+": "5+",
        },
      },
      priorite: {
        label: "VOTRE PRIORITÉ",
        short: "Priorité",
        options: {
          "Économique": "Économique",
          "Confort": "Confort",
          "Premium": "Premium",
          "Espace": "Espace",
        },
      },
    },
    criteriaKicker: "VOS CRITÈRES",
    findCar: "Trouver ma voiture",
    modify: "Modifier",
    cta: "Voir ma recommandation",
    resultsLabel: "VÉHICULES DISPONIBLES",
    fuelLabels: {
      essence: "Essence",
      diesel: "Diesel",
      hybride: "Hybride",
      électrique: "Électrique",
      electric: "Électrique",
    },
    seatsLabel: "places",
    recommendationFlag: "Notre recommandation",
    advisorWhatsapp:
      "Bonjour, je souhaite réserver {car} pour {trip}, {people} personnes, priorité {priority}.",
    advisorWhatsappLabel: "WhatsApp",
    advisorWhatsappAria: "Réserver sur WhatsApp avec mes critères",
    alsoAvailable: "Également disponibles",
    perDay: "/ jour",
    viewAllFleet: "Voir toute la flotte",
    seeVehicle: "Voir ce véhicule",
    brandsShortNote: "Marques citées à titre indicatif",
    advisorRows: [
      {
        id: "arrival",
        title: "J’arrive à Rabat",
        carType: "Berline confortable à coffre généreux",
        criteria: ["Aéroport", "2–4 pers.", "Confort"],
      },
      {
        id: "discover",
        title: "Je découvre Rabat",
        carType: "Citadine maniable pour circuler en ville",
        criteria: ["Ville", "1–2 pers.", "Économique"],
      },
      {
        id: "escapade",
        title: "Je pars en escapade",
        carType: "Compacte polyvalente pour la côte",
        criteria: ["Plage", "3–4 pers.", "Souplesse"],
      },
      {
        id: "roadtrip",
        title: "Je fais un road-trip",
        carType: "SUV routier spacieux pour les grands trajets",
        criteria: ["Route", "4–5 pers.", "Espace"],
      },
    ],
  },
  showroom: {
    eyebrow: "Showroom",
    title: "Faites tourner la flotte.",
    subtitle: "Un tour de roue, et voilà la voiture suivante. Choisissez celle qui vous ressemble.",
    pause: "Mettre le défilement automatique en pause",
    play: "Reprendre le défilement automatique",
    wheelLabel: "Showroom : roue des véhicules disponibles. Flèches haut et bas pour changer de véhicule.",
  },
  carOfMonth: {
    eyebrow: "Voiture du mois",
    subtitle: "Découvrez un véhicule présent dans la flotte.",
    tagline: "Faites glisser le curseur pour comparer les deux vues.",
    hint: "Glissez pour voir l'intérieur",
    exterior: "Extérieur",
    interior: "Intérieur",
    sliderLabel: "Comparer l'extérieur et l'intérieur",
    exteriorAlt: "Peugeot 208 grise, vue de face",
    interiorAlt: "Intérieur de la Peugeot 208 : volant GT et écran tactile",
    specs: {
      seats: "Places",
      gearbox: "Boîte",
      fuel: "Carburant",
      luggage: "Bagages",
    },
    availableNow: "Disponible actuellement",
    whatsappMsg: "Bonjour, je souhaite vérifier la disponibilité du véhicule {car}.",
    whatsappDates: "Dates souhaitées : du {from} au {to}.",
  },
  process: {
    eyebrow: "Parcours de réservation",
    title: "Une demande en 3 étapes",
    desc: "Choisissez vos critères, consultez les véhicules proposés et transmettez votre demande en ligne.",
    steps: [
      { title: "Choisissez les lieux et les dates", desc: "Saisissez les lieux proposés et la période de location souhaitée." },
      { title: "Consultez les véhicules", desc: "La recherche affiche les véhicules correspondants et le tarif calculé pour la période." },
      { title: "Envoyez votre demande", desc: "Complétez les informations requises. Le système vérifie de nouveau la disponibilité et le montant." },
    ],
    stepper: {
      previous: "Précédent",
      next: "Continuer",
      finish: "Terminer",
      listLabel: "Les étapes de la réservation",
      stepLabel: "Étape {n} : {title}",
      live: "Étape {n} sur {total}",
    },
  },
  atouts: {
    title: "Des atouts qui font la différence",
    subtitle: "Prix transparents, réservation simple et assistance rapide, à chaque étape de votre location.",
    cardFleet: {
      text: "Des voitures soignées, des prix clairs",
      aria: "Voir la flotte de véhicules",
      imgAlt: "Peugeot 208 noire de la flotte Ahmed Red Cars, vue de face",
    },
    cardBooking: {
      title: "Réservez sans carte de crédit",
      text: "Dès 300 MAD / jour. Annulation gratuite jusqu'à 24 h.",
      aria: "Réserver une voiture sans carte de crédit",
    },
    cardWhatsapp: {
      title: "Confort et tranquillité",
      text: "Assistance WhatsApp 7j/7, à chaque étape de votre location.",
      aria: "Contacter l'agence sur WhatsApp",
    },
    livingContract: {
      headerTitle: "Ahmed Red Cars · Contrat",
      headerNumber: "N° 0001",
      stepperLabel: "Articles du contrat",
      articles: {
        art1: {
          code: "Art. 1",
          title: "Sans carte de crédit",
          desc: "Annulation gratuite jusqu'à 24 h.",
        },
        art2: {
          code: "Art. 2",
          title: "Zéro paperasse",
          desc: "Contrat 100\u202F% numérique.",
        },
        art3: {
          code: "Art. 3",
          title: "Prix final, TVA incluse",
          desc: "Dès 300 MAD / jour, sans surprise.",
        },
        art4: {
          code: "Art. 4",
          title: "Assistance 7j/7",
          desc: "Réponse WhatsApp à chaque étape.",
        },
      },
      footerSigned: "Signé électroniquement",
      stampLine1: "Ahmed",
      stampLine2: "Red Cars",
      sample: {
        title: "Exemple de contrat",
        fictionalBadge: "Données fictives",
        signedBadge: "Signé ✓",
        fields: {
          renter: { label: "Locataire", value: "Sara Benali" },
          vehicle: { label: "Véhicule", value: "Peugeot 208" },
          dates: { label: "Du-au", value: "12 au 15 nov." },
          total: { label: "Total TTC", value: "900 MAD" },
        },
      },
    },
    brands: {
      label: "Marques disponibles",
      note: "Marques citées à titre indicatif ; elles appartiennent à leurs propriétaires respectifs.",
    },
  },
  reassurance: {
    label: "Nos engagements",
    items: ["Prix TTC affichés d'avance", "Annulation gratuite jusqu'à 24 h", "Assistance WhatsApp 7j/7", "Sans carte de crédit"],
  },
  moreThanARental: {
    title: "Plus qu'une location",
    items: [
      { title: "Tarifs transparents", desc: "Le prix TTC est affiché d'avance, sans frais cachés." },
      { title: "Disponibilité en temps réel", desc: "Les véhicules et leurs créneaux se mettent à jour en direct." },
      { title: "Assistance 7j/7", desc: "Une équipe joignable sur WhatsApp avant, pendant et après la location." },
    ],
  },
  ride3Steps: {
    title: "Roulez en 3 étapes",
    steps: [
      { title: "Choisissez vos lieux et dates", desc: "Aéroport, gare, hôtel ou adresse : à vous de choisir." },
      { title: "Sélectionnez votre véhicule", desc: "Comparez les modèles et leurs prix TTC en toute simplicité." },
      { title: "Récupérez vos clés", desc: "Le véhicule vous attend, prêt à prendre la route." },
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
    desc: "Informations sur la recherche de véhicules et l’envoi d’une demande.",
    items: [
      { q: "Comment rechercher un véhicule ?", a: "Choisissez les lieux et les dates dans le formulaire de réservation. La recherche tient compte des critères saisis et de la disponibilité pour la période demandée." },
      { q: "Où consulter le tarif ?", a: "Le tarif est calculé pour le véhicule et la durée choisis. Le montant est vérifié de nouveau lors de l’envoi de la demande." },
      { q: "La disponibilité est-elle vérifiée ?", a: "Oui. Le système contrôle le véhicule et les dates demandées avant d’enregistrer une réservation." },
      { q: "Comment faire une demande pour une entreprise ?", a: "Utilisez le formulaire professionnel et indiquez le nom de l’entreprise et un numéro de téléphone. Vous pouvez ajouter des précisions." },
      { q: "Quelles langues sont disponibles ?", a: "Le site est disponible en français, anglais et arabe. L’affichage s’adapte au sens de lecture de l’arabe." },
    ],
  },
  finalCta: {
    eyebrow: "Prêt à commencer ?",
    title: "Recherchez votre véhicule",
    desc: "Parcourez la flotte et lancez une recherche pour vos dates.",
    cta: "Voir la flotte et réserver",
  },
  contact: {
    eyebrow: "Contact",
    title: "Contactez-nous",
    desc: "Retrouvez les moyens de contact configurés pour l’agence ou utilisez le formulaire.",
    sectionTitle: "Envoyez un message à l’agence",
    message: "Utilisez ce formulaire pour transmettre votre message à l’agence.",
    coordinates: "Coordonnées",
    address: "Adresse",
    phone: "Téléphone",
    email: "E-mail",
    hours: "Horaires",
    deliveryTitle: "Livraison et prise en charge",
    deliveryDesc: "Livraison à l'aéroport, à la gare, à l'hôtel ou à domicile à Rabat et Salé. Casablanca sur demande.",
    zones: ["Aéroport Rabat-Salé", "Centre-ville Rabat", "Gare de Rabat", "Casablanca (sur demande)"],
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
      sentDesc: "Merci {name}. Votre message a été envoyé à l’agence.",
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
    title: "Ahmed Red Cars",
    desc: "Découvrez la flotte publiée et les outils de recherche et de réservation disponibles sur ce site.",
    sectionEyebrow: "Fonctionnement du site",
    sectionTitle: "De la recherche à la demande",
    sectionDesc: "La plateforme présente les véhicules, permet une recherche selon vos critères et transmet les demandes saisies.",
    values: [
      { title: "La flotte", desc: "Consultez les fiches de véhicules et les caractéristiques publiées par l’agence." },
      { title: "La recherche", desc: "Choisissez des critères et une période pour rechercher des véhicules correspondants." },
      { title: "La demande", desc: "Le formulaire en ligne transmet les informations saisies au système de réservation." },
    ],
    stepsEyebrow: "Parcours en ligne",
    stepsTitle: "Trois actions pour préparer une demande",
    steps: [
      { title: "Parcourir les véhicules", desc: "Consultez les fiches et caractéristiques disponibles dans le catalogue." },
      { title: "Choisir les dates", desc: "Recherchez les véhicules correspondant à la période sélectionnée et consultez le tarif calculé." },
      { title: "Envoyer une demande", desc: "Complétez le formulaire pour transmettre une demande de réservation." },
    ],
  },
  servicesPage: {
    eyebrow: "Services et demandes",
    title: "Les outils du site pour préparer votre demande",
    desc: "Consultez la flotte, recherchez selon vos dates et transmettez une demande de réservation ou de devis professionnel.",
    processEyebrow: "Parcours en ligne",
    processTitle: "Les étapes de votre demande",
  },
  faqPage: {
    eyebrow: "FAQ",
    title: "Questions fréquentes",
    desc: "L'essentiel à savoir avant de louer votre véhicule.",
  },
  fleet: {
    eyebrow: "La flotte",
    summary: "{n} VÉHICULES · DÈS {prix} MAD / JOUR",
    title: "Nos véhicules",
    desc: "Choisissez le véhicule adapté à votre besoin.",
    filters: "Filtres",
    reset: "Réinitialiser",
    category: "Catégorie",
    all: "Toutes",
    allCategories: "Toutes catégories",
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
    sortPriceAsc: "Trier : tarif croissant",
    sortPriceDesc: "Trier : tarif décroissant",
    sortNewest: "Trier : plus récents",
    filterShort: {
      categories: "Catégories",
      priceAsc: "Prix ↑",
      priceDesc: "Prix ↓",
      newest: "Nouveaux",
    },
    results: "véhicule(s)",
    countMany: "{n} véhicules",
    countOne: "{n} véhicule",
    seeVehicle: "Voir ce véhicule",
    photoNote:
      "Photos non contractuelles : elles présentent le modèle, pas nécessairement le véhicule mis à disposition.",
    viewMode: "Affichage",
    viewList: "Liste",
    viewGrid: "Grille",
    noResult: "Aucun véhicule ne correspond à vos critères",
    noResultDesc: "Essayez d'ajuster vos filtres.",
  },
  booking: {
    eyebrow: "Réservation en ligne",
    title: "Réserver",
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
    cityPh: "Rabat",
    addressPh: "Rue, n°…",
    confirm: "Confirmer la réservation",
    sending: "Envoi en cours…",
    unavailable: "Indisponible",
    unavailableMsg: "Ce véhicule n'est pas disponible sur cette période.",
    checkAvail: "Vérification de la disponibilité…",
    duration: "Durée",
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
    editShort: "Modifier",
    cardTotalTTC: "Total {amount} TTC",
    vehicleCount: {
      zero: "{n} véhicule",
      one: "{n} véhicule",
      two: "{n} véhicules",
      few: "{n} véhicules",
      many: "{n} véhicules",
      other: "{n} véhicules",
    },
    durationDays: {
      zero: "{n} jour",
      one: "{n} jour",
      two: "{n} jours",
      few: "{n} jours",
      many: "{n} jours",
      other: "{n} jours",
    },
    staleNotice: "Vos critères ont changé — relancez la recherche pour actualiser la disponibilité.",
    priceForPeriod: "Total pour la période",
    exclOptions: "hors options",
      oneWayNote: "Vous pouvez indiquer une autre adresse de restitution; les modalités restent à confirmer.",
    vehicle: "Véhicule",
    depart: "Départ",
    retour: "Retour",
    startHour: "Heure de prise en charge",
    endHour: "Heure de restitution",
    returnDate: "Restitution",
    pickupLocations: [
      "Aéroport Mohammed V — Casablanca",
      "Aéroport de Rabat-Salé",
      "Centre-ville de Casablanca",
      "Centre-ville de Rabat",
      "Gare Casa-Voyageurs",
      "Gare de Rabat-Ville",
      "Rabat — Agdal",
    ],
    locationPicker: {
      cities: ["Casablanca", "Rabat", "Casablanca", "Rabat", "Casablanca", "Rabat", "Rabat"],
      short: [
        "Aéroport Mohammed V",
        "Aéroport Rabat-Salé",
        "Centre-ville",
        "Centre-ville",
        "Gare Casa-Voyageurs",
        "Gare Rabat-Ville",
        "Agdal",
      ],
      popularHeading: "Lieux populaires",
      popularLabels: [
        "Aéroport Rabat-Salé",
        "Gare Rabat-Ville",
        "Centre-ville",
        "Agdal",
        "Casablanca",
      ],
      searchPlaceholder: "Rechercher un aéroport, une gare, un quartier…",
      clearSearch: "Effacer la recherche",
      noResults: "Aucun lieu trouvé",
    },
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
    discountBadge: "-10 % appliqué",
    discountMissingDays: "Plus que {n} jour(s) pour profiter de -10 %",
    discountLine: "Remise 10 % (dès 7 jours)",
    onboarding: {
      titles: ["Organisez votre location", "Quand partez-vous ?", "Votre trajet est prêt"],
      subtitles: ["Choisissez vos lieux de départ et de retour.", "Un week-end ou plus ? À vous de choisir.", "Il ne reste qu’à trouver votre véhicule."],
      sameLocation: "Même lieu",
      duration: "Durée de location",
      durations: ["1 jour", "2 jours", "3 jours", "1 semaine"],
      filters: ["Tous", "Économique", "SUV", "Automatique"],
      date: "Date",
      time: "Heure",
      datePlaceholder: "Choisir une date",
      chooseDates: "Choisir vos dates",
      tripAndTimes: "Lieu de retour et heures",
      search: "Voir les voitures disponibles",
      searchNote: "La disponibilité est recherchée pour la période sélectionnée.",
      reassurance: ["Annulation gratuite jusqu’à 24 h · Assistance 7j/7", "Aucun frais caché · Sans carte de crédit"],
      confirmed: "Période confirmée",
      errors: {
        pickup: "Veuillez sélectionner un lieu de prise en charge.",
        dropoff: "Veuillez sélectionner un lieu de restitution.",
        startDate: "Veuillez sélectionner une date de prise en charge.",
        endDate: "Veuillez sélectionner une date de restitution.",
        startTime: "Veuillez sélectionner une heure de prise en charge.",
        endTime: "Veuillez sélectionner une heure de restitution.",
        dateOrder: "La date de restitution doit être après la date de prise en charge.",
        timeOrder: "L’heure de restitution doit être après l’heure de prise en charge.",
      },
      tripSwitchLabel: "Type de trajet",
      tripSwitchSame: "Retour au même lieu",
      tripSwitchOneWay: "Restituer ailleurs",
      swapLocations: "Inverser les lieux de prise en charge et de restitution",
      editDatesLocations: "Modifier mes dates et lieux",
      backToStep: "Retour à l’étape {step} : {title}",
    },
    wizard: {
      locations: "Lieux",
      schedule: "Dates",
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
    terms: "Informations sur la demande",
    termsList: [
      "Les caractéristiques affichées proviennent des informations publiées dans la fiche véhicule.",
      "Le tarif est calculé selon le véhicule et la période sélectionnés.",
      "La disponibilité est vérifiée pour les dates demandées.",
      "Le formulaire transmet une demande au système de réservation.",
    ],
    bookThis: "Réserver ce véhicule",
    tarif: "Tarif",
    discountFrom7: "10 % de remise sur tous les jours dès 7 jours · {price} / jour TTC",
    vatIncluded: "TVA 20 % incluse",
    fuel: "Carburant",
    transmission: "Transmission",
    seats: "Places",
    doors: "Portes",
    year: "Année",
    mileage: "Kilométrage",
    photoPending: "Photo à venir",
    photoAlt: "{name}, vue {n}",
    yourDates: "Vos dates",
    forDays: "{n} jours",
    total: "Total",
    totalHint: "Le total se calcule à partir des dates choisies.",
    similar: "Véhicules similaires",
    whatsapp: "WhatsApp",
  },
  confirmation: {
    title: "Demande enregistrée",
    lead: "Votre demande a été enregistrée. Conservez cette référence pour toute correspondance.",
    reference: "Référence",
    summary: "Récapitulatif",
    depart: "Prise en charge",
    retour: "Restitution",
    pickup: "Lieu de prise en charge",
    dropoff: "Lieu de restitution",
    duration: "Durée",
    totalTTC: "Total TTC",
    vehicle: "Véhicule",
    question: "Une question ? Contactez-nous au",
    detailsUnavailable: "Détails momentanément indisponibles. Actualisez la page.",
    viewFleet: "Voir la flotte",
    backHome: "Retour à l'accueil",
    whatsappContact: "Contacter sur WhatsApp",
    totalToPayOnSite: "Total TTC à régler sur place",
    backToFleet: "Retour à la flotte",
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
    termsText: "En signant, le locataire reconnaît avoir pris possession du véhicule en bon état, s'engage à le restituer à la date convenue et accepte les conditions générales de location d'Ahmed Red Cars, régies par le droit marocain.",
    back: "Retour",
  },
  legal: {
    eyebrow: "Informations légales",
    title: "Mentions légales",
    desc: "Informations légales et réglementaires — Ahmed Red Cars",
    breadcrumbA11y: "Fil d'Ariane",
    placeholder: "[À compléter]",
    country: "Maroc",
    editorTitle: "Éditeur du site",
    editorDesc:
      "Le présent site internet est édité par l'entité désignée ci-dessous. Les informations non encore confirmées sont signalées par la mention « À compléter ».",
    fRaisonSociale: "Raison sociale",
    fNomCommercial: "Nom commercial",
    fFormeJuridique: "Forme juridique",
    fAdresseSiege: "Adresse du siège",
    fVille: "Ville",
    fPays: "Pays",
    fTelephone: "Téléphone",
    fEmail: "E-mail",
    fIf: "Identifiant fiscal (IF)",
    fIce: "ICE",
    fRc: "RC",
    fCnss: "CNSS (le cas échéant)",
    activityTitle: "Activité",
    activityText:
      "Le site est édité dans le cadre d'une activité de location de véhicules automobiles. Il présente la flotte de l'agence, permet de formuler une demande de réservation en ligne et regroupe les informations pratiques utiles aux clients.",
    directorTitle: "Directeur de publication",
    directorNameLabel: "Nom :",
    hostingTitle: "Hébergement",
    hostingDesc: "Le présent site est hébergé par le prestataire désigné ci-dessous.",
    fHost: "Hébergeur",
    fHostAddress: "Adresse",
    fHostSite: "Site web",
    ipTitle: "Propriété intellectuelle",
    ipText:
      "L'ensemble des éléments composant ce site — textes, identité visuelle, logo, photographies, graphismes et autres éléments originaux — est protégé par le droit de la propriété intellectuelle. Toute reproduction, représentation ou adaptation, totale ou partielle, sans autorisation écrite préalable est interdite, sous réserve des exceptions prévues par la loi applicable.",
    dataTitle: "Données personnelles",
    dataText:
      "Les données personnelles transmises via ce site (notamment lors d'une demande de réservation ou d'un message de contact) peuvent être traitées pour les finalités suivantes :",
    dataPurposes: [
      "la gestion des réservations ;",
      "la prise de contact avec les clients ;",
      "la fourniture du service de location ;",
      "l'assistance et le suivi client.",
    ],
    dataOutro: "Pour en savoir plus, consultez notre",
    privacyLabel: "Politique de confidentialité",
    privacySoon: "page en préparation",
    cookiesTitle: "Cookies",
    cookiesText:
      "Ce site n'utilise pas de cookie publicitaire ni d'outil de mesure d'audience. Lors de votre navigation, un seul cookie technique (arc_lang) est enregistré sur votre appareil : il sert exclusivement à mémoriser votre préférence de langue (français / arabe). Sa durée de conservation est d'un an et il ne contient aucune donnée personnelle. Vous pouvez le supprimer à tout moment depuis les réglages de votre navigateur.",
    liabilityTitle: "Responsabilité",
    liabilityText1:
      "Les informations diffusées sur ce site sont présentées à titre indicatif et peuvent évoluer. Ahmed Red Cars s'efforce d'en assurer l'exactitude et la disponibilité, sans pouvoir garantir un accès ininterrompu au site.",
    liabilityText2:
      "Les liens hypertextes présents sur ce site peuvent renvoyer vers des sites tiers, sur lesquels Ahmed Red Cars n'exerce aucun contrôle et dont elle ne saurait être tenue responsable du contenu.",
    contactTitle: "Contact",
    contactQuestion: "Une question concernant les informations légales ?",
    contactText:
      "L'équipe Ahmed Red Cars reste à votre disposition pour toute précision relative aux informations publiées sur cette page.",
    contactCta: "Nous contacter",
  },

  // ------------------------------------------------------------
  // Textes auparavant écrits en dur dans les composants.
  // ------------------------------------------------------------
  footer: {
    navAria: "Liens de pied de page",
    navTitle: "Navigation",
    servicesTitle: "Services",
    informationTitle: "Informations",
    citiesTitle: "Villes",
    legalTitle: "Légal",
    serviceAirport: "Livraison aéroport & hôtel",
    serviceAssistance: "Assistance 7j/7",
    serviceConcierge: "Conciergerie WhatsApp",
    cityAirports: "Aéroports",
    legalNotice: "Mentions légales",
    legalPrivacy: "Données personnelles",
    legalCookies: "Cookies",
    bookCta: "Réserver",
    whatsappCta: "WhatsApp",
  },
  a11y: {
    carousel: "carrousel",
    slide: "diapositive",
    slideN: "{n} sur {total}",
    heroImages: "Visuels du héros",
    heroImageN: "Visuel {n} sur {total}",
    mainNav: "Navigation principale",
    closeMenu: "Fermer le menu",
    callAgency: "Appeler l'agence",
    callNumber: "Appeler {phone}",
    removeFilter: "{label} — retirer",
    vehicleN: "Véhicule {n}",
    vehicleNOf: "Véhicule {n} sur {total}",
    specs: "Caractéristiques",
    vehicleAlt: "{name} — location {category} Ahmed Red Cars",
    logoAlt: "Ahmed Red Cars — logo voiture rouge",
    reservationHeroAlt: "Supercar au crépuscule sur une route mouillée — flotte premium Ahmed Red Cars",
    datePlaceholder: "JJ/MM/AAAA",
    gallery: "Galerie photos du véhicule",
    galleryOpen: "Agrandir la photo",
    galleryClose: "Fermer l'agrandissement",
    galleryPrev: "Photo précédente",
    galleryNext: "Photo suivante",
  },
  testimonialsUi: {
    region: "Témoignages clients",
    choose: "Choisir un témoignage",
    itemN: "Témoignage {n} sur {total}",
    prev: "Témoignage précédent",
    next: "Témoignage suivant",
    stars: "5 étoiles sur 5",
    source: "Avis Google",
    verified: "Vérifié",
    quoteOpen: "« ",
    quoteClose: " »",
  },
  homeExtra: {
    ratingAria: "Note de 4,8 sur 5, plus de 250 avis",
    ratingCount: "250+ avis",
    fromPricePerDay: "À partir de {price} MAD / jour",
    hoursValue: "8h – 20h",
  },
  bookingForm: {
    stepLocations: "Lieux de prise et restitution",
    pickupRequired: "Lieu de prise en charge *",
    dropoffRequired: "Lieu de restitution *",
    stepDates: "Dates et horaires",
    liveAvailability: "Disponibilité en direct",
    startDateShort: "Date de prise *",
    startTimeShort: "Heure de prise *",
    endDateShort: "Date de retour *",
    endTimeShort: "Heure de retour *",
    chosenVehicle: "Véhicule choisi",
    yourChoice: "Votre choix",
    dailyRate: "Tarif journalier",
    dayShort: "j",
    requiredFields: "Champs * obligatoires",
    identity: "Identité",
    contactGroup: "Contact",
    email: "Email",
    emailPh: "vous@email.com",
    defaultLicenseCountry: "Maroc",
    defaultNationality: "Marocaine",
    documents: "Documents",
    secondDriverTitle: "Deuxième conducteur",
    secondDriverToggle: "Ajouter un deuxième conducteur",
    secondDriverFree: "Gratuit · sans changement de prix.",
    secondDriverIdNumber: "CIN / Passeport",
    secondDriverIdNumberPh: "N° CIN ou passeport",
    secondDriverSummaryLabel: "Deuxième conducteur :",
    secondDriverErrors: {
      secondDriverFirstNameRequired: "Le prénom du deuxième conducteur est obligatoire.",
      secondDriverLastNameRequired: "Le nom du deuxième conducteur est obligatoire.",
      secondDriverIdNumberRequired: "Le CIN ou passeport du deuxième conducteur est obligatoire.",
      secondDriverLicenseNumberRequired: "Le numéro de permis du deuxième conducteur est obligatoire.",
      secondDriverPhoneInvalid: "Le numéro de téléphone du deuxième conducteur est invalide.",
    },
    message: "Message",
    finalConfirmation: "Confirmation finale",
    finalCheck: "Vérifiez votre récapitulatif avant de confirmer. Aucun frais caché.",
    pickupShort: "Prise",
    returnShort: "Retour",
    securePayment: "Aucun paiement en ligne · Réglez à la prise en charge · TVA 20 % incluse · Aucun frais caché",
    formNav: "Navigation du formulaire",
    selected: "Sélectionné",
    priceSummary: "Récapitulatif prix",
    dailyRateTTC: "Tarif journalier TTC",
    deposit: "Caution",
    noHiddenFees: "Aucun frais caché",
    finalSummary: "Résumé final",
    pickupLabel: "Prise:",
    returnLabel: "Retour:",
    vehicleLabel: "Véhicule:",
    guarantees: [
      "TVA 20 % incluse, tarif transparent",
      "Annulation libre 24h",
      "Assistance routière 7j/7",
    ],
    changeVehicle: "Changer de véhicule",
    miniSummaryDuration: "{n} jours",
    miniSummaryPrice: "{price} TTC",
    totalPayOnPickup: "Total TTC à régler à la prise en charge",
    depositDetailed: "Caution indiquée : {price}",
    noOnlinePayment: "Aucun paiement en ligne · Réglez à la prise en charge · TVA 20 % incluse · Aucun frais caché",
    discountProgressSingular: "Plus que {n} jour pour profiter de -10 %",
    discountProgressPlural: "Plus que {n} jours pour profiter de -10 %",
    discountApplied: "Remise de 10 % appliquée",
    vatIncluded: "TVA 20 % incluse",
    discountLine: "Remise 10 % (dès 7 jours)",
    durationLabel: "{n} jours",
    economyLabel: "Économie {price}",
    whatsappContact: "Contacter sur WhatsApp",
    reservationRecorded: "Demande de réservation enregistrée",
    reservationRecordedLead: "Votre demande a été enregistrée sous la référence {reference}. Montant indiqué : {total}.",
    customerErrors: {
      firstNameRequired: "Le prénom est obligatoire.",
      lastNameRequired: "Le nom est obligatoire.",
      phoneRequired: "Le numéro de téléphone est obligatoire.",
      phoneInvalid: "Le numéro de téléphone est invalide.",
      emailRequired: "L’email est obligatoire.",
      emailInvalid: "L’email est invalide.",
      cinRequired: "Le numéro de CIN est obligatoire.",
      passportRequired: "Le numéro de passeport est obligatoire pour les étrangers.",
      licenseRequired: "Le numéro de permis est obligatoire.",
      nationalityInvalid: "Sélectionnez une nationalité valide.",
      tooLong: "{field} : la valeur est trop longue.",
      invalid: "{field} : la valeur est invalide.",
    },
    errors: {
      firstName: "Veuillez renseigner votre prénom.",
      lastName: "Veuillez renseigner votre nom.",
      phone: "Veuillez renseigner votre numéro de téléphone.",
      timeOrder: "L'heure de restitution doit être après l'heure de prise en charge.",
    },
    optionDescriptions: {
      gps: "Système de navigation",
      baby_seat: "Siège bébé sécurisé homologué",
      additional_driver: "Second conducteur autorisé",
      unlimited_km: "Sans limite de kilométrage",
      full_insurance: "Franchise réduite, couverture étendue",
      airport_pickup: "Prise en charge à l'aéroport",
      roof_box: "Espace de chargement supplémentaire",
    },
  },
  errors: {
    network: "Erreur de connexion. Réessayez.",
    generic: "Une erreur est survenue. Réessayez.",
    send: "Erreur lors de l'envoi. Réessayez.",
    tooManyRequests: "Trop de requêtes. Réessayez dans quelques instants.",
    invalidRequest: "Champs manquants ou invalides",
    serviceUnavailable: "Service de réservation temporairement indisponible. Réessayez dans quelques minutes.",
    notFound: "Véhicule introuvable",
    blacklisted: "Cette demande ne peut pas être finalisée en ligne. Contactez l'agence.",
  },
  notFound: {
    kicker: "Erreur 404",
    title: "Page introuvable",
    text: "La page que vous cherchez n'existe pas ou a été déplacée.",
    home: "Retour à l'accueil",
    fleet: "Voir la flotte",
  },
  signaturePage: {
    tooManyTitle: "Trop de requêtes",
    tooManyText: "Veuillez patienter quelques instants avant de réessayer.",
    unavailableTitle: "Service indisponible",
    unavailableText: "Le service de signature est temporairement indisponible. Contactez l'agence.",
    invalidTitle: "Lien invalide",
    invalidText: "Ce lien de signature est invalide ou a expiré. Contactez l'agence pour recevoir un nouveau lien.",
    contactAgency: "Contacter l'agence",
  },
  vehicleData: {
    categories: {
      "Citadine": "Citadine",
      "Berline": "Berline",
      "SUV": "SUV",
      "Premium": "Premium",
      "Utilitaire": "Utilitaire",
      "Économique": "Économique",
      "Compacte": "Compacte",
      "Monospace": "Monospace",
      "Luxe": "Luxe",
      "4x4": "4x4",
    },
    colors: {
      "noir": "Noir",
      "noire": "Noire",
      "blanc": "Blanc",
      "blanche": "Blanche",
      "blanc alpin": "Blanc alpin",
      "gris": "Gris",
      "grise": "Grise",
      "gris métallisé": "Gris métallisé",
      "bleu nuit": "Bleu nuit",
      "bleu": "Bleu",
      "bleue": "Bleue",
      "rouge": "Rouge",
      "argent": "Argent",
      "argenté": "Argenté",
      "argentée": "Argentée",
      "beige": "Beige",
      "marron": "Marron",
      "vert": "Vert",
      "verte": "Verte",
      "orange": "Orange",
      "jaune": "Jaune",
      "bordeaux": "Bordeaux",
    },
  },
  seo: {
    siteTitleSuffix: "Location de voiture — demande en ligne",
    siteDescription: "Consultez les véhicules publiés, recherchez selon vos dates et transmettez une demande de réservation sur le site Ahmed Red Cars.",
    ogDescription: "Parcourez les fiches de véhicules, consultez les informations publiées et recherchez selon la période choisie.",
    keywords: ["Ahmed Red Cars", "location de voiture", "fiches véhicules", "recherche selon les dates", "demande de réservation"],
    about: { title: "À propos", description: "Découvrez le fonctionnement du site : consulter les fiches, rechercher selon les dates et transmettre une demande." },
    contact: { title: "Contact", description: "Retrouvez les coordonnées configurées pour l’agence ou transmettez un message via le formulaire." },
    faq: { title: "FAQ — Questions fréquentes", description: "Réponses sur la consultation des véhicules, la recherche selon les dates et l’envoi d’une demande." },
    legal: { title: "Mentions légales", description: "Mentions légales du site Ahmed Red Cars : éditeur, activité, directeur de publication, hébergement, propriété intellectuelle, données personnelles, cookies et contact." },
    services: { title: "Services et demandes", description: "Consultez les services et formulaires disponibles sur le site Ahmed Red Cars." },
    fleet: { title: "Véhicules", description: "Consultez les fiches et les caractéristiques de véhicules publiées par l’agence." },
    vehicle: {
      title: "{name} — informations du véhicule ({year})",
      description: "Fiche de {name} ({year}) : {category} · {fuel} · {transmission} · {seats} places. Tarif affiché : {price}/jour.",
      fallbackTitle: "Véhicule",
      jsonLdDescription: "{category} {year}",
    },
    reservation: {
      title: "Demande pour {name}",
      description: "Consultez les informations de {name} ({year}) et transmettez une demande. Tarif affiché : {price}/jour TTC.",
      fallbackTitle: "Demande de réservation",
    },
    confirmation: { title: "Demande {reference}", description: "Votre demande de réservation a été enregistrée. Merci !" },
    signature: { title: "Signature du contrat de location", description: "Signez électroniquement votre contrat de location de voiture." },
  },
};

export const ar: Dictionary = {
  nav: { home: "الرئيسية", fleet: "أسطولنا", services: "خدماتنا", pro: "للشركات والمهنيين", about: "من نحن", contact: "اتصل بنا", book: "احجز", tagline: "تأجير فاخر · المغرب" },
  chrome: {
    menu: "القائمة",
    close: "إغلاق",
    navLabel: "التنقل الرئيسي",
    language: "اللغة",
    languageNames: { fr: "Français", ar: "العربية", en: "English" },
    call: "اتصال",
    whatsapp: "واتساب",
    book: "احجز",
    contactUs: "تواصلوا معنا",
    brandFallback: "أحمد ريد كارز",
    nav: {
      fleet: "الأسطول",
      pricing: "الأسعار",
      services: "الخدمات",
      agency: "الوكالة",
      contact: "اتصل بنا",
      chauffeur: "التأجير مع سائق",
      airport: "المطار",
      pro: "الشركات",
    },
    footer: {
      explore: "استكشفوا",
      agency: "الوكالة",
      legal: "معلومات قانونية",
      tagline:
        "تأجير سيارات في الرباط وسلا. سيارات المدينة والدفع الرباعي والسيارات الفاخرة، تُسلَّم في المطار أو المحطة أو فندقكم.",
      ice: "السجل التجاري",
    },
    tools: {
      label: "إجراءات سريعة",
      book: "احجز",
      bookMeta: "اختر سيارة",
      whatsapp: "واتساب",
      whatsappMeta: "سؤال وجواب",
      call: "اتصال",
      callMeta: "كل أيام الأسبوع",
      agency: "وكالتنا",
      agencyMeta: "الرباط · سلا",
    },
    selection: {
      label: "المختارة",
      title: "سيارات قليلة، مُنتقاة.",
      desc:
        "سيارة واحدة من كل فئة، تلك التي ننصح بها أكثر من غيرها. السعر المعروض هو السعر اليومي شاملًا الرسوم.",
      cta: "شاهدوا كل الأسطول",
      note:
        "الصور غير تعاقدية: تعرض الطراز، وليس بالضرورة السيارة التي ستُسلَّم.",
      moreLabel: "بقية الأسطول",
      moreCount: "{n} سيارات أخرى",
      moreCta: "شاهدوا كل الأسطول",
    },
    why: {
      label: "لماذا نحن",
      title: "ما يهمّ فعلاً، بعد الانطلاق.",
      photoAlt: "أربع سيارات من الأسطول مصطفّة عند غروب الشمس فوق الرباط",
      photoCaption: "جزء من الأسطول، في الرباط.",
      facts: [
        {
          title: "سعر شامل معلن",
          desc: "يُحسب المجموع على أساس تواريخكم، مع الضريبة 20٪، قبل التأكيد. لا مصاريف تُضاف عند التسليم.",
        },
        {
          title: "بدون بطاقة بنكية",
          desc: "الحجز يتم عبر الإنترنت دون بطاقة. تُدفع الضمانة عند تسليم المفاتيح.",
        },
        {
          title: "تسليم حيث أنتم",
          desc: "مطار الرباط–سلا، المحطات، الفنادق أو المنازل في الرباط وسلا. الدار البيضاء عند الطلب.",
        },
      ],
    },
    steps: {
      label: "الحجز",
      title: "ثلاث خطوات، دون مفاجآت.",
      desc: "المكان والتواريخ، ثم السيارة وسعرها، ثم معلوماتكم. يبقى المجموع ظاهرًا حتى التأكيد.",
      cta: "شاهدوا السيارات",
      ctaFrom: "ابتداءً من {price} في اليوم — شاهدوا السيارات",
    },
    reviews: {
      label: "آراء",
      title: "ما يقوله العملاء.",
    },
    agency: {
      label: "الوكالة",
      title: "في الرباط، في خدمتكم.",
      desc: "نجيب على واتساب وعبر الهاتف، قبل التأجير وأثناءه.",
      address: "العنوان",
      phone: "الهاتف",
      email: "البريد الإلكتروني",
      delivery: "التوصيل",
      contactCta: "اتصلوا بنا",
      hoursLabel: "ساعات العمل",
      openMap: "افتحوا في خرائط Google",
    },
  },
  pricing: {
    eyebrow: "الأسعار",
    title: "الأسعار والشروط",
    intro:
      "السعر المعروض هو السعر المدفوع: شاملًا جميع الرسوم والضريبة على القيمة المضافة بنسبة 20٪، دون أي مصاريف خفية. يُحسب المجموع على أساس تواريخكم قبل التأكيد.",
    tableTitle: "السعر اليومي حسب الفئة",
    colCategory: "الفئة",
    colDay: "السعر اليومي شاملًا الرسوم",
    colWeek: "ابتداءً من 7 أيام",
    perDay: "في اليوم",
    discount: "‏−10٪",
    taxNote: "الضريبة 20٪ مشمولة",
    conditionsTitle: "شروط التأجير",
    conditions: [
      {
        title: "الوثائق المطلوبة",
        text: "للمغاربة: البطاقة الوطنية ورخصة السياقة ساريتان. للأجانب: جواز السفر ورخصة سياقة دولية أو رخصة أجنبية سارية.",
      },
      {
        title: "السن الأدنى",
        text: "21 سنة، مع سنة واحدة على الأقل من رخصة السياقة. سنتان للسيارات الرياضية متعددة الاستعمالات.",
      },
      {
        title: "الضمانة",
        text: "تُطلب حسب فئة السيارة وتُدفع عند تسليم المفاتيح، نقدًا أو بالتحويل. لا حاجة إلى بطاقة بنكية للحجز.",
      },
      {
        title: "المسافة المقطوعة",
        text: "غير محدودة في معظم السيارات. الاستثناءات مذكورة في بطاقة السيارة.",
      },
      {
        title: "الإلغاء",
        text: "مجاني حتى 24 ساعة قبل الاستلام. بعد ذلك قد تُطبَّق مصاريف.",
      },
      {
        title: "التوصيل",
        text: "مطار الرباط–سلا، المحطات، الفنادق أو المنازل في الرباط وسلا. الدار البيضاء عند الطلب.",
      },
    ],
    note:
      "الصور غير تعاقدية: تعرض الصور فئة السيارة وليس بالضرورة الطراز نفسه الذي سيُسلَّم.",
    cta: "احجز سيارة",
    ctaWhatsapp: "اسألوا على واتساب",
  },
  vehicleStatus: { available: "متاحة", rented: "قيد التأجير", maintenance: "قيد الصيانة", reserved: "محجوزة", out: "خارج الخدمة" },
  common: {
    discoverFleet: "اكتشف الأسطول",
    bookNow: "احجز",
    seeDetails: "عرض التفاصيل",
    reserve: "احجز",
    back: "رجوع",
    allRights: "جميع الحقوق محفوظة.",
    locationPremium: "تأجير فاخر · المغرب",
    perDay: "/ يوم شامل الضريبة",
    from: "ابتداءً من",
    fromShort: "ابتداءً من",
    jul: "/ي",
    mad: "درهم",
    readMore: "اقرأ المزيد",
    home: "الرئيسية",
    company: "الشركة",
    categories: ["سيارات المدينة", "سيدان", "SUV", "فاخرة", "نفعية"],
    a11yMenu: "القائمة",
    close: "إغلاق",
    a11yWhatsapp: "تواصل معنا عبر واتساب",
    callLabel: "اتصال",
    whatsappLabel: "واتساب",
    a11yLangue: "اللغة",
    whatsappMsg: "مرحبًا Ahmed Red Cars، أود الحصول على معلومات حول استئجار سيارة.",
    fleetPreviewTitle: "سياراتنا المتاحة",
    fleetPreviewDesc: "اختر السيارة التي تناسبك.",
    noVehicle: "لا توجد سيارة متاحة حاليًا.",
  },
  hero: {
    eyebrow: "Ahmed Red Cars · تأجير السيارات",
    title1: "تولَّ القيادة.",
    title2: "ونتولّى نحن الباقي.",
    subtitle: "استأجر بسهولة، وقُد براحة بال.",
    ctaPrimary: "احجز الآن",
    ctaSecondary: "استكشف الأسطول",
    tagline: "الطريق هو نحن.",
    brandName: "Ahmed Red Cars",
    geo: "",
    live: "تم التحقق من التوفر للتواريخ المحددة",
    sliderSub: "تصفحوا الأسطول واطلعوا على الأسعار المحسوبة حسب تواريخكم.",
    mobileFirst: {
      location: "الرباط-سلا · توصيل إلى المطار", from: "ابتداءً من", perDay: "/ يوم",
      noCard: "بدون بطاقة ائتمان", whatsappLabel: "راسلنا عبر واتساب",
      trust: ["إلغاء مجاني قبل 24 ساعة", "واتساب طوال الأسبوع", "الأسعار شاملة الضريبة"],
    },
    slide1Alt: "سيارة SUV رمادية على كورنيش الرباط وقت الغروب",
    slide2Alt: "عائلة تضع أمتعتها في سيارة حمراء على ساحل البحر وقت الغروب",
    reviews: {
      label: "تقييمات العملاء",
      recommendedBy: "يوصون بنا",
      count: "{count} تقييم",
      ariaRating: "{source}: التقييم {rating} من 5",
      ariaSee: "اطّلع على التقييمات",
    },
    comingSoon: {
      kicker: "جديد · شتاء 2026",
      title: "قريباً",
      titleAccent: "في أسطولنا.",
      text: "مركبات جديدة في الطريق. كونوا أول من يعلم.",
      cta: "أعلموني عبر واتساب",
      whatsappMsg: "مرحباً، أرغب في أن أكون على علم بوصول السيارات الجديدة القادمة.",
      alt: "سيارة دفع رباعي جديدة ستتوفر قريباً ضمن أسطول Ahmed Red Cars",
    },
    slide3Mobile: {
      title1: "اكتشفوا المغرب.",
      title2: "انطلقوا في الطريق.",
      location: "الرباط-سلا · الدار البيضاء · توصيل إلى المطار",
      alt: "سيارة رينج روفر سوداء بمنظر علوي تنطلق وسط الكثبان الرملية في الصحراء المغربية وسط سحابة من الرمال",
    },
    airportSlide: {
      title1: "اهبط.",
      title2: "استلم المفاتيح.",
    },
    rentalSlide: {
      title1: "استأجر بسهولة.",
      title2: "قُد براحة بال.",
    },
    cinema: {
      title1: "أناقةُ الاختيار.",
      title2: "متعةُ القيادة.",
      subtitle:
        "سيارات المدينة، سيارات الدفع الرباعي والسيارات الفاخرة: اعثروا على السيارة التي تناسب رحلتكم.",
      cta: "اكتشفوا سياراتنا",
      barLocation: "مكان الاستلام",
      barDates: "التواريخ",
      chooseDates: "اختاروا تواريخكم",
      barAria: "افتحوا الحجز",
    },
    scrollCue: {
      label: "اكتشف",
      ariaLabel: "اكتشف — التمرير إلى القسم التالي",
    },
    // المشهد 01 — كورنيش الرباط عند الغروب: السفر والطمأنينة.
    // المشهد 02 — رحلة عائلية على الساحل بسيارة حمراء.
    slides: [
      {
        eyebrow: "تأجير السيارات · الرباط سلا",
        title: "رحلتك تبدأ من هنا.",
        subtitle:
          "احجز في دقيقتين، واستلم مفاتيحك في المطار أو المحطة أو أمام فندقك. ابتداءً من 300 درهم / يوم.",
        trust: ["بدون بطاقة ائتمان", "إلغاء مجاني حتى 24 ساعة", "مساعدة 24/7", "توصيل إلى المطار والفندق"],
      },
      {
        eyebrow: "رحلات عائلية · الرباط سلا",
        title: "سافروا مع عائلتكم.",
        titleAccent: "بلا قلق.",
        subtitle: "ابتداءً من 300 درهم / يوم · بدون بطاقة ائتمان.",
        trust: ["بدون بطاقة ائتمان", "توصيل إلى المطار"],
      },
    ],
    immersive: {
      kicker: "تأجير السيارات في الرباط وسلا، ببساطة.",
      title: "رحلتك تبدأ من هنا.",
      sub: "فخامة، شفافية، طمأنينة.",
      trust: ["مساعدة 24/7", "سيارات حديثة", "فريق في خدمتكم"],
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
    stickyPrice: "",
    categoriesEyebrow: "الأسطول",
    categoriesTitle: "تصفح حسب الفئة",
    categoriesMediaHint: "الصورة قريبًا",
    categoriesCount: "{n} سيارات",
    categoriesCountOne: "{n} سيارة",
    categoriesDesc: "تعرض الفئات الموجودة ضمن سيارات الوكالة المنشورة.",
    vehiclesEyebrow: "سياراتنا",
    vehiclesSectionEyebrow: "راحة بالك",
    familyPhotoAlt: "عائلة مع طفلين داخل سيارة على طريق جبلي",
    familyJourneyHeading: "رحلتكم، شغفنا.",
    familyFleetTitle: "الطريق أجمل مع العائلة",
    backSoonTitle: "تعود قريبًا",
    backSoonCount: "{count} مركبات",
    backSoonEyebrow: "{count} مركبات · ستعود قريبًا",
    backSoonText: "قيد الإيجار أو الصيانة حاليًا — تعود قريبًا جدًا.",
    backSoonExpectedReturn: "العودة المتوقعة : {date}",
    familyJourneyTitle: "الطريق أجمل مع العائلة",
    familyJourneySubtitle: "سيارتكم جاهزة، ولا ينقصها سواكم.",
    journeyPickerSubtitle: "عائلة، عمل أو متعة: اختاروا السيارة التي تناسب طريقكم.",
    journeyCards: {
      family: { title: "مع العائلة", text: "سيارات SUV فسيحة ومريحة للرحلات الطويلة." },
      elegance: {
        title: "أناقة",
        text: "إطلالة راقية لتنقلاتكم المهنية.",
        desktopText: "سيدان راقية لتنقلاتكم المهنية.",
      },
      sensations: { title: "إحساس", text: "أداء وطابع خاص خلف المقود." },
    },
    journeyCta: "عرض السيارات",
    vehiclesTitle: "كل رحلة تستحق ابتسامة.",
    vehiclesSubtitle: "سيارات حديثة لجميع تنقلاتك.",
    vehiclesPhotoTitle: "أسطولنا",
    offerTitle: "خصم 10% ابتداءً من 7 أيام.",
    offerTerms: "ابتداءً من 7 أيام تأجير · العرض سارٍ على موقعنا.",
    offerPill: "−10% ابتداءً من 7 أيام",
    fleetCardPerDay: "/ يوم",
    fleetPhotoAlt: "أسطول Ahmed Red Cars — أوبل كورسا وبيجو و_seat وفولكس فاجن تي-روك 2026",
    locations: "نقاط الاستلام",
    guarantees: "الضمانات",
    guaranteeItems: ["ضريبة 20% مشمولة", "إلغاء مجاني قبل 24 ساعة", "مساعدة على الطريق"],
    scrollHint: "اسحب للاستكشاف",
    allFleet: "عرض كل الأسطول",
    fleet: {
      title: "تشكيلتنا المختارة",
      cta: "اكتشف سياراتنا",
    },
    fleetPrev: "المركبة السابقة",
    fleetNext: "المركبة التالية",
    fleetReassurance: "إلغاء مجاني حتى 24 ساعة · بدون بطاقة ائتمان",
  },
  stats: { vehicles: "سيارات حديثة", categories: "فئات السيارات", tva: "الضريبة مشمولة", support: "دعم العملاء" },
  advantages: {
    eyebrow: "إمكانيات الموقع",
    title: "معلومات واضحة قبل إرسال الطلب",
    desc: "تصفحوا الأسطول وابحثوا حسب التواريخ وأرسلوا طلبًا عبر الإنترنت.",
    items: [
      { title: "بيانات أسطول الوكالة", desc: "تعرض بطاقات السيارات المركبات والخصائص المنشورة في نظام الوكالة." },
      { title: "السعر حسب التواريخ", desc: "يُحسب المبلغ وفق السيارة المختارة ومدة الإيجار." },
      { title: "التحقق من التوفر", desc: "يتحقق النظام من السيارة والتواريخ المطلوبة قبل تسجيل الحجز." },
      { title: "طلب عبر الإنترنت", desc: "ينقل النموذج المعلومات التي تدخلونها إلى نظام الحجز." },
    ],
  },
  services: {
    eyebrow: "الخدمات والطلبات",
    title: "تصفحوا وابحثوا وأرسلوا طلبًا",
    desc: "اكتشفوا أدوات الموقع لتصفح الأسطول والبحث حسب التاريخ وإرسال الطلبات عبر الإنترنت.",
    items: [
      { title: "تصفح الأسطول", desc: "اطلعوا على السيارات والبيانات المنشورة من الوكالة." },
      { title: "البحث حسب التواريخ", desc: "اختاروا فترة للبحث عن سيارات تطابق المعايير المحددة." },
      { title: "التحقق من التوفر", desc: "يُتحقق من التوفر للسيارة والفترة المختارتين." },
      { title: "حساب السعر", desc: "يطبق حساب الأسعار خصمًا بنسبة 10% على الإيجارات التي تبلغ سبعة أيام أو أكثر." },
      { title: "إرسال طلب حجز", desc: "يعيد النظام التحقق من التواريخ والتوفر والسعر قبل تسجيل الطلب." },
      { title: "طلب عرض سعر للشركات", desc: "يرسل نموذج الشركات طلب عرض سعر إلى الوكالة." },
    ],
  },
  pro: {
    eyebrow: "طلبات الشركات",
    photoAlt: "مقصورة سيارة",
    cta: "إرسال طلب",
    titlePre: "طلبات تأجير",
    titleAccent: "للشركات",
    titlePost: "",
    lede: "اذكروا احتياجات شركتكم عبر نموذج الطلب.",
    // ⚠️ PREUVE SOCIALE — `companiesValue` est un PLACEHOLDER :
    // remplacer par le nombre réel d'entreprises clientes de l'agence.
    stats: {
      companiesValue: "+50",
      companiesLabel: "شركة تثق بنا",
      fleetLabel: "مركبة لأساطيل شركتكم",
      responseValue: "ساعتان",
      responseLabel: "الحد الأقصى للرد",
      deductibleValue: "100 %",
      deductibleLabel: "من الإيجارات قابلة للخصم، والضريبة مشمولة في السعر المعروض",
    },
    benefits: [
      { title: "فاتورة موحّدة", desc: "وجبات الكراء قابلة للخصم بنسبة 100%، والضريبة مشمولة في السعر المعروض." },
      { title: "قصير ومتوسط المدى", desc: "من يوم واحد إلى 12 شهرًا دون التزام طويل المدى." },
      { title: "خدمة VIP والتوصيل", desc: "توصيل إلى مقر الشركة أو المطار ودعم 7 أيام/7." },
    ],
    reassurance: ["رد خلال ساعتين في أوقات العمل", "تسعيرة مجانية ودون التزام", "ضريبة 20% مشمولة في السعر المعروض"],
    formTitle: "أخبرونا بما تحتاجونه",
    formDesc: "سيُرسل طلبكم إلى الوكالة.",
    form: {
      company: "اسم الشركة *",
      companyPh: "الاسم التجاري…",
      contactName: "اسم شخص الاتصال *",
      contactNamePh: "الاسم الكامل",
      phone: "الهاتف *",
      phonePh: "+212 6…",
      email: "البريد الإلكتروني",
      emailPh: "vous@entreprise.ma",
      fleetSize: "المركبات المطلوبة",
      fleetSizes: [
        { value: "1", label: "1" },
        { value: "2-3", label: "2–3" },
        { value: "4-10", label: "4–10" },
        { value: "10+", label: "10+" },
      ],
      duration: "المدة التقديرية *",
      durations: [
        { value: "short", label: "أسبوع" },
        { value: "1-3", label: "شهر" },
        { value: "3-12", label: "3 أشهر+" },
      ],
      message: "رسالة (اختياري)",
      messagePh: "فئات المركبات، أماكن التوصيل، القيود…",
      optionalToggle: "+ أضف بريدًا إلكترونيًا أو رسالة",
      requiredNote: "* حقول إلزامية",
      errorRequired: "هذا الحقل إلزامي.",
      errorPhone: "رقم الهاتف غير صحيح.",
      submit: "أرسل طلبي",
      sending: "جارٍ الإرسال…",
      sent: "تم إرسال الطلب",
      sentDesc: "شكرًا {company}. تم إرسال طلبكم إلى الوكالة.",
      error: "خطأ أثناء الإرسال. أعد المحاولة أو تواصلوا معنا مباشرة.",
      orWhatsapp: "أو راسلونا عبر واتساب",
      whatsappMsg: "مرحبا Ahmed Red Cars، أود الحصول على تسعيرة مهنية لشركتي.",
    },
    heroFigure: {
      value: "100 % قابل للخصم",
      sub: "الضريبة مشمولة في السعر المعروض",
      metaResponse: "رد خلال ساعتين",
      metaFleet: "{count} مركبة لأساطيل الشركات",
    },
    roadmap: [
      {
        title: "الطلب",
        desc: "قصير ومتوسط المدى، من يوم إلى 12 شهرًا.",
      },
      {
        title: "تسعيرة مجانية",
        desc: "عرض مخصص ودون أي التزام.",
      },
      {
        title: "توصيل VIP للمقر أو المطار",
        desc: "تسليم مباشر ودعم متواصل 7/7.",
      },
      {
        title: "فاتورة شهرية موحّدة",
        desc: "كشف واحد مبسّط لمحاسبتكم.",
      },
    ],
    quickForm: {
      companyLabel: "الشركة",
      phoneLabel: "الهاتف",
      addDetail: "+ إضافة تفصيل",
      needLabel: "الحاجة",
      needPh: "مثال: نوع السيارة ومدة الإيجار المطلوبة…",
    },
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
  travelAdvisor: {
    eyebrow: "رحلتكم تبدأ من هنا",
    titleMain: "سيارة واحدة. وجهة واحدة.",
    titleAccent: "ونحن نتكفل بالباقي.",
    desc: "نساعدكم في اختيار السيارة المناسبة لرحلتكم في المغرب.",
    journeyLabel: "المسار",
    journeySteps: ["استكشاف", "تحديد", "اختيار"],
    intents: [
      {
        title: "سأصل إلى الرباط",
        aria: "الانتقال إلى الحجز مع الاستلام في مطار الرباط-سلا",
      },
      {
        title: "سأستكشف الرباط",
        aria: "الانتقال إلى الحجز مع الاستلام في وسط مدينة الرباط",
      },
      {
        title: "رحلة قصيرة",
        aria: "الانتقال إلى الحجز لرحلة قصيرة (سلا، بوزنيقة، القنيطرة، أصيلة)",
      },
      {
        title: "رحلة طويلة عبر الطريق",
        aria: "فتح أداة اختيار السيارة المناسبة لرحلتك",
      },
    ],
    configEyebrow: "طريقكم القادم",
    configTitle: "اعثر على سيارتك المثالية",
    configDesc: "ثلاثة اختيارات كافية: نوجهكم نحو أفضل سيارة متاحة تناسبكم.",
    groups: {
      voyage: {
        label: "نوع الرحلة",
        short: "الرحلة",
        options: {
          "Ville": "المدينة",
          "Plage": "الشاطئ",
          "Road-trip": "رحلة برية",
          "Famille": "عائلية",
          "Business": "أعمال",
        },
      },
      personnes: {
        label: "عدد الأشخاص",
        short: "الأشخاص",
        options: {
          "1–2": "1–2",
          "3–4": "3–4",
          "5+": "5+",
        },
      },
      priorite: {
        label: "أولويتكم",
        short: "الأولوية",
        options: {
          "Économique": "اقتصادية",
          "Confort": "راحة",
          "Premium": "فخامة",
          "Espace": "مساحة",
        },
      },
    },
    criteriaKicker: "معاييرك",
    findCar: "اعثر على سيارتي",
    modify: "تعديل",
    cta: "عرض توصيتنا",
    resultsLabel: "السيارات المتاحة",
    fuelLabels: {
      essence: "بنزين",
      diesel: "ديزل",
      hybride: "هجين",
      électrique: "كهربائية",
      electric: "كهربائية",
    },
    seatsLabel: "مقاعد",
    recommendationFlag: "توصيتنا",
    advisorWhatsapp:
      "مرحباً، أرغب في حجز {car} من أجل {trip}، {people} أشخاص، الأولوية {priority}.",
    advisorWhatsappLabel: "واتساب",
    advisorWhatsappAria: "الحجز عبر واتساب وفق معاييري",
    alsoAvailable: "خيارات أخرى متاحة",
    perDay: "/ يوم",
    viewAllFleet: "عرض كل الأسطول",
    seeVehicle: "عرض هذه السيارة",
    brandsShortNote: "العلامات مذكورة على سبيل الإشارة فقط",
    advisorRows: [
      {
        id: "arrival",
        title: "سأصل إلى الرباط",
        carType: "سيدان مريحة بصندوق أمتعة واسع",
        criteria: ["المطار", "2–4 أشخاص", "راحة"],
      },
      {
        id: "discover",
        title: "سأستكشف الرباط",
        carType: "سيارة مدينة مرنة للتنقل والركن",
        criteria: ["المدينة", "1–2 أشخاص", "اقتصادية"],
      },
      {
        id: "escapade",
        title: "رحلة قصيرة",
        carType: "مدمجة متعددة الاستعمالات للساحل",
        criteria: ["الساحل", "3–4 أشخاص", "مرونة"],
      },
      {
        id: "roadtrip",
        title: "رحلة طويلة عبر الطريق",
        carType: "سيارة SUV رحبة للمسافات الطويلة",
        criteria: ["الطريق", "4–5 أشخاص", "مساحة"],
      },
    ],
  },
  showroom: {
    eyebrow: "المعرض",
    title: "أدِر الأسطول بيدك.",
    subtitle: "بلمسة واحدة تظهر السيارة التالية. اختر السيارة التي تشبهك.",
    pause: "إيقاف التمرير التلقائي مؤقتًا",
    play: "استئناف التمرير التلقائي",
    wheelLabel: "المعرض: عجلة السيارات المتاحة. استعمل السهمين للأعلى وللأسفل لتغيير السيارة.",
  },
  carOfMonth: {
    eyebrow: "سيارة الشهر",
    subtitle: "تعرّفوا على سيارة واردة في الأسطول.",
    tagline: "اسحبوا المؤشر للمقارنة بين الصورتين.",
    hint: "اسحب لرؤية المقصورة",
    exterior: "الخارج",
    interior: "الداخل",
    sliderLabel: "قارن بين الخارج والداخل",
    exteriorAlt: "بيجو 208 رمادية، منظر أمامي",
    interiorAlt: "مقصورة بيجو 208: مقود GT وشاشة لمس",
    specs: {
      seats: "المقاعد",
      gearbox: "ناقل الحركة",
      fuel: "الوقود",
      luggage: "الأمتعة",
    },
    availableNow: "متاحة حالياً",
    whatsappMsg: "مرحباً، أود الاستفسار عن توفر السيارة {car}.",
    whatsappDates: "التواريخ المطلوبة: من {from} إلى {to}.",
  },
  process: {
    eyebrow: "مسار الحجز",
    title: "إرسال الطلب في ثلاث خطوات",
    desc: "حددوا المعايير، واطلعوا على السيارات المطابقة، ثم أرسلوا الطلب عبر الإنترنت.",
    steps: [
      { title: "اختاروا الأماكن والتواريخ", desc: "أدخلوا الأماكن المتاحة وفترة الإيجار المطلوبة." },
      { title: "راجعوا السيارات المطابقة", desc: "تعرض نتائج البحث السيارات المطابقة والسعر المحسوب للفترة." },
      { title: "أرسلوا الطلب", desc: "أكملوا البيانات المطلوبة؛ ويتحقق النظام مجددًا من التوفر والسعر." },
    ],
    stepper: {
      previous: "السابق",
      next: "متابعة",
      finish: "إنهاء",
      listLabel: "خطوات الحجز",
      stepLabel: "الخطوة {n}: {title}",
      live: "الخطوة {n} من {total}",
    },
  },
  atouts: {
    title: "مزايا تصنع الفرق",
    subtitle: "أسعار شفافة، حجز بسيط، ومساعدة سريعة في كل خطوة من خطوات الكراء.",
    cardFleet: {
      text: "سيارات مُعتنى بها وأسعار واضحة",
      aria: "عرض أسطول السيارات",
      imgAlt: "سيارة بيجو 208 سوداء من أسطول Ahmed Red Cars، من الأمام",
    },
    cardBooking: {
      title: "احجز بدون بطاقة ائتمان",
      text: "ابتداءً من 300 درهم لليوم، مع إلغاء مجاني حتى 24 ساعة.",
      aria: "احجز سيارة بدون بطاقة ائتمان",
    },
    cardWhatsapp: {
      title: "راحة وطمأنينة",
      text: "مساعدة عبر واتساب 7/7 في كل مرحلة من الكراء.",
      aria: "تواصل مع الوكالة عبر واتساب",
    },
    livingContract: {
      headerTitle: "Ahmed Red Cars · عقد",
      headerNumber: "رقم 0001",
      stepperLabel: "بنود العقد",
      articles: {
        art1: {
          code: "بند 1",
          title: "بدون بطاقة ائتمان",
          desc: "إلغاء مجاني حتى 24 ساعة.",
        },
        art2: {
          code: "بند 2",
          title: "صفر أوراق",
          desc: "عقد رقمي 100\u202F%.",
        },
        art3: {
          code: "بند 3",
          title: "سعر نهائي شامل الضريبة",
          desc: "ابتداءً من 300 درهم/اليوم، بلا مفاجآت.",
        },
        art4: {
          code: "بند 4",
          title: "مساعدة 7/7",
          desc: "رد عبر واتساب في كل خطوة.",
        },
      },
      footerSigned: "موقَّع إلكترونيًا",
      stampLine1: "Ahmed",
      stampLine2: "Red Cars",
      sample: {
        title: "نموذج عقد",
        fictionalBadge: "بيانات افتراضية",
        signedBadge: "موقَّع ✓",
        fields: {
          renter: { label: "المستأجر", value: "سارة بنعلي" },
          vehicle: { label: "السيارة", value: "Peugeot 208" },
          dates: { label: "من / إلى", value: "12 إلى 15 نونبر" },
          total: { label: "المجموع شامل الضريبة", value: "900 درهم" },
        },
      },
    },
    brands: {
      label: "العلامات المتوفرة",
      note: "العلامات المذكورة للتوضيح فقط، وهي ملك لأصحابها.",
    },
  },
  reassurance: {
    label: "ضمانات",
    items: ["الأسعار شاملة الضريبة ومعروضة مسبقًا", "إلغاء مجاني حتى 24 ساعة", "مساعدة عبر واتساب 7/7", "بدون بطاقة ائتمان"],
  },
  moreThanARental: {
    title: "أكثر من مجرد تأجير",
    items: [
      { title: "أسعار شفافة", desc: "السعر شامل الضريبة معروض مسبقاً، دون رسوم خفية." },
      { title: "التوفر في الوقت الحقيقي", desc: "تُحدَّث السيارات ومواعيدها مباشرة." },
      { title: "مساعدة 7 أيام في الأسبوع", desc: "فريق متاح على واتساب قبل وأثناء وبعد الإيجار." },
    ],
  },
  ride3Steps: {
    title: "انطلق في 3 خطوات",
    steps: [
      { title: "اختر الأماكن والتواريخ", desc: "المطار، محطة القطار، الفندق أو العنوان : أنت تختار." },
      { title: "اختر سيارتك", desc: "قارن بين الموديلات وأسعارها النهائية بكل سهولة." },
      { title: "استلم مفاتيحك", desc: "سيارتك بانتظارك، جاهزة للانطلاق." },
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
    desc: "معلومات حول البحث عن السيارات وإرسال الطلبات.",
    items: [
      { q: "كيف أبحث عن سيارة؟", a: "اختروا أماكن وتواريخ الاستلام والتسليم في نموذج الحجز. تأخذ نتائج البحث في الاعتبار المعايير المدخلة والتوفر خلال الفترة المطلوبة." },
      { q: "أين أرى السعر؟", a: "يُحسب السعر وفق السيارة والمدة المختارتين، ويُعاد التحقق منه عند إرسال الطلب." },
      { q: "هل يتم التحقق من التوفر؟", a: "نعم. يتحقق النظام من السيارة والتواريخ المطلوبة قبل تسجيل الحجز." },
      { q: "كيف أرسل طلبًا لشركة؟", a: "استخدموا نموذج الطلبات المهنية وأدخلوا اسم الشركة ورقم هاتف. يمكنكم إضافة تفاصيل أخرى." },
      { q: "ما اللغات المتاحة؟", a: "الموقع متاح بالفرنسية والإنجليزية والعربية، ويتوافق العرض مع اتجاه القراءة من اليمين إلى اليسار في العربية." },
    ],
  },
  finalCta: {
    eyebrow: "هل أنتم مستعدون للبدء؟",
    title: "ابحثوا عن السيارة المناسبة",
    desc: "تصفحوا الأسطول وابدؤوا البحث حسب تواريخ الإيجار.",
    cta: "عرض الأسطول والحجز",
  },
  contact: {
    eyebrow: "اتصل بنا",
    title: "اتصلوا بالوكالة",
    desc: "استخدموا معلومات الاتصال المهيأة للوكالة أو أرسلوا رسالة عبر النموذج.",
    sectionTitle: "أرسلوا رسالة إلى الوكالة",
    message: "استخدموا هذا النموذج لإرسال رسالتكم إلى الوكالة.",
    coordinates: "معلومات الاتصال",
    address: "العنوان",
    phone: "الهاتف",
    email: "البريد الإلكتروني",
    hours: "أوقات العمل",
    deliveryTitle: "التوصيل والاستلام",
    deliveryDesc: "نوصل سيارتك إلى المطار أو محطة القطار أو الفندق أو المنزل في الرباط وسلا. الدار البيضاء عند الطلب.",
    zones: ["مطار الرباط-سلا", "وسط الرباط", "محطة الرباط", "الدار البيضاء (عند الطلب)"],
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
      sentDesc: "شكرًا {name}. أُرسلت رسالتكم إلى الوكالة.",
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
    title: "Ahmed Red Cars",
    desc: "اكتشفوا الأسطول المنشور وأدوات البحث والحجز المتاحة على هذا الموقع.",
    sectionEyebrow: "طريقة عمل الموقع",
    sectionTitle: "من البحث إلى إرسال الطلب",
    sectionDesc: "يعرض الموقع السيارات، ويدعم البحث وفق المعايير المختارة، ويرسل الطلبات المقدمة عبر النماذج.",
    values: [
      { title: "الأسطول", desc: "تصفحوا صفحات السيارات والبيانات المنشورة من الوكالة." },
      { title: "البحث", desc: "اختاروا المعايير والفترة للبحث عن السيارات المطابقة." },
      { title: "الطلب", desc: "يرسل النموذج الإلكتروني المعلومات المدخلة إلى نظام الحجز." },
    ],
    stepsEyebrow: "المسار الإلكتروني",
    stepsTitle: "ثلاث خطوات لإعداد الطلب",
    steps: [
      { title: "تصفحوا السيارات", desc: "راجعوا صفحات السيارات والبيانات المعروضة في القائمة." },
      { title: "اختاروا التواريخ", desc: "ابحثوا عن السيارات المطابقة للفترة المختارة واطلعوا على السعر المحسوب." },
      { title: "أرسلوا الطلب", desc: "أكملوا النموذج لإرسال طلب حجز." },
    ],
  },
  servicesPage: {
    eyebrow: "الخدمات والطلبات",
    title: "أدوات الموقع لإعداد طلبكم",
    desc: "تصفحوا الأسطول وابحثوا حسب التواريخ وأرسلوا طلب حجز أو عرض سعر للشركات.",
    processEyebrow: "المسار الإلكتروني",
    processTitle: "خطوات الطلب",
  },
  faqPage: {
    eyebrow: "الأسئلة الشائعة",
    title: "أسئلة متكررة",
    desc: "كل ما تحتاج معرفته قبل كراء سيارتك.",
  },
  fleet: {
    eyebrow: "الأسطول",
    summary: "{n} سيارات · ابتداءً من {prix} درهم في اليوم",
    title: "سياراتنا",
    desc: "اختر السيارة المناسبة لاحتياجك.",
    filters: "التصفية",
    reset: "إعادة تعيين",
    category: "الفئة",
    all: "الكل",
    allCategories: "جميع الفئات",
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
    sortPriceAsc: "ترتيب: السعر تصاعديًا",
    sortPriceDesc: "ترتيب: السعر تنازليًا",
    sortNewest: "ترتيب: الأحدث",
    filterShort: {
      categories: "الفئات",
      priceAsc: "السعر ↑",
      priceDesc: "السعر ↓",
      newest: "الأحدث",
    },
    results: "سيارة",
    countMany: "{n} سيارات",
    countOne: "سيارة واحدة",
    seeVehicle: "عرض هذه السيارة",
    photoNote: "الصور غير تعاقدية: تعرض الطراز وليس بالضرورة السيارة المسلَّمة.",
    viewMode: "طريقة العرض",
    viewList: "قائمة",
    viewGrid: "شبكة",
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
    editShort: "تعديل",
    cardTotalTTC: "المجموع {amount} شامل الضريبة",
    vehicleCount: {
      zero: "0 سيارة",
      one: "سيارة واحدة",
      two: "سيارتان",
      few: "{n} سيارات",
      many: "{n} سيارة",
      other: "{n} سيارة",
    },
    durationDays: {
      zero: "0 يوم",
      one: "يوم واحد",
      two: "يومان",
      few: "{n} أيام",
      many: "{n} يوم",
      other: "{n} يوم",
    },
    staleNotice: "تغيّرت معاييرك — أعد البحث للحصول على توفر محدّث.",
    priceForPeriod: "إجمالي الفترة",
    exclOptions: "بدون خيارات",
    oneWayNote: "يمكنكم إدخال عنوان مختلف لإعادة السيارة؛ وتبقى التفاصيل بحاجة إلى تأكيد.",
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
      "محطة الرباط-المدينة",
      "الرباط — أكدال",
    ],
    locationPicker: {
      cities: ["الدار البيضاء", "الرباط", "الدار البيضاء", "الرباط", "الدار البيضاء", "الرباط", "الرباط"],
      short: [
        "مطار محمد الخامس",
        "مطار الرباط-سلا",
        "وسط المدينة",
        "وسط المدينة",
        "محطة كازا-فواياجور",
        "محطة الرباط-المدينة",
        "أكدال",
      ],
      popularHeading: "الأماكن الشائعة",
      popularLabels: [
        "مطار الرباط-سلا",
        "محطة الرباط-المدينة",
        "وسط المدينة",
        "أكدال",
        "الدار البيضاء",
      ],
      searchPlaceholder: "ابحث عن مطار أو محطة أو حي…",
      clearSearch: "مسح البحث",
      noResults: "لم يتم العثور على أي مكان",
    },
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
    discountBadge: "تم تطبيق خصم 10%",
    discountMissingDays: "بقي {n} يوم (أيام) فقط للاستفادة من خصم 10%",
    discountLine: "خصم 10% (ابتداءً من 7 أيام)",
    onboarding: {
      titles: ["نظّم كراءك", "متى تنطلق؟", "رحلتك جاهزة"],
      subtitles: ["اختر مكان الاستلام والإرجاع.", "عطلة قصيرة أم رحلة أطول؟ الخيار لك.", "بقي فقط اختيار سيارتك."],
      sameLocation: "نفس المكان",
      duration: "مدة الإيجار",
      durations: ["يوم واحد", "يومان", "3 أيام", "أسبوع"],
      filters: ["الكل", "اقتصادية", "دفع رباعي", "أوتوماتيكية"],
      date: "التاريخ",
      time: "الوقت",
      datePlaceholder: "اختر تاريخًا",
      chooseDates: "اختر تواريخك",
      tripAndTimes: "مكان الإرجاع والأوقات",
      search: "عرض السيارات المتاحة",
      searchNote: "يُبحث عن التوفر للفترة المحددة.",
      reassurance: ["إلغاء مجاني حتى 24 ساعة · مساعدة طوال الأسبوع", "بدون رسوم خفية · بدون بطاقة ائتمان"],
      confirmed: "الفترة مؤكدة",
      errors: {
        pickup: "يرجى اختيار مكان الاستلام.",
        dropoff: "يرجى اختيار مكان الإرجاع.",
        startDate: "يرجى اختيار تاريخ الاستلام.",
        endDate: "يرجى اختيار تاريخ الإرجاع.",
        startTime: "يرجى اختيار وقت الاستلام.",
        endTime: "يرجى اختيار وقت الإرجاع.",
        dateOrder: "يجب أن يكون تاريخ الإرجاع بعد تاريخ الاستلام.",
        timeOrder: "يجب أن يكون وقت الإرجاع بعد وقت الاستلام.",
      },
      tripSwitchLabel: "نوع الرحلة",
      tripSwitchSame: "العودة إلى نفس المكان",
      tripSwitchOneWay: "الإعادة في مكان آخر",
      swapLocations: "تبديل مكان الاستلام والإعادة",
      editDatesLocations: "تعديل التواريخ والأماكن",
      backToStep: "الرجوع إلى الخطوة {step}: {title}",
    },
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
    terms: "معلومات حول الطلب",
    termsList: [
      "المعلومات المعروضة عن السيارة مأخوذة من سجلها المنشور.",
      "يُحتسب السعر حسب السيارة والفترة المحددتين.",
      "يتم التحقق من التوفر للتواريخ المطلوبة.",
      "يرسل النموذج الطلب إلى نظام الحجز.",
    ],
    bookThis: "احجز هذه السيارة",
    tarif: "السعر ابتداءً من",
    discountFrom7: "خصم 10% على جميع الأيام ابتداءً من 7 أيام · {price} / يوم شامل الضريبة",
    vatIncluded: "ضريبة 20% مشمولة",
    fuel: "الوقود",
    transmission: "ناقل الحركة",
    seats: "المقاعد",
    doors: "الأبواب",
    year: "السنة",
    mileage: "الأميال",
    photoPending: "الصورة قريبًا",
    photoAlt: "{name}، صورة {n}",
    yourDates: "تواريخك",
    forDays: "{n} أيام",
    total: "المجموع",
    totalHint: "يُحتسب المجموع انطلاقًا من التواريخ المختارة.",
    similar: "سيارات مشابهة",
    whatsapp: "واتساب",
  },
  confirmation: {
    title: "تم تسجيل الطلب",
    lead: "تم تسجيل طلبك. احتفظ بهذا المرجع للرجوع إليه.",
    reference: "المرجع",
    summary: "الملخص",
    depart: "الانطلاق",
    retour: "العودة",
    pickup: "الاستلام",
    dropoff: "الإعادة",
    duration: "المدة",
    totalTTC: "المجموع شاملاً الضريبة",
    vehicle: "المركبة",
    question: "لأي استفسار، اتصل بنا على",
    detailsUnavailable: "التفاصيل غير متوفرة. إذا أُنشئ هذا الطلب للتو، فحدّث الصفحة.",
    viewFleet: "عرض الأسطول",
    backHome: "العودة إلى الرئيسية",
    whatsappContact: "تواصلوا معنا عبر واتساب",
    totalToPayOnSite: "المجموع المستحق عند الاستلام",
    backToFleet: "العودة إلى الأسطول",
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
    termsText: "بتوقيعه، يقرّ المستأجر بأنه تسلّم السيارة في حالة جيدة، ويلتزم بإرجاعها في الموعد المحدد، ويقبل الشروط العامة لكراء Ahmed Red Cars الخاضعة للقانون المغربي.",
    back: "رجوع",
  },
  legal: {
    eyebrow: "معلومات قانونية",
    title: "الإشعارات القانونية",
    desc: "المعلومات القانونية والتنظيمية — Ahmed Red Cars",
    breadcrumbA11y: "مسار التنقل",
    placeholder: "[يُستكمل لاحقًا]",
    country: "المغرب",
    editorTitle: "ناشر الموقع",
    editorDesc:
      "يُنشِر هذا الموقع الجهة المشار إليها أدناه. المعلومات غير المؤكَّدة بعد معلَّمة بعبارة «يُستكمل لاحقًا».",
    fRaisonSociale: "الاسم القانوني للشركة",
    fNomCommercial: "الاسم التجاري",
    fFormeJuridique: "الشكل القانوني",
    fAdresseSiege: "عنوان المقر الاجتماعي",
    fVille: "المدينة",
    fPays: "البلد",
    fTelephone: "الهاتف",
    fEmail: "البريد الإلكتروني",
    fIf: "المعرِّف الجبائي (IF)",
    fIce: "المعرِّف الموحَّد للمؤسسة (ICE)",
    fRc: "السجل التجاري (RC)",
    fCnss: "الضمان الاجتماعي (CNSS) — إن وُجد",
    activityTitle: "النشاط",
    activityText:
      "يُنشَر هذا الموقع في إطار نشاط تأجير السيارات. يعرض الموقع أسطول الوكالة، ويتيح تقديم طلب حجز عبر الإنترنت، ويجمع المعلومات العملية المفيدة للعملاء.",
    directorTitle: "مدير النشر",
    directorNameLabel: "الاسم:",
    hostingTitle: "الاستضافة",
    hostingDesc: "يُستضاف هذا الموقع لدى الجهة المشار إليها أدناه.",
    fHost: "المُستضيف",
    fHostAddress: "العنوان",
    fHostSite: "الموقع الإلكتروني",
    ipTitle: "الملكية الفكرية",
    ipText:
      "جميع العناصر المكوِّنة لهذا الموقع — النصوص، الهوية البصرية، الشعار، الصور، الرسوم وغيرها من العناصر الأصلية — محمية بحق الملكية الفكرية. تُمنع إعادة إنتاجها أو عرضها أو تكييفها، كليًا أو جزئيًا، دون إذن كتابي مسبق، مع مراعاة الاستثناءات المنصوص عليها في القانون المعمول به.",
    dataTitle: "المعطيات الشخصية",
    dataText:
      "قد تُعالَج المعطيات الشخصية المرسَلة عبر هذا الموقع (خاصة عند تقديم طلب حجز أو إرسال رسالة تواصل) للأغراض التالية:",
    dataPurposes: [
      "إدارة الحجوزات؛",
      "التواصل مع العملاء؛",
      "تقديم خدمة التأجير؛",
      "المساعدة ومتابعة العملاء.",
    ],
    dataOutro: "لمزيد من المعلومات، اطّلعوا على",
    privacyLabel: "سياسة الخصوصية",
    privacySoon: "الصفحة قيد الإعداد",
    cookiesTitle: "ملفات تعريف الارتباط (Cookies)",
    cookiesText:
      "لا يستخدم هذا الموقع أي ملفات تعريف ارتباط إعلانية ولا أدوات لقياس الزيارات. عند التصفح، يُحفَظ ملف تعريف ارتباط تقني واحد فقط (arc_lang) على جهازكم، ويقتصر دوره على تذكُّر تفضيل اللغة (الفرنسية / العربية). مدة حفظه سنة واحدة، ولا يتضمن أي معطيات شخصية. يمكنكم حذفه في أي وقت من إعدادات المتصفح.",
    liabilityTitle: "المسؤولية",
    liabilityText1:
      "المعلومات المنشورة على هذا الموقع تُقدَّم على سبيل الإرشاد وقد تتغيّر. تحرص Ahmed Red Cars على دقتها وتوافرها، دون أن تضمن الوصول غير المنقطع إلى الموقع.",
    liabilityText2:
      "قد تُوجِّه الروابط المتوفرة في الموقع إلى مواقع خارجية لا تخضع لسيطرة Ahmed Red Cars، التي لا تتحمل مسؤولية محتواها.",
    contactTitle: "التواصل",
    contactQuestion: "لديكم سؤال بخصوص المعلومات القانونية؟",
    contactText:
      "فريق Ahmed Red Cars في خدمتكم لأي توضيح يتعلق بالمعلومات المنشورة في هذه الصفحة.",
    contactCta: "تواصلوا معنا",
  },

  // ------------------------------------------------------------
  // Textes auparavant écrits en dur dans les composants.
  // ------------------------------------------------------------
  footer: {
    navAria: "روابط أسفل الصفحة",
    navTitle: "التنقل",
    servicesTitle: "الخدمات",
    informationTitle: "معلومات",
    citiesTitle: "المدن",
    legalTitle: "قانوني",
    serviceAirport: "التوصيل إلى المطار والفندق",
    serviceAssistance: "مساعدة 7/7",
    serviceConcierge: "كونسيرج واتساب",
    cityAirports: "المطارات",
    legalNotice: "الإشعارات القانونية",
    legalPrivacy: "المعطيات الشخصية",
    legalCookies: "ملفات تعريف الارتباط",
    bookCta: "احجز الآن",
    whatsappCta: "واتساب",
  },
  a11y: {
    carousel: "عرض دوّار",
    slide: "شريحة",
    slideN: "{n} من {total}",
    heroImages: "صور الواجهة",
    heroImageN: "الصورة {n} من {total}",
    mainNav: "التنقل الرئيسي",
    closeMenu: "إغلاق القائمة",
    callAgency: "اتصل بالوكالة",
    callNumber: "اتصل بالرقم {phone}",
    removeFilter: "إزالة الفلتر: {label}",
    vehicleN: "السيارة {n}",
    vehicleNOf: "السيارة {n} من {total}",
    specs: "المواصفات",
    vehicleAlt: "{name} — كراء سيارة {category} لدى Ahmed Red Cars",
    logoAlt: "Ahmed Red Cars — شعار سيارة حمراء",
    reservationHeroAlt: "سيارة رياضية فاخرة عند الغسق على طريق مبلل — أسطول Ahmed Red Cars الفاخر",
    datePlaceholder: "يوم/شهر/سنة",
    gallery: "معرض صور السيارة",
    galleryOpen: "تكبير الصورة",
    galleryClose: "إغلاق التكبير",
    galleryPrev: "الصورة السابقة",
    galleryNext: "الصورة التالية",
  },
  testimonialsUi: {
    region: "آراء العملاء",
    choose: "اختيار رأي",
    itemN: "الرأي {n} من {total}",
    prev: "الرأي السابق",
    next: "الرأي التالي",
    stars: "٥ من ٥ نجوم",
    source: "تقييم Google",
    verified: "موثّق",
    quoteOpen: "« ",
    quoteClose: " »",
  },
  homeExtra: {
    ratingAria: "تقييم 4.8 من 5، أكثر من 250 تقييماً",
    ratingCount: "250+ تقييم",
    fromPricePerDay: "ابتداءً من {price} درهم / يوم",
    hoursValue: "8:00 – 20:00",
  },
  bookingForm: {
    stepLocations: "أماكن الاستلام والإرجاع",
    pickupRequired: "مكان الاستلام *",
    dropoffRequired: "مكان الإرجاع *",
    stepDates: "التواريخ والأوقات",
    liveAvailability: "التوفر المباشر",
    startDateShort: "تاريخ الاستلام *",
    startTimeShort: "وقت الاستلام *",
    endDateShort: "تاريخ الإرجاع *",
    endTimeShort: "وقت الإرجاع *",
    chosenVehicle: "السيارة المختارة",
    yourChoice: "اختياركم",
    dailyRate: "السعر اليومي",
    dayShort: "يوم",
    requiredFields: "الحقول المميزة بـ * إلزامية",
    identity: "الهوية",
    contactGroup: "التواصل",
    email: "البريد الإلكتروني",
    emailPh: "name@email.com",
    defaultLicenseCountry: "المغرب",
    defaultNationality: "مغربية",
    documents: "الوثائق",
    secondDriverTitle: "السائق الثاني",
    secondDriverToggle: "إضافة سائق ثانٍ",
    secondDriverFree: "مجاني · دون أي تغيير في السعر.",
    secondDriverIdNumber: "البطاقة الوطنية / جواز السفر",
    secondDriverIdNumberPh: "رقم البطاقة الوطنية أو جواز السفر",
    secondDriverSummaryLabel: "السائق الثاني:",
    secondDriverErrors: {
      secondDriverFirstNameRequired: "الاسم الشخصي للسائق الثاني مطلوب.",
      secondDriverLastNameRequired: "الاسم العائلي للسائق الثاني مطلوب.",
      secondDriverIdNumberRequired: "رقم البطاقة الوطنية أو جواز السفر للسائق الثاني مطلوب.",
      secondDriverLicenseNumberRequired: "رقم رخصة القيادة للسائق الثاني مطلوب.",
      secondDriverPhoneInvalid: "رقم هاتف السائق الثاني غير صالح.",
    },
    message: "رسالة",
    finalConfirmation: "التأكيد النهائي",
    finalCheck: "راجعوا ملخص الحجز قبل التأكيد. بدون أي رسوم خفية.",
    pickupShort: "الاستلام",
    returnShort: "الإرجاع",
    securePayment: "لا يوجد دفع عبر الإنترنت · الأداء عند الاستلام · ضريبة 20% مشمولة",
    formNav: "التنقل بين خطوات الاستمارة",
    selected: "مختارة",
    priceSummary: "ملخص السعر",
    dailyRateTTC: "السعر اليومي شامل الضريبة",
    deposit: "الضمان",
    noHiddenFees: "بدون رسوم خفية",
    totalPayOnPickup: "المجموع شامل الضريبة المستحق عند الاستلام",
    depositDetailed: "الضمان المحدد: {price}",
    noOnlinePayment: "لا يوجد دفع عبر الإنترنت · الأداء عند الاستلام · ضريبة 20% مشمولة",
    discountProgressSingular: "بقي {n} يوم للاستفادة من خصم 10%",
    discountProgressPlural: "بقي {n} أيام للاستفادة من خصم 10%",
    discountApplied: "تم تطبيق خصم 10%",
    vatIncluded: "ضريبة 20% مشمولة",
    discountLine: "خصم 10% (ابتداءً من 7 أيام)",
    finalSummary: "الملخص النهائي",
    pickupLabel: "الاستلام:",
    returnLabel: "الإرجاع:",
    vehicleLabel: "السيارة:",
    guarantees: [
      "ضريبة 20% مشمولة في السعر المعروض",
      "إلغاء مجاني حتى 24 ساعة قبل الموعد",
      "مساعدة على الطريق طوال أيام الأسبوع",
    ],
    changeVehicle: "تغيير السيارة",
    miniSummaryDuration: "{n} أيام",
    miniSummaryPrice: "{price} شامل الضريبة",
    durationLabel: "{n} أيام",
    economyLabel: "التوفير {price}",
    whatsappContact: "تواصلوا معنا عبر واتساب",
    reservationRecorded: "تم تسجيل طلب الحجز",
    reservationRecordedLead: "تم تسجيل طلبكم تحت المرجع {reference}. المبلغ الموضح: {total}.",
    customerErrors: {
      firstNameRequired: "الاسم الشخصي مطلوب.",
      lastNameRequired: "الاسم العائلي مطلوب.",
      phoneRequired: "رقم الهاتف مطلوب.",
      phoneInvalid: "رقم الهاتف غير صالح.",
      emailRequired: "البريد الإلكتروني مطلوب.",
      emailInvalid: "البريد الإلكتروني غير صالح.",
      cinRequired: "رقم البطاقة الوطنية مطلوب.",
      passportRequired: "رقم جواز السفر مطلوب لغير المغاربة.",
      licenseRequired: "رقم رخصة القيادة مطلوب.",
      nationalityInvalid: "يرجى اختيار جنسية صالحة.",
      tooLong: "{field}: القيمة طويلة جداً.",
      invalid: "{field}: القيمة غير صالحة.",
    },
    errors: {
      firstName: "يرجى إدخال الاسم الشخصي.",
      lastName: "يرجى إدخال الاسم العائلي.",
      phone: "يرجى إدخال رقم الهاتف.",
      timeOrder: "يجب أن يكون وقت الإرجاع بعد وقت الاستلام.",
    },
    optionDescriptions: {
      gps: "نظام ملاحة",
      baby_seat: "مقعد أطفال آمن ومعتمد",
      additional_driver: "سائق ثانٍ مرخّص له",
      unlimited_km: "بدون حد للمسافة المقطوعة",
      full_insurance: "تحمّل مخفّض وتغطية موسّعة",
      airport_pickup: "الاستلام في المطار",
      roof_box: "مساحة إضافية للأمتعة",
    },
  },
  errors: {
    network: "خطأ في الاتصال. حاولوا مرة أخرى.",
    generic: "حدث خطأ. حاولوا مرة أخرى.",
    send: "حدث خطأ أثناء الإرسال. حاولوا مرة أخرى.",
    tooManyRequests: "طلبات كثيرة جدًا. حاولوا مجددًا بعد لحظات.",
    invalidRequest: "حقول ناقصة أو غير صالحة",
    serviceUnavailable: "خدمة الحجز غير متاحة مؤقتًا. حاولوا مجددًا بعد بضع دقائق.",
    notFound: "السيارة غير موجودة",
    blacklisted: "لا يمكن إتمام هذا الطلب عبر الإنترنت. يرجى التواصل مع الوكالة.",
  },
  notFound: {
    kicker: "خطأ 404",
    title: "الصفحة غير موجودة",
    text: "الصفحة التي تبحثون عنها غير موجودة أو تم نقلها.",
    home: "العودة إلى الرئيسية",
    fleet: "عرض الأسطول",
  },
  signaturePage: {
    tooManyTitle: "طلبات كثيرة جدًا",
    tooManyText: "يرجى الانتظار لحظات قبل المحاولة من جديد.",
    unavailableTitle: "الخدمة غير متاحة",
    unavailableText: "خدمة التوقيع غير متاحة مؤقتًا. يرجى التواصل مع الوكالة.",
    invalidTitle: "رابط غير صالح",
    invalidText: "رابط التوقيع هذا غير صالح أو منتهي الصلاحية. تواصلوا مع الوكالة للحصول على رابط جديد.",
    contactAgency: "التواصل مع الوكالة",
  },
  vehicleData: {
    categories: {
      "Citadine": "سيارة مدينة",
      "Berline": "سيدان",
      "SUV": "SUV",
      "Premium": "فاخرة",
      "Utilitaire": "نفعية",
      "Économique": "اقتصادية",
      "Compacte": "مدمجة",
      "Monospace": "عائلية",
      "Luxe": "فخمة",
      "4x4": "رباعية الدفع",
    },
    colors: {
      "noir": "أسود",
      "noire": "أسود",
      "blanc": "أبيض",
      "blanche": "أبيض",
      "blanc alpin": "أبيض ألبي",
      "gris": "رمادي",
      "grise": "رمادي",
      "gris métallisé": "رمادي معدني",
      "bleu nuit": "أزرق داكن",
      "bleu": "أزرق",
      "bleue": "أزرق",
      "rouge": "أحمر",
      "argent": "فضي",
      "argenté": "فضي",
      "argentée": "فضي",
      "beige": "بيج",
      "marron": "بني",
      "vert": "أخضر",
      "verte": "أخضر",
      "orange": "برتقالي",
      "jaune": "أصفر",
      "bordeaux": "عنابي",
    },
  },
  seo: {
    siteTitleSuffix: "طلب كراء سيارة",
    siteDescription: "تصفّحوا السيارات المنشورة، وابحثوا حسب التواريخ، وأرسلوا طلب حجز عبر موقع Ahmed Red Cars.",
    ogDescription: "اطّلعوا على سجلات السيارات والمعلومات المنشورة، ثم ابحثوا حسب الفترة التي تختارونها.",
    keywords: ["Ahmed Red Cars", "كراء السيارات", "معلومات السيارات", "البحث حسب التواريخ", "طلب حجز"],
    about: { title: "حول الموقع", description: "تعرفوا على طريقة استخدام الموقع لعرض السيارات والبحث حسب التواريخ وإرسال الطلبات." },
    contact: { title: "اتصلوا بنا", description: "اطّلعوا على بيانات التواصل المضبوطة للوكالة أو أرسلوا رسالة عبر النموذج." },
    faq: { title: "الأسئلة الشائعة", description: "إجابات حول عرض السيارات والبحث حسب التواريخ وإرسال الطلبات." },
    legal: { title: "الإشعارات القانونية", description: "الإشعارات القانونية لموقع Ahmed Red Cars: الناشر، النشاط، مدير النشر، الاستضافة، الملكية الفكرية، المعطيات الشخصية، ملفات تعريف الارتباط والتواصل." },
    services: { title: "الخدمات والطلبات", description: "اطّلعوا على الخدمات ونماذج الطلب المتاحة على موقع Ahmed Red Cars." },
    fleet: { title: "السيارات", description: "اطّلعوا على سجلات السيارات والمعلومات المنشورة من الوكالة." },
    vehicle: {
      title: "معلومات {name} ({year})",
      description: "سجل السيارة {name} ({year}): {category} · {fuel} · {transmission} · {seats} مقاعد. السعر المعروض: {price} في اليوم.",
      fallbackTitle: "سيارة",
      jsonLdDescription: "{category} {year}",
    },
    reservation: {
      title: "طلب بخصوص {name}",
      description: "اطّلعوا على معلومات {name} ({year}) وأرسلوا طلبًا. السعر المعروض: {price} في اليوم شامل الضريبة.",
      fallbackTitle: "طلب حجز",
    },
    confirmation: { title: "الطلب {reference}", description: "تم تسجيل طلب الحجز الخاص بكم. شكرًا!" },
    signature: { title: "توقيع عقد الكراء", description: "وقّعوا عقد كراء السيارة إلكترونيًا." },
  },
};

export const dictionaries: Record<Locale, Dictionary> = { fr, ar, en };

/** Remplace les variables `{nom}` d'un libellé : fill("{n} sur {total}", { n: 1, total: 3 }). */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}
