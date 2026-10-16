/* External QA tooling only; no application dependency.
 NODE_PATH=/tmp/journey-tools/node_modules node scripts/test/journey-transition.cjs before|after */
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const OUT = 'docs/journey-transition';
const phase = process.argv[2] || 'after';
const names = {
  fr: ['Votre voyage, notre passion.', 'La route est plus belle en famille.'],
  en: ['Your journey, our passion.', 'The road is better with family.'],
  ar: ['رحلتكم، شغفنا.', 'الطريق أجمل مع العائلة'],
};
(async () => {
  const Chromium = (await import('/tmp/journey-tools/node_modules/@sparticuz/chromium/build/index.js')).default;
  const { inflate, setupLambdaEnvironment } = await import('/tmp/journey-tools/node_modules/@sparticuz/chromium/build/index.js');
  await inflate('/tmp/journey-tools/node_modules/@sparticuz/chromium/bin/al2023.tar.br');
  setupLambdaEnvironment('/tmp/al2023/lib');
  const browser = await chromium.launch({ executablePath: await Chromium.executablePath(), args: Chromium.args });
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  const page = await context.newPage();
  // Only external resources are blocked. All site assets and navigations remain live.
  await page.route(/https:\/\//, route => route.abort());
  fs.mkdirSync(`${OUT}/${phase}`, { recursive: true });
  const results = [];
  const baseline = phase === 'after' ? JSON.parse(fs.readFileSync(`${OUT}/before.json`)) : [];
  for (const lang of ['fr', 'en', 'ar']) {
    await page.goto(`http://localhost:3000/${lang === 'fr' ? '' : lang}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
    for (const width of [375, 390, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.locator('.notre-selection').scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
      await page.locator('.family-card').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await page.waitForTimeout(2700);
      await page.locator('.family-photo img').evaluate(e => e.decode());
      await page.evaluate(() => document.fonts.ready);
      const data = await page.evaluate(() => {
        const family = document.querySelector('.family-journeys');
        const rect = e => { const r = e.getBoundingClientRect(); return { x:r.x, y:r.y + scrollY, width:r.width, height:r.height, bottom:r.bottom + scrollY }; };
        const style = (e, props) => Object.fromEntries(props.map(p => [p, getComputedStyle(e)[p]]));
        const typo = ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','textAlign'];
        const title = family.querySelector('.nos-vehicules__title');
        const header = family.querySelector('.family-heading__title');
        const photo = family.querySelector('.family-photo');
        const cta = family.querySelector('a');
        const ref = document.querySelector('.fleet-section__all-cta');
        const selection = document.querySelector('.notre-selection');
        return {
          scrollWidth:document.documentElement.scrollWidth,
          dir:document.documentElement.dir,
          selectionBg:getComputedStyle(selection).backgroundColor,
          vdmBg:getComputedStyle(document.querySelector('.vdm-section')).backgroundColor,
          headerBg:header && getComputedStyle(header.closest('.family-heading')).backgroundColor,
          family:rect(family), photo:rect(photo), card:rect(selection.querySelector('.ns-window')),
          header:header && rect(header), vdmTitle:rect(document.querySelector('.vdm-section h2')),
          headerStyle:header && style(header,typo), vdmTitleStyle:style(document.querySelector('.vdm-section h2'),typo),
          titleTag:title.tagName, titleText:title.textContent, titleStyle:style(title,typo),
          headings:[...family.querySelectorAll('h1,h2,h3,h4')].map(e=>({level:e.tagName,label:e.getAttribute('aria-label')||e.textContent})),
          road:family.querySelectorAll('.family-road').length, eyebrow:family.querySelectorAll('.arc-eyebrow').length,
          pseudo:getComputedStyle(family,'::before').content,
          button:style(cta,['backgroundColor','color','borderColor','borderWidth','borderRadius','fontSize','fontWeight','minHeight','outlineStyle','outlineWidth']),
          referenceButton:style(ref,['backgroundColor','color','borderColor','borderWidth','borderRadius','fontSize','fontWeight','minHeight','outlineStyle','outlineWidth']),
          href:cta.getAttribute('href'), buttonText:cta.textContent,
          protected: {
            peugeot:selection.querySelector('.ns-window').innerHTML,
            titleStyle:style(title,typo),
            photoMarkup:photo.innerHTML,
            photoStyle:style(photo,['aspectRatio','overflow','minHeight']),
            imageStyle:style(photo.querySelector('img'),['objectFit','objectPosition','filter']),
            copyStyle:style(family.querySelector('.family-copy'),['backgroundColor','paddingInlineStart','paddingInlineEnd','paddingTop','paddingBottom']),
            content:[...family.querySelectorAll('.family-subtitle,.family-price,.nos-vehicules__offer')].map(e=>({html:e.innerHTML,style:style(e,[...typo,'borderBlockStartWidth','borderBlockEndWidth','paddingTop','paddingBottom'])})),
          }
        };
      });
      if (phase === 'after') {
        const before = baseline.find(x => x.lang === lang && x.width === width);
        // Desktop copy padding redistributes the removed eyebrow's line box
        // specifically to preserve the otherwise content-driven photo crop.
        const protectedBefore = structuredClone(before.protected);
        const protectedAfter = structuredClone(data.protected);
        for (const sample of [protectedBefore, protectedAfter]) {
          delete sample.copyStyle.paddingTop; delete sample.copyStyle.paddingBottom;
        }
        assert.deepEqual(protectedAfter, protectedBefore, `Protected content changed: ${lang}/${width}`);
        assert(Math.abs(data.photo.width-before.photo.width)<0.1);
        assert(Math.abs(data.photo.height-before.photo.height)<0.1);
        assert.equal(data.scrollWidth,width);
        assert.equal(data.selectionBg,data.vdmBg); assert.equal(data.headerBg,data.vdmBg);
        assert.equal(data.road,0); assert.equal(data.eyebrow,0); assert.equal(data.pseudo,'none');
        assert.equal(data.titleTag,'H3');
        assert.equal(data.titleText.trim(),names[lang][1]);
        assert.deepEqual(data.headerStyle,data.vdmTitleStyle);
        assert(Math.abs((lang==='ar' ? data.header.x+data.header.width-data.vdmTitle.x-data.vdmTitle.width : data.header.x-data.vdmTitle.x))<1);
        data.gaps = { cardToHeading:data.header.y-data.card.bottom, headingToPhoto:data.photo.y-data.header.bottom };
        assert(data.gaps.cardToHeading>data.gaps.headingToPhoto);
        assert(data.gaps.headingToPhoto>=20);
        assert.deepEqual(data.headings.map(h=>h.level),['H2','H3']);
        assert.deepEqual(data.headings.map(h=>h.label),names[lang]);
        const family = page.locator('.family-journeys');
        for (const [i,name] of names[lang].entries()) assert.equal(await family.getByRole('heading',{level:i+2,name,exact:true}).count(),1);
        assert.equal(data.href,'/vehicules');
        assert.equal(data.href,before.href); assert.equal(data.buttonText,before.buttonText);
        assert.equal(data.button.backgroundColor,data.vdmBg);
        for (const key of ['color','borderColor','borderWidth','borderRadius','fontSize','fontWeight','minHeight']) assert.equal(data.button[key],data.referenceButton[key],key);
      }
      // Test-only hide floating chrome, leaving every production section intact.
      await page.evaluate(() => {window.__fixed=[]; document.querySelectorAll('body *').forEach(e=>{if(['fixed','sticky'].includes(getComputedStyle(e).position)){window.__fixed.push([e,e.style.visibility]);e.style.visibility='hidden'}})});
      await page.locator('.notre-selection').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
      await page.waitForTimeout(500);
      const clip=await page.evaluate(()=>{const s=document.querySelector('.vdm-section').getBoundingClientRect(),f=document.querySelector('.family-journeys').getBoundingClientRect();const y=Math.max(0,s.bottom+scrollY-80);return{x:0,y,width:innerWidth,height:Math.ceil(f.bottom+scrollY-y)}});
      await page.screenshot({path:`${OUT}/${phase}/${lang}-${width}.png`,clip,fullPage:true,animations:'disabled'});
      await page.evaluate(()=>window.__fixed.forEach(([e,v])=>e.style.visibility=v));
      results.push({lang,width,...data}); console.log(phase,lang,width,'PASS');
    }
  }
  fs.writeFileSync(`${OUT}/${phase}.json`,JSON.stringify(results,null,2));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
