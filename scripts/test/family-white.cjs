/* QA only, no application dependency. See docs/family-white/RAPPORT.md. */
const {chromium}=require('playwright');
const {PNG}=require('pngjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const phase=process.argv[2]||'after',OUT='docs/family-white';
const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);
const lum=c=>c.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const[x,y]=[lum(rgb(a)),lum(rgb(b))].sort((a,b)=>a-b);return(y+.05)/(x+.05)};
(async()=>{
 const modulePath=require.resolve('@sparticuz/chromium');
 const {default:C,inflate,setupLambdaEnvironment}=await import(modulePath);
 await inflate(path.resolve(path.dirname(modulePath),'../bin/al2023.tar.br'));setupLambdaEnvironment('/tmp/al2023/lib');
 const b=await chromium.launch({executablePath:await C.executablePath(),args:C.args.filter(a=>a!=='--single-process')});
 const p=await b.newPage({viewport:{width:390,height:900}});await p.route(/https:\/\//,r=>r.abort());
 fs.mkdirSync(`${OUT}/${phase}`,{recursive:true});const results=[];
 const baseline=phase==='after'?JSON.parse(fs.readFileSync(`${OUT}/before.json`)):[];
 for(const lang of ['fr','en','ar']){
  await p.goto(`http://localhost:3000/${lang==='fr'?'':lang}`,{waitUntil:'domcontentloaded'});await p.evaluate(()=>document.fonts.ready);
  await p.addStyleTag({content:'nextjs-portal{display:none!important}'});
  for(const width of [375,390,430,768,1024,1440]){
   await p.setViewportSize({width,height:900});await p.locator('.family-card').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await p.waitForTimeout(2600);await p.evaluate(()=>document.fonts.ready);await p.locator('.family-photo img').evaluate(e=>e.decode());
   const data=await p.evaluate(()=>{
    const f=document.querySelector('.family-journeys'),s=document.querySelector('.showroom'),base=f.getBoundingClientRect();
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y-base.y,width:r.width,height:r.height,bottom:r.bottom-base.y}};
    const style=e=>{const c=getComputedStyle(e);return{background:c.backgroundColor,borderTop:c.borderTopWidth,borderBottom:c.borderBottomWidth,borderColor:c.borderTopColor,shadow:c.boxShadow}};
    const bg=e=>{while(e){const c=getComputedStyle(e).backgroundColor;if(c!=='rgba(0, 0, 0, 0)')return c;e=e.parentElement}};
    const offer=f.querySelector('.nos-vehicules__offer');
    return{viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,background:getComputedStyle(f).backgroundColor,reference:getComputedStyle(document.querySelector('.vdm-section')).backgroundColor,
     markup:f.outerHTML,geometry:[f,f.querySelector('.family-photo'),f.querySelector('.family-copy'),f.querySelector('h2'),f.querySelector('h3'),f.querySelector('a'),offer,s,s.querySelector('.showroom__head')].map(rect),
     surfaces:['.family-card','.family-copy','.nos-vehicules__content','.nos-vehicules__offer'].map(q=>[q,bg(f.querySelector(q))]),
     texts:[...f.querySelectorAll('h2,h3,.family-subtitle,.family-price,.nos-vehicules__offer,.family-offer-percent,.family-offer-terms')].map(e=>({selector:e.className,color:getComputedStyle(e).color,bg:bg(e)})),
     offer:style(offer),family:style(f),showroom:style(s),borderToken:getComputedStyle(document.documentElement).getPropertyValue('--color-border-strong').trim(),
     offerToShowroom: s.getBoundingClientRect().top-offer.getBoundingClientRect().bottom,
     offerToShowroomHeading:s.querySelector('.showroom__head').getBoundingClientRect().top-offer.getBoundingClientRect().bottom,
     headingToPhoto:f.querySelector('.family-photo').getBoundingClientRect().top-f.querySelector('h2').getBoundingClientRect().bottom,
     clip:{x:0,y:Math.floor(base.top+scrollY),width:innerWidth,height:Math.ceil(base.height+250)}};
   });
   if(phase==='after'){
    const old=baseline.find(x=>x.lang===lang&&x.width===width);
    assert.equal(data.markup,old.markup,'Family markup must remain untouched');assert.deepEqual(data.geometry,old.geometry,'No layout change');assert.equal(data.background,data.reference);
    assert.equal(data.scrollWidth,width);for(const[,bg]of data.surfaces)assert.equal(bg,data.reference);
    assert.equal(data.showroom.background,'rgb(239, 239, 239)');assert.equal(data.family.shadow,'none');assert.equal(data.showroom.shadow,'none');assert.equal(data.family.borderBottom,'0px');assert.equal(data.showroom.borderTop,'0px');
    assert.equal(data.offer.borderTop,'1px');assert.equal(data.offer.borderBottom,'1px');assert.equal(data.offer.borderColor,'rgb(203, 213, 225)');
    data.texts.forEach(t=>{t.contrast=+contrast(t.color,t.bg).toFixed(2);assert(t.contrast>=4.5,JSON.stringify(t))});
   }
   // Only screenshot chrome is hidden, never production UI styles.
   await p.evaluate(()=>{window.__fixed=[];document.querySelectorAll('body *').forEach(e=>{if(['fixed','sticky'].includes(getComputedStyle(e).position)){window.__fixed.push([e,e.style.visibility]);e.style.visibility='hidden'}})});
   const buffer=await p.screenshot({path:`${OUT}/${phase}/${lang}-${width}.png`,clip:data.clip,fullPage:true,animations:'disabled'});
   if(phase==='after'){
    const png=PNG.sync.read(buffer),g=data.geometry,copy=g[2],offer=g[6];
    // Both outer margins below the photo are white right up to Showroom.
    for(let y=Math.ceil(width<1024?g[1].bottom:g[3].bottom+32)+2;y<Math.floor(g[0].bottom)-2;y++)for(const x of width<1024?[2,width-3]:[lang==='ar'?2:width-3]){
     const offset=(y*png.width+x)*4;assert.deepEqual([...png.data.subarray(offset,offset+3)],[255,255,255],`Residual band ${lang}/${width}/${x}/${y}`);
    }
    // Decorative offer rules must actually paint, not just have computed borders.
    const x=Math.round(offer.x+offer.width/2);
    for(const edge of [offer.y,offer.bottom-1]){
     let found=false;for(let y=Math.floor(edge)-1;y<=Math.ceil(edge)+1;y++){
      const o=(y*png.width+x)*4;if(png.data[o]<245&&png.data[o+1]<245&&png.data[o+2]<250)found=true;
     }assert(found,'Offer rule missing');
    }
    const cta=p.locator('.nos-vehicules__cta');
    const state=()=>cta.evaluate(e=>{const s=getComputedStyle(e);return{background:s.backgroundColor,color:s.color,border:s.borderColor,outline:s.outlineColor,outlineStyle:s.outlineStyle,outlineWidth:s.outlineWidth,focusVisible:e.matches(':focus-visible')}});
    data.states={normal:await state()};assert.equal(data.states.normal.background,data.reference);assert(contrast(data.states.normal.color,data.states.normal.background)>=4.5);
    await cta.hover();await p.waitForTimeout(230);data.states.hover=await state();await p.mouse.down();await p.waitForTimeout(230);data.states.active=await state();await p.mouse.move(1,1);await p.mouse.up();await p.keyboard.press('Tab');await cta.focus();await p.waitForTimeout(230);data.states.focus=await state();
    for(const name of ['hover','active'])assert(contrast(data.states[name].color,data.states[name].background)>=4.5);
    assert(data.states.focus.focusVisible);assert.equal(data.states.focus.outlineStyle,'solid');assert.equal(data.states.focus.outlineWidth,'2px');assert(contrast(data.states.focus.outline,data.reference)>=3);
    await p.locator('.family-heading h2').evaluate(e=>{e.setAttribute('tabindex','-1');e.focus();e.removeAttribute('tabindex')});
   }
   await p.evaluate(()=>window.__fixed.forEach(([e,v])=>e.style.visibility=v));
   results.push({lang,width,...data});console.log(phase,lang,width,'PASS');
  }
 }
 fs.writeFileSync(`${OUT}/${phase}.json`,JSON.stringify(results,null,2));await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
