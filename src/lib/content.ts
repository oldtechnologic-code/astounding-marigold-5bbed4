import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Clock3,
  CreditCard,
  FileText,
  MapPin,
  MessageCircle,
  Plane,
  TrainFront,
  Wrench,
  CarFront,
  PhoneCall,
  Route,
} from "lucide-react";

export interface Testimonial {
  name: string;
  role: string;
  quote: string;
  rating: number;
}

export const testimonials: Testimonial[] = [
  {
    name: "Youssef El Amrani",
    role: "Professionnel · Casablanca",
    quote:
      "Service impeccable, véhicule récent et propre, prise en charge rapide. Réservation en ligne simple et efficace.",
    rating: 5,
  },
  {
    name: "Sophie Dubois",
    role: "Touriste · France",
    quote:
      "Location sans difficulté au Maroc. Équipe accueillante, tarifs clairs et contrat transparent. Véhicule parfait pour nos déplacements.",
    rating: 5,
  },
  {
    name: "Karim Berrada",
    role: "Entrepreneur · Rabat",
    quote:
      "Je loue régulièrement pour mes déplacements professionnels. Suivi sérieux et disponibilité fiable. Service de qualité.",
    rating: 5,
  },
];

export interface FaqItem {
  q: string;
  a: string;
}

export const faqItems: FaqItem[] = [
  {
    q: "Quels documents faut-il ?",
    a: "Marocains : CIN et permis de conduire valides. Étrangers : passeport et permis international (ou permis étranger valide). Une caution est demandée selon la catégorie du véhicule.",
  },
  {
    q: "Quel âge minimum ?",
    a: "21 ans, avec au moins 1 an de permis. 2 ans de permis pour les SUV.",
  },
  {
    q: "Les prix incluent-ils la TVA ?",
    a: "Oui, les prix affichés sont TTC (TVA 20 % incluse). Le détail HT et TVA apparaît avant la confirmation.",
  },
  {
    q: "Puis-je annuler ?",
    a: "Oui, gratuitement jusqu'à 24 h avant la prise en charge. Au-delà, des frais peuvent s'appliquer.",
  },
  {
    q: "Le kilométrage est-il limité ?",
    a: "Kilométrage illimité sur la plupart des véhicules. Les exceptions sont indiquées sur la fiche du véhicule.",
  },
  {
    q: "Livrez-vous le véhicule ?",
    a: "Oui, à l'aéroport Rabat-Salé, dans les gares, à l'hôtel ou à domicile à Rabat et Salé. Casablanca sur demande.",
  },
];

export interface ServiceItem {
  title: string;
  desc: string;
  icon: LucideIcon;
}

export const services: ServiceItem[] = [
  { title: "Location à la journée", desc: "Louez à la durée souhaitée, avec tarifs dégressifs dès 3 jours.", icon: Clock3 },
  { title: "Longue durée", desc: "Formules avantageuses dès 7 jours, idéales pour les professionnels.", icon: Route },
  { title: "Livraison aéroport et hôtel", desc: "Votre véhicule vous attend à l'aéroport ou à votre hôtel. Prise en charge simplifiée.", icon: MapPin },
  { title: "Véhicules récents et entretenus", desc: "Flotte moderne, contrôlée et entretenue pour votre sécurité et votre confort.", icon: Wrench },
  { title: "Options et accessoires", desc: "Siège bébé, GPS, conducteur additionnel, coffre de toit : les options utiles à votre trajet.", icon: CarFront },
  { title: "Assistance routière", desc: "Assistance réactive et aide routière tout au long de votre location.", icon: PhoneCall },
];

/**
 * POINTS DE PRISE EN CHARGE DU SÉLECTEUR D'ACCUEIL — Rabat–Salé, et rien
 * d'autre. Casablanca (aéroport Mohammed V, centre-ville, Casa-Voyageurs)
 * est VOLONTAIREMENT ABSENTE de cette liste : le sélecteur s'adresse au
 * bassin de l'agence. Le tunnel de réservation, lui, garde sa liste
 * complète (`booking.pickupLocations`).
 *
 * Une entrée par point, DANS LE MÊME ORDRE que `pickupZone.spots`
 * (lib/messages.ts, fr puis ar) : l'icône est appariée par index, comme
 * `services` l'est avec `t.services.items`.
 *
 * `bookingIndex` est l'index du lieu ÉQUIVALENT dans
 * `booking.pickupLocations` (même ordre dans les deux langues) : il permet
 * au sélecteur de pré-remplir le formulaire de réservation. `-1` = le lieu
 * n'existe pas encore dans le tunnel (ex. « Salé ») ; le formulaire garde
 * alors sa valeur courante au lieu d'en imposer une fausse.
 */
export interface PickupSpotMeta {
  icon: LucideIcon;
  bookingIndex: number;
}

