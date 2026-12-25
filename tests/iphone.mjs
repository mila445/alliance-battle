// Проверка на движке айфона (WebKit): знак VIP не сплющен, текст не выделяется, лупа не включается, окна боя целы.
process.env.LOCAL='1';
const {localApi}=await import('./local-api.mjs');
import {webkit,devices} from 'playwright';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const ROOT=process.cwd(),OUT=path.join(ROOT,'iphone-shots');fs.mkdirSync(OUT,{recursive:true});
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,q.url.split('?')[0]==='/'?'index.html':decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)});
await new Promise(r=>server.listen(8080,r));
const browser=await webkit.launch(),page=await (await browser.newContext({...devices['iPhone 13'],locale:'uk-UA'})).newPage(),errors=[],bad=[];
page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>m.type()==='error'&&errors.push(m.text().slice(0,300)));
await page.route('https://unpkg.com/three@0.160.0/build/three.module.js',r=>r.fulfill({path:path.join(ROOT,'node_modules/three/build/three.module.js'),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
await localApi(page);
await page.addInitScript(()=>{localStorage.setItem('ab_lesson','off');localStorage.setItem('ab_language','uk');localStorage.setItem('ab_gfx','medium')});
const shot=async n=>{await page.screenshot({path:path.join(OUT,n+'.png'),timeout:60000});console.log('снимок',n)};
const cmd=async c=>{await page.evaluate(c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()},c);await page.waitForTimeout(1500)};
const check=(name,ok,info='')=>{console.log(ok?'✓':'✗',name,info);if(!ok)bad.push(name)};
try{
 await page.goto('http://localhost:8080/?base=2');
 await page.waitForSelector('#boot',{state:'detached',timeout:240000});await page.waitForTimeout(3000);
 await page.evaluate(()=>document.querySelectorAll('dialog,#grand').forEach(d=>d.remove()));
 await page.waitForSelector('#ops header .vb img',{timeout:60000});await page.waitForTimeout(1500);
 const flat=async()=>{await page.waitForFunction(()=>[...document.querySelectorAll('.vb img')].every(i=>i.complete&&i.naturalWidth),null,{timeout:30000});return page.evaluate(()=>[...document.querySelectorAll('.vb')].filter(b=>b.offsetWidth).map(b=>{const i=b.querySelector('img');return {w:b.offsetWidth,h:b.offsetHeight,iw:i.offsetWidth,ih:i.offsetHeight,n:i.naturalWidth/i.naturalHeight}}))};
 const even=l=>l.length&&l.every(x=>Math.abs(x.w/x.h-x.n)<.04&&Math.abs(x.iw/x.ih-x.n)<.04);
 let list=await flat();check('знак VIP в шапке ровный',even(list),JSON.stringify(list));await shot('base');
 await cmd('go vip');list=await flat();check('все знаки в окне VIP ровные',even(list),list.length+' шт. '+JSON.stringify(list.filter(x=>Math.abs(x.w/x.h-x.n)>=.04||Math.abs(x.iw/x.ih-x.n)>=.04)));await shot('vip');
 await page.evaluate(()=>{document.querySelector('#sheet').scrollTop=430});await page.waitForTimeout(500);await shot('vip-low');
 await cmd('go hq');await cmd('tab army');await shot('army');
 await cmd('go profile');await shot('profile');await cmd('close');
 const sel=await page.evaluate(()=>['html','body','#ops','#ops header','canvas'].map(q=>{const e=document.querySelector(q);return e?getComputedStyle(e).webkitUserSelect||getComputedStyle(e).userSelect:'none'}));
 check('текст игры не выделяется',sel.every(x=>x==='none'),sel.join());
 const touch=await page.evaluate(()=>{const go=t=>{const e=new Event('touchstart',{bubbles:true,cancelable:true});t.dispatchEvent(e);return e.defaultPrevented};return [go(document.querySelector('canvas')),go(document.querySelector('#ops header button'))]});
 check('касание базы не включает лупу, кнопки живы',touch[0]&&!touch[1],touch.join());
 // Окно Telegram выросло, а innerHeight ещё старый (так делает айфон): картинка всё равно на весь экран, и на базе, и на карте.
 const full=async name=>{const r=await page.evaluate(()=>{const c=document.querySelector('body>canvas'),b=c.getBoundingClientRect(),H=document.documentElement.clientHeight,W=document.documentElement.clientWidth;return {b:[b.width,b.height],s:[W,H],ratio:c.width/c.height}});check(name,Math.abs(r.b[1]-r.s[1])<1&&Math.abs(r.b[0]-r.s[0])<1&&Math.abs(r.ratio-r.s[0]/r.s[1])<.02,JSON.stringify(r))};
 const size=page.viewportSize();
 await page.setViewportSize({width:size.width,height:size.height-150});await page.waitForTimeout(1500);await full('низкое окно');
 await page.evaluate(()=>{const h=innerHeight;Object.defineProperty(window,'innerHeight',{configurable:true,get:()=>h})});
 await page.setViewportSize(size);await page.waitForTimeout(1500);await full('окно выросло, innerHeight отстал');await shot('grown');
 // Касание базы по-прежнему работает.
 await cmd('map');await page.waitForTimeout(6000);await page.evaluate(()=>document.querySelectorAll('dialog,#grand').forEach(d=>d.remove()));await full('карта на весь экран');await shot('map');
}catch(e){bad.push(String(e));await shot('fail').catch(()=>{})}
console.log('ошибки страницы',errors.slice(0,8));await browser.close();server.close();
if(bad.length){console.error('НЕ ПРОШЛО',bad);process.exit(1)}console.log('OK: iPhone');process.exit(0);
