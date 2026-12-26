// Гирлянды: сами находят края крыш по модели здания и провисают вдоль них. Лампочки — одна пачка точек, провод — линии.
import {steady} from './steady.js';
import * as T from 'three';
import {dark} from './winter-night.js';
const {min,max,abs,hypot,floor,ceil,round,sin}=Math;
const N=60;
// Вид на модель сверху: высота в каждой клетке.
function relief(tris){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(let i=0;i<tris.length;i+=3){const x=tris[i],z=tris[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
 const cell=max(x1-x0,z1-z0,.1)/N,W=ceil((x1-x0)/cell)+1,D=ceil((z1-z0)/cell)+1,h=new Float32Array(W*D).fill(-1);
 const put=(i,j,y)=>{const k=j*W+i;if(i>=0&&j>=0&&i<W&&j<D&&y>h[k])h[k]=y};
 for(let t=0;t<tris.length;t+=9){
  const a=(tris[t]-x0)/cell,A=(tris[t+2]-z0)/cell,ya=tris[t+1],b=(tris[t+3]-x0)/cell,B=(tris[t+5]-z0)/cell,yb=tris[t+4],c=(tris[t+6]-x0)/cell,G=(tris[t+8]-z0)/cell,yc=tris[t+7];
  put(floor(a),floor(A),ya);put(floor(b),floor(B),yb);put(floor(c),floor(G),yc);
  const s=(b-a)*(G-A)-(c-a)*(B-A);if(abs(s)<1e-6)continue;
  for(let j=floor(min(A,B,G));j<=max(A,B,G);j++)for(let i=floor(min(a,b,c));i<=max(a,b,c);i++){
   const X=i+.5,Z=j+.5,u=((X-a)*(G-A)-(c-a)*(Z-A))/s,v=((b-a)*(Z-A)-(X-a)*(B-A))/s;
   if(u>=-.001&&v>=-.001&&u+v<=1.001)put(i,j,ya+u*(yb-ya)+v*(yc-ya));
  }
 }
 return {h,W,D,cell,x0,z0};
}
// Самый большой цельный кусок не ниже заданной высоты: мачты и трубы отдельно не обвиваем.
function slab({h,W,D},level){
 const seen=new Uint8Array(W*D);let best=[];
 for(let s=0;s<h.length;s++){
  if(seen[s]||h[s]<level)continue;
  const list=[s];seen[s]=1;
  for(let q=0;q<list.length;q++){const k=list[q],i=k%W;for(const n of [i?k-1:-1,i<W-1?k+1:-1,k-W,k+W])if(n>=0&&n<h.length&&!seen[n]&&h[n]>=level){seen[n]=1;list.push(n)}}
  if(list.length>best.length)best=list;
 }
 return best;
}
function hull(p){
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),half=list=>{const o=[];for(const q of list){while(o.length>1&&turn(o.at(-2),o.at(-1),q)<=0)o.pop();o.push(q)}o.pop();return o};
 return [...half(p),...half(p.reverse())];
}
// Возвращает нити: каждая — опоры [x,y,z] по кругу и номер яруса снизу.
export function eaves(tris,{tiers=2,low=.8,gap=.8,slope=0}={}){
 const map=relief(tris),{h,W,cell,x0,z0}=map;
 let base=0,top=0;for(const y of h){if(y>.12)base++;top=max(top,y)}
 const step=.1,bins=new Float32Array(ceil(top/step)+3);for(const y of h)if(y>=low)bins[floor(y/step)]++;
 const found=[],flat=[...bins.keys()].map(i=>[i*step,bins[i]+(bins[i+1]||0)]).sort((a,b)=>b[1]-a[1]);
 const ring=y=>{
  const cells=slab(map,y);if(cells.length*cell*cell<.45)return;
  const own=new Set(cells),pts=[];
  for(const k of cells){const i=k%W,j=floor(k/W);if(!own.has(k-1)||!own.has(k+1)||!own.has(k-W)||!own.has(k+W)||!i||i===W-1)pts.push([i,j],[i+1,j],[i,j+1],[i+1,j+1])}
  let line=hull(pts);
  // Близкие углы сливаем, длинные стороны делим опорами там, где под ними есть стена.
  const near=.42/cell;for(let i=0;i<line.length&&line.length>4;){const q=line[(i+1)%line.length];if(hypot(q[0]-line[i][0],q[1]-line[i][1])<near)line.splice((i+1)%line.length,1);else i++}
  const out=[];
  line.forEach((a,i)=>{
   const b=line[(i+1)%line.length],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])*cell/1.25)),d=hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/d,nz=-(b[0]-a[0])/d;
   for(let k=0;k<n;k++){
    const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
    if(k){let wall=false;for(let r=.5;r<5;r++)if(own.has(floor(z-nz*r)*W+floor(x-nx*r)))wall=true;if(!wall)continue}
    out.push([x0+x*cell+nx*.05,y,z0+z*cell+nz*.05]);
   }
  });
  return out;
 };
 // Скатная крыша плоского края не имеет: её высоту задаём сами долей от верха.
 if(slope){const line=ring(top*slope);if(line)found.push({y:top*slope,line})}
 for(const [y,n] of flat){
  if(found.length>=tiers||n<base*.045)break;
  if(found.some(f=>abs(f.y-y)<gap))continue;
  const line=ring(y);if(line)found.push({y,line});
 }
 if(!found.length){const line=ring(top*.6);if(line)found.push({y:top*.6,line})}
 return found.sort((a,b)=>a.y-b.y).map((f,tier)=>({line:f.line,tier,closed:true}));
}
// Спираль вокруг мачты.
export const coil=(x,z,r0,r1,y0,y1,turns)=>({tier:0,taut:true,line:[...Array(turns*10+1)].map((_,i,a)=>{const f=i/(a.length-1),r=r0+(r1-r0)*f;return [x+r*Math.cos(f*turns*6.283),y0+(y1-y0)*f,z+r*sin(f*turns*6.283)]})});

