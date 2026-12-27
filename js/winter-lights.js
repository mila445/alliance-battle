// Гирлянды на зданиях базы. Нити считаются один раз по модели, здание переставили — переезжают вместе с ним.
import {THREE as T,scene,renderer,updaters} from './core.js';
import {BUILDINGS as sites} from './labels.js';
import {warehouseReady} from './warehouse.js';
import {eaves,string,coil,lampMaterial,wireMaterial} from './garland.js';
import {plan} from './winter.js';
import {dark} from './winter-night.js';
const shared={time:{value:0},high:{value:1},dense:{value:1},bulb:{value:.36},least:{value:3},night:{value:0}};
const points=new T.Points(new T.BufferGeometry(),lampMaterial(shared,false)),wires=new T.LineSegments(new T.BufferGeometry(),wireMaterial(false));
points.name='garlands';points.renderOrder=1002;wires.name='garland-wires';
for(const m of [points,wires]){m.frustumCulled=false;m.raycast=()=>{};m.visible=false;scene.add(m)}
const known=new Map(),one=new T.Vector3(1,1,1),frame=new T.Matrix4(),inverse=new T.Matrix4(),local=new T.Matrix4(),v=new T.Vector3();
const place=b=>frame.compose(b.holder.position,b.holder.quaternion,one);
const solid=m=>m.isMesh&&!m.isSkinnedMesh&&m.geometry.attributes.position&&!m.material.transparent&&!m.userData.moving&&!(m.material.opacity<.6);
const LIVE=/^(windRotor|beam|crank|rod|linkL|linkR|charge|flag|lamp)$/;
function pose(b){
 b.holder.updateWorldMatrix(true,true);inverse.copy(place(b)).invert();const out=new Map();
 (function walk(o){if(!o.visible||LIVE.test(o.name))return;if(solid(o))out.set(o,new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));o.children.forEach(walk)})(b.holder);
 return out;
}
function measure(b,before){
 const tris=[];
 for(const [m,at] of pose(b)){
  const old=before.get(m);if(!old||old.elements.some((x,i)=>Math.abs(x-at.elements[i])>.0005))continue;
  const g=m.geometry,p=g.attributes.position,ix=g.index?.array,n=ix?ix.length:p.count;
  for(let c=0;c<(m.isInstancedMesh?m.count:1);c++){
   if(m.isInstancedMesh){m.getMatrixAt(c,local);local.premultiply(at)}else local.copy(at);
   for(let i=0;i<n;i++){v.fromBufferAttribute(p,ix?ix[i]:i).applyMatrix4(local);tris.push(v.x,v.y-.2,v.z)}
  }
 }
 const kind=b.key.split(':')[0];
 if(!tris.length)return {at:[],tint:[],turn:[],wire:[]};
 const big=kind==='hq',s=kind==='wind'?mast(tris):eaves(tris,{tiers:big?3:2,gap:big?1.1:.9,slope:kind==='kitchen'?.42:0});
 for(const q of s)for(const p of q.line)p[1]+=.2;
 return string(s,{step:big?.4:.36});
}
// Ветряк: нить вьётся по мачте.
function mast(t){
 let top=0;for(let i=1;i<t.length;i+=3)top=Math.max(top,t[i]);
 const ring=(a,b)=>{let x=0,z=0,n=0,r=0;for(const k of [0,1]){for(let i=0;i<t.length;i+=3)if(t[i+1]>a&&t[i+1]<b){if(k)r=Math.max(r,Math.hypot(t[i]-x,t[i+2]-z));else{x+=t[i];z+=t[i+2];n++}}if(!k){if(!n)return;x/=n;z/=n}}return [x,z,r]};
 const up=ring(top*.8,top*.92)||ring(top*.6,top);if(!up)return [];
 return [coil(up[0],up[1],.26,.14,top*.14,top*.84,6)];
}
let shown='',packed=-9;
function gather(){
 const at=[],tint=[],turn=[],wire=[];
 for(const b of sites){
  const k=known.get(b.holder);if(!k?.data||!b.holder.visible)continue;
  const m=place(b);k.where.copy(m);
  for(const [from,to] of [[k.data.at,at],[k.data.wire,wire]])for(let i=0;i<from.length;i+=3){v.set(from[i],from[i+1],from[i+2]).applyMatrix4(m);to.push(v.x,v.y,v.z)}
  for(const x of k.data.tint)tint.push(x);for(const x of k.data.turn)turn.push(x);
 }
 const set=(m,name,a,n)=>m.geometry.setAttribute(name,new T.Float32BufferAttribute(a,n));
 points.geometry.dispose();wires.geometry.dispose();points.geometry=new T.BufferGeometry();wires.geometry=new T.BufferGeometry();
 set(points,'position',at,3);set(points,'tint',tint,3);set(points,'turn',turn,1);set(wires,'position',wire,3);
}
let ready=false;
Promise.race([warehouseReady,new Promise(r=>setTimeout(r,9000))]).then(()=>{ready=true},()=>{ready=true});
// По одному зданию за раз: счёт не должен дёргать картинку.
setInterval(()=>{
 if(!ready||scene.userData.region||document.hidden)return;
 for(const b of sites){
  if(!b.holder?.visible)continue;
  const k=known.get(b.holder);
  if(!k){known.set(b.holder,{poses:pose(b),since:performance.now(),where:new T.Matrix4()});return}
  if(!k.data&&performance.now()-k.since>350){k.data=measure(b,k.poses);k.poses=null;return}
 }
},45);
const size=new T.Vector2();
updaters.push(t=>{
 const p=plan();let key='',moved=false;
 for(const b of sites){const k=known.get(b.holder);if(!k?.data||!b.holder.visible)continue;key+=b.key+'|';if(!moved&&!k.where.equals(place(b)))moved=true}
 // Пока здания меряются одно за другим, общий набор пересобираем раз в полсекунды, а не после каждого.
 if((key!==shown&&t-packed>.5)||moved){shown=key;packed=t;gather()}
 renderer.getDrawingBufferSize(size);
 shared.time.value=t%3600;shared.night.value=dark();shared.high.value=size.y;shared.least.value=(p.bulbs<1?4.6:3.5)*renderer.getPixelRatio();shared.dense.value=p.bulbs;
 points.visible=!!shown;wires.visible=!!shown&&!!p.wires;
});
