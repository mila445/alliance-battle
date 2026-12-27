// Стенд: игра на разных телефонах, планшетах и компьютерах. Проходит все окна и ищет съехавшее, сплющенное, обрезанное, перекрытое.
// ENGINE=webkit|chromium|firefox, DEVICES=имена через запятую (по умолчанию все), LANGS=ru,uk,en, SHOTS=папка.
process.env.LOCAL='1';process.env.PLAIN='1';
const {localAnswer,stores}=await import('./local-api.mjs');
const {CONFIG}=await import('../domain/engine.mjs');CONFIG.rps=1e6;CONFIG.perMinute=1e9;
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const pw=await import('playwright'),engine=process.env.ENGINE||'chromium',tag=process.env.TAG||engine;
const ROOT=process.cwd(),OUT=path.join(ROOT,process.env.SHOTS||'device-shots');fs.mkdirSync(OUT,{recursive:true});
const insets={ios:{top:59,content:46,bottom:34},android:{top:30,content:46,bottom:16},none:{top:0,content:0,bottom:0}};
export const DEVICES={
 'mini-320':{w:320,h:568,d:2,t:'none'},'android-360':{w:360,h:640,d:2,t:'none'},'android-360-tg':{w:360,h:800,d:2,t:'android'},'fold-344':{w:344,h:882,d:2,t:'android'},
 'iphone-se':{w:375,h:667,d:2,t:'ios0'},'iphone-13':{w:390,h:844,d:2,t:'ios'},'pixel-412':{w:412,h:915,d:2,t:'android'},'iphone-max':{w:440,h:956,d:2,t:'ios'},
 'sheet-390':{w:390,h:520,d:2,t:'none'},'tablet-600':{w:600,h:960,d:1,t:'none'},'fold-open':{w:884,h:1104,d:1,t:'android'},'ipad':{w:820,h:1180,d:1,t:'none'},
 'album-844':{w:844,h:390,d:1,t:'none'},'desktop-tg':{w:384,h:694,d:1,t:'none',mouse:1},'desktop-1280':{w:1280,h:800,d:1,t:'none',mouse:1},'desktop-1920':{w:1920,h:1080,d:1,t:'none',mouse:1}};