const PARTY=['#ff2f2a','#ffb31f','#20d65c','#2f9bff','#ff4fc3'],GOLD=['#ffc64a','#ffe09a'];
export const tones={party:PARTY,gold:GOLD};
// Нити → лампочки (x,y,z, цвет, номер) и отрезки провода.
export function string(strands,{step=.36,sag=.13,deep=.34,tone=t=>t?GOLD:PARTY}={}){
 const at=[],tint=[],turn=[],wire=[],c=new T.Color();let n=0;
 for(const {line,tier,closed,taut} of strands){
  const palette=tone(tier).map(k=>c.set(k).getHex(T.SRGBColorSpace)).map(k=>[(k>>16)/255,(k>>8&255)/255,(k&255)/255]);
  let rest=0;
  for(let i=0;i<line.length-(closed?0:1);i++){
   const a=line[i],b=line[(i+1)%line.length],L=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),drop=taut?0:min(deep,sag*L);
   const p=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f-4*drop*f*(1-f),a[2]+(b[2]-a[2])*f];
   const cut=taut?1:L>5?14:4;for(let k=0;k<cut;k++)wire.push(...p(k/cut),...p((k+1)/cut));
   const count=taut?0:max(1,round(L/step));
   for(let k=0;k<count;k++){const q=p(k/count);at.push(q[0],q[1]-.05,q[2]);tint.push(...palette[n%palette.length]);turn.push(n++)}
   if(taut){for(;rest<L;rest+=step){const q=p(rest/L);at.push(...q);tint.push(...palette[n%palette.length]);turn.push(n++)}rest-=L}
  }
 }
 return {at,tint,turn,wire};
}
// place — место здания на карте (x,y,z,размер); на базе всё уже в мировых координатах.
export function lampMaterial(shared,placed){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{lit:{value:1},...shared},
  vertexShader:steady(`${placed?'attribute vec4 place;':''}attribute vec3 tint;attribute float turn;uniform float time,high,dense,bulb,least,night,lit;varying vec3 c;varying float glow;
  void main(){
   vec3 p=${placed?'position*place.w+place.xyz':'position'};float s=${placed?'place.w':'1.'};
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   float unit=projectionMatrix[1][1]*high*.5/gl_Position.w*s,odd=mod(turn,2.);
   // Волна света медленно бежит по нити, каждая лампочка немного мерцает сама.
   float ph=turn*2.4${placed?'+place.x*1.7+place.z':''};
   glow=.72+.28*sin(time*1.9-turn*.55)+.1*sin(time*4.3+ph);
   c=tint;
   gl_PointSize=(max(least,unit*bulb))*(.9+.16*glow)*(1.+.28*night);
   // Издалека лампочки сливались бы в полосу: оставляем каждую вторую.
   if((unit*.36<least*.42||dense<.75)&&odd>.5)gl_Position=vec4(9.,9.,9.,1.);
   gl_Position.z-=.0012*gl_Position.w;
  }`),
  fragmentShader:`uniform float night,lit;varying vec3 c;varying float glow;void main(){
   float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
   float body=1.-smoothstep(.34-.1*night,.46-.1*night,d),hot=1.-smoothstep(.0,.3,d),halo=(1.-d)*(1.-d)*glow;
   vec3 rgb=mix(c*(.72+.34*glow),vec3(1.,.98,.92),hot*.75*glow);
   // Погашенная лампочка — просто цветное стекло без сияния.
   rgb=mix(c*.55+.08,rgb,lit);halo*=lit;
   gl_FragColor=vec4(rgb*body+c*halo*(.55+.2*night)*(1.-body),body+halo*.42*(1.-night)*(1.-body));}`});
}
export const wireMaterial=placed=>placed?new T.ShaderMaterial({vertexShader:'attribute vec4 place;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position*place.w+place.xyz,1.);gl_Position.z-=.0006*gl_Position.w;}',fragmentShader:'void main(){gl_FragColor=vec4(.07,.2,.13,1.);}'}):new T.LineBasicMaterial({color:0x14301f});

