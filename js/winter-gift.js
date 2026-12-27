// Новогодний подарок на базе (картинка Куна): стоит на свободной клетке у всех со штабом нужного уровня.
// Нажал — Грач говорит, потом открытка с отсчётом. С 1 января подарок открывается, награду выдаёт сервер (op xmas).
import {THREE as T,scene,updaters} from './core.js';
import {bare} from './winter.js';
import {clay,blob} from './winter-life.js';
import {freeCells} from './sector.js';
import {speech} from './tutor.js';
import {launch} from './fireworks.js';
import {WARM,LAMP} from './winter-night.js';
import {tr,lang} from './i18n.js';
import {say,hasVoice,canSpeak,speaking} from './sound.js';
const {sin,cos,PI,abs,hypot,max}=Math;
const box=new T.Group();box.name='xmasGift';box.visible=false;scene.add(box);
{
 // Стороны сняты с картинки (img/winter/gift-skin.webp): левая, правая, крышка, верх.
 const skin=new T.TextureLoader().load(new URL('../img/winter/gift-skin.webp',import.meta.url).href);skin.colorSpace=T.SRGBColorSpace;skin.anisotropy=4;
 const paper=bare(new T.MeshLambertMaterial({map:skin,color:0xffffff})),body=new T.Group();body.name='giftBody';box.add(body);
 const cube=(w,h,y,side,front,top)=>{const g=new T.BoxGeometry(w,h,w),uv=g.attributes.uv,set=(f,[a,b,c,d])=>{for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,(a+uv.getX(k)*c)/512,1-(b+(1-uv.getY(k))*d)/512)}};
  set(0,side);set(1,side);set(4,front);set(5,front);set(2,top);set(3,top);const m=new T.Mesh(g,paper);m.position.y=y;m.raycast=()=>{};m.castShadow=true;body.add(m)};
 const top=[2,274,236,236];
 cube(2.5,1.9,1.05,[258,2,252,188],[2,2,252,188],top);cube(2.68,.78,2.28,[258,195,252,74],[2,195,252,74],top);
 // Бант: золотые петли с красной серединой, узел и хвосты.
 const k=clay(),gold=0xd9a441,deep=0xb27a22,bright=0xf0c56a,red=0xc3141d,y=2.67;
 // Лента: полоса вдоль линии [вбок, вверх, полуширина], повёрнутая на угол a. Снаружи золото, изнанка красная, края прострочены.
 const ribbon=(a,pts,inner)=>{
  const path=new T.CatmullRomCurve3(pts.map(([r,u,w])=>new T.Vector3(r,u,w))),n=pts.length*4,c=cos(a),d=sin(a),t=new T.Vector3();
  const strip=(from,to,off,col)=>{const pos=[],idx=[];
   for(let i=0;i<=n;i++){const p=path.getPoint(i/n);path.getTangent(i/n,t);const l=hypot(t.x,t.y)||1,r=p.x-t.y/l*off,u=p.y+t.x/l*off;for(const w of [from,to]){const q=w*p.z;pos.push(r*c-q*d,y+u,r*d+q*c)}}
   for(let i=0;i<n;i++){const v=i*2;idx.push(v,v+1,v+2,v+1,v+3,v+2)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();k.put(g,col)};
  strip(-1,-.78,0,bright);strip(.78,1,0,bright);strip(-.8,.8,.012,gold);strip(-.8,.8,-.012,inner);
 };
 const loop=(a,s,h)=>ribbon(a,[[.02,.16,.1],[.45*s,.55*h,.24],[.9*s,.98*h,.33],[1.3*s,.92*h,.35],[1.36*s,.46*h,.34],[.9*s,.16*h,.28],[.06,.1,.12]],red);
 const f=PI/4;loop(f+PI/2,1,1);loop(f-PI/2,1,1);loop(f+PI/2-.75,.8,.72);loop(f-PI/2+.75,.8,.72);loop(f+PI/2+.85,.85,1);loop(f-PI/2-.85,.85,1);
 k.ball(gold,0,y+.26,0,.27,.23,.27,0,0,0,12);k.ball(deep,0,y+.26,0,.285,.06,.285,0,0,0,12);
 for(const q of [f+.55,f-.55])ribbon(q,[[.1,.12,.14],[.7,.07,.2],[1.3,.05,.22],[1.52,-.12,.23],[1.6,-.55,.25],[1.72,-.95,.27]],gold);
 for(let i=0;i<14;i++){const a=i*.449,m=max(abs(cos(a)),abs(sin(a))),d=1.38/m;k.ball(0xf6faff,d*cos(a),.02,d*sin(a),.46+.1*(i%3),.13+.05*(i%2),.4+.08*(i%2),0,-a,0,14)}
 const bow=new T.Mesh(k.done(),bare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));bow.raycast=()=>{};bow.castShadow=true;body.add(bow);
 const shade=new T.Mesh(blob[0],blob[1]);shade.scale.set(5.4,1,5.4);shade.position.y=.33;shade.renderOrder=1;shade.raycast=()=>{};box.add(shade);
}
let kit=null,spot=null,key='',hop=-9,now=0;
const state=()=>kit?.state(),ready=x=>x&&(state().now+performance.now()-seen)>=x.at;
let seen=0,stamp=0;
// Место держим, пока клетка свободна. Построили на ней — подарок перепрыгивает на другую.
function settle(){
 const s=state(),x=s?.xmas,here=!!x&&!x.taken&&!document.body.classList.contains('visiting');
 if(s&&s.now!==stamp){stamp=s.now;seen=performance.now()}
 if(!here){box.visible=false;scene.userData.giftCell=null;return}
 const list=freeCells()?.filter(c=>!scene.userData.statueCells?.includes(String(c)));if(!list)return;
 if(!spot||!list.some(([a,b])=>a===spot[0]&&b===spot[1])){
  // Лучше просторное место перед штабом: видно с порога и ничего не заслоняет.
  const has=new Set(list.map(String)),room=([a,b])=>{let n=0;for(let x=-1;x<2;x++)for(let z=-1;z<2;z++)n+=has.has(String([a+x,b+z]));return n};
  const rank=p=>abs(hypot(...p)-2.9)+(9-room(p))*.3-(p[0]+p[1])*.12;
  const best=list.sort((p,q)=>rank(p)-rank(q))[0],was=spot;
  // Свободных клеток нет — встаёт на кромке у забора, где не строят.
  spot=best||[5.28,3.9];if(was)hop=now;box.position.set(spot[0]*5,0,spot[1]*5);
 }
 box.visible=true;scene.userData.giftCell=String(spot);
}
const ball=new T.Sphere(new T.Vector3(),2.15);
scene.userData.extraPick=ray=>{
 if(!box.visible||document.querySelector('#grand'))return false;
 ball.center.set(box.position.x,1.7,box.position.z);if(!ray.intersectsSphere(ball))return false;
 hop=now;const open=ready(state().xmas);kit.sound('confirmation');const key='ab_xmas_'+(open?'open':'wait')+'_'+(state().pid||'');let heard=true;try{heard=!!localStorage.getItem(key);localStorage.setItem(key,'1')}catch{}
 // Грач говорит один раз. Дальше по нажатию сразу открывается подарок.
 if(heard)setTimeout(card,260,open);else speech(open?'xmas2':'xmas1',()=>card(open));return true;
};
updaters.push(t=>{now=t;if(!box.visible)return;
 // Лежит спокойно, изредка подпрыгивает, а когда пора открывать — всё время приплясывает.
 const b=box.children[0],open=ready(state()?.xmas),f=(t-hop)/.7,j=f<1?sin(f*PI):open?abs(sin(t*3.2))*.5:Math.max(0,sin(t*7))*(t%9<.45?.35:0);
 b.position.y=.33+j*1.1;b.rotation.y=(j?sin(t*9)*.07:0);b.scale.set(1+(j<.12&&f<1?.05:0),1-(j<.12&&f<1?.07:0),1);
});
export function giftLight(night){if(!box.visible||night.level<.2)return;const k=night.level;night.spot(box.position.x,1.4,box.position.z,6.5,WARM,1.2*k);night.spot(box.position.x,1.7,box.position.z,4.2,LAMP,1.2*k)}

