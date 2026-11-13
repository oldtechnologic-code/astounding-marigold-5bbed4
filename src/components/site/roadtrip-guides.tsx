import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GuideImage } from "@/components/site/guide-image";
import { PhotoCard } from "@/components/site/photo-card";
import { VehicleImage } from "@/components/site/vehicle-card";
import { roadtripGuides, type RoadtripGuide } from "@/data/roadtrip-guides";
import { localizedPath, type RouteLocale } from "@/lib/i18n-routing";
import { formatMAD } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";
import "./roadtrip-guides.css";

const copy = {
  fr: { eyebrow:"Guides de road-trip", line1:"Choisissez votre route.", before:"Découvrez le ", accent:"Maroc", all:"Voir tous les guides", intro:"Des itinéraires au départ de Rabat-Salé et Casablanca pour préparer votre trajet et choisir votre véhicule.", duration:"Durée", departure:"Départ", allOptions:"Tous", weekend:"Week-end", medium:"3 à 5 jours", long:"7 jours et plus", filter:"Filtrer", days:"jours", back:"Accueil", brief:"En bref", itinerary:"Itinéraire jour par jour", day:"Jour", distance:"Distance et temps de conduite à vérifier", route:"Type de route", season:"Saison", difficulty:"Difficulté", map:"Schéma de l’itinéraire", mapNote:"Schéma indicatif, sans échelle.", openMap:"Ouvrir dans Google Maps", mapsPending:"Destination de montagne à préciser avant de tracer le parcours.", practical:"Conseils pratiques", advisory:"À titre indicatif", advice:["Anticipez le carburant et les pauses, surtout avant une étape éloignée des villes.","Vérifiez les péages et l’itinéraire avant le départ.","Privilégiez la conduite de jour et vérifiez la météo, particulièrement en montagne.","Confirmez avec l’agence les documents et conditions de location applicables."], vehicle:"Voiture recommandée", vehicleUnavailable:"Ce véhicule n’est pas disponible actuellement. Consultez la flotte pour une alternative.", seeFleet:"Voir la flotte", details:"Voir la fiche", book:"Réserver ce véhicule", perDay:"/ jour TTC", faq:"Questions fréquentes", qa:[{q:"Quand partir ?",a:"Vérifiez la météo et les conditions locales avant de fixer les dates."},{q:"Combien de temps prévoir pour conduire ?",a:"Les distances et temps de trajet doivent être vérifiés selon le parcours et les conditions du jour."},{q:"Que faut-il prévoir pour la location ?",a:"Confirmez les documents et conditions applicables auprès de l’agence avant de réserver."},{q:"Peut-on modifier les étapes ?",a:"Oui. Vérifiez le nouvel itinéraire et les conditions de location avant de partir."}], others:"Autres guides", cta:"Découvrir la flotte", imageAlt:"Illustration générique de voyage au Maroc", pending:"Contenu éditorial à vérifier avant publication.", apply:"Appliquer" },
  ar: { eyebrow:"أدلة الرحلات البرية", line1:"اختر طريقك.", before:"اكتشف ", accent:"المغرب", all:"استعرض جميع الأدلة", intro:"مسارات تنطلق من الرباط وسلا والدار البيضاء لمساعدتك في تخطيط الطريق واختيار السيارة.", duration:"المدة", departure:"الانطلاق", allOptions:"الكل", weekend:"عطلة نهاية الأسبوع", medium:"من ٣ إلى ٥ أيام", long:"٧ أيام فأكثر", filter:"تصفية", days:"أيام", back:"الرئيسية", brief:"باختصار", itinerary:"البرنامج يوماً بيوم", day:"اليوم", distance:"المسافة ووقت القيادة قيد التحقق", route:"نوع الطريق", season:"الموسم", difficulty:"الصعوبة", map:"مخطط المسار", mapNote:"مخطط توضيحي غير مرسوم بمقياس.", openMap:"افتح في خرائط Google", mapsPending:"ستحدد الوجهة الجبلية قبل رسم المسار.", practical:"نصائح عملية", advisory:"للاسترشاد فقط", advice:["خطط للوقود والاستراحات، خاصة قبل المراحل البعيدة عن المدن.","تحقق من الطريق والرسوم المحتملة قبل الانطلاق.","فضّل القيادة نهاراً وتحقق من الطقس، خصوصاً في الجبال.","أكد مع الوكالة الوثائق وشروط الإيجار المطلوبة."], vehicle:"السيارة المقترحة", vehicleUnavailable:"هذه السيارة غير متاحة حالياً. تصفح الأسطول لاختيار بديل.", seeFleet:"استعرض الأسطول", details:"عرض التفاصيل", book:"احجز هذه السيارة", perDay:"/ اليوم شامل الضريبة", faq:"أسئلة شائعة", qa:[{q:"متى أسافر؟",a:"تحقق من الطقس والظروف المحلية قبل تحديد التواريخ."},{q:"كم يستغرق الطريق؟",a:"تحقق من المسافات ووقت القيادة بحسب المسار وظروف اليوم."},{q:"ماذا أحتاج للاستئجار؟",a:"أكد الوثائق والشروط المطلوبة مع الوكالة قبل الحجز."},{q:"هل يمكن تغيير المراحل؟",a:"نعم. تحقق من المسار الجديد وشروط الإيجار قبل الانطلاق."}], others:"أدلة أخرى", cta:"اكتشف الأسطول", imageAlt:"صورة توضيحية عامة للسفر في المغرب", pending:"محتوى تحريري يحتاج إلى التحقق قبل النشر.", apply:"تطبيق" },
  en: { eyebrow:"Road trip guides", line1:"Choose your route.", before:"Discover ", accent:"Morocco", all:"View all guides", intro:"Routes from Rabat-Salé and Casablanca to help you plan the drive and choose your vehicle.", duration:"Duration", departure:"Departure", allOptions:"All", weekend:"Weekend", medium:"3 to 5 days", long:"7 days or more", filter:"Filter", days:"days", back:"Home", brief:"At a glance", itinerary:"Day-by-day itinerary", day:"Day", distance:"Distance and driving time to be checked", route:"Road type", season:"Season", difficulty:"Difficulty", map:"Route diagram", mapNote:"Illustrative diagram, not to scale.", openMap:"Open in Google Maps", mapsPending:"Choose a mountain destination before mapping this route.", practical:"Practical advice", advisory:"For guidance only", advice:["Plan fuel stops and breaks, especially before travelling away from cities.","Check tolls and your route before setting off.","Prefer daylight driving and check the weather, especially in the mountains.","Confirm required documents and rental conditions with the agency."], vehicle:"Recommended car", vehicleUnavailable:"This vehicle is not currently available. Browse the fleet for an alternative.", seeFleet:"View fleet", details:"View details", book:"Book this vehicle", perDay:"/ day incl. tax", faq:"Frequently asked questions", qa:[{q:"When should I go?",a:"Check the weather and local conditions before choosing dates."},{q:"How long is the drive?",a:"Check distances and driving times for your route and the conditions on the day."},{q:"What do I need to rent?",a:"Confirm the required documents and conditions with the agency before booking."},{q:"Can I change the stages?",a:"Yes. Check the revised route and rental conditions before setting off."}], others:"Other guides", cta:"Explore the fleet", imageAlt:"Generic illustration of travel in Morocco", pending:"Editorial content requires review before publication.", apply:"Apply" }
} as const;

