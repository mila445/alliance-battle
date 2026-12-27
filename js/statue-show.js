// Витрина «Ограниченная серия» по картинкам Куна (img/statue): зал нарисован, а три статуэтки в нём живые. Прокрутка пальцем, выбор и предпросмотр на своей базе. Цен и покупки пока нет.
// Загружается только вслед за js/statue.js, то есть только у тех, кому сервер прислал view.statue.
import {THREE as T,renderer,scene,view,keepPrograms} from './core.js';
import {bare} from './winter.js';
import {lang} from './i18n.js';
import {KINDS,figure,float,shimmer,sparkles,trial,finish} from './statue.js';
const {sin,cos,PI,max,min,abs}=Math,tau=2*PI;
const i=['ru','uk','en'].indexOf(lang),L=(...a)=>a[i]||a[0];
const TXT={
 gold:[L('Золотой Грач','Золотий Грач','Golden Grach'),L('Единственный с бриллиантовой перчаткой','Єдиний з діамантовою рукавицею','The only one with a diamond glove')],
 silver:[L('Серебряный Грач','Срібний Грач','Silver Grach'),L('Холодный блеск полированного серебра','Холодний блиск полірованого срібла','The cold shine of polished silver')],
 bronze:[L('Бронзовый Грач','Бронзовий Грач','Bronze Grach'),L('Тёплая бронза, как у настоящих памятников','Тепла бронза, як у справжніх пам’ятників','Warm bronze, just like real monuments')]
};
const METAL={gold:L('Золото','Золото','Gold'),silver:L('Серебро','Срібло','Silver'),bronze:L('Бронза','Бронза','Bronze')};
const SERIES=L('Ограниченная серия','Обмежена серія','Limited edition'),CLOSE=L('Закрыть','Закрити','Close');
let kit=null,state=()=>null,hall=null;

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
const rounds=named=>KINDS.map(k=>'<button data-k="'+k+'" aria-label="'+TXT[k][0]+'"><i class="'+k+'"></i>'+(named?'<span>'+METAL[k]+'</span>':'')+'</button>').join('');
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
// Выбранная впереди на круге, две другие в глубине зала. room — где на экране стоит сцена и во сколько раз она меньше картинки.
function pose(h,t,W,H,room){
 const c=h.cam,f=FOCUS*room.s,horizon=room.y-(ART.floor-ART.horizon)*room.s;
 c.fov=2*Math.atan(H/2/f)*180/PI;c.aspect=W/H;c.setViewOffset(W,H,W/2-room.x,H/2-horizon,W,H);c.position.set(0,EYE,DEPTH);c.rotation.set(0,0,0);c.updateProjectionMatrix();c.updateMatrixWorld();
 const rich=document.documentElement.dataset.fx!=='low';
 h.boxes.forEach((b,k)=>{
  const a=k*tau/3+h.turn,back=(1-cos(a))/1.5,near=max(0,1-back),edge=min(1,back);
  b.position.set(sin(a)*7.7,0,-15.2*back);
  b.rotation.y=wrap(h.spin)*near**3+(-sin(a)*.12+sin(t*.55+k*2)*.16)*edge;
  float(b,t);b.updateMatrixWorld();
  const f=t-b.burst,flash=f>=0&&f<1.1?(1-f/1.1)**2:0,p=h.halos[k],u=h.auras[k];
  p.position.set(b.position.x,.03,b.position.z);p.scale.set(11+flash*9,1,8+flash*7);p.material.opacity=.3+.12*sin(t*1.7+k)+flash*.6;
  u.position.set(b.position.x,5.4,b.position.z-3);u.scale.setScalar(12+flash*8);u.material.opacity=.1+.16*near+flash*.42;
 });
 for(const b of h.beams){b.visible=rich;b.position.set(b.side*4.6,13.6,-3);b.rotation.z=b.side*-.34+sin(t*.5+b.side)*.2;b.material.opacity=.38+.14*sin(t*.8+b.side*2)}
 h.dust.visible=rich;if(rich){h.seeds.forEach(([x,y,z,s,p,v],i)=>{const k=s*(.35+.65*abs(sin(t*v*3+p)));h.dust.setMatrixAt(i,m4.compose(at.set(x+sin(t*v+p)*.7,(y+t*v)%13,z),flat,big.setScalar(k)))});h.dust.instanceMatrix.needsUpdate=true}
}

