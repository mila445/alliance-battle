// Новогодний подарок на базе (картинка Куна): стоит на свободной клетке у всех со штабом нужного уровня.
// Нажал — Грач говорит, потом открытка с отсчётом. С 1 января подарок открывается, награду выдаёт сервер (op xmas).
import {THREE as T,scene,updaters} from './core.js';
import {bare} from './winter.js';
import {clay,blob} from './winter-life.js';
import {freeCells} from './sector.js';
import {speech} from './tutor.js';
import {launch} from './fireworks.js';
import {AMBER,LAMP} from './winter-night.js';
import {tr} from './i18n.js';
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
 if(!here){box.visible=false;return}
 const list=freeCells();if(!list)return;
 if(!spot||!list.some(([a,b])=>a===spot[0]&&b===spot[1])){
  // Лучше просторное место перед штабом: видно с порога и ничего не заслоняет.
  const has=new Set(list.map(String)),room=([a,b])=>{let n=0;for(let x=-1;x<2;x++)for(let z=-1;z<2;z++)n+=has.has(String([a+x,b+z]));return n};
  const rank=p=>abs(hypot(...p)-2.9)+(9-room(p))*.3-(p[0]+p[1])*.12;
  const best=list.sort((p,q)=>rank(p)-rank(q))[0],was=spot;
  // Свободных клеток нет — встаёт на кромке у забора, где не строят.
  spot=best||[5.28,3.9];if(was)hop=now;box.position.set(spot[0]*5,0,spot[1]*5);
 }
 box.visible=true;
}
const ball=new T.Sphere(new T.Vector3(),2.15);
scene.userData.extraPick=ray=>{
 if(!box.visible||document.querySelector('#grand'))return false;
 ball.center.set(box.position.x,1.7,box.position.z);if(!ray.intersectsSphere(ball))return false;
 hop=now;const open=ready(state().xmas);kit.sound('confirmation');speech(open?'xmas2':'xmas1',()=>card(open));return true;
};
updaters.push(t=>{now=t;if(!box.visible)return;
 // Лежит спокойно, изредка подпрыгивает, а когда пора открывать — всё время приплясывает.
 const b=box.children[0],open=ready(state()?.xmas),f=(t-hop)/.7,j=f<1?sin(f*PI):open?abs(sin(t*3.2))*.5:Math.max(0,sin(t*7))*(t%9<.45?.35:0);
 b.position.y=.33+j*1.1;b.rotation.y=(j?sin(t*9)*.07:0);b.scale.set(1+(j<.12&&f<1?.05:0),1-(j<.12&&f<1?.07:0),1);
});
export function giftLight(night){if(!box.visible||night.level<.2)return;const k=night.level;night.spot(box.position.x,1.4,box.position.z,6.5,LAMP,.8*k);night.spot(box.position.x,1.6,box.position.z,3.6,AMBER,.6*k)}

