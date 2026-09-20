// Test de la logique de `src/lib/image-import.ts` avec des bouchons DOM déterministes.
// Lancé par : IMAGE_IMPORT_JS=/tmp/image-import.mjs node test-image-import.mjs
// (le module TS est d'abord compilé par esbuild vers /tmp/esbout2/lib/image-import.js)

let failures = 0;
const checks = [];
function ok(label, cond, extra = "") {
  checks.push(`${cond ? "✅" : "❌"} ${label}${extra ? " — " + extra : ""}`);
  if (!cond) failures++;
}

// ---------------------------------------------------------------- bouchons DOM
let lastCanvas = null;
let imageCount = 0;
let loadShouldFail = false;
let ctxShouldBeNull = false;

class FakeCtx {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = null;
    this.imageSmoothingEnabled = null;
    this.imageSmoothingQuality = null;
    this.calls = { fillRect: 0, drawImage: [] };
  }
  fillRect() { this.calls.fillRect++; }
  drawImage(img, x, y, w, h) { this.calls.drawImage.push({ x, y, w, h }); }
}

class FakeCanvas {
  constructor() {
    this.width = 0;
    this.height = 0;
    this._ctx = null;
    this.toDataUrlCalls = [];
    lastCanvas = this;
  }
  getContext() {
    if (ctxShouldBeNull) return null;
    if (!this._ctx) this._ctx = new FakeCtx(this);
    return this._ctx;
  }
  toDataURL(mime, quality) {
    this.toDataUrlCalls.push({ mime, quality });
    // Taille de sortie simulée, pilotée par le test.
    const chars = Math.round((globalThis.__outBytes * 4) / 3);
    return `data:${mime};base64,${"A".repeat(chars)}`;
  }
}

class FakeImage {
  constructor() {
    this.onload = null;
    this.onerror = null;
    this.decoding = null;
    this._src = "";
    imageCount++;
  }
  get src() { return this._src; }
  set src(v) {
    this._src = v;
    setTimeout(() => {
      if (loadShouldFail) { this.onerror && this.onerror(new Error("boom")); return; }
      this.naturalWidth = globalThis.__imgW;
      this.naturalHeight = globalThis.__imgH;
      this.width = globalThis.__imgW;
      this.height = globalThis.__imgH;
      this.onload && this.onload();
    }, 0);
  }
}

class FakeFileReader {
  constructor() { this.result = null; this.onloadend = null; this.onerror = null; }
  readAsDataURL(file) {
    setTimeout(() => {
      if (file.__failRead) { this.onerror && this.onerror(new Error("read")); return; }
      this.result = file.__dataUrl;
      this.onloadend && this.onloadend();
    }, 0);
  }
}

globalThis.document = { createElement: (t) => (t === "canvas" ? new FakeCanvas() : {}) };
globalThis.Image = FakeImage;
globalThis.FileReader = FakeFileReader;
globalThis.__imgW = 4000;
globalThis.__imgH = 3000;
globalThis.__outBytes = 200_000;

// ---------------------------------------------------------------- helpers test
function b64(nBytes) { return "data:image/jpeg;base64," + "A".repeat(Math.round((nBytes * 4) / 3)); }
function makeFile(type, sizeBytes, dataUrl, failRead = false) {
  return { type, size: sizeBytes, name: "photo.jpg", __dataUrl: dataUrl, __failRead: failRead };
}

const { importImage, dataUrlBytes, ImageImportError } = await import(process.env.IMAGE_IMPORT_JS || "/tmp/esbout2/lib/image-import.js");

// ------------------------------------------------------------------- 1. rejets
try {
  await importImage(makeFile("application/pdf", 1000, b64(1000)));
  ok("1. fichier non-image refusé", false, "aucune erreur levée");
} catch (e) {
  ok("1. fichier non-image refusé", e instanceof ImageImportError && e.kind === "not-an-image", e.message);
}