// ---------- окно ----------
function show(kind='gold'){
 if(document.querySelector('#grand')||kit.busy()||!state()?.statue)return;
 let h;try{h=hall??=build()}catch(e){console.warn('витрина',e);return}
 let pick=max(0,KINDS.indexOf(kind)),alive=true,last=0,start=0,drag=null;
 h.goal=h.turn=-pick*tau/3;h.spin=.25;for(const b of h.boxes)b.burst=-9;
 const el=document.createElement('div');el.id='grand';el.className='series backable';el.setAttribute('role','dialog');el.setAttribute('aria-label',SERIES);
 const line='<svg class="wing" viewBox="0 0 60 22" aria-hidden="true"><path d="M0 0h60l-10 9H12zM16 13h32l-9 8H26z"/></svg>';
 el.innerHTML='<div class="sign"><i class="crest"></i><h2>'+line+'<span>'+L('МАЙОР ГРАЧ','МАЙОР ГРАЧ','MAJOR GRACH')+'</span>'+line+'</h2><small>'+SERIES+'</small></div><button class="quit" aria-label="'+CLOSE+'">✕</button><div class="stage"></div><div class="info"><b></b><p></p><div class="metals">'+rounds(true)+'</div><button class="go"><span>'+L('Посмотреть на базе','Подивитися на базі','See it on your base')+'</span></button><em>'+L('Украшение базы. На силу не влияет.','Прикраса бази. На силу не впливає.','Base decoration. Doesn’t affect power.')+'</em></div>';
 kit.root.append(el);document.body.classList.add('showroom');kit.panelOpen(true);kit.sound('open');
 let room=null;
 const measure=()=>{
  const a=el.querySelector('.sign').getBoundingClientRect(),b=el.querySelector('.info').getBoundingClientRect(),side=innerWidth>innerHeight*1.25,k=view.w/innerWidth,H=innerHeight;
  // Фигура с жетоном занимает на картинке от ART.top до ART.floor.
  const tall=ART.floor-ART.top,w=side?b.left:innerWidth,free=side?H-30:b.top-a.bottom-6;
  room={x:w/2*k,y:(side?H-14:b.top-4)*k,s:max(.2,min(w/ART.w*1.06,free/tall))*k};paint(h,view.w,view.h,room);
 };
 if(!photo.complete)photo.addEventListener('load',()=>{if(alive)measure()},{once:true});
 const label=()=>{const k=KINDS[pick];el.dataset.metal=k;el.querySelector('b').textContent=TXT[k][0];el.querySelector('p').textContent=TXT[k][1];el.querySelectorAll('.metals button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};
 const choose=n=>{const to=(n+KINDS.length)%KINDS.length;if(to===pick){h.boxes[pick].burst=start;return}
  h.goal=h.turn+wrap(-to*tau/3-h.turn);pick=to;h.spin=.6;h.boxes[pick].burst=start+.3;kit.sound('confirmation');kit.pulse?.('light');label();measure()};
 label();measure();addEventListener('resize',measure);
 const close=()=>{if(!alive)return;alive=false;removeEventListener('resize',measure);el.remove();document.body.classList.remove('showroom');kit.panelOpen(false)};
 el.back=close;el.querySelector('.quit').onclick=close;
 el.querySelector('.metals').onclick=e=>{const b=e.target.closest('button');if(b)choose(KINDS.indexOf(b.dataset.k))};
 const go=el.querySelector('.go');
 go.onclick=()=>{const k=KINDS[pick];close();if(!demo(k)){show(k);document.querySelector('#grand.series p').textContent=L('Нужна одна свободная клетка на базе','Потрібна одна вільна клітинка на базі','You need one free cell on your base')}};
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
 start=1;h.boxes[pick].burst=1.2;
 requestAnimationFrame(ms=>{last=ms;frame(ms+16);keepPrograms()});
}

// ---------- предпросмотр на базе ----------
function demo(kind){
 let bar=document.querySelector('#tryStatue');
 const end=()=>{document.querySelector('#tryStatue')?.remove();document.body.classList.remove('trying')};
 if(!trial(kind,end)){end();return false}
 document.body.classList.add('trying');
 if(!bar){
  bar=document.createElement('div');bar.id='tryStatue';bar.className='backable';
  bar.innerHTML='<small>'+L('Предпросмотр. Видите только вы','Попередній перегляд. Бачите лише ви','Preview. Only you can see it')+'</small><b></b><span>'+L('Нажмите на свободную клетку, чтобы переставить','Торкніться вільної клітинки, щоб переставити','Tap a free cell to move it')+'</span><div class="metals">'+rounds(false)+'<button class="done">'+L('Готово','Готово','Done')+'</button></div>';
  kit.root.append(bar);
  bar.querySelector('.metals').onclick=e=>{const b=e.target.closest('[data-k]');if(b&&b.dataset.k!==bar.dataset.k)demo(b.dataset.k)};
  bar.back=()=>{const k=bar.dataset.k;finish();setTimeout(show,60,k)};bar.querySelector('.done').onclick=bar.back;
 }
 bar.dataset.k=kind;bar.querySelector('b').textContent=TXT[kind][0];bar.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===kind));
 kit.sound('confirmation');return true;
}

