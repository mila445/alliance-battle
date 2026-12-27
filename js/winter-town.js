// Пряничный городок вокруг базы: домики, леденцы, дорожки, фонари по четыре на сторону и гирлянды между ними.
// Всё стоит за забором: внутри, где строят здания, ничего нет. Днём фонари и их гирлянды погашены.
import {THREE as T,scene,renderer,updaters} from './core.js';
import {bare,plan} from './winter.js';
import {level,road,ROAD} from './winter-life.js';
import {house,lolly,stick,gift,post,HEAD} from './winter-parts.js';
import {string,lampMaterial,wireMaterial} from './garland.js';
import {dark,WARM,LAMP} from './winter-night.js';
const {sin,cos,PI,abs,hypot,floor,min,max}=Math,tau=PI*2;
const town=new T.Group();town.name='winterTown';scene.add(town);
const skin=bare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));

// ---------- места: сторона базы, вдоль стороны, от центра, поворот, вид ----------
export const turn=(side,u,d)=>{const a=side*PI/2,c=Math.round(cos(a)),s=Math.round(sin(a));return [c*u+s*d,c*d-s*u,a]};
export const HOUSES=[[0,-17,40.6,.12,0],[0,1,42,-.05,1],[0,18,40.4,-.14,2],[1,-18,40.5,.12,1],[1,0,41.8,.04,2],[1,17,40.6,-.12,0],[2,-17,40.5,.1,2],[2,1,42,0,0],[2,18,40.6,-.12,1],[3,13,41,-.1,1],[3,-1,41.6,.05,0],[3,24,40.4,-.16,2]]
 .map(([side,u,d,r,kind])=>{const [x,z,a]=turn(side,u,d);return {x,z,a:a+PI+r,kind,side,u,d}});
const LAMPS=[0,1,2,3].flatMap(side=>[-26.6,-8.9,8.9,26.6].map(u=>{const [x,z,a]=turn(side,u,30.1);return {x,z,a,side,k:abs(u)>20?.55:1}}));
export const taken=(x,z,r=0)=>HOUSES.some(h=>hypot(h.x-x,h.z-z)<5.6+r)||PROPS.some(p=>hypot(p.x-x,p.z-z)<1.4+r)||HOUSES.some(h=>{ // дорожка к двери
 const c=cos(h.side*PI/2),s=sin(h.side*PI/2),u=c*x-s*z,d=s*x+c*z;return abs(u-h.u)<1.7+r&&d>33&&d<h.d});
// Леденцы и сладости между домиками.
const PROPS=[];
for(const h of HOUSES)for(const s of [-1,1]){
 const put=(kind,u,d,size,r=0)=>{const [x,z,a]=turn(h.side,h.u+s*u,d);PROPS.push({side:h.side,kind,x,z,a:a+PI+r,size,seed:PROPS.length})};
 put('cane',1.75,37,1.25,s>0?PI:0);                    // пара тростей у начала дорожки
 put('lolly',5.2,h.d-1.2+.5*s,s>0?1.25:1.05,-.25*s);
 put('gift',4.1,h.d-2.7,1.05,.5*s);
}