// Общая карта: одна пачка на каждый вид постройки, места зданий приходят каждый кадр.
export function mapGarlands(world,plan){
 const kinds=new Map(),shared={time:{value:0},high:{value:1},dense:{value:1},bulb:{value:.42},least:{value:4},night:{value:0}},lamps=lampMaterial(shared,true),cords=wireMaterial(true);
 const attr=(g,k,a,n)=>g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),n));
 function make(form,options){
  const s=string(form(),options),place=new T.InstancedBufferAttribute(new Float32Array(4*96),4).setUsage(T.DynamicDrawUsage);
  const g=new T.InstancedBufferGeometry(),w=new T.InstancedBufferGeometry();
  attr(g,'position',s.at,3);attr(g,'tint',s.tint,3);attr(g,'turn',s.turn,1);attr(w,'position',s.wire,3);g.setAttribute('place',place);w.setAttribute('place',place);
  const points=new T.Points(g,lamps),lines=new T.LineSegments(w,cords);points.renderOrder=1002;points.name='map-garland';
  for(const m of [points,lines]){m.frustumCulled=false;m.raycast=()=>{};world.add(m)}
  return {points,lines,place,n:0};
 }
 return {
  show(key,form,options,x,y,z,scale){
   if(!kinds.has(key))kinds.set(key,make(form,options));
   const k=kinds.get(key);if(k.n<96)k.place.setXYZW(k.n++,x,y,z,scale);
  },
  begin(t,high,ratio){shared.time.value=t%3600;shared.night.value=dark();shared.high.value=high;shared.least.value=4*ratio;shared.dense.value=plan().bulbs;for(const k of kinds.values())k.n=0},
  end(span){for(const k of kinds.values()){const on=k.n>0;k.points.visible=on;k.lines.visible=on&&plan().wires&&span<60;k.points.geometry.instanceCount=k.lines.geometry.instanceCount=k.n;if(on)k.place.needsUpdate=true}},
  dispose(){for(const k of kinds.values()){k.points.removeFromParent();k.lines.removeFromParent();k.points.geometry.dispose();k.lines.geometry.dispose()}lamps.dispose();cords.dispose();kinds.clear()}
 };
}
// Готовая модель карты → треугольники без движущихся деталей.
export function still(geo,moving){
 const p=geo.attributes.position,a=geo.attributes.action,ix=geo.index?.array,n=ix?ix.length:p.count,out=[];
 for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>ix?ix[i+k]:i+k);if(a&&t.some(k=>moving(a.getX(k))))continue;for(const k of t)out.push(p.getX(k),p.getY(k),p.getZ(k))}
 return out;
}