// ---------- афиша на экране базы ----------
export function open(k,get){
 kit=k;state=get;
 const b=document.createElement('button');b.id='seriesKey';b.setAttribute('aria-label',SERIES);b.innerHTML='<i></i><small>'+L('Лимит','Ліміт','Limited')+'</small>';b.onclick=()=>show();
 kit.root.querySelector('#comrades').after(b);
 const seen=()=>{b.hidden=!state()?.statue};seen();setInterval(seen,1000);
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
#ops #grand.series .go{width:min(100%,340px);min-height:50px}
#ops #grand.series .go span{position:relative;z-index:1}
#ops #grand.series .go::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 42%,#fffc 50%,transparent 58%) 130% 0/260% 100% no-repeat;animation:poster 3.600s ease-in-out infinite;pointer-events:none}
#ops #tryStatue{position:fixed;z-index:9;left:50%;bottom:calc(max(12px,var(--inset-bottom)));transform:translateX(-50%);width:min(calc(100vw - 20px),390px);box-sizing:border-box;display:grid;justify-items:center;gap:5px;padding:10px 12px;text-align:center;border:1px solid #c8963f;border-radius:16px;background:linear-gradient(#141d2cf2,#090e17f7);box-shadow:0 4px 20px #000a}
#ops #tryStatue small{font:700 12px/1.2 system-ui;color:#9fdcf2}#ops #tryStatue b{font:900 18px/1.1 system-ui;color:#ffd978}#ops #tryStatue span{font:500 12.500px/1.2 system-ui;color:#c9d3d8}
#ops #tryStatue .done{min-height:44px;padding:0 20px;margin-left:4px}
body.trying #ctrl{bottom:calc(max(12px,var(--inset-bottom)) + 150px)}
@media (max-height:640px){#ops #grand.series em{display:none}#ops #grand.series .crest{display:none}#ops #grand.series .info{gap:5px;padding-block:9px}}
@media (max-width:359px){#ops #grand.series .wing{display:none}#ops :is(#grand.series,#tryStatue) .metals{gap:7px}#ops #tryStatue .done{padding:0 13px}}
@media (min-aspect-ratio:5/4){#ops #grand.series{display:grid;grid-template-columns:1fr min(46vw,430px);grid-template-rows:1fr auto auto 1fr;gap:12px;justify-items:center}#ops #grand.series .sign{grid-area:2/2;margin:0}#ops #grand.series .info{grid-area:3/2}#ops #grand.series .crest{display:block}#ops #grand.series .sign{padding:0}#ops #grand.series h2{font-size:clamp(20px,3.600vw,38px)}}
@media (prefers-reduced-motion:reduce){#ops #grand.series,#ops #grand.series h2 span,#ops #grand.series .go::after,#ops #seriesKey::before,#ops #seriesKey::after{animation:none!important}}
`;
document.head.append(css);
