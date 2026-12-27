// Витрина «Ограниченная серия»: три статуэтки на подиуме, выбор пальцем и предпросмотр на своей базе. Цен и покупки пока нет.
// Загружается только вслед за js/statue.js, то есть только у тех, кому сервер прислал view.statue.
import {THREE as T,renderer,scene,view,keepPrograms} from './core.js';
import {bare} from './winter.js';
import {lang} from './i18n.js';
import {snapshot} from './grab.js';
import {KINDS,figure,float,shimmer,sparkles,trial,finish} from './statue.js';
const {sin,cos,PI,max,min,abs}=Math,tau=2*PI;
const i=['ru','uk','en'].indexOf(lang),L=(...a)=>a[i]||a[0];
const TXT={
 gold:[L('Золотой Грач','Золотий Грач','Golden Grach'),L('Единственный с бриллиантовой перчаткой','Єдиний з діамантовою рукавицею','The only one with a diamond glove')],
 silver:[L('Серебряный Грач','Срібний Грач','Silver Grach'),L('Холодный блеск полированного серебра','Холодний блиск полірованого срібла','The cold shine of polished silver')],
 bronze:[L('Бронзовый Грач','Бронзовий Грач','Bronze Grach'),L('Тёплая бронза, как у настоящих памятников','Тепла бронза, як у справжніх пам’ятників','Warm bronze, just like real monuments')]
};
const SERIES=L('Ограниченная серия','Обмежена серія','Limited edition'),CLOSE=L('Закрыть','Закрити','Close');
let kit=null,state=()=>null,hall=null;

