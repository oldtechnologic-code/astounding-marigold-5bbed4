/** Vérification des 5 corrections d'accueil (2026-10-22).
 *
 *   npm i --no-save @sparticuz/chromium puppeteer-core
 *   DEMO_MODE=true npm run dev -- --hostname 0.0.0.0
 *   node scripts/test/homepage-fixes-check.mjs
 *
 * Couvre : hero slide 3 (trait rouge retiré, eyebrow blanc), voiture du
 * mois (pilule dorée + espacements), étape « Véhicules disponibles »
 * (débordement nul, cartes compactes, filtres à libellé court), puis
 * témoignages / FAQ (espacements 32 / 20 / 28 / 64-96). Viewports
 * 360-430 / 768 / 1280, locales FR / AR (RTL) / EN.
 */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { launchBrowser, BASE_URL } from "./fleet-carousel-harness.mjs";

const browser = await launchBrowser();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = "design-proofs/homepage-fixes";
await mkdir(OUT, { recursive: true });

let checks = 0;
const ok = (label, condition, detail = "") => {
  checks += 1;
  assert.equal(condition, true, `${label}${detail ? ` — ${detail}` : ""}`);
  console.log(`  ✓ ${label}${detail ? ` (${detail})` : ""}`);
};

async function newPage({ width, height = 900, lang = "fr" }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.evaluateOnNewDocument((locale) => {
    try {
      document.cookie = `arc_lang=${locale}; path=/`;
      localStorage.setItem("arc_lang", locale);
    } catch {
      /* stockage indisponible : locale par défaut */
    }
  }, lang);
  return page;
}

async function openHome(page) {
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle2", timeout: 120_000 });
  await page.waitForSelector(".hero-slider .hero-pill", { timeout: 60_000 });
}

