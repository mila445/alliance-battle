import {syncTurrets} from "./walls.js";
import {art} from './insignia.js';
import {rebuildBatches} from './base-batches.js';
import './graveyard.js';
import {tr} from './i18n.js';
import { icon } from './topbar.js';
import { THREE,scene,camera,renderer,updaters,view,keepPrograms } from './core.js';
import { BUILDINGS as sites } from './labels.js';
import { rebuild } from './arrange.js';
import {Reader,snapshot} from './grab.js';
scene.userData.sectorV2=true;
const home=scene.userData.home=sites.find(b=>b.key==='hq');

import {movingModel} from './motion.js';
import {copyModel,facility} from './replicas.js';
const models=[...sites], originals=new Map();
for(const b of models)originals.set(b.key,{...b,pos:b.holder.position.clone()});
const templates=new Map();
for(const b of models){
 const kind=b.key.split(':')[0];
 if(!['wind','pump','barracks'].includes(kind))continue;
 const source=b.holder;
 templates.set(b.key,source);
 scene.remove(source);
 b.holder=movingModel(source,b.key);
 scene.add(b.holder);
}
updaters.push(t=>{
 for(const b of sites)b.holder?.animateParts?.(t);
});
const type=k=>k.split(':')[0];
let state,send,chosen,lastLayout,grid;
const tip=document.querySelector('#hint'),tool=document.querySelector('#build');
const rotate=document.createElement('button');
rotate.hidden=true;rotate.textContent='↻ 90°';tool.before(rotate);
// Закрытая земля: затемнённая рамка вокруг открытого участка и подпись, с какого штаба она откроется.
let land=null,landRadius=5;
function lockLand(s){
 const r=s.radius;if(land&&landRadius===r)return;
 const opened=land&&r>landRadius;landRadius=r;
 if(land){scene.remove(land);land.geometry.dispose();land.material.dispose()}
 const shape=new THREE.Shape([[-25,-25],[25,-25],[25,25],[-25,25]].map(p=>new THREE.Vector2(...p)));
 if(r<5)shape.holes.push(new THREE.Path([[-1,-1],[-1,1],[1,1],[1,-1]].map(p=>new THREE.Vector2(...p.map(v=>v*Math.min(24.9,5*r+5))))));
 land=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x20160c,transparent:true,opacity:.5,depthWrite:false}));
 land.position.y=.34;land.renderOrder=1;land.visible=r<5;scene.add(land);
 if(opened){tip.textContent=tr('Открыта новая земля');dispatchEvent(new CustomEvent('land-opened'))}
}
// В гостях показываем чужую базу. Свои обновления в это время не перерисовывают сцену.
let guest=null,foreign=false,was=false;
// Новый облик вида зданий: make(ключ) строит живую модель с animateParts. Прежние модели этого вида уходят со сцены.
const outfits=new Map();
export function dress(kind,make){
 outfits.set(kind,make);
 for(const b of models)if(type(b.key)===kind&&b.holder){
  const g=make(b.key);g.visible=b.holder.visible;g.position.copy(b.holder.position);scene.remove(b.holder);b.holder=g;scene.add(g);originals.set(b.key,{pos:new THREE.Vector3(0,.2,0),x:0,z:0});
 }
 lastLayout=null;const shown=guest;if(shown)visitBase(shown);else if(state)sync(state,send);
}
const outfit=key=>outfits.get(type(key))?.(key);
export function visitBase(base){
 guest=null;foreign=!!base;
 if(base){const view={...base,plans:{},steps:[]};sync(view,()=>{});guest=base}
}
export function sync(s,submit){
 if(guest)return;

 syncTurrets(s);
 // Чужая база и возвращение с неё — не улучшение.
 const same=!foreign&&!was;was=foreign;
 if(state&&same)for(const p of Object.values(s.sites)){
  if(state.sites[p.k]&&p.l>state.sites[p.k].l)bursts.set(p.k,0);
 }
 lockLand(s);
 state=s;send=submit;
 const layout=JSON.stringify(s.sites);if(lastLayout===layout)return;
 lastLayout=layout;
 if(!foreign){scene.userData.own={pid:s.pid,sites:s.sites};dispatchEvent(new CustomEvent('own-levels',{detail:scene.userData.own}))}
 sites.length=0;
 for(const b of models)b.holder.visible=false;
 for(const p of Object.values(s.sites)){
  const k=p.k,kind=type(k);
  let b=models.find(b=>b.key===k);
  if(!b){
   const own=outfit(k),proto=own?{pos:new THREE.Vector3(0,.2,0),x:0,z:0}:[originals.get(kind),originals.get(kind+':0')].find(p=>p?.holder);
   const source=templates.get(kind)||templates.get(kind+':0');
   const holder=own||(source?movingModel(source,k):proto?copyModel(proto.holder):facility(kind));
   b={holder,key:k,r:2.8};
   originals.set(k,proto||{pos:new THREE.Vector3(),x:0,z:0});
   models.push(b);scene.add(holder);
  }
  const orig=originals.get(k),g=b.holder;
  g.visible=true;b.x=p.x*5;b.z=p.z*5;
  g.rotation.y=-p.r*Math.PI/2;
  g.position.copy(orig.pos).sub(new THREE.Vector3(orig.x,0,orig.z)).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y);
  g.position.x+=b.x;g.position.z+=b.z;
  sites.push(b);
 }
 rebuild();rebuildBatches(sites);
}
const size=k=>k==='hq'?2:1;
// Свободные клетки участка: на одной из них зимой стоит подарок.
export function freeCells(){
 if(!state)return null;const r=state.radius,list=[];
 for(let x=-r+.5;x<r;x++)for(let z=-r+.5;z<r;z++)if(free('?',x,z))list.push([x,z]);
 return list;
}
function free(k,x,z){
 const w=size(k);
 if(Math.max(Math.abs(x),Math.abs(z))+w/2>state.radius)return false;
 for(let i=0;i<w;i++)for(let j=0;j<w;j++)if(state.blocked.includes([x-w/2+i,z-w/2+j].join(',')))return false;
 return !sites.some(b=>b.key!==k&&Math.max(Math.abs(b.x/5-x),Math.abs(b.z/5-z))<(w+size(b.key))/2);
}
// Новая постройка: полупрозрачный макет на клетке, ✓ списывает ресурсы, ✕ возвращает карточку в ленту.
// roam — здание уже переставили и ведём дальше: нажатие на другое здание выбирает его, а не меняет местами.
let roam=false,moving=false,later=null;
let pending=null,ghost=null,title=k=>k;
export function naming(f){title=f}
const confirmBar=document.createElement('div');confirmBar.id='confirmBuild';confirmBar.hidden=true;
confirmBar.innerHTML='<b></b><div><button class="no"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg><span></span></button><button class="yes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13L10 19L21 6"/></svg><span></span></button></div>';
document.body.append(confirmBar);
const anchor=new THREE.Vector3();
function setPending(k,x,z){
 const w=size(k);pending={k,x,z};
 if(!ghost){
  ghost=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x8affb7,transparent:true,opacity:.42,depthWrite:false}));
  ghost.renderOrder=6;scene.add(ghost);
 }
 ghost.scale.set(4.6*w,3.2,4.6*w);ghost.position.set(5*x,1.6,5*z);ghost.visible=true;
 confirmBar.querySelector('b').textContent=title(k);confirmBar.querySelector('.yes span').textContent=tr('Построить');confirmBar.querySelector('.no span').textContent=tr('Отмена');
 confirmBar.hidden=false;tip.textContent=tr('Выберите место и нажмите «Построить»');
}
updaters.push(t=>{
 if(!pending||confirmBar.hidden)return;
 anchor.set(5*pending.x,4.4,5*pending.z).project(camera);
 // Табличка держится над зданием, но не уходит за край экрана.
 const w=confirmBar.offsetWidth,h=confirmBar.offsetHeight,fit=(v,a,b)=>Math.round(Math.max(a,Math.min(b,v)));
 confirmBar.style.transform='translate('+fit((anchor.x+1)/2*view.w-w/2,8,view.w-w-8)+'px,'+fit((1-anchor.y)/2*view.h-h,150,view.h-h-90)+'px)';
 if(ghost)ghost.material.opacity=.32+.12*Math.sin(t*4);
});
confirmBar.querySelector('.yes').onclick=()=>{
 if(!pending)return;const {k,x,z}=pending;
 send({op:'build',k,x,z,r:0}).then(ok=>{if(ok){stop();dispatchEvent(new CustomEvent('built',{detail:k}))}});
};
confirmBar.querySelector('.no').onclick=()=>{stop();dispatchEvent(new CustomEvent('hammer',{detail:'build'}))};
function dropPending(){pending=null;confirmBar.hidden=true;if(ghost)ghost.visible=false}
// Золотая стрелка над зданием, которое сейчас двигаем.
let arrow=null;
function point(b){
 if(!arrow){
  // Плоская стрелка всегда повёрнута к игроку: золото, тёмный кант и блик сверху.
  const c=document.createElement('canvas');c.width=160;c.height=192;const g=c.getContext('2d'),fill=(y0,y1,...tones)=>{const f=g.createLinearGradient(0,y0,0,y1);tones.forEach((t,i)=>f.addColorStop(i/(tones.length-1),t));return f};
  const path=()=>{g.beginPath();g.moveTo(54,22);g.lineTo(106,22);g.lineTo(106,88);g.lineTo(142,88);g.lineTo(80,166);g.lineTo(18,88);g.lineTo(54,88);g.closePath()};
  g.lineJoin='round';path();g.shadowColor='#000a';g.shadowBlur=10;g.shadowOffsetY=4;g.lineWidth=26;g.strokeStyle='#14100a';g.stroke();g.shadowColor='transparent';
  path();g.lineWidth=13;g.strokeStyle=fill(20,166,'#fff0b8','#c98a1e');g.stroke();path();g.fillStyle=fill(22,166,'#ffe27a','#ffc02e','#f09a12');g.fill();
  g.save();path();g.clip();g.fillStyle='#ffffff59';g.beginPath();g.moveTo(54,22);g.lineTo(80,22);g.lineTo(80,166);g.lineTo(18,88);g.lineTo(54,88);g.fill();g.restore();
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  arrow=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));arrow.scale.set(3.1,3.72,1);arrow.center.set(.5,0);arrow.renderOrder=20;arrow.raycast=()=>{};scene.add(arrow);
 }
 arrow.userData.y=b.k==='hq'?9:3.6;arrow.position.set(b.x*5,arrow.userData.y,b.z*5);arrow.visible=true;
}
updaters.push(t=>{if(arrow?.visible){arrow.position.y=arrow.userData.y+Math.abs(Math.sin(t*3.4))*.8}});
function clear(){
 if(arrow)arrow.visible=false;
 if(grid){scene.remove(grid);grid.geometry.dispose();grid.material.map.dispose();grid.material.dispose();grid.dispose();grid=null}
 chosen=null;rotate.hidden=true;dropPending();
}
// Нажатие на карточку: здание само встаёт на ближайшую к центру свободную клетку.
export function autoPlace(k){
 if(!state)return false;
 place(k);
 const w=size(k),r=state.radius,cells=[];
 for(let x=-r+w/2;x<=r-w/2;x++)for(let z=-r+w/2;z<=r-w/2;z++)cells.push([x,z]);
 cells.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
 const cell=cells.find(([x,z])=>free(k,x,z));
 if(!cell){tip.textContent=tr('Нет свободного места');return false}
 setPending(k,...cell);return true;
}
// Куда встанет здание, если нажать точку (x,z): ближайшее место, где эта клетка окажется под ним.
function spot(k,x,z){
 const w=size(k);if(w===1){const c=v=>Math.floor(v)+.5;return free(k,c(x),c(z))?[c(x),c(z)]:null}
 const near=v=>[Math.floor(v),Math.floor(v)+1],at=[];
 for(const a of near(x))for(const b of near(z))if(free(k,a,b))at.push([a,b]);
 return at.sort((p,q)=>Math.hypot(p[0]-x,p[1]-z)-Math.hypot(q[0]-x,q[1]-z))[0]||null;
}
// Здание того же размера в этой клетке: сервер поменяет их местами.
function swapWith(k,x,z){
 return state.sites[k]&&Object.values(state.sites).find(b=>b.k!==k&&b.x===x&&b.z===z&&size(b.k)===size(k));
}
export function place(k,on=false){
 clear();chosen=k;roam=on;
 scene.userData.edit=edit;document.body.classList.add('editing');tool.textContent=tr('Готово');
 rotate.hidden=!state.sites[k];rotate.setAttribute('aria-label',tr('Повернуть'));
 const w=size(k),r=state.radius;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const brush=canvas.getContext('2d');brush.fillStyle='#fff';brush.globalAlpha=.53;brush.fillRect(0,0,64,64);brush.globalAlpha=1;brush.strokeStyle='#fff';brush.lineWidth=3;brush.strokeRect(0,0,64,64);
 const tile=new THREE.CanvasTexture(canvas);
 grid=new THREE.InstancedMesh(new THREE.PlaneGeometry(4.78,4.78).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tile,transparent:true,opacity:.50,depthWrite:false}),(2*r)**2);
 let i=0;const mine=state.sites[k];
 // Сетка всегда по одной клетке. Для штаба 2×2 клетка зелёная, если он может встать, накрыв её.
 for(let x=-r+.5;x<r;x++)for(let z=-r+.5;z<r;z++){
  grid.setMatrixAt(i,new THREE.Matrix4().makeTranslation(5*x,.32,5*z));
  grid.setColorAt(i++,new THREE.Color(mine&&Math.max(Math.abs(mine.x-x),Math.abs(mine.z-z))<w/2?0x4fc3ff:spot(k,x,z)?0x8affb7:!on&&swapWith(k,x,z)?0xffd35c:on&&Object.values(state.sites).some(b=>Math.max(Math.abs(b.x-x),Math.abs(b.z-z))<size(b.k)/2+.01)?0xf2efe6:w>1&&free('?',x,z)?0x8d9aa8:0xff6655));
 }
 if(mine)point(mine);
 scene.add(grid);tip.textContent=tr(on?'Двигайте дальше или выберите другое здание':state.sites[k]?'Зелёная — поставить, жёлтая — поменять местами':'Нажмите на зелёную клетку');
}
function edit(p){
 // Пока едет прошлая перестановка, запоминаем последнее нажатие и выполняем его следом.
 if(moving){later={x:p.x,z:p.z};return}
 const b=sites.find(b=>Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))<=2.5*size(b.key));
 if(chosen&&state.sites[chosen]&&b){
  if(b.key===chosen){if(roam)place(chosen);return}
  if(roam||size(b.key)!==size(chosen)){place(b.key);return}
 }
 if(!chosen){
  if(b)place(b.key);return;
 }
 const k=chosen,to=spot(k,p.x/5,p.z/5),snap=v=>Math.floor(v/5)+.5,[x,z]=to||[snap(p.x),snap(p.z)];
 if(!to&&!swapWith(k,x,z)){tip.textContent=tr('Занято или за границей базы');return}
 if(!state.sites[k]){setPending(k,x,z);return}
 shift({op:'move',k,x,z,r:state.sites[k].r||0});
}
// Режим не выключается сам: здание остаётся в руках, пока не нажали «Готово».
async function shift(action){
 moving=true;let ok=false;try{ok=await send(action)}finally{moving=false}
 const next=later;later=null;if(scene.userData.edit!==edit)return;
 if(ok&&state.sites[action.k])place(action.k,true);
 if(next)edit(next);
}
rotate.onclick=()=>{const p=state.sites[chosen];if(p&&!moving)shift({op:'move',k:p.k,x:p.x,z:p.z,r:(p.r+1)%4})};
function stop(){clear();later=null;roam=false;scene.userData.edit=null;tool.textContent='⚒';document.body.classList.remove('editing');tip.textContent=tr('Смахните для движения')+' · '+tr('Два пальца для масштаба')}
// Молоток открывает меню разделов; «Перенос» оттуда вызывает startEdit.
tool.onclick=()=>{
 if(!state)return;
 if(scene.userData.edit)return stop();
 dispatchEvent(new CustomEvent('hammer'));
};
export function startEdit(){
 if(!state||scene.userData.edit)return;
 scene.userData.edit=edit;tool.textContent=tr('Готово');document.body.classList.add('editing');tip.textContent=tr('Выберите здание для переноса');
}
// Где здание на экране: центр и примерный радиус, для подсветки в обучении.
export function screenOf(k){
 const b=sites.find(b=>b.key===k);if(!b)return null;
 const at=(x,y,z)=>{v.set(x,y,z).project(camera);return [(v.x+1)/2*view.w,(1-v.y)/2*view.h]};
 const w=2.5*size(k),[x,y]=at(b.x,1.2,b.z),r=Math.max(...[[w,w],[w,-w],[-w,w],[-w,-w]].map(([a,c])=>Math.abs(at(b.x+a,0,b.z+c)[0]-x)));
 return {x,y,r:Math.max(34,Math.min(120,r)),at:{x:b.x,z:b.z}};
}
export function panelOpen(active){
 scene.userData.panelOpen=active;
 tags.hidden=active;
 tags.style.display=active?'none':'block';
}
const tags=document.createElement('canvas'),ctx=tags.getContext('2d'),v=new THREE.Vector3();
tags.style.cssText='position:fixed;inset:0;pointer-events:none;width:100%;height:100%';
document.body.append(tags);
const memory=new Map(),bursts=new Map();
// Наши значки сырья для всплывающей добычи: рисуются один раз, дальше только показ картинки.
const icons=new Map();
function goodsIcon(k){
 if(!icons.has(k)){
  icons.set(k,null);
  const box=document.createElement('div');box.innerHTML=art(k);const svg=box.firstChild;
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width',96);svg.setAttribute('height',96);
  const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.shadowColor='#000b';g.shadowBlur=7;g.shadowOffsetY=3;g.drawImage(img,8,6,80,80);icons.set(k,c)};
  img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
 }
 return icons.get(k);
}
tags.id='markers';
function salute(k,x,y,t){
 if(!bursts.has(k))return;
 const start=bursts.get(k)||t;bursts.set(k,start);
 const f=(t-start)/890;
 if(f>=1){bursts.delete(k);return}
 ctx.save();ctx.globalAlpha=1-f*f;
 for(let i=0;i<22;i++){
  const a=i*2.4,r=(26+i%6*6)*f;
  ctx.fillStyle=i%3?'#ffd280':'#fffde0';
  ctx.fillRect(x+Math.sin(a)*r,y+Math.cos(a)*r-49*f+38*f*f,2,3);
 }
 ctx.restore();
}
// Ширину надписи и сами таблички уровня готовим один раз: рисовать готовую картинку в разы дешевле, чем каждый кадр буквы и рамку.
const widths=new Map(),wide=text=>{let n=widths.get(text);if(n===undefined){if(widths.size>400)widths.clear();widths.set(text,n=ctx.measureText(text).width)}return n};
const plaques=new Map();
// Склад или бак заполнен: добыча стоит, над зданием янтарная табличка.
// На складе два вида запасов. Полон один – на табличке его значок и «полно», полны оба – «Полон». Спрятанное в бункере места не занимает.
const topped=(r,at)=>state.res[r]+(state.income?.[r]||0)*Math.max(0,at-state.now)/3600000>=state.caps[r]-1;
function brim(kind,at){
 if(kind==='tank')return topped('fuel',at)?'all':'';
 if(kind!=='warehouse')return '';
 const e=topped('energy',at),f=topped('food',at);
 return e&&f?'all':e?'energy':f?'food':'';
}
// Хранилище полно — добыча стоит, значок сырья над качалкой не бежит.
const stalled=kind=>{const r=({wind:'energy',pump:'fuel',kitchen:'food'})[kind];return !!r&&!foreign&&state.res[r]>=state.caps[r]-1};
function plaque(label,width,d,hot=false,icon=null,mark=''){
 const id=label+'|'+width+'|'+d+hot+mark;let c=plaques.get(id);if(c)return c;
 if(plaques.size>160)plaques.clear();
 c=document.createElement('canvas');c.width=Math.ceil((width+4)*d);c.height=Math.ceil(22*d);const g=c.getContext('2d');
 g.scale(d,d);g.font='bold 11px system-ui';g.textAlign='center';g.fillStyle=hot?'#f2a31ff2':'rgba(12,22,26,.87)';g.strokeStyle=hot?'#3a2203':'rgba(230,203,146,.86)';
 g.beginPath();g.roundRect(2.5,1.5,width-1,18,6);g.fill();g.stroke();g.fillStyle=hot?'#2a1600':'#fff0c5';if(icon)g.drawImage(icon,5,2.5,16,16);g.fillText(label,2+width/2+(icon?8:0),14);
 plaques.set(id,c);return c;
}
export function annotate(name,clock,duration){
 let last=0;
 updaters.push(()=>{
  const now=performance.now();if(!state||scene.userData.panelOpen)return;
  const dt=now-last;last=now;
  const w=view.w,h=view.h,d=renderer.getPixelRatio();
  if(tags.width!==Math.floor(w*d)||tags.height!==Math.floor(h*d)){tags.width=w*d;tags.height=h*d}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  if(scene.userData.edit)return;
  camera.updateMatrixWorld();ctx.font='bold 11px system-ui';ctx.textAlign='center';
  const used=[],list=[],active=new Map(state.jobs.map(j=>[j.k,j]));
  const task=state.steps.find(t=>t.i!=null&&!t.done);
  for(const b of sites){
   const k=b.key,p=state.sites[k],j=active.get(k),kind=type(k);
   const depth=(camera.position.x-b.x)**2+camera.position.y**2+(camera.position.z-b.z)**2;
   v.set(b.x,kind==='wind'?5:b===home?6:3.3,b.z).project(camera);
   if(Math.abs(v.z)>1)continue;
   const px=(1+v.x)*w/2,py=(1-v.y)*h/2;
   const m=memory.get(k)||{x:px,y:py,far:depth>3025};
   const ease=Math.abs(px-m.x)+Math.abs(py-m.y)>60?1:1-Math.exp(-dt/23);
   m.x+=(px-m.x)*ease;m.y+=(py-m.y)*ease;
   m.far=depth>(m.far?2704:3364);memory.set(k,m);
   // Шаг в один настоящий пиксель экрана: табличка едет плавно и остаётся чёткой.
   const x=Math.round(m.x*d)/d,y=Math.round(m.y*d)/d;
   if(y<96||y>h-18||x<7||x>w-7)continue;
   salute(k,x,y,now);
   const arrow=task&&(({pump2:'pump:1',rifles:'voenkomat',studyStart:'research',study:'research'})[task.id]||task.id)===k.replace(/:0$/,'');
   // Запас по дальности: на границе масштаба табличка не включается и не гаснет каждый кадр.
   const near=m.shown?1.08:1;
   const hot=!foreign&&!j&&!arrow?brim(kind,clock()):'';
   if(!j&&!arrow&&!hot&&b!==home&&(camera.userData.range>82*near||depth>6100*near)){m.shown=false;m.a=0;continue}
   m.shown=true;
   list.push({k,x,y,j,kind,arrow,hot,p,m,priority:(j?1e6:0)+(arrow?1e5:0)+(hot?5e4:0)+(m.visible?120:0)-depth});
  }
  for(const a of list.sort((a,b)=>b.priority-a.priority)){
   const {x,y,j,p,k,kind,m,arrow,hot}=a;
   let label=String(p.l);
   const timer=j?duration((j.end-clock())/1000):'';
   let width=Math.ceil(Math.max(17,wide(label)+10,wide(timer)+9)/2)*2;
   // Запас при наложении: видимая табличка терпит небольшое касание, скрытая ждёт чистого места — иначе соседние мигают.
   const slack=m.visible?6:-4;
   const blocked=()=>used.some(b=>Math.abs(x-b.x)<(width+b.width)/2+3-slack&&Math.abs(y-b.y)<(j||b.j?35:20)-slack);
   if(blocked()||x-width/2<1||x+width/2>w-1){label=String(p.l);width=j?Math.max(60,width):20}
   m.visible=!blocked()&&x>=width/2&&w-x>=width/2;
   // Плавное появление и исчезновение вместо резкого вкл/выкл.
   m.a=(m.a||0)+((m.visible?1:0)-(m.a||0))*Math.min(1,1-Math.exp(-dt/110));
   if(!m.visible&&m.a<.04)continue;
   if(m.visible)used.push({x,y,width,j});
   const A=m.a;ctx.globalAlpha=A;
   const left=x-width/2;
   if(!j){const c=plaque(label,width,d);ctx.drawImage(c,Math.round((left-2)*d)/d,Math.round((y-14)*d)/d,c.width/d,c.height/d)}
   else{
   ctx.fillStyle='rgba(12,22,26,.87)';ctx.strokeStyle='rgba(230,203,146,.86)';
   ctx.beginPath();ctx.roundRect(left+.5,y-12.5,width-1,j?32:18,6);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff0c5';ctx.fillText(label,x,y);
    ctx.fillStyle=({build:'#338cf7c0',hire:'#23af69c0',study:'#9973e0c0',heal:'#d56354c0'})[j.op];
    ctx.fillRect(left+1,y+4,(width-2)*Math.min(1,(clock()-j.start)/(j.end-j.start||1)),14);
    ctx.fillStyle='white';ctx.fillText(timer,x,y+15);
   }
   if(j?.op==='build'){
    // Лёгкий эффект стройки: искры и пыль рядом с табличкой, без частиц в сцене.
    for(let i=0;i<6;i++){
     const f=(now/700+i/6)%1,a=i*1.9+now/900;
     ctx.globalAlpha=A*(1-f)*.85;ctx.fillStyle=i%2?'#ffd27a':'#c9b79a';
     ctx.fillRect(x+Math.cos(a)*(width/2+4+f*10),y+22-f*26+Math.sin(a)*4,i%2?2:3,i%2?2:3);
    }
    ctx.globalAlpha=A;
   }
   if(hot){const one=hot!=='all',icon=one?goodsIcon(hot):null,t=tr(one?'полно':'Полон'),fw=Math.ceil((wide(t)+12+(icon?16:0))/2)*2,c=plaque(t,fw,d,true,icon,icon?hot:'');ctx.drawImage(c,Math.round((x-fw/2-2)*d)/d,Math.round((y-35)*d)/d,c.width/d,c.height/d)}
   if(arrow){ctx.fillStyle='#ffdb80';ctx.font='bold 20px system-ui';ctx.fillText('▼',x,y-17);ctx.font='bold 11px system-ui'}
   else if(state.plans[k]?.output&&!stalled(kind)){
    const f=(now/3000+p.z*.1+2)%1;
    const icon=goodsIcon(({wind:'energy',pump:'fuel',kitchen:'food'})[kind]),size=20+3*Math.sin(f*Math.PI);
    if(icon){ctx.globalAlpha=A*Math.min(1,1.5*Math.sin(f*Math.PI));ctx.drawImage(icon,x-size/2,y-20-30*(1-(1-f)**2)-size/2,size,size)}
   }
   ctx.globalAlpha=1;
  }
  // Подпись на закрытой земле, по одной на видимую сторону.
  if(landRadius<5)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
   const m=5*(landRadius+(5-landRadius)/2);v.set(a*m,.4,b*m).project(camera);
   if(Math.abs(v.z)>1)continue;
   const x=(1+v.x)*w/2,y=(1-v.y)*h/2,text='🔒 '+tr('Штаб')+' '+(landRadius<4?5:10),width=ctx.measureText(text).width+16;
   if(x<width/2||x>w-width/2||y<150||y>h-70)continue;
   ctx.fillStyle='#0d161bcc';ctx.beginPath();ctx.roundRect(x-width/2,y-13,width,20,7);ctx.fill();
   ctx.fillStyle='#ffdf9c';ctx.fillText(text,x,y+1);
  }
  scene.userData.markers=used;
 });
}
// Render the portrait offscreen. Never clear or resize the base drawing buffer.
let current;
export function preview(key){
 const b=sites.find(o=>o.key===key);
 if(!b?.holder)return;
 if(current?.key===key&&current.frame)return current.canvas;
 current?.dispose();
 const source=templates.get(key)||templates.get(type(key))||templates.get(type(key)+':0');
 const root=new THREE.Scene(),worn=outfit(key),model=worn||(source?movingModel(source,key):b.holder.clone());
 if(source||worn)model.rotation.copy(b.holder.rotation);
 const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),extent=bounds.getSize(new THREE.Vector3());
 model.position.sub(center);
 root.add(model,new THREE.HemisphereLight(0xfff9ed,0xb4bcc5,1.8));
 const sun=new THREE.DirectionalLight(0xffe1ac,2.15);sun.position.set(4,8,5);root.add(sun);
 const rim=new THREE.DirectionalLight(0xc2e3ff,1.35);rim.position.set(-6,4,-5);root.add(rim);
 const canvas=document.createElement('canvas'),sharp=scene.userData.lowPower?1:Math.min(2,Math.max(1,devicePixelRatio||1)),W=canvas.width=Math.round(384*sharp),H=canvas.height=Math.round(232*sharp),context=canvas.getContext('2d');
 canvas.className='buildingArt';
 const r=Math.hypot(extent.x,extent.z)/2;
 // Use the same elevation as the default view. The projected bounds fit every yaw.
 const pitch=.9,half=Math.max(1,r*H/W,Math.sin(pitch)*r+Math.cos(pitch)*extent.y/2)*1.045;
 const cam=new THREE.OrthographicCamera(-half*W/H,half*W/H,half,-half,.1,150);
 const shot=new Reader(W,H,scene.userData.lowPower?0:4);
 const start=performance.now(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let previous=-100;
 current={key,canvas,frame:0,dispose(){cancelAnimationFrame(this.frame);this.frame=0;keepPrograms();shot.dispose();if(source)model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}};
 const self=current;
 function draw(t){
  if(self!==current)return;
  if(!canvas.isConnected){self.dispose();return}
  self.frame=requestAnimationFrame(draw);
  if(shot.ready())shot.paint(context);
  if(shot.busy||(still&&previous>=0)||t-previous<(scene.userData.lowPower?48:31)||document.hidden)return;
  previous=t;
  model.animateParts?.(t/1000);
  const a=.65+(t-start)*.00024;
  cam.position.set(24*Math.sin(a),24*Math.tan(pitch),24*Math.cos(a));cam.lookAt(0,0,0);
  shot.shoot(root,cam);
 }
 // Первый кадр портрета — уже после открытия окна, а не вместе с ним.
 self.frame=requestAnimationFrame(draw);return canvas;
}