function path(locale: RouteLocale, suffix = "") { return localizedPath(`/guides${suffix}`, locale); }
function departureName(id: RoadtripGuide["departure"]) { return id === "rabat-sale" ? "Rabat-Salé" : "Casablanca"; }

export function GuideCards({ guides, locale }: { guides: readonly RoadtripGuide[]; locale: RouteLocale }) {
  const t = copy[locale];
  return <ul className="rt-cards">{guides.map((guide, index) => <li key={guide.slug} className="rt-cards__item">
    <PhotoCard href={path(locale, `/${guide.slug}`)} ariaLabel={guide.translations[locale].title} badge={<span aria-hidden="true">{String(index + 1).padStart(2,"0")}</span>} title={<>{guide.translations[locale].title}<small className="rt-card-meta">{guide.days} {t.days} · {t.distance}</small></>} photo={<div className="arc-intent__photo"><GuideImage src={guide.image} alt="" sizes="(max-width: 767px) 85vw, 33vw" /></div>} />
  </li>)}</ul>;
}

export function RoadtripHome({ locale }: { locale: RouteLocale }) {
  const t = copy[locale];
  return <section className="rt-section" aria-labelledby="rt-home-heading"><div className="rt-shell">
    <p className="rt-eyebrow">{t.eyebrow}</p><h2 id="rt-home-heading" className="rt-title">{t.line1}<br />{t.before}<em>{t.accent}</em>.</h2>
    <GuideCards guides={roadtripGuides} locale={locale} />
    <Link href={path(locale)} className="rt-button">{t.all}<ArrowRight className="rtl-flip" aria-hidden="true" /></Link>
  </div></section>;
}

export function GuideIndex({ locale, duration, departure }: { locale: RouteLocale; duration?: string; departure?: string }) {
  const t = copy[locale];
  const filtered = roadtripGuides.filter(g => (!departure || departure === g.departure) && (!duration || (duration === "weekend" && g.days <= 2) || (duration === "3-5" && g.days >= 3 && g.days <= 5) || (duration === "7-plus" && g.days >= 7)));
  return <main className="rt-shell rt-page"><h1 className="rt-title">{t.eyebrow}</h1><p className="rt-intro">{t.intro}</p>
    <form action={path(locale)} className="rt-filters"><label>{t.duration}<select name="duration" defaultValue={duration || ""}><option value="">{t.allOptions}</option><option value="weekend">{t.weekend}</option><option value="3-5">{t.medium}</option><option value="7-plus">{t.long}</option></select></label>
    <label>{t.departure}<select name="departure" defaultValue={departure || ""}><option value="">{t.allOptions}</option><option value="rabat-sale">Rabat-Salé</option><option value="casablanca">Casablanca</option></select></label><button type="submit" className="rt-button">{t.apply}</button></form>
    <GuideCards guides={filtered} locale={locale} /></main>;
}