insets.ios0={top:20,content:46,bottom:0};
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
// Без перехвата запросов: в старых WebKit он ломает картинки data:, и рамки окон пропадали бы только на стенде.
const server=http.createServer(async(q,r)=>{
 if(q.url.startsWith('/v2')){let b='';for await(const c of q)b+=c;try{const a=await localAnswer({request:()=>({url:()=>'https://game/v2',method:()=>q.method,postData:()=>b})});r.writeHead(a.status,{'content-type':'application/json'});r.end(JSON.stringify(await a.json()))}catch(e){r.writeHead(500);r.end('{}')}return}
 const u=decodeURIComponent(q.url.split('?')[0]),p=path.join(ROOT,u==='/'?'index.html':u);if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream','last-modified':new Date(1.7e12).toUTCString()});if(q.method==='HEAD')return r.end();fs.createReadStream(p).pipe(r)});
await new Promise(r=>server.listen(+process.env.PORT||8080,r));const HOME='http://localhost:'+(+process.env.PORT||8080)+'/?base=2'+(process.env.SHIM?'&shim=1':'')+(process.env.WINTER?'&winter=1':'');
// Колесо включает только владелец, на стенде включаем его сами вместе с продажей.
await fetch('http://localhost:'+(+process.env.PORT||8080)+'/v2',{method:'POST',body:JSON.stringify({guest:'devwarmup01x',op:'state'})});
{const hub=[...stores.keys()].find(k=>k.startsWith('registry:'));if(!hub)throw Error('нет общего хранилища');await stores.get(hub).fetch(new Request('https://x/world',{method:'POST',body:JSON.stringify({op:'wheel',act:'set',on:true,sale:true,lucky:true,...(process.env.WINTER?{snow:true}:{})})}))}
// База с постройками, войсками, походами и отчётами всех видов.
const spots={barracks:[2.5,.5],voenkomat:[-2.5,4.5],bunker:[.5,-3.5],warehouse:[-2.5,2.5],clan:[-.5,-2.5],research:[1.5,-2.5],intel:[2.5,-1.5],factory:[-2.5,.5],hangar:[2.5,2.5],hospital:[-2.5,-1.5],'pump:0':[-.5,2.5],tank:[1.5,4.5],'kitchen:0':[4.5,.5],'wind:0':[-4.5,2.5]};
async function rich(guest){
 const st=stores.get('g:'+guest).ctx.storage,s=await st.get('base2'),t=Date.now();
 const hq=s.sites.hq;s.sites={hq:{...hq,l:20}};for(const k in spots)s.sites[k]={k,r:0,x:spots[k][0],z:spots[k][1],l:20};
 Object.assign(s,{name:'Максим Бондаренко',tokens:12900,jobs:[],coach:{skip:true},shield:0,newbie:false,wheelOn:true,wheelSale:true,spent:900,army:{rifle:12480,shield:3150,night:50,sniper:20,'10446':40,'10474':5,'10764':2,cmdtank:1,drone1:30},wounded:{...s.wounded,rifle:312,'10459':3}});
 s.hurt=[{id:'rifle',n:312,end:t+7e7},{id:'10459',n:3,end:t+7e7}];s.bag={...s.bag,spin:7,relocate:1,'march:300':3,'march:3600':2,'any:3600':4,'shield:36000':1,fuel:12000};for(const k of ['fuel','energy','food'])s.res[k]=123456;s.res.steel=98765;
 const foe={name:'Командир_Дуже_Довгий'};
 s.reports=[{t:t-9e6,title:'Добыча доставлена',type:'steel',text:'steel · 461',delivered:461},{t:t-8e6,title:'Разведка · Рубеж-12',scout:true,base:'Рубеж-12',resources:[123456,65432,99999],total:1250,army:{rifle:900,shield:350},text:''},
  {t:t-7e6,title:'Поражение',text:'x · 12400 / 153200',at:{x:3,y:3},type:'food',win:false,losses:{rifle:1200,shield:300,'10474':2},saved:450,killed:{rifle:800,shield:20},foe},
  {t:t-6e6,title:'Победа',text:'x · 1532000 / 124000',at:{x:3,y:3},type:'energy',win:true,losses:{rifle:120,night:3},saved:40,killed:{rifle:12800,shield:2200,mg:400,sniper:120,'10474':12},foe},
  {t:t-5e6,key:'Атака на базу',title:'Атака на базу · '+foe.name,text:'Оборона прорвана · 90000 / 65000',defense:true,raid:true,win:false,loot:{fuel:45000,energy:32000,food:12000},saved:200,losses:{rifle:600},killed:{rifle:900},foe}];
 const me=s.map?.me||{x:50,y:50};s.marches=[{uid:901,kind:'raid',target:'none',name:foe.name,at:{x:me.x+14,y:me.y+9},army:{rifle:1200,night:40,'10446':12},eta:4000,start:t-2e6,end:t+2.4e6},{uid:902,kind:'return',type:'steel',loot:461,at:{x:me.x-11,y:me.y+12},army:{rifle:66,'10474':2},eta:3000,start:t-1e6,end:t+2e6}];
 await st.put('base2',s);
}
// Что считается поломкой. Работает внутри страницы.
function audit(scope){
 const bad=[],root=document.querySelector(scope)||document.querySelector('#ops'),W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,name=e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/)[0]:'')),
  seen=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;const shut=e.closest('details:not([open])');if(shut&&!e.closest('summary'))return false;for(let p=e;p&&p.nodeType===1;p=p.parentElement){const c=getComputedStyle(p);if(c.visibility==='hidden'||c.display==='none'||+c.opacity<.05)return false}return true},
  clip=e=>{let b={left:0,top:0,right:W,bottom:H},x=false;for(let p=e.tagName==='BUTTON'||e.tagName==='SUMMARY'||e.tagName==='INPUT'?e.parentElement:e;p;p=p.parentElement){const c=getComputedStyle(p);if(/auto|scroll|hidden|clip/.test(c.overflowX+c.overflowY)){const r=p.getBoundingClientRect();b={left:Math.max(b.left,r.left),top:Math.max(b.top,r.top),right:Math.min(b.right,r.right),bottom:Math.min(b.bottom,r.bottom)};if(/auto|scroll/.test(c.overflowX)&&p.scrollWidth>p.clientWidth+1)x=true}if(c.position==='fixed')break}return {...b,x}};
 if(root.matches('#sheet')&&root.scrollWidth>root.clientWidth+1)bad.push('окно шире экрана на '+(root.scrollWidth-root.clientWidth));
 const rr=root.matches('#sheet')?root.getBoundingClientRect():null;if(rr&&(rr.left<-1||rr.right>W+1||rr.bottom>H+1||rr.top<0))bad.push('окно вылезло: '+[rr.left,rr.top,W-rr.right,H-rr.bottom].map(Math.round));
 for(const i of root.querySelectorAll('img')){
  if(!i.complete||!i.naturalWidth||!seen(i))continue;const c=getComputedStyle(i),w=i.clientWidth,h=i.clientHeight;if(!w||!h||/cover|contain|none|scale-down/.test(c.objectFit))continue;
  const k=(w-parseFloat(c.paddingLeft)*2)/(h-parseFloat(c.paddingTop)*2)/(i.naturalWidth/i.naturalHeight);if(k>1.06||k<.94)bad.push('сплющена картинка '+(i.getAttribute('src')||'').split('/').slice(-2).join('/').slice(-34)+' ×'+k.toFixed(2)+' в '+name(i.parentElement));
 }
 for(const i of root.querySelectorAll('img'))if(i.complete&&!i.naturalWidth&&i.getAttribute('src')&&seen(i)&&!/^https?:/.test(i.getAttribute('src')))bad.push('нет картинки '+i.getAttribute('src').slice(-40));
 for(const v of root.querySelectorAll('svg')){if(!seen(v))continue;const q=v.getBoundingClientRect(),b=v.viewBox?.baseVal;if(b&&b.width&&b.height&&q.height>=12&&q.width/q.height<b.width/b.height*.6)bad.push('сплющен значок '+Math.round(q.width)+'×'+Math.round(q.height)+' в '+name(v.parentElement)+' < '+name(v.parentElement.parentElement))}
 const texts=[],walk=document.createTreeWalker(root,4);
 while(walk.nextNode()){
  const n=walk.currentNode,s=n.data.trim(),p=n.parentElement;if(!s||!p||p.closest('#planet')||/^(script|style|option|noscript)$/i.test(p.tagName)||p.closest('svg,[aria-hidden=true],.mapAtlas,.wheelDisc')||!seen(p))continue;
  const g=document.createRange();g.selectNodeContents(n);const rects=[...g.getClientRects()].filter(r=>r.width>1&&r.height>1);if(!rects.length)continue;
  const b=clip(p),r={left:Math.min(...rects.map(q=>q.left)),right:Math.max(...rects.map(q=>q.right)),top:Math.min(...rects.map(q=>q.top)),bottom:Math.max(...rects.map(q=>q.bottom))};
  const on=r.bottom>b.top+2&&r.top<b.bottom-2;let dots=false;for(let q=p,i=0;q&&i<4;q=q.parentElement,i++){const c=getComputedStyle(q);if(c.textOverflow==='ellipsis'||c.webkitLineClamp&&c.webkitLineClamp!=='none'){dots=true;if(q.scrollWidth>q.clientWidth+1&&p.closest('button')&&!p.closest('aside,.storyLine,.callname,header'))bad.push('на кнопке не помещается «'+s.slice(0,30)+'»')}}
  if(!b.x&&!dots&&on&&(r.right>b.right+1.5||r.left<b.left-1.5))bad.push('обрезан текст «'+s.slice(0,30)+'» в '+name(p));
  const box=p.closest('button,.stat,.rankWhere span');if(box&&!dots){const q=box.getBoundingClientRect();if(r.right>q.right+1||r.left<q.left-1||r.bottom>q.bottom+3||r.top<q.top-3)bad.push('текст вылез из '+name(box)+' «'+s.slice(0,30)+'»')}
  // Слово или число, разорванное посередине.
  for(const m of n.data.matchAll(/[\p{L}\p{N}\u00a0\u202f'’.]{2,}/gu)){const q=document.createRange();q.setStart(n,m.index);q.setEnd(n,m.index+m[0].length);const l=[...q.getClientRects()].filter(x=>x.width>1);if(l.length>1&&Math.abs(l[0].top-l[l.length-1].top)>4&&!/[-\u00ad]/.test(m[0]+(n.data[m.index-1]||''))){bad.push('разорвано слово «'+m[0].slice(0,24)+'» в '+name(p));break}}
  if(on&&!p.closest('.carousel,.vipStrip'))texts.push({r:rects.map(q=>({left:Math.max(q.left,b.left),right:Math.min(q.right,b.right),top:Math.max(q.top,b.top),bottom:Math.min(q.bottom,b.bottom),height:q.height})),s,p});
 }
 for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){const A=texts[i],B=texts[j];if(A.p.contains(B.p)&&B.p.closest('button,article')!==A.p.closest('button,article'))continue;
  if(A.r.some(a=>B.r.some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>4&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>Math.min(a.height,b.height)*.45))&&![A.p,B.p].some(e=>{for(let q=e;q&&q!==root;q=q.parentElement)if(/fixed|sticky/.test(getComputedStyle(q).position))return true}))bad.push('текст на тексте «'+A.s.slice(0,18)+'» / «'+B.s.slice(0,18)+'»')}
 const btns=[...root.querySelectorAll('button,summary,input:not([type=range])')].filter(b=>!b.disabled&&seen(b)&&!b.closest('.carousel,.vipStrip')&&b.textContent.trim()!=='i'&&!(()=>{for(let q=b;q&&q!==root;q=q.parentElement)if(getComputedStyle(q).position==='sticky')return true})()).map(b=>({b,r:b.getBoundingClientRect(),c:clip(b)})).filter(q=>q.r.bottom>q.c.top+4&&q.r.top<q.c.bottom-4);
 for(const q of btns){if(q.r.width<28||q.r.height<26)bad.push('мелкая кнопка '+name(q.b)+' '+Math.round(q.r.width)+'×'+Math.round(q.r.height)+' «'+q.b.textContent.trim().slice(0,16)+'»');if(!q.c.x&&(q.r.right>q.c.right+1.5||q.r.left<q.c.left-1.5))bad.push('кнопка за краем '+name(q.b)+' «'+q.b.textContent.trim().slice(0,20)+'»')}
 for(let i=0;i<btns.length;i++)for(let j=i+1;j<btns.length;j++){const a=btns[i],b=btns[j];if(a.b.contains(b.b)||b.b.contains(a.b))continue;const x=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),y=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);if(x>5&&y>5)bad.push('кнопки друг на друге '+name(a.b)+' / '+name(b.b)+' '+Math.round(x)+'×'+Math.round(y))}
 const c=document.querySelector('body>canvas');if(c){const q=c.getBoundingClientRect();if(Math.abs(q.width-W)>1||Math.abs(q.height-H)>1||Math.abs(c.width/c.height-W/H)>.03)bad.push('база не на весь экран '+Math.round(q.width)+'×'+Math.round(q.height)+' из '+W+'×'+H)}
 return [...new Set(bad)];
}
const browser=await pw[engine].launch(engine==='chromium'?{...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=swiftshader'].slice(0,process.env.OLD?0:5).concat(process.env.OLD?['--use-gl=swiftshader']:[])}:{});
console.log(tag,browser.version());
const found={},add=(k,d)=>{(found[k]??=new Set).add(d)},langs=(process.env.LANGS||'ru,uk,en').split(',');let failed=0;
const chosen=Object.entries(DEVICES).filter(([n])=>!process.env.DEVICES||process.env.DEVICES.split(',').includes(n));
for(const [index,[device,D]] of chosen.entries()){
 const lang=process.env.LANGS&&langs.length===1?langs[0]:langs[(index+(+process.env.TURN||0))%langs.length],I=insets[D.t],guest='dev'+Math.random().toString(36).slice(2,12)+'x',errors=[],began=Date.now();
 const context=await browser.newContext({viewport:{width:D.w,height:D.h},deviceScaleFactor:D.d,...(engine!=='firefox'&&!D.mouse?{isMobile:true,hasTouch:true}:{}),locale:lang});
 const page=await context.newPage();page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push('сбой: '+String(e.message||e).slice(0,160)));page.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|status of 4|NetworkError|Cross-Origin|downloadable font/.test(m.text()))errors.push('ошибка: '+m.text().slice(0,160))});
 await page.addInitScript(([g,l,i])=>{const real=window.fetch;window.fetch=(u,o)=>real.call(window,/workers\.dev\/v2/.test(String(u))?'/v2':u,o);try{localStorage.setItem('ab_guest',g);localStorage.setItem('ab_lesson','off');localStorage.setItem('ab_language',l);localStorage.setItem('ab_gfx',i.gfx)}catch{}
  const s=()=>{const r=document.documentElement;if(!r)return setTimeout(s,0);r.style.setProperty('--tg-safe-area-inset-top',i.top+'px');r.style.setProperty('--tg-content-safe-area-inset-top',i.content+'px');r.style.setProperty('--tg-safe-area-inset-bottom',i.bottom+'px')};s()},[guest,lang,{...I,gfx:process.env.GFX||'low'}]);
 const shot=n=>page.screenshot({path:path.join(OUT,tag+'__'+device+'__'+n+'.jpg'),type:'jpeg',quality:62}).catch(()=>{});
 // Плакат «Час удачи» выходит сам, через несколько секунд после входа. Снимаем его один раз и закрываем, иначе он прячет всё остальное.
 let lucky=false;const tidy=async()=>{if(await page.evaluate(()=>{const g=document.querySelector('#grand:not(.luckyHour)');g?.remove();return !!g}))await page.waitForTimeout(200);if(!await page.evaluate(()=>!!document.querySelector('.lhOk')))return;await page.waitForTimeout(900);if(!lucky){lucky=true;for(const x of await page.evaluate(audit,'#ops').catch(()=>[]))if(!/друг на друге/.test(x))add('час-удачи · '+x,device+'/'+lang);await shot('час-удачи')}await page.evaluate(()=>document.querySelector('.lhOk')?.click());await page.waitForTimeout(500)};
 const cmd=async(c,wait=260)=>{await tidy();await page.evaluate(c=>{const e=document.createElement('button');e.dataset.c=c;document.querySelector('#ops').append(e);e.click();e.remove()},c);await page.waitForTimeout(wait)};
 const look=async(n,scope='#sheet',picture=true)=>{await tidy();const l=await page.evaluate(audit,scope).catch(e=>['проверка упала '+String(e).slice(0,80)]);for(const x of l)add(n+' · '+x,device+'/'+lang);if(picture)await shot(n)};
 let poster=false;
 const boot=async()=>{const t=Date.now();await page.goto(HOME);await page.waitForSelector('#boot',{state:'detached',timeout:210000}).catch(async e=>{const m=await page.evaluate(()=>[document.querySelector('#boot p')?.textContent,document.querySelector('#boot em')?.textContent,window.importShim?'shim':'',!!document.querySelector('#ops'),document.documentElement.dataset.step,Math.round(performance.now())].join(' | ')).catch(()=>'?');throw Error('загрузка: '+m+' '+e.message)});console.log('  загрузка',Math.round((Date.now()-t)/1000)+' с');if(Date.now()-t>20000)console.log('  ДОЛГО',await page.evaluate(()=>document.documentElement.dataset.step+' сейчас '+Math.round(performance.now())));await page.waitForTimeout(1200);await page.waitForSelector('#grand',{timeout:poster?1500:9000}).catch(()=>{});if(await page.$('#grand')){poster=true;await page.evaluate(()=>document.querySelectorAll('dialog').forEach(d=>d.remove()));await page.waitForTimeout(700);{const l=await page.evaluate(audit,'#grand').catch(()=>[]);const n=await page.$('#grand.luckyHour')?'час-удачи':'плакат-рулетки';for(const x of l)add(n+' · '+x,device+'/'+lang);await shot(n)}}await page.evaluate(()=>document.querySelectorAll('dialog,#grand').forEach(d=>d.remove()))};
 try{
  await boot();await look('0-новичок','#ops');
  await rich(guest);await boot();if(!poster)add('плакат рулетки не показан',device+'/'+lang);await look('1-база','#ops');
  await page.evaluate(()=>document.querySelector('#nav').click());await page.waitForTimeout(1200);await look('2-меню','#ops');await cmd('close');
  const pages=['hq','voenkomat','barracks','bunker','warehouse','clan','research','intel','factory','hangar','hospital','pump:0','tank','kitchen:0','wind:0','army','bag','shop','tasks','profile','comrades','wheel','alliances','news','rank','login','vip','allies','look:hangar','look:mortar'];
  for(const w of pages){
   await cmd('close',120);await cmd('go '+w,350);if(!await page.evaluate(()=>!!document.querySelector('#sheet.open #windowTitle'))){continue}
   const tabs=await page.evaluate(()=>[...new Set([...document.querySelectorAll('#sheet [data-c^="tab "]')].map(e=>e.dataset.c))]);
   for(const t of tabs.length?tabs:[null]){
    if(t)await cmd(t);const n=w.replace(':','')+(t?'-'+t.slice(4).replace(/\W/g,''):'');
    await page.evaluate(()=>{document.querySelector('#sheet').scrollTop=0});await look(n);
    const more=await page.evaluate(()=>{const s=document.querySelector('#sheet'),d=s.scrollHeight-s.clientHeight;if(d<40)return false;s.scrollTop=Math.min(d,s.clientHeight*.85);return true});if(more){await page.waitForTimeout(120);await look(n+'-ниже','#sheet',['hq-army','intel-marches','vip','wheel','shop','research-research'].includes(n))}
   }
  }
  await cmd('go intel');await cmd('tab marches');for(const i of [0,1,2]){await page.evaluate(i=>document.querySelectorAll('.storyLine')[i]?.click(),i);await page.waitForTimeout(700);await page.evaluate(()=>document.querySelector('.story.open')?.scrollIntoView({block:'start'}));await look('отчёт-'+i)}
  await cmd('close');await cmd('go hammer',600);await look('стройка','#ops');await cmd('go walls',500);await look('стены','#ops');await cmd('close');
  await cmd('map',3500);await page.evaluate(()=>document.querySelectorAll('dialog,#grand').forEach(d=>d.remove()));await look('карта','#ops');
  if(process.env.WINTER){if(!await page.evaluate(()=>!!document.querySelector('#mapSanta')))add('нет кнопки «Найти Санту»',device+'/'+lang);else{await page.evaluate(()=>document.querySelector('#mapSanta').click());await page.waitForTimeout(4500);await look('город-трон','#ops');await page.waitForTimeout(9000);await look('город-полёт','#ops');await page.evaluate(()=>document.querySelector('#mapHome')?.click());await page.waitForTimeout(3000)}}
  const point=await page.evaluate(()=>document.querySelector('#atlas')?.dataset.center);
  const id=JSON.parse(JSON.stringify((await (async()=>{const s=await stores.get('g:'+guest).ctx.storage.get('base2');const r=await stores.get('region:base2').ctx.storage.sql.exec('SELECT id FROM sites WHERE tier=2 LIMIT 1').toArray();return r[0]?.id})())||null));
  await cmd('go places',600);await look('точки');
  if(id)for(const w of ['region:'+id,'region:attack:'+id,'region:scan:'+id]){await cmd('go '+w,500);await look('точка-'+(w.split(':')[1].length>8?'обзор':w.split(':')[1]))}
  await cmd('close');await cmd('map',800);if(process.env.WINTER){await page.waitForTimeout(1500);await look('снова-база','#ops')}await page.evaluate(()=>{const b=document.querySelector('[data-c^="grand"]');});
 }catch(e){failed++;add('НЕ ДОШЛО: '+String(e.message||e).split('\n')[0].slice(0,200),device+'/'+lang);await shot('сбой')}
 for(const e of new Set(errors))add(e,device+'/'+lang);
 console.log(device,lang,Math.round((Date.now()-began)/1000)+' с');await context.close();
}
await browser.close();server.close();
const list=Object.entries(found).map(([k,v])=>({k,n:v.size,d:[...v]})).sort((a,b)=>a.k.localeCompare(b.k));
fs.writeFileSync(path.join(OUT,tag+'.json'),JSON.stringify(list,null,1));for(const x of list)console.log('✗',x.k,'—',x.d.join(' '));
console.log('ИТОГО',tag,list.length,'замечаний, не дошло',failed);process.exit(process.env.STRICT&&list.length?1:0);