const panes=[]; // стёкла окон и фонарей: ночью светятся
const o=new T.Object3D();
// Каждая сторона — одна модель (вторая — мелочи): сторону, которой не видно, видеочип пропускает целиком.
const heap=[...Array(8)].map(()=>[]);
function crowd(geo,list,size,extra=0){
 for(const p of list){o.position.set(p.x,level(p.x,p.z)-.06,p.z);o.rotation.set(0,p.a,0);o.scale.setScalar(size(p));o.updateMatrix();p.at=o.matrix.clone();heap[p.side+4*extra].push([geo,p.at])}
}
function pour(list,name){
 const total=list.reduce((a,[g])=>a+g.attributes.position.count,0),P=new Float32Array(total*3),N=new Int8Array(total*4),C=new Uint8Array(total*4),v=new T.Vector3(),nm=new T.Matrix3();let at=0,q=0;
 // По четыре байта на вершину: три байта подряд часть видеочипов читает со сдвигом, и модель тянет.
 for(const [g,m] of list){const {position,normal,color}=g.attributes;nm.getNormalMatrix(m);
  for(let i=0;i<position.count;i++,at+=3,q+=4){v.fromBufferAttribute(position,i).applyMatrix4(m).toArray(P,at);v.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize();N[q]=v.x*127;N[q+1]=v.y*127;N[q+2]=v.z*127;C[q]=min(255,color.getX(i)*255);C[q+1]=min(255,color.getY(i)*255);C[q+2]=min(255,color.getZ(i)*255);C[q+3]=255}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('color',new T.BufferAttribute(C,4,true));g.computeBoundingSphere();
 const m=new T.Mesh(g,skin);m.name=name;m.matrixAutoUpdate=false;m.raycast=()=>{};town.add(m);return m;
}
const BIG=1.2;
for(const kind of [0,1,2]){
 const [geo,glass]=house(kind),list=HOUSES.filter(h=>h.kind===kind);crowd(geo,list,()=>BIG);
 for(const h of list)for(const g of glass)panes.push(g.clone().applyMatrix4(h.at));
}
for(const [kind,make,extra] of [['lolly',lolly,1],['gift',gift,1],['cane',stick,0]])crowd(make(),PROPS.filter(p=>p.kind===kind),p=>p.size,extra);
crowd(post(),LAMPS,()=>1.15);
const sides=heap.map((list,i)=>pour(list,(i<4?'town':'sweets')+i%4)),extras=sides.slice(4);heap.length=0;
const bulbGlass=new T.CylinderGeometry(.49,.38,.82,6).toNonIndexed();bulbGlass.translate(0,HEAD+.02,0);
const lampPanes=LAMPS.map(l=>bulbGlass.clone().applyMatrix4(l.at));

// Стекло днём матовое, ночью горит поверх темноты.
function pane(list,color,order,opacity){
 const pos=[];for(const g of list)pos.push(...g.attributes.position.array);
 const m=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
 m.renderOrder=order;m.frustumCulled=false;m.raycast=()=>{};town.add(m);return m;
}
pane(lampPanes,0xc9d8df,2,.75).name='lantern-off';
const lit=pane([...panes,...lampPanes],0xffdf8a,1003,0);lit.name='town-lit';lit.visible=false;

// ---------- дорожки: брусчатка под снегом, края тают в сугробах (tools/road.py) ----------
const stones=new T.TextureLoader().load(new URL('../img/winter/road.webp',import.meta.url).href);stones.colorSpace=T.SRGBColorSpace;stones.wrapT=T.RepeatWrapping;stones.anisotropy=8;
{
 const pos=[],uv=[],idx=[];
 const ribbon=(points,width,close)=>{let run=0;const base=pos.length/3;points.forEach(([x,z,a],i)=>{if(i)run+=hypot(x-points[i-1][0],z-points[i-1][1]);for(const s of [-1,0,1]){const X=x+s*width/2*cos(a),Z=z-s*width/2*sin(a);pos.push(X,level(X,Z)+.09,Z);uv.push((s+1)/2,run/width)}if(i)for(const e of [0,1]){const k=base+(i-1)*3+e;idx.push(k,k+1,k+3,k+1,k+4,k+3)}})};
 // Большой круг идёт по трассе саней: олени и Санта бегут по дорожке.
 const n=220;ribbon(Array.from({length:n+1},(_,i)=>road(i/n*ROAD)),5.2);
 for(const h of HOUSES){const list=[];for(let i=0;i<=5;i++){const [x,z,a]=turn(h.side,h.u,34.9+(h.d-2.7-34.9)*i/5);list.push([x,z,a])}ribbon(list,3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,bare(new T.MeshLambertMaterial({map:stones,transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));m.name='ginger-road';m.receiveShadow=true;m.raycast=()=>{};m.matrixAutoUpdate=false;town.add(m);
}

// ---------- гирлянды от фонаря к фонарю ----------
const shared={time:{value:0},high:{value:1},dense:{value:1},bulb:{value:.5},least:{value:3},night:{value:0},lit:{value:0}};
{
 const top=LAMPS.map(l=>[l.x,level(l.x,l.z)+HEAD*1.15-.5,l.z]);
 // Обход по кругу: фонари каждой стороны идут подряд.
 const order=[...top.keys()].sort((a,b)=>Math.atan2(top[a][2],top[a][0])-Math.atan2(top[b][2],top[b][0]));
 const s=string([{line:order.map(i=>top[i]),tier:0,closed:true}],{step:.62,sag:.085,deep:1.5}),g=new T.BufferGeometry(),w=new T.BufferGeometry();
 for(const [k,a,n] of [['position',s.at,3],['tint',s.tint,3],['turn',s.turn,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));w.setAttribute('position',new T.Float32BufferAttribute(s.wire,3));
 const points=new T.Points(g,lampMaterial(shared,false)),lines=new T.LineSegments(w,wireMaterial(false));points.renderOrder=1002;points.name='lantern-garland';
 for(const m of [points,lines]){m.frustumCulled=false;m.raycast=()=>{};town.add(m)}
}
const size=new T.Vector2(),smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
updaters.push(t=>{
 const n=dark(),p=plan(),on=smooth(.2,.5,n);renderer.getDrawingBufferSize(size);
 shared.time.value=t%3600;shared.high.value=size.y;shared.dense.value=p.bulbs;shared.least.value=(p.bulbs<1?4.6:3.6)*renderer.getPixelRatio();shared.night.value=n;shared.lit.value=on;
 lit.visible=on>.01;lit.material.opacity=on;for(const m of extras)m.visible=p.bulbs===1;
});
// Свет: у каждого фонаря широкое пятно на снегу и яркая середина, у домиков — тёплый отсвет окон.
export function lanterns(night){
 const n=night.level;if(n<.2)return;const k=smooth(.25,.6,n),rich=plan().bulbs===1;
 night.spot(0,0,0,52,WARM,.4*k);
 for(const l of LAMPS){const y=level(l.x,l.z);night.spot(l.x,y+1,l.z,17,LAMP,.95*k*l.k);night.spot(l.x,y+1.2,l.z,11,WARM,.8*k*l.k);if(rich)night.spot(l.x,y+HEAD*1.15,l.z,2.4,LAMP,.9*k)}
 for(const h of HOUSES){const y=level(h.x,h.z);night.spot(h.x,y+2,h.z,9.5,LAMP,.9*k);if(rich)night.spot(h.x,y+2,h.z,6,WARM,.8*k)}
}
