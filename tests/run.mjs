import {alignRing,ringAction} from '../server/ring.mjs';
// Автотест: поднимает локальный сервер, открывает игру в браузере,
// собирает ошибки консоли, делает снимки и пишет отчёт.
//
// Про камеру: левая кнопка ДВИГАЕТ базу, поворот — правой. На виртуальной
// видеокарте сцена идёт пару кадров в секунду, поэтому клик по штабу делаем ДО
// того, как сдвинем базу, и ровно в центр экрана.
import {CONFIG,migrate,settle,view} from '../domain/engine.mjs';
import {CONFIG as mapConfig} from '../js/map-config.js';
import {mapMotion} from './map-motion.mjs';
import {localApi,localAnswer} from './local-api.mjs';
import {createRegion} from '../domain/region.mjs';
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'test-results');
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.png': 'image/png',
  '.mp3':'audio/mpeg',
  '.webp':'image/webp',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream'
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(8080, r));

const report = { startedAt: new Date().toISOString(), consoleErrors: [], pageErrors: [], failedRequests: [], checks: [] };

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

page.on('console', msg => {
  if ((msg.type() === 'error' || msg.type() === 'warning') && !/GPU stall|GL Driver Message/.test(msg.text())) {
    report.consoleErrors.push(`[${msg.type()}] ${msg.text()}`);
  }
});
page.on('pageerror', err => report.pageErrors.push(String(err && err.stack || err)));
page.on('requestfailed', req => report.failedRequests.push(`${req.url()} — ${req.failure() && req.failure().errorText}`));
page.on('response', r => {
  if (r.status() >= 400 && !/models-lite/.test(r.url())) report.failedRequests.push(`${r.url()} — HTTP ${r.status()}`);
});

// Match the import map exactly. If the CDN stalls, exercise the identical npm build.
const pinned=path.join(ROOT,'node_modules/three/build/three.module.js');
if(fs.existsSync(pinned))await page.route('https://unpkg.com/three@0.160.0/build/three.module.js',async route=>{
 try{
  const response=await route.fetch({timeout:8000});
  if(response.ok()&&(await response.body()).length>500000)return await route.fulfill({response});
 }catch{}
 report.threeFallback=true;
 await route.fulfill({path:pinned,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});
});

await localApi(page);
// Обучение проверяется отдельно, в остальных проверках оно не должно закрывать экран.
await page.addInitScript(()=>{if(!sessionStorage.lesson)localStorage.setItem('ab_lesson','off');else localStorage.removeItem('ab_lesson')});
await page.goto('http://localhost:8080/', { waitUntil: 'load', timeout: 60000 });

try {
  await page.waitForSelector('canvas', { timeout: 30000 });
  await page.waitForSelector('#sheet',{state:'attached',timeout:30000});
  await page.waitForSelector('#boot',{state:'detached',timeout:30000});
  report.checks.push({ name: 'canvas appeared', ok: true });
} catch (e) {
  report.checks.push({ name: 'canvas appeared', ok: false, error: String(e) });
  fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({...report,ok:false},null,2));
  throw e;
}

const ctrlCount = await page.evaluate(() =>
  ['build','home'].filter(id => document.getElementById(id)).length
);
report.checks.push({ name: 'camera buttons present', ok: ctrlCount === 2, value: ctrlCount });

await page.waitForTimeout(4500);

const shot = (name, clip) =>
  page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 70, ...(clip ? { clip } : {}) });

// клик по штабу: камера ещё смотрит ровно в центр базы
await page.mouse.click(640, 400);
await page.waitForSelector('#sheet.open[data-key="hq"] h3',{timeout:15000}).catch(()=>{});
report.checks.push({name:'HQ panel',ok:await page.locator('#sheet.open[data-key="hq"] h3').isVisible()});
report.checks.push({name:'loading screen cleared',ok:await page.locator('#boot').count()===0});
await shot('after-click');
await page.evaluate(()=>document.querySelector('#sheet .x')?.click());

// ---------- окно военкомата ----------
report.checks.push({ name: 'buildings placed', ok: !report.consoleErrors.some(e => e.includes('arrange:')) });
await page.evaluate(async () => {
  const { THREE, camera } = await import('/js/core.js');
  const { tryPickBuilding } = await import('/js/labels.js');
  const p = new THREE.Vector3(-12.5, 0, 22.5).project(camera);
  tryPickBuilding((1+p.x)*innerWidth/2, (1-p.y)*innerHeight/2);
});
await page.waitForSelector('#sheet.open [data-a="hireTab"]', {timeout:15000}).catch(()=>{});
const winOn = await page.evaluate(() => {
  const w = document.getElementById('sheet');
  return !!w && w.classList.contains('open');
});
report.checks.push({ name: 'window opens', ok: winOn });
await page.setViewportSize({width:375,height:740});
await page.waitForTimeout(450);
report.checks.push({name:'upgrade price',ok:await page.locator('#sheet .prices strong').count()===3 && await page.locator('#sheet [data-a=up]').isVisible()});
await shot('win-info');
const failures=await page.evaluate(async()=>{
  const {THREE,camera}=await import('/js/core.js');
  const {BUILDINGS,tryPickBuilding}=await import('/js/labels.js');
  const s=document.querySelector('#sheet'), bad=[];
  for(const b of BUILDINGS){
    s.querySelector('.x')?.click();
    const p=new THREE.Vector3(b.x,0,b.z).project(camera);
    tryPickBuilding((1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2);
    if(!s.classList.contains('open')||s.dataset.key!==b.key||!s.querySelector('h3')||!s.querySelector('.buildingArt')||s.scrollWidth>s.clientWidth+1) bad.push(b.key);
    if(!s.querySelector('[data-a=up]')||!s.querySelector('.prices'))bad.push(b.key+' upgrade');
    if(b.key==='barracks'){
      if(s.querySelector('.tabs')||s.querySelectorAll('.meter').length!==2)bad.push('barracks capacity');
      continue;
    }
    if(b.key==='factory'&&!s.querySelector('.unlock img'))bad.push('next vehicle');
    const other=s.querySelector('[data-a=stats],[data-a=hireTab]');
    other?.click();
    if(b.key==='clan'&&(!s.querySelector('#clanName')||!s.querySelector('[data-a=clans]')))bad.push('clan');
    if(b.key==='factory'&&s.querySelectorAll('.fleet .lock').length!==10)bad.push('factory locks');
    if(b.key==='hospital'){
      if(s.querySelectorAll('.deck .unit').length!==3||s.querySelectorAll('.unit.lock').length!==2||!s.querySelector('[data-a=medical]'))bad.push('medical catalog');
      s.querySelector('[data-a=wounded]')?.click();
      if(!s.textContent.includes('Пусто'))bad.push('wounded');
    }
    if(b.key==='bunker'&&s.querySelectorAll('.allocation').length!==3)bad.push('reserve');
    if(b.key==='hq'&&!s.textContent.includes('Авиация'))bad.push('army');
    if(!other||!s.querySelector('.summary,.deck')||s.scrollWidth>s.clientWidth+1)bad.push(b.key+' tab');
  }
  return bad;
});
report.checks.push({name:'21 mobile panels and tabs',ok:!failures.length,value:failures});
for(const [key,file] of [['pump:1','win-pump'],['warehouse','win-warehouse'],['factory','win-factory'],['hospital','win-medical'],['hangar','win-hangar'],['voenkomat','']]){
  await page.evaluate(key=>dispatchEvent(new CustomEvent('building',{detail:{key}})),key);
  if(key==='hospital')await page.click('[data-a=hireTab]');
  if(key==='warehouse')await page.click('[data-a=stats]');
  if(key==='factory'){
    await page.click('[data-a=stats]');
    const ids=await page.locator('.fleet article').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
    await page.click('.pager [data-a=prev]');
    await page.waitForFunction(()=>document.querySelector('.fleet article:last-child img')?.naturalWidth>0,null,{timeout:8000}).catch(()=>{});
    report.checks.push({name:'vehicle catalog',ok:ids.join(',')==='10459,10460,10468,10467,10466,10465,10469,10470,10471,10473,10474' && await page.evaluate(()=>document.querySelector('.fleet').scrollLeft>0 && document.querySelector('.fleet article:last-child img').naturalWidth>0)});
  }
  if(file)await shot(file);
}

try {
  await page.click('#sheet [data-a="hireTab"]');
  await page.waitForTimeout(500);
  await shot('win-hire');
  await page.click('#sheet .unit:first-child img');
  report.checks.push({name:'full portrait',ok:await page.locator('#unitZoom[open] img').isVisible()});
  await page.click('#unitZoom button');
  await page.click('#sheet [data-a=next]');
  await page.waitForFunction(()=>document.querySelector('.deck').scrollLeft>100,null,{timeout:5000});
  await page.click('#sheet [data-a=prev]');
  await page.waitForFunction(()=>document.querySelector('.deck').scrollLeft<2,null,{timeout:5000});
  const session=await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const box=await page.evaluate(()=>{
    const {x,y,width}=document.querySelector('#sheet .deck').getBoundingClientRect();
    return {x,y,width};
  });
  const touch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x:box.x+box.width*x,y:box.y+65}]});
  await touch('touchStart',0.9);
  for(const x of [0.76,0.62,0.48,0.34,0.2,0.1]) await touch('touchMove',x);
  await touch('touchEnd');
  await page.waitForTimeout(1100);
  report.checks.push({name:'one finger swipe',ok:await page.locator('.deck').evaluate(el=>el.scrollLeft>el.clientWidth*0.6)});
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  const fits=await page.evaluate(()=>{const s=document.querySelector('#sheet');return s.scrollWidth<=s.clientWidth+1 && s.scrollHeight<=s.clientHeight+1});
  report.checks.push({name:'mobile carousel',ok:fits});
  const cards = await page.evaluate(() => document.querySelectorAll('#sheet .unit').length);
  const locked = await page.evaluate(() => document.querySelectorAll('#sheet .unit.lock').length);
  report.checks.push({ name: 'hire cards', ok: cards === 6, value: `${cards}, закрыто ${locked}` });
} catch (e) {
  report.checks.push({ name: 'hire cards', ok: false, error: String(e) });
}