// ---------- открытка: фон по картинке Куна (img/winter/card.webp), все надписи, отсчёт и коробка живые ----------
const left=x=>{const n=Math.max(0,x.at-(state().now+performance.now()-seen)),s=Math.floor(n/1000);return [Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60]};
const rich=()=>document.documentElement.dataset.fx!=='low';
const flakes=()=>Array.from({length:rich()?18:8},(_,i)=>'<i class="fl" style="left:'+(i*37%96+2)+'%;--n:'+i+';--s:'+(3+i*7%5)+'"></i>').join('');
const lights=[[14.8,6.6],[59.8,4],[41,4],[82.5,7],[86.6,14.2],[8.4,25],[89.2,23],[27.5,55.4],[20.3,58],[22.7,50],[87,60.3],[4.4,69.6],[96,68.8],[94.4,82],[6.8,87],[19.5,96],[80.9,96]];
const bulbs=()=>lights.map(([x,y],i)=>'<i class="lt" style="left:'+x+'%;top:'+y+'%;--n:'+i+'"></i>').join('');
const TITLE=n=>'<h2 style="--len:'+n.length+'">'+n+'</h2>';
let fit=null;
// after — что сделать, когда окно закроют.
function sheet(html,cls,after){
 document.querySelector('#grand')?.remove();const el=document.createElement('div');el.id='grand';el.className='xcard '+cls;el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Новогодний подарок'));
 el.innerHTML='<div class="leaf">'+flakes()+bulbs()+html+'<button class="quit" aria-label="'+tr('Закрыть')+'">✕</button></div>';kit.root.append(el);
 // Всё внутри считается в долях ширины открытки: на любом экране она выглядит одинаково.
 const size=()=>{if(!el.isConnected)return removeEventListener('resize',size);const w=Math.min(innerWidth-12,(innerHeight-16)*.75,520);el.style.setProperty('--u',w/100+'px')};size();addEventListener('resize',size);
 const quit=()=>{if(el.classList.contains('leave'))return;el.classList.add('leave');setTimeout(()=>{el.remove();after?.()},250)};
 el.querySelector('.quit').onclick=e=>{e.stopPropagation();quit()};el.quit=quit;return el;
}
const PIC='<div class="rays"></div><div class="gift"><img class="base" alt="" src="img/winter/gift-box.webp"><i class="beam"></i><img class="lid" alt="" src="img/winter/gift-lid.webp"></div>';
const gold=(label,icon=true)=>'<button class="gold">'+(icon?'<svg viewBox="0 0 24 24"><path d="M3 11h8v10H4a1 1 0 0 1-1-1zm10 0h8v9a1 1 0 0 1-1 1h-7zM2 7h9v3H2zm11 0h9v3h-9zM12 6C9 6 6.500 5 7 3s4-1 5 2c1-3 4.500-4 5-2s-2 3-5 3z"/></svg>':'')+'<span>'+label+'</span></button>';
function card(open){
 const x=state()?.xmas;if(!x||x.taken||document.querySelector('#grand'))return;
 if(open||ready(x)){
  const el=sheet('<small>'+tr('Подарок от майора Грача')+'</small>'+TITLE(tr('С Новым годом!'))+PIC+'<p>'+tr('Подарок можно открыть')+'</p><em class="note big">'+tr('Внутри жетоны, сталь, припасы и ночной спецназ')+'</em>'+gold(tr('Открыть подарок')),'open');
  el.querySelector('.gold').onclick=async e=>{const b=e.currentTarget;e.stopPropagation();b.disabled=true;if(await kit.send({op:'xmas'}))unwrap(el);else el.quit()};
  kit.sound('reward');return;
 }
 const el=sheet('<small>'+tr('Подарок от майора Грача')+'</small>'+TITLE(tr('С наступающим!'))+PIC+'<p>'+tr('Откроется 1 января').replace(/(1[\s\u00a0]\S+|\S+ 1)$/,'<b>$1</b>')+'</p><div class="count">'+['дней','часов','минут','секунд'].map(k=>'<span><b>00</b><em>'+tr(k)+'</em></span>').join('')+'</div>'+gold(tr('Жду праздника')),'');
 const cells=[...el.querySelectorAll('.count b')],tick=()=>{if(!el.isConnected)return clearInterval(run);left(x).forEach((n,i)=>{const v=String(n).padStart(2,'0');if(cells[i].textContent!==v)cells[i].textContent=v});if(ready(x)){clearInterval(run);el.remove();card(true)}},run=setInterval(tick,250);tick();
 el.querySelector('.gold').onclick=e=>{e.stopPropagation();el.quit()};
}
// Крышка отлетает, бьёт свет, летят конфетти, награды выпрыгивают по одной. Салют — когда игрок нажал «Забрать» и окно ушло.
function confetti(el,n){
 const c=['#ff3b30','#ffc02e','#2ee06a','#3aa0ff','#ff5ac8','#fff'];
 el.querySelector('.leaf').insertAdjacentHTML('beforeend',Array.from({length:rich()?n:Math.round(n/3)},(_,i)=>{const a=-PI/2+(Math.random()-.5)*2.3,r=30+Math.random()*48;return '<i class="cf" style="background:'+c[i%6]+';--x:'+(r*cos(a)).toFixed(1)+';--y:'+(r*sin(a)).toFixed(1)+';--r:'+Math.round(Math.random()*900-450)+'deg;--d:'+(Math.random()*.25).toFixed(2)+'s;--w:'+(1+Math.random()*1.3).toFixed(1)+'"></i>'}).join(''));
}
function unwrap(el){
 const x=state().xmas,u=kit.unit(x.squad[0]),spotAt={key:'hq',x:box.position.x,z:box.position.z};
 const prizes=[['tokens',x.tokens],['steel',x.steel],...['fuel','energy','food'].map(r=>[r,x.goods])];
 el.classList.remove('open');el.classList.add('burst');kit.sound('win');kit.pulse?.('heavy');
 el.querySelector('p').textContent=tr('Подарок открыт!');el.querySelector('.gold').remove();el.querySelector('.note').remove();
 const quit=el.querySelector('.quit');quit.hidden=true;
 setTimeout(()=>confetti(el,54),420);
 const leaf=el.querySelector('.leaf');
 leaf.insertAdjacentHTML('beforeend','<div class="squad"><img alt="" src="'+u.image+'"><b>'+tr(u.name)+'<br>× '+x.squad[1]+'</b></div><div class="goods">'+prizes.map(([r,n],i)=>'<span style="--i:'+i+'">'+kit.art(r)+'<b>'+kit.fmt(n)+'</b></span>').join('')+'</div><em class="note">'+tr('Припасы ждут в рюкзаке')+(x.kept?'. '+tr('Спецназ ждёт в рюкзаке: не хватило мест'):'')+'</em>');
 prizes.forEach((_,i)=>setTimeout(()=>{if(el.isConnected){kit.sound('token');kit.pulse?.('light')}},1500+i*260));
 setTimeout(()=>{
  if(!el.isConnected)return;leaf.insertAdjacentHTML('beforeend',gold(tr('Забрать')));quit.hidden=false;
  const done=e=>{e.stopPropagation();el.quit();setTimeout(()=>{for(const d of [0,.9])launch(spotAt,now+.1+d)},320)};
  el.querySelector('.gold').onclick=done;quit.onclick=done;
 },2900);
}
// ---------- подарок с большой ёлки на карте: раз в день ----------
export function treeGift(){
 const x=state()?.xtree;if(!x||document.querySelector('#grand'))return;kit.sound('confirmation');
 const pic='<div class="rays"></div><div class="toy"><i></i></div>';
 if(x.taken){const el=sheet('<small>'+tr('Город Санты')+'</small>'+TITLE(tr('Хо-хо-хо!'))+pic+'<p>'+tr('Приходи завтра')+'</p><em class="note big">'+tr('Сегодняшний подарок с ёлки ты уже забрал. Завтра будет новый.')+'</em>'+gold(tr('Хорошо'),false),'tree');el.querySelector('.gold').onclick=e=>{e.stopPropagation();el.quit()};return}
 const el=sheet('<small>'+tr('Город Санты')+'</small>'+TITLE(tr('Подарок с ёлки'))+pic+'<p>'+tr('Раз в день')+'</p><em class="note big">'+tr('Сними шарик: внутри топливо, энергия или еда.')+'</em>'+gold(tr('Снять шарик')),'tree');
 const take=async e=>{
  e.stopPropagation();const b=el.querySelector('.gold');if(b.disabled)return;b.disabled=true;if(!await kit.send({op:'xtree'}))return el.quit();
  const g=state().xtree;el.classList.add('burst');kit.sound('win');kit.pulse?.('medium');b.remove();confetti(el,40);
  el.querySelector('.toy').innerHTML='<span>'+kit.art(g.r)+'<b>+'+kit.fmt(g.n)+'</b></span>';el.querySelector('p').textContent=tr(({fuel:'Топливо',energy:'Энергия',food:'Еда'})[g.r]);el.querySelector('.note').textContent=g.kept?tr('Склад полон: подарок ждёт в рюкзаке'):tr('Уже на складе. Завтра на ёлке будет новый подарок.');
  el.querySelector('.leaf').insertAdjacentHTML('beforeend',gold(tr('Забрать'),false));el.querySelector('.gold').onclick=e=>{e.stopPropagation();el.quit()};
 };
 el.querySelector('.gold').onclick=take;el.querySelector('.toy').onclick=take;
}
const css=document.createElement('style');css.textContent=`
#ops #grand.xcard{display:grid;place-items:center;align-content:center;background:#030814e6;padding:0}
#ops #grand.xcard>.leaf{position:relative;width:calc(var(--u)*100);height:calc(var(--u)*133.300);border-radius:calc(var(--u)*3);background:url(img/winter/card.webp) center/100% 100%;overflow:hidden;box-shadow:0 0 0 1px #000,0 0 50px #ffab3a33;animation:drop .5s cubic-bezier(.2,1.2,.4,1) both;font-size:calc(var(--u)*4);line-height:1.1;user-select:none;-webkit-user-select:none}
#ops #grand.xcard .leaf>*{position:absolute;margin:0}
#ops #grand.xcard small{left:27%;right:27%;top:5.1%;height:5%;display:grid;place-items:center;white-space:nowrap;font:700 calc(var(--u)*3.500)/1 system-ui;color:#e6ebf2;text-shadow:0 1px 2px #000}
#ops #grand.xcard h2{padding:0 .12em;left:7%;right:7%;top:12%;height:9%;display:grid;place-items:center;white-space:nowrap;font:italic 900 calc(var(--u)*min(10.500,126/var(--len)))/1 system-ui;letter-spacing:-.01em;color:transparent;background:linear-gradient(#fff6c9 22%,#ffd65a 45%,#f0a01e 56%,#ffdf7d 78%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 calc(var(--u)*.500) 0 #5c0a0a) drop-shadow(0 0 calc(var(--u)*1.500) #ff9a3acc);text-shadow:none;transform:rotate(-1.500deg);animation:none}
#ops #grand.xcard .rays{left:50%;top:42%;width:120%;aspect-ratio:1;margin:-60% 0 0 -60%;background:repeating-conic-gradient(#ffd98030 0 6deg,transparent 6deg 17deg);-webkit-mask:radial-gradient(circle closest-side,#000 12%,transparent 92%);mask:radial-gradient(circle closest-side,#000 12%,transparent 92%);animation:xturn 50s linear infinite}
#ops #grand.xcard .gift{left:24.500%;top:22.500%;width:52%;aspect-ratio:560/540;animation:xbob 3s ease-in-out infinite;filter:drop-shadow(0 calc(var(--u)*1.600) calc(var(--u)*1.400) #0a1024aa)}
#ops #grand.xcard .gift img{position:absolute;left:0;top:0;width:100%;height:auto}
#ops #grand.xcard .beam{position:absolute;left:-12%;right:-12%;bottom:44%;height:120%;opacity:0;background:linear-gradient(#ffe9a800,#ffe08acc 85%,#fff6d8);clip-path:polygon(0 0,100% 0,72% 100%,28% 100%);filter:blur(calc(var(--u)*1.200))}
#ops #grand.xcard.open .gift{animation:xshake .7s ease-in-out infinite}
#ops #grand.xcard p{left:24%;right:24%;top:62.600%;height:5%;max-width:none;display:grid;place-items:center;grid-auto-flow:column;justify-content:center;gap:.3em;white-space:nowrap;font:700 calc(var(--u)*4.400)/1 system-ui;color:#e8edf4;text-shadow:0 1px 2px #000}
#ops #grand.xcard p b{color:#ffd24a;font:inherit}
#ops #grand.xcard .count{left:8.400%;right:8%;top:69.700%;height:10%;display:grid;grid-template-columns:repeat(4,1fr);gap:1.300%}
#ops #grand.xcard .count span{display:grid;align-content:center;justify-items:center;gap:calc(var(--u)*.500)}
#ops #grand.xcard .count b{font:900 calc(var(--u)*8.600)/1 system-ui;font-variant-numeric:tabular-nums;color:transparent;background:linear-gradient(#fff3b8 15%,#ffc93f 60%,#f2a71f);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 2px 1px #3a0206)}
#ops #grand.xcard .count em{font:600 calc(var(--u)*3)/1 system-ui;color:#ffe9e2;font-style:normal;text-shadow:0 1px 2px #300}
#ops #grand.xcard .gold{left:19.800%;top:83.400%;width:60.200%;height:9.200%;min-width:0;min-height:0;padding:0;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*2);border:0;border-image:none;border-radius:calc(var(--u)*2.500);background:none;box-shadow:none;color:#2c1603;font:800 calc(var(--u)*5)/1 system-ui;text-shadow:0 1px #ffe9a0;clip-path:none;cursor:pointer}
#ops #grand.xcard .gold::before,#ops #grand.xcard .gold::after{display:none}
#ops #grand.xcard .gold:active{transform:scale(.97);background:#00000022}
#ops #grand.xcard .gold svg{width:calc(var(--u)*6);height:calc(var(--u)*6);fill:currentColor;flex:none}
#ops #grand.xcard .quit{right:1.500%;top:1.200%;width:max(44px,calc(var(--u)*11));height:max(44px,calc(var(--u)*11));min-width:0;min-height:0;padding:0;border:2px solid #f3c765;border-image:none;border-radius:50%;background:#0b1424e6;box-shadow:0 0 12px #000a;color:#ffe9b0;font:700 calc(max(18px,var(--u)*4.800))/1 system-ui;text-shadow:none;z-index:5;clip-path:none}
#ops #grand.xcard .quit::before,#ops #grand.xcard .quit::after{display:none}#ops #grand.xcard .quit[hidden]{display:none}
#ops #grand.xcard .fl{top:-3%;width:calc(var(--s)*.22*var(--u));height:calc(var(--s)*.22*var(--u));border-radius:50%;background:#fff;opacity:.8;pointer-events:none;animation:xfall calc(6s + var(--n)*.37s) linear calc(var(--n)*-.83s) infinite}
#ops #grand.xcard .lt{width:calc(var(--u)*9);height:calc(var(--u)*9);margin:calc(var(--u)*-4.500);background:radial-gradient(circle,#fff3c4 0,#ffc34aaa 16%,#ff9a2a33 40%,transparent 66%);pointer-events:none;animation:xblink 2.400s ease-in-out calc(var(--n)*-.71s) infinite}
#ops #grand.xcard.burst .gift{animation:none}
#ops #grand.xcard.burst .lid{animation:xlid 1s cubic-bezier(.3,.1,.6,1) both}
#ops #grand.xcard.burst .beam{animation:xbeam 1.300s .15s ease-out both}
#ops #grand.xcard.burst .gift{animation:xsink .5s 1.050s ease-in both}
#ops #grand.xcard .cf{left:50%;top:44%;width:calc(var(--w)*var(--u));height:calc(var(--w)*1.700*var(--u));pointer-events:none;animation:xconf 2.300s cubic-bezier(.12,.7,.4,1) var(--d) both}
#ops #grand.xcard .squad{left:33%;top:22.500%;width:34%;animation:xpop .6s 1.150s cubic-bezier(.2,1.5,.4,1) both}
#ops #grand.xcard .squad img{display:block;filter:brightness(1.35) contrast(1.05);width:100%;border-radius:calc(var(--u)*2);box-shadow:0 0 calc(var(--u)*8) #ffcf6b}
#ops #grand.xcard .squad b{position:absolute;inset:auto 0 0;padding:calc(var(--u)*5) 2px calc(var(--u)*1.500);border-radius:0 0 calc(var(--u)*2) calc(var(--u)*2);text-align:center;font:800 calc(var(--u)*3.200)/1.1 system-ui;color:#ffe08a;background:linear-gradient(transparent,#060b0ef2)}
#ops #grand.xcard .goods{left:8%;right:8%;top:69.300%;height:11.500%;display:grid;grid-template-columns:repeat(5,1fr);gap:1.200%}
#ops #grand.xcard .goods span{display:grid;align-content:center;justify-items:center;gap:calc(var(--u)*.800);border:1px solid #ffcf6b88;border-radius:calc(var(--u)*2);background:#2a060af5;color:#ffe9b0;font:800 calc(var(--u)*4)/1 system-ui;animation:xpop .5s calc(1.450s + var(--i)*.26s) cubic-bezier(.2,1.6,.4,1) both}
#ops #grand.xcard .goods svg{width:calc(var(--u)*7.500);height:calc(var(--u)*7.500)}
#ops #grand.xcard.burst .count{display:none}
#ops #grand.xcard .note{left:18%;width:64%;max-width:none;top:94%;text-align:center;font:600 calc(var(--u)*2.600)/1.15 system-ui;font-style:normal;color:#dfe8f4;text-shadow:0 1px 2px #000}
#ops #grand.xcard .note.big,#ops #grand.xcard.tree .note{left:9%;right:auto;width:82%;max-width:none;top:69.500%;height:10.500%;display:grid;place-items:center;padding:0 3%;box-sizing:border-box;border:1px solid #ffcf6b88;border-radius:calc(var(--u)*2);background:#2a060af5;color:#ffeccb;font-size:calc(var(--u)*4)}
#ops #grand.xcard .toy{left:31%;top:25%;width:38%;aspect-ratio:1;display:grid;place-items:center;cursor:pointer;animation:xswing 2.600s ease-in-out infinite;transform-origin:50% -10%}
#ops #grand.xcard .toy i{width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 32% 26%,#fff 0 4%,#ff9c8c 9%,#e3202b 34%,#8d0a14 72%,#4c0308);box-shadow:0 calc(var(--u)*2) calc(var(--u)*4) #000a,0 0 calc(var(--u)*9) #ffb94788,inset 0 calc(var(--u)*-2) calc(var(--u)*4) #ff6a5a66;position:relative}
#ops #grand.xcard .toy i::before{content:"";position:absolute;left:39%;top:-9%;width:22%;height:13%;border-radius:20% 20% 0 0;background:linear-gradient(90deg,#9c6a16,#ffe08a 45%,#b67c1c);box-shadow:0 calc(var(--u)*-3.200) 0 calc(var(--u)*-1.700) #ffd873}
#ops #grand.xcard .toy i::after{content:"❄";position:absolute;inset:0;display:grid;place-items:center;font:calc(var(--u)*19)/1 system-ui;color:#ffe3a0;text-shadow:0 0 12px #ffb947}
#ops #grand.xcard .toy span{display:grid;justify-items:center;gap:calc(var(--u)*2);animation:xpop .6s cubic-bezier(.2,1.6,.4,1) both}
#ops #grand.xcard .toy svg{width:calc(var(--u)*24);height:calc(var(--u)*24);filter:drop-shadow(0 0 calc(var(--u)*4) #ffd66b)}
#ops #grand.xcard .toy b{font:900 calc(var(--u)*11)/1 system-ui;color:#ffe08a;text-shadow:0 2px 0 #5b1207,0 0 14px #ffb947}
#ops #grand.xcard.tree.burst .toy{animation:none}
@keyframes xturn{to{transform:rotate(1turn)}}@keyframes xbob{50%{transform:translateY(calc(var(--u)*-1.500))}}@keyframes xshake{25%{transform:rotate(-2.500deg) translateY(calc(var(--u)*-1))}75%{transform:rotate(2.500deg) translateY(calc(var(--u)*-1))}}@keyframes xswing{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes xfall{to{transform:translate(18px,calc(var(--u)*140))}}@keyframes xblink{0%,100%{opacity:.95}50%{opacity:.15}}
@keyframes xlid{0%{transform:none}14%{transform:translateY(calc(var(--u)*2)) scale(1.03,.96)}100%{transform:translate(calc(var(--u)*26),calc(var(--u)*-62)) rotate(58deg)}}
@keyframes xbeam{0%{opacity:0;transform:scaleY(.2);transform-origin:50% 100%}25%{opacity:1;transform:none;transform-origin:50% 100%}100%{opacity:0;transform-origin:50% 100%}}
@keyframes xsink{to{opacity:0;transform:translateY(calc(var(--u)*7)) scale(.72)}}
@keyframes xpop{from{opacity:0;transform:translateY(calc(var(--u)*9)) scale(.2)}}
@keyframes xconf{0%{opacity:0;transform:none}8%{opacity:1}55%{opacity:1}100%{opacity:0;transform:translate(calc(var(--x)*var(--u)),calc(var(--y)*var(--u) + var(--u)*46)) rotate(var(--r))}}
#ops #mapSanta{position:fixed;z-index:6;min-height:0;margin:0;padding:0 7% 0 29%;display:grid;place-items:center;border:0;border-image:none;border-radius:0;clip-path:none;background:url("img/winter/btn-plate.webp") center/100% 100% no-repeat;box-shadow:none;filter:drop-shadow(0 3px 5px #0009);color:#fff3d6;font-weight:900;font-family:system-ui;line-height:1;letter-spacing:0;white-space:nowrap;text-align:center}
#ops #mapSanta::before,#ops #mapSanta::after{display:none}
#ops #mapSanta span{position:relative;text-shadow:0 1px 0 #d9a24a,0 2px 3px #3a0004,0 0 6px #3a0004}
#ops #mapSanta b{position:absolute;left:4.5%;top:7%;width:23%;aspect-ratio:200/165;background:url("img/winter/btn-hat.webp") center/contain no-repeat;transform-origin:45% 92%;animation:xhat 3.2s ease-in-out infinite;z-index:1}
#ops #mapSanta s{position:absolute;inset:9% 3%;overflow:hidden;clip-path:polygon(7% 0,93% 0,100% 28%,100% 72%,93% 100%,7% 100%,0 72%,0 28%)}
#ops #mapSanta s::after{content:'';position:absolute;top:-20%;bottom:-20%;left:0;width:22%;background:linear-gradient(90deg,#fff0,#fff9 50%,#fff0);transform:translateX(-160%) skewX(-28deg);animation:xglare 4.2s ease-in-out infinite}
#ops #mapSanta:active{transform:scale(.96)}
#ops #mapSanta u{display:none}
#ops #mapSanta.gift u{display:block;position:absolute;right:-2%;top:-24%;width:20%;aspect-ratio:1;background:url("img/winter/btn-gift.webp") center/contain no-repeat;filter:drop-shadow(0 0 5px #35ff8a);animation:xhop 2.4s ease-in-out infinite}
@keyframes xglare{0%,45%{transform:translateX(-160%) skewX(-28deg)}85%,100%{transform:translateX(560%) skewX(-28deg)}}@keyframes xhop{0%,60%,100%{transform:none}70%{transform:translateY(-14%) scale(1.1)}80%{transform:none}88%{transform:translateY(-6%)}}
.regionMode:has(#ops #sheet.open) #ops #mapSanta,.worldOverview #ops #mapSanta,.regionMode:has(#ops #baseMenu:not([hidden])) #ops #mapSanta{visibility:hidden}
@keyframes xhat{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}
[data-fx=low] #ops #grand.xcard .lt{animation:none}
@media(prefers-reduced-motion:reduce){#ops #grand.xcard .fl,#ops #grand.xcard .lt,#ops #grand.xcard .rays,#ops #grand.xcard .gift,#ops #grand.xcard .toy{animation:none}}`;document.head.append(css);
// «Хо-хо-хо» при первом входе после включения зимы — один раз. Телефон разрешает звук только после касания, поэтому ждём его.
function greet(){
 try{if(localStorage.getItem('ab_hoho')==='27')return}catch{return}
 const run=setInterval(()=>{if(!hasVoice('hoho',lang)||!canSpeak()||speaking()||document.hidden)return;clearInterval(run);try{localStorage.setItem('ab_hoho','27')}catch{}say('hoho',lang)},120);
}
export function start(k){kit=k;settle();setInterval(settle,500);greet()}
// Для проверки: где стоит подарок.
export const giftAt=()=>box.visible?[box.position.x,box.position.z]:null;
