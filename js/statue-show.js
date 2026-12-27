// Витрина «Ограниченная серия» по картинкам Куна (img/statue): зал нарисован, а три статуэтки в нём живые. Прокрутка пальцем, выбор и предпросмотр на своей базе. Покупка, расстановка и рюкзак — тоже здесь; деньги и номера считает сервер (server/statues.mjs).
// Загружается только вслед за js/statue.js, то есть только у тех, кому сервер прислал view.statue.
import {THREE as T,renderer,scene,view,keepPrograms} from './core.js';
import {bare} from './winter.js';
import {lang} from './i18n.js';
import {KINDS,figure,engrave,float,shimmer,sparkles,aim,spot,finish,refresh} from './statue.js';
const {sin,cos,PI,max,min,abs}=Math,tau=2*PI;
const i=['ru','uk','en'].indexOf(lang),L=(...a)=>a[i]||a[0];
const TXT={
 gold:[L('Золотой Грач','Золотий Грач','Golden Grach'),L('Единственный с бриллиантовой перчаткой','Єдиний з діамантовою рукавицею','The only one with a diamond glove')],
 silver:[L('Серебряный Грач','Срібний Грач','Silver Grach'),L('Холодный блеск полированного серебра','Холодний блиск полірованого срібла','The cold shine of polished silver')],
 bronze:[L('Бронзовый Грач','Бронзовий Грач','Bronze Grach'),L('Тёплая бронза, как у настоящих памятников','Тепла бронза, як у справжніх пам’ятників','Warm bronze, just like real monuments')]
};
const METAL={gold:L('Золото','Золото','Gold'),silver:L('Серебро','Срібло','Silver'),bronze:L('Бронза','Бронза','Bronze')};
const SERIES=L('Ограниченная серия','Обмежена серія','Limited edition'),CLOSE=L('Закрыть','Закрити','Close');
const W={
 buy:L('Купить','Купити','Buy'),sure:L('Точно купить?','Точно купити?','Buy for sure?'),look:L('На базе','На базі','Preview'),place:L('Поставить на базу','Поставити на базу','Place on base'),see:L('Показать на базе','Показати на базі','Show on base'),
 left:(n,of)=>L('Осталось '+n+' из '+of,'Залишилося '+n+' із '+of,n+' of '+of+' left'),out:L('Раскуплено','Розкуплено','Sold out'),poor:L('Не хватает жетонов','Не вистачає жетонів','Not enough tokens'),
 bag:n=>L('Ваш № '+n+' · в рюкзаке','Ваш № '+n+' · у рюкзаку','Your № '+n+' · in backpack'),base:n=>L('Ваш № '+n+' · стоит на базе','Ваш № '+n+' · стоїть на базі','Your № '+n+' · on your base'),
 yours:L('Ваш номер','Ваш номер','Your number'),of:n=>L('из '+n,'із '+n,'of '+n),inBag:L('Статуэтка в рюкзаке','Статуетка в рюкзаку','The statue is in your backpack'),
 tap:L('Нажмите на свободную клетку, чтобы переставить','Торкніться вільної клітинки, щоб переставити','Tap a free cell to move it'),put:L('Поставить','Поставити','Place'),cancel:L('Отмена','Скасувати','Cancel'),
 move:L('Переставить','Переставити','Move'),stow:L('В рюкзак','У рюкзак','To backpack'),hint:L('Подержите палец на статуэтке, чтобы переставить её или убрать в рюкзак','Потримайте палець на статуетці, щоб переставити її або прибрати в рюкзак','Press and hold the statue to move it or put it away'),
 deco:L('Украшение базы. На силу не влияет.','Прикраса бази. На силу не впливає.','Base decoration. Doesn’t affect power.'),random:L('Номер выпадает случайно и не повторяется','Номер випадає випадково й не повторюється','Your number is random and unique'),
 test:L('Проверка: видите только вы, номера пробные','Перевірка: бачите лише ви, номери пробні','Test: only you see this, numbers are trial'),
 fresh:L('Новинка','Новинка','New'),offer:L('Три статуэтки для вашей базы: золото, серебро и бронза. Всего по 150 штук, и у каждой свой номер.','Три статуетки для вашої бази: золото, срібло та бронза. Усього по 150 штук, і в кожної свій номер.','Three statues for your base: gold, silver and bronze. Only 150 of each, every one with its own number.'),watch:L('Смотреть','Дивитися','Take a look'),later:L('Позже','Пізніше','Later'),
 till:L('До конца продажи','До кінця продажу','Sale ends in'),ended:L('Продажа закончилась','Продаж завершено','The sale has ended'),units:[L('дн','дн','d'),L('ч','год','h'),L('мин','хв','min'),L('сек','с','sec')],
 full:L('Нужна одна свободная клетка на базе','Потрібна одна вільна клітинка на базі','You need one free cell on your base'),back:L('На клетке статуэтки построено здание. Она ждёт в рюкзаке','На клітинці статуетки збудовано будівлю. Вона чекає в рюкзаку','A building took the statue’s cell. The statue is in your backpack')
};
let kit=null,state=()=>null,hall=null,left={};
// Значок жетона собирается один раз на каждое место: иначе ценник перерисовывался бы каждую секунду.
const coins=new Map(),coin=(n,at)=>{const k=at+n;if(!coins.has(k))coins.set(k,kit.coin(n));return coins.get(k)};
const remain=()=>max(0,(shop()?.until||0)-kit.clock()),split=ms=>{const n=Math.floor(ms/1000);return [Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60]};
const mine=k=>state()?.statue?.mine?.[k],shop=()=>state()?.statue;