try {
  await page.click('#sheet .x');
  await page.waitForTimeout(400);
  const closed = await page.evaluate(() => !document.getElementById('sheet').classList.contains('open'));
  report.checks.push({ name: 'window closes', ok: closed });
} catch (e) {
  report.checks.push({ name: 'window closes', ok: false, error: String(e) });
}

report.checks.push({name:'placement and collision',ok:await page.evaluate(async()=>{
 const {scene}=await import('/js/core.js');
 const {BUILDINGS}=await import('/js/labels.js');
 const b=BUILDINGS.find(o=>o.key==='barracks');
 const button=document.querySelector('#build');
 button.click();
 const tap=(x,z)=>scene.userData.edit({x,z});
 tap(12.5,2.5);tap(-12.5,2.5);
 const blocked=b.x===12.5;
 tap(17.5,17.5);
 const moved=b.x===17.5&&b.z===17.5;
 tap(17.5,17.5);tap(12.5,2.5);button.click();
 return blocked&&moved&&b.x===12.5&&b.z===2.5;
})});
await page.setViewportSize({width:1280,height:800});
// скриншоты с четырёх ракурсов: крутим камеру ПРАВОЙ кнопкой
const views = ['overview', 'right', 'back', 'left'];
for (let i = 0; i < views.length; i++) {
  await shot(`view-${i + 1}-${views[i]}`);
  await page.mouse.move(640, 400);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(640 + 260, 400, { steps: 12 });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(1200);
}

// жест «двигать базу одним пальцем»
await page.mouse.move(640, 400);
await page.mouse.down();
await page.mouse.move(640 - 220, 470, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(900);
await shot('panned');
report.checks.push({name:'army cards and manual reserve',ok:await page.evaluate(async()=>{
 const {armyCards,bindReserve,readReserve,shelterPanel}=await import('/js/army.js');
 const s={units:[{id:'rifle',name:'Стрелок'},{id:'mg',name:'Пулемётчик'}],army:{rifle:30,mg:10,10459:1},fleet:[{id:'10459',name:'БП-4'}],res:{fuel:90},safe:{army:{rifle:2},res:{fuel:10}},quota:{army:5,res:{fuel:20}},limits:{res:20,army:12}};
 const box=document.createElement('div');
 box.innerHTML=armyCards(s)+shelterPanel(s,{fuel:{name:'Топливо',icon:'⛽'}});
 bindReserve(box,s);
 const change=(k,n)=>{const input=box.querySelector('#qty-'+k);input.value=n;input.dispatchEvent(new Event('input'))};
 change('mg',10);change('fuel',13);
 const choice=readReserve(box,s);
 return box.querySelectorAll('.mini').length===3&&choice.army.rifle===2&&choice.army.mg===3&&choice.res.fuel===13;
})});
report.checks.push({name:'floating resource icons and tracking',ok:await page.evaluate(async()=>{
 const {BUILDINGS}=await import('/js/labels.js');
 const {THREE,camera}=await import('/js/core.js');
 const sites=BUILDINGS.filter(b=>/^(pump|kitchen|wind):/.test(b.key));
 const labels=[...document.querySelectorAll('.yield')];
 return labels.length===9&&labels.some(el=>!el.hidden)&&labels.every((el,i)=>{
   const svg=el.querySelector('svg');
   if(!svg||el.textContent.trim())return false;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&getComputedStyle(svg).animationName!=='income')return false;
   if(el.hidden)return true;
   const b=sites[i],p=new THREE.Vector3(b.x,b.key.startsWith("wind:")?5:2.6,b.z).project(camera);
   const r=el.getBoundingClientRect();
   return Math.abs(r.x+r.width/2-(1+p.x)*innerWidth/2)<1&&Math.abs(r.y-(1-p.y)*innerHeight/2)<1;
 });
})});

await page.click('#home');
await page.waitForTimeout(5000);
await page.mouse.move(640, 400);
await page.mouse.wheel(0, -500);
await page.waitForTimeout(1500);
await shot('zoomed-in');