// ---------- зал ----------
function backdrop(){
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
 const b=g.createLinearGradient(0,0,0,512);b.addColorStop(0,'#05080f');b.addColorStop(.45,'#14233a');b.addColorStop(.66,'#0d1626');b.addColorStop(1,'#04060b');g.fillStyle=b;g.fillRect(0,0,256,512);
 // Лучи прожекторов сверху и свечение за статуэтками.
 g.globalCompositeOperation='lighter';
 for(const [x,to,w,a] of [[128,128,70,.2],[20,92,46,.13],[236,164,46,.13]]){const f=g.createLinearGradient(0,0,0,360);f.addColorStop(0,'rgba(255,226,160,'+a+')');f.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=f;g.beginPath();g.moveTo(x-5,0);g.lineTo(x+5,0);g.lineTo(to+w,360);g.lineTo(to-w,360);g.fill()}
 const h=g.createRadialGradient(128,250,0,128,250,150);h.addColorStop(0,'rgba(255,190,90,.34)');h.addColorStop(1,'rgba(255,170,70,0)');g.fillStyle=h;g.fillRect(0,0,256,512);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function floorMap(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.translate(256,256);
 const f=g.createRadialGradient(0,0,0,0,0,250);f.addColorStop(0,'#4a3a20');f.addColorStop(.55,'#1c2433');f.addColorStop(1,'#0b111c');g.fillStyle=f;g.beginPath();g.arc(0,0,252,0,tau);g.fill();
 for(const [r,w,col] of [[246,9,'#e2a63c'],[232,2,'#7a5520'],[150,3,'#4fd8ff88']]){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
 for(let k=0;k<48;k++){g.save();g.rotate(k/48*tau);g.fillStyle=k%4?'#ffffff10':'#ffd98055';g.fillRect(-1,-226,2,k%4?12:22);g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function build(){
 const world=new T.Scene(),cam=new T.PerspectiveCamera(30,1,2,260),boxes=KINDS.map(figure);
 // Туман той же породы, что на базе: видеочип берёт уже собранные шейдеры.
 world.background=backdrop();world.fog=new T.Fog(0,400,900);
 const flat=(geo,mat)=>{const m=new T.Mesh(geo,bare(mat));m.raycast=()=>{};world.add(m);return m};
 flat(new T.CircleGeometry(9.4,56).rotateX(-PI/2),new T.MeshBasicMaterial({map:floorMap(),transparent:true}));
 const stands=boxes.map(()=>flat(new T.CylinderGeometry(2.7,3,1,8).rotateY(PI/8).translate(0,.5,0),new T.MeshBasicMaterial({color:0x101826})));
 for(const b of boxes)world.add(b);
 return {world,cam,boxes,stands,spark:sparkles(world,KINDS.length),turn:0,goal:0,spin:0};
}
const wrap=a=>((a+PI)%tau+tau)%tau-PI;
// Выбранная впереди, две другие сзади на ступеньке повыше.
// room — свободное место между вывеской и панелью: статуэтки встают ровно в него на любом экране.
function pose(h,t,W,H,room=null){
 const poster=!room;
 h.boxes.forEach((b,k)=>{
  const a=k*tau/3+h.turn,front=(cos(a)+.5)/1.5,back=1-max(0,min(1,front)),lift=back*2.1;
  b.position.set(sin(a)*3.5,.02+lift,cos(a)*4.2);const s=1-back*.1;b.scale.setScalar(s);
  b.rotation.y=poster?-sin(a)*.25:h.spin*(1-back)+(back?-sin(a)*.3+sin(t*.5+k)*.18*back:0);
  h.stands[k].position.set(b.position.x,0,b.position.z);h.stands[k].scale.set(1,max(.001,lift),1);
  float(b,t);b.updateMatrixWorld();
 });
 const c=h.cam,tan=.268,unit=poster?0:max(11.7/room.h,10.8/room.w),far=poster?24:unit*H/2/tan+4.2;c.aspect=W/H;
 if(poster)c.clearViewOffset();else c.setViewOffset(W,H,W/2-room.x,H/2-room.y,W,H);
 c.position.set(0,5+far*.15,far);c.lookAt(0,poster?5.6:4.6,0);c.updateProjectionMatrix();c.updateMatrixWorld();
}

// ---------- окно ----------
function show(kind='gold'){
 if(document.querySelector('#grand')||kit.busy()||!state()?.statue)return;
 let h;try{h=hall??=build()}catch(e){console.warn('витрина',e);return}
 let pick=max(0,KINDS.indexOf(kind)),alive=true,last=0,start=0,drag=null;
 h.goal=h.turn=-pick*tau/3;h.spin=0;for(const b of h.boxes)b.burst=-9;
 const el=document.createElement('div');el.id='grand';el.className='series backable';el.setAttribute('role','dialog');el.setAttribute('aria-label',SERIES);
 el.innerHTML='<div class="sign"><small>'+L('Майор Грач','Майор Грач','Major Grach')+'</small><h2>'+SERIES+'</h2></div><button class="quit" aria-label="'+CLOSE+'">✕</button><div class="stage"></div><div class="info"><b></b><p></p><div class="metals">'+KINDS.map(k=>'<button data-k="'+k+'" aria-label="'+TXT[k][0]+'"><i class="'+k+'"></i></button>').join('')+'</div><button class="go">'+L('Посмотреть на базе','Подивитися на базі','See it on your base')+'</button><em>'+L('Украшение базы. На силу не влияет.','Прикраса бази. На силу не впливає.','Base decoration. Doesn’t affect power.')+'</em></div>';
 kit.root.append(el);document.body.classList.add('showroom');kit.panelOpen(true);kit.sound('open');
 let room=null;const measure=()=>{const a=el.querySelector('.sign').getBoundingClientRect(),b=el.querySelector('.info').getBoundingClientRect(),side=innerWidth>innerHeight*1.25,k=view.w/innerWidth;room=side?{x:b.left/2*k,y:innerHeight/2*k,w:b.left*k,h:(innerHeight-24)*k}:{x:innerWidth/2*k,y:(a.bottom+b.top)/2*k,w:innerWidth*k,h:max(120,b.top-a.bottom)*k}};
 const label=()=>{const k=KINDS[pick];el.dataset.metal=k;el.querySelector('b').textContent=TXT[k][0];el.querySelector('p').textContent=TXT[k][1];el.querySelectorAll('.metals button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};
 const choose=n=>{const to=(n+KINDS.length)%KINDS.length;if(to===pick){h.boxes[pick].burst=start;return}
  h.goal=h.turn+wrap(-to*tau/3-h.turn);pick=to;h.spin=0;h.boxes[pick].burst=start+.35;kit.sound('confirmation');label();measure()};
 label();measure();addEventListener('resize',measure);
 const close=()=>{if(!alive)return;alive=false;removeEventListener('resize',measure);el.remove();document.body.classList.remove('showroom');kit.panelOpen(false)};
 el.back=close;el.querySelector('.quit').onclick=close;
 el.querySelector('.metals').onclick=e=>{const b=e.target.closest('button');if(b)choose(KINDS.indexOf(b.dataset.k))};
 const go=el.querySelector('.go');
 go.onclick=()=>{const k=KINDS[pick];close();if(!demo(k)){show(k);document.querySelector('#grand.series p').textContent=L('Нужна одна свободная клетка на базе','Потрібна одна вільна клітинка на базі','You need one free cell on your base')}};
 // Палец вбок — следующая статуэтка, нажатие на соседнюю — выбрать её.
 const stage=el.querySelector('.stage');
 stage.onpointerdown=e=>{drag={x:e.clientX,far:0};try{stage.setPointerCapture(e.pointerId)}catch{}};
 stage.onpointermove=e=>{if(drag){drag.far=e.clientX-drag.x}};
 stage.onpointercancel=()=>{drag=null};
 stage.onpointerup=e=>{if(!drag)return;const d=drag.far;drag=null;
  if(abs(d)>32){choose(pick+(d<0?1:-1));return}
  const x=e.clientX/innerWidth-.5;choose(abs(x)<.2?pick:pick+(x>0?1:-1))};
 const frame=ms=>{
  if(!alive)return;if(!el.isConnected){close();return}requestAnimationFrame(frame);
  if(document.hidden||kit.busy()&&!el.isConnected)return;
  if(ms-last<(document.documentElement.dataset.fx==='low'?30:10.5))return;
  const dt=min(.05,(ms-last)/1000);last=ms;start+=dt;
  h.turn+=(h.goal-h.turn)*(1-Math.exp(-dt*7));if(abs(h.goal-h.turn)<.001)h.turn=h.goal=wrap(h.goal);
  h.spin-=dt*.45;pose(h,start,view.w,view.h,room);shimmer(start,h.boxes[pick].burst);h.spark(h.boxes,start,h.cam);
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
  bar.innerHTML='<small>'+L('Предпросмотр. Видите только вы','Попередній перегляд. Бачите лише ви','Preview. Only you can see it')+'</small><b></b><span>'+L('Нажмите на свободную клетку, чтобы переставить','Торкніться вільної клітинки, щоб переставити','Tap a free cell to move it')+'</span><div class="metals">'+KINDS.map(k=>'<button data-k="'+k+'" aria-label="'+TXT[k][0]+'"><i class="'+k+'"></i></button>').join('')+'<button class="done">'+L('Готово','Готово','Done')+'</button></div>';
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
 snapshot('statue-poster',252,252,()=>{const h=hall??=build(),cam=h.cam.clone(),was=h.world.background;h.turn=0;pose(h,1,1,1);cam.copy(h.cam);shimmer(9);h.spark([],0,cam);h.world.background=null;return {world:h.world,camera:cam,free(){h.world.background=was}}},url=>{if(hall)try{renderer.compile(hall.world,hall.cam)}catch{}if(url)b.firstChild.style.backgroundImage='url('+url+')'});
}
const css=document.createElement('style');css.textContent=`
#ops #seriesKey{position:fixed;z-index:5;right:6px;bottom:calc(max(10px,var(--inset-bottom)) + 90px);width:84px;height:84px;min-height:0;margin:0;padding:0;overflow:hidden;border:2px solid #e9b553;border-radius:12px;background:radial-gradient(circle at 50% 38%,#6d5220,#182234 68%);box-shadow:0 3px 9px #000a,inset 0 0 0 1px #3b2708}
#ops:has(#fortune:not([hidden])) #seriesKey{bottom:calc(max(10px,var(--inset-bottom)) + 180px)}
#ops #seriesKey[hidden],.regionMode #ops #seriesKey,.visiting #ops #seriesKey,.editing #ops #seriesKey,#ops:has(#strip:not([hidden])) #seriesKey,.trying #ops :is(#seriesKey,#comrades,#fortune,nav,#planet,aside),.trying #ctrl #build{display:none}
#ops #seriesKey i{position:absolute;inset:0 0 9px;background:center/contain no-repeat}
#ops #seriesKey::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 42%,#fff7 50%,transparent 58%);transform:translateX(-120%);animation:poster 4.5s ease-in-out infinite;z-index:1}
#ops #seriesKey small{position:absolute;z-index:2;left:0;right:0;bottom:0;height:19px;display:grid;place-items:center;font:italic 900 11.500px/1 system-ui;color:#2b1a03;background:linear-gradient(#ffe9a6,#e3a538);text-shadow:none}
#ops:has(#sheet.open) #seriesKey::before,[data-fx=low] #ops #seriesKey::before{animation:none}
@keyframes poster{0%,62%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
body.showroom #ops>:not(#grand),body.showroom #ctrl,body.showroom #hint,body.showroom #label{visibility:hidden!important}
#ops #grand.series{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:0;padding:calc(max(12px,var(--inset-top)) + 4px) 14px calc(max(14px,var(--inset-bottom)) + 4px);background:none;-webkit-backdrop-filter:none;backdrop-filter:none;user-select:none;-webkit-user-select:none;animation:fadeHall .35s ease-out both}
@keyframes fadeHall{from{opacity:0}}
#ops #grand.series>*{position:relative}
#ops #grand.series .stage{position:absolute;inset:0;touch-action:none}
#ops #grand.series .sign{pointer-events:none;z-index:1;margin-top:34px;padding:9px 20px 11px;border:2px solid #f0bd5a;border-radius:14px;background:linear-gradient(#1b2537f0,#0b111cf0);box-shadow:0 0 0 3px #0b111c,0 0 0 4px #8a6326,0 0 34px #ffae3a66,inset 0 0 22px #ffb84a2e}
#ops #grand.series .sign small{display:block;font:700 13px/1.2 system-ui;letter-spacing:.16em;text-transform:uppercase;color:#9fdcf2}
#ops #grand.series h2{margin:3px 0 0;font:italic 900 clamp(23px,7.300vw,36px)/1.05 system-ui;white-space:nowrap;color:transparent;background:linear-gradient(100deg,#ffe9a6 20%,#f3b13c 38%,#fffbe6 50%,#f3b13c 62%,#ffe9a6 80%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;text-shadow:none;filter:drop-shadow(0 2px 0 #4a2a04);animation:signShine 5s linear infinite}
@keyframes signShine{from{background-position:125% 0}to{background-position:-125% 0}}
#ops #grand.series .quit{position:absolute;z-index:3;right:10px;top:calc(max(8px,var(--inset-top)));width:42px;height:42px;min-width:0;min-height:0;padding:0;border:1px solid #8a969c;border-radius:50%;background:#101a26e6;color:#fff;font:700 18px/1 system-ui;box-shadow:none}
#ops #grand.series .info{z-index:1;width:min(100%,430px);display:grid;justify-items:center;gap:7px;padding:12px 14px;border:1px solid #c8963f;border-radius:16px;background:linear-gradient(#141d2cee,#090e17f5);box-shadow:0 -6px 30px #0008,inset 0 1px #ffe2a040}
#ops #grand.series .info b{font:900 21px/1.1 system-ui;color:#ffd978}
#ops #grand.series[data-metal=silver] .info b{color:#e6eef7}#ops #grand.series[data-metal=bronze] .info b{color:#f0a873}
#ops #grand.series p{font-size:14.500px;color:#dfe6ea;min-height:1.2em;max-width:none}
#ops #grand.series em{font:500 12.500px/1.2 system-ui;color:#a9b6bf}
#ops :is(#grand.series,#tryStatue) .metals{display:flex;gap:14px;align-items:center;justify-content:center}
#ops :is(#grand.series,#tryStatue) .metals [data-k]{position:relative;min-width:0;width:44px;height:44px;min-height:0;padding:0;border:2px solid transparent;border-image:none;border-radius:50%;background:none;box-shadow:none}
#ops :is(#grand.series,#tryStatue) .metals [aria-pressed=true]{border-color:#fff;box-shadow:0 0 14px #ffd97899}
#ops .metals i{position:absolute;inset:4px;border-radius:50%;box-shadow:inset 0 -3px 6px #0007,inset 0 2px 3px #fff9}
#ops .metals i.gold{background:linear-gradient(135deg,#fff0ae,#f0b02c 45%,#9a5e0a)}#ops .metals i.silver{background:linear-gradient(135deg,#fff,#b9c6d4 45%,#5a6b7f)}#ops .metals i.bronze{background:linear-gradient(135deg,#ffcfa0,#b8692e 45%,#5e2d0f)}
#ops #grand.series .go,#ops #tryStatue .done{border:1px solid #ffdf8a;border-image:none;border-radius:11px;background:linear-gradient(#ffedac,#ffc654 46%,#c88824);color:#2d1c07;font:850 16px/1.1 system-ui;text-shadow:none;box-shadow:0 3px 6px #0009,inset 0 1px #fff8,inset 0 -2px #885417}
#ops #grand.series .go{width:100%;min-height:50px}
#ops #tryStatue{position:fixed;z-index:9;left:50%;bottom:calc(max(12px,var(--inset-bottom)));transform:translateX(-50%);width:min(calc(100vw - 20px),390px);box-sizing:border-box;display:grid;justify-items:center;gap:5px;padding:10px 12px;text-align:center;border:1px solid #c8963f;border-radius:16px;background:linear-gradient(#141d2cf2,#090e17f7);box-shadow:0 4px 20px #000a}
#ops #tryStatue small{font:700 12px/1.2 system-ui;color:#9fdcf2}#ops #tryStatue b{font:900 18px/1.1 system-ui;color:#ffd978}#ops #tryStatue span{font:500 12.500px/1.2 system-ui;color:#c9d3d8}
#ops #tryStatue .done{min-height:44px;padding:0 20px;margin-left:4px}
body.trying #ctrl{bottom:calc(max(12px,var(--inset-bottom)) + 150px)}
@media (max-height:640px){#ops #grand.series em{display:none}#ops #grand.series .sign{padding:6px 14px 8px}}
@media (max-width:359px){#ops :is(#grand.series,#tryStatue) .metals{gap:7px}#ops #tryStatue .done{padding:0 13px}}
@media (min-aspect-ratio:5/4){#ops #grand.series{display:grid;grid-template-columns:1fr min(46vw,430px);grid-template-rows:1fr auto auto 1fr;gap:12px;justify-items:center}#ops #grand.series .sign{grid-area:2/2;margin:0}#ops #grand.series .info{grid-area:3/2}#ops #grand.series h2{font-size:clamp(20px,3.400vw,34px)}}
@media (prefers-reduced-motion:reduce){#ops #grand.series,#ops #grand.series h2,#ops #seriesKey::before{animation:none!important}}
`;
document.head.append(css);