try {
  await importImage(makeFile("image/jpeg", 25_000_000, b64(1000)), { maxInputBytes: 20_000_000 });
  ok("2. fichier > maxInputBytes refusé", false, "aucune erreur levée");
} catch (e) {
  ok("2. fichier > maxInputBytes refusé", e instanceof ImageImportError && e.kind === "input-too-big", e.message);
}

try {
  await importImage(makeFile("image/jpeg", 1000, null, true));
  ok("3. échec FileReader → erreur explicite", false, "aucune erreur levée");
} catch (e) {
  ok("3. échec FileReader → erreur explicite", e instanceof ImageImportError && e.kind === "unreadable", e.message);
}

// ------------------------------------------------- 4. image déjà petite : intacte
globalThis.__imgW = 1200; globalThis.__imgH = 800;
const smallRaw = b64(180_000);
let r = await importImage(makeFile("image/jpeg", 180_000, smallRaw), { maxEdge: 1600, maxOutputBytes: 5_000_000 });
ok("4. petite image non retouchée", r.optimized === false && r.dataUrl === smallRaw && r.bytes === dataUrlBytes(smallRaw));
ok("4b. dimensions remontées", r.width === 1200 && r.height === 800, `${r.width}x${r.height}`);

// --------------------------------------------- 5. grande photo → redimensionnée
globalThis.__imgW = 4000; globalThis.__imgH = 3000;
globalThis.__outBytes = 220_000;
lastCanvas = null;
const bigRaw = b64(6_000_000);
r = await importImage(makeFile("image/jpeg", 6_000_000, bigRaw), { maxEdge: 1600, quality: 0.85, maxOutputBytes: 5_000_000 });
ok("5. redimensionnée au côté max", r.optimized === true && lastCanvas.width === 1600 && lastCanvas.height === 1200,
   `${lastCanvas && lastCanvas.width}x${lastCanvas && lastCanvas.height}`);
ok("5b. ré-encodée en JPEG q=0.85", lastCanvas.toDataUrlCalls[0].mime === "image/jpeg" && lastCanvas.toDataUrlCalls[0].quality === 0.85);
ok("5c. fond blanc posé (JPEG sans alpha)", lastCanvas.getContext().calls.fillRect === 1 && lastCanvas.getContext().fillStyle === "#ffffff");
ok("5d. poids final < original", r.bytes < dataUrlBytes(bigRaw), `${r.bytes} < ${dataUrlBytes(bigRaw)}`);
ok("5e. lissage haute qualité", lastCanvas.getContext().imageSmoothingQuality === "high");

// ------------------------------------------------------------- 6. PNG = alpha
globalThis.__outBytes = 300_000;
lastCanvas = null;
r = await importImage(makeFile("image/png", 3_000_000, "data:image/png;base64," + "A".repeat(4_000_000)), { maxEdge: 1600 });
ok("6. PNG gardé en PNG (transparence)", lastCanvas.toDataUrlCalls[0].mime === "image/png", lastCanvas.toDataUrlCalls[0].mime);
ok("6b. pas de fond blanc forcé", lastCanvas.getContext().calls.fillRect === 0);

// --------------------------------- 7. sortie plus lourde → on garde l'original
globalThis.__outBytes = 9_000_000; // canvas renvoie plus lourd que l'original
lastCanvas = null;
r = await importImage(makeFile("image/jpeg", 6_000_000, bigRaw), { maxEdge: 1600, maxOutputBytes: 20_000_000 });
ok("7. jamais plus lourd que l'original", r.optimized === false && r.dataUrl === bigRaw);

