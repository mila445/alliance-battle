// Лимитированные статуэтки: майор Грач в золоте, серебре и бронзе (3D-модель по картинке Куна). Просто украшение, силы не дают.
// Сама модель — models/grach.bin, её собирает tools/statue.py: металл с постаментом, перчатка, жетон. Бриллиантовая перчатка только у золотого.
// Видит их только тот, кому сервер прислал view.statue: остальным этот файл даже не загружается. Витрина — js/statue-show.js.
import {THREE as T,scene,camera,updaters} from './core.js';
import {freeCells} from './sector.js';
import {bare} from './winter.js';
const {sin,cos,PI,abs,hypot}=Math,tau=2*PI;
const LAMP=[1,.8,.45],V=(x,y,z)=>new T.Vector3(x,y,z);
// Отражение неба и земли нарисовано: поворачиваешь базу — блики едут по граням, а телефону это почти ничего не стоит.
const METALS={
 gold:{sky:['#ffe58a','#f7bf3a','#d48f14','#a5650a','#6b3d05','#4a2803','#8a5210'],spots:['255,250,215','255,214,110','255,190,80'],line:[.12,.85,1],glint:[1,.86,.5],gain:1.5,star:0xfff1c0},
 silver:{sky:['#fbfdff','#dbe5ef','#a9b7c6','#74869a','#46566a','#2b3748','#6d7f93'],spots:['255,255,255','225,238,255','190,212,235'],line:[.6,.85,1],glint:[.85,.95,1],gain:1.55,star:0xe8f4ff,plain:1},
 bronze:{sky:['#ffcf9e','#df935a','#ad5f2a','#7c3e17','#50260d','#331606','#753a16'],spots:['255,232,205','255,180,120','235,140,80'],line:[1,.5,.14],glint:[1,.7,.42],gain:1.35,star:0xffd9b0}
};
export const KINDS=Object.keys(METALS);
function shine({sky,spots}){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const b=g.createLinearGradient(20,0,100,128);[0,.16,.34,.5,.66,.82,1].forEach((k,i)=>b.addColorStop(k,sky[i]));g.fillStyle=b;g.fillRect(0,0,128,128);
 const spot=(x,y,r,c,a)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,'rgba('+c+','+a+')');f.addColorStop(1,'rgba('+c+',0)');g.fillStyle=f;g.fillRect(0,0,128,128)};
 spot(44,32,27,spots[0],1);spot(106,66,20,spots[1],.75);spot(64,120,22,spots[2],.45);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
