/* QA tools live outside the app: NODE_PATH=/tmp/customer-tools/node_modules node scripts/test/booking-customer.cjs */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
(async()=>{
 const m=require.resolve('@sparticuz/chromium'),{default:C,inflate,setupLambdaEnvironment}=await import(m);await inflate(path.resolve(path.dirname(m),'../bin/al2023.tar.br'));setupLambdaEnvironment('/tmp/al2023/lib');
 const browser=await chromium.launch({executablePath:await C.executablePath(),args:C.args.filter(a=>a!=='--single-process')});
 const results=[];
 for(const lang of ['fr','en','ar']){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await page.route(/https:\/\//,r=>r.abort());
  await page.goto(`http://localhost:3000/${lang==='fr'?'':lang+'/'}reservation/seed-vehicle-1?start=2026-11-04T09%3A00%3A00Z&end=2026-11-07T09%3A00%3A00Z`,{waitUntil:'networkidle',timeout:120000});
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  for(let step=0;step<3;step++){await page.locator('form nav button').last().click();await page.waitForTimeout(100);}
  await page.locator('#step-infos').waitFor();
  assert.equal(await page.locator('#bk-nationality').inputValue(),'MA');
  assert.equal(await page.locator('#bk-cin').getAttribute('required'),'');assert.equal(await page.locator('#bk-passport').getAttribute('required'),null);
  await page.locator('form button[type=submit]').click();await page.waitForTimeout(150);
  assert.equal(await page.locator('input[aria-invalid=true]').count(),6);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'bk-first-name');
  for(const id of ['bk-first-name','bk-last-name','bk-phone','bk-email','bk-cin','bk-license']){
   const described=await page.locator('#'+id).getAttribute('aria-describedby');assert(described);assert(await page.locator('#'+described).textContent());
   const border=await page.locator('#'+id).evaluate(e=>getComputedStyle(e).borderColor);assert.equal(border,'rgb(179, 18, 31)');
  }
  assert.equal(await page.locator('form [role=alert]').count(),0,'no generic field validation banner');
  const hideHeader=await page.addStyleTag({content:'.arc-header{visibility:hidden!important}'});await page.locator('section[aria-labelledby="step-infos"]').screenshot({path:`docs/booking-customer/${lang}-empty-mobile.png`});await hideHeader.evaluate(e=>e.remove());
  await page.locator('#bk-first-name').fill('Youssef');assert.equal(await page.locator('#bk-first-name').getAttribute('aria-invalid'),'false');
  await page.locator('#bk-last-name').fill('Test');
  await page.locator('#bk-phone').fill('letters');assert.equal(await page.locator('#bk-phone').getAttribute('aria-invalid'),'true');
  await page.locator('#bk-phone').fill('+212661234567');assert.equal(await page.locator('#bk-phone').getAttribute('aria-invalid'),'false');
  await page.locator('#bk-email').fill('invalid');assert.equal(await page.locator('#bk-email').getAttribute('aria-invalid'),'true');
  const emailError=await page.locator('#bk-email-error').textContent();assert(emailError.includes(lang==='fr'?'invalide':lang==='ar'?'غير صالح':'invalid'));
  await page.locator('#bk-email').fill('test@example.com');assert.equal(await page.locator('#bk-email-error').count(),0);
  await page.locator('#bk-license').fill('TEST-123');
  await page.locator('#bk-nationality').selectOption('FR');
  assert.equal(await page.locator('#bk-cin').getAttribute('required'),null);assert.equal(await page.locator('#bk-cin-error').count(),0);
  assert.equal(await page.locator('#bk-passport').getAttribute('required'),'');assert.equal(await page.locator('#bk-passport').getAttribute('aria-invalid'),'true');
  await page.locator('#bk-passport').fill('P12345');assert.equal(await page.locator('#bk-passport-error').count(),0);
  await page.locator('#bk-passport').fill('');await page.locator('#bk-nationality').selectOption('MA');
  assert.equal(await page.locator('#bk-passport-error').count(),0);assert.equal(await page.locator('#bk-cin').getAttribute('aria-invalid'),'true');
  await page.locator('#bk-license').fill('');
  await page.locator('form button[type=submit]').click();await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>document.activeElement.id),'bk-cin');
  await page.locator('#bk-license').fill('TEST-123');
  await page.locator('#bk-cin').fill('AB12345');
  let payload;await page.route('**/api/public/reservations',async route=>{payload=route.request().postDataJSON();await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'Champs manquants ou invalides',fieldErrors:{email:['emailInvalid'],licenseNumber:['licenseRequired'],city:['tooLong'],cin:['cinRequired']}})});});
  await page.locator('form button[type=submit]').click();await page.locator('#bk-email-error').waitFor();await page.waitForTimeout(100);
  assert.equal(payload.nationality,'MA');assert.equal(payload.cin,'AB12345');assert.equal(payload.licenseNumber,'TEST-123');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'bk-city');assert.equal(await page.locator('#bk-license').getAttribute('aria-invalid'),'true');
  assert(await page.locator('#bk-city-error').textContent());await page.locator('#bk-city').fill('Rabat');assert.equal(await page.locator('#bk-city-error').count(),0);
  await page.locator('#bk-email').fill('corrected@example.com');await page.locator('#bk-license').fill('TEST-456');
  assert.equal(await page.locator('#bk-email-error').count(),0);assert.equal(await page.locator('#bk-license-error').count(),0);
  assert.equal(await page.locator('#bk-cin').getAttribute('aria-invalid'),'true');
  await page.locator('#bk-nationality').selectOption('FR');assert.equal(await page.locator('#bk-cin-error').count(),0);
  const colors=await page.locator('section[aria-labelledby="step-infos"] label .text-danger').evaluateAll(es=>es.map(e=>getComputedStyle(e).color));assert.equal(colors.length,6);assert(colors.every(color=>color==='rgb(179, 18, 31)'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.equal(await page.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
  assert.equal(await page.locator('#bk-phone').getAttribute('dir'),'ltr');
  await page.locator('#bk-license').blur();await page.addStyleTag({content:'.arc-header{visibility:hidden!important}'});
  await page.locator('section[aria-labelledby="step-infos"]').screenshot({path:`docs/booking-customer/${lang}-mobile.png`});
  results.push({lang,emptyErrors:6,firstInvalidFocus:true,liveCorrection:true,phoneAndEmailInvalid:true,nationalitySwitchBothWays:true,apiMapping:true,redMarkers:true,RTL:lang==='ar',horizontalOverflow:false});await page.close();console.log('PASS mobile customer form',lang);
 }
 // Real API validation requests; all invalid, so no reservation or email is created.
 const api=await browser.newContext();const body={vehicleId:'seed-vehicle-1',startDate:'2026-11-04T09:00:00Z',endDate:'2026-11-07T09:00:00Z',pickupLocation:'Rabat',dropoffLocation:'Rabat',firstName:'Youssef',lastName:'Test',phone:'+212661234567',email:'test@example.com',licenseNumber:'TEST-123',nationality:'MA'};
 for(const [extra,field,code]of[[{},'cin','cinRequired'],[{nationality:'FR'},'passportNumber','passportRequired'],[{cin:'AB123',email:'invalid'},'email','emailInvalid'],[{cin:'AB123',licenseNumber:''},'licenseNumber','licenseRequired']]){const response=await api.request.post('http://localhost:3000/api/public/reservations',{data:{...body,...extra}});assert.equal(response.status(),400);const json=await response.json();assert(json.fieldErrors[field].includes(code));assert.deepEqual(json.details,json.fieldErrors);console.log('PASS real API field mapping',field,code);}
 for(const customer of [{...body,cin:'AB123',passportNumber:''},{...body,nationality:'FR',cin:'',passportNumber:'P123'}]){const response=await api.request.post('http://localhost:3000/api/public/reservations',{data:{...customer,startDate:'not-a-date'}});assert.equal(response.status(),400);const json=await response.json();assert.equal(json.error,'Dates invalides');assert.equal(json.fieldErrors,undefined);console.log('PASS real API accepts conditional customer fields before date validation',customer.nationality);}
 const emptyResponse=await api.request.post('http://localhost:3000/api/public/reservations',{data:{vehicleId:body.vehicleId,startDate:body.startDate,endDate:body.endDate,pickupLocation:body.pickupLocation,dropoffLocation:body.dropoffLocation}});assert.equal(emptyResponse.status(),400);const emptyBody=await emptyResponse.json();for(const field of ['firstName','lastName','phone','email','cin','licenseNumber'])assert(emptyBody.fieldErrors[field]);console.log('PASS real API returns all empty customer errors together');
 fs.writeFileSync('docs/booking-customer/results.json',JSON.stringify(results,null,2));await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
