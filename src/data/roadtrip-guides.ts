import type { RouteLocale } from "@/lib/i18n-routing";

/** Editorial draft. Distances, driving times and seasonal claims require review
 * before publication. Vehicle IDs refer to the fleet export; runtime data is
 * the sole source for prices, status, specifications and links. */
export type GuideTranslation = {
  title: string;
  hook: string;
  summary: string[];
  road: string;
  difficulty: string;
  season: string;
  steps: { title: string; text: string }[];
  seoTitle: string;
  seoDescription: string;
};

export type RoadtripGuide = {
  slug: string;
  departure: "rabat-sale" | "casablanca";
  days: number;
  vehicleId: string;
  /** A neutral existing site image, not a photograph of the destination. */
  image: string;
  stops: string[];
  translations: Record<RouteLocale, GuideTranslation>;
};

export const roadtripGuides: readonly RoadtripGuide[] = [
  {
    slug: "rabat-chefchaouen", departure: "rabat-sale", days: 2,
    vehicleId: "cmtp4mh76000hr0xh9oyhttto", image: "/travel-card-roadtrip.jpg",
    stops: ["Rabat", "Chefchaouen", "Rabat"],
    translations: {
      fr: { title: "Rabat et Chefchaouen", hook: "Deux jours pour rejoindre la ville bleue et revenir à Rabat.", summary: ["Départ et retour à Rabat-Salé.", "Une nuit sur place laisse du temps pour explorer à pied.", "Prévoir du temps pour les routes en relief.", "Vérifier le stationnement avant l’arrivée."], road: "Routes interurbaines et relief", difficulty: "Modérée", season: "À confirmer", steps: [
        {title: "Rabat-Salé → Chefchaouen", text: "Partez de Rabat-Salé vers Chefchaouen. Prévoyez une marge pour les pauses et les conditions de circulation."},
        {title: "Chefchaouen → Rabat-Salé", text: "Consacrez une partie de la journée à la ville avant le retour. Choisissez un départ qui laisse le temps de conduire de jour."}
      ], seoTitle: "Rabat à Chefchaouen en voiture", seoDescription: "Préparez une escapade de Rabat à Chefchaouen : étapes, conseils de conduite et choix du véhicule." },
      ar: { title: "من الرباط إلى شفشاون", hook: "يومان للوصول إلى المدينة الزرقاء والعودة إلى الرباط.", summary: ["الانطلاق والعودة من الرباط وسلا.", "المبيت في شفشاون يتيح وقتاً للتجول سيراً.", "اترك وقتاً إضافياً للطرق في المناطق المرتفعة.", "تحقق من موقف السيارة قبل الوصول."], road: "طرق بين المدن ومناطق مرتفعة", difficulty: "متوسطة", season: "قيد التحقق", steps: [
        {title: "الرباط وسلا ← شفشاون", text: "انطلق من الرباط وسلا باتجاه شفشاون. خصص وقتاً للاستراحة واحسب ظروف السير."},
        {title: "شفشاون ← الرباط وسلا", text: "تجوّل في المدينة قبل العودة. اختر موعد الانطلاق بحيث تقود خلال النهار."}
      ], seoTitle: "من الرباط إلى شفشاون بالسيارة", seoDescription: "خطط لرحلة من الرباط إلى شفشاون مع مراحل الطريق ونصائح القيادة واختيار السيارة." },
      en: { title: "Rabat and Chefchaouen", hook: "Two days to reach the blue city and return to Rabat.", summary: ["Start and finish in Rabat-Salé.", "An overnight stay leaves time to explore on foot.", "Allow extra time for roads through hilly terrain.", "Check parking arrangements before arrival."], road: "Intercity roads and hills", difficulty: "Moderate", season: "To be confirmed", steps: [
        {title: "Rabat-Salé → Chefchaouen", text: "Leave Rabat-Salé for Chefchaouen. Allow time for breaks and traffic conditions."},
        {title: "Chefchaouen → Rabat-Salé", text: "Spend part of the day in town before returning. Set off with enough time to drive in daylight."}
      ], seoTitle: "Rabat to Chefchaouen by car", seoDescription: "Plan a trip from Rabat to Chefchaouen with route stages, driving advice and a vehicle choice." }
    }
  },
  {
    slug: "casablanca-essaouira-cote", departure: "casablanca", days: 4,
    vehicleId: "cmtp4mh78000lr0xhogjdvejk", image: "/travel-card-discover.jpg",
    stops: ["Casablanca", "Oualidia", "Safi", "Essaouira", "Casablanca"],
    translations: {
      fr: {title: "De Casablanca à Essaouira par la côte", hook: "Une boucle atlantique par Oualidia et Safi.", summary: ["Départ et retour à Casablanca.", "Une étape à Oualidia avant Essaouira.", "Passage par Safi sur le trajet.", "Le retour demande une journée dédiée."], road: "Routes côtières et interurbaines", difficulty: "Modérée", season: "À confirmer", steps: [
        {title: "Casablanca → Oualidia", text: "Rejoignez Oualidia depuis Casablanca. Gardez du temps pour les pauses en chemin."}, {title: "Oualidia → Safi → Essaouira", text: "Poursuivez vers Essaouira en passant par Safi. Vérifiez le tracé et les conditions de circulation avant le départ."}, {title: "Essaouira", text: "Laissez la voiture et découvrez la ville à pied. Renseignez-vous sur le stationnement adapté à votre séjour."}, {title: "Essaouira → Casablanca", text: "Prévoyez la journée pour le retour. Vérifiez la durée du trajet avant de fixer votre heure de départ."}
      ], seoTitle: "Casablanca à Essaouira par la côte", seoDescription: "Organisez un trajet de Casablanca à Essaouira via Oualidia et Safi, avec étapes et conseils pratiques."},
      ar: {title: "من الدار البيضاء إلى الصويرة عبر الساحل", hook: "رحلة أطلسية تمر بالوليدية وآسفي.", summary: ["الانطلاق والعودة من الدار البيضاء.", "توقف في الوليدية قبل الوصول إلى الصويرة.", "مرور بآسفي على الطريق.", "خصص يوماً للعودة."], road: "طرق ساحلية وبين المدن", difficulty: "متوسطة", season: "قيد التحقق", steps: [
        {title: "الدار البيضاء ← الوليدية", text: "توجه من الدار البيضاء إلى الوليدية. اترك وقتاً للاستراحة على الطريق."}, {title: "الوليدية ← آسفي ← الصويرة", text: "واصل إلى الصويرة مروراً بآسفي. تحقق من مسار الطريق وظروف السير قبل الانطلاق."}, {title: "الصويرة", text: "اترك السيارة واستكشف المدينة سيراً. تحقق من موقف مناسب خلال إقامتك."}, {title: "الصويرة ← الدار البيضاء", text: "خصص اليوم للعودة. تحقق من مدة الطريق قبل تحديد موعد المغادرة."}
      ], seoTitle: "من الدار البيضاء إلى الصويرة عبر الساحل", seoDescription: "خطط لرحلتك من الدار البيضاء إلى الصويرة عبر الوليدية وآسفي، مع مراحل الطريق ونصائح عملية."},
      en: {title: "Casablanca to Essaouira along the coast", hook: "An Atlantic loop via Oualidia and Safi.", summary: ["Start and finish in Casablanca.", "Stop in Oualidia before Essaouira.", "Pass through Safi on the way.", "Keep a day for the return journey."], road: "Coastal and intercity roads", difficulty: "Moderate", season: "To be confirmed", steps: [
        {title: "Casablanca → Oualidia", text: "Travel from Casablanca to Oualidia. Leave time for breaks on the way."}, {title: "Oualidia → Safi → Essaouira", text: "Continue to Essaouira via Safi. Check the route and traffic conditions before setting off."}, {title: "Essaouira", text: "Leave the car and explore the city on foot. Check suitable parking for your stay."}, {title: "Essaouira → Casablanca", text: "Allow the day for your return. Check the journey time before choosing when to leave."}
      ], seoTitle: "Casablanca to Essaouira along the coast", seoDescription: "Plan a Casablanca to Essaouira road trip via Oualidia and Safi, with stages and practical advice."}
    }
  },
  {
    slug: "villes-imperiales-rabat-fes-marrakech", departure: "rabat-sale", days: 7,
    vehicleId: "cmtp4mh78000lr0xhogjdvejk", image: "/travel-card-discover.jpg",
    stops: ["Rabat", "Meknès", "Volubilis", "Fès", "Marrakech", "Rabat"],
    translations: {
      fr: {title: "Les villes impériales en voiture", hook: "Reliez Rabat, Meknès, Fès et Marrakech à votre rythme.", summary: ["Boucle au départ de Rabat-Salé.", "Étapes à Meknès, Fès et Marrakech.", "Volubilis est une visite proposée depuis Meknès.", "La liaison Fès–Marrakech doit être vérifiée avant réservation."], road: "Grands axes et traversées urbaines", difficulty: "Soutenue", season: "À confirmer", steps: [
        {title: "Rabat → Meknès", text: "Prenez la route pour Meknès. Prévoyez du temps pour vous installer et découvrir la ville."}, {title: "Meknès → Volubilis → Fès", text: "Passez par Volubilis avant de rejoindre Fès. Vérifiez l'accès et les horaires du site avant votre visite."}, {title: "Fès", text: "Consacrez la journée à Fès. Choisissez un stationnement adapté avant de poursuivre à pied."}, {title: "Fès → Marrakech", text: "Cette liaison est à vérifier avant le départ. Si la conduite est trop longue pour votre rythme, ajoutez une halte ou une nuit."}, {title: "Marrakech", text: "Décidez de votre programme sur place. Laissez du temps pour circuler et stationner."}, {title: "Marrakech et environs", text: "Gardez cette journée souple pour la ville ou ses environs. Vérifiez tout trajet supplémentaire avant de partir."}, {title: "Marrakech → Rabat", text: "Rejoignez Rabat. Vérifiez la durée et les péages éventuels selon l'itinéraire choisi."}
      ], seoTitle: "Villes impériales du Maroc en voiture", seoDescription: "Préparez un circuit entre Rabat, Meknès, Fès et Marrakech, avec des étapes pour organiser votre trajet."},
      ar: {title: "المدن الإمبراطورية بالسيارة", hook: "اكتشف الرباط ومكناس وفاس ومراكش بوتيرتك.", summary: ["رحلة دائرية تنطلق من الرباط وسلا.", "محطات في مكناس وفاس ومراكش.", "زيارة وليلي مقترحة انطلاقاً من مكناس.", "تحقق من رحلة فاس إلى مراكش قبل الحجز."], road: "محاور رئيسية وطرق داخل المدن", difficulty: "مرتفعة نسبياً", season: "قيد التحقق", steps: [
        {title: "الرباط ← مكناس", text: "توجه إلى مكناس. خصص وقتاً للاستقرار واكتشاف المدينة."}, {title: "مكناس ← وليلي ← فاس", text: "مرّ بوليلي قبل التوجه إلى فاس. تحقق من الوصول ومواعيد الموقع قبل الزيارة."}, {title: "فاس", text: "خصص اليوم لفاس. اختر موقفاً مناسباً قبل متابعة التجول سيراً."}, {title: "فاس ← مراكش", text: "تحقق من هذه المرحلة قبل الانطلاق. إذا كان وقت القيادة طويلاً عليك، أضف محطة أو ليلة."}, {title: "مراكش", text: "اختر برنامجك في المدينة. اترك وقتاً للتنقل وإيقاف السيارة."}, {title: "مراكش وما حولها", text: "اترك اليوم مرناً للمدينة أو محيطها. تحقق من أي رحلة إضافية قبل الانطلاق."}, {title: "مراكش ← الرباط", text: "عد إلى الرباط. تحقق من مدة الطريق والرسوم المحتملة بحسب المسار المختار."}
      ], seoTitle: "المدن الإمبراطورية في المغرب بالسيارة", seoDescription: "خطط لرحلة بين الرباط ومكناس وفاس ومراكش، مع مراحل واضحة لتنظيم الطريق."},
      en: {title: "Morocco's imperial cities by car", hook: "Connect Rabat, Meknès, Fes and Marrakech at your own pace.", summary: ["A round trip from Rabat-Salé.", "Stops in Meknès, Fes and Marrakech.", "Volubilis is a suggested visit from Meknès.", "Check the Fes to Marrakech leg before booking."], road: "Major roads and city driving", difficulty: "Demanding", season: "To be confirmed", steps: [
        {title: "Rabat → Meknès", text: "Drive to Meknès. Leave time to settle in and explore the city."}, {title: "Meknès → Volubilis → Fes", text: "Visit Volubilis before continuing to Fes. Check access and opening times before your visit."}, {title: "Fes", text: "Spend the day in Fes. Choose suitable parking before exploring on foot."}, {title: "Fes → Marrakech", text: "Check this leg before setting off. If the drive is too long for your pace, add a stop or an overnight stay."}, {title: "Marrakech", text: "Choose your own plans in the city. Allow time for traffic and parking."}, {title: "Marrakech and surroundings", text: "Keep this day flexible for the city or its surroundings. Check any additional drive before leaving."}, {title: "Marrakech → Rabat", text: "Return to Rabat. Check travel time and any tolls for your chosen route."}
      ], seoTitle: "Morocco's imperial cities by car", seoDescription: "Plan a road trip between Rabat, Meknès, Fes and Marrakech, with stages to organize your journey."}
    }
  },
  {
    slug: "casablanca-marrakech-haut-atlas", departure: "casablanca", days: 4,
    vehicleId: "cmtp4mh77000jr0xhmu28bzzo", image: "/travel-card-roadtrip.jpg",
    stops: ["Casablanca", "Marrakech", "Haut Atlas", "Marrakech", "Casablanca"],
    translations: {
      fr: {title: "Marrakech et le Haut Atlas", hook: "Depuis Casablanca, associez Marrakech à une journée de montagne.", summary: ["Départ et retour à Casablanca.", "Une journée à Marrakech.", "Destination de montagne à choisir selon les conditions.", "Itinéraire sur routes goudronnées uniquement."], road: "Grands axes et route de montagne", difficulty: "Soutenue", season: "À confirmer selon les conditions", steps: [
        {title: "Casablanca → Marrakech", text: "Rejoignez Marrakech depuis Casablanca. Prévoyez des pauses et vérifiez les péages éventuels."}, {title: "Marrakech", text: "Consacrez la journée à la ville. Prévoyez votre stationnement avant de poursuivre à pied."}, {title: "Marrakech → Haut Atlas → Marrakech", text: "Choisissez une destination accessible par route goudronnée après vérification des conditions. Circulez de jour et renoncez si les conditions ne conviennent pas."}, {title: "Marrakech → Casablanca", text: "Prenez la route du retour. Vérifiez le temps de trajet avant votre départ."}
      ], seoTitle: "Marrakech et le Haut Atlas en voiture", seoDescription: "Préparez un séjour au départ de Casablanca, avec Marrakech et une journée sur les routes du Haut Atlas."},
      ar: {title: "مراكش والأطلس الكبير", hook: "من الدار البيضاء إلى مراكش ويوم في الجبال.", summary: ["الانطلاق والعودة من الدار البيضاء.", "يوم في مراكش.", "اختر الوجهة الجبلية وفق الظروف.", "المسار على طرق معبدة فقط."], road: "محاور رئيسية وطريق جبلي", difficulty: "مرتفعة نسبياً", season: "يتحدد حسب الظروف", steps: [
        {title: "الدار البيضاء ← مراكش", text: "توجه من الدار البيضاء إلى مراكش. خطط للاستراحات وتحقق من الرسوم المحتملة."}, {title: "مراكش", text: "خصص اليوم للمدينة. رتب موقف السيارة قبل التجول سيراً."}, {title: "مراكش ← الأطلس الكبير ← مراكش", text: "اختر وجهة تصل إليها عبر طريق معبدة بعد التحقق من الظروف. قد نهاراً وأجّل الرحلة إذا لم تكن الظروف مناسبة."}, {title: "مراكش ← الدار البيضاء", text: "ابدأ رحلة العودة. تحقق من مدة الطريق قبل المغادرة."}
      ], seoTitle: "مراكش والأطلس الكبير بالسيارة", seoDescription: "خطط لرحلة من الدار البيضاء تشمل مراكش ويوماً على طرق الأطلس الكبير."},
      en: {title: "Marrakech and the High Atlas", hook: "From Casablanca, pair Marrakech with a day in the mountains.", summary: ["Start and finish in Casablanca.", "Spend a day in Marrakech.", "Choose a mountain destination according to conditions.", "Use paved roads only."], road: "Major roads and mountain road", difficulty: "Demanding", season: "To be confirmed for conditions", steps: [
        {title: "Casablanca → Marrakech", text: "Drive from Casablanca to Marrakech. Allow for breaks and check possible tolls."}, {title: "Marrakech", text: "Spend the day in the city. Arrange parking before exploring on foot."}, {title: "Marrakech → High Atlas → Marrakech", text: "Choose a destination reached by paved roads after checking conditions. Drive in daylight and postpone if conditions are unsuitable."}, {title: "Marrakech → Casablanca", text: "Set off on the return journey. Check the travel time before leaving."}
      ], seoTitle: "Marrakech and the High Atlas by car", seoDescription: "Plan a trip from Casablanca, including Marrakech and a day on High Atlas roads."}
    }
  }
] as const;

export function guideBySlug(slug: string): RoadtripGuide | undefined {
  return roadtripGuides.find((guide) => guide.slug === slug);
}
