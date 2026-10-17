/* QA only. NODE_PATH=/tmp/logo-tools/node_modules node scripts/test/logo-ca0215.cjs before|after */
const{chromium}=require('playwright');const{PNG}=require('pngjs');const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const phase=process.argv[2]||'after',OUT='docs/logo-ca0215';
function dominant(buffer,region){const png=PNG.sync.read(buffer),counts=new Map();for(let y=Math.floor(png.height*region[1]);y<Math.floor(png.height*region[3]);y++)for(let x=Math.floor(png.width*region[0]);x<Math.floor(png.width*region[2]);x++){let i=(y*png.width+x)*4;const[r,g,b]=png.data.subarray(i,i+3);if(r>120&&g<65&&b<85&&r>g*2&&r>b*1.7){const k=[r,g,b].join(',');counts.set(k,(counts.get(k)||0)+1)}}return[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([c,n])=>({rgb:c.split(',').map(Number),count:n}));}
(async()=>{const m=require.resolve('@sparticuz/chromium');const{default:C,inflate,setupLambdaEnvironment}=await import(m);await inflate(path.resolve(path.dirname(m),'../bin/al2023.tar.br'));setupLambdaEnvironment('/tmp/al2023/lib');const b=await chromium.launch({executablePath:await C.executablePath(),args:C.args.filter(a=>a!=='--single-process')});const p=await b.newPage({deviceScaleFactor:2});await p.route(/https:\/\//,r=>r.abort());const requests=[];p.on('request',r=>{if(/logo|icon|favicon/.test(r.url()))requests.push(r.url())});fs.mkdirSync(`${OUT}/${phase}`,{recursive:true});const results=[],baseline=phase==='after'?JSON.parse(fs.readFileSync(`${OUT}/before.json`)).results:[];
await p.goto('http://localhost:3000/',{waitUntil:'domcontentloaded'});
for(const width of[375,390,768,1440]){
 await p.setViewportSize({width,height:900});await p.evaluate(()=>document.fonts.ready);await p.addStyleTag({content:'nextjs-portal{display:none!important}'});await p.waitForTimeout(1100);
 for(const state of['hero','scrolled',...(width<1024?['menu']:[]),'footer']){
  if(state==='hero')await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  if(state==='scrolled')await p.evaluate(()=>window.scrollTo({top:1000,behavior:'instant'}));
  if(state==='menu')await p.locator('header .arc-burger').click();
  if(state==='footer'){if(width<1024&&await p.locator('header .arc-burger').getAttribute('aria-expanded')==='true')await p.locator('header .arc-burger').click();await p.locator('footer').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));}
  await p.waitForTimeout(600);
  const logo=p.locator(state==='footer'?'footer .arc-lockup img':'header .arc-lockup img');await logo.evaluate(e=>e.decode());
  const data=await logo.evaluate(e=>{const r=e.getBoundingClientRect();const effects=[];for(let a=e;a;a=a.parentElement){const c=getComputedStyle(a);effects.push({tag:a.tagName,class:a.className,filter:c.filter,opacity:c.opacity,blend:c.mixBlendMode})}return{rect:{x:r.x,y:r.y,width:r.width,height:r.height},src:e.currentSrc,alt:e.alt,loading:e.loading,fetchPriority:e.fetchPriority,sizes:e.sizes,effects,header:document.querySelector('header').getBoundingClientRect().toJSON()}});
  const crop=await logo.screenshot({path:`${OUT}/${phase}/${width}-${state}-logo.png`});data.redR=dominant(crop,[.45,.7,.54,.98]);data.silhouette=dominant(crop,[.04,0,.96,.59]);
  await p.screenshot({path:`${OUT}/${phase}/${width}-${state}.png`});
  if(phase==='after'){const old=baseline.find(r=>r.width===width&&r.state===state);for(const key of['x','y','width','height'])assert(Math.abs(data.rect[key]-old.rect[key])<.1,`${width}/${state}/${key}: ${data.rect[key]} vs ${old.rect[key]}`);for(const key of['alt','loading','fetchPriority','sizes'])assert.equal(data[key],old[key]);assert(data.src.includes('CA0215'));assert(data.redR.length);const c=data.redR[0].rgb;data.colorWithinTolerance=c.every((v,i)=>Math.abs(v-[202,2,21][i])<=6);assert(data.colorWithinTolerance,JSON.stringify({width,state,c}));}
  results.push({width,state,...data});console.log(phase,width,state,data.redR[0],data.silhouette[0]);
 }
}
const metadata=await p.evaluate(()=>({icons:[...document.querySelectorAll('link[rel*=icon]')].map(e=>({rel:e.rel,href:e.getAttribute('href')})),og:document.querySelector('meta[property="og:image"]')?.content,jsonLD:[...document.querySelectorAll('script[type="application/ld+json"]')].map(e=>e.textContent)}));
if(phase==='after')assert(!requests.some(u=>/logo-ahmed-red-cars\.[a-f0-9]+\.png/.test(u)),'Legacy logo requested');fs.writeFileSync(`${OUT}/${phase}.json`,JSON.stringify({results,requests,metadata},null,2));await b.close();})().catch(e=>{console.error(e);process.exit(1)});
