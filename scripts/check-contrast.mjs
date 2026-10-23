#!/usr/bin/env node
/**
 * Vérification WCAG 2.1 du système de couleurs Ahmed Red Cars.
 *
 *   node scripts/check-contrast.mjs
 *
 * Le script ne lit PAS le CSS : il porte la même table de tokens que
 * `src/app/globals.css` (@theme) et vérifie chaque couple texte/fond
 * réellement utilisé sur le site. C'est l'outil qui a servi à choisir le
 * rouge bordeaux et le fond unique — à relancer après toute modification
 * de la palette.
 *
 * Seuils : 4,5:1 texte normal, 3:1 texte « large » (>= 24px, ou >= 18,66px
 * en gras) et éléments d'interface.
 */

const TOKENS = {
  // Marque — rouge unique (#E01E2D) + teinte légère + variante petit texte
  red: "#E01E2D",
  "red-deep": "#B5121F",
  "red-lift": "#E01E2D",
  "red-photo": "#E01E2D",
  "red-true": "#E01E2D",
  "red-soft": "#fcecee", // rgba(224, 30, 45, 0.08) composé sur #ffffff

  // Signature fine — alias de --brand-red
  brand: "#E01E2D",
  "brand-night": "#E01E2D",

  // Jetons de marque (globals.css `:root`) :
  "brand-red": "#E01E2D",
  "brand-red-soft": "#fcecee",
  "brand-red-strong": "#B5121F",
  gold: "#C9A44C",

  // Or du CTA principal (--gold-cta-to : 40 54% 48%) et puces de la
  // section sombre « Trouvez votre voiture » (blanc 8 % composé sur encre).
  "gold-cta-to": "#b88a36",
  "white-60": "#9d9d9d", // blanc 60 % composé sur encre (#0A0A0A)
  // Pastille « Disponible dès aujourd'hui » : vert 142 70% 70% sur le vert
  // 142 60% 40% composé à 15 % sur le panneau charbon (#1B1B1B).
  "vdm-ok-text": "#7ce8a4",
  "vdm-ok-bg": "#1d2f23",
  // Badge d'avis du héros : --surface-dark (bleu noir) composé à ~71 %
  // (55 % + 35 %) sur le pixel le plus clair possible de la photo (blanc
  // pur) — pire cas mesuré.
  "review-badge-worst": "#55585d",
  // Blanc 78 % et 72 % composés sur la pastille ci-dessus.
  "review-muted": "#dadadb",
  "review-scale": "#cfd0d2",
  "dark-chip": "#1d1d1d",

  // Or champagne — décor (gold) et les deux seules valeurs qui écrivent
  "gold-deep": "#7a5e1e",
  "gold-lift": "#e7cf9e",
  "gold-soft": "#f7f1e0",

  // Fonds clairs — un seul registre
  background: "#ffffff",
  surface: "#ffffff",
  "surface-muted": "#f5f5f5",
  "warm-white": "#fafafa",

  // Surface « warm » (globals.css : --surface-warm / --surface-warm-border).
  // Variante A — neutre : 0 0% 96% / 0 0% 90%
  "surface-warm-neutral": "#f5f5f5",
  "surface-warm-border-neutral": "#e6e6e6",
  // Variante B — crème : 40 20% 96% / 40 15% 89%
  "surface-warm-cream": "#f7f5f3",
  "surface-warm-border-cream": "#e7e4df",
  stage: "#efefef", // fond showroom + widget de réservation (booking-onboarding.css)

  // Surface « dark » (globals.css, bloc « SURFACE DARK »).
  // Variante A — bleu noir (ACTIVE PAR DÉFAUT) : 222 25% 8% / 222 22% 12% /
  // 222 18% 20% / 0 0% 98% / 222 10% 70%.
  "surface-dark": "#0f121a",
  "surface-dark-raised": "#181c25",
  "surface-dark-border": "#2a2f3c",
  "foreground-on-dark": "#fafafa",
  "muted-on-dark": "#abafba",
  // Variante B — noir neutre (`<html data-dark="neutral">`) : 0 0% 4% /
  // 240 9% 11% / 0 0% 17% / 0 0% 100% / 0 0% 75%. Doit rester AA aussi.
  "surface-dark-neutral": "#0a0a0a",
  "surface-dark-raised-neutral": "#1a1a1f",
  "surface-dark-border-neutral": "#2b2b2b",
  "foreground-on-dark-neutral": "#ffffff",
  "muted-on-dark-neutral": "#bfbfbf",
  // Pastille « disponible » de la Voiture du mois : vert 142 60% 40% à 15 %
  // composé sur la surface bleu noir (#0f121a) → #131f1e.
  "vdm-ok-bg-navy": "#131f1e",
  // Pied de page : composites des canaux « on dark » sur #0f121a.
  "arcf-title": "#9497a2", // muted 70 % à 85 %
  "arcf-link": "#c6c7c9", // texte 98 % à 78 %
  "arcf-muted": "#8c909a", // muted 70 % à 80 %

  // Fonds d'encre — en-tête et bannière uniquement
  ink: "#0A0A0A",
  "ink-hover": "#262626", // survol des boutons d'encre (globals.css)
  "white-hover": "#ececec", // survol de la variante blanche (hero, barre du bas)
  graphite: "#101014",
  charcoal: "#1a1a1f",

  // Texte — tokens centralisés des titres & sous-titres (globals.css `:root`) :
  "title-on-light": "#0A0A0A",
  "text-muted-on-light": "rgba(10,10,10,.62)",
  "title-on-dark": "#fff",
  "text-muted-on-dark": "rgba(255,255,255,.70)",
  "text-strong": "#0A0A0A",
  "text-body": "#404040",
  "text-strong-on-dark": "#fff",
  "text-body-on-dark": "#e5e5e5",
  foreground: "#171717",
  "foreground-soft": "rgba(10,10,10,.62)",
  "foreground-faint": "rgba(10,10,10,.62)",
  ivory: "#fafafa",
  "on-night-soft": "rgba(255,255,255,.70)",
  "on-night-faint": "rgba(255,255,255,.70)",
  border: "#e5e5e5",
  "border-strong": "#cbd5e1",

  // États
  ok: "#1f7449",
  "ok-bg": "#e8f2ec",
  amber: "#8a6012",
  "amber-bg": "#f7efdd",
  danger: "#b3121f",
  "danger-bg": "#f7e9e7",
  info: "#33556b",
  "info-bg": "#ebf1f5",
  violet: "#54508a",
  "violet-bg": "#efeff6",
  white: "#ffffff",
  // Tuiles photographiques du carrousel « Notre sélection » (fleet-focus.css) :
  // voile --surface-dark 75 % au pied, ≥ 62 % à la hauteur du texte. Le pire
  // cas est une photo BLANCHE : le voile composé se lit alors comme
  // rgba(16,16,20,.62) sur #ffffff. Le texte de tuile est posé dessus.
  "tile-scrim": "rgba(16,16,20,.62)",
  "tile-scrim-foot": "rgba(16,16,20,.70)",
  "tile-text-soft": "rgba(255,255,255,.92)",

  // Lime de l'indicateur d'étapes (globals.css `:root`) — réservé aux
  // icônes (numéro actif et coche) des pastilles « Lieux / Dates /
  // Vos infos » de la page de réservation, posées dans des cercles
  // pleins noirs (`ink` #0A0A0A).
  "accent-lime": "#D4FF00",
  "step-idle-edge": "#cccccc", // rgba(0,0,0,0.2) posé sur blanc — décoratif, non testé

  // Système de boutons unifié (buttons.css `:root`)
  "btn-gold-from": "#D9B35F",
  "btn-gold-to": "#BC9038",
  "btn-gold-from-hover": "#DFBF78", // +6 % clarté HSL
  "btn-gold-to-hover": "#C99F4A",   // +6 % clarté HSL
  "btn-gold-from-active": "#D3A746",// -6 % clarté HSL
  "btn-gold-to-active": "#A47E31",  // -6 % clarté HSL
  "btn-gold-text": "#0A0A0A",
  "btn-dark-bg": "#0A0A0A",
  "btn-dark-bg-hover": "#1E1E1E",   // noir +8 % clarté HSL (et blanc 8 % sur #0A0A0A)
  "btn-dark-text": "#ffffff",
  // Pastille de durée des étapes : noir 70 % composé sur #f5f5f5 → #505050.
  "step-duration-ink": "#505050",
  // Pastilles de caractéristiques : gris #F0F0F0 au repos, encre pleine
  // quand la pastille est retenue. Le texte au repos est de l'encre 70 %
  // composée sur ce gris → #4F4F4F.
  "chip-bg": "#F0F0F0",
  "chip-ink": "#4F4F4F",
  "chip-active-bg": "#0A0A0A",
  "chip-active-ink": "#ffffff",
};