// Проверяем профиль в изолированном браузере теста.
await page.setViewportSize({width:390,height:780});
await page.click('#hud .identity');
await page.fill('#profile input','Северный командир 2026');
await page.click('#profile button:last-child');
report.checks.push({name:'nickname saved',ok:await page.evaluate(()=>localStorage.getItem('ab_nick_guest')===document.querySelector('.callsign b').textContent && !document.querySelector('#profile').open)});
await shot('hud-mobile');
await page.click('#hud [data-r=fuel]');
report.checks.push({name:'resource details',ok:await page.evaluate(()=>document.querySelector('#toast').textContent.includes('Топливо'))});
for(const width of [320,375,768,1280]){
  await page.setViewportSize({width,height:760});
  const ok=await page.evaluate(()=>{
    const root=document.querySelector('#hud');
    const chips=[...root.querySelectorAll('.chip')];
    return chips.length===4 && root.scrollWidth<=root.clientWidth+1 && chips.every(c=>{
      const b=c.querySelector('b'),old=b.textContent;
      b.textContent='395.6К';
      const fits=b.getBoundingClientRect().width<=c.clientWidth+1 && c.scrollWidth<=c.clientWidth+1 && b.scrollWidth<=b.clientWidth+1;
      b.textContent=old;
      return fits;
    });
  });
  report.checks.push({name:'resource bar '+width,ok});
}
await page.goto('http://localhost:8080/404.html');
report.checks.push({name:'404 base link',ok:await page.locator('a[href="/alliance-battle/"]').isVisible()});
// Новая база, живой Worker. Проверка без расходов и вмешательства в прогресс.
try {
 await page.setViewportSize({width:375,height:740});
 await page.goto('http://localhost:8080/?base=2',{timeout:60000});
 await page.waitForSelector('#ops header button',{timeout:45000});await page.waitForSelector('#boot',{state:'detached',timeout:40000});
 report.checks.push({name:'v2 opens only after models load',ok:await page.evaluate(async()=>(await import('/js/models.js')).loads.size===0)});
 for(const width of [320,360,375]){
  await page.setViewportSize({width,height:740});
  const fit=await page.evaluate(async()=>{
   await document.fonts.ready;
   const fields=[...document.querySelectorAll('#ops [data-stock]')];
   return fields.length===5&&fields.every(el=>el.scrollWidth<=el.clientWidth+1 && el.parentElement.scrollWidth<=el.parentElement.clientWidth+1);
  });
  report.checks.push({name:'v2 counter widths '+width,ok:fit});
 }
 report.checks.push({name:'v2 no large crate downloads',ok:await page.evaluate(()=>!performance.getEntriesByType('resource').some(e=>e.name.includes('prop-crate')))});
 const freeField=await page.evaluate(()=>{
  const marks=[...document.querySelectorAll('#ops .opsAlert')];
  return marks.length>=2&&marks.every(el=>el.getBoundingClientRect().width<25&&getComputedStyle(el).pointerEvents==='none')&&
   !document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('#ops');
 });
 report.checks.push({name:'v2 notification badges leave base tappable',ok:freeField});
 await page.evaluate(()=>dispatchEvent(new CustomEvent('hammer',{detail:'build'})));
 await page.waitForTimeout(500);await shot('v2-build-strip');
 report.checks.push({name:'v2 build strip',ok:await page.evaluate(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),strip=document.querySelector('#strip'),cards=strip.querySelectorAll('.card').length;
  const ready=strip.querySelector('[data-drag] [data-c^="build"]');let confirm=true;
  if(ready){ready.click();await wait(250);const bar=document.querySelector('#confirmBuild');confirm=!bar.hidden;bar.querySelector('.no').click();await wait(100);confirm=confirm&&bar.hidden}
  strip.querySelector('[data-c="strip walls"]').click();const walls=strip.querySelectorAll('.card').length;
  let wall=true;const t0=strip.querySelector('[data-c="tower 0"],[data-c="tower 1"]');
  if(t0&&!t0.closest('.card').textContent.includes('Ур.')){
   t0.click();await wait(200);const panel=!!strip.querySelector('.wallPanel');
   wall=panel&&!strip.querySelector('[data-c="wallok"]').disabled;strip.querySelector('[data-c="wallno"]').click();await wait(100);
  }
  if(document.querySelector('#strip [data-c="strip close"]'))document.querySelector('#strip [data-c="strip close"]').click();
  window.__wallFlow=wall;
  return strip.hidden&&cards>5&&walls===5&&confirm&&wall;
 })});
 await page.screenshot({path:path.join(OUT,'sector.jpg'),quality:78});
 const show=key=>page.evaluate(key=>dispatchEvent(new CustomEvent('building',{detail:{key}})),key);
 const settleUI=()=>page.waitForTimeout(260);
 const capture=async key=>{
  await settleUI();
  await page.screenshot({path:path.join(OUT,'sector-'+key+'.jpg'),quality:85});
 };
 const markers=await page.evaluate(async()=>{
  const {scene}=await import('/js/core.js');
  const sample=()=>scene.userData.markers.map(({x,y,width})=>[x,y,width]);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const a=sample();
  for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r));
  const b=sample();
  return a.length>1&&JSON.stringify(a)===JSON.stringify(b)&&a.flat().every(Number.isInteger)&&!a.some(([x,y,w],i)=>a.slice(i+1).some(([xx,yy,ww])=>Math.abs(x-xx)<(w+ww)/2&&Math.abs(y-yy)<16));
 });
 report.checks.push({name:'v2 stable integer markers without overlap',ok:markers});
 const stable=await page.evaluate(async()=>{
  const {camera,renderer,scene}=await import('/js/core.js');
  const original=renderer.render,pose=camera.matrixWorld.clone();
  let bad=0,preview=0;
  renderer.render=function(model,cam){
   if(model!==scene){if(!this.getRenderTarget())bad++;else preview++}
   return original.call(this,model,cam);
  };
  try{
   dispatchEvent(new CustomEvent('building',{detail:{key:'voenkomat'}}));
   for(let i=0;i<5;i++)await new Promise(r=>requestAnimationFrame(r));
   const canvas=document.querySelector('#model canvas');
   const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return pose.equals(camera.matrixWorld)&&!bad&&preview>0&&pixels.some((v,i)=>i%4===3&&v>16);
  }finally{renderer.render=original}
 });
 report.checks.push({name:'v2 no camera jump or preview on main framebuffer',ok:stable});
 await capture('voenkomat');
 const press=cmd=>page.locator('[data-c="'+cmd+'"]').first().evaluate(el=>el.click());
 await press('tab medical');
 report.checks.push({name:'v2 medic tab',ok:await page.locator('#sheet .unit').count()===1&&(await page.locator('#sheet .unit').innerText()).includes('от гибели до 4 бойцов')});
 await capture('medicine');
 await page.locator('[data-c="tab hire"]').evaluate(e=>e.click());
 await page.waitForSelector('#sheet .unit');
 report.checks.push({name:'v2 infantry',ok:await page.locator('#sheet .unit').count()===6});
 await capture('recruit');
 const rifle=page.locator('#sheet .unit').first();
 const quantity=async n=>rifle.locator('input[type=range]').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},n);
 await quantity(2);
 const sum=await rifle.locator('.sum').innerText();
 report.checks.push({name:'v2 recruitment unit and batch time',ok:(await rifle.innerText()).includes('25 с за 1')&&sum.includes('50 с')&&sum.includes('ТЕСТ 30 с')});
 await capture('recruit-batch');await quantity(1);
 await press('slide 1');await page.waitForTimeout(700);
 report.checks.push({name:'v2 carousel advances one portrait',ok:await page.locator('.carousel').evaluate(e=>Math.abs(e.scrollLeft-e.clientWidth)<3)});
 await capture('recruit-next');await press('slide 0');await page.waitForTimeout(600);
 await page.locator('#sheet .unit img').first().evaluate(el=>el.click());
 report.checks.push({name:'v2 portrait',ok:await page.locator('dialog.portraitZoom[open]').count()===1});
 await page.locator('dialog.portraitZoom button').evaluate(el=>el.click());
 await show('hq');await capture('hq-live');
 report.checks.push({name:'v2 real base and steel',ok:await page.evaluate(()=>
  Array.from(document.querySelectorAll('#ops header [data-stock]'),el=>el.dataset.stock).join(',')==='fuel,energy,food,steel,tokens'&&
  !document.querySelector('[data-c^="boost tokens"]'))});
 await press('go tasks');await capture('tasks-live');
 await press('close');await settleUI();
 // Карта грузится заранее, но только после базы: первый экран она не задерживает.
 const lazyMap=await page.evaluate(()=>{const all=performance.getEntriesByType('resource'),base=all.find(r=>/js\/command\.js/.test(r.name));return all.filter(r=>/worldmap|region-models/.test(r.name)).every(r=>r.startTime>base.responseEnd+1000)});
 await press('map');await page.waitForSelector('#atlas',{timeout:12000});await page.waitForTimeout(1600);
 await capture('region');
 await page.locator('#nav').click();await settleUI();
 const blocked=await page.evaluate(()=>document.elementFromPoint(innerWidth-6,innerHeight-14)?.id==='shade');
 await page.mouse.click(369,726);await settleUI();
 report.checks.push({name:'v2 map menu blocks land taps',ok:blocked&&!await page.locator('nav.expanded,#sheet.open,#baseMenu:not([hidden])').count()});
 report.checks.push({name:'v2 region lazy load and shared renderer',ok:lazyMap&&await page.evaluate(async()=>{
  const {scene}=await import('/js/core.js');
  return scene.userData.region&&document.querySelectorAll('header [data-stock]').length===5;
 })});
 await press('map');await settleUI();
 report.checks.push({name:'v2 back to base',ok:await page.locator('#atlas').count()===0});
 // Exercise late-game windows in a local fixture without changing a live player's progress.
 CONFIG.map.demoNeighbors=true; // local fixture only
 const late=migrate(null,Date.now(),true);late.demo=false;
 for(const p of Object.values(late.sites))p.l=29;
 late.res.steel=1000;late.goal=28;
 late.map=createRegion(CONFIG.map,3,mapConfig.seed);
 settle(late,late.t);
 const snapshot=view(late);
 snapshot.bag={food:3560,'any:28800':1,'build:28800':6,energy:4810,'any:300':3,'build:300':1,fuel:2810,tokens:4,'shield:600':1,'shield:3600':1,'shield:36000':1,'shield:259200':1};
 await page.route('**/v2',async route=>{
  const cmd=route.request().postDataJSON();
  if(cmd?.op==='claim'){
   const claimed=snapshot.steps.find(x=>x.id===cmd.id&&x.done);
   if(!claimed)throw Error('bad claim');
   claimed.claimed=true;
   return route.fulfill({json:{ok:true,state:snapshot},headers:{'access-control-allow-origin':'*'}});
  }
  const response=await localAnswer(route),body=await response.json();
  if(body.state)Object.assign(body.state,snapshot,{now:Date.now()});
  await route.fulfill(process.env.LOCAL?{status:response.status,headers:response.headers,body:JSON.stringify(body)}:{response,json:body});
 });
 await page.reload({timeout:60000});
 await page.waitForSelector('#ops header button',{timeout:45000});await page.waitForSelector('#boot',{state:'detached',timeout:40000});
 {
  await show('hq');await capture('hq-timer');
  const seconds30=Math.ceil(CONFIG.hqTime[29]*CONFIG.pace.late);
  const days30=Math.floor(seconds30/86400),hours30=Math.floor(seconds30%86400/3600);
  const duration30=days30+' д'+(hours30?' '+hours30+' ч':'');
  report.checks.push({name:'v2 HQ 30 duration',ok:snapshot.plans.hq.seconds===seconds30&&(await page.locator('#sheet').innerText()).includes(duration30)});
  await show('kitchen:0');await capture('kitchen');
  report.checks.push({name:'v2 proportional building preview',ok:await page.locator('#model canvas').evaluate(c=>Math.abs(c.clientWidth/c.clientHeight-c.width/c.height)<.02)});
  for(const k of ['range','airfield','factory']){
   await show(k);await capture(k);
  }
  report.checks.push({name:'v2 rotating airfield helicopter',ok:await page.evaluate(async()=>{
   const {scene}=await import('/js/core.js');
   const rotor=scene.getObjectByName('mainRotor');
   return !!rotor&&!!scene.getObjectByName('tailRotor')&&Number.isFinite(rotor.rotation.y);
  })});
  await press('tab hire');await capture('vehicles');
  await press('tab medical');await capture('ambulance');
  await show('hangar');await capture('hangar');
  await press('tab hire');
  const airCards=page.locator('#sheet .carousel .unit');
  const loaded=async i=>airCards.nth(i).locator('img').evaluate(async img=>{
   img.loading='eager';await img.decode();return img.naturalHeight===512&&img.naturalWidth===341;
  });
  const planesOK=await Promise.all(Array.from({length:9},(_,i)=>loaded(i)));
  await capture('swift');
  report.checks.push({name:'v2 nine aircraft and level 30 lock',ok:planesOK.every(Boolean)&&await airCards.count()===9&&await page.locator('.unit.lock').count()===1});
  for(const [index,key] of [[2,'cargo'],[7,'phantom'],[8,'titan']]){
   await page.locator('#sheet .carousel').evaluate((rail,i)=>rail.scrollLeft=rail.clientWidth*i,index);
   await capture(key);
   if(key==='cargo'){
    const visible=await page.locator('[data-c="hire 10743"]').evaluate(button=>{
     const box=button.getBoundingClientRect(),sheet=button.closest('#sheet').getBoundingClientRect();
     return box.top>=sheet.top&&box.bottom<=sheet.bottom-4&&box.left>=sheet.left&&box.right<=sheet.right;
    });
    report.checks.push({name:'v2 full cargo hire button',ok:visible});
   }
  }
  report.checks.push({name:'v2 cargo and night identifiers',ok:await airCards.nth(2).locator('.stat.attack').count()===0&&await airCards.nth(2).locator('.stat.cargo').count()===1&&(await airCards.nth(7).innerText()).includes('002')&&(await airCards.nth(8).innerText()).includes('Титан')});
  await press('tab rotor');
  const rotorOK=await airCards.count()===1&&await loaded(0)&&await page.locator('[data-c="hire 10738"]').count()===1;
  await capture('hornet');
  await press('tab medical');await capture('air-medical');
  report.checks.push({name:'v2 helicopter separated from air medics',ok:rotorOK&&await airCards.count()===1&&await page.locator('[data-c="hire 10453"]').count()===1});
  await show('clan');await press('tab invite');
  await page.waitForTimeout(1200);
  await capture('alliance');
  if(await page.locator('.emblems').count()){
   await press('emblem 6');await capture('emblems');
   report.checks.push({name:'v2 ten selectable badges',ok:await page.locator('.emblems svg').count()===10&&await page.locator('[data-c="emblem 6"]').getAttribute('aria-pressed')==='true'});
  }
  for(const [k,tab,selector] of [['research','research','.line'],['bunker','reserve','.qty'],['hq','army','.force'],['hospital','wounded','p']]){
   await show(k);
   await page.locator('[data-c="tab '+tab+'"]').evaluate(e=>e.click());
   if(k==='research'){
    await page.locator('[data-c="node economy:fuel:0"]').evaluate(el=>el.click());
    report.checks.push({name:'v2 research details',ok:await page.locator('#node [data-c="study economy:fuel:0"]').count()===1});
    await page.screenshot({path:path.join(OUT,'sector-tech.jpg'),quality:78});
   }
   report.checks.push({name:'v2 '+k,ok:await page.locator('#sheet '+selector).count()>0});
  }
 }
 for(const [code,title] of [['uk','Налаштування'],['en','Settings'],['ru','Настройки']]){
  await page.locator('#ops header [data-c="go profile"]').first().evaluate(el=>el.click());
  await page.locator('[data-c="lang '+code+'"]').evaluate(el=>el.click());
  const ok=await page.evaluate(([code,title])=>document.documentElement.lang===code&&localStorage.ab_language===code&&document.querySelector('#sheet .cap b').textContent===title,[code,title]);
  report.checks.push({name:'language '+code,ok});
 }
 await capture('settings');
 const volumes=await page.evaluate(()=>{
  for(const [k,v] of [['music',36],['fx',62],['ui',44]]){
   const el=document.querySelector('[data-volume="'+k+'"]');
   el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  return localStorage.ab_ui==='44'&&localStorage.ab_fx==='62'&&localStorage.ab_music==='36';
 });
 report.checks.push({name:'v2 independent audio levels',ok:volumes});
 const graphicsOK=await page.evaluate(async()=>{
  const {renderer,scene}=await import('/js/core.js');
  document.querySelector('[data-c="quality low"]').click();
  const cheap=scene.userData.lowPower&&!renderer.shadowMap.enabled&&renderer.getPixelRatio()<=1;
  document.querySelector('[data-c="quality medium"]').click();
  const medium=!scene.userData.lowPower&&!renderer.shadowMap.enabled&&renderer.getPixelRatio()<=1.5;
  document.querySelector('[data-c="quality auto"]').click();
  return medium&&cheap&&localStorage.ab_gfx==='auto';
 });
 report.checks.push({name:'v2 graphics presets',ok:graphicsOK});
 const audioOK=await page.evaluate(async()=>{
  const toggle=document.querySelector('[data-c="sound"]');
  toggle.click();
  const disabled=localStorage.ab_sound==='off';
  toggle.click();
  const context=new AudioContext();
  try{
   const files=['intro', 'token', 'march', 'win', 'lose', 'raid', 'gust', 'click', 'tick', 'open', 'close', 'maximize', 'menu', 'confirmation', 'error', 'reward', 'finish', 'build', 'hire', 'research', 'intel', 'clan', 'hq', 'barracks', 'voenkomat', 'factory', 'hangar', 'tank', 'airfield', 'range', 'gun', 'bunker', 'warehouse', 'kitchen', 'hospital', 'pump', 'wind'];
   const clips=await Promise.all(files.map(async key=>context.decodeAudioData(await (await fetch('/audio/'+key+'.mp3')).arrayBuffer())));
   return clips.at(-1).duration>=5.99&&clips.at(-1).duration<6.01&&disabled&&localStorage.ab_sound==='on'&&clips.every(c=>c.duration>0&&c.numberOfChannels===1)&&clips[0].duration>=3&&clips[0].duration<4;
  }finally{await context.close()}
 });
 report.checks.push({name:'v2 sound settings and decoding',ok:audioOK});
 await press('close');await settleUI();
 await capture('closed');
 await page.locator('#planet').screenshot({path:path.join(OUT,'sector-world-button.png')});
 report.checks.push({name:'v2 prompt 11 webp globe and HTML label',ok:await page.evaluate(()=>getComputedStyle(document.querySelector('#planet .worldDisc')).backgroundImage.includes('image/webp')&&!!document.querySelector('#planet small').textContent)});
 await page.locator('#nav').click();await capture('menu');
 report.checks.push({name:'v2 prompt 11 menu column',ok:await page.evaluate(()=>{
  const list=[...document.querySelectorAll('#tools button')];
  return list.length===12&&list.every(b=>b.offsetLeft===list[0].offsetLeft)&&document.elementFromPoint(innerWidth-8,innerHeight-85)?.id==='shade';
 })});
 report.checks.push({name:'v2 badge placement',ok:await page.evaluate(()=>['bag','tasks','allies','alliances'].every(k=>document.querySelector('#tools [data-c="go '+k+'"] .opsAlert'))&&!document.querySelector('#tools [data-c="go profile"] .opsAlert'))});
 await page.locator('#tools [data-c="go shop"]').click();await capture('shop');

 const packs=await page.locator('.products article').count();
 await press('tab speedups');await capture('speedups');
 const speeds=await page.locator('.products article').count();
 await press('tab goods');await capture('resources');
 report.checks.push({name:'v2 shop catalogue',ok:packs>0&&speeds===40&&await page.locator('.products article').count()===13&&await page.locator('[data-c="buy relocate"]').count()===1&&await page.locator('[data-c^="buy steel"]').count()===3});
 await press('go bag');await capture('bag');
 report.checks.push({name:'v2 inventory grid',ok:await page.locator('.slots>*').count()>=8});
 await press('filter resources');await press('tab food');await press('max');
 const bagQuantity=await page.locator('#sheet .qty input[type=number]').inputValue();
 await press('filter speed');const bagSpeed=await page.locator('.slots button').count();
 await press('filter shield');const bagShields=await page.locator('.slots .shield').count();
 report.checks.push({name:'v2 prompt 11 backpack filters and maximum',ok:bagQuantity==='3560'&&bagSpeed===4&&bagShields===4});
 await press('go tasks');await capture('tasks');
 const mission=page.locator('.mission.complete').first();
 const claimKey=await mission.getAttribute('data-task');
 // Снимки зданий приходят по одному, окно их не ждёт.
 await page.waitForFunction(()=>[...document.querySelectorAll('.mission img')].every(x=>x.naturalWidth===384),null,{timeout:20000}).catch(()=>{});
 const modelsReady=await page.locator('.mission img').evaluateAll(list=>list.length>0&&list.every(x=>x.naturalWidth===384));
 await mission.locator('summary').click();await capture('task-details');
 await press('claim '+claimKey);await page.waitForTimeout(750);
 report.checks.push({name:'v2 prompt 11 task thumbnails and claim',ok:modelsReady&&!(await page.locator('#sheet').innerText()).includes('29 → 29')&&!await page.locator('[data-task="'+claimKey+'"]').count()});
 await capture('task-claimed');
 {
 await press('close');await settleUI();
 // Measure rendered base frames, not RAF callbacks or the offscreen portrait.
 const measureBase=async preset=>page.evaluate(async preset=>{
  const {scene,renderer,setGraphics,quality}=await import('/js/core.js');
  const {BUILDINGS}=await import('/js/labels.js');
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const sample=()=>{
   const values={};
   for(const {key,holder} of BUILDINGS){
    if(key.startsWith('wind:'))values[key]=holder.getObjectByName('windRotor').rotation.z;
    if(key.startsWith('pump:'))values[key]=holder.getObjectByName('crank').rotation.z;
    if(key.startsWith('barracks')){
     const patrol=holder.getObjectByName('patrol');
     for(let i=0;i<patrol.count;i++)values[key+'-'+i]=patrol.instanceMatrix.array[16*i+12];
    }
   }
   return values;
  };
  setGraphics(preset,false);
  try{
   for(let i=0;i<4;i++)await frame();
   let peak=0;
   const samples=[sample()],start=performance.now(),first=renderer.info.render.frame;
   do{await frame();samples.push(sample());peak=Math.max(peak,renderer.info.render.calls)}
   while(performance.now()-start<4000||samples.length<9);
   const ms=performance.now()-start,frames=renderer.info.render.frame-first;
   const keys=Object.keys(samples[0]);
   const frozen=keys.filter(k=>!samples.some(s=>Math.abs(s[k]-samples[0][k])>.0001));
   const yard=scene.getObjectByName('Graveyard');
   return {preset,peak,backend:'SwiftShader',width:innerWidth,height:innerHeight,frames,ms:Math.round(ms),
    fps:+(frames*1000/ms).toFixed(2),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    // count is the camera-visible subset. The instance buffers hold all placements.
    chunks:yard.children.length,terrainTriangles:scene.getObjectByName('BaseSand').geometry.index.count/3,
    frozen,tracked:keys.length,...yard.userData};
  }finally{setGraphics(quality,false)}
 },preset);
 for(const preset of ['low','high']){
  await page.evaluate(async preset=>(await import('/js/core.js')).setGraphics(preset,false),preset);
  await capture('performance-'+preset);
 }
 await page.evaluate(async()=>{const core=await import('/js/core.js');core.setGraphics(localStorage.ab_gfx||'auto',false)});
 report.mobile=await measureBase('low');
 report.high=await measureBase('high');
 for(const [sample,limit] of [[report.mobile,300],[report.high,600]]){
  report.checks.push({name:'v2 mobile '+sample.preset+' draw calls and FPS',
   ok:sample.calls>0&&sample.peak<=limit&&sample.fps>0&&Number.isFinite(sample.fps)&&!sample.frozen.length});
 }
 report.checks.push({name:'v2 motion on all 6 pumps, 6 turbines, 24 soldiers',ok:report.mobile.tracked===36&&!report.mobile.frozen.length&&report.mobile.frames>0});
 report.checks.push({name:'v2 terrain size',ok:report.mobile.terrainTriangles>0&&report.mobile.terrainTriangles<=33800});
 report.checks.push({name:'v2 instanced yard and warnings',ok:report.mobile.chunks===4&&report.mobile.wrecks>=8&&report.mobile.kinds>=14&&report.mobile.mines<=32});
 for(const [id,shot] of [['pump:5','pump-motion'],['wind:5','wind-motion'],['barracks:2','patrol']]){
  await show(id);await page.waitForSelector('#model canvas');
  const changed=await page.evaluate(async id=>{
   const {renderer,scene}=await import('/js/core.js');
   const original=renderer.render,canvas=document.querySelector('#model canvas');
   const a=canvas.toDataURL(),poses=new Set(),start=performance.now();
   renderer.render=function(root,cam){
    if(root!==scene){
     const node=root.getObjectByName(id.startsWith('wind')?'windRotor':id.startsWith('pump')?'crank':'patrol');
     if(node)poses.add(node.isInstancedMesh?node.instanceMatrix.array[12]:node.rotation.z);
    }
    return original.call(this,root,cam);
   };
   try{
    // The economy preset throttles previews to one draw per 110 ms.
    while(performance.now()-start<4000){
     await new Promise(resolve=>requestAnimationFrame(resolve));
     if(poses.size>=2&&canvas.toDataURL()!==a)return true;
    }
    return false;
   }finally{renderer.render=original}
  },id);
  report.checks.push({name:'v2 animated portrait '+id,ok:changed});
  await capture(shot);
 }
 // Separate camera for the landscape clips. Restore the real camera immediately.
 for(const [key,x,y,z,aim,depth] of [['salvage',13,8,26,8,38],['sand',-2,5,36,-2,30],['mines',8,2.5,26,8,31],['wrecks',18,23,15,5,38]]){
  const jpeg=await page.evaluate(async({x,y,z,aim,depth})=>{
   const {scene,renderer,camera}=await import('/js/core.js');
   const lens=camera.clone();lens.position.set(x,y,z);lens.lookAt(aim,1,depth);
   renderer.render(scene,lens);
   const url=renderer.domElement.toDataURL('image/jpeg',.91);
   renderer.render(scene,camera);return url;
  },{x,y,z,aim,depth});
  fs.writeFileSync(path.join(OUT,'sector-'+key+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'));
 }
 // Only the browser fixture gets demo marches. No mock data reaches the server.
 const demoRing=structuredClone(late);alignRing(demoRing);
 for(const k of ['fuel','energy','food','steel'])demoRing.res[k]=5000000;
 await page.route('**/v2',async route=>{
  const cmd=route.request().postDataJSON();
  const building=['turret','fence'].includes(cmd?.op);
  if(building)ringAction(demoRing,cmd,Date.now());
  const response=building?null:await localAnswer(route),body=building?{ok:true,state:{}}:await response.json();
  if(body.state){
   Object.assign(body.state,snapshot);
   const t=body.state.now;
   const demoView=view(demoRing);
   body.state.turrets=demoView.turrets;body.state.fence=demoView.fence;
   body.state.shield=t+600000;
   const site=snapshot.map.points.find(p=>p.type==='steel');
   site.occupied=true;site.guard={rifle:200};site.strength=200;site.known=true;
   body.state.army={...body.state.army,rifle:120,shield:25,drone1:4,uav1:2};
   const from=body.state.map.me;
   const path=(x,y)=>({x:from.x+x,y:from.y+y});
   body.state.marches=[{kind:'camp',uid:71,at:{x:site.x,y:site.y},to:site.id,type:site.type,start:t-3600000,end:t+7200000,gathered:500,max:1500,army:{rifle:200}},{enemy:true,bearing:1.6,start:t-220000,end:t+150000},{kind:'attack',uid:72,at:path(13,12),start:t-180000,end:t+600000,army:{rifle:3,'10465':2}},{scout:true,kind:'recon',uid:73,at:path(-10,4),start:t-420000,end:t+120000,army:{drone1:3}}];
  }
  await route.fulfill(response&&process.env.LOCAL?{status:response.status,headers:response.headers,body:JSON.stringify(body)}:response?{response,json:body}:{json:body,headers:{'access-control-allow-origin':'*'}});
 });
 await page.reload({timeout:60000});
 await page.waitForSelector('#ops header button',{timeout:45000});await page.waitForSelector('#boot',{state:'detached',timeout:40000});
 await page.setViewportSize({width:375,height:740});
 const touchSession=await page.context().newCDPSession(page);
 await touchSession.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 async function tap11(selector,f=.5){
  const target=page.locator(selector).first();await target.waitFor({state:'visible',timeout:6500});
  await target.evaluate(el=>el.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'}));
  await page.waitForTimeout(330);
  const r=await target.boundingBox();
  await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*f,y:r.y+r.height*.5}]});
  await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(250);
 }
 await capture('no-dome');
 await tap11('#build');await tap11('#strip [data-c="strip walls"]');
 for(const cmd of ['tower 0','tower 1','tower 2','tower 3','fence']){
  await tap11('#strip [data-c="'+cmd+'"]');
  if(cmd==='fence'){await tap11('#strip input[type=range]',.99);await capture('fence-cost')}
  await tap11('#strip [data-c=wallok]');await tap11('dialog.sure .yes');
  await page.waitForSelector('#strip .cards',{timeout:6000});
 }
 await tap11('#strip [data-c="strip close"]');
 await touchSession.send('Emulation.setTouchEmulationEnabled',{enabled:false});await touchSession.detach();
 report.checks.push({name:'v2 prompt 11 touch build four towers and full fence',ok:demoRing.fence.length===40&&demoRing.turrets.every(l=>l===1),built:demoRing.fence.length});
 const tower=await page.evaluate(async()=>{
  const {scene,renderer,camera}=await import('/js/core.js');
  const group=scene.getObjectByName('perimeter-turrets');
  const lens=camera.clone();lens.position.set(31,6,38);lens.lookAt(29,1.7,29);
  renderer.render(scene,lens);
  const src=renderer.domElement.toDataURL('image/jpeg',.91);
  renderer.render(scene,camera);
  lens.position.set(36,13,40);lens.lookAt(26,7,29);renderer.render(scene,lens);
  const near=renderer.domElement.toDataURL('image/jpeg',.91);renderer.render(scene,camera);
  const {slotPose}=await import('/js/walls.js');
  const {THREE:T}=await import('/js/core.js'),save=camera.clone(),E=slotPose(10).x;
  const r=E+5,top=new T.OrthographicCamera(-r,r,r,-r,1,250);
  top.position.set(0,120,12);top.lookAt(0,0,0);
  const size=renderer.getSize(new T.Vector2());
  renderer.setSize(900,900,false);renderer.render(scene,top);
  const perimeter=renderer.domElement.toDataURL('image/jpeg',.94);
  renderer.setSize(size.x,size.y,false);
  camera.position.set(0,r*2.4/Math.min(1,camera.aspect),.01);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  renderer.render(scene,camera);
  return {perimeter,src,near,count:group?.userData.count,fence:group?.children[1]?.children.length,gunners:group?.children[0]?.children.filter(o=>o.isGroup).length};
 });
 fs.writeFileSync(path.join(OUT,'sector-perimeter.jpg'),Buffer.from(tower.perimeter.split(',')[1],'base64'));
 fs.writeFileSync(path.join(OUT,'sector-turret.jpg'),Buffer.from(tower.src.split(',')[1],'base64'));
 fs.writeFileSync(path.join(OUT,'sector-tower-near.jpg'),Buffer.from(tower.near.split(',')[1],'base64'));
 report.checks.push({name:'v2 four gun towers with gunners and fence',ok:tower.count===4&&tower.gunners===4&&tower.fence>=6});
 await show('intel');await press('tab marches');await capture('marches-sample');
 report.checks.push({name:'v2 march progress and recon',ok:await page.locator('.trip .lane').count()===4&&await page.locator('.trip .ride.drone').count()===1&&await page.locator('.tripEnd .face, .tripEnd .ridePic').count()===8});
 await page.evaluate(async()=>{(await import('/js/core.js')).setGraphics('high',false)});
 await page.locator('[data-c="locate 71"]').first().evaluate(el=>el.click());
 await page.waitForSelector('#atlas',{timeout:12000});await page.waitForTimeout(1500);
 const siteLabel=async type=>report.checks.push({name:'v2 visible resource label '+type,ok:await page.locator('#atlas').getAttribute('data-site')===type});
 await capture('region-steel');
 report.checks.push({name:'v2 prompt 11 small viewport',ok:await page.locator('#atlas').evaluate(el=>+el.dataset.viewRatio>0&&+el.dataset.viewRatio<=.28)});await siteLabel('steel');
 report.checks.push({name:'v2 minimap resource icons decoded',ok:await page.locator('#atlas').getAttribute('data-icons')==='5'});
 await page.mouse.click(187,360);await settleUI();
 await capture('region-actions');
 const ring=page.locator('#baseMenu:not([hidden]) button');
 report.checks.push({name:'v2 occupied site actions',ok:await ring.count()===2&&await ring.evaluateAll(list=>list.every(b=>b.querySelector('i').offsetWidth>=52&&b.getBoundingClientRect().left>=0&&b.getBoundingClientRect().right<=innerWidth))});
 await ring.first().evaluate(b=>b.click());await settleUI();
 report.checks.push({name:'v2 occupied point without attack control',ok:(await page.locator('#sheet').innerText()).includes('Время захвата')&&!(await page.locator('[data-c^="march "]').count())});
 await capture('region-site');await press('close');await settleUI();
 const neighbor=snapshot.map.bases[0],side=Math.round(375*.27);
 const tapMini=async p=>{
  // Круглая мини-карта: нажатие открывает обзор мира, нажатие в обзоре — перелёт.
  const mx=375-side-10+side/2,my=mapConfig.miniTop+side/2;
  await page.waitForFunction(({x,y})=>document.elementFromPoint(x,y)?.id==='atlas',{x:mx,y:my},{timeout:5000});
  await page.mouse.click(mx,my);await page.waitForTimeout(250);
  const vp=page.viewportSize(),D=Math.round(Math.min(vp.width*.9,vp.height*.62,460)),f=(D/2-7)/(snapshot.map.size/2+4);
  await page.mouse.click(vp.width/2+(p.x-snapshot.map.size/2)*f,vp.height/2+(p.y-snapshot.map.size/2)*f);
 };
 await page.mouse.click(375-side-10+side/2,mapConfig.miniTop+side/2);await page.waitForTimeout(300);await capture('region-overview');
 report.checks.push({name:'v2 round minimap opens world overview',ok:await page.locator('body.worldOverview').count()===1&&await page.locator('#atlas').getAttribute('data-overview')==='1'});
 await page.mouse.click(5,735);await page.waitForTimeout(200);
 await tapMini(neighbor);
 await page.waitForTimeout(1000);await capture('region-base');
 await page.mouse.click(187,355);await page.waitForTimeout(400);
 report.checks.push({name:'v2 base menu over enemy',ok:await page.locator('#baseMenu:not([hidden]) [data-c^="go region:attack:"]').count()===1});
 await capture('region-ring');
 await page.locator('#baseMenu [data-c="go region:'+neighbor.id+'"]').first().evaluate(el=>el.click());await settleUI();
 report.checks.push({name:'v2 minimap and scout sliders',ok:await page.locator('#sheet .qty').count()===2&&await page.locator('[data-c="recon b0"]').count()===1});
 await capture('region-scout');await press('close');await settleUI();
 await page.mouse.click(187,355);await page.waitForTimeout(450);
 await page.locator('#baseMenu [data-c^="go region:attack:"]').first().evaluate(el=>el.click());await settleUI();
 await page.locator('#sheet .qty [data-c="max"]').first().evaluate(b=>b.click());
 await capture('region-forecast');
 await page.setViewportSize({width:360,height:740});
 await capture('region-360');
 const fit360=await page.evaluate(()=>{
  const sheet=document.querySelector('#sheet'),box=sheet.getBoundingClientRect();
  const top=document.querySelector('#ops header').getBoundingClientRect().bottom;
  return box.top>=top&&box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&
   [...sheet.querySelectorAll('button')].every(el=>!el.offsetWidth||el.offsetWidth>=44&&el.offsetHeight>=44);
 });
 report.checks.push({name:'v2 360px attack panel and touch targets',ok:fit360});
 await page.setViewportSize({width:375,height:740});
 report.checks.push({name:'v2 attack portraits and forecast',ok:await page.locator('#sheet .mini').count()>0&&(await page.locator('#forecast').innerText()).includes('Неизвестно')});
 await press('close');await settleUI();
 for(const type of ['fuel','energy','food','tokens']){
  const p=snapshot.map.points.find(q=>q.type===type);
  await tapMini(p);
  await page.waitForTimeout(650);await capture('region-'+type);await siteLabel(type);
 }
 const center=()=>page.locator('#atlas').getAttribute('data-center');
 const startCenter=await center();
 await page.mouse.move(170,310);await page.mouse.down();await page.mouse.move(255,410,{steps:5});await page.mouse.up();await settleUI();
 report.checks.push({name:'v2 region pan updates coordinates',ok:await center()!==startCenter});
 // Stay inside the circular overview and clear of every selectable object.
 const freeCell={x:Math.round(snapshot.map.size*.17),y:Math.round(snapshot.map.size*.80)};
 const nearby=[snapshot.map.me,...snapshot.map.bases,...snapshot.map.points];
 if(nearby.some(p=>Math.hypot(p.x-freeCell.x,p.y-freeCell.y)<9))throw Error('Relocation fixture occupied');
 await tapMini(freeCell);
 await page.waitForFunction(({x,y})=>{
  const [cx,cy]=document.querySelector('#atlas').dataset.center.split(',').map(Number);
  return Math.hypot(x-cx,y-cy)<2;
 },freeCell,{timeout:5000});
 await capture('region-overview-closed');
 await page.waitForTimeout(950);await page.mouse.click(187,370);await settleUI();
 await capture('relocation');
 report.checks.push({name:'v2 relocation locked during march',ok:(await page.locator('#sheet').innerText()).includes('Нельзя переехать сейчас')&&!await page.locator('[data-c^="relocate "]').count()});

 await press('close');await settleUI();await press('map');await settleUI();
 for(const mode of ['low','medium','high']){
  await page.evaluate(async m=>(await import('/js/core.js')).setGraphics(m,false),mode);
  await press('map');await page.waitForSelector('#atlas');await page.waitForTimeout(1200);
  await capture('convoy-'+mode);
  report.checks.push({name:'v2 map quality '+mode,ok:(await page.locator('#atlas').getAttribute('data-mode'))===mode});
  await press('map');await settleUI();
 }
 await page.evaluate(async()=>{const core=await import('/js/core.js');core.setGraphics(localStorage.ab_gfx||'auto',false)});
 // Render the real instanced map prototype, with the same shader at every tier.
 const fortressTest=await page.evaluate(async()=>{
  const {THREE:T,renderer,scene,camera}=await import('/js/core.js');
  const {fortresses}=await import('/js/fortress.js');
  const {CONFIG:C}=await import('/js/map-config.js');
  const stage=new T.Scene(),forts=fortresses(stage);
  stage.background=new T.Color(0xe7b071);
  const floor=new T.Mesh(new T.PlaneGeometry(35,35),new T.MeshLambertMaterial({color:0xeab776}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;stage.add(floor);
  const sun=new T.DirectionalLight(0xffefd9,2.1);sun.position.set(-7,11,5);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0002;
  stage.add(sun,new T.HemisphereLight(0xfff6e5,0xb49072,1.68));
  const lens=new T.OrthographicCamera(-3.49,3.49,3.49,-3.49,.1,60);
  lens.position.set(.94,10.5,12.8);lens.lookAt(0,1.45,0);
  const dim=896,rt=new T.WebGLRenderTarget(dim,dim,{colorSpace:T.SRGBColorSpace,samples:4});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=dim;
  const ctx=canvas.getContext('2d'),pixels=new Uint8Array(dim*dim*4),img=ctx.createImageData(dim,dim);
  const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
  let shieldOK=false;const pictures={},counts=[],detailCounts=[];
  function capture(key){
   renderer.render(stage,lens);
   renderer.readRenderTargetPixels(rt,0,0,dim,dim,pixels);
   for(let j=0;j<dim;j++)img.data.set(pixels.subarray(j*dim*4,(j+1)*dim*4),(dim-j-1)*dim*4);
   ctx.putImageData(img,0,0);
   pictures[key]=canvas.toDataURL('image/jpeg',.94).split(',')[1];
  }
  let ok=true;
  try{
   renderer.setRenderTarget(rt);renderer.shadowMap.enabled=true;
   for(const l of [1,...C.stages]){
    for(const detail of [0,1,2]){
     forts.begin(1.5);forts.show({l,mine:true},0,0,0,1,detail,'',true);forts.end();
     const m=stage.children.find(o=>o.isInstancedMesh&&o.visible);
     const g=m.geometry,fx=g.attributes.action;
     const codes=new Set(Array.from({length:fx.count},(_,i)=>fx.getX(i)));
     ok&&=m.count===1&&Number.isFinite(g.boundingSphere.radius)&&codes.has(5);
     if(detail===2){
      counts.push(g.index.count/3);
      ok&&=codes.has(4)===(l>=C.stages[0])&&codes.has(2)===(l>=C.stages[1]);
      capture(l===C.stages.at(-1)?'base':'base-'+l);
     }
     if(l===C.stages.at(-1)){
      detailCounts.push(g.index.count/3);
      if(detail<2)capture(detail?'base-medium':'base-low');
     }
    }
   }
   const {shields}=await import('/js/map-shield.js'),domes=shields(stage);
   domes.begin(1,2);domes.show(0,0,0,1);domes.end();
   const shieldParts=stage.children.filter(m=>m.isInstancedMesh&&m.visible&&m.material.transparent&&!m.material.depthWrite);
   shieldOK=shieldParts.length===2&&shieldParts.every(m=>m.count===1);
   lens.zoom=.74;lens.updateProjectionMatrix();capture('shield');domes.dispose();
   lens.zoom=1;lens.updateProjectionMatrix();
   forts.begin(2);
   for(let i=0;i<12;i++)forts.show({l:22,tier:2},i*8,0,0,1,2);
   forts.end();
   const active=stage.children.filter(o=>o.isInstancedMesh&&o.visible);
   ok&&=active.length===1&&active[0].count===12&&detailCounts[0]<detailCounts[1]&&detailCounts[1]<detailCounts[2];
   forts.begin(0);forts.end();
   const {mapUnits}=await import('/js/map-units.js');
   const fleet=mapUnits(stage);
   const sampleMarch=(scout=false,mode='high',distance=0)=>{
    fleet.update([{m:{scout,army:{rifle:5}},x:0,y:0,top:.01,dir:0,scale:1}],[],[],1.37,mode,distance,0,31);
   };
   sampleMarch();
   const marchParts=()=>stage.children.filter(m=>m.visible&&m.isInstancedMesh);
   const hasPart=(name,n)=>marchParts().some(m=>m.name===name&&m.count===n);
   ok&&=hasPart('wheelfalse',6);
   lens.position.set(-8,10,11);lens.lookAt(0,.85,0);lens.zoom=1.45;lens.updateProjectionMatrix();
   capture('convoy');
   const escorts=[];
   for(const [mode,d] of [['high',0],['medium',0],['low',0],['high',29]]){
    sampleMarch(false,mode,d);
    escorts.push(marchParts().filter(m=>m.name==='infantry').reduce((n,m)=>n+m.count,0));
   }
   // Six columns exceed the initial capacity of 16 escorts. Check growth
   // as well as the reset on the following scout-only frame.
   fleet.update(Array.from({length:6},(_,i)=>({m:{army:{rifle:5}},x:i*3-8,y:0,top:.01,dir:0,scale:1})),[],[],1.4,'high',0,0,31);
   const shared=marchParts().filter(m=>m.name==='infantry');
   const pooled=shared.length===1&&shared[0].count===24&&hasPart('wheelfalse',36);
   sampleMarch(true);
   const cleared=!marchParts().some(m=>m.name==='infantry');
   const scoutOK=hasPart('reconfalse',1)&&hasPart('pusher',1)&&!hasPart('wheelfalse',6);
   lens.position.set(-8,11,12);lens.lookAt(0,2.9,0);lens.zoom=1.37;lens.updateProjectionMatrix();
   capture('drone');
   fleet.dispose();
   lens.zoom=1;lens.updateProjectionMatrix();
   const {resourceSites,drive}=await import('/js/resource-sites.js');
   const sites=resourceSites(stage),triangles={};
   let sitesOK=true;
   try{
    for(let j=0;j<96;j++){
     const [a,b,c]=drive(j*.042);
     const dx=-1.18+.34*Math.cos(a)-1.38*Math.sin(c)-(.1-1.28*Math.cos(b));
     const dy=.97+.34*Math.sin(a)+1.38*Math.cos(c)-(2.35-1.28*Math.sin(b));
     sitesOK&&=Math.hypot(dx,dy)<.00001;
    }
    for(const [type,key] of Object.entries({energy:'energy',fuel:'pump',food:'kitchen',steel:'steel',tokens:'bank'})){
     const row=triangles[type]=[];
     lens.position.set(3.208,11,12.8);lens.lookAt(0,type==='energy'?1.94:type==='steel'?2.06:1.29,0);
     for(const d of [0,1,2]){
      sites.begin(type==='steel'?2:1.16);
      sites.show({type},0,0,0,1,d,'',true);sites.end();
      const m=stage.children.find(o=>o.name==='site-'+type+d&&o.visible);
      row.push(m.geometry.index.count/3);
      const attr=m.geometry.attributes.action;
      const ids=new Set(Array.from({length:attr.count},(_,i)=>attr.getX(i)));
      const required={energy:[5,13,14],fuel:[1,2,3,4,5],food:[5,6,7],steel:[5,6,8,9,10,11,12],tokens:[5,6]};
      sitesOK&&=required[type].every(id=>ids.has(id))&&Number.isFinite(m.geometry.boundingSphere.radius);
      if(d===2)capture(key);
     }
     sitesOK&&=row[0]<row[1]&&row[1]<row[2];
    }
    sites.begin(2.8);sites.show({type:'fuel',occupant:'Механик'},0,0,0,1,2,'',true);sites.end();
    capture('pump-occupied');
    sites.begin(3);
    for(let i=0;i<22;i++)sites.show({type:'steel'},i*7,0,0,1,2);
    sites.end();
    sitesOK&&=stage.getObjectByName('site-steel2').count===22&&stage.getObjectByName('site-smoke').count===C.particles;
   }finally{sites.dispose()}
   floor.removeFromParent();
   const {landscape,visibleGround}=await import('/js/region-models.js');
   const {desert}=await import('/js/desert.js');
   const {layout,clearOf,radii}=await import('/js/desert-layout.js');
   const terrain=landscape(stage,200),wild=desert(stage);
   const sand=stage.getObjectByName('region-sand');
   let sceneryOK=!!sand&&sand.geometry.attributes.position.count<=161*161;
   const density=[],present=[];
   const pond=layout(3,3).find(o=>o.kind==='pond');
   stage.fog=new T.Fog(0xe4bd8a,171,194);stage.add(sun.target);
   const snapshots=(key,x,z,span,quality,yaw=.22,rows=[],rev=1)=>{
    const reach=span*.5;
    Object.assign(lens,{left:-reach,right:reach,bottom:-reach,top:reach,far:400});
    lens.position.set(x+160*Math.sqrt(1-.78**2)*Math.sin(yaw),160*.78,z+160*Math.sqrt(1-.78**2)*Math.cos(yaw));
    lens.lookAt(x,0,z);lens.updateProjectionMatrix();
    stage.fog.near=160+span*.18;stage.fog.far=160+span*.58;
    sun.position.set(x-43,65,z+24);sun.target.position.set(x,0,z);
    Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-30,top:30,far:185});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.055;
    visibleGround(z,reach*(Math.abs(Math.cos(yaw))/.78+Math.abs(Math.sin(yaw))));
    wild.draw(x,z,span,span,yaw,quality,rows,3.75,rev,200);
    if(key)capture(key);
    return stage.children.filter(m=>m.visible&&m.name.startsWith('desert-'));
   };
   try{
    for(const d of [0,1,2]){
     const list=snapshots(d===2?'landscape':'',pond.x+6,pond.z-6,34,d,.2);
     density.push(list.reduce((a,m)=>a+m.count,0));
     sceneryOK&&=list.every(m=>m.isInstancedMesh&&m.count>0&&Number.isFinite(m.geometry.boundingSphere.radius));
     if(d===2)present.push(...list.map(m=>m.name.slice(7)));
    }
    sceneryOK&&=density[0]<density[1]&&density[1]<density[2]&&['pond','path','grass','shrub'].every(k=>present.includes(k));
    snapshots('landscape-oasis',pond.x,pond.z,11,2,-.25);
    const pads=[{type:'steel',x:pond.x,y:pond.z},{l:20,x:pond.x+9,y:pond.z-9}];
    const around=snapshots('',pond.x,pond.z,29,2,.22,pads,2);
    const m=new T.Matrix4();
    for(const mesh of around)for(let j=0;j<mesh.count;j++){
     mesh.getMatrixAt(j,m);
     const kind=mesh.name.slice(7),s=new T.Vector3().setFromMatrixScale(m).x;
     sceneryOK&&=!!radii[kind]&&clearOf({x:m.elements[12],z:m.elements[14],scale:s,kind},pads);
    }
    sceneryOK&&=pads.every(p=>terrain(p.x,p.y)===0)&&!around.some(q=>q.name==='desert-pond');
    const green=snapshots('landscape-savanna',17,19,27,2,.27,[],3);
    sceneryOK&&=green.some(q=>q.name==='desert-acacia')&&green.some(q=>q.name==='desert-ridge');
    snapshots('landscape-edge',200,200,142,2,-.71,[],4);
    const a=sand.geometry.userData.axis,row=(a.length-1)*6,r=sand.geometry.drawRange;
    sceneryOK&&=a[r.start/row]<80&&a[(r.start+r.count)/row]>320;
   }finally{wild.dispose();sand.removeFromParent()}
   return {ok,pooled,cleared,scoutOK,escorts,shieldOK,counts,detailCounts,pictures,sitesOK,triangles,sceneryOK,density,present};
  }finally{
   renderer.setRenderTarget(old);renderer.shadowMap.enabled=shadows;
   rt.dispose();forts.dispose();floor.geometry.dispose();floor.material.dispose();sun.shadow.dispose();
   renderer.render(scene,camera);
  }
 });
 for(const [name,bytes] of Object.entries(fortressTest.pictures))
  fs.writeFileSync(path.join(OUT,(name.startsWith('landscape')?'region-':'region-model-')+name+'.jpg'),Buffer.from(bytes,'base64'));
 report.checks.push({name:'v2 prompt 10 six columns share and clear 24 escorts',ok:fortressTest.pooled&&fortressTest.cleared});
 report.checks.push({name:'v2 prompt 10 scout',ok:fortressTest.scoutOK});
 report.checks.push({name:'v2 prompt 10 escort',ok:fortressTest.escorts.join()==='4,2,0,0',counts:fortressTest.escorts});
 report.checks.push({name:'v2 prompt 10 dome',ok:fortressTest.shieldOK});
 report.checks.push({name:'v2 prompt 9 fortress · 4 stages, dish, radar, animated flag, 3 LOD and 12 instances',ok:fortressTest.ok,triangles:fortressTest.counts,detail:fortressTest.detailCounts});
 report.checks.push({name:'v2 prompt 9 resource sites · pump linkage, flags, crane, 3 LOD, 22 instances and smoke limit',ok:fortressTest.sitesOK,triangles:fortressTest.triangles});
 report.checks.push({name:'v2 prompt 9 desert · oasis, savanna, paths, density, flat pads, clearance and horizon',ok:fortressTest.sceneryOK,density:fortressTest.density,present:fortressTest.present});
 const cdp=await page.context().newCDPSession(page);
 const fixture=createRegion(CONFIG.map,1,mapConfig.seed);
 fixture.size=CONFIG.map.size;fixture.me.l=1;
 fixture.points=fixture.points.filter(p=>p.tier===1);
 report.mapMotion=[];
 try{
  for(const [preset,rate,seconds] of [['low',1,30],['high',1,6],['low',4,6]]){
   await cdp.send('Emulation.setCPUThrottlingRate',{rate});
   for(const baseline of [true,false]){
    if(baseline&&!fs.existsSync('js/before-worldmap.js'))continue;
    const m=await page.evaluate(mapMotion,{preset,seconds,map:fixture,baseline,longFrameMs:mapConfig.longFrameMs});
    report.mapMotion.push({...m,rate,seconds,baseline});
    const limit=preset==='low'?mapConfig.lowCalls:mapConfig.highCalls;
    if(!baseline)report.checks.push({name:'map '+preset+' CPU x'+rate+' · pan, pinch and window',ok:m.calls>0&&m.calls<=limit&&m.frames>0&&m.windows>0&&m.p95>0});
   }
  }
 }finally{await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.detach()}

 }

