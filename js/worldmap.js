import {radarLand} from './radar-land.js';
import {shields} from './map-shield.js';
import {desert} from './desert.js';
import {resourceSites,siteTypes} from './resource-sites.js';
import {fortresses} from './fortress.js';
import {art} from './insignia.js';
import {mapUnits} from './map-units.js';
import {THREE as T,renderer,scene,quality,setGraphics,autoLevel,view,keepPrograms,updaters} from './core.js';
import {CONFIG as C} from './map-config.js';
import {landscape,visibleGround,warm,models,lights,remove} from './region-models.js';
import {tr} from './i18n.js';
import {plate,stamp} from './map-face.js';
import {vipGlow,vipShine} from './vip-mark.js';
import {winter,snowfall,plan} from './winter.js';
import {mapGarlands} from './garland.js';
import {festive} from './map-festive.js';
import {nightfall,LAMP} from './winter-night.js';

const colors={fuel:'#ff904d',food:'#95e46c',energy:'#ffe678',steel:'#c6dcf8',tokens:'#ffbf21'};
const icons=new Map();
// Радиус мини-карты в клетках мира: чем дальше камера, тем шире круг.
let miniSpan=30,overview=false,overviewKey='';
const overviewCanvas=document.createElement('canvas');
function overviewSize(){return Math.round(Math.min(view.w*.9,view.h*.62,460))}
function miniRange(){return Math.max(28,Math.min(90,miniSpan*1.52))}
function drawIcon(ctx,key,x,y,size){
 let img=icons.get(key);
 if(!img){
  img=document.createElement('img');icons.set(key,img);
  const svg=art(key).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" ');
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 }
 // Векторную картинку браузер чертит заново при каждом выводе, поэтому один раз переводим её в готовый рисунок.
 if(!img.bitmap&&img.naturalWidth){const c=img.bitmap=document.createElement('canvas');c.width=c.height=72;c.getContext('2d').drawImage(img,0,0,72,72)}
 if(img.bitmap)ctx.drawImage(img.bitmap,x-size/2,y-size/2,size,size);
}
// Неподвижные слои мини-карты и сияние баз рисуются один раз.
const layers=new Map();
function layer(key,size,k,draw){
 let c=layers.get(key);if(c)return c;
 if(layers.size>24)layers.clear();
 c=document.createElement('canvas');c.width=c.height=Math.round(size*k);const g=c.getContext('2d');g.scale(k,k);draw(g);layers.set(key,c);return c;
}
const halo=()=>layer('halo',64,1,g=>{const f=g.createRadialGradient(32,32,0,32,32,32);f.addColorStop(0,'#ffda7044');f.addColorStop(1,'#ffae1900');g.fillStyle=f;g.fillRect(0,0,64,64)});
const rank=p=>C.stages.filter(l=>p.l>=l).length;
const scaleFor=p=>p.type?C.siteScale:C.baseScale[rank(p)];
// Город Санты может стоять за краем: земля и камера зимой достают до него, границы карты на сервере прежние.
const extent=m=>winter&&m.north?Math.max(m.size,m.north.x+m.north.r+8,m.north.y+m.north.r+8):m.size;
const clamp=(n,m)=>Math.min(m,Math.max(0,n));
const tau=Math.PI*2,tilt=.78;
// Keep a bounded cache across a return to the base. Geometry is local to each id.
const cache=new Map();
function release(o){
 if(o.instanced)return;
 o.group.removeFromParent();
 if(cache.has(o.key))remove(cache.get(o.key).group);
 // A visible node may clear its group after release. Keep an independent handle.
 cache.set(o.key,{group:o.group,anim:o.anim});
 if(cache.size>C.cache){
  const first=cache.keys().next().value;remove(cache.get(first).group);cache.delete(first);
 }
}
// Свет, туман и наборы моделей карты. Репетиция под экраном загрузки собирает ту же сцену, поэтому шейдеры совпадают.
function setting(){
 const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,30,330);
 const sun=new T.DirectionalLight(winter?0xfff0de:0xffefcd,winter?1.75:1.95);sun.position.set(-40,65,24);
 const domes=shields(world),forts=fortresses(world),sites=resourceSites(world),scenery=desert(world),festoon=winter?mapGarlands(world,plan):null,night=winter?nightfall(world):null;
 sun.shadow.autoUpdate=false;
 sun.shadow.mapSize.set(C.shadowSize,C.shadowSize);
 Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:2,far:190});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.00045;sun.shadow.normalBias=.055;
 world.add(sun.target);
 world.add(sun,winter?new T.HemisphereLight(0xe3efff,0x8fa8c8,1.7):new T.HemisphereLight(0xfff4e6,0xb18572,1.75));
 world.background=new T.Color(winter?0xc3d6e8:0xe2b984);
 world.fog=new T.Fog(winter?0xc3d6e8:0xe4bd8a,175,205);
 return {world,camera,sun,domes,forts,sites,scenery,festoon,night};
}
export function openRegion(root,state,target,title,select,clock,loadWindow,motifs=[]){
 const {world,camera,sun,domes,forts,sites,scenery,festoon,night}=setting();
 // Праздник карты грузим только при включённой зиме: у остальных этих файлов в игре нет вовсе.
 let fair=null,shut=false;if(winter)import('./map-winter.js').then(m=>{if(!shut)fair=m.holiday(world)});
 const baseFilter=renderer.shadowMap.type;
 let shadowTime=-Infinity;
 const calm=snowfall(world,460);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.id='atlas';canvas.setAttribute('aria-label',tr('Карта региона'));root.append(canvas);
 scene.userData.region=true;document.body.classList.add('regionMode');
 const fades=new Map(),widths=new Map(),nodes=new Map();
 let data=state,objects=[],labels=[],mini,frame,last=-100;
 const terrain=radarLand(),miniCanvas=document.createElement('canvas');
 let miniKey='',miniDirty=true,modelRev=0,dt=16;
 // Город Санты может стоять за краем: земля и камера зимой достают до него, границы карты на сервере прежние.
 let size=extent(data.map),requested=-Infinity;
 let hide;
 let menuAt=null;
 // Верхняя панель опускается под кнопки Telegram, мини-карта и подписи — вместе с ней.
 let inset=0;
 const readInset=()=>{inset=Math.max(0,Math.round((root.querySelector('header')?.getBoundingClientRect().top||7)-7))};
 const insetTimer=setInterval(readInset,1000);
 const back=document.createElement('button');back.id='mapHome';back.setAttribute('aria-label',tr('К моей базе'));back.innerHTML='<i></i>'+art('hq');back.onclick=()=>{showMenu(null);fly(data.map.me,Math.min(zoom,59))};root.append(back);
 const listing=document.createElement('button');listing.id='mapPlaces';listing.dataset.c='go places';listing.setAttribute('aria-label',tr('Точки рядом'));listing.innerHTML=art('tasks');root.append(listing);
 // Кнопка к городку Санты: только при включённой зиме. Огонёк с подарком горит, пока сегодняшний подарок с ёлки не забран.
 let pole=null,touched=0,chase=null;
 function guide(){
  const n=winter&&data.map.north;if(!n){pole?.remove();pole=null;return}
  if(!pole){
   pole=document.createElement('button');pole.id='mapSanta';pole.innerHTML='<b aria-hidden="true"></b><s aria-hidden="true"></s><span>'+tr('Найти Санту')+'</span><u aria-hidden="true"></u>';
   pole.onclick=()=>{
    const n=data.map.north;if(!n)return;showMenu(null);const wide=Math.min(138,Math.max(64,46/(w/h)));
    // На лежачем экране верх закрыт шапкой: смотрим дальше и выше.
    const side=w>h;fly({x:n.x+1.5,y:n.y+(side?8:17)},side?60:Math.min(wide,Math.max(38,19/(w/h))),900);
    // Сначала трон и сани вблизи, на взлёте камера отъезжает на весь город. Тронул экран — камеру больше не ведём.
    let tries=0;const mark=touched,wait=setInterval(()=>{if(++tries>80||shut)return clearInterval(wait);if(touched!==mark)return clearInterval(wait);if(!fair)return;clearInterval(wait);fair.show();chase={mark,wide,n}},50);
   };root.append(pole);
  }
  pole.classList.toggle('gift',!!data.xtree&&!data.xtree.taken);seatPole();
 }
 // Место кнопки: слева от мини-карты, а на узком экране — под ней, справа.
 function seatPole(){
  if(!pole||!w)return;const side=Math.min(120,Math.round(w*.27)),top=C.miniTop+inset,free=w-side-10-114,beside=free>=132,width=beside?Math.min(176,free-8):Math.min(148,side+56),key=w+' '+inset;if(pole.dataset.at===key)return;pole.dataset.at=key;
  Object.assign(pole.style,{width:width+'px',height:width*.2853+'px',left:(beside?w-side-14-width:w-10-width)+'px',top:(beside?top+(side>100?8:4):top+side+32)+'px',fontSize:width*.112+'px'});
 }
 const menu=document.createElement('div');menu.id='baseMenu';menu.hidden=true;root.append(menu);
 let x=target.x,z=target.y,yaw=.22,span=target===data.map.me?59:31,w=0,h=0;
 let zoom=span,vx=0,vz=0,flight=null,dragAt=0,pivot=null;
 const point=new T.Vector3();
 const priorityRows=[[],[],[],[],[]];
 let height=landscape(world,size);
 let scaleMode,low,high,ratio,autoStart,frames=0,chosen=false,slowCount=0,vehicles=[],lastHUD=-100,sharp=2;
 const convoy=mapUnits(world),defaultRatio=()=>Math.min(devicePixelRatio,low?1.25:high?2:1.75);
 function graphics(mode=quality){
  // «Авто» берёт уровень, подобранный на базе; дальше adapt() убавляет чёткость, а не поможет — уровень карты.
  if(mode==='auto')mode=autoLevel();
  chosen=mode!=='auto';autoStart=performance.now();frames=slowCount=0;
  scaleMode=chosen?mode:'medium';low=scaleMode==='low';high=scaleMode==='high';
  ratio=defaultRatio();renderer.setPixelRatio(ratio);renderer.shadowMap.enabled=high;
  renderer.shadowMap.type=high?T.BasicShadowMap:baseFilter;
  shadowTime=-Infinity;
  canvas.dataset.mode=scaleMode;sun.castShadow=high;sun.intensity=high?2.25:low?1.95:1.7;
  w=0;sites.prepare(high?2:low?0:1);
  update(data);
 }
 function adapt(ms){
  if(quality!=='auto')return;
  if(document.hidden||ms-last>600){autoStart=ms;frames=0;return}
  frames++;
  const elapsed=ms-autoStart;
  if(elapsed<(chosen?C.stepMs:C.autoMs))return;
  const fps=frames*1000/elapsed;autoStart=ms;frames=0;
  if(!chosen){
   graphics(fps<C.lowCut?'low':fps>=C.highCut?'high':'medium');return;
  }
  slowCount=fps<(low?25:36)?slowCount+1:0;
  if(slowCount>=2&&ratio>C.minRatio){
   ratio=Math.max(C.minRatio,ratio-C.ratioStep);renderer.setPixelRatio(ratio);
  }else if(slowCount>=4&&!low)graphics(high?'medium':'low');
 }
 function showMenu(p,html){
  clearTimeout(hide);
  if(!p){
   menuAt=null;
   if(menu.hidden)return;
   menu.classList.add('fold');
   hide=setTimeout(()=>{menu.hidden=true;menu.replaceChildren()},235);return;
  }
  vx=vz=0;flight=pivot=null;zoom=span;
  menuAt=p;menu.innerHTML=html;menu.hidden=false;menu.classList.remove('fold');positionMenu();
 }
 function positionMenu(){
  if(!menuAt)return;
  const [a,b]=project(menuAt,1),n=menu.children.length;
  const spread=Math.min(92,(w-92)/2),mid=Math.max(46+spread,Math.min(w-46-spread,a));
  const up=b>h-185,base=Math.min(h-50,Math.max(133,b+(up?-1:1)*Math.min(128,60+2*h/span)));
  Array.from(menu.children).forEach((el,i)=>{
   const f=i-(n-1)/2,px=mid+spread*f,py=Math.max(130,Math.min(h-48,base+(up?1:-1)*Math.abs(f)*36));
   el.style.left=px+'px';el.style.top=py+'px';
   el.style.setProperty('--dx',a-px+'px');el.style.setProperty('--dy',b-py+'px');
   el.style.setProperty('--delay',i*40+'ms');
  });
 }
 function marches(t){
  const own=data.map.me,now=clock();
  vehicles=[];
  for(const m of data.marches){
   if(m.kind==='camp'||m.kind==='guard')continue;
   const at=m.at||(m.enemy&&(m.from?.x!=null?m.from:m.bearing!=null?{x:own.x+Math.sin(m.bearing)*28,y:own.y+Math.cos(m.bearing)*28}:null));
   if(!at||!Number.isFinite(m.start))continue;
   const f=clamp((now-m.start)/Math.max(1,m.end-m.start),1);
   const [a,b]=m.enemy||m.kind==='return'?[at,own]:[own,at];
   const X=a.x+f*(b.x-a.x),Y=a.y+f*(b.y-a.y);
   vehicles.push({m,a,b,x:X,y:Y,top:height(X,Y)+.15,dir:Math.atan2(b.x-a.x,b.y-a.y),scale:Math.max(.88,span/38)});
  }
  // Машины других игроков едут к точкам и домой по той же дороге. Состав отряда сервер не присылает.
  for(const m of data.map.movers||[]){
   if(m.end<=now)continue;
   const f=clamp((now-m.start)/Math.max(1,m.end-m.start),1),[a,b]=m.back?[m.at,m.home]:[m.home,m.at];
   const X=a.x+f*(b.x-a.x),Y=a.y+f*(b.y-a.y);
   vehicles.push({m,other:true,a,b,x:X,y:Y,top:height(X,Y)+.15,dir:Math.atan2(b.x-a.x,b.y-a.y),scale:Math.max(.88,span/38)});
  }
  const posts=[],parked=[];
  // На захваченной точке бойцов не видно: рядом стоит машина хозяина.
  for(const o of nodes.values())if(o.group&&o.p.type){
   const p=o.p;
   if(p.occupied||p.occupant)parked.push({m:p,parked:true,x:p.x+C.parkX,y:p.y+C.parkY,top:height(p.x+C.parkX,p.y+C.parkY)+.05,dir:C.parkTurn,scale:1.05});
   else if(p.strength)posts.push({...p,top:o.y});
  }
  convoy.update([...vehicles,...parked],posts,data.roster||[],t,scaleMode,x,z,span);
 }
 const keyFor=p=>[scaleMode,p.id,p.type,p.l,p.tier,p.emblem,!!p.occupant,!!p.guarded||!!p.guard,!!p.occupied,!!p.mine].join('/');
 function update(s){
  data=s;
  if(size!==extent(s.map)){size=extent(s.map);height=landscape(world,size)}
  const rows=[{...s.map.me,emblem:s.clan?.emblem,mine:true,id:'me'},...s.map.points,...s.map.bases];
  const wanted=new Set();
  let changed=false;
  for(const p of rows){
   const key=keyFor(p);wanted.add(p.id);
   let o=nodes.get(p.id);
   if(o&&o.key!==key){if(o.group)release(o);nodes.delete(p.id);o=null}
   if(!o){o={key,alpha:0};nodes.set(p.id,o)}
   if(o.p?.x!==p.x||o.p?.y!==p.y||o.leaving){
    changed=true;
    o.y=height(p.x,p.y)+.024;
    if(o.group&&!o.instanced)o.group.position.set(p.x,o.y,p.y);
   }
   o.p=p;o.leaving=false;
  }
  for(const [id,o] of nodes)if(!wanted.has(id)&&!o.leaving){o.leaving=true;changed=true}
  guide();
  if(changed)modelRev++;
  miniDirty=true;
  objects=rows;
  if(menuAt&&!wanted.has(menuAt.id)){menuAt=null;menu.hidden=true}
 }
 function make(o){
  const {p,key}=o;
  // The batch already owns the scene node. Keep only a visibility marker here.
  o.instanced=!!p.l||siteTypes.includes(p.type);
  if(o.instanced){o.group=true;return}
  const reuse=cache.get(key);cache.delete(key);
  o.group=reuse?.group||new T.Group();o.anim=reuse?.anim||[];
  if(!reuse)models(o.group,[{...p,mark:motifs[p.emblem],x:0,y:0}],o.anim,low,high);
  o.group.position.set(p.x,o.y,p.y);world.add(o.group);
 }
 function build(t){
  const until=performance.now()+(low?C.buildMs*.55:C.buildMs);
  const bound=Math.hypot(span*w/h,span/tilt)/2+6;
  const jobs=[];
  for(const [id,o] of nodes){
   const distance=Math.hypot(o.p.x-x,o.p.y-z);
   if(o.leaving&&(!o.group||o.alpha<=0)){
    if(o.group)release(o);
    nodes.delete(id);fades.delete(id);continue;
   }
   if(distance>bound+15&&o.group){release(o);o.group=null;o.alpha=0}
   if(!o.group&&!o.leaving&&distance<bound+6)jobs.push({distance,run:()=>make(o)});
  }
  jobs.sort((a,b)=>a.distance-b.distance);
  for(const job of jobs){if(performance.now()>=until)break;job.run()}
  forts.begin(t);sites.begin(t);domes.begin(t,low?0:high?2:1);festoon?.begin(t,h*ratio,ratio);night?.begin();const serverNow=clock();
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  for(const o of nodes.values())if(o.group){
   o.alpha=clamp(o.alpha+(o.leaving?-1:1)*dt/C.fadeMs,1);
   const scale=scaleFor(o.p)*Math.max(.001,1-(1-o.alpha)**3);
   if(o.instanced){
    // Cull individual instances before putting them into a shared draw.
    const dx=o.p.x-x,dz=o.p.y-z;
    const lateral=dx*cs-dz*sn,depth=dx*sn+dz*cs;
    if(Math.abs(lateral)<=span*w/h/2+5&&Math.abs(depth)*tilt<=span/2+7){
     const distance=Math.hypot(dx,dz);
     const close=span<C.fortFull&&distance<C.fortRadius;
     const detail=low?0:high&&close?2:span<C.fortMedium&&distance<C.fortRadius*1.55?1:0;
     if(night)night.house(o.p.x,o.y+1.2*scale,o.p.y,(o.p.l?6.6:4.6)*scale,o.p.x*7+o.p.y);
     if(festoon)festive(festoon,forts,sites,o.p,rank(o.p),o.p.x,o.y,o.p.y,scale);
     if(!o.p.l)sites.show(o.p,o.p.x,o.y,o.p.y,scale,detail,data.map.me.name||data.name,high);
     else {
      forts.show(o.p,o.p.x,o.y,o.p.y,scale,detail,motifs[o.p.emblem],high);
      if(o.p.shield>serverNow||(o.p.mine&&data.shield>serverNow))domes.show(o.p.x,o.y,o.p.y,scale);
     }
    }
   }else{
    o.group.scale.setScalar(scale);
    for(const fn of o.anim)fn(t);
   }
  }
  scenery.draw(x,z,span*w/h,span,yaw,high?2:low?0:1,objects,t,modelRev,size,winter?data.map.north:null);
  fair?.draw(t,span,x,z,w/h,data.map.north,scenery,festoon,night);
  forts.end();sites.end();domes.end();festoon?.end(span);
  lights(t);
 }
 function project(p,y=0){
  point.set(p.x,y+(nodes.get(p.id)?.y||0),p.y).project(camera);
  return [(point.x+1)*w/2,(1-point.y)*h/2];
 }
 function offset(dx,dy){
  const a=dx*span/h,b=dy*span/h/tilt;
  return [a*Math.cos(yaw)+b*Math.sin(yaw),-a*Math.sin(yaw)+b*Math.cos(yaw)];
 }
 function line(a,b,color){
  ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
 }
 function dot(a,b,r,color){
  ctx.beginPath();ctx.arc(a,b,r,0,tau);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#302213';ctx.stroke();
 }
 function widthOf(text){
  const key=ctx.font+text;
  if(!widths.has(key)){
   if(widths.size>=512)widths.clear();
   widths.set(key,ctx.measureText(text).width+14);
  }
  return widths.get(key);
 }
 function badge(label,a,b,color,fill='#142027e0'){
  const width=widthOf(label);
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(a-width/2,b-10,width,20,5);ctx.fill();
  ctx.fillStyle=color;ctx.fillText(label,a,b+.5);return width;
 }
 function overlay(){
  ctx.clearRect(0,0,w,h);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 11px system-ui';
  const own=data.map.me,now=clock(),units=[],tags=[];
  ctx.lineWidth=1.5;
  for(const q of vehicles){
   const {m,a,b}=q;
   units.push(q);
   if(q.other){
    const [px,py]=project(q,q.top+2.2*q.scale);
    ctx.globalAlpha=.55;ctx.lineWidth=1.6;ctx.setLineDash([4,7]);ctx.lineDashOffset=-now/130;line(project(a),project(b),'#ffe3ad');ctx.setLineDash([]);ctx.globalAlpha=1;
    if(span<90&&px>-10&&px<w+10&&py>74&&py<h)tags.push(['⚑ '+m.name,px,py,'#ffe3ad']);
    continue;
   }
   const red=m.enemy,ink=red?'#ff442b':'#38edce';
   ctx.lineWidth=3;line(project(a),project(b),'#17272795');
   ctx.globalAlpha=red?.72+.27*Math.sin(now/390):1;
   ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.lineDashOffset=-now/110;
   line(project(a),project(b),ink);ctx.setLineDash([]);ctx.globalAlpha=1;
   const [px,py]=project(q,q.top+(m.scout?4:2.2)*q.scale);
   const total=Object.values(m.army||{}).reduce((n,k)=>n+(k||0),0);
   const label='⚑ '+(red?m.name||tr('Марш на вас'):own.name||data.name||tr('Моя база'))+' · '+(total||m.approx||'?');
   if(px>-10&&px<w+10&&py>74&&py<h)tags.push([label,px,py,ink]);
   const [tx,ty]=project(b,6),s=Math.max(0,Math.ceil((m.end-now)/1000));
   if(ty>82&&tx>=0&&tx<=w)tags.push(['◷ '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),tx,ty,ink]);
  }
  labels=[];
  seatPole();
  const side=mini=Math.min(120,Math.round(w*.27)),left=w-side-10,top=C.miniTop+inset;
  const busy=[],footprints=[];
  for(const p of objects){
   if(!nodes.get(p.id)?.group)continue;
   const [a,b]=project(p,1),r=scaleFor(p)*h/span;
   if(a+3*r<0||a-3*r>w)continue;
   footprints.push({p,a,b,r});
  }
  // Stable priority order, without sorting all neighbours on every swipe.
  for(const row of priorityRows)row.length=0;
  for(const p of objects){
   const priority=p.mine?0:p.friend||p.occupied?1:p.type?2:fades.get(p.id)?.visible?3:4;
   priorityRows[priority].push(p);
  }
  for(const rowObjects of priorityRows)for(const p of rowObjects){
   const node=nodes.get(p.id);if(!node?.group)continue;
   const [a,b]=project(p,1);
   if(!(a>=-150&&b>=0&&a<=w+150&&b<=h+180))continue;
   const color=p.mine||p.occupied?'#69ffda':p.friend?'#7dff8a':p.foe?'#ff5b4a':colors[p.type]||'#ffdfbe';
   const text=(p.mine?tr('Моя база'):title(p))+(span<74?' · '+(p.l||p.tier):'');
   const owner=p.occupied?own.name||data.name||tr('Моя база'):p.occupant;
   const status=p.type?(owner||tr('Свободна')):'';
   const troops=owner?'':p.strength?'⚔ '+(p.known?'':'≈')+p.strength+' · '+status:status;
   // Хозяин захваченной точки — портретом и именем прямо над постройкой.
   const flag=p.type&&owner?plate({name:owner,photo:p.occupied?data.photo:p.occupantPhoto,vip:(p.occupied?data.vip:p.occupantVip)||0,side:p.occupied?'mine':p.friend?'friend':p.foe?'foe':'other'},span<85?'site':'tiny',sharp,''):null;
   const height=scaleFor(p)*(p.type==='energy'?4.45:p.l?4.57+rank(p)*.14:p.type==='steel'?4.18:p.type==='tokens'?3.65:3.08);
   // База — табличка с портретом, точка с ресурсом — прежняя подпись.
   const camp=p.mine?'mine':p.friend?'friend':p.foe?'foe':'other',far=span>=85;
   const who=p.type?null:p.mine?{name:own.name||data.name||tr('Моя база'),photo:data.photo,l:data.sites?.hq?.l||1,might:data.might,vip:data.vip,side:camp}:{name:title(p),vip:p.vip||0,photo:p.photo,l:p.l,might:p.might,side:camp};
   const card=who&&plate(who,far?'small':'full',sharp,tr('БМ'));
   const width=card?card.w:Math.max(widthOf(text)+(p.type?22:0),troops?widthOf(troops):0,flag?flag.w:0);
   const old=fades.get(p.id),kept=old?.visible;
   const row=card?far?2:27:flag?30:troops&&span<85?20:0;
   // Табличка базы лежит на крыше своей постройки: выше она казалась бы подписью к соседней.
   const y0=card?b-4-height*(far?.6:.66)*h/span:b-14-height*h/span;
   // Подпись стоит намертво над своей постройкой и никуда не съезжает. Мешает соседней — остаётся один портрет на том же месте.
   // Мини-карта и верхняя панель просто лежат поверх, поэтому при движении карты ничего не прыгает и не мигает.
   const cx=a,cy=y0;let visible=false;
   if(p.mine||span<(kept?110:102)){
    const [fu,fd]=card?[2.5,.9]:[3.7,1.94],fw=card?1.5:2.35;
    visible=!busy.some(([i,j,d])=>Math.abs(i-cx)<(d+width)/2+2&&j>cy-row-21&&j<cy+21)&&
     (p.mine||!footprints.some(q=>q.p!==p&&Math.abs(q.a-cx)<width/2+fw*q.r&&cy+10>q.b-fu*q.r&&cy-row-10<q.b+fd*q.r));
   }
   const alpha=clamp((old?.alpha||0)+(visible?1:-1)*dt/C.fadeMs,1);
   fades.set(p.id,{visible,alpha});p.fade=alpha;
   if(visible){
    busy.push([cx,cy,width]);
    if(card?row>2:flag||troops&&span<85)busy.push([cx,cy-20,width]);
   }
   if(card){
    if(p.fade>.04){ctx.globalAlpha=p.fade;const u=cx-card.w/2,v=cy+11-card.h;vipGlow(ctx,card,u,v,scaleMode,now,camp);stamp(ctx,card,u,v,high,now,camp);vipShine(ctx,card,u,v,scaleMode,now,camp);ctx.globalAlpha=1}
   }else if(p.fade>.04){ctx.globalAlpha=p.fade;badge(text,cx+(p.type?10:0),cy,color);
    if(p.type)drawIcon(ctx,p.type,cx-widthOf(text)/2-1,cy,22);
    if(flag)stamp(ctx,flag,cx-flag.w/2,cy-12-flag.h,high,now,p.occupied?'mine':p.friend?'friend':'other');
    if(troops&&span<85)badge(troops,cx,cy-20,owner?'#9ce8ff':'#ffdda6');
    ctx.globalAlpha=1}
   if(p.fade<.96){
    ctx.globalAlpha=(1-p.fade)*node.alpha;
    // Табличка не поместилась — остаётся портрет прямо над базой.
    if(card){const tiny=plate(who,far?'tiny':'face',sharp,'');stamp(ctx,tiny,a-tiny.x,(far?b:y0+8)-tiny.y,false,now,camp)}
    else if(flag){const tiny=plate({name:owner,photo:p.occupied?data.photo:p.occupantPhoto,vip:(p.occupied?data.vip:p.occupantVip)||0,side:p.occupied?'mine':p.friend?'friend':p.foe?'foe':'other'},far?'tiny':'face',sharp,'');stamp(ctx,tiny,a-tiny.x,y0-tiny.y,false,now,camp)}
    else dot(a,b,3.4,color);
    ctx.globalAlpha=1;
   }
   labels.push({a,b,p,cx,cy,rise:card||flag?row:0,width:visible?width:0});
  }
  const centered=labels.find(q=>q.p.type&&Math.hypot(q.p.x-x,q.p.y-z)<1&&q.width>0);
  const focusType=centered?.p.type||'';
  if(canvas.dataset.site!==focusType)canvas.dataset.site=focusType;
  // Надписи маршей ищут свободное место сами, поэтому обходят мини-карту и кнопки.
  for(let i=top;i<=top+side+25;i+=15)busy.push([left+side/2,i,side+9]);
  for(let i=top;i<top+60;i+=15)busy.push([65,i,132]);
  for(const [label,px,py,ink] of tags){
   const width=widthOf(label),cx=Math.max(width/2+3,Math.min(w-width/2-3,px));
   for(const dy of [0,-22,22,-44,44,-66,66,-88,88]){
    const cy=py+dy;
    if(cy<99+inset||cy>h-13||busy.some(([i,j,d])=>Math.abs(i-cx)<(d+width)/2+3&&Math.abs(j-cy)<21))continue;
    badge(label,cx,cy,ink);busy.push([cx,cy,width]);break;
   }
  }

  const factor=side/(2*miniRange());
  const decoded=Array.from(icons.values()).filter(i=>i.naturalWidth).length;
  if(canvas.dataset.icons!==String(decoded))canvas.dataset.icons=String(decoded);
  const key=[modelRev,decoded,side,size,x.toFixed(2),z.toFixed(2),span.toFixed(2),yaw.toFixed(3),w,h,...units.map(p=>Math.round(p.x*factor)+'/'+Math.round(p.y*factor))].join(':');
  // Круглая мини-карта: вокруг центра экрана (а не весь мир), север вверху, компас на кольце,
  // значки точек и баз, марши, рамка обзора; то, что за кругом (своя база, враги), — стрелками на кольце.
  // Нажатие на мини-карту открывает большой круглый обзор всего мира; нажатие в обзоре — перелёт туда.
  const paint=(mc,side,ox,oz,R)=>{
   const k=(side/2-7)/R,cx=side/2,cy=side/2;
   const inner=side/2-5,at=p=>[cx+(p.x-ox)*k,cy+(p.y-oz)*k];
   mc.save();mc.beginPath();mc.arc(cx,cy,inner,0,tau);mc.clip();
   mc.drawImage(layer('land'+side,side,1,g=>{const bg=g.createRadialGradient(cx,cy*.8,2,cx,cy,inner);bg.addColorStop(0,winter?'#dbe9f5':'#927849');bg.addColorStop(.76,winter?'#8fb0cb':'#51482a');bg.addColorStop(1,winter?'#1d3347':'#121e1b');g.fillStyle=bg;g.fillRect(0,0,side,side)}),0,0,side,side);
   if(terrain(mc,ox,oz,R,k,cx,objects,modelRev,size,side>180?6:1)){if(side>180)overviewKey='';else miniDirty=true}
   mc.strokeStyle='#f5ebb455';mc.lineWidth=.75;mc.setLineDash([3,3]);
   mc.beginPath();mc.arc(cx,cy,inner*.76,0,tau);mc.stroke();
   mc.setLineDash([]);mc.beginPath();mc.moveTo(cx-inner,cy);mc.lineTo(cx+inner,cy);mc.moveTo(cx,cy-inner);mc.lineTo(cx,cy+inner);mc.stroke();
   // Марши: пунктир к цели, точка отряда.
   for(const p of units){const [a,b]=at(p),m=p.m||{};const to=m.to&&objects.find(o=>o.id===m.to);
    if(to){const [ta,tb]=at(to);mc.strokeStyle=m.enemy?'#ff6a4d':p.other?'#ffe3ad88':'#56e3ff';mc.lineWidth=1.2;mc.setLineDash([3,3]);mc.beginPath();mc.moveTo(a,b);mc.lineTo(ta,tb);mc.stroke();mc.setLineDash([])}
    mc.beginPath();mc.arc(a,b,p.other?1.8:2.4,0,tau);mc.fillStyle=m.enemy?'#ff6041':p.other?'#ffd79a':'#00dbff';mc.fill();mc.strokeStyle='#071216';mc.lineWidth=1;mc.stroke()}
   for(const p of [...data.map.bases,...data.map.points,own]){
    const [a,b]=at(p);if(Math.hypot(a-cx,b-cy)>inner+6)continue;
    const r=(p===own?7:p.type?5:3.7)*(side>180?1.44:1);
    mc.save();mc.translate(a,b);
    if(p.type||p===own){
     mc.beginPath();mc.arc(0,0,r,0,tau);mc.fillStyle='#101a1de8';mc.fill();
     mc.lineWidth=1.35;mc.strokeStyle=p===own?'#3dfffc':colors[p.type];
     if(p===own){mc.shadowColor='#10ffff';mc.shadowBlur=5}
     mc.stroke();
     if(p.type)drawIcon(mc,p.type,0,0,1.68*r);
     if(p.occupied||p.occupant){
      mc.fillStyle=p.occupied?'#4bffa8':'#ff5d40';mc.beginPath();mc.arc(.7*r,-.7*r,1.8,0,tau);mc.fill();
     }
    }
    if(!p.type){
     mc.scale(r/6,r/6);mc.fillStyle=p===own?'#44fffc':'#fff1c7';
     mc.strokeStyle='#1d1b15';mc.lineWidth=.7;mc.beginPath();
     for(const [u,v] of [[-5,0],[0,-5],[5,0],[4,0],[4,4],[1.2,4],[1.2,1],[-1.2,1],[-1.2,4],[-4,4],[-4,0]])mc.lineTo(u,v);
     mc.closePath();mc.stroke();mc.fill();
    }
    mc.restore();
   }
   const aspect=w/h,bh=Math.min(inner*.56/Math.max(1,aspect),Math.max(9,span*k)),bw=Math.max(7,bh*aspect);
   if(side<180)canvas.dataset.viewRatio=(Math.max(bw,bh)/side).toFixed(3);
   mc.save();mc.translate(cx+(x-ox)*k,cy+(z-oz)*k);mc.rotate(-yaw);
   mc.fillStyle='#ffffff14';mc.strokeStyle='#ffffffd0';mc.lineWidth=1.2;
   mc.beginPath();mc.roundRect?mc.roundRect(-bw/2,-bh/2,bw,bh,3):mc.rect(-bw/2,-bh/2,bw,bh);mc.fill();mc.stroke();mc.restore();
   mc.restore();
   // Кольцо: золотая окантовка, тёмный ободок, деления и стороны света (С — красным).
   mc.drawImage(layer('ring'+side+tr('С')+tr('В'),side,2,g=>{
   const ring=g.createLinearGradient(0,0,side,side);ring.addColorStop(0,'#ffe2a0');ring.addColorStop(.5,'#b07b2c');ring.addColorStop(1,'#f6cf75');
   g.lineWidth=4;g.strokeStyle='#0b1416';g.beginPath();g.arc(cx,cy,inner+2,0,tau);g.stroke();
   g.lineWidth=2;g.strokeStyle=ring;g.beginPath();g.arc(cx,cy,inner+3.5,0,tau);g.stroke();
   g.strokeStyle='#f6d297aa';g.lineWidth=1;
   for(let d=0;d<24;d++){const a=d/24*tau,l=d%6?2:4;g.beginPath();g.moveTo(cx+Math.sin(a)*(inner-1),cy-Math.cos(a)*(inner-1));g.lineTo(cx+Math.sin(a)*(inner-1-l),cy-Math.cos(a)*(inner-1-l));g.stroke()}
   g.font='bold '+Math.round(Math.max(9,side/14))+'px system-ui';g.textAlign='center';g.textBaseline='middle';
   const marks=[[tr('С'),0,'#ffe7aa'],[tr('В'),tau/4,'#f6e7c4'],[tr('Ю'),tau/2,'#f6e7c4'],[tr('З'),tau*.75,'#f6e7c4']];
   for(const [t,a,c] of marks){
    const rw=Math.ceil(g.measureText(t).width/2)+2,rh=Math.max(6,side/19);
    const px=cx+Math.sin(a)*(cx-rw-1),py=cy-Math.cos(a)*(cy-rh-1);
    g.fillStyle='#101a1e';g.strokeStyle=ring;g.beginPath();g.roundRect(px-rw,py-rh,rw*2,rh*2,3);g.fill();g.stroke();g.fillStyle=c;g.fillText(t,px,py+.5);
   }
   }),0,0,side,side);
   // За пределами круга: своя база и чужие марши — стрелкой на кольце.
   for(const p of [own,...units.filter(u=>u.m?.enemy)]){
    const dx=(p.x-ox)*k,dy=(p.y-oz)*k,d=Math.hypot(dx,dy);if(d<=inner)continue;
    const a=Math.atan2(dy,dx),px=cx+Math.cos(a)*(inner-7),py=cy+Math.sin(a)*(inner-7);
    mc.save();mc.translate(px,py);mc.rotate(a);mc.fillStyle=p===own?'#62ffd6':'#ff6041';mc.strokeStyle='#071216';mc.lineWidth=1;
    mc.beginPath();mc.moveTo(5,0);mc.lineTo(-3,-4);mc.lineTo(-1,0);mc.lineTo(-3,4);mc.closePath();mc.fill();mc.stroke();mc.restore();
   }
  };
  miniSpan=span;
  for(const id of ['fuel','food','energy','steel','tokens'])if(!icons.has(id))drawIcon(ctx,id,-50,-50,1);
  if(miniDirty||miniKey!==key){
   miniKey=key;miniDirty=false;
   if(miniCanvas.width!==side*2)miniCanvas.width=miniCanvas.height=side*2;
   const mc=miniCanvas.getContext('2d');mc.setTransform(2,0,0,2,0,0);mc.clearRect(0,0,side,side);
   paint(mc,side,x,z,miniRange());
  }
  if(overview){
   const D=overviewSize(),okey=key+':'+D;
   if(overviewKey!==okey){overviewKey=okey;const q=Math.min(2,devicePixelRatio||1);overviewCanvas.width=overviewCanvas.height=Math.round(D*q);const oc=overviewCanvas.getContext('2d');oc.setTransform(q,0,0,q,0,0);oc.clearRect(0,0,D,D);paint(oc,D,size/2,size/2,size/2+4)}
  }
  positionMenu();
  if(high){
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(const p of objects)if(p.l||p.type==='tokens'){
    const [a,b]=project(p,p.l?2.55:1.4),r=Math.max(4,180/h*h/span);
    if(a>-r&&a<w+r&&b>-r&&b<h+r)ctx.drawImage(halo(),a-r,b-r,r*2,r*2);
   }
   ctx.restore();
  }
  ctx.drawImage(miniCanvas,left,top,side,side);
  document.body.classList.toggle('worldOverview',overview);
  canvas.dataset.overview=overview?'1':'';
  if(overview){ctx.clearRect(0,0,w,h);const D=overviewSize();ctx.fillStyle='#000b';ctx.fillRect(0,0,w,h);ctx.drawImage(overviewCanvas,(w-D)/2,(h-D)/2,D,D);ctx.font='bold 13px system-ui';badge(tr('Карта мира'),w/2,(h-D)/2-12,'#fff3cb')}
  const cx=overview?w/2:left+side/2,cy=overview?(h+overviewSize())/2+19:top+14+side;
  ctx.save();ctx.font='bold 11px monospace';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.beginPath();ctx.roundRect(cx-45,cy-10,90,20,6);ctx.fillStyle='#121b1eea';ctx.fill();ctx.strokeStyle='#e1bc71';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#ffe6ac';ctx.fillText('X: '+Math.round(x)+'  Y: '+Math.round(z),cx,cy,84);ctx.restore();
  canvas.dataset.center=Math.round(x)+','+Math.round(z);
 }
 const fingers=new Map();
 const limit=v=>clamp(v,size);
 function fly(p,scale=zoom,ms=C.flightMs){
  // Любой другой перелёт (к базе, к точке) отпускает камеру от саней.
  chase=null;touched++;
  vx=vz=0;pivot=null;
  flight={start:performance.now(),x,z,toX:limit(p.x),toZ:limit(p.y),span,toSpan:scale,ms};
 }
 function move(ms){
  const sec=dt/1000;
  // Камера летит за санями: после разбега плавно догоняет их, в середине круга показывает весь город, в конце возвращается к трону.
  const ride=chase&&!flight&&fair?.ride?.();
  if(chase&&(touched!==chase.mark||ride?.over))chase=null;
  else if(ride?.fly){
   const e=1-Math.exp(-Math.min(.1,sec)*2.1),mid=Math.sin(Math.PI*clamp((ride.u-.2)/.6,1))**2*(ride.u>.2&&ride.u<.8?1:0),side=w>h,near=side?62:Math.max(40,24/(w/h)),far=Math.min(chase.wide,near*1.7),k=1-.35*mid,home={x:chase.n.x+1.5,z:chase.n.y+(side?7:15)};
   const aim=ride.u>.93?home:{x:ride.x*k+chase.n.x*(1-k),z:(ride.z-ride.y*.9-(side?9:0))*k+(chase.n.y-4)*(1-k)};
   x+=(limit(aim.x)-x)*e;z+=(limit(aim.z)-z)*e;zoom=span=span+(near+(far-near)*mid-span)*e;vx=vz=0;
  }
  if(flight){
   const f=clamp((ms-flight.start)/flight.ms,1),u=1-(1-f)**3;
   x=flight.x+u*(flight.toX-flight.x);z=flight.z+u*(flight.toZ-flight.z);
   zoom=span=flight.span+u*(flight.toSpan-flight.span);
   if(f===1)flight=null;
  }else{
   if(!fingers.size){
    const damp=Math.exp(-C.damping*sec);
    center(x+vx*(1-damp)/C.damping,z+vz*(1-damp)/C.damping);
    vx*=damp;vz*=damp;
    if(Math.abs(vx)+Math.abs(vz)<.1)vx=vz=0;
   }
   if(span!==zoom){
    const uv=pivot&&offset(...pivot);
    span+=(zoom-span)*(1-Math.exp(-C.zoomRate*sec));
    if(Math.abs(span-zoom)<.01)span=zoom;
    if(uv){const q=offset(...pivot);center(x+uv[0]-q[0],z+uv[1]-q[1])}
   }
  }
  const at=data.map.center;
  if(!at||!loadWindow||ms-requested<C.requestMs)return;
  const lead=data.map.window*.16;
  const predict=(v,s)=>limit(v+Math.max(-lead,Math.min(lead,s*C.lookAhead)));
  const own=v=>Math.min(data.map.size,v),a=own(chase?chase.n.x:flight?flight.toX:predict(x,vx)),b=own(chase?chase.n.y:flight?flight.toZ:predict(z,vz));
  if(Math.max(Math.abs(a-at.x),Math.abs(b-at.y))>data.map.window*.2){
   requested=ms;loadWindow({x:Math.round(a),y:Math.round(b)});
  }
 }
 // На «Экономной» карта шла 30 кадров у всех. Если база только что держала больше, телефон потянет и карту: даём 60.
 // Не вытянул — сразу возвращаем ровные 30: они плавнее, чем рваные 45.
 let swift=(scene.userData.pace||0)>=48,paceAt=0,paced=0;
 function draw(ms){
  frame=requestAnimationFrame(draw);
  const targetMs=1000/(low&&!swift?C.lowFPS:C.highFPS);
  if(document.hidden||ms-last<targetMs-1.4)return;
  if(low&&swift){
   if(ms-last>400){paceAt=ms;paced=0}
   else if(paced++,ms-paceAt>2500){if(paced*1000/(ms-paceAt)<42){swift=false;scene.userData.pace=30}paceAt=ms;paced=0}
  }
  adapt(ms);dt=last<0?16:Math.min(96,ms-last);last=ms;move(ms);
  if(w!==view.w||h!==view.h){
   w=view.w;h=view.h;const d=defaultRatio();readInset();
   sharp=d;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  }
  const depth=Math.sqrt(1-tilt*tilt);
  camera.position.set(x+160*depth*Math.sin(yaw),160*tilt,z+160*depth*Math.cos(yaw));camera.lookAt(x,0,z);
  camera.right=span*w/h/2;camera.left=-camera.right;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();
  visibleGround(z,span*.5*(Math.abs(Math.cos(yaw))/tilt+Math.abs(Math.sin(yaw))*w/h));
  world.fog.near=160+.18*span;world.fog.far=160+.58*span;
  // Тени перерисовываются, только когда камера стоит (или ушла далеко): во время свайпа и зума
  // лишний проход теней давал рывки на высокой графике.
  const moving=fingers.size||flight||chase||Math.abs(vx)+Math.abs(vz)>.3,travel=Math.hypot(x-sun.target.position.x,z-sun.target.position.z);
  if(high&&(moving?travel>C.shadowTravel*2.5&&ms-shadowTime>=C.shadowMs*4:ms-shadowTime>=C.shadowMs)){
   // Reuse the same world-space depth map between updates, even while panning.
   sun.target.position.set(x,0,z);sun.position.set(x-43,65,z+24);
   sun.shadow.needsUpdate=true;shadowTime=ms;
  }
  // Своя база ушла с экрана — показать домик, стрелка смотрит в её сторону.
  const [hx,hy]=project(data.map.me,1),away=hx<0||hx>w||hy<100+inset||hy>h;
  if(away!==back.classList.contains('on'))back.classList.toggle('on',away);
  if(away){const turn=Math.round(Math.atan2(hx-w+39,h-51-hy)*180/Math.PI);if(back.turn!==turn){back.turn=turn;back.firstChild.style.transform='rotate('+turn+'deg)'}}
  build(ms/1000);marches(ms/1000);if(night){for(const q of vehicles)night.spot(q.x,q.top+.6,q.y,3.2*q.scale,LAMP,.85*night.level);night.end()}renderer.render(world,camera);
  // Пока карта едет хоть как-то (палец, разгон, зум, перелёт), подписи идут вместе с ней в каждом кадре: иначе они отстают и дрожат.
  if(!low||ms-lastHUD>=48||menuAt||moving||span!==zoom){overlay();lastHUD=ms}
 }
 let tap=null;
 function gesture(){
  const [[a,b],[i,j]=[a,b]]=[...fingers.values()];
  return {a:(a+i)/2,b:(b+j)/2,len:Math.hypot(i-a,j-b),angle:Math.atan2(j-b,i-a)};
 }
 function center(u,v){
  const soften=(n,m)=>{
   const dist=m>n?size-n:n;
   return limit(n+(m-n)*Math.min(1,.16+dist/6));
  };
  x=soften(x,u);z=soften(z,v);
 }
 canvas.onpointerdown=e=>{touched++;
  if(menuAt){showMenu(null);tap=null;return}
  if(root.querySelector('#sheet.open, nav.expanded'))return;
  flight=pivot=null;vx=vz=0;dragAt=performance.now();
  canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);tap=fingers.size===1?gesture():null;
 };
 canvas.onpointermove=e=>{
  if(root.querySelector('#sheet.open, nav.expanded')){canvas.onpointercancel(e);return}
  if(!fingers.has(e.pointerId))return;
  const prev=gesture();fingers.set(e.pointerId,[e.clientX,e.clientY]);const now=gesture();
  if(tap&&Math.hypot(now.a-tap.a,now.b-tap.b)>6)tap=null;
  const [u,v]=offset(prev.a-w/2,prev.b-h/2);
  if(prev.len>2&&now.len>2){zoom=Math.max(14,Math.min(142,zoom*prev.len/now.len));yaw+=now.angle-prev.angle;pivot=[now.a-w/2,now.b-h/2]}
  const [i,j]=offset(now.a-w/2,now.b-h/2);const beforeX=x,beforeZ=z;
  center(x+u-i,z+v-j);
  const ms=performance.now(),rate=1000/Math.max(12,ms-dragAt);dragAt=ms;
  if(fingers.size===1){
   const speed=(prior,d)=>.55*prior+.45*Math.max(-100,Math.min(100,d*rate));
   vx=speed(vx,x-beforeX);vz=speed(vz,z-beforeZ);
  }
 };
 canvas.onpointercancel=e=>{fingers.delete(e.pointerId);vx=vz=0;tap=null};
 canvas.onpointerup=e=>{
  fingers.delete(e.pointerId);if(performance.now()-dragAt>100||tap)vx=vz=0;
  if(root.querySelector('#sheet.open, nav.expanded')){tap=null;return}
  if(!tap)return;
  const {a,b}=tap;tap=null;menuAt=null;menu.hidden=true;
  if(overview){
   const D=overviewSize(),f=(D/2-7)/(size/2+4),u=a-(w-D)/2-D/2,v=b-(h-D)/2-D/2;
   overview=false;miniDirty=true;
   if(Math.hypot(u,v)>D/2)return;
   const aim={x:limit(size/2+u/f),y:limit(size/2+v/f)};
   let closest=aim,dist=Math.max(2,6/f);
   for(const p of objects){const d=Math.hypot(aim.x-p.x,aim.y-p.y);if(d<dist){closest=p;dist=d}}
   fly(closest);return;
  }
  const u=a-w+mini+10,v=b-C.miniTop-inset;
  if(Math.hypot(u-mini/2,v-mini/2)<=mini/2){overview=true;overviewKey='';miniDirty=true;return}
  if(fair?.hit(a,b,project)){select({north:true});return}
  const hit=labels.find(q=>q.width&&Math.abs(q.cx-a)<q.width/2&&b<q.cy+12&&b>q.cy-12-q.rise)||
   labels.map(q=>({...q,d:Math.hypot(q.a-a,q.b-b)})).sort((a,b)=>a.d-b.d)[0];
  if(hit&&(hit.d==null||hit.d<Math.max(17,2.7*scaleFor(hit.p)*h/span)))select(hit.p);
  else{
   const [dx,dz]=offset(a-w/2,b-h/2);
   select({x:Math.round(clamp(x+dx,size)),y:Math.round(clamp(z+dz,size))});
  }
 };
 canvas.onwheel=e=>{e.preventDefault();touched++;if(menuAt||root.querySelector('#sheet.open, nav.expanded'))return;flight=null;pivot=[e.clientX-w/2,e.clientY-h/2];zoom=Math.max(14,Math.min(142,zoom*Math.exp(e.deltaY*.001)))};
 graphics();
 // Prime the colour attributes and the cloth shader before the first pan.
 forts.begin(0);forts.show(data.map.me,0,0,0,1,0);forts.end();
 sites.begin(0);
 for(const type of siteTypes)sites.show({type},0,0,0,1,0);
 sites.end();warm(renderer,world,camera);renderer.compile(world,camera);sites.begin(0);sites.end();
 forts.begin(0);forts.end();
 if(target!==state.map.me){x=state.map.me.x;z=state.map.me.y;fly(target,31)}
 draw(performance.now());
 return {back(){if(overview){overview=false;miniDirty=true;return true}if(menuAt){showMenu(null);return true}return false},menu:showMenu,graphics,update,center:()=>({x:Math.round(x),y:Math.round(z)}),focus:p=>fly(p,31),close(){
  cancelAnimationFrame(frame);
  for(const o of nodes.values())if(o.group)release(o);
  scenery.dispose();
  clearTimeout(hide);calm();domes.dispose();festoon?.dispose();night?.dispose();shut=true;keepPrograms();fair?.leave(world);forts.dispose();sites.dispose();overview=false;overviewKey='';convoy.dispose();sun.shadow.dispose();renderer.shadowMap.type=baseFilter;setGraphics(quality,false);world.clear();canvas.remove();menu.remove();back.remove();listing.remove();pole?.remove();clearInterval(insetTimer);document.body.classList.remove('regionMode','worldOverview');scene.userData.region=false;
 }};
}

