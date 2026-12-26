// Stable world coordinates. Changing visibility must not advance the random
// sequence for any other object, even when an occupied site changes hands.
import {CONFIG as C} from './map-config.js';
export const tau=2*Math.PI;
export function random(seed){
 let state=seed|0;
 return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
}
const smooth=t=>t*t*(3-2*t);
export function grassland(x,z){
 const d=Math.hypot(x*.91,z*1.13)+4*Math.sin(x*.18)+3*Math.cos(z*.23);
 return smooth(Math.max(0,Math.min(1,(68-d)/37)));
}
// Seamless multi-octave value noise, baked once. The shader samples just a
// single mipmapped texture regardless of the number of dunes and ripples.
export function sandPixels(size,seed){
 const rnd=random(seed),buf=new Uint8Array(size*size*4);
 function field(n){
  const values=Float32Array.from({length:n*n},()=>rnd());
  const mask=n-1;
  return (u,v)=>{
   const x=u*n,z=v*n,a=Math.floor(x),b=Math.floor(z);
   const i=a&mask,j=(a+1)&mask,p=(b&mask)*n,q=((b+1)&mask)*n;
   const f=smooth(x-a),g=smooth(z-b);
   return (values[p+i]*(1-f)+values[p+j]*f)*(1-g)+(values[q+i]*(1-f)+values[q+j]*f)*g;
  };
 }
 const broad=field(4),mid=field(8),grain=field(32),dust=field(128);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/size,v=j/size,k=(j*size+i)*4;
  const m=mid(u,v),b=broad(u,v),g=grain(u,v),d=dust(u,v);
  const rusty=smooth(Math.max(0,Math.min(1,(.63*m+.28*g+.09*d-.515)*3.8)));
  const wave=6*v+2*u+.92*b+.37*m;
  const crest=Math.max(0,Math.cos(tau*wave));
  const ripple=Math.cos(tau*(wave*6+.16*g));
  const dune=crest**3*smooth(Math.max(0,Math.min(1,(b-.19)*1.61)))*(1-.72*rusty);
  const l=(b-.5)*18+(g-.5)*5+(d-.5)*6+(rnd()-.5)*5+dune*(27+12*ripple);
  buf[k]=Math.min(255,232+l-31*rusty);
  buf[k+1]=178+l-55*rusty;
  buf[k+2]=104+l*.83-28*rusty;
  buf[k+3]=255;
 }
 return buf;
}
// Paths follow the three fixed regional population centres. Retain their
// course across streaming boundaries. Each sample represents a pebble patch.
function trails(){
 const map=new Map(),seeds=C.trailCenters;
 for(let i=0;i<seeds.length;i++){
  const rnd=random(C.seed+7919*i),[a,b]=seeds[i],[c,d]=seeds[(i+1)%seeds.length];
  const dx=c-a,dz=d-b,len=Math.hypot(dx,dz);
  const at=t=>{
   const bend=Math.sin(t*Math.PI)*(4.9*Math.sin(t*12+i)+1.7*Math.sin(t*23));
   return [a+t*dx-bend*dz/len,b+t*dz+bend*dx/len];
  };
  for(let t=0;t<1;){
   const [x,z]=at(t),[u,v]=at(t+.001),angle=Math.atan2(z-v,u-x);
   const key=Math.floor(x/C.chunk)+','+Math.floor(z/C.chunk);
   if(!map.has(key))map.set(key,[]);
   const list=map.get(key);
   list.push({kind:'path',x,z,angle,scale:.8+rnd()*.41,level:0});
   if(rnd()<.135){
    const side=(rnd()<.5?-1:1)*(.49+rnd()*.25);
    list.push({kind:'grass',x:x+side*Math.sin(angle),z:z+side*Math.cos(angle),angle:rnd()*tau,scale:.47+rnd()*.35,level:1});
   }
   t+=.00058/Math.hypot(u-x,v-z);
  }
 }
 return map;
}
const routes=trails();
export const radii={snowman:1.1,lantern:.45,xtree:2.35,path:.59,grass:.72,shrub:.77,acacia:1.95,pond:4.45,wreck:1.51,slab0:2.05,slab1:2.25,slab2:2.25,slab3:2.38,ridge:4.95};
export function clearOf(p,objects){
 const radius=radii[p.kind]*p.scale;
 for(const o of objects){
  if(o.round){if(Math.hypot(o.x-p.x,o.y-p.z)<o.round+(p.kind==='path'?0:radius))return false;continue}
  const extent=o.type?C.siteScale*2.34:2.55*C.baseScale[C.stages.filter(l=>o.l>=l).length];
  const dx=Math.max(0,Math.abs(o.x-p.x)-extent),dz=Math.max(0,Math.abs(o.y-p.z)-extent);
  const gap=radius+(p.kind==='path'?.17:3);
  if(dx*dx+dz*dz<gap*gap)return false;
 }
 return true;
}
export function layout(i,j){
 const key=i+','+j,pebbles=routes.get(key)||[],items=pebbles.slice();
 const rnd=random(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(C.seed,83492791));
 const point=(inset=1)=>inset+rnd()*(C.chunk-2*inset);
 const add=(kind,x,z,scale,level)=>{
  const angle=rnd()*tau,r=radii[kind]*scale;
  if(items.some(p=>{
   const gap=r+radii[p.kind]*p.scale;
   return (p.x-x)**2+(p.z-z)**2<gap*gap;
  }))return;
  items.push({kind,x,z,scale,level,angle});
 };
 const X=i*C.chunk,Z=j*C.chunk;
 // Reserve exactly one oasis candidate in each 2×2 group of tiles.
 const pool=random(Math.imul(i>>1,165667)^Math.imul(j>>1,72683)^C.seed);
 if(((i&1)+2*(j&1))===Math.floor(pool()*4)){
  add('pond',X+point(6),Z+point(6),.86+.28*rnd(),0);
 }
 for(let n=0;n<6;n++){
  const kind=n===0&&rnd()<.69?'ridge':'slab'+Math.floor(rnd()*4);
  const scale=.64+rnd()*.49,margin=scale*radii[kind];
  add(kind,X+point(margin),Z+point(margin),scale,n<2?0:n<4?1:2);
 }
 if(rnd()<.16)add('wreck',X+point(2),Z+point(2),.81,1);
 for(let n=0;n<8;n++){
  const x=X+point(2.4),z=Z+point(2.4);
  if(rnd()<.175+.77*grassland(x,z))add('acacia',x,z,.59+.59*rnd(),n<3?0:n<6?1:2);
 }
 for(let n=0;n<42;n++){
  const x=X+point(),z=Z+point(),s=grassland(x,z);
  if(n>=31&&s<.36)continue;
  add(rnd()<.44+.33*s?'shrub':'grass',x,z,.41+rnd()*.79,n<9?0:n<20?1:2);
 }
 return items;
}