// ------------------------------------------ 8. résultat encore trop lourd → toast
globalThis.__outBytes = 200_000;
try {
  await importImage(makeFile("image/jpeg", 6_000_000, bigRaw), { maxEdge: 1600, maxOutputBytes: 1_000_000 });
  // original 6 Mo > 1 Mo et canvas 200 Ko < 1 Mo → doit passer par le canvas
  ok("8. compression sous la limite sortie", true);
} catch (e) {
  ok("8. compression sous la limite sortie", false, e.message);
}
globalThis.__outBytes = 4_000_000;
try {
  r = await importImage(makeFile("image/jpeg", 4_500_000, b64(4_500_000)), { maxEdge: 1600, maxOutputBytes: 1_000_000 });
  ok("8b. résultat > maxOutputBytes refusé", false, "aucune erreur");
} catch (e) {
  ok("8b. résultat > maxOutputBytes refusé", e instanceof ImageImportError && e.kind === "output-too-big", e.message);
}

// ------------------------------------ 9. HEIC / GIF / SVG → transmis tels quels
globalThis.__outBytes = 200_000;
for (const type of ["image/heic", "image/gif", "image/svg+xml"]) {
  lastCanvas = null;
  const raw = b64(900_000);
  r = await importImage(makeFile(type, 900_000, raw), { maxEdge: 1600, maxOutputBytes: 5_000_000 });
  ok(`9. ${type} non ré-encodé`, r.optimized === false && r.dataUrl === raw && lastCanvas === null);
}

// ------------------------------------- 10. canvas indisponible → repli original
ctxShouldBeNull = true;
globalThis.__imgW = 4000; globalThis.__imgH = 3000;
r = await importImage(makeFile("image/jpeg", 1_200_000, b64(1_200_000)), { maxEdge: 1600, maxOutputBytes: 5_000_000 });
ok("10. canvas null → image d'origine", r.optimized === false && r.bytes === dataUrlBytes(b64(1_200_000)));
ctxShouldBeNull = false;

// ---------------------------------- 11. image non décodable → repli, pas d'erreur
loadShouldFail = true;
r = await importImage(makeFile("image/jpeg", 1_200_000, b64(1_200_000)), { maxEdge: 1600, maxOutputBytes: 5_000_000 });
ok("11. <img> en erreur → repli sur l'original", r.optimized === false);
loadShouldFail = false;

// --------------------------------------- 12. dataUrlBytes (conversion base64)
ok("12. dataUrlBytes ≈ poids réel", Math.abs(dataUrlBytes("data:image/jpeg;base64," + "A".repeat(4000)) - 3000) <= 2,
   String(dataUrlBytes("data:image/jpeg;base64," + "A".repeat(4000))));

// --------------------------------------------------------- 13. SSR (pas de DOM)
const savedDoc = globalThis.document;
delete globalThis.document;
r = await importImage(makeFile("image/jpeg", 1_200_000, b64(1_200_000)), { maxEdge: 1600, maxOutputBytes: 5_000_000 });
ok("13. sans document (SSR) → original", r.optimized === false);
globalThis.document = savedDoc;

// ------------------------------------------------------------------- 14. limites app
globalThis.__imgW = 4000; globalThis.__imgH = 3000; globalThis.__outBytes = 250_000;
const veh = await importImage(makeFile("image/jpeg", 8_000_000, b64(8_000_000)), {
  maxEdge: 1600, quality: 0.85, maxInputBytes: 20_000_000, maxOutputBytes: 5_000_000,
});
const vehCanvas = lastCanvas;
const insp = await importImage(makeFile("image/jpeg", 8_000_000, b64(8_000_000)), {
  maxEdge: 1280, quality: 0.82, maxInputBytes: 20_000_000, maxOutputBytes: 2_000_000,
});
ok("14. réglages véhicule (1600 px)", veh.optimized && vehCanvas.width === 1600 && vehCanvas.height === 1200, `${vehCanvas.width}x${vehCanvas.height} → ${veh.bytes} o`);
ok("14b. réglages inspection (1280 px)", insp.optimized && insp.bytes <= 2_000_000, `${insp.bytes} o`);

console.log(checks.join("\n"));
console.log(`\n${failures === 0 ? "TOUS LES TESTS PASSENT" : failures + " ÉCHEC(S)"} — ${checks.length} vérifications`);
process.exit(failures === 0 ? 0 : 1);