// Бриллиант: холодные грани, резкие белые и голубые пятна.
function frost(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#8fb9dc';g.fillRect(0,0,128,128);
 let r=11;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,tint=['#ffffff','#eaf7ff','#bfe2f8','#6fa3cf','#4d7fb0','#d9d2f5','#fff3d6'];
 for(let i=0;i<70;i++){const a=rnd()*tau,q=Math.sqrt(rnd())*62,x=64+cos(a)*q,y=64+sin(a)*q;g.fillStyle=tint[(rnd()*tint.length)|0];g.beginPath();for(let k=0;k<3;k++){const e=rnd()*tau,w=8+rnd()*16;g.lineTo(x+cos(e)*w,y+sin(e)*w)}g.fill()}
 const f=g.createRadialGradient(42,34,0,42,34,34);f.addColorStop(0,'rgba(255,255,255,.95)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,128,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const glow={value:-99},beat={value:1},PALM=[-2.2,0,1.12];let shapes=null;
// Полоса света бежит снизу вверх, линия на постаменте светится сама, чёрные части чёрные в любом металле.
function metal(map,m){
 const k=bare(new T.MeshMatcapMaterial({matcap:map,vertexColors:true}));k.color.setScalar(m.gain);
 const line={value:V(...m.line)},glint={value:V(...m.glint)},plain={value:m.plain||0};
 k.onBeforeCompile=s=>{Object.assign(s.uniforms,{uGlow:glow,uBeat:beat,uLine:line,uGlint:glint,uPlain:plain});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vRun;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRun=position.y+position.x*.45;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vRun;uniform float uGlow,uBeat,uPlain;uniform vec3 uLine,uGlint;')
   .replace('#include <color_fragment>','bool coal=vColor.b>vColor.r*3.&&vColor.a<.5;diffuseColor.rgb*=coal?vec3(.045,.05,.062):mix(vColor.rgb,vec3(vColor.r),uPlain);')
   .replace('#include <opaque_fragment>','if(coal)outgoingLight=vec3(dot(outgoingLight,vec3(.4)));else outgoingLight+=uGlint*pow(max(0.,1.-abs(vRun-uGlow)*1.5),1.5)*.5*step(.12,vColor.r);\noutgoingLight=mix(outgoingLight,uLine*uBeat,vColor.a);\n#include <opaque_fragment>')};
 k.customProgramCacheKey=()=>'statue';return k;
}
async function load(){
 const r=await fetch(new URL('../models/grach.bin'+new URL(import.meta.url).search,import.meta.url));if(!r.ok)throw Error('statue '+r.status);
 const data=await r.arrayBuffer(),view=new DataView(data);let at=0;
 const next=()=>{
  const nv=view.getUint32(at,true),ni=view.getUint32(at+4,true),top=view.getFloat32(at+8,true),g=new T.BufferGeometry();at+=12;
  const put=(name,A)=>{g.setAttribute(name,new T.BufferAttribute(new A(data,at,nv*4),4,true));at+=nv*4*A.BYTES_PER_ELEMENT};
  put('position',Int16Array);put('normal',Int8Array);put('color',Uint8Array);
  g.setIndex(new T.BufferAttribute(new Uint16Array(data,at,ni),1));at+=(ni+(ni&1))*2;g.boundingSphere=new T.Sphere(V(),1.75);return [g,top];
 };
 shapes=[next(),next(),next()];
}
const paint={};let ice=null;
// Одна модель на все статуэтки: разные только материалы.
export function figure(kind){
 const lit=paint[kind]??=metal(shine(METALS[kind]),METALS[kind]);if(kind==='gold')ice??=metal(frost(),{...METALS.gold,gain:1.35});
 const box=new T.Group(),coin=new T.Group();box.name='statue:'+kind;box.kind=kind;box.coin=coin;box.burst=-9;
 [['statueBody',lit],['statueGlove',kind==='gold'?ice:lit],['statueCoin',lit]].forEach(([name,mat],i)=>{
  const [g,top]=shapes[i],m=new T.Mesh(g,mat);m.name=name;m.castShadow=true;m.raycast=()=>{};m.scale.setScalar(top);(i===2?coin:box).add(m)});
 box.add(coin);return box;
}
// Жетон парит над ладонью и крутится; после нажатия — быстрее.
export function float(box,t){
 const f=t-box.burst;box.coin.position.set(PALM[0],8.05+sin(t*1.6)*.1,PALM[2]);box.coin.rotation.y=(t*.9+(f<1.8?6*(1-(1-f/1.8)**3):6))%tau;
}
// Блик раз в пять секунд, по нажатию — сразу.
export function shimmer(t,burst=-9){const f=t-burst,run=f<1.6?f/1.6:(t%5)/1.5;glow.value=run<1?-2+run*13:-99;beat.value=.85+.25*sin(t*2.2)}
// Искры-звёздочки: одна сетка на все статуэтки, на «Экономной» их нет.
const STARS=[[-.95,7.6,.7],[.4,8.7,.6],[1.9,6.5,.5],[-1.5,6.4,.6],[.3,6.3,1.1],[1.1,4.7,1],[-1,4.6,1],[2.1,1.4,1.9],[-2.1,1.4,1.9],[.3,6.5,-1],[-2.5,7.1,1.35],[-1.9,6.75,1.5]];
let ray=null;
function rayMap(){
 if(ray)return ray;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);
 const f=g.createRadialGradient(0,0,0,0,0,14);f.addColorStop(0,'rgba(255,255,255,1)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(-32,-32,64,64);
 g.fillStyle='#fff';g.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?3.2:30;g.lineTo(cos(a)*r,sin(a)*r)}g.fill();
 ray=new T.CanvasTexture(c);ray.colorSpace=T.SRGBColorSpace;return ray;
}
const m4=new T.Matrix4(),pos=V(),size=V(),roll=new T.Quaternion(),face=new T.Quaternion(),axis=V(0,0,1),tone=new T.Color();
export function sparkles(world,most){
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:rayMap(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),STARS.length*most);
 m.name='statueStars';m.frustumCulled=false;m.raycast=()=>{};m.renderOrder=6;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,tone);world.add(m);
 return (boxes,t,cam)=>{
  const rich=document.documentElement.dataset.fx!=='low'&&boxes.length>0;m.visible=rich;if(!rich)return;
  face.copy(cam.quaternion);let n=0;
  for(const b of boxes){
   const f=t-b.burst,big=f<1.8?1.7*(1-f/1.8):0,shift=b.kind.length*.31;tone.set(METALS[b.kind].star);
   STARS.forEach((p,i)=>{const w=(t*.42+i*.377+shift)%1,k=Math.max(w<.3?sin(w/.3*PI):0,big*abs(sin(i*1.7+f*6)));if(k<.02)return;
    size.setScalar(k*(.8+.35*(i%3))*b.scale.x);roll.setFromAxisAngle(axis,t*.5+i).premultiply(face);b.localToWorld(pos.set(...p));m.setMatrixAt(n,m4.compose(pos,roll,size));m.setColorAt(n++,tone)});
  }
  m.count=n;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
 };
}
// ---------- на базе ----------
let state=()=>null,now=0,tryOn=null,twinkle=null;
const own=new Map(),shown=()=>[...own.values()].filter(b=>b.visible);
const free=()=>freeCells()?.filter(c=>String(c)!==scene.userData.giftCell);
const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
// Просторная клетка у штаба, не вплотную к другой статуэтке.
function choose(list,taken){
 const has=new Set(list.map(String)),room=([a,b])=>{let n=0;for(let x=-1;x<2;x++)for(let z=-1;z<2;z++)n+=has.has(String([a+x,b+z]));return n};
 const hq=state().sites.hq,rank=p=>abs(hypot(p[0]-hq.x,p[1]-hq.z)-2.2)+(9-room(p))*.35-(p[0]+p[1])*.1+taken.reduce((n,q)=>n+(Math.max(abs(p[0]-q[0]),abs(p[1]-q[1]))<2?1.5:0),0);
 return list.filter(p=>!taken.some(q=>same(p,q))).sort((p,q)=>rank(p)-rank(q))[0]||null;
}
function settle(){
 const s=state(),here=s?.statue&&!document.body.classList.contains('visiting');
 if(!here&&tryOn)finish();
 const want=!here?[]:tryOn?[tryOn]:(s.statue.stand||[]).filter(k=>METALS[k]);
 const list=want.length?free():[];if(!list)return;
 for(const [k,b] of own)if(!want.includes(k))b.visible=false;
 const taken=[];
 for(const k of want){
  let b=own.get(k);if(!b){own.set(k,b=figure(k));b.visible=false;scene.add(b)}
  // Построили на её клетке — статуэтка переезжает на другую свободную.
  const mine=tryOn?b.trial:b.cell,ok=mine&&list.some(c=>same(c,mine))&&!taken.some(c=>same(c,mine)),cell=ok?mine:choose(list,taken);
  if(tryOn)b.trial=cell;else b.cell=cell;
  if(!cell){b.visible=false;continue}
  taken.push(cell);if(!b.visible||!ok)b.burst=now;b.visible=true;b.position.set(cell[0]*5,0,cell[1]*5);
 }
 scene.userData.statueCells=taken.map(String);
}
let ended=null;
// Предпросмотр: на базе стоит только выбранная, видит её один игрок, на сервер ничего не уходит.
export function trial(kind,done){
 const first=!tryOn,old=own.get(tryOn)?.trial;tryOn=kind;ended=done||ended;settle();const b=own.get(kind);
 if(!b?.visible){tryOn=null;ended=null;settle();return false}
 if(!first&&old){b.trial=old;settle()}
 b.burst=now;look(b);return true;
}
export function finish(){if(!tryOn)return;const f=ended;for(const b of own.values())b.trial=null;tryOn=ended=null;settle();f?.()}
const look=b=>dispatchEvent(new CustomEvent('look-at',{detail:{x:b.position.x-1.5,z:b.position.z-1.5}}));
// Ночью у постаментов горит своя подсветка.
scene.userData.statueLight=(night,warm)=>{if(night.level<.2)return;const k=night.level;for(const {position:p} of shown()){night.spot(p.x,5.6,p.z,7,LAMP,.9*k);night.spot(p.x,5,p.z,5.4,LAMP,.8*k);night.spot(p.x+2.4,.4,p.z+2.4,5,warm,.6*k)}};
updaters.push(t=>{
 now=t;const list=shown();if(!twinkle)return;if(!list.length){twinkle(list,t,camera);return}
 shimmer(t,Math.max(...list.map(b=>b.burst)));
 // Пока игрок строит, статуэтки уменьшаются и не закрывают клетки.
 const goal=scene.userData.edit?.4:1;
 for(const b of list){const k=b.scale.x+(goal-b.scale.x)*.15;b.scale.setScalar(abs(k-goal)<.004?goal:k);b.updateMatrixWorld();float(b,t)}
 twinkle(list,t,camera);
});
const ball=new T.Sphere(V(),2.4),hit=V(),ground=new T.Plane(V(0,1,0),0);
scene.userData.statuePick=ray=>{
 if(document.querySelector('#grand'))return false;let best=null,far=1e9;
 for(const b of shown())for(const y of [2.4,6.2]){ball.center.set(b.position.x,y,b.position.z);if(ray.intersectSphere(ball,hit)){const d=hit.distanceToSquared(ray.origin);if(d<far){far=d;best=b}}}
 if(best){best.burst=now;return true}
 // В предпросмотре нажатие на свободную клетку переставляет статуэтку, а здания не открываются.
 if(!tryOn)return false;
 if(ray.intersectPlane(ground,hit)){const c=[Math.floor(hit.x/5)+.5,Math.floor(hit.z/5)+.5];if(free()?.some(p=>same(p,c))){const b=own.get(tryOn);b.trial=c;settle();b.burst=now}}
 return true;
};
export async function start(get,kit){
 state=get;await load();twinkle=sparkles(scene,KINDS.length);settle();setInterval(settle,400);
 (await import('./statue-show.js')).open(kit,get);
}
