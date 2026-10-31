/**
 * Vérification locale de la livraison des images (régression du 31/10/2026).
 *
 * Contexte : le déploiement Vercel répondait `402
 * OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` sur toutes les URL
 * `/_next/image?url=…` — l'optimiseur d'images de l'hébergeur était refusé
 * (facturation/quota), donc chaque `<Image>` du site tombait en icône cassée
 * alors que les fichiers d'origine, eux, étaient bien servis.
 *
 * `next.config.mjs` sert donc désormais les images sans optimiseur
 * (`images.unoptimized`). Ce test vérifie les deux choses qui doivent rester
 * vraies :
 *   1. aucune page ne déclenche de requête vers `/_next/image` ;
 *   2. aucune image de la page n'est cassée (réponse >= 400 ou
 *      `naturalWidth === 0`), images différées comprises (on défile).
 *
 * Exception connue et sans effet en production : en développement seulement,
 * `placeholder="blur"` fait générer un flou de 8 px par l'optimiseur local
 * (`/_next/image?…&w=8&q=70`). En production cette vignette est calculée au
 * build et inlinée en `data:` — le HTML servi ne contient alors plus aucune
 * URL d'optimiseur. Le test le vérifie à part plutôt que de l'imputer à une
 * régression.
 *
 * Usage (serveur local uniquement) :
 *   DEMO_MODE=true npm run dev -- --port 3200
 *   npm install --no-save @sparticuz/chromium puppeteer-core
 *   BASE_URL=http://127.0.0.1:3200 PATHS=/ar,/ar/vehicules \
 *     node scripts/test/image-delivery-e2e.mjs
 *
 * `PATHS` accepte une liste séparée par des virgules. Le serveur de
 * développement redirige `/fr/…` vers l'URL sans préfixe : en mode dev,
 * viser directement `/ar/…` (ou `/en/…`) pour éviter la boucle du middleware.
 */
import assert from "node:assert/strict";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const base = new URL(process.env.BASE_URL ?? "http://127.0.0.1:3000");
assert.ok(
  ["127.0.0.1", "localhost", "[::1]"].includes(base.hostname),
  "Ce test ne s'exécute que contre un serveur local.",
);

const paths = (process.env.PATHS ?? "/ar,/ar/vehicules").split(",").map((p) => p.trim());

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--disable-dev-shm-usage"],
  headless: true,
  env: process.env,
});

let problems = 0;
try {
  for (const path of paths) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const failedResponses = [];
    page.on("response", (response) => {
      const type = response.request().resourceType();
      if (type === "image" && response.status() >= 400) {
        failedResponses.push({ status: response.status(), url: response.url() });
      }
    });

    await page.goto(new URL(path, base).toString(), {
      waitUntil: "networkidle2",
      timeout: 90_000,
    });
    // Les images sous la ligne de flottaison sont en `loading="lazy"` :
    // on défile jusqu'en bas pour les demander réellement.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          let y = 0;
          const step = () => {
            y += 700;
            window.scrollTo(0, y);
            if (y < document.body.scrollHeight) setTimeout(step, 120);
            else resolve();
          };
          step();
        }),
    );
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const stats = await page.evaluate(() => {
      const images = [...document.images];
      return {
        total: images.length,
        optimizer: images.filter((img) =>
          (img.currentSrc || img.src).includes("/_next/image"),
        ).length,
        broken: images
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.currentSrc || img.src),
      };
    });

    // Vignettes floues de développement (`w=8`), inlinées au build en prod.
    const isBlurPlaceholder = (url) => {
      try {
        const candidate = new URL(url);
        return (
          candidate.pathname === "/_next/image" &&
          Number(candidate.searchParams.get("w")) <= 32
        );
      } catch {
        return false;
      }
    };
    const blurPlaceholders = failedResponses.filter((r) => isBlurPlaceholder(r.url)).length;
    const realFailures = failedResponses.filter((r) => !isBlurPlaceholder(r.url));
    const optimizerRequests = realFailures.filter((r) => r.url.includes("/_next/image"));
    const unique = [
      ...new Set([...stats.broken, ...realFailures.map((r) => `${r.status} ${r.url}`)]),
    ];
    console.log(
      `${path} — ${stats.total} image(s), ${stats.optimizer} via optimiseur ` +
        `(dont ${blurPlaceholders} vignette(s) floue(s) de dev), ` +
        `${stats.broken.length} cassée(s), ${realFailures.length} réponse(s) >= 400`,
    );
    for (const item of unique) console.log("  ✗", item);
    problems += stats.broken.length + realFailures.length;
    assert.equal(
      stats.optimizer,
      0,
      `${path} : aucune image affichée ne doit passer par /_next/image`,
    );
    assert.equal(optimizerRequests.length, 0, `${path} : aucune requête /_next/image`);
    await page.close();
  }
} finally {
  await browser.close();
}

assert.equal(problems, 0, "Toutes les images doivent être servies (aucune cassée).");
console.log("\nLivraison des images : OK (aucune image cassée, aucun optimiseur).");