// ---------- зал ----------
// Картинка 941×1086: круг сцены посередине, боковые места в глубине. Ниже — где на ней что стоит.
const ART={w:941,h:1086,x:470.5,horizon:500,floor:1064,top:250},FOCUS=1422,DEPTH=18,EYE=5.65,GAIN={gold:[1,.72,.25],silver:[.55,.75,1],bronze:[1,.45,.2]};
const photo=new Image();photo.src=new URL('../img/statue/hall.webp',import.meta.url).href;
function glowMap(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64);
 f.addColorStop(0,'rgba(255,255,255,.95)');f.addColorStop(.35,'rgba(255,255,255,.4)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,128,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function beamMap(){
 const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d'),d=g.createImageData(64,256);
 for(let y=0;y<256;y++)for(let x=0;x<64;x++){const v=y/255,w=.12+.88*v,k=max(0,1-abs(x/31.5-1)/w),i=(y*64+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=255;d.data[i+3]=255*k*k*(1-v)**1.3*min(1,v*12)}
 g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function build(){
 const world=new T.Scene(),cam=new T.PerspectiveCamera(30,1,2,260),boxes=KINDS.map(figure);
 // Туман той же породы, что на базе: видеочип берёт уже собранные шейдеры.
 world.fog=new T.Fog(0,400,900);
 const c=document.createElement('canvas');c.width=c.height=8;const sky=world.background=new T.CanvasTexture(c);sky.colorSpace=T.SRGBColorSpace;sky.generateMipmaps=false;sky.minFilter=T.LinearFilter;
 const light=(map,geo)=>{const m=new T.Mesh(geo,bare(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})));m.raycast=()=>{};world.add(m);return m};
 const g=glowMap(),disc=new T.PlaneGeometry(1,1).rotateX(-PI/2),halos=boxes.map(b=>{const m=light(g,disc);m.material.color.setRGB(...GAIN[b.kind]);m.renderOrder=1;return m}),
  auras=boxes.map(b=>{const m=light(g,new T.PlaneGeometry(1,1));m.material.color.setRGB(...GAIN[b.kind]);m.renderOrder=0;return m});
 // Два луча качаются над сценой, в них плавает золотая пыль.
 const bm=beamMap(),beams=[-1,1].map(side=>{const m=light(bm,new T.PlaneGeometry(7,20).translate(0,-10,0));m.side=side;m.renderOrder=3;m.material.color.setRGB(.5,.42,.26);return m});
 for(const b of boxes)world.add(b);
 const N=46,dust=new T.InstancedMesh(new T.PlaneGeometry(1,1),bare(new T.MeshBasicMaterial({map:g,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})),N);
 dust.frustumCulled=false;dust.raycast=()=>{};dust.renderOrder=4;dust.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(dust);
 let r=5;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,seeds=Array.from({length:N},()=>[(rnd()-.5)*17,rnd()*13,(rnd()-.7)*12,.05+rnd()*.13,rnd()*tau,.12+rnd()*.3]);
 return {world,cam,boxes,halos,auras,beams,dust,seeds,sky,painted:'',spark:sparkles(world,KINDS.length),turn:0,goal:0,spin:0};
}
const rounds=named=>KINDS.map(k=>'<button data-k="'+k+'" aria-label="'+TXT[k][0]+'"><i class="'+k+'"></i>'+(named?'<span>'+METAL[k]+'</span><u class="cost"></u>':'')+'</button>').join('');
const wrap=a=>((a+PI)%tau+tau)%tau-PI;
// Зал рисуется один раз под размер экрана: сцена ложится ровно под статуэтки, края и верх продолжаются сами.
function paint(h,W,H,room){
 const key=[W,H,room.x,room.y,room.s,photo.complete].map(v=>+v?Math.round(v*100):v).join();if(h.painted===key)return;h.painted=key;
 const k=min(1.5,1400/max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.scale(k,k);g.fillStyle='#04070c';g.fillRect(0,0,W,H);
 if(photo.complete&&photo.naturalWidth){
  const {s}=room,x=room.x-ART.x*s,y=room.y-ART.floor*s,w=ART.w*s,b=ART.h*s,q=photo.naturalWidth/ART.w;
  if(y>0)g.drawImage(photo,0,0,ART.w*q,2,x,0,w,y+1);
  g.drawImage(photo,x,y,w,b);
  if(x>0){g.drawImage(photo,0,0,2,photo.naturalHeight,0,y,x+1,b);if(y>0)g.fillRect(0,0,x,0)}
  if(x+w<W)g.drawImage(photo,photo.naturalWidth-2,0,2,photo.naturalHeight,x+w-1,y,W-x-w+1,b);
  const fade=(x0,y0,x1,y1,rx,ry,rw,rh)=>{const f=g.createLinearGradient(x0,y0,x1,y1);f.addColorStop(0,'rgba(4,7,12,0)');f.addColorStop(1,'rgba(4,7,12,1)');g.fillStyle=f;g.fillRect(rx,ry,rw,rh)};
  fade(0,y+b-34*s,0,y+b,0,y+b-34*s,W,34*s+2);if(x>0){fade(x,0,0,0,0,0,x+1,H);fade(x+w,0,W,0,x+w-1,0,W-x-w+1,H)}
  if(y>0)fade(0,y+90*s,0,-40,0,0,W,y+90*s);
 }
 h.sky.dispose();h.sky.image=c;h.sky.needsUpdate=true;
}
const m4=new T.Matrix4(),at=new T.Vector3(),big=new T.Vector3(),flat=new T.Quaternion();
// Заставка: статуэтки по очереди падают в круги света, последней — золотая.
const LAND={bronze:.75,silver:1.3,gold:2};
function fallen(h,b,t){
 const land=h.fall.at+LAND[b.kind],r=(land-t)/.42;b.visible=r<1;if(r>0)return 21*(1-(1-min(1,r))**2);
 if(!h.fall.done.has(b.kind)){h.fall.done.add(b.kind);b.burst=land;h.fall.hit(b.kind)}
 const d=t-land;return d<.36?.42*sin(d/.36*PI)*(1-d/.36):0;
}
// Выбранная впереди на круге, две другие в глубине зала. room — где на экране стоит сцена и во сколько раз она меньше картинки.
function pose(h,t,W,H,room){
 const c=h.cam,f=FOCUS*room.s,horizon=room.y-(ART.floor-ART.horizon)*room.s;
 c.fov=2*Math.atan(H/2/f)*180/PI;c.aspect=W/H;c.setViewOffset(W,H,W/2-room.x,H/2-horizon,W,H);c.position.set(0,EYE,DEPTH);c.rotation.set(0,0,0);c.updateProjectionMatrix();c.updateMatrixWorld();
 const rich=document.documentElement.dataset.fx!=='low',shake=h.fall?h.boxes.reduce((n,b)=>n+(h.fall.done.has(b.kind)?max(0,.3-(t-b.burst))*(b.kind==='gold'?1.5:.7):0),0):0;
 if(shake){c.position.y+=sin(t*95)*shake;c.position.x+=sin(t*71)*shake*.6;c.updateMatrixWorld()}
 h.boxes.forEach((b,k)=>{
  const a=k*tau/3+h.turn,back=(1-cos(a))/1.5,near=max(0,1-back),edge=min(1,back);
  b.position.set(sin(a)*7.7,h.fall?fallen(h,b,t):0,-15.2*back);
  b.rotation.y=wrap(h.spin)*near**3+(-sin(a)*.12+sin(t*.55+k*2)*.16)*edge;
  float(b,t);b.updateMatrixWorld();
  const f=t-b.burst,flash=f>=0&&f<1.1?(1-f/1.1)**2:0,p=h.halos[k],u=h.auras[k];
  const lit=h.fall&&!h.fall.done.has(b.kind)?.15:1;p.position.set(b.position.x,.03,b.position.z);p.scale.set(11+flash*9,1,8+flash*7);p.material.opacity=(.3+.12*sin(t*1.7+k)+flash*.6)*lit;
  u.position.set(b.position.x,5.4,b.position.z-3);u.scale.setScalar(12+flash*8);u.material.opacity=(.1+.16*near+flash*.42)*lit;
 });
 for(const b of h.beams){b.visible=rich;b.position.set(b.side*4.6,13.6,-3);b.rotation.z=b.side*-.34+sin(t*.5+b.side)*.2;b.material.opacity=.38+.14*sin(t*.8+b.side*2)}
 h.dust.visible=rich;if(rich){h.seeds.forEach(([x,y,z,s,p,v],i)=>{const k=s*(.35+.65*abs(sin(t*v*3+p)));h.dust.setMatrixAt(i,m4.compose(at.set(x+sin(t*v+p)*.7,(y+t*v)%13,z),flat,big.setScalar(k)))});h.dust.instanceMatrix.needsUpdate=true}
}

// ---------- окно ----------
// intro — заставка «Новинка»: тот же зал, а вместо цен приглашение. «Смотреть» открывает витрину на месте.
function show(kind='gold',intro=false){
 if(document.querySelector('#grand')||kit.busy()||!shop()||shop().over)return;
 let h;try{h=hall??=build()}catch(e){console.warn('витрина',e);return}
 let pick=max(0,KINDS.indexOf(kind)),alive=true,last=0,start=0,drag=null;
 h.goal=h.turn=-pick*tau/3;h.spin=.25;for(const b of h.boxes)b.burst=-9;
 const el=document.createElement('div');el.id='grand';el.className='series backable'+(intro?' intro':'');el.setAttribute('role','dialog');el.setAttribute('aria-label',SERIES);
 const line='<svg class="wing" viewBox="0 0 60 22" aria-hidden="true"><path d="M0 0h60l-10 9H12zM16 13h32l-9 8H26z"/></svg>';
 el.innerHTML='<div class="sign"><i class="crest"></i><h2>'+line+'<span>'+L('МАЙОР ГРАЧ','МАЙОР ГРАЧ','MAJOR GRACH')+'</span>'+line+'</h2><small>'+SERIES+'</small><div class="clock" role="timer"><i>'+W.till+'</i>'+W.units.map(u=>'<span><b>00</b><em>'+u+'</em></span>').join('')+'</div></div><button class="quit" aria-label="'+CLOSE+'">✕</button><div class="stage"></div><div class="info"><b></b><p></p><div class="metals">'+rounds(true)+'</div><strong class="stock"></strong><div class="deal"><button class="try"><span>'+W.look+'</span></button><button class="go"><span></span></button></div><em></em>'+(intro?'<div class="hello"><strong>'+W.fresh+'</strong><p>'+W.offer+'</p><div class="deal"><button class="try later"><span>'+W.later+'</span></button><button class="go watch"><span>'+W.watch+'</span></button></div></div>':'')+'</div>';
 kit.root.append(el);document.body.classList.add('showroom');kit.panelOpen(true);kit.sound('open');
 let room=null;
 const measure=()=>{
  // Размеры без учёта анимаций: заставка в этот миг ещё выезжает.
  const box=q=>{const e=el.querySelector(q);return {left:e.offsetLeft,top:e.offsetTop,bottom:e.offsetTop+e.offsetHeight}},a=box('.sign'),b=box('.info'),side=innerWidth>innerHeight*1.25,k=view.w/innerWidth,H=innerHeight;
  // Фигура с жетоном занимает на картинке от ART.top до ART.floor.
  const tall=ART.floor-ART.top,w=side?b.left:innerWidth,free=side?H-30:b.top-a.bottom-6;
  room={x:w/2*k,y:(side?H-14:b.top-4)*k,s:max(.2,min(w/ART.w*1.06,free/tall))*k};paint(h,view.w,view.h,room);
 };
 if(!photo.complete)photo.addEventListener('load',()=>{if(alive)measure()},{once:true});
 let sure=0,wait=false,sureTimer;
 const label=()=>{
  const k=KINDS[pick],w=shop();if(!w)return;const own=mine(k),n=left[k],go=el.querySelector('.go:not(.watch)'),price=w.price[k];
  el.dataset.metal=k;el.querySelector('.info>b').textContent=TXT[k][0];el.querySelector('.info>p').textContent=TXT[k][1];
  for(const b of el.querySelectorAll('.metals button')){const q=b.dataset.k,html=mine(q)?'№ '+mine(q).no:coin(w.price[q],q);b.setAttribute('aria-pressed',q===k);const c=b.querySelector('.cost');if(c.dataset.v!==html){c.dataset.v=html;c.innerHTML=html}}
  el.querySelector('.stock').textContent=own?(own.x==null?W.bag(own.no):W.base(own.no)):n===0?W.out:n==null?W.random:W.left(n,w.size);
  const html=own?(own.x==null?W.place:W.see):n===0?W.out:sure===k?W.sure+' '+coin(price,'go'):W.buy+' '+coin(price,'go');
  if(go.dataset.v!==html){go.dataset.v=html;go.firstChild.innerHTML=html}go.disabled=wait||!own&&n===0;go.classList.toggle('sure',!own&&sure===k);
  el.querySelector('.try:not(.later)').hidden=!!own;el.querySelector('.info>em').textContent=w.test?W.test:own?W.deco:W.random;
 };
 for(const b of h.boxes)engrave(b,mine(b.kind)?.no);
 const calm=()=>{sure=0;clearTimeout(sureTimer)};
 const choose=n=>{const to=(n+KINDS.length)%KINDS.length;if(to===pick){h.boxes[pick].burst=start;return}
  calm();h.goal=h.turn+wrap(-to*tau/3-h.turn);pick=to;h.spin=.6;h.boxes[pick].burst=start+.3;kit.sound('confirmation');kit.pulse?.('light');label();measure()};
 label();measure();addEventListener('resize',measure);
 const close=()=>{if(!alive)return;alive=false;removeEventListener('resize',measure);clearInterval(tick);clearInterval(beat);calm();h.fall=null;for(const b of h.boxes)b.visible=true;el.remove();document.body.classList.remove('showroom');kit.panelOpen(false)};
 el.back=close;el.querySelector('.quit').onclick=close;
 el.querySelector('.metals').onclick=e=>{const b=e.target.closest('button');if(b)choose(KINDS.indexOf(b.dataset.k))};
 const again=()=>{if(alive){label();measure()}},tick=setInterval(()=>{if(!shop())close();else if(!wait)label()},1000);

 // Отсчёт до конца продажи: цифра перекидывается, когда меняется. Время кончилось — витрина закрывается сама.
 const cells=[...el.querySelectorAll('.clock b')],soft=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const count=()=>{const ms=remain();if(!ms){close();kit.toast(W.ended,5000);kit.send({op:'statue',act:'look'});return}
  el.querySelector('.clock').classList.toggle('hot',ms<86400000);
  split(ms).forEach((n,i)=>{const v=String(n).padStart(2,'0'),c=cells[i];if(c.textContent===v)return;const was=c.textContent;c.textContent=v;if(!soft&&was!=='00')c.animate([{transform:'translateY(-55%) rotateX(70deg)',opacity:0},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,1.3,.4,1)'})})};
 const beat=setInterval(count,250);
 if(intro){
  h.fall={at:1,done:new Set(),hit(k){kit.sound(k==='gold'?'win':'build');kit.pulse?.(k==='gold'?'heavy':'medium');el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit')}};
  el.querySelector('.later').onclick=close;
  el.querySelector('.watch').onclick=()=>{h.fall=null;for(const b of h.boxes)b.visible=true;el.classList.remove('intro','hit');el.querySelector('.hello').remove();h.boxes[pick].burst=start;kit.sound('open');label()};
 }
 count();
 const stock=()=>{const v=shop()?.left;if(v)left=v};
 kit.send({op:'statue',act:'look'}).then(()=>{stock();again()});
 el.querySelector('.try:not(.later)').onclick=()=>{const k=KINDS[pick];close();if(!demo(k))kit.toast(W.full)};
 el.querySelector('.go:not(.watch)').onclick=async()=>{
  const k=KINDS[pick],own=mine(k);if(wait)return;
  if(own){close();if(own.x==null)arrange(k);else dispatchEvent(new CustomEvent('look-at',{detail:{x:own.x*5-1.5,z:own.z*5-1.5}}));return}
  if(state().tokens<shop().price[k]){kit.sound('error');kit.toast(W.poor);close();kit.shop();return}
  // Второе нажатие подтверждает: жетоны не уйдут случайно.
  if(sure!==k){sure=k;clearTimeout(sureTimer);sureTimer=setTimeout(()=>{calm();again()},4000);kit.sound('tick');label();return}
  calm();wait=true;label();const ok=await kit.send({op:'statue',act:'buy',id:k});wait=false;stock();
  if(!alive)return;if(!ok||!mine(k)){kit.send({op:'statue',act:'look'}).then(()=>{stock();again()});again();return}
  again();engrave(h.boxes[pick],mine(k).no);reveal(k);
 };
 // Номер крутится и замирает: золотой дождь, вспышка, кнопка «Поставить на базу» уже ждёт.
 function reveal(k){
  const no=mine(k).no,box=document.createElement('div');box.className='reveal';box.innerHTML='<small>'+W.yours+'</small><b>№ <span></span></b><em>'+W.of(shop().size)+'</em><p>'+W.inBag+'</p>';el.append(box);
  const n=box.querySelector('span'),calmly=matchMedia('(prefers-reduced-motion: reduce)').matches;let step=0;kit.sound('token');
  const spin=()=>{if(!box.isConnected)return;if(calmly||++step>22){n.textContent=no;box.classList.add('done');h.boxes[pick].burst=start;kit.sound('win');kit.pulse?.('heavy');
    if(document.documentElement.dataset.fx!=='low'&&!calmly)box.insertAdjacentHTML('beforeend',Array.from({length:34},(_,i)=>{const a=i*2.4,r=26+i*37%46;return '<i style="--x:'+(cos(a)*r).toFixed(1)+'vw;--y:'+(sin(a)*r*.8).toFixed(1)+'vw;--d:'+(i%7*.03).toFixed(2)+'s"></i>'}).join(''));
    setTimeout(()=>box.classList.add('leave'),2600);setTimeout(()=>box.remove(),3000);return}
   n.textContent=1+Math.floor(Math.random()*shop().size);if(step%3===0)kit.sound('tick');setTimeout(spin,45+step*step*.42)};
  box.onclick=()=>{if(box.classList.contains('done'))box.remove()};spin();
 }
 // Сцена едет за пальцем и сама останавливается на ближайшей. Нажатие на соседнюю — выбрать её, на переднюю — вспышка.
 const stage=el.querySelector('.stage'),step=()=>innerWidth*.62;
 stage.onpointerdown=e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,from:h.turn,far:0,v:0,last:e.clientX,at:e.timeStamp};try{stage.setPointerCapture(e.pointerId)}catch{}};
 stage.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,dt=max(1,e.timeStamp-drag.at);drag.v=drag.v*.6+(e.clientX-drag.last)/dt*.4;drag.last=e.clientX;drag.at=e.timeStamp;drag.far=max(drag.far,abs(d));h.turn=h.goal=drag.from+max(-1.15,min(1.15,d/step()))*tau/3};
 const drop=e=>{if(!drag||e.pointerId!==drag.id)return;const {x,far,v,from}=drag,d=e.clientX-x;drag=null;
  if(e.type==='pointercancel'||far<9){h.goal=h.turn+wrap(-pick*tau/3-h.turn);if(e.type==='pointercancel')return;
   const p=(e.clientX-(room.x*innerWidth/view.w))/innerWidth;choose(abs(p)<.2?pick:pick+(p>0?1:-1));return}
  const go=abs(d)>step()*.28||abs(v)>.35&&abs(d)>18?(d>0?-1:1):0;if(go)choose(pick+go);else h.goal=h.turn+wrap(-pick*tau/3-h.turn)};
 stage.onpointerup=drop;stage.onpointercancel=drop;
 const frame=ms=>{
  if(!alive)return;if(!el.isConnected){close();return}requestAnimationFrame(frame);
  if(document.hidden)return;
  if(ms-last<(document.documentElement.dataset.fx==='low'?30:10.5))return;
  const dt=min(.05,(ms-last)/1000);last=ms;start+=dt;
  if(!drag){h.turn+=(h.goal-h.turn)*(1-Math.exp(-dt*6.5));if(abs(h.goal-h.turn)<.001)h.turn=h.goal=wrap(h.goal);h.spin-=dt*.4}
  pose(h,start,view.w,view.h,room);shimmer(start,h.boxes[pick].burst);h.spark(h.boxes,start,h.cam);
  renderer.render(h.world,h.cam);
 };
 start=1;if(!intro)h.boxes[pick].burst=1.2;
 requestAnimationFrame(ms=>{last=ms;frame(ms+16);keepPrograms()});
}

// ---------- полоска внизу: предпросмотр, расстановка, меню статуэтки ----------
function strip(kind,small,note,buttons,back){
 let bar=document.querySelector('#tryStatue');if(!bar){bar=document.createElement('div');bar.id='tryStatue';bar.className='backable';kit.root.append(bar)}
 bar.dataset.k=kind;bar.innerHTML='<small>'+small+'</small><b>'+TXT[kind][0]+'</b>'+(note?'<span>'+note+'</span>':'')+'<div class="metals">'+buttons+'</div>';
 bar.back=back;document.body.classList.add('trying');return bar;
}
const hide=()=>{document.querySelector('#tryStatue')?.remove();document.body.classList.remove('trying')};
const key=(cls,text)=>'<button class="'+cls+'">'+text+'</button>';
function demo(kind){
 if(!aim(kind,true,hide)){hide();return false}
 const bar=strip(kind,L('Предпросмотр. Видите только вы','Попередній перегляд. Бачите лише ви','Preview. Only you can see it'),W.tap,rounds(false)+key('done',L('Готово','Готово','Done')),()=>{const k=bar.dataset.k;finish();setTimeout(show,60,k)});
 bar.querySelectorAll('[data-k]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===kind);b.onclick=()=>{if(b.dataset.k!==kind)demo(b.dataset.k)}});
 bar.querySelector('.done').onclick=bar.back;kit.sound('confirmation');return true;
}
function arrange(kind){
 if(!mine(kind)||!aim(kind,false,hide)){hide();if(mine(kind))kit.toast(W.full);return}
 const bar=strip(kind,'№ '+mine(kind).no+' '+W.of(shop().size),W.tap,key('no',W.cancel)+key('done',W.put),()=>finish());
 bar.querySelector('.no').onclick=()=>finish();let wait=false;
 bar.querySelector('.done').onclick=async()=>{
  const c=spot();if(wait||!c)return;wait=true;bar.querySelectorAll('button').forEach(b=>b.disabled=true);
  const p=mine(kind),ok=p?.x===c[0]&&p?.z===c[1]||await kit.send({op:'statue',act:'put',id:kind,x:c[0],z:c[1]});
  wait=false;if(!ok){bar.querySelectorAll('button').forEach(b=>b.disabled=false);return}
  finish();let told;try{told=localStorage.getItem('ab_statue_hint');localStorage.setItem('ab_statue_hint','1')}catch{}if(!told)kit.toast(W.hint,6000);
 };
 kit.sound('confirmation');
}
function menu(kind){
 const p=mine(kind);if(!p||kit.busy())return;kit.sound('open');
 const bar=strip(kind,'№ '+p.no+' '+W.of(shop().size),'',key('no',W.stow)+key('done',W.move)+'<button class="shut" aria-label="'+CLOSE+'">✕</button>',hide);
 bar.querySelector('.shut').onclick=hide;bar.querySelector('.done').onclick=()=>arrange(kind);
 bar.querySelector('.no').onclick=async e=>{e.currentTarget.disabled=true;kit.stowed=kind;if(await kit.send({op:'statue',act:'stow',id:kind})){hide();kit.stowed=kind;refresh();kit.toast(W.inBag)}else{kit.stowed=null;hide()}};
}
const thumb=k=>'<img alt="" src="img/statue/'+k+'.webp">';

// ---------- афиша на экране базы ----------
export function open(k,get){
 kit=k;state=get;kit.words=W;kit.menu=menu;
 // Рюкзак: купленные, но не поставленные.
 scene.userData.bagMore=()=>KINDS.filter(k=>mine(k)&&mine(k).x==null).map(k=>({id:'statue:'+k,slot:thumb(k)+'<small>'+METAL[k]+'</small><b>№ '+mine(k).no+'</b>',card:'<article class="bagUse alloy"><div>'+thumb(k)+'<section><b>'+TXT[k][0]+' № '+mine(k).no+'</b><span>'+W.of(shop().size)+'. '+W.deco+'</span></section></div><button class="brass" data-statue="'+k+'">'+W.place+'</button></article>'}));
 kit.root.addEventListener('click',e=>{const b=e.target.closest?.('[data-statue]');if(!b)return;e.stopPropagation();kit.go('');arrange(b.dataset.statue)},true);
 const b=document.createElement('button');b.id='seriesKey';b.setAttribute('aria-label',SERIES);b.innerHTML='<i></i><small>'+L('Лимит','Ліміт','Limited')+'</small><u></u>';b.onclick=()=>show();
 kit.root.querySelector('#comrades').after(b);
 const tag=b.querySelector('u');
 const seen=()=>{b.hidden=!shop()||!!shop().over||!remain();if(b.hidden)return;const [d,hh,m,sec]=split(remain()),two=n=>String(n).padStart(2,'0'),v=d?d+' '+W.units[0]:two(hh)+':'+two(m)+':'+two(sec);if(tag.textContent!==v)tag.textContent=v;tag.classList.toggle('hot',!d)};seen();setInterval(seen,1000);
 // Заставка: один раз каждому игроку, когда экран свободен от окон, обучения и других баннеров. На пробе владелец видит её при каждом входе.
 let quiet=0;const greet=setInterval(()=>{
  const w=shop();if(!w||w.over||!remain())return;const key='ab_series_'+w.until+'_'+state().pid;
  try{if(!w.test&&localStorage.getItem(key)||localStorage.getItem('ab_lesson')==='off'){clearInterval(greet);return}}catch{clearInterval(greet);return}
  if(!hall||!photo.complete||state().sites.hq.l<2||!kit.calm()){quiet=0;return}
  if(++quiet<4)return;clearInterval(greet);try{localStorage.setItem(key,'1')}catch{}show('gold',true);
 },1000);
 // Зал собирается заранее, пока идёт загрузка: витрина потом открывается без рывка.
 try{hall=build();renderer.compile(hall.world,hall.cam)}catch(e){hall=null;console.warn('витрина',e)}
}
const css=document.createElement('style');css.textContent=`
#ops #seriesKey{position:fixed;z-index:5;right:6px;bottom:calc(max(10px,var(--inset-bottom)) + 90px);width:84px;height:84px;min-height:0;margin:0;padding:0;border:0;border-image:none;background:none;box-shadow:none;filter:drop-shadow(0 2px 4px #000a)}
#ops:has(#fortune:not([hidden])) #seriesKey{bottom:calc(max(10px,var(--inset-bottom)) + 180px)}
#ops #seriesKey[hidden],.regionMode #ops #seriesKey,.visiting #ops #seriesKey,.editing #ops #seriesKey,#ops:has(#strip:not([hidden])) #seriesKey,.trying #ops :is(#seriesKey,#comrades,#fortune,nav,#planet,aside),.trying #ctrl #build{display:none}
#ops #seriesKey i{position:absolute;inset:0;background:url(img/statue/key.webp) center/100% 100% no-repeat}
#ops #seriesKey::before{content:"";position:absolute;z-index:1;inset:5%;border-radius:17%;background:linear-gradient(115deg,transparent 40%,#fff3c799 50%,transparent 60%) 130% 0/260% 100% no-repeat;animation:poster 4.5s ease-in-out infinite;pointer-events:none}
#ops #seriesKey::after{content:"";position:absolute;z-index:1;left:24%;top:4%;width:26%;height:26%;background:radial-gradient(circle,#fff 0 6%,#ffe79a 12%,transparent 60%),conic-gradient(from -4deg,#fff 8deg,transparent 0 90deg,#fff 0 98deg,transparent 0 180deg,#fff 0 188deg,transparent 0 270deg,#fff 0 278deg,transparent 0);-webkit-mask:radial-gradient(circle,#000,transparent 70%);mask:radial-gradient(circle,#000,transparent 70%);animation:posterStar 4.5s ease-in-out infinite;pointer-events:none}
#ops #seriesKey small{position:absolute;z-index:2;left:8%;right:8%;bottom:7%;height:15%;display:grid;place-items:center;font:italic 900 12.500px/1 system-ui;letter-spacing:-.02em;color:#2a1a04;text-shadow:0 1px 0 #ffeeb0}
#ops:has(#sheet.open) #seriesKey::after{animation:none;opacity:0}#ops:has(#sheet.open) #seriesKey::before,[data-fx=low] #ops #seriesKey::before{animation:none}[data-fx=low] #ops #seriesKey::after{display:none}
@keyframes poster{0%,55%{background-position:130% 0}90%,100%{background-position:-60% 0}}@keyframes posterStar{0%,70%,100%{opacity:0;transform:scale(.3) rotate(0)}82%{opacity:1;transform:scale(1.15) rotate(50deg)}94%{opacity:0;transform:scale(.4) rotate(95deg)}}
body.showroom #ops>:not(#grand),body.showroom #ctrl,body.showroom #hint,body.showroom #label{visibility:hidden!important}
#ops #grand.series{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:0;padding:calc(max(12px,var(--inset-top)) + 4px) 14px calc(max(14px,var(--inset-bottom)) + 4px);background:none;-webkit-backdrop-filter:none;backdrop-filter:none;user-select:none;-webkit-user-select:none;animation:fadeHall .35s ease-out both}
@keyframes fadeHall{from{opacity:0}}
#ops #grand.series>*{position:relative}
#ops #grand.series .stage{position:absolute;inset:0;touch-action:none}
#ops #grand.series .sign{pointer-events:none;z-index:1;display:grid;justify-items:center;gap:2px;margin-top:6px;padding:0 48px}
#ops #grand.series .crest{width:min(56vw,250px);height:26px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 250 26'%3E%3Cpath d='M0 13h84l12 7M250 13h-84l-12 7' fill='none' stroke='%23c8963f' stroke-width='1.6'/%3E%3Cg stroke='%23ffe2a0' stroke-width='2' stroke-linecap='round'%3E%3Cpath id='a' d='M125 2v22M121.500 4.500l3.500 3.500 3.500-3.500M121.500 21.500l3.500-3.500 3.500 3.500'/%3E%3Cuse href='%23a' transform='rotate(60 125 13)'/%3E%3Cuse href='%23a' transform='rotate(120 125 13)'/%3E%3C/g%3E%3C/svg%3E") center/contain no-repeat}
#ops #grand.series h2{display:flex;align-items:center;gap:8px;margin:0;font:900 clamp(23px,7.600vw,40px)/1.05 system-ui;letter-spacing:.01em;white-space:nowrap;color:#f6e7bf;text-shadow:none;animation:none}
#ops #grand.series h2 span{padding:.14em .06em 0;color:transparent;background:linear-gradient(100deg,transparent 42%,#fff 50%,transparent 58%) 160% 0/300% 100% no-repeat,linear-gradient(#fffaf0 20%,#ecd9a8 62%,#c79f55);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 2px 1px #000c);animation:signShine 5s ease-in-out infinite}
@keyframes signShine{0%,45%{background-position:160% 0,0 0}85%,100%{background-position:-60% 0,0 0}}
#ops #grand.series .wing{width:clamp(26px,8vw,44px);fill:#c8963f;filter:drop-shadow(0 1px 1px #000)}#ops #grand.series .wing:last-child{transform:scaleX(-1)}
#ops #grand.series .sign small{font:italic 600 clamp(14px,4.200vw,20px)/1.2 system-ui;color:#f0c469;text-shadow:0 1px 2px #000}
#ops #seriesKey u{position:absolute;z-index:2;left:50%;top:-9px;transform:translateX(-50%);padding:2px 7px;border-radius:9px;white-space:nowrap;text-decoration:none;font:800 11px/1.15 system-ui;font-variant-numeric:tabular-nums;color:#ffe9b5;background:#0d1522;box-shadow:0 0 0 1.500px #e2a63c}#ops #seriesKey u.hot{color:#fff;background:#b3261e;box-shadow:0 0 0 1.500px #ffb4a4}
#ops #grand.series .clock{display:flex;align-items:center;gap:5px;margin-top:5px;perspective:240px}
#ops #grand.series .clock i{font:650 12px/1.15 system-ui;color:#9fdcf2;max-width:74px;text-align:right;margin-right:3px}
#ops #grand.series .clock span{position:relative;display:grid;justify-items:center;min-width:38px;padding:4px 3px 3px;border-radius:7px;background:linear-gradient(#26344c 49%,#0a101a 50%,#182338);box-shadow:0 0 0 1.500px #c8963f,0 3px 9px #000a;overflow:hidden}
#ops #grand.series .clock b{font:850 20px/1 system-ui;font-variant-numeric:tabular-nums;color:#ffe9b5;text-shadow:0 0 9px #ffb94788}
#ops #grand.series .clock em{display:block;font:650 9.500px/1.1 system-ui;color:#b9c6d8}
#ops #grand.series .clock.hot span{background:linear-gradient(#7c1f1a 49%,#3a0c0a 50%,#611712);box-shadow:0 0 0 1.500px #ff9a83,0 0 14px #ff3b2a88}
#ops #grand.series.intro .info>*{visibility:hidden}
#ops #grand.series .hello{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:11px;padding:16px 20px;text-align:center}
#ops #grand.series.intro .info>.hello{visibility:visible}
#ops #grand.series .hello strong{padding:5px 20px 6px;font:italic 900 19px/1 system-ui;letter-spacing:.04em;text-transform:uppercase;color:#2a1a04;background:linear-gradient(#fff0b8,#f3b13c);clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%)}
#ops #grand.series .hello p{font-size:15.500px;line-height:1.35;color:#e6edf6;text-wrap:balance}
#ops #grand.series.intro::before{content:"";position:absolute;inset:0;background:#02040a;pointer-events:none;animation:hallLights 2.300s linear both}
@keyframes hallLights{0%{opacity:.93}31%{opacity:.88}34%{opacity:.5}42%{opacity:.8}55%{opacity:.76}58%{opacity:.34}66%{opacity:.62}85%{opacity:.58}88%,100%{opacity:0}}
#ops #grand.series.intro .sign{animation:signSlam .5s cubic-bezier(.2,1.5,.4,1) 2.050s both}@keyframes signSlam{from{opacity:0;transform:scale(1.7)}}
#ops #grand.series.intro .info{animation:infoRise .55s cubic-bezier(.2,1.2,.4,1) 2.350s both}@keyframes infoRise{from{opacity:0;transform:translateY(60px)}}
#ops #grand.series.hit::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 58%,#fff3cfaa,#ffcf6b33 40%,transparent 70%);animation:hitFlash .45s ease-out both}@keyframes hitFlash{to{opacity:0}}
#ops #grand.series .quit{position:absolute;z-index:3;right:10px;top:max(10px,var(--inset-top));width:42px;height:42px;min-width:0;min-height:0;padding:0;border:0;border-image:none;background:linear-gradient(#ffe2a0,#a8782d);color:#fbeecb;font:700 18px/1 system-ui;box-shadow:none;text-shadow:none;clip-path:polygon(28% 0,72% 0,100% 28%,100% 72%,72% 100%,28% 100%,0 72%,0 28%)}
#ops #grand.series .quit::before{content:"";position:absolute;z-index:-1;inset:1.500px;background:#0d1522;clip-path:inherit}
#ops #grand.series .quit{isolation:isolate}
#ops #grand.series .info{--cut:18px;isolation:isolate;z-index:1;width:min(100%,430px);box-sizing:border-box;display:grid;justify-items:center;gap:7px;padding:13px 18px 12px;background:linear-gradient(90deg,#8a6326,#ffe2a0 50%,#8a6326);clip-path:polygon(var(--cut) 0,calc(100% - var(--cut)) 0,100% var(--cut),100% calc(100% - var(--cut)),calc(100% - var(--cut)) 100%,var(--cut) 100%,0 calc(100% - var(--cut)),0 var(--cut))}
#ops #grand.series .info::before{content:"";position:absolute;z-index:-1;inset:1.500px;background:radial-gradient(ellipse at 50% 0,#22304a,#101827 55%,#0a101b);clip-path:inherit}
#ops #grand.series .info b{font:850 22px/1.1 system-ui;color:#ffe9b5;text-shadow:0 1px 2px #000}
#ops #grand.series[data-metal=silver] .info b{color:#f1f5fa}#ops #grand.series[data-metal=bronze] .info b{color:#f7b98b}
#ops #grand.series p{font-size:14.500px;color:#c9d3e2;min-height:1.2em;max-width:none}
#ops #grand.series em{font:500 12.500px/1.2 system-ui;color:#93a0b3}
#ops :is(#grand.series,#tryStatue) .metals{display:flex;align-items:start;justify-content:center;gap:14px}
#ops #tryStatue .metals{align-items:center}
#ops #grand.series .metals{width:100%;justify-content:space-evenly;gap:0}
#ops :is(#grand.series,#tryStatue) .metals [data-k]{position:relative;min-width:44px;min-height:0;display:grid;justify-items:center;gap:5px;padding:4px;border:0;border-image:none;background:none;box-shadow:none;color:#c9d3e2;font:600 13.500px/1.1 system-ui;text-shadow:none}
#ops #grand.series .metals [data-k]{width:33%;min-width:0;white-space:nowrap}
#ops .metals i{width:36px;height:36px;border-radius:50%;box-shadow:inset 0 0 0 2px #0004,inset 0 -4px 6px #0006,inset 0 2px 3px #fff9,0 0 0 3px #0a101b;transition:box-shadow .25s,transform .25s}
#ops :is(#grand.series,#tryStatue) .metals [aria-pressed=true] i{transform:scale(1.06);box-shadow:inset 0 0 0 2px #0004,inset 0 -4px 6px #0006,inset 0 2px 3px #fff9,0 0 0 4px #0a101b,0 0 0 6.500px #8deaff,0 0 16px 6px #38c9ff88}
#ops #grand.series .metals [aria-pressed=true]{color:#fff}
#ops .metals i.gold{background:radial-gradient(circle at 34% 28%,#fff3b8,#f0b830 42%,#a96c0b)}#ops .metals i.silver{background:radial-gradient(circle at 34% 28%,#fff,#b9c3d0 45%,#69788c)}#ops .metals i.bronze{background:radial-gradient(circle at 34% 28%,#ffd3aa,#bd6f37 45%,#673212)}
#ops #grand.series .go,#ops #tryStatue .done{position:relative;overflow:hidden;border:0;border-image:none;background:linear-gradient(#fff0b8,#ffce5c 40%,#d5932a);color:#2a1a04;font:850 17px/1.1 system-ui;text-shadow:0 1px 0 #fff3;box-shadow:inset 0 0 0 1.500px #fff1b8,inset 0 -3px 0 #a86c18;clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)}
#ops #grand.series .stock{font:650 13px/1.25 system-ui;color:#9fdcf2;min-height:1.25em}
#ops #grand.series .cost{display:flex;align-items:center;gap:3px;text-decoration:none;font:800 13px/1 system-ui;color:#ffd978;min-height:18px}#ops #grand.series .cost :is(svg,img){display:block;width:17px;height:17px}#ops #grand.series .cost b{font:inherit;color:inherit;text-shadow:none}
#ops #grand.series .deal{display:flex;gap:9px;width:100%;justify-content:center}
#ops #grand.series .go{flex:1 1 60%;min-width:0;max-width:340px;min-height:50px}#ops #grand.series .go span{display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}#ops #grand.series .go :is(svg,img){display:block;width:24px;height:24px}#ops #grand.series .go b{font:inherit;color:inherit;text-shadow:none}
#ops #grand.series .go.sure{background:linear-gradient(#c8ffb0,#6fd05a 45%,#2f8a35);box-shadow:inset 0 0 0 1.500px #e2ffd0,inset 0 -3px 0 #1f6a28}#ops #grand.series .go:disabled{filter:grayscale(.8) brightness(.75)}
#ops :is(#grand.series .try,#tryStatue .no,#tryStatue .shut){min-width:0;min-height:50px;padding:0 14px;border:0;border-image:none;background:linear-gradient(#33455f,#1c283b);color:#eaf2fb;font:750 15px/1.1 system-ui;text-shadow:none;box-shadow:inset 0 0 0 1.500px #7f97b5;clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)}
#ops #grand.series .try{flex:0 0 auto}#ops #grand.series .try[hidden]{display:none}#ops #tryStatue :is(.no,.shut){min-height:44px}#ops #tryStatue button{white-space:nowrap;min-width:0}#ops #tryStatue .shut{position:absolute;right:8px;top:8px;width:36px;height:36px;min-height:0;padding:0}#ops #tryStatue .shut{padding:0 13px}
#ops #grand.series .reveal{position:absolute;z-index:4;inset:0;display:grid;align-content:center;justify-items:center;gap:4px;background:radial-gradient(circle at 50% 46%,#1a120499,#05080fd9 70%);animation:fadeHall .25s both}
#ops #grand.series .reveal.leave{opacity:0;transition:opacity .35s}
#ops #grand.series .reveal small{font:700 17px/1.2 system-ui;color:#9fdcf2;letter-spacing:.08em;text-transform:uppercase}
#ops #grand.series .reveal b{font:italic 900 min(23vw,104px)/1 system-ui;color:#ffe08a;text-shadow:0 3px 0 #5b340b,0 0 34px #ffb947;font-variant-numeric:tabular-nums}
#ops #grand.series .reveal.done b{animation:numberPop .5s cubic-bezier(.2,1.8,.4,1) both}@keyframes numberPop{from{transform:scale(1.7)}}
#ops #grand.series .reveal em{display:block;font:650 17px/1.2 system-ui;color:#e8dcc0}#ops #grand.series .reveal p{opacity:0;margin-top:8px}#ops #grand.series .reveal.done p{opacity:1;transition:opacity .4s}
#ops #grand.series .reveal i{position:absolute;left:50%;top:46%;width:9px;height:14px;background:linear-gradient(#fff1b0,#e0a02c);animation:goldRain 1.5s cubic-bezier(.1,.7,.5,1) var(--d) both}@keyframes goldRain{from{transform:none;opacity:1}to{transform:translate(var(--x),var(--y)) rotate(540deg);opacity:0}}
#ops .slots button>img[src*="img/statue/"]{object-fit:contain}
#ops #grand.series .go span{position:relative;z-index:1}
#ops #grand.series .go::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 42%,#fffc 50%,transparent 58%) 130% 0/260% 100% no-repeat;animation:poster 3.600s ease-in-out infinite;pointer-events:none}
#ops #tryStatue{position:fixed;z-index:9;left:50%;bottom:calc(max(12px,var(--inset-bottom)));transform:translateX(-50%);width:min(calc(100vw - 20px),390px);box-sizing:border-box;display:grid;justify-items:center;gap:5px;padding:10px 12px;text-align:center;border:1px solid #c8963f;border-radius:16px;background:linear-gradient(#141d2cf2,#090e17f7);box-shadow:0 4px 20px #000a}
#ops #tryStatue small{font:700 12px/1.2 system-ui;color:#9fdcf2}#ops #tryStatue b{font:900 18px/1.1 system-ui;color:#ffd978}#ops #tryStatue span{font:500 12.500px/1.2 system-ui;color:#c9d3d8}
#ops #tryStatue .done{min-height:44px;padding:0 20px;margin-left:4px}
body.trying #ctrl{bottom:calc(max(12px,var(--inset-bottom)) + 150px)}
@media (max-height:640px){#ops #grand.series .info>em{display:none}#ops #grand.series .info>p{display:none}#ops #grand.series .go,#ops #grand.series .try{min-height:44px}#ops #grand.series .crest,#ops #grand.series .clock i{display:none}#ops #grand.series .clock{margin-top:2px}#ops #grand.series .clock b{font-size:17px}#ops #grand.series .hello{gap:7px;padding:9px 14px}#ops #grand.series .hello p{font-size:13.500px;line-height:1.25}#ops #grand.series .hello strong{font-size:15px}#ops #grand.series .info{gap:5px;padding-block:9px}}
@media (max-width:359px){#ops #grand.series .try{padding:0 9px}#ops #tryStatue :is(.no,.done){padding:0 10px;font-size:14px}#ops #tryStatue .shut{padding:0 9px}#ops #grand.series .wing{display:none}#ops #tryStatue .metals{gap:5px}#ops #tryStatue .done{margin:0}#ops #tryStatue .done{padding:0 13px}}
@media (min-aspect-ratio:5/4){#ops #grand.series{display:grid;grid-template-columns:1fr min(46vw,430px);grid-template-rows:1fr auto auto 1fr;gap:12px;justify-items:center}#ops #grand.series .sign{grid-area:2/2;margin:0}#ops #grand.series .info{grid-area:3/2}#ops #grand.series .crest{display:block}#ops #grand.series .sign{padding:0}#ops #grand.series h2{font-size:clamp(20px,3.600vw,38px)}}
@media (prefers-reduced-motion:reduce){#ops #grand.series,#ops #grand.series::before,#ops #grand.series::after,#ops #grand.series :is(.sign,.info),#ops #grand.series h2 span,#ops #grand.series .go::after,#ops #seriesKey::before,#ops #seriesKey::after{animation:none!important}}
`;
document.head.append(css);