// Новичок: приветствие, запасы, стрелка у первой кнопки, пропуск убирает обучение.
{
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>{sessionStorage.lesson='1';localStorage.setItem('ab_guest','lesson'+Date.now())});
 await page.reload({waitUntil:'load',timeout:60000});
 await page.waitForSelector('#boot',{state:'detached',timeout:60000});
 // Первый вход: пока галочка не стоит, кнопка закрыта.
 const consent=page.locator('dialog.consent');
 if(await consent.waitFor({state:'visible',timeout:5000}).then(()=>true,()=>false)){
  const locked=await consent.locator('.yes').isDisabled();await consent.locator('input').check();await consent.locator('.yes').click();
  await consent.waitFor({state:'detached',timeout:8000});report.checks.push({name:'consent before the game',ok:locked});
 }
 const box=page.locator('#lesson');await box.waitFor({state:'visible',timeout:8000});
 if(await box.locator('.next').textContent()==='Ответить')await box.locator('.next').click();await page.waitForTimeout(1200);
 const hello=await box.locator('p').textContent();
 await box.locator('.next').click();await page.waitForTimeout(1200);
 const goods=await box.locator('p').textContent();
 await box.locator('.next').click();await page.waitForTimeout(1500);
 const ring=await box.locator('.ring').isVisible();
 // Командир встаёт один раз: место таблички не скачет.
 await page.waitForTimeout(600);const places=await page.evaluate(async()=>{const set=new Set();for(let i=0;i<14;i++){const b=document.querySelector('#lesson section').getBoundingClientRect();set.add(Math.round(b.left)+','+Math.round(b.top));await new Promise(r=>setTimeout(r,90))}return set.size});
 // Договорил и ушёл сам: экран свободен, осталась рамка. Стрелка зовёт его обратно.
 const left=await page.waitForFunction(()=>document.querySelector('#lesson').classList.contains('free'),null,{timeout:40000}).then(()=>true,()=>false);
 await box.locator('.finger').dispatchEvent('click');const back=await page.waitForFunction(()=>{const b=document.querySelector('#lesson');return !b.hidden&&!b.classList.contains('free')&&b.querySelector('.skip').offsetWidth},null,{timeout:10000}).then(()=>true,()=>false);
 await box.locator('.skip').evaluate(e=>e.click());await page.waitForTimeout(1500);
 report.checks.push({name:'training: greeting, spotlight, skip',ok:hello!==goods&&ring&&places<=1&&left&&back&&await box.isHidden(),hello,goods,ring,places,left,back});
 await page.evaluate(()=>{delete sessionStorage.lesson});
}
} catch(e){report.checks.push({name:'v2 live',ok:false,error:String(e).slice(0,350)})}
await browser.close();
server.close();

report.finishedAt = new Date().toISOString();
report.ok = report.pageErrors.length === 0 && report.checks.every(c => c.ok);
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
process.exitCode = report.ok ? 0 : 1;
