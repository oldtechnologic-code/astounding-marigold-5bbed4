/* External Playwright / Chromium QA; see RAPPORT.md for setup. */
const {chromium}=require('playwright');
const {PNG}=require('pngjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const OUT='docs/journey-transition';
const lum=c=>c.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
const contrast=(a,b)=>{const[x,y]=[lum(rgb(a)),lum(rgb(b))].sort((a,b)=>a-b);return(y+.05)/(x+.05)};
(async()=>{
  const {default:C,inflate,setupLambdaEnvironment}=await import('/tmp/journey-tools/node_modules/@sparticuz/chromium/build/index.js');
  await inflate('/tmp/journey-tools/node_modules/@sparticuz/chromium/bin/al2023.tar.br');setupLambdaEnvironment('/tmp/al2023/lib');
  const b=await chromium.launch({executablePath:await C.executablePath(),args:C.args.filter(arg=>arg!=='--single-process')});
  const p=await b.newPage({reducedMotion:'no-preference'});await p.route(/https:\/\//,r=>r.abort());
  const proofs=[];
  for(const lang of ['fr','en','ar'])for(const width of [390,1440]){
    await p.setViewportSize({width,height:900});await p.goto(`http://localhost:3000/${lang==='fr'?'':lang}`,{waitUntil:'domcontentloaded'});
    await p.evaluate(()=>document.fonts.ready);
    const section=p.locator('.family-journeys'),cta=p.locator('.nos-vehicules__cta'),reference=p.locator('.fleet-section .fleet-section__all-cta');
    await section.scrollIntoViewIfNeeded();await p.waitForTimeout(2900);await p.evaluate(()=>document.fonts.ready);
    const get=el=>el.evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return{background:s.backgroundColor,color:s.color,border:s.borderColor,outline:s.outlineColor,outlineStyle:s.outlineStyle,outlineWidth:s.outlineWidth,outlineOffset:s.outlineOffset,focusVisible:e.matches(':focus-visible'),width:r.width,height:r.height,arrow:getComputedStyle(e.querySelector('svg')).transform}});
    const states={normal:await get(cta)};assert(states.normal.width>=44&&states.normal.height>=44);assert(contrast(states.normal.color,states.normal.background)>=4.5);
    for(const [key,el] of [['family',cta],['reference',reference]]){
      await el.hover();await p.waitForTimeout(300);const hover=await get(el);
      await p.mouse.down();await p.waitForTimeout(250);const active=await get(el);
      // Release outside the link: state test must not navigate.
      await p.mouse.move(1,1);await p.mouse.up();await p.keyboard.press('Tab');await el.focus();await p.waitForTimeout(300);const focus=await get(el);
      assert(focus.focusVisible);assert.equal(focus.outlineStyle,'solid');assert.equal(focus.outlineWidth,'2px');assert.equal(focus.outlineOffset,'2px');
      assert(contrast(focus.outline,'rgb(239, 239, 239)')>=3);
      for(const state of [hover,active])assert(contrast(state.color,state.background)>=4.5);
      states[key]={hover,active,focus};
    }
    for(const state of ['hover','active','focus'])for(const key of ['color','border','outline','outlineStyle','outlineWidth','outlineOffset','arrow'])assert.equal(states.family[state][key],states.reference[state][key],`${lang}/${width}/${state}/${key}`);
    for(const state of ['hover','active'])assert.equal(states.family[state].background,states.reference[state].background);
    // Isolated reveal stability AFTER fonts and initial rendering settle.
    await section.scrollIntoViewIfNeeded();await p.waitForTimeout(500);
    await p.evaluate(()=>{window.__shifts=[];window.__observer=new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.sources?.some(s=>s.node?.closest?.('.family-journeys,.notre-selection')))window.__shifts.push({value:e.value,sources:e.sources.map(s=>s.node?.className)})});window.__observer.observe({type:'layout-shift'});window.__before=document.querySelector('.family-card').getBoundingClientRect().toJSON();const s=document.querySelector('.family-journeys');s.classList.remove('is-revealed');void s.offsetWidth;s.classList.add('is-revealed')});
    await p.waitForTimeout(1900);const motion=await p.evaluate(()=>({shifts:window.__shifts,before:window.__before,after:document.querySelector('.family-card').getBoundingClientRect().toJSON()}));
    assert.equal(motion.shifts.length,0,JSON.stringify(motion.shifts));assert.deepEqual(motion.before,motion.after);
    const reservation=await p.locator('.family-photo img').evaluate(async img=>{const photo=img.closest('.family-photo'),rect=()=>{const r=photo.getBoundingClientRect();return{width:r.width,height:r.height}},before=rect(),src=img.getAttribute('src'),set=img.getAttribute('srcset');img.removeAttribute('srcset');img.removeAttribute('src');const empty=rect();img.setAttribute('src',src);img.setAttribute('srcset',set);await img.decode();return{before,empty,loaded:rect()}});
    assert.deepEqual(reservation.before,reservation.empty);assert.deepEqual(reservation.before,reservation.loaded);
    // Pixel proof of continuous white outer edges from VDM through the heading.
    await p.addStyleTag({content:'nextjs-portal{display:none!important}'});
    await p.evaluate(()=>{window.__fixed=[];document.querySelectorAll('body *').forEach(e=>{if(['fixed','sticky'].includes(getComputedStyle(e).position)){window.__fixed.push([e,e.style.visibility]);e.style.visibility='hidden'}})});
    const clip=await p.evaluate(()=>{const v=document.querySelector('.vdm-section').getBoundingClientRect(),h=document.querySelector('.family-heading').getBoundingClientRect();return{x:0,y:Math.floor(v.bottom+scrollY-30),width:innerWidth,height:Math.floor(h.bottom-v.bottom+30)}});
    const png=PNG.sync.read(await p.screenshot({clip,fullPage:true,animations:'disabled'}));
    for(let y=0;y<png.height;y++)for(const x of [2,png.width-3])assert.deepEqual([...png.data.subarray((y*png.width+x)*4,(y*png.width+x)*4+3)],[255,255,255],`${lang}/${width}/white ${x},${y}`);
    await p.evaluate(()=>window.__fixed.forEach(([e,v])=>e.style.visibility=v));
    const headingLevels=await p.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(e=>e.closest('.vdm-section,.notre-selection,.family-journeys')).map(e=>e.tagName));
    assert.deepEqual(headingLevels,['H2','H2','H2','H3']);
    await cta.focus();await cta.press('Enter');await p.waitForURL(/\/vehicules(?:\?.*)?$/);
    proofs.push({lang,width,states,motion,reservation,whiteEdges:true,headingLevels,keyboardNavigation:true});console.log(lang,width,'states / stability / white / link PASS');
  }
  const fallbacks=[];
  for(const lang of ['fr','en','ar']){
    const context=await b.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const page=await context.newPage();await page.route(/https:\/\//,r=>r.abort());await page.goto(`http://localhost:3000/${lang==='fr'?'':lang}`,{waitUntil:'domcontentloaded'});assert.equal(await page.locator('.family-card').evaluate(e=>getComputedStyle(e).opacity),'1');assert.equal(await page.locator('.family-journeys h2').count(),1);assert.equal(await page.locator('.family-journeys h3').count(),1);await context.close();
    const reduced=await b.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}});const rp=await reduced.newPage();await rp.route(/https:\/\//,r=>r.abort());await rp.goto(`http://localhost:3000/${lang==='fr'?'':lang}`,{waitUntil:'domcontentloaded'});await rp.locator('.family-card').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await rp.waitForFunction(()=>document.querySelector('.family-journeys').classList.contains('is-revealed'));await rp.waitForTimeout(550);assert.equal(await rp.locator('.family-photo img').evaluate(e=>getComputedStyle(e).transform),'none');assert.equal(await rp.locator('.family-card').evaluate(e=>getComputedStyle(e).animationDuration),'0.4s');assert.equal(await rp.locator('.family-word__inner').first().evaluate(e=>getComputedStyle(e).transform),'none');await reduced.close();fallbacks.push({lang,noJS:true,reducedMotion:true});
  }
  const rescueContext=await b.newContext();await rescueContext.addInitScript(()=>{window.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}}});const rescuePage=await rescueContext.newPage();await rescuePage.route(/https:\/\//,r=>r.abort());await rescuePage.goto('http://localhost:3000',{waitUntil:'domcontentloaded'});await rescuePage.waitForTimeout(3000);assert.equal(await rescuePage.locator('.family-card').evaluate(e=>getComputedStyle(e).opacity),'1');assert.equal(await rescuePage.locator('.family-subtitle').evaluate(e=>getComputedStyle(e).opacity),'1');
  fs.writeFileSync(`${OUT}/interactions.json`,JSON.stringify({proofs,fallbacks,observerRescue:true},null,2));await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