// Миниатюры для ленты стройки: один кадр модели. Картинка приходит, когда готова, и лента не замирает.
export function thumb(id,then){const kind=type(id);snapshot('b/'+id+(outfits.has(kind)?'+':''),384,288,()=>{
 // Здания, которых ещё нет на базе, тоже показываем: берём спрятанную модель, а для полигона и аэродрома собираем её.
 const b=sites.find(o=>type(o.key)===kind)||models.find(o=>type(o.key)===kind&&o.holder)||{key:kind};
 const source=templates.get(b.key)||templates.get(kind)||templates.get(kind+':0');
 const root=new THREE.Scene(),worn=outfit(id),model=worn?worn:source?movingModel(source,b.key):b.holder?b.holder.clone():facility(kind);
 if(!model)return null;
 model.visible=true;worn?.animateParts(9);
 const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),extent=bounds.getSize(new THREE.Vector3());
 model.position.sub(center);
 root.add(model,new THREE.HemisphereLight(0xfff9ed,0xb4bcc5,1.9));
 const sun=new THREE.DirectionalLight(0xffe1ac,2.2);sun.position.set(4,8,5);root.add(sun);
 const W=384,H=288,r=Math.max(extent.x,extent.y,extent.z)*.62;
 const cam=new THREE.OrthographicCamera(-r*W/H,r*W/H,r,-r,.1,200);cam.position.set(30,26,30);cam.lookAt(0,0,0);
 return {world:root,camera:cam,free(){if(source)model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}};
},then)}