// ---------- открытка ----------
const snow=()=>Array.from({length:16},(_,i)=>'<i class="fl" style="left:'+(i*6.4+2)+'%;--n:'+i+';--s:'+(4+i*7%5)+'px"></i>').join('');
const left=x=>{const n=Math.max(0,x.at-(state().now+performance.now()-seen)),s=Math.floor(n/1000);return [Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60]};
function sheet(html,cls){
 document.querySelector('#grand')?.remove();const el=document.createElement('div');el.id='grand';el.className='xcard '+cls;el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Новогодний подарок'));
 el.innerHTML='<div class="leaf">'+snow()+html+'</div>';kit.root.append(el);return el;
}
const brass=(label,cmd)=>kit.btn(label,cmd).replace('<button','<button class="brass"');
function card(open){
 const x=state()?.xmas;if(!x||x.taken)return;
 const pic='<div class="gift"><i></i><img alt="" src="img/winter/gift.webp"></div>';
 if(open||ready(x)){
  const el=sheet('<small>'+tr('Подарок от майора Грача')+'</small><h2>'+tr('С Новым годом!')+'</h2>'+pic+'<p>'+tr('Подарок можно открыть')+'</p>'+brass(tr('Открыть подарок'),'xmasOpen'),'open');
  el.querySelector('.brass').onclick=async e=>{e.stopPropagation();e.currentTarget.disabled=true;if(await kit.send({op:'xmas'}))prize();else el.remove()};
  kit.sound('reward');return;
 }
 const el=sheet('<small>'+tr('Подарок от майора Грача')+'</small><h2>'+tr('С наступающим!')+'</h2>'+pic+'<p>'+tr('Откроется 1 января')+'</p><div class="count">'+['дней','часов','минут','секунд'].map(k=>'<span><b>00</b><em>'+tr(k)+'</em></span>').join('')+'</div>'+brass(tr('Жду праздника'),'grand'),'');
 const cells=[...el.querySelectorAll('.count b')],tick=()=>{if(!el.isConnected)return clearInterval(run);left(x).forEach((n,i)=>{const v=String(n).padStart(2,'0');if(cells[i].textContent!==v)cells[i].textContent=v});if(ready(x)){clearInterval(run);card(true)}},run=setInterval(tick,250);tick();
}
function prize(){
 const x=state().xmas,u=kit.unit(x.squad[0]),cell=(icon,n)=>'<span>'+icon+'<b>'+kit.fmt(n)+'</b></span>';
 sheet('<h2>'+tr('Подарок открыт!')+'</h2><div class="squad"><img alt="" src="'+u.image+'"><b>'+tr(u.name)+' × '+x.squad[1]+'</b></div><div class="goods">'+cell(kit.art('tokens'),x.tokens)+cell(kit.art('steel'),x.steel)+['fuel','energy','food'].map(r=>cell(kit.art(r),x.goods)).join('')+'</div><p>'+tr('Припасы ждут в рюкзаке')+(x.kept?'. '+tr('Спецназ ждёт в рюкзаке: не хватило мест'):'')+'</p>'+brass(tr('Отлично!'),'grand'),'won');
 kit.sound('win');kit.pulse?.('medium');const at={key:'hq',x:box.position.x,z:box.position.z};launch(at,now+.2);
}
const css=document.createElement('style');css.textContent=`
#ops #grand.xcard{background:#050b18d9;padding:14px}
#ops #grand.xcard>.leaf{position:relative;width:min(100%,380px);max-height:92dvh;overflow:hidden;box-sizing:border-box;display:grid;justify-items:center;gap:8px;padding:26px 18px 20px;border:12px solid transparent;border-image:var(--fest) 96/24px/4px round;border-radius:14px;background:radial-gradient(ellipse 90% 46% at 50% 47%,#ffd98a3d,transparent 70%),linear-gradient(#0c1c40,#1b3a74 62%,#dfeaf7 62.3%,#f8fbff) padding-box;animation:drop .5s cubic-bezier(.2,1.2,.4,1) both}
#ops #grand.xcard small{display:block;text-align:center;font:700 13px/1.2 system-ui;letter-spacing:.06em;color:#bcd4f5}
#ops #grand.xcard h2{margin:0;white-space:nowrap;font-size:clamp(24px,8.4vw,36px);color:#fff;text-shadow:0 2px 0 #a3131c,0 0 24px #ff5a4a;animation:none}
#ops #grand.xcard .gift{position:relative;width:min(58vw,218px,30dvh);margin:2px 0 4px;animation:xbob 2.8s ease-in-out infinite}
#ops #grand.xcard .gift img{position:relative;display:block;width:100%;filter:drop-shadow(0 12px 12px #0b1c3a88)}
#ops #grand.xcard .gift i{position:absolute;inset:-26%;background:radial-gradient(circle,#ffe39a88,#ffc85a33 45%,transparent 68%)}
#ops #grand.xcard.open .gift{animation:xshake .7s ease-in-out infinite}
#ops #grand.xcard p{font-weight:800;font-size:17px;line-height:1.25;color:#17335f}
#ops #grand.xcard .count{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;width:100%}
#ops #grand.xcard .count span{display:grid;justify-items:center;padding:7px 2px 6px;border-radius:9px;background:linear-gradient(#c81f2a,#8d0f18);box-shadow:inset 0 1px #ff8a80aa,0 3px 8px #0b1c3a55}
#ops #grand.xcard .count b{font:800 clamp(23px,7.4vw,31px)/1 system-ui;font-variant-numeric:tabular-nums;color:#fff}
#ops #grand.xcard .count em{margin-top:3px;font:600 11px/1.1 system-ui;color:#ffd9d2}
#ops #grand.xcard .brass{margin-top:6px}
#ops #grand.xcard .fl{position:absolute;top:-12px;width:var(--s);height:var(--s);border-radius:50%;background:#fff;opacity:.85;pointer-events:none;animation:xfall calc(5s + var(--n)*.37s) linear calc(var(--n)*-.83s) infinite}
#ops #grand.xcard.won .squad{position:relative;width:min(44vw,166px,28dvh)}
#ops #grand.xcard.won .squad img{display:block;width:100%;border-radius:9px;box-shadow:0 0 34px #ffcf6b}
#ops #grand.xcard.won .squad b{position:absolute;inset:auto 0 0;padding:20px 4px 6px;border-radius:0 0 9px 9px;font-size:14px;color:#ffe08a;background:linear-gradient(transparent,#060b0ef2)}
#ops #grand.xcard .goods{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;width:100%}
#ops #grand.xcard .goods span{display:flex;align-items:center;gap:4px;padding:5px 9px;border-radius:9px;background:#0d1f3ff0;color:#fff;font-size:16px}
#ops #grand.xcard .goods svg{width:24px;height:24px}
@keyframes xbob{50%{transform:translateY(-7px)}}@keyframes xshake{25%{transform:rotate(-3deg) translateY(-4px)}75%{transform:rotate(3deg) translateY(-4px)}}@keyframes xfall{to{transform:translate(18px,96dvh)}}
[data-fx=low] #ops #grand.xcard .fl:nth-child(even){display:none}
@media(prefers-reduced-motion:reduce){#ops #grand.xcard *{animation:none!important}}`;document.head.append(css);
export function start(k){kit=k;settle();setInterval(settle,500)}
// Для проверки: где стоит подарок.
export const giftAt=()=>box.visible?[box.position.x,box.position.z]:null;
