/* No app dependencies. PLAYWRIGHT_MODULE, CHROMIUM and optional BASE_URL point to local tooling. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const OUT = 'docs/family-journeys';
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const sizes = [[360,800],[390,844],[430,932],[768,1024],[1440,900]];
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const results = [];
  for (const js of [true,false]) {
    const context = await browser.newContext({javaScriptEnabled:js,deviceScaleFactor:1});
    const page = await context.newPage();
    await page.route(/https:\/\//, r => r.abort());
    for (const lang of ['fr','ar']) {
      await page.goto(`${BASE}/${lang==='ar'?'ar':''}`,{waitUntil:'domcontentloaded'});
      await page.evaluate(()=>document.fonts.ready);
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        const dir=`${OUT}/${js?'after':'no-js'}`;fs.mkdirSync(dir,{recursive:true});
        const card=page.locator('.family-card');
        await card.waitFor();
        for (const position of ['entering','centered','leaving']) {
          await card.evaluate((el,pos)=>{const r=el.getBoundingClientRect();const target=pos==='entering'?innerHeight*.72:pos==='centered'?(innerHeight-r.height)/2:-r.height*.65;scrollBy({top:r.top-target,behavior:'instant'})},position);
          await page.waitForTimeout(position==='entering'?100:2400);
          await page.screenshot({path:`${dir}/${lang}-${width}-${position}.png`});
          if(position!=='centered')continue;
          const data=await card.evaluate(el=>{
            const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
            const title=el.querySelector('h2'),sub=el.querySelector('.family-sub'),eyebrow=el.querySelector('.family-eyebrow');
            const road=el.parentElement.querySelector('.family-road');
            return {card:rect(el),title:rect(title),sub:rect(sub),eyebrow:rect(eyebrow),copy:rect(el.querySelector('.family-copy')),
              photo:rect(el.querySelector('.family-photo')),img:rect(el.querySelector('img')),road:rect(road),
              gap:rect(el).y-document.querySelector('.ns-window').getBoundingClientRect().bottom,
              opacity:getComputedStyle(el).opacity,titleVisibility:getComputedStyle(title).visibility,
              titleLineHeight:parseFloat(getComputedStyle(title).lineHeight),subLineHeight:parseFloat(getComputedStyle(sub).lineHeight),
              scrollWidth:document.documentElement.scrollWidth,bodyWidth:innerWidth,
              wordTransforms:[...el.querySelectorAll('.family-word__inner')].map(e=>getComputedStyle(e).transform),
              image:el.querySelector('img').currentSrc, imageLoaded:el.querySelector('img').complete,
              titleText:el.querySelector('.family-title__accessible').textContent,subText:sub.textContent,
              titleLines:[...new Set([...el.querySelectorAll('.family-word')].map(e=>Math.round(e.getBoundingClientRect().y)))].length,
              subtitleLines:Math.round(sub.getBoundingClientRect().height/parseFloat(getComputedStyle(sub).lineHeight))};
          });
          assert.equal(data.scrollWidth,width);
          assert.equal(data.opacity,'1');assert(data.titleLines<=3);assert(data.subtitleLines<=2);
          assert(data.imageLoaded);assert(data.wordTransforms.every(t=>t==='none'||t==='matrix(1, 0, 0, 1, 0, 0)'), JSON.stringify({lang,width,js,transforms:data.wordTransforms}));
          assert(Math.abs(data.gap-(width<768?96:120))<2);
          if(width<768){assert(data.card.height<=height-200);assert(data.card.y+data.card.height<height-70);}
          if(js){
            const style=await page.addStyleTag({content:'.family-copy{visibility:hidden!important}'});
            await page.screenshot({path:`/tmp/family-bg-${lang}-${width}.png`});
            await style.evaluate(e=>e.remove());
          }
          results.push({js,lang,width,height,...data});
        }
        if(js){
          const style=await page.addStyleTag({content:'.ns-pan{animation:none!important;transform:none!important}.notre-selection .reveal{opacity:1!important;transform:none!important}'});
          const car=page.locator('.ns-window');await car.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await page.waitForTimeout(300);
          await car.screenshot({path:`${dir}/peugeot-${lang}-${width}.png`});await style.evaluate(e=>e.remove());
        }
      }
    }
    await context.close();
  }
  const context=await browser.newContext({reducedMotion:'reduce'});const page=await context.newPage();await page.route(/https:\/\//,r=>r.abort());await page.goto(`${BASE}/ar`,{waitUntil:'domcontentloaded'});
  const reduced=await page.locator('.family-card').evaluate(el=>({opacity:getComputedStyle(el).opacity,animations:[el,...el.querySelectorAll('*')].map(e=>getComputedStyle(e).animationName),transforms:[el,...el.querySelectorAll('*')].map(e=>getComputedStyle(e).transform)}));assert.equal(reduced.opacity,'1');assert(reduced.animations.every(a=>a==='none'));assert(reduced.transforms.every(t=>t==='none'));
  await context.close();
  const fallback=await browser.newContext();await fallback.addInitScript(()=>{window.IntersectionObserver=class{observe(){} disconnect(){} unobserve(){}}});const fp=await fallback.newPage();await fp.route(/https:\/\//,r=>r.abort());await fp.goto(`${BASE}/`,{waitUntil:'domcontentloaded'});await fp.waitForTimeout(2400);
  const rescue=await fp.locator('.family-card').evaluate(el=>({opacity:getComputedStyle(el).opacity,subtitle:getComputedStyle(el.querySelector('.family-sub')).opacity,word:getComputedStyle(el.querySelector('.family-word__inner')).transform}));assert.equal(rescue.opacity,'1');assert.equal(rescue.subtitle,'1');assert.equal(rescue.word,'matrix(1, 0, 0, 1, 0, 0)');
  fs.writeFileSync(`${OUT}/checks.json`,JSON.stringify({results,reduced,rescue},null,2));await browser.close();console.log('PASS: 60 screenshots, 20 layout cases, reduced motion and stalled-observer safety.');
})().catch(e=>{console.error(e);process.exit(1)});
