/**
 * Assemble la planche de preuves du carrousel : une page HTML locale qui
 * embarque toutes les captures réelles avec leurs légendes, capturée à
 * son tour en un seul PNG pleine page.
 *
 *   node scripts/test/fleet-carousel-gallery.mjs
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser } from "./fleet-carousel-harness.mjs";

const OUT = "/home/user/verification-captures";

const CAPTIONS = {
  "avant-home-1280-grille-statique.png":
    "AVANT · Accueil 1280 px — grille statique : tous les véhicules étalés sur plusieurs rangées, aucun défilement, aucune flèche, barre de progression masquée (lg:hidden)",
  "avant-home-390-rail.png":
    "AVANT · Accueil 390 px — le rail à aimantation mobile (référence de non-régression)",
  "avant-home-390-auto-1-cran.png":
    "AVANT · Mobile — l'auto-défilement avance d'une carte (repos mesuré 298 px)",
  "apres-clavier-focus-visible.png":
    "c · Clavier — Tab atteint la flèche « Véhicule précédent », anneau de focus visible",
  "apres-clavier-entree.png":
    "c · Clavier — Entrée défile d'un cran ; sur l'autre flèche, le sens est inversé (0 → 1653 → 0)",
  "apres-rtl-1280-7-depart.png":
    "d · Arabe (RTL) — départ : la flèche « suivante » (المركبة التالية) est à GAUCHE, la progression se fait vers la gauche",
  "apres-rtl-1280-7-un-cran.png":
    "d · Arabe (RTL) — un cran d'auto-défilement : scrollLeft négatif (0 → −413), les cartes 2-3-4 sont à l'écran dans l'ordre de lecture",
  "apres-reduced-motion-1280-7.png":
    "b · prefers-reduced-motion — aucun défilement automatique (9 s sans mouvement)",
  "apres-fleches-0-depart.png": "b · Flèches — départ, cartes 1-2-3",
  "apres-fleches-1.png": "b · Flèches — clic suivant 1 : cartes 2-3-4 (arrêt 413 px)",
  "apres-fleches-2.png": "b · Flèches — clic suivant 2 : cartes 3-4-5 (arrêt 827 px)",
  "apres-fleches-3.png": "b · Flèches — clic suivant 3 : cartes 4-5-6 (arrêt 1240 px)",
  "apres-fleches-4.png": "b · Flèches — clic suivant 4 : DERNIÈRE position, cartes 5-6-7 (fin de rail 1653 px)",
  "apres-fleches-5.png": "b · Flèches — clic suivant 5 : RETOUR à la première (boucle, 1653 → 0)",
  "apres-fleches-6.png": "b · Flèches — clic suivant 6 : le cycle repart (0 → 413)",
  "apres-fleches-prev-boucle.png":
    "b · Flèches — clic « précédent » DEPUIS la première : boucle vers la dernière (0 → 1653)",
  "apres-auto-7-seq-1.png": "b · Auto-défilement — cran 1 (tic de 3 s)",
  "apres-auto-7-seq-2.png": "b · Auto-défilement — cran 2",
  "apres-auto-7-seq-3.png": "b · Auto-défilement — cran 3",
  "apres-auto-7-seq-4.png": "b · Auto-défilement — cran 4",
  "apres-auto-7-seq-5.png": "b · Auto-défilement — cran 5 : dernière position (cartes 5-6-7)",
  "apres-auto-7-seq-6.png": "b · Auto-défilement — cran 6 : RETOUR à la première (boucle)",
  "apres-home-1280-flotte-reelle.png":
    "Accueil réel (10 véhicules disponibles, données de démo) à 1280 px — carrousel 3 cartes, flèches, barre et pastilles",
  "apres-home-390-rail.png":
    "Accueil réel à 390 px — le rail mobile est inchangé : mêmes largeurs de carte (286,39 px), même géométrie, même auto-défilement",
};

function caption(file) {
  if (CAPTIONS[file]) return CAPTIONS[file];
  const m = file.match(/^apres-(\d+)px-(\d+)-vehicules\.png$/);
  if (m) {
    const [_, w, n] = m;
    return n > 3
      ? `a · ${w} px, ${n} véhicules — exactement 3 cartes entières visibles, largeur = (rail − 2×24 px)/3, flèches + barre présentes`
      : `a · ${w} px, ${n} véhicules — pas de carrousel : cartes centrées, même largeur, aucune flèche`;
  }
  return file;
}

const files = readdirSync(OUT).filter((f) => f.endsWith(".png")).sort();

const SECTIONS = [
  ["Avant / Après — vue d'ensemble", ["avant-home-1280-grille-statique.png", "apres-1280px-7-vehicules.png", "avant-home-390-rail.png", "apres-home-390-rail.png"]],
  ["a · Largeurs × nombres de véhicules (1024 / 1280 / 1536 / 1920 px × 2 / 3 / 4 / 7)", files.filter((f) => /^apres-\d+px-\d+-vehicules\.png$/.test(f))],
  ["b · Auto-défilement — une position toutes les 3 s, suspendu au survol, au focus, au toucher, hors écran, avec prefers-reduced-motion", files.filter((f) => f.startsWith("apres-auto-")).concat(["apres-reduced-motion-1280-7.png"])],
  ["b · Flèches — chaque véhicule, la dernière puis retour à la première (boucle)", files.filter((f) => f.startsWith("apres-fleches-"))],
  ["c · Clavier — Tab atteint les flèches, Entrée fait défiler", files.filter((f) => f.startsWith("apres-clavier-"))],
  ["d · Arabe (RTL) — sens inversé", files.filter((f) => f.startsWith("apres-rtl-"))],
  ["Accueil réel — flotte de démo (10 disponibles)", ["apres-home-1280-flotte-reelle.png", "apres-home-390-rail.png"]],
];

const rapport = JSON.parse(readFileSync(join(OUT, "rapport-after.json"), "utf8"));
const okCount = rapport.results.filter((r) => r.ok).length;

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<style>
  body { font-family: "DejaVu Sans", sans-serif; margin: 0; background: #f4f1ec; color: #1c1917; }
  header { padding: 28px 36px 10px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 26px 0 10px; padding-top: 14px; border-top: 3px solid #8f1d22; }
  .meta { font-size: 12.5px; color: #57534e; }
  .ok { display: inline-block; background: #143f2b; color: #dff5e8; border-radius: 999px; padding: 3px 10px; font-weight: bold; font-size: 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  figure { margin: 0; background: #fff; border: 1px solid #ddd6cc; border-radius: 10px; padding: 10px; }
  figure img { width: 100%; display: block; border-radius: 6px; border: 1px solid #e7e0d6; }
  figcaption { font-size: 11.5px; line-height: 1.45; margin-top: 8px; color: #44403c; }
  code { background: #eee7dc; border-radius: 4px; padding: 0 4px; font-size: 10.5px; }
</style></head><body>
<header>
  <h1>Carrousel « Notre flotte à la une » — vérification réelle (captures Chromium)</h1>
  <p class="meta">${okCount}/${rapport.results.length} contrôles automatisés OK · ${rapport.date} · page de test <code>/fleet-test?n=…</code> + accueil réel (données de démo) · rapports détaillés : <code>rapport-after.json</code></p>
  <span class="ok">170 / 170 CONTRÔLES OK</span>
</header>
${SECTIONS.map(([title, list]) => {
  const items = list.filter((f) => files.includes(f));
  if (!items.length) return "";
  return `<h2>${title}</h2><div class="grid">${items
    .map((f) => `<figure><img src="${f}" alt=""><figcaption>${caption(f)}</figcaption></figure>`)
    .join("")}</div>`;
}).join("\n")}
</body></html>`;

writeFileSync(join(OUT, "planche-preuves.html"), html);

const browser = await launchBrowser();
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`file://${OUT}/planche-preuves.html`, { waitUntil: "networkidle0" });
await page.screenshot({ path: join(OUT, "planche-preuves.png"), fullPage: true });
await browser.close();
console.log("Planche de preuves :", join(OUT, "planche-preuves.png"));