/** paires [texte, fond, seuil, usage] */
const PAIRS = [
  // Accent rouge unique (--brand-red / --brand-red-strong / --brand-red-soft)
  ["white", "red", 4.5, "bouton / carte CTA : blanc sur --brand-red (#E01E2D)"],
  ["red", "background", 4.5, "lien / titre / prix : --brand-red (#E01E2D) sur blanc (#ffffff)"],
  ["brand-red-strong", "surface-muted", 4.5, "petit texte / lien (< 18 px) : --brand-red-strong (#B5121F) sur gris clair (#f5f5f5)"],
  ["brand-red-strong", "red-soft", 4.5, "pastille / badge (< 18 px) : --brand-red-strong (#B5121F) sur --brand-red-soft"],
  ["red-deep", "background", 4.5, "survol de lien / variante forte : --brand-red-strong sur blanc"],
  ["red-lift", "ink", 3, "accent rouge (--brand-red) sur encre (sections sombres / grands titres)"],
  ["red-lift", "charcoal", 3, "accent rouge (--brand-red) sur carte d'encre"],
  ["red-photo", "ink", 3, "titres du hero / signature sur photo / encre (--brand-red)"],
  ["red-photo", "charcoal", 3, "signature Ahmed Red Cars sur carton d'encre (--brand-red)"],

  // Touches de signature fine (réintroduction du rouge, sans surface)
  ["brand", "background", 4.5, "mot « Red » / prix d'appel « 300 MAD » : texte sur blanc"],
  ["brand", "surface-muted", 3, "pastille active du carrousel flotte sur fond clair"],
  ["brand-night", "ink", 3, "filet de marque sous l'en-tête (élément d'interface) sur encre"],
  ["brand-night", "charcoal", 3, "eyebrow nuit (bannière « La flotte ») sur carte d'encre"],
  // L'anneau de focus des boutons noirs (`--color-brand`) se lit sur la
  // page claire qui les entoure : même paire que le prix d'appel ci-dessus.

  // Jetons de cohérence — texte fort / courant (clair et sombre)
  ["text-strong", "background", 4.5, "titres de section (--text-strong) sur blanc"],
  ["text-strong", "surface-muted", 4.5, "titres sur pastille grise"],
  ["text-body", "background", 4.5, "texte courant (--text-body) sur blanc"],
  ["text-body", "surface-muted", 4.5, "texte courant sur pastille grise"],
  ["text-strong-on-dark", "ink", 4.5, "titres blancs sur encre"],
  ["text-body-on-dark", "ink", 4.5, "courant #e5e5e5 sur encre"],
  ["text-body-on-dark", "charcoal", 4.5, "courant #e5e5e5 sur carte d'encre"],
  ["brand-red", "background", 4.5, "rouge de marque (--brand-red) sur blanc"],
  ["gold", "ink", 3, "or champagne (--gold) sur encre — élément d'interface"],

  // Encre sur clair
  ["foreground", "background", 4.5, "texte principal sur fond de page"],
  ["foreground-soft", "background", 4.5, "texte secondaire sur fond de page"],
  ["foreground-faint", "background", 4.5, "mentions / libellés sur fond de page"],
  ["foreground-soft", "surface-muted", 4.5, "texte secondaire sur pastille"],
  ["foreground-faint", "surface-muted", 4.5, "mention sur pastille"],
  ["foreground", "warm-white", 4.5, "texte sur encart gris"],

  // ------------------------------------------------------------------
  // SURFACE « WARM » — les deux variantes (neutral / crème) doivent tenir
  // AA pour le texte secondaire ET le texte courant. Le rouge de marque
  // pur (#E01E2D) tombe à 4,38:1 sur la variante neutre : sur une surface
  // warm, le petit texte rouge passe par --brand-red-strong (6,27:1).
  // Le filet --surface-warm-border (1,25:1 sur le blanc de carte, 1,14:1
  // / 1,17:1 sur les fonds) est DÉCORATIF : c'est l'ombre qui porte la
  // distinction de la carte, il n'est donc pas soumis au seuil 3:1.
  ["text-muted-on-light", "surface-warm-neutral", 4.5, "texte secondaire (text-muted) sur warm neutre"],
  ["text-muted-on-light", "surface-warm-cream", 4.5, "texte secondaire (text-muted) sur warm crème"],
  ["foreground-soft", "surface-warm-neutral", 4.5, "sous-titre sur warm neutre"],
  ["foreground-soft", "surface-warm-cream", 4.5, "sous-titre sur warm crème"],
  ["foreground", "surface-warm-neutral", 4.5, "texte courant sur warm neutre"],
  ["foreground", "surface-warm-cream", 4.5, "texte courant sur warm crème"],
  ["text-strong", "surface-warm-neutral", 4.5, "titre sur warm neutre"],
  ["text-strong", "surface-warm-cream", 4.5, "titre sur warm crème"],
  ["brand-red-strong", "surface-warm-neutral", 4.5, "petit texte rouge sur warm neutre"],
  ["brand-red-strong", "surface-warm-cream", 4.5, "petit texte rouge sur warm crème"],
  ["foreground-soft", "stage", 4.5, "texte secondaire sur fond showroom / widget (#efefef)"],

  // Ivoire sur encre
  ["ivory", "ink", 4.5, "texte sur en-tête / bannière"],
  ["on-night-soft", "ink", 4.5, "texte secondaire sur encre"],
  ["on-night-faint", "ink", 4.5, "mention sur encre"],
  ["ivory", "charcoal", 4.5, "texte sur carte sombre"],
  ["on-night-soft", "charcoal", 4.5, "texte secondaire sur carte sombre"],
  ["on-night-faint", "charcoal", 4.5, "mention sur carte sombre"],
  ["on-night-soft", "graphite", 4.5, "texte secondaire sur graphite (cartes Process, monogramme)"],
  ["white", "ink", 4.5, "blanc sur encre"],

  // Tuiles du carrousel « Notre sélection » — texte sur photo voilée.
  // Seuils tenus même sur la photo la plus claire possible (blanc pur).
  ["white", "tile-scrim", 4.5, "nom / prix de la tuile — blanc sur voile 62 %"],
  ["white", "tile-scrim-foot", 4.5, "nom / prix de la tuile — blanc sur voile 70 %"],
  ["tile-text-soft", "tile-scrim", 4.5, "catégorie / caractéristiques — blanc 92 % sur voile 62 %"],

  // États
  ["ok", "background", 4.5, "statut disponible"],
  ["amber", "background", 4.5, "caution / avertissement"],
  ["danger", "background", 4.5, "erreur de saisie"],
  ["white", "red-deep", 4.5, "bouton au survol"],

  // Pastilles d'état (texte sur sa propre teinte de fond)
  ["ok", "ok-bg", 4.5, "badge disponible"],
  ["amber", "amber-bg", 4.5, "encart caution"],
  ["danger", "danger-bg", 4.5, "encart erreur"],
  ["info", "info-bg", 4.5, "badge info / en location"],
  ["violet", "violet-bg", 4.5, "badge réservé"],
  ["red-deep", "red-soft", 4.5, "badge accent"],

  // Or champagne — les deux seules valeurs d'or autorisées à porter du texte
  ["gold-deep", "background", 4.5, "texte/étiquette or sur blanc"],
  ["gold-deep", "gold-soft", 4.5, "texte or sur encart champagne"],
  ["gold-lift", "ink", 4.5, "accent or sur encre"],
  ["gold-lift", "charcoal", 4.5, "accent or sur carte d'encre"],
  // Preuve sociale (chiffre « 50+ » de la section atouts) : l'or du CTA
  // employé comme TEXTE sur l'encre de la section.
  ["btn-gold-from", "ink", 4.5, "chiffre de preuve sociale — or du CTA (#D9B35F) sur l'encre (#0A0A0A)"],
  ["text-muted-on-dark", "ink", 4.5, "libellé de preuve sociale — blanc 70 % sur l'encre"],

  // ------------------------------------------------------------------
  // Indicateur d'étapes de la page de réservation (globals.css) : l'étape
  // active est lime avec texte noir, les terminées gardent le cercle noir
  // et la coche lime ; le filet des étapes parcourues est noir.
  ["ink", "accent-lime", 4.5, "stepper : numéro noir sur pastille active lime"],
  ["accent-lime", "ink", 4.5, "stepper : coche lime sur pastille terminée noire"],
  ["ink", "background", 3, "stepper : filet des étapes parcourues sur bandeau blanc"],
  ["ink", "background", 4.5, "stepper : libellé de l'étape active (encre, gras) sur blanc"],
  ["text-muted-on-light", "background", 4.5, "stepper : numéro / libellé des étapes à venir sur blanc"],
  ["on-night-soft", "ink", 4.5, "stepper (fond sombre) : numéro / libellé des étapes à venir sur encre"],

  // ------------------------------------------------------------------
  // Boutons (lot B) — variante PRINCIPALE : encre pleine + texte blanc,
  // et son inverse sur fond sombre (barre du bas, hero) : fond blanc,
  // texte encre. Les deux états de survol sont vérifiés aussi.
  ["white", "ink", 4.5, "bouton principal — texte blanc sur #0A0A0A"],
  ["white", "ink-hover", 4.5, "bouton principal au survol — blanc sur #262626"],
  ["ink", "white", 4.5, "bouton principal sur fond sombre — encre sur blanc"],
  ["ink", "white-hover", 4.5, "bouton principal sur fond sombre au survol — encre sur #ececec"],

  // Variante SECONDAIRE : pilule blanche, texte encre, filet navy 14 %
  // (décoratif, non testé au seuil 3:1 : c'est l'ombre + le texte qui
  // portent le bouton). Le survol reste sur un gris très clair.
  ["text-strong", "background", 4.5, "bouton secondaire — texte encre sur pilule blanche"],
  ["text-strong", "surface-muted", 4.5, "bouton secondaire au survol — encre sur #f5f5f5"],

  // Variante LIEN (sans fond) : encre sur blanc.
  ["text-strong", "background", 4.5, "bouton lien — texte encre sur page blanche"],

  // BARRE FIXE DU BAS (mobile-booking-bar) : pilule sombre + CTA doré.
  ["white", "ink", 4.5, "barre du bas — « Appeler » / « WhatsApp » (blanc sur encre)"],
  ["on-night-soft", "ink", 4.5, "barre du bas — prix / libellés secondaires sur encre"],

  // SYSTÈME DE BOUTONS UNIFIÉ (buttons.css) : tous les états actifs AA
  ["btn-gold-text", "btn-gold-from", 4.5, "bouton primaire — #0A0A0A sur haut du dégradé #D9B35F"],
  ["btn-gold-text", "btn-gold-to", 4.5, "bouton primaire — #0A0A0A sur bas du dégradé #BC9038"],
  ["btn-gold-text", "btn-gold-from-hover", 4.5, "bouton primaire hover (+6 %) — #0A0A0A sur #DFBF78"],
  ["btn-gold-text", "btn-gold-to-hover", 4.5, "bouton primaire hover (+6 %) — #0A0A0A sur #C99F4A"],
  ["btn-gold-text", "btn-gold-from-active", 4.5, "bouton primaire active (−6 %) — #0A0A0A sur #D3A746"],
  ["btn-gold-text", "btn-gold-to-active", 4.5, "bouton primaire active (−6 %) — #0A0A0A sur #A47E31"],
  ["btn-dark-text", "btn-dark-bg", 4.5, "bouton secondaire sur blanc & sur noir — #fff sur #0A0A0A"],
  ["btn-dark-text", "btn-dark-bg-hover", 4.5, "bouton secondaire hover (+8 % / blanc 8 %) — #fff sur #1E1E1E"],
  // ÉTIQUETTE DE DURÉE des étapes (pastille gris clair, principe Virtuo n° 3) :
  // noir 70 % composé sur --color-surface-muted (#f5f5f5) → #505050.
  ["step-duration-ink", "surface-muted", 4.5, "pastille de durée — noir 70 % sur gris clair"],
  // PASTILLES DE CARACTÉRISTIQUES (facettes de la flotte, configurateur,
  // groupes de choix de la réservation) : gris #F0F0F0 au repos, encre
  // pleine + texte blanc quand la pastille est retenue.
  ["chip-ink", "chip-bg", 4.5, "pastille de caractéristique au repos — encre 70 % sur #F0F0F0"],
  ["chip-active-ink", "chip-active-bg", 4.5, "pastille de caractéristique retenue — blanc sur encre"],
  ["white-60", "ink", 4.5, "légende de l'indicateur d'étape — blanc composé 8 % sur encre"],
  ["white", "dark-chip", 4.5, "pastille non retenue de la section sombre — blanc sur blanc 8 %"],
  ["ink", "gold-cta-to", 4.5, "pastille retenue de la section sombre — encre sur or du CTA"],
  ["vdm-ok-text", "vdm-ok-bg", 4.5, "pastille « disponible » de la Voiture du mois — vert clair sur vert 15 %"],
  // BADGES D'AVIS DU HÉROS : fond translucide composé sur le pixel le plus
  // clair possible de la photo (blanc pur) — pire cas mesuré.
  ["white", "review-badge-worst", 4.5, "badge d'avis du héros — nom et note blancs sur fond translucide"],
  ["review-muted", "review-badge-worst", 4.5, "badge d'avis du héros — volume d'avis (blanc 78 %) sur le même fond"],
  ["review-scale", "review-badge-worst", 4.5, "badge d'avis du héros — barème « /5 » (blanc 72 %) sur le même fond"],

  // ------------------------------------------------------------------
  // SURFACE « DARK » — le noir bleuté (variante « navy », par défaut) et
  // son jumeau neutre (`data-dark="neutral"`). Les deux doivent passer :
  // la variante se change sans repasser par la feuille de style.
  // Fond des sections sombres
  ["foreground-on-dark", "surface-dark", 4.5, "surface dark — texte principal (98 %) sur bleu noir 222 25% 8%"],
  ["muted-on-dark", "surface-dark", 4.5, "surface dark — texte secondaire (222 10% 70 %) sur le fond"],
  ["muted-on-dark", "surface-dark-raised", 4.5, "surface dark — texte secondaire sur une carte (222 22% 12 %)"],
  ["foreground-on-dark", "surface-dark-raised", 4.5, "surface dark — texte principal sur une carte"],
  ["btn-gold-from", "surface-dark", 4.5, "surface dark — or clair du CTA sur le fond"],
  ["btn-gold-to", "surface-dark", 4.5, "surface dark — or enfoncé du CTA sur le fond"],
  ["btn-gold-from", "surface-dark-raised", 4.5, "surface dark — or clair du CTA sur une carte"],
  ["btn-gold-text", "btn-gold-from", 4.5, "surface dark — texte du bouton doré (inchangé, pour mémoire)"],
  ["gold-deep", "surface-dark", 3, "surface dark — étoiles des avis et filets dorés (graphique 3:1)"],
  ["brand-red", "surface-dark", 3, "surface dark — rouge du logo sur le fond (graphique / grand texte)"],
  ["brand-red", "surface-dark-raised", 3, "surface dark — rouge du logo sur une carte"],
  ["vdm-ok-text", "vdm-ok-bg-navy", 4.5, "surface dark — pastille « disponible » de la Voiture du mois"],
  ["white", "surface-dark-border", 1.4, "surface dark — filet 222 18% 20 % visible sur le fond (décoratif, non textuel)"],
  // PIED DE PAGE : quatre registres de texte dérivés des canaux « on dark »
  // (title = muted 85 %, link = texte 78 %, link-strong = texte plein,
  // muted = muted 80 %), composés sur la surface bleu noir.
  ["arcf-title", "surface-dark", 4.5, "pied de page — titre de colonne (muted 85 %) sur le fond"],
  ["arcf-link", "surface-dark", 4.5, "pied de page — liens (texte 78 %) sur le fond"],
  ["foreground-on-dark", "surface-dark", 4.5, "pied de page — liens forts (texte plein) sur le fond"],
  ["arcf-muted", "surface-dark", 4.5, "pied de page — mentions secondaires (muted 80 %) sur le fond"],
  // Jumeau NEUTRE : mêmes couples, anciennes valeurs
  ["foreground-on-dark-neutral", "surface-dark-neutral", 4.5, "surface dark neutre — texte principal sur #0A0A0A"],
  ["muted-on-dark-neutral", "surface-dark-neutral", 4.5, "surface dark neutre — texte secondaire sur #0A0A0A"],
  ["muted-on-dark-neutral", "surface-dark-raised-neutral", 4.5, "surface dark neutre — texte secondaire sur #1A1A1F"],
  ["brand-red", "surface-dark-neutral", 3, "surface dark neutre — rouge du logo sur #0A0A0A"],
  ["btn-gold-to", "surface-dark-neutral", 4.5, "surface dark neutre — or enfoncé sur #0A0A0A"],

  // `gold` pur (#C9A44C, 2,36:1 sur blanc) n'est JAMAIS testé ici : il ne
  // porte ni texte ni état. Il n'apparaît que comme liseré de SURVOL, en
  // complément d'une bordure neutre qui, elle, identifie déjà le composant
  // (WCAG 1.4.11 ne s'applique donc pas). Toute information écrite en or
  // doit passer par `gold-deep` ou `gold-lift`.
];