// Карта репетирует под экраном загрузки: песок, модели построек и шейдеры готовы заранее, и кнопка «Мир» открывает её без паузы.
// Шейдеры видеочип собирает сам в стороне: ответа здесь не ждём.
export async function prepare(map){
 landscape(new T.Scene(),map?.size?extent(map):200);
 // Остальное — уже после загрузки, по кусочку и только пока игрок не трогает экран.
 addEventListener('base-ready',()=>later().catch(console.warn),{once:true});
}
const nap=ms=>new Promise(r=>setTimeout(r,ms));
let touch=-1e9;
// Ждём тихой минутки: палец не на экране, игра открыта. false — карту уже открыли, репетировать поздно.
async function quiet(ms=60){do await nap(ms);while(!scene.userData.region&&(document.hidden||performance.now()-touch<900));return !scene.userData.region}
async function later(){
 const note=()=>{touch=performance.now()},kinds=['pointerdown','pointermove','wheel'];
 for(const e of kinds)addEventListener(e,note,{passive:true,capture:true});
 try{
  await nap(900);
  if(winter){const m=await import('./map-winter.js');while(await quiet()&&!m.ready());}
  if(await quiet())await rehearse(scene.userData.mapView);
 }finally{for(const e of kinds)removeEventListener(e,note,{capture:true})}
}
async function rehearse(map){
 const size=map?.size?extent(map):200;
 const stage=setting(),{world,camera,sun,domes,forts,sites,scenery,festoon,night}=stage,mode=quality==='auto'?autoLevel():quality,high=mode==='high',low=mode==='low',detail=high?2:low?0:1;
 landscape(world,size);
 const convoy=mapUnits(world),calm=snowfall(world,460);let fair=null;
 const north=winter?map?.north||{x:60,y:60,r:30}:null;
 if(winter)try{const m=await import('./map-winter.js');fair=m.holiday(world)}catch(e){console.warn(e)}
 const shadows=renderer.shadowMap,was=[shadows.enabled,shadows.type];
 sites.prepare(detail);sun.castShadow=high;await quiet();
 const seen=[1,5,10,20].map((l,i)=>({id:-9-i,l,x:60+i*9,y:60,emblem:0,might:1}));
 forts.begin(0);sites.begin(0);domes.begin(0,detail);festoon?.begin(0,700,1);night?.begin();
 for(const p of seen){await quiet(30);forts.show(p,p.x,0,p.y,1,high?2:low?0:1,undefined,high);domes.show(p.x,0,p.y,1);await quiet(30);if(festoon)festive(festoon,forts,sites,p,rank(p),p.x,0,p.y,1);night?.house(p.x,1,p.y,6,p.x)}
 for(const type of siteTypes){await quiet(30);for(const d of new Set([0,detail]))sites.show({type,id:-3},60,0,70,1,d,'',high)}
 await quiet(30);
 scenery.draw(60,60,60,90,.22,detail,seen,0,0,size,north);
 await quiet(30);fair?.draw(performance.now()/1000,60,north?.x,north?.y,.6,north,scenery,festoon,night);
 forts.end();sites.end();domes.end();festoon?.end(60);night?.end();
 await quiet(30);convoy.update([{m:{army:{rifle:3},kind:'raid'},a:{x:60,y:60},b:{x:70,y:70},x:62,y:62,top:0,dir:0,scale:1},{m:{},other:true,a:{x:60,y:60},b:{x:70,y:70},x:64,y:62,top:0,dir:0,scale:1},{m:{},parked:true,x:66,y:62,top:0,dir:0,scale:1}],[{x:70,y:60,top:0,strength:20,type:'fuel',id:-4}],[],1,mode,62,62,40);
 const dress=()=>{shadows.enabled=high;shadows.type=high?T.BasicShadowMap:was[1]},undress=()=>{[shadows.enabled,shadows.type]=was};
 await quiet(30);dress();try{warm(renderer,world,camera);renderer.compile(world,camera);keepPrograms()}finally{undress()}
 // Шейдеры собираются в стороне. Потом рисуем карту по частям прямо перед кадром базы: база ложится сверху, и игрок ничего не видит,
 // а модели и текстуры уже лежат в видеопамяти.
 await quiet(1200);
 const things=[];world.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)things.push(o);else o.visible=true});
 camera.position.set(60,125,160);camera.lookAt(60,0,60);camera.left=-60;camera.right=60;camera.top=60;camera.bottom=-60;camera.updateProjectionMatrix();sun.target.position.set(60,0,60);sun.position.set(17,65,84);
 // За кадр — не больше 30 тысяч точек: столько видеопамять принимает незаметно.
 for(let i=0,next=0;i<things.length&&!scene.userData.region;i=next){
  await quiet(30);
  let load=0;while(next<things.length&&(next===i||next-i<6&&load+(things[next].geometry.attributes.position?.count||0)<3e4))load+=things[next++].geometry.attributes.position?.count||0;
  things.forEach((o,j)=>{o.visible=j>=i&&j<next});
  const drawn=await new Promise(done=>{
   const go=()=>{updaters.splice(updaters.indexOf(go),1);if(scene.userData.region)return done(false);dress();const auto=shadows.autoUpdate;shadows.autoUpdate=sun.shadow.needsUpdate=true;
    try{renderer.render(world,camera)}catch(e){console.warn(e)}finally{undress();shadows.autoUpdate=auto}done(true)};
   updaters.push(go);
  });
  if(!drawn)break;
 }
 keepPrograms();for(const o of things)o.visible=true;
 // Свои шейдеры three.js забывает вместе с последним материалом, поэтому репетиционные не выбрасываем.
 world.traverse(o=>{for(const m of [o.material,o.customDepthMaterial])if(m?.isShaderMaterial)m.dispose=()=>{}});
 calm();convoy.dispose();fair?.leave(world);domes.dispose();forts.dispose();sites.dispose();scenery.dispose();festoon?.dispose();night?.dispose();sun.shadow.dispose();world.clear();
}