export const pickupSpots: PickupSpotMeta[] = [
  { icon: Plane, bookingIndex: 1 }, // Aéroport de Rabat-Salé
  { icon: TrainFront, bookingIndex: 5 }, // Gare de Rabat
  { icon: MapPin, bookingIndex: 3 }, // Centre-ville de Rabat
  { icon: Building2, bookingIndex: -1 }, // Salé
];

export interface AdvantageItem {
  title: string;
  desc: string;
  icon: LucideIcon;
}

export const advantages: AdvantageItem[] = [
  { title: "Prix clairs", desc: "Le total TTC est affiché avant la confirmation. Options et caution indiquées à l'avance.", icon: FileText },
  { title: "Voitures récentes", desc: "Contrôlées et nettoyées avant chaque location.", icon: CarFront },
  { title: "Sans carte de crédit", desc: "Réservez en ligne sans carte de crédit. La caution est réglée à la remise du véhicule (espèces ou virement, selon la catégorie).", icon: CreditCard },
  { title: "Toujours joignables", desc: "Une équipe disponible sur WhatsApp avant, pendant et après votre location.", icon: MessageCircle },
];

export interface ProcessStep {
  step: string;
  title: string;
  desc: string;
}

export const bookingProcess: ProcessStep[] = [
  { step: "01", title: "Choisissez le lieu et les dates", desc: "Aéroport, gare, centre-ville ou hôtel." },
  { step: "02", title: "Choisissez votre voiture", desc: "Le prix total TTC s'affiche immédiatement." },
  { step: "03", title: "Confirmez et partez", desc: "Envoyez votre CIN ou passeport et votre permis. Nous confirmons par WhatsApp." },
];

export const pickupLocations = [
  "Aéroport Mohammed V — Casablanca",
  "Aéroport de Rabat-Salé",
  "Centre-ville de Casablanca",
  "Centre-ville de Rabat",
  "Gare Casa-Voyageurs",
  "Gare de Rabat",
];

/**
 * REGROUPEMENT DU SÉLECTEUR DE LIEU PAR VILLE — PRÉSENTATION UNIQUEMENT.
 *
 * Chaque entrée est la liste des INDEX de `booking.pickupLocations`
 * (même ordre dans les trois langues) qui appartiennent à la même ville.
 * L'ordre des groupes est l'ordre d'affichage : Rabat d'abord (bassin de
 * l'agence), puis Casablanca.
 *
 * Aucune valeur n'est modifiée : le sélecteur affiche un nom court
 * (`booking.locationPicker.short`, même index) mais continue d'envoyer
 * `pickupLocations[index]`, comme avant.
 */
export const bookingLocationGroups: number[][] = [
  [1, 3, 5], // Rabat — aéroport, centre-ville, gare
  [0, 2, 4], // Casablanca — aéroport, centre-ville, gare
];

/**
 * LIEUX PROPOSÉS PAR DÉFAUT — Rabat-Salé.
 *
 * L'aéroport Mohammed V (Casablanca) n'est plus le choix d'office : le site
 * s'adresse d'abord à Rabat-Salé. On stocke des INDEX plutôt que des chaînes,
 * parce que la liste est traduite (`booking.pickupLocations`, fr puis ar, dans
 * le même ordre) : un libellé codé en dur deviendrait invalide — et le
 * <select> s'afficherait vide — dès que le visiteur change de langue.
 *
 *   index 1 → « Aéroport de Rabat-Salé » / « مطار الرباط-سلا »
 *   index 3 → « Centre-ville de Rabat »  / « وسط الرباط »
 *
 * À garder aligné avec `pickupLocations` ci-dessus et avec
 * `booking.pickupLocations` dans lib/messages.ts (fr + ar).
 */
export const DEFAULT_PICKUP_INDEX = 1;
export const DEFAULT_DROPOFF_INDEX = 3;

/** Renvoie le lieu à l'index demandé, avec repli sûr sur la première entrée. */
export function locationAt(list: string[], index: number): string {
  return list[index] ?? list[0] ?? "";
}

// =========== Options tarifées (catalogue) ===========
export interface VehicleOption {
  id: string;
  label: string;
  pricePerDayHT: number; // MAD HT / jour
  description?: string;
}

export const vehicleOptions: VehicleOption[] = [
  { id: "gps", label: "GPS", pricePerDayHT: 40, description: "Système de navigation" },
  { id: "baby_seat", label: "Siège bébé", pricePerDayHT: 30, description: "Siège bébé sécurisé homologué" },
  { id: "additional_driver", label: "Conducteur additionnel", pricePerDayHT: 50, description: "Second conducteur autorisé" },
  { id: "unlimited_km", label: "Kilométrage illimité", pricePerDayHT: 60, description: "Sans limite de kilométrage" },
  { id: "full_insurance", label: "Assurance tous risques", pricePerDayHT: 120, description: "Franchise réduite, couverture étendue" },
  { id: "airport_pickup", label: "Prise en charge aéroport", pricePerDayHT: 25, description: "Prise en charge à l'aéroport" },
  { id: "roof_box", label: "Coffre de toit", pricePerDayHT: 45, description: "Espace de chargement supplémentaire" },
];