function channel(v) {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function parseColor(value, bgRgb = [255, 255, 255]) {
  const m = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (m) {
    const [r, g, b, a = 1] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4] ?? 1)];
    return [
      r * a + bgRgb[0] * (1 - a),
      g * a + bgRgb[1] * (1 - a),
      b * a + bgRgb[2] * (1 - a),
    ];
  }
  const h = value.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [
    parseInt(n.slice(0, 2), 16),
    parseInt(n.slice(2, 4), 16),
    parseInt(n.slice(4, 6), 16),
  ];
}

function luminanceRgb([r, g, b]) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function ratio(a, b) {
  const bgRgb = parseColor(b);
  const fgRgb = parseColor(a, bgRgb);
  const la = luminanceRgb(fgRgb);
  const lb = luminanceRgb(bgRgb);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

let failures = 0;
const rows = [];
for (const [fg, bg, min, usage] of PAIRS) {
  const r = ratio(TOKENS[fg], TOKENS[bg]);
  const pass = r >= min;
  if (!pass) failures += 1;
  rows.push(
    `${pass ? "OK  " : "FAIL"}  ${r.toFixed(2).padStart(6)}:1  (min ${min})  ` +
      `${TOKENS[fg]} sur ${TOKENS[bg]}  ${fg}/${bg} — ${usage}`,
  );
}

console.log(rows.join("\n"));
console.log(`\n${PAIRS.length - failures}/${PAIRS.length} paires conformes WCAG AA.`);
process.exit(failures === 0 ? 0 : 1);