export function GuidePage({ guide, locale, vehicles }: { guide: RoadtripGuide; locale: RouteLocale; vehicles: PublicVehicle[] }) {
  const t = copy[locale], tr = guide.translations[locale];
  const vehicle = vehicles.find(v => v.id === guide.vehicleId);
  const available = vehicle && isVehicleBookable(vehicle.status);
  const slug = vehicle ? vehicleSlug(vehicle) : "";
  const labels = specLabels(locale);
  const others = roadtripGuides.filter(g => g.slug !== guide.slug).slice(0, 2);
  const mapStops = guide.stops;
  const mapUrl = guide.slug === "casablanca-marrakech-haut-atlas" ? null : `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(mapStops[0])}&destination=${encodeURIComponent(mapStops[mapStops.length - 1])}&waypoints=${encodeURIComponent(mapStops.slice(1,-1).join("|"))}&travelmode=driving`;
  return <main className="rt-page"><nav className="rt-shell rt-breadcrumb" aria-label={locale === "fr" ? "Fil d’Ariane" : locale === "ar" ? "مسار التنقل" : "Breadcrumb"}><Link href={localizedPath("/", locale)}>{t.back}</Link><span aria-hidden="true"> / </span><Link href={path(locale)}>{t.eyebrow}</Link><span aria-hidden="true"> / </span><span aria-current="page">{tr.title}</span></nav>
    <header className="rt-hero"><GuideImage src={guide.image} alt={t.imageAlt} priority /><div className="rt-hero__shade"/><div className="rt-hero__content rt-shell"><h1>{tr.title}</h1><p>{tr.hook}</p><ul className="rt-facts"><li>{guide.days} {t.days}</li><li>{t.distance}</li><li>{t.season}: {tr.season}</li><li>{tr.road}</li></ul></div></header>
    <div className="rt-shell rt-body"><p className="rt-review">{t.pending}</p><section><h2>{t.brief}</h2><ul>{tr.summary.map(s => <li key={s}>{s}</li>)}</ul><p>{t.difficulty}: {tr.difficulty}</p></section>
    <section><h2>{t.itinerary}</h2><ol className="rt-steps">{tr.steps.map((step,i) => <li key={step.title}><span>{t.day} {i+1}</span><h3>{step.title}</h3><p>{step.text}</p><small>{t.distance}</small></li>)}</ol></section>
    <section><h2>{t.map}</h2><p>{t.mapNote}</p><svg className="rt-map" role="img" aria-label={mapStops.join(" → ")} viewBox={`0 0 600 ${Math.max(120,mapStops.length * 50)}`}>
      <line x1={locale === "ar" ? 565 : 35} y1="25" x2={locale === "ar" ? 565 : 35} y2={25 + (mapStops.length-1)*50} stroke="currentColor" strokeWidth="2" />
      {mapStops.map((stop,i) => <g key={`${stop}-${i}`}><circle cx={locale === "ar" ? 565 : 35} cy={25+i*50} r="6" fill="currentColor"/><text x={locale === "ar" ? 545 : 55} y={30+i*50} textAnchor={locale === "ar" ? "end" : "start"} direction={locale === "ar" ? "rtl" : "ltr"}>{stop}</text></g>)}
    </svg>{mapUrl ? <a className="rt-link" href={mapUrl} target="_blank" rel="noopener noreferrer">{t.openMap}</a> : <p>{t.mapsPending}</p>}</section>
    <section><h2>{t.practical}</h2><p>{t.advisory}</p><ul>{t.advice.map(s => <li key={s}>{s}</li>)}</ul></section>
    <section><h2>{t.vehicle}</h2>{vehicle ? <div className="rt-vehicle"><div className="rt-vehicle__image"><VehicleImage vehicle={vehicle} className="size-full" sizes="(max-width: 767px) 100vw, 480px" /></div><div><h3>{vehicle.brand.trim()} {vehicle.model.trim()}</h3><ul><li>{labels.trans(vehicle.transmission) || vehicle.transmission}</li><li>{labels.fuel(vehicle.fuelType) || vehicle.fuelType}</li><li>{labels.seats(vehicle.seats)}</li></ul><p><strong>{formatMAD(vehicle.category.basePriceDay, locale)}</strong> {t.perDay}</p><Link className="rt-link" href={localizedPath(`/vehicules/${slug}`, locale)}>{t.details}</Link>{available ? <Link className="rt-button" href={localizedPath(`/reservation/${slug}`,locale)}>{t.book}</Link> : <p>{t.vehicleUnavailable}</p>}</div></div> : <p>{t.vehicleUnavailable}</p>}<Link className="rt-link" href={localizedPath("/vehicules",locale)}>{t.seeFleet}</Link></section>
    <section><h2>{t.faq}</h2>{t.qa.map(item => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</section>
    <section><h2>{t.others}</h2><GuideCards guides={others} locale={locale}/></section><Link className="rt-button" href={localizedPath("/vehicules",locale)}>{t.cta}</Link></div></main>;
}

export { copy as guideCopy };