const shoot = async (page, name) => {
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

/* ---------------------------------------------------------------- HERO */
async function selectSlide(page, index) {
  // Les pastilles existent en double (couche générique + couche « coming
  // soon ») : on pilote celles de la couche générique, toujours montées.
  await page.evaluate((i) => {
    const pills = [...document.querySelectorAll(".hero-slider__content:not(.hero-cs) .hero-pill")];
    pills[i]?.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  }, index);
  await wait(900);
}

async function checkHero(page, tag) {
  console.log(`HERO ${tag}`);
  const pillCount = await page.evaluate(
    () => document.querySelectorAll(".hero-slider__content:not(.hero-cs) .hero-pill").length,
  );
  assert.equal(pillCount, 3, "trois pastilles (3 visuels)");

  // Slide 2 : aucun trait rouge.
  await selectSlide(page, 1);
  ok("slide 2 : aucun trait rouge", await page.evaluate(() => document.querySelectorAll(".hero-line").length === 0));

  // Slide 3 : trait retiré, eyebrow blanc, trait de l'eyebrow rouge, titre accent rouge.
  await selectSlide(page, 2);
  const s3 = await page.evaluate(() => {
    const cs = document.querySelector(".hero-cs");
    const kicker = cs?.querySelector(".hero-cs__kicker");
    const spans = kicker ? [...kicker.querySelectorAll(":scope > span > span")] : [];
    const accent = cs?.querySelector(".hero-cs__accent");
    return {
      active: cs?.dataset.active,
      lineInSlide3: cs ? cs.querySelectorAll(".hero-line").length : -1,
      linesAnywhere: document.querySelectorAll(".hero-line").length,
      kickerColor: kicker ? getComputedStyle(kicker).color : null,
      trait: spans.map((s) => getComputedStyle(s).backgroundColor),
      accentColor: accent ? getComputedStyle(accent).color : null,
      kickerText: kicker?.textContent?.trim() ?? "",
      accentText: accent?.textContent?.trim() ?? "",
    };
  });
  assert.equal(s3.active, "true", "visuel 3 actif");
  ok("slide 3 : trait rouge absent", s3.lineInSlide3 === 0 && s3.linesAnywhere === 0,
    `lines=${s3.linesAnywhere}`);
  ok("slide 3 : eyebrow en blanc 0.9", s3.kickerColor === "rgba(255, 255, 255, 0.9)", s3.kickerColor);
  ok("slide 3 : petit trait de l'eyebrow rouge",
    s3.trait.length === 2 && s3.trait[0] === "rgb(224, 30, 45)",
    s3.trait.join(" / "));
  ok("slide 3 : titre accent rouge inchangé", s3.accentColor === "rgb(224, 30, 45)", s3.accentColor);
  await shoot(page, `hero-slide3-${tag}`);

  // Slide 1 : le trait est là, visible, avec son animation de tracé.
  await selectSlide(page, 0);
  const s1 = await page.evaluate(() => {
    const line = document.querySelector(".hero-line");
    const path = line?.querySelector(".hero-line__path");
    return {
      count: document.querySelectorAll(".hero-line").length,
      opacity: path ? getComputedStyle(path).opacity : null,
      stroke: path ? getComputedStyle(path).stroke : null,
      dash: path ? getComputedStyle(path).strokeDasharray : null,
      drawAnim: path ? getComputedStyle(path).animationName : null,
    };
  });
  ok("slide 1 : trait rouge présent", s1.count === 1, `count=${s1.count}`);
  ok("slide 1 : trait opaque / tracé", s1.opacity === "1", `opacity=${s1.opacity}`);
  ok("slide 1 : animation de tracé conservée", s1.drawAnim === "hero-line-draw" || s1.dash?.startsWith("100"),
    `anim=${s1.drawAnim} dash=${s1.dash}`);
  await shoot(page, `hero-slide1-${tag}`);
}

/* -------------------------------------------------- VOITURE DU MOIS */
async function checkCarOfMonth(page, tag, { lang }) {
  console.log(`VOITURE DU MOIS ${tag}`);
  await page.$eval("#voiture-du-mois", (el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await wait(700);
  const v = await page.evaluate(() => {
    const section = document.querySelector(".vdm-section");
    const cta = section.querySelector(".fleet-slide__cta");
    const buy = section.querySelector(".fleet-slide__buy");
    const info = section.querySelector(".fleet-slide__info");
    const reassure = section.querySelector(".fleet-slide__reassure");
    const price = section.querySelector(".vdm-price");
    const stage = section.querySelector(".vdm-stage");
    const cs = getComputedStyle(cta);
    const rtl = document.documentElement.dir === "rtl";
    const stageR = stage.getBoundingClientRect();
    const buyR = buy.getBoundingClientRect();
    const reassR = reassure.getBoundingClientRect();
    const priceR = price.getBoundingClientRect();
    const infoR = info.getBoundingClientRect();
    // La ligne ne doit pas faire grandir sa boîte hors de la carte
    // (nowrap + align-items:flex-start = boîte content-size qui déborde).
    const fits = rtl
      ? reassR.left >= infoR.left - 0.5 && reassure.scrollWidth <= reassure.clientWidth + 1
      : reassR.right <= infoR.right + 0.5 && reassure.scrollWidth <= reassure.clientWidth + 1;
    return {
      bgImage: cs.backgroundImage,
      bgColor: cs.backgroundColor,
      color: cs.color,
      height: cta.getBoundingClientRect().height,
      radius: cs.borderRadius,
      justify: getComputedStyle(buy).justifyContent,
      align: getComputedStyle(buy).alignItems,
      photoToLine1: Math.round((buyR.top - stageR.bottom) * 10) / 10,
      line1ToLine2: Math.round((reassR.top - buyR.bottom) * 10) / 10,
      infoAlign: getComputedStyle(info).alignItems,
      sameMargin: rtl
        ? Math.abs(reassR.right - priceR.right) <= 1
        : Math.abs(reassR.left - priceR.left) <= 1,
      fs: getComputedStyle(reassure).fontSize,
      color2: getComputedStyle(reassure).color,
      oneLine: fits && reassR.height <= 26,
      text: reassure.textContent.trim(),
      viewportOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  ok("CTA : dégradé doré (--gold-light → --gold)",
    v.bgImage.includes("linear-gradient") && v.bgImage.includes("rgb(216, 191, 138)")
      && (v.bgImage.includes("rgb(198, 165, 107)") || v.bgImage.includes("rgb(201, 164, 76)")),
    v.bgImage);
  ok("CTA : texte noir sur or", v.color === "rgb(10, 10, 10)", v.color);
  ok("CTA : hauteur 44-48 px + pilule", v.height >= 44 && v.height <= 48 && parseFloat(v.radius) >= 990,
    `h=${v.height} r=${v.radius}`);
  ok("ligne 1 : prix gauche / bouton droite, centrés",
    v.justify === "space-between" && v.align === "center", `${v.justify} / ${v.align}`);
  ok("photo → ligne 1 : 20 px", Math.abs(v.photoToLine1 - 20) <= 1, `${v.photoToLine1}px`);
  ok("ligne 1 → ligne 2 : 14 px", Math.abs(v.line1ToLine2 - 14) <= 1, `${v.line1ToLine2}px`);
  ok("ligne 2 alignée sur la marge du prix", v.sameMargin);
  ok("ligne 2 : 13-14 px", v.fs === "13px" || v.fs === "14px", v.fs);
  ok("ligne 2 : une seule ligne, dans la carte", v.oneLine,
    `fs=${v.fs} text="${v.text.slice(0, 40)}…"`);
  const expectWord = { fr: "Annulation gratuite", en: "Free cancellation", ar: "إلغاء مجاني" }[lang];
  ok("ligne 2 : texte traduit", v.text.includes(expectWord), v.text);
  ok("pas de scroll horizontal", v.viewportOverflow <= 0, `${v.viewportOverflow}px`);
  await shoot(page, `car-of-month-${tag}`);
}

/* ------------------------------------------------ RÉSERVATION ÉTAPE 3 */
async function search(page) {
  // Étapes 0 → 1 → 2 puis recherche (bouton unique de la carte).
  for (let step = 0; step < 3; step += 1) {
    await page.waitForSelector(".booking-onboarding__next", { timeout: 30_000 });
    await page.$eval(".booking-onboarding__next", (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.$eval(".booking-onboarding__next", (el) => el.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
    await wait(650);
  }
  await page.waitForSelector(".booking-results__title", { timeout: 45_000 });
  await wait(400);
}

async function checkBooking(page, tag, { lang }) {
  console.log(`ÉTAPE « VÉHICULES DISPONIBLES » ${tag}`);
  await page.$eval("#reservation", (el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  await wait(400);
  await search(page);

  const b = await page.evaluate(() => {
    const widget = document.querySelector("#reservation");
    const results = widget.querySelector(".booking-results");
    const w = widget.getBoundingClientRect();
    const r = results.getBoundingClientRect();
    const title = results.querySelector(".booking-results__title");
    const count = results.querySelector(".booking-results__count");
    const tr = title.getBoundingClientRect();
    const cr = count.getBoundingClientRect();
    const controls = [...results.querySelectorAll(".booking-filters-row__select")];
    const card = results.querySelector(".fleet-card--results");
    const media = card.querySelector(".fleet-card__media");
    // Les véhicules de démonstration n'ont pas de photo (placeholder) :
    // on sonde les styles de l'image via un <img> jetable portant les
    // mêmes classes — les règles CSS s'appliquent par l'ancêtre aussi.
    let objectFit = null;
    let objectPos = null;
    const probe = document.createElement("img");
    probe.className = "fleet-card__img";
    media.appendChild(probe);
    objectFit = getComputedStyle(probe).objectFit;
    objectPos = getComputedStyle(probe).objectPosition;
    probe.remove();
    const body = card.querySelector(".fleet-card__body");
    const specs = card.querySelector(".fleet-card__specs");
    const foot = card.querySelector(".fleet-card__foot");
    const cs = getComputedStyle(body);
    return {
      widgetScroll: widget.scrollWidth - widget.clientWidth,
      pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      resultsInside: r.left >= w.left - 0.5 && r.right <= w.right + 0.5,
      titleInside: tr.right <= w.right + 0.5 && tr.left >= w.left - 0.5,
      countInside: cr.right <= w.right + 0.5,
      titleText: title.textContent.trim(),
      countText: count.textContent.trim(),
      // La ligne dépôt → retour du récap ne doit pas être rognée (…).
      routeFull: (() => {
        const el = document.querySelector(".booking-summary-card__route");
        return !el || el.scrollWidth <= el.clientWidth + 1;
      })(),
      widths: controls.map((c) => Math.round(c.getBoundingClientRect().width)),
      heights: controls.map((c) => Math.round(c.getBoundingClientRect().height)),
      labels: controls.map((c) => c.querySelector(".booking-filters-row__value").textContent.trim()),
      truncated: controls.map((c) => {
        const v = c.querySelector(".booking-filters-row__value");
        return v.scrollWidth > v.clientWidth + 1;
      }),
      icons: controls.map((c) => !!c.querySelector(".booking-filters-row__icon svg")),
      chevrons: controls.map((c) => !!c.querySelector(".booking-filters-row__chevron")),
      mediaRatio: +(media.getBoundingClientRect().width / media.getBoundingClientRect().height).toFixed(3),
      objectFit,
      objectPos,
      bodyPad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(" "),
      bodyGap: cs.rowGap,
      footBorder: getComputedStyle(foot).borderTopWidth,
      footPad: [getComputedStyle(foot).paddingTop, getComputedStyle(foot).paddingLeft].join(" "),
      specsToFoot: Math.round((foot.getBoundingClientRect().top - specs.getBoundingClientRect().bottom) * 10) / 10,
      specsH: Math.round(specs.getBoundingClientRect().height * 10) / 10,
      // Le prix ne doit JAMAIS passer sous le bouton : soit il tient dans
      // sa colonne (side-by-side), soit la ligne est empilée (≤ 429 px).
      priceFits: (() => {
        const pricing = card.querySelector(".fleet-card__pricing");
        const row = pricing.firstElementChild;
        return row.scrollWidth <= pricing.clientWidth + 1;
      })(),
      footArrangement: (() => {
        const pricing = card.querySelector(".fleet-card__pricing").getBoundingClientRect();
        const ctaR = foot.querySelector(".fleet-card__cta").getBoundingClientRect();
        if (ctaR.top >= pricing.bottom - 0.5) return "stacked";
        if (ctaR.left >= pricing.right - 0.5 || ctaR.right <= pricing.left + 0.5) return "row";
        return "OVERLAP";
      })(),
      countTextOk: true,
    };
  });

  ok("aucun débordement (widget / page)", b.widgetScroll <= 0 && b.pageScroll <= 0,
    `widget=${b.widgetScroll} page=${b.pageScroll}`);
  ok("contenu dans la bordure dorée", b.resultsInside && b.titleInside && b.countInside);
  const expectedTitle = { fr: "Véhicules disponibles", en: "Available vehicles", ar: "سيارات متاحة" }[lang];
  ok("titre + compteur présents", b.titleText === expectedTitle && b.countText.length > 0 && b.countText !== b.titleText,
    `${b.titleText} / ${b.countText}`);
  ok("récap : dépôt → retour non tronqué", b.routeFull);
  ok("boutons de filtre : largeurs égales (>= 2)", b.widths.length === 2 && b.widths[0] === b.widths[1],
    `${b.widths.join(" = ")}px`);
  ok("boutons : hauteur 44 px", b.heights.every((h) => h === 44), b.heights.join(", "));
  ok("boutons : icône + chevron", b.icons.every(Boolean) && b.chevrons.every(Boolean));
  ok("boutons : aucun libellé tronqué", b.truncated.every((t) => t === false), b.labels.join(" | "));
  const shortLabels = {
    fr: ["Catégories", "Prix ↑"],
    en: ["Categories", "Price ↑"],
    ar: ["الفئات", "السعر ↑"],
  }[lang];
  ok("boutons : libellés courts traduits", b.labels[0] === shortLabels[0] && b.labels[1] === shortLabels[1],
    b.labels.join(" | "));
  ok("cartes : photo 4:3", Math.abs(b.mediaRatio - 4 / 3) < 0.02, `ratio=${b.mediaRatio}`);
  ok("cartes : object-fit cover, center 40 %",
    b.objectFit === "cover" && (b.objectPos === "center 40%" || b.objectPos === "50% 40%"),
    `${b.objectFit} / ${b.objectPos}`);
  ok("cartes : pied à 14 px", b.bodyPad === "14px 14px 14px 14px" && b.footPad.startsWith("0px"),
    `body=${b.bodyPad} foot=${b.footPad}`);
  ok("cartes : séparateur supprimé, 12 px d'air", b.footBorder === "0px" && Math.abs(b.specsToFoot - 12) <= 1,
    `border=${b.footBorder} gap=${b.specsToFoot}px`);
  ok("cartes : specs sur une seule ligne", b.specsH <= 21, `h=${b.specsH}px`);
  ok("cartes : prix jamais sous le bouton", b.priceFits && b.footArrangement !== "OVERLAP",
    `${b.footArrangement} / fits=${b.priceFits}`);
  await shoot(page, `booking-results-${tag}`);

  /* --- Menus déroulants : bouton court, menu complet, dans la carte --- */
  const [catBtn, sortBtn] = await page.$$(".booking-filters-row__select");
  const inside = () =>
    page.evaluate(() => {
      const menu = document.querySelector(".booking-filters-row__menu");
      const w = document.querySelector("#reservation").getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      return m.left >= w.left - 0.5 && m.right <= w.right + 0.5 && m.top >= w.top - 0.5;
    });

  // Ouverture clavier (Enter), libellés complets, fermeture Échap.
  await page.$eval(".booking-filters-row__select", (el) => el.focus());
  await page.keyboard.press("Enter");
  await wait(250);
  const menuOpen = await page.evaluate(() => !!document.querySelector(".booking-filters-row__menu"));
  ok("menu catégorie : ouverture clavier", menuOpen);
  ok("menu catégorie : reste dans la bordure", await inside());
  const catMenu = await page.evaluate(() => ({
    options: [...document.querySelectorAll(".booking-filters-row__option")].map((o) => ({
      text: o.textContent.trim(),
      clipped: o.scrollWidth > o.clientWidth + 1,
    })),
    truncatedInside: (() => {
      const menu = document.querySelector(".booking-filters-row__menu");
      return menu.scrollWidth > menu.clientWidth + 1;
    })(),
  }));
  const fullCat = { fr: "Toutes catégories", en: "All categories", ar: "جميع الفئات" }[lang];
  ok("menu catégorie : libellé complet", catMenu.options[0]?.text === fullCat, catMenu.options[0]?.text);
  ok("menu catégorie : rien de tronqué", catMenu.truncatedInside === false && catMenu.options.every((o) => !o.clipped));
  await page.keyboard.press("Escape");
  await wait(200);
  ok("menu catégorie : fermeture Échap",
    (await page.evaluate(() => document.querySelectorAll(".booking-filters-row__menu").length)) === 0);

  // Choix d'une catégorie → le bouton affiche son nom (ex. « SUV »).
  await catBtn.click();
  await wait(250);
  await page.evaluate(() => {
    const option = [...document.querySelectorAll(".booking-filters-row__option")]
      .find((o) => o.textContent.trim().toUpperCase() === "SUV");
    option?.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  });
  await wait(250);
  const afterPick = await page.evaluate(() =>
    document.querySelector(".booking-filters-row__select .booking-filters-row__value").textContent.trim());
  ok("catégorie choisie → bouton = son nom", afterPick === "SUV", afterPick);
  // Rouvrir puis remettre « Catégories ».
  await catBtn.click();
  await wait(200);
  await page.evaluate(() => {
    document.querySelector(".booking-filters-row__option")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  });
  await wait(200);

  // Tri : bouton « Prix ↑ », menu avec libellés complets.
  await sortBtn.click();
  await wait(250);
  const sortMenu = await page.evaluate(() => {
    const menu = document.querySelector(".booking-filters-row__menu");
    const w = document.querySelector("#reservation").getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    return {
      inside: m.left >= w.left - 0.5 && m.right <= w.right + 0.5,
      clipped: menu.scrollWidth > menu.clientWidth + 1,
      options: [...menu.querySelectorAll(".booking-filters-row__option")].map((o) => ({
        text: o.textContent.trim(),
        clipped: o.scrollWidth > o.clientWidth + 1,
      })),
      button: [...document.querySelectorAll(".booking-filters-row__select .booking-filters-row__value")]
        .map((v) => v.textContent.trim()),
    };
  });
  const fullSort = {
    fr: "Trier : tarif croissant",
    en: "Sort: price low to high",
    ar: "ترتيب: السعر تصاعديًا",
  }[lang];
  ok("menu tri : reste dans la bordure", sortMenu.inside);
  ok("menu tri : libellés complets", sortMenu.options[0]?.text === fullSort, sortMenu.options[0]?.text);
  ok("menu tri : rien de tronqué", sortMenu.clipped === false && sortMenu.options.every((o) => !o.clipped));
  ok("bouton tri : « Prix ↑ » conservé", sortMenu.button[1] === shortLabels[1], sortMenu.button.join(" | "));
  await page.keyboard.press("Escape");
  await wait(200);
  await shoot(page, `booking-filters-${tag}`);
}

/* ------------------------------------------------ TÉMOIGNAGES / FAQ */
async function checkTestimonials(page, tag, { width }) {
  console.log(`TÉMOIGNAGES / FAQ ${tag}`);
  await page.$eval(".testimonial-switcher", (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await wait(700);
  const t = await page.evaluate(() => {
    // Témoignages : unique section `section-y--top` de l'accueil.
    const section = document.querySelector("section.section-y--top");
    const sw = section.querySelector(".testimonial-switcher");
    const headerReveal = section.querySelector(".reveal");
    const cardReveal = sw.closest(".reveal");
    const card = sw.querySelector(".testimonial-switcher__card");
    const stack = sw.querySelector(".testimonial-switcher__stack");
    const quote = sw.querySelector(".testimonial-switcher__quote-region");
    const meta = sw.querySelector(".testimonial-switcher__meta");
    const rail = sw.querySelector(".testimonial-switcher__rail-wrap");
    // La FAQ suit directement les témoignages sur l'accueil (ordre du flux).
    const faqSection = section.nextElementSibling;
    const faqH2 = faqSection?.querySelector("h2");
    const faqGrid = faqH2?.closest(".grid") ?? faqSection;
    const round = (n) => Math.round(n * 10) / 10;
    return {
      headerToCard: round(cardReveal.getBoundingClientRect().top - headerReveal.getBoundingClientRect().bottom),
      quoteToMeta: round(meta.getBoundingClientRect().top - quote.getBoundingClientRect().bottom),
      metaToRail: round(rail.getBoundingClientRect().top - meta.getBoundingClientRect().bottom),
      cardTopSpace: round(stack.getBoundingClientRect().top - card.getBoundingClientRect().top),
      cardBottomSpace: round(card.getBoundingClientRect().bottom - stack.getBoundingClientRect().bottom),
      cardToSection: round(faqSection.getBoundingClientRect().top - card.getBoundingClientRect().bottom),
      cardToContent: round(faqGrid.getBoundingClientRect().top - card.getBoundingClientRect().bottom),
      sectionPad: getComputedStyle(faqSection).paddingTop,
      pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  const sectionY = width >= 1024 ? 96 : width >= 640 ? 80 : 64;
  ok("en-tête → carte noire : 32 px", Math.abs(t.headerToCard - 32) <= 1, `${t.headerToCard}px`);
  ok("citation → description : 20 px", Math.abs(t.quoteToMeta - 20) <= 1.5, `${t.quoteToMeta}px`);
  ok("description → avatars : 28 px", Math.abs(t.metaToRail - 28) <= 1.5, `${t.metaToRail}px`);
  ok("carte : padding bas = padding haut", Math.abs(t.cardTopSpace - t.cardBottomSpace) <= 1.5,
    `haut=${t.cardTopSpace} bas=${t.cardBottomSpace}`);
  ok(`carte → FAQ : ${sectionY} px`, Math.abs(t.cardToContent - sectionY) <= 1,
    `${t.cardToContent}px (pad ${t.sectionPad})`);
  ok("pas de scroll horizontal", t.pageScroll <= 0, `${t.pageScroll}px`);
  await shoot(page, `testimonials-faq-${tag}`);
}

/* ------------------------------------------------------------- RUN */
try {
  for (const [width, langs] of [
    [360, ["fr", "ar", "en"]],
    [430, ["fr"]],
    [768, ["fr", "ar"]],
    [1280, ["fr", "en"]],
  ]) {
    for (const lang of langs) {
      const tag = `${width}-${lang}`;
      console.log(`\n=== ${width} px / ${lang.toUpperCase()} ===`);
      const page = await newPage({ width, lang });
      try {
        await openHome(page);
        await checkHero(page, tag);
        await checkCarOfMonth(page, tag, { lang });
        await checkBooking(page, tag, { lang });
        await checkTestimonials(page, tag, { width });
      } finally {
        await page.close();
      }
    }
  }
  console.log(`\nALL PASS — ${checks} contrôles`);
} finally {
  await browser.close();
}
