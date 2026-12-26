// Живность зимы за стеной: стада бегущих оленей и Санта на санях, который время от времени объезжает базу.
// Внутри стен ничего не ездит и не стоит. Сколько чего рисовать, решает уровень графики (plan в js/winter.js).
import {THREE as T,scene,ground,updaters} from './core.js';
import {winter,bare,plan} from './winter.js';
import {clay} from './clay.js';
import {deer,sitter} from './winter-parts.js';
export {clay};
const {sin,cos,PI,abs,max,min,hypot,atan2}=Math,tau=PI*2;
const life=new T.Group();life.name='winterLife';if(winter)scene.add(life);

// ---------- высота земли ----------
const land=ground.geometry.attributes.position,{width,widthSegments:N}=ground.geometry.parameters;
const at=(i,j)=>land.getY(min(N,max(0,j))*(N+1)+min(N,max(0,i)));
export function level(x,z){
 const u=(x/width+.5)*N,v=(z/width+.5)*N,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;
 return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g;
}

const time={value:0};
function gallop(material){
 material.onBeforeCompile=sh=>{
  sh.uniforms.runT=time;
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
  attribute vec4 joint;attribute float beat;uniform float runT;
  mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  float ph=runT*9.5+beat;float isLeg=step(5.,joint.w);float lp=ph+joint.w-10.;
  float hip=isLeg*(.12+.72*sin(lp)),knee=isLeg*step(position.y,joint.z)*(.25+.95*max(0.,sin(lp+1.35)));float rearing=.085*sin(ph+.6);
  if(joint.y>0.)knee*=1.15;
  objectNormal.yz=spin(rearing)*(spin(hip)*(spin(-knee)*objectNormal.yz));`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed.yz=spin(-knee)*(transformed.yz-vec2(joint.z,joint.y))+vec2(joint.z,joint.y);
  if(isLeg>.5)transformed.yz=spin(hip)*(transformed.yz-joint.xy)+joint.xy;
  if(position.y>1.3&&position.z>.45)transformed.y+=.045*sin(ph+2.2)*(position.z-.45);
  transformed.yz=spin(rearing)*(transformed.yz-vec2(1.,0.))+vec2(1.,0.);
  transformed.y+=.16*max(0.,sin(ph+1.9))-.02;`);
 };
 return material;
}
const HERDS=4,HERD=4,RUN=5,TEAM=6,ALL=HERDS*HERD+RUN+TEAM;
const body=deer(),beat=new Float32Array(ALL).map((_,i)=>i*2.399%tau);
const pulse=new T.InstancedBufferAttribute(beat.slice(),1);body.setAttribute('beat',pulse);
const herd=new T.InstancedMesh(body,gallop(bare(new T.MeshLambertMaterial({vertexColors:true}))),ALL);
herd.name='reindeer';herd.frustumCulled=false;herd.raycast=()=>{};life.add(herd);

// Мягкое пятно тени: настоящие тени за стену не достают.
const spot=document.createElement('canvas');spot.width=spot.height=64;
{const g=spot.getContext('2d'),f=g.createRadialGradient(32,32,4,32,32,31);f.addColorStop(0,'#1c3350a8');f.addColorStop(.55,'#1c335058');f.addColorStop(1,'#1c335000');g.fillStyle=f;g.fillRect(0,0,64,64)}
const disc=new T.PlaneGeometry(1,1);disc.rotateX(-PI/2);
export const blob=[disc,null];
const shade=new T.InstancedMesh(disc,blob[1]=new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),ALL+1);
shade.name='lifeShade';shade.frustumCulled=false;shade.raycast=()=>{};shade.renderOrder=1;life.add(shade);

// ---------- сани, Санта и мешок ----------
function sleigh(){
 const k=clay(),red=0xb81c22,deep=0x7d1016,gold=0xe8b545,wood=0x5b3a22,fur=0xf7f4ee,skin=0xe8b08d;
 // Борт: силуэт с высокой спинкой и завитком спереди.
 const S=new T.Shape();S.moveTo(-1.15,.42);S.lineTo(.95,.42);S.quadraticCurveTo(1.42,.5,1.5,.98);S.quadraticCurveTo(1.5,1.24,1.28,1.2);S.quadraticCurveTo(1.12,.86,.72,.84);S.lineTo(-.25,.84);S.quadraticCurveTo(-.72,.92,-.86,1.42);S.quadraticCurveTo(-.98,1.74,-1.3,1.66);S.quadraticCurveTo(-1.46,1,-1.15,.42);
 const turn=(x,s)=>new T.Matrix4().makeRotationY(-PI/2).setPosition(x,0,0);
 for(const s of [-1,1])k.put(new T.ExtrudeGeometry(S,{depth:.07,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:10}),red,turn(s*.62+.035));
 k.box(deep,0,.46,-.1,1.24,.1,2.1);k.box(red,0,.7,1.12,1.22,.52,.09,-.35);k.box(red,0,1.05,-1.12,1.22,1.12,.1,.16);k.box(deep,0,.72,-.62,1.16,.46,.7);k.ball(0x9c1a20,0,.98,-.6,.56,.13,.36);
 for(const s of [-1,1]){
  // Золотой кант и полозья с завитком.
  k.tube(gold,[[s*.67,1.68,-1.28,.035],[s*.67,1.44,-.86,.035],[s*.67,.96,-.6,.035],[s*.67,.86,-.2,.035],[s*.67,.86,.7,.035],[s*.67,.94,1.08,.035],[s*.67,1.22,1.3,.035]],6);
  k.tube(gold,[[s*.6,.07,-1.55,.04],[s*.6,.06,-.6,.045],[s*.6,.06,.7,.045],[s*.6,.12,1.45,.045],[s*.6,.42,1.92,.04],[s*.6,.78,1.86,.035],[s*.6,.82,1.62,.03],[s*.6,.66,1.6,.015]],7);
  for(const z of [-1,-.1,.8])k.tube(wood,[[s*.6,.08,z,.035],[s*.6,.45,z,.035]],5);
  k.ball(gold,s*.685,.66,.35,.03,.11,.11,0,0,0,8);k.ball(gold,s*.685,.66,-.35,.03,.11,.11,0,0,0,8);
 }
 sitter(k);
 // Мешок и подарки.
 k.ball(0x8a5f34,0,1.42,-1.05,.55,.56,.4,.1,0,0,12);k.tube(0x8a5f34,[[0,1.85,-1.05,.2],[0,2,-1.08,.12],[0,2.12,-1.1,.22]],10);k.tube(gold,[[0,1.96,-1.07,.15],[0,2.01,-1.08,.15]],10);
 for(const [c,r,x,y,z,s,a] of [[0x2f8f5b,gold,-.36,1.92,-.94,.3,.3],[0x2f6fc4,fur,.36,1.86,-1,.32,-.4],[0xd8a12c,red,.02,.62,.72,.32,.5],[0x6f3fa8,gold,-.34,.6,.8,.24,-.2]]){k.box(c,x,y,z,s,s,s,0,a);k.box(r,x,y,z,s*1.03,s*1.03,s*.2,0,a);k.box(r,x,y,z,s*.2,s*1.03,s*1.03,0,a);k.ball(r,x,y+s*.56,z,s*.2,s*.1,s*.2,0,0,0,6)}
 // Фонари.
 for(const s of [-1,1]){k.tube(0x2a2420,[[s*.67,.98,1.2,.02],[s*.7,1.42,1.36,.02]],5);k.ball(0xffd877,s*.7,1.36,1.42,.075,.1,.075,0,0,0,8)}
 return k.done();
}
const santa=new T.Mesh(sleigh(),bare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
santa.name='santa';santa.raycast=()=>{};santa.visible=false;life.add(santa);
const glow=new T.Mesh(new T.SphereGeometry(.075,8,6),new T.MeshBasicMaterial({color:0xff2a1c}));glow.raycast=()=>{};glow.visible=false;life.add(glow);
const reins=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(TEAM*2*3*2),3)),new T.LineBasicMaterial({color:0x5c2a16}));
reins.name='reins';reins.frustumCulled=false;reins.raycast=()=>{};reins.visible=false;life.add(reins);
// Снежная пыль из-под полозьев.
const PUFF=60,puffs=Array.from({length:PUFF},()=>({t:9,x:0,y:0,z:0,vx:0,vz:0,h:1}));
const flake=document.createElement('canvas');flake.width=flake.height=32;
{const g=flake.getContext('2d'),f=g.createRadialGradient(16,16,0,16,16,16);f.addColorStop(0,'#ffffffff');f.addColorStop(.45,'#ffffffa0');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,32,32)}
const dustPos=new T.BufferAttribute(new Float32Array(PUFF*3),3),dustCol=new T.BufferAttribute(new Float32Array(PUFF*4),4);
const dust=new T.Points(new T.BufferGeometry().setAttribute('position',dustPos).setAttribute('color',dustCol),new T.PointsMaterial({map:new T.CanvasTexture(flake),size:1.15,transparent:true,depthWrite:false,vertexColors:true}));
dust.name='snowDust';dust.frustumCulled=false;dust.raycast=()=>{};dust.visible=false;life.add(dust);

// ---------- пути ----------
// Круг идёт сразу за стеной, на виду у игрока. По нему бегает стадо, а Санта приезжает издалека, объезжает базу и уезжает.
// Остальные стада кружат вокруг рощ в углах.
// Квадрат с круглыми углами: внутри остаются забор, вышки и фонари.
const D=33.8,R=9,LAPS=[],side=(p,q)=>{for(let i=0;i<=8;i++)LAPS.push([p[0]+(q[0]-p[0])*i/8,p[1]+(q[1]-p[1])*i/8])},E=D-R;
side([-D,0],[-D,E]);for(const [cx,cz,a,p,q] of [[-E,E,PI,[-E,D],[E,D]],[E,E,PI/2,[D,E],[D,-E]],[E,-E,0,[E,-D],[-E,-D]]]){for(let i=1;i<6;i++){const w=a-i*PI/12;LAPS.push([cx+R*cos(w),cz+R*sin(w)])}side(p,q)}
const LAST=[...Array(5)].map((_,i)=>{const w=-PI/2-(i+1)*PI/12;return [-E+R*cos(w),-E+R*sin(w)]});
const line=(p,closed)=>{const c=new T.CatmullRomCurve3(p.map(([x,z])=>new T.Vector3(x,0,z)),closed,'centripetal');c.arcLengthDivisions=900;return c};
const lap=line([...LAPS,...LAST,[-D,-E],[-D,-E*.66],[-D,-E*.33]],true),LAP=lap.getLength();
const curve=line([[-128,-30],[-90,-16],[-62,-9.4],[-48,-9],[-41,-8.8],[-36.6,-7.9],[-34.3,-4.4],...LAPS,[-34,-D-.1],[-47,-35],[-62,-39.6],[-92,-56],[-126,-74]]),LONG=curve.getLength();
export const GROVE=41.6,LOOP=[6.3,5.1];
const marks=[...Array(300).keys()].map(i=>curve.getPoint(i/299));
export const track=(x,z)=>{ // насколько близко точка к трассе или кругу оленей; деревья там не растут
 let d=1e9;for(const p of marks)d=min(d,hypot(p.x-x,p.z-z)-1.9);
 const q=hypot((abs(x)-GROVE)/LOOP[0],(abs(z)-GROVE)/LOOP[1]);return min(d,abs(q-1)*6-1.7);
};
const o=new T.Object3D(),q=new T.Quaternion(),up=new T.Vector3(),Y=new T.Vector3(0,1,0),none=new T.Matrix4().makeScale(0,0,0),pt=new T.Vector3(),v=new T.Vector3();
function stand(x,z,a,s,lift=0){ // ставит на землю с наклоном по склону
 const e=.9,y=level(x,z);up.set(level(x-e,z)-level(x+e,z),2*e,level(x,z-e)-level(x,z+e)).normalize();
 o.position.set(x,y+lift,z);o.quaternion.setFromUnitVectors(Y,up).multiply(q.setFromAxisAngle(Y,a));o.scale.setScalar(s);o.updateMatrix();
}
function shadow(i,x,z,a,w,l){stand(x,z,a,1,.07);o.scale.set(w,1,l);o.updateMatrix();shade.setMatrixAt(i,o.matrix)}
const prev=[],lead=new T.Matrix4();
const SPEED=8.2,PAUSE=45,SIZE=1.5;let ride=-1,run=-1,turn=0,calm=12,last=0,puffAt=0,puffN=0;
export const show=(r,h)=>{ride=r??-1;run=h??-1;calm=1e9}; // для проверки: поставить сани или стадо в нужное место
// Кто сейчас несётся по дорожке: от этих точек разбегаются эльфы.
export const rushing=[];
export const road=s=>along(lap,LAP,((s%LAP)+LAP)%LAP),ROAD=LAP;
function along(c,L,s){const k=min(1,max(0,s/L));c.getPointAt(k,pt);c.getTangentAt(k,v);return [pt.x,pt.z,atan2(v.x,v.z)]}
updaters.push(t=>{
 const dt=min(.1,max(0,t-last));last=t;if(scene.userData.region)return;
 time.value+=dt;
 const p=plan();let n=0;
 for(let h=0;h<HERDS;h++)for(let i=0;i<HERD;i++,n++){
  if(h>=p.herds||i>=p.herd){herd.setMatrixAt(n,none);shade.setMatrixAt(n,none);continue}
  const cx=[1,-1,1,-1][h]*GROVE,cz=[1,-1,-1,1][h]*GROVE,dir=h%2?1:-1;
  const w=dir*(time.value*(.78+.05*h)+h*1.7)-dir*i*.36,wob=((i*7+h*3)%5-2)*.22,rx=LOOP[0]+wob,rz=LOOP[1]+wob;
  const x=cx+rx*cos(w),z=cz+rz*sin(w),a=atan2(-dir*rx*sin(w),dir*rz*cos(w)),s=(i?1.26:1.45)-.05*(i%3);
  stand(x,z,a,s);herd.setMatrixAt(n,o.matrix);shadow(n,x,z,a,1.3*s,2.5*s);
 }
 // По дорожке по очереди проносятся то Санта, то стадо, между ними долгая тишина.
 rushing.length=0;
 if(ride<0&&run<0){calm-=dt;if(calm<=0){if(turn++%2)run=0;else ride=0}}
 if(ride>=0&&(ride+=dt*SPEED)>LONG+4){ride=-1;calm=PAUSE}
 if(run>=0&&(run+=dt*SPEED)>LONG+18){run=-1;calm=PAUSE}
 for(let i=0;i<RUN;i++,n++){
  const at=run-i*2.7;
  if(run<0||i>=p.run||at<=0||at>=LONG){herd.setMatrixAt(n,none);shade.setMatrixAt(n,none);continue}
  const [x,z,a]=along(curve,LONG,at),side=(i%2?1:-1)*(i?.75:0),X=x+side*cos(a),Z=z-side*sin(a),s=(i?1.3-.05*(i%3):1.48)*min(1,at/9,(LONG-at)/9);
  stand(X,Z,a,s);herd.setMatrixAt(n,o.matrix);shadow(n,X,Z,a,1.3*s,2.5*s);if(!i||i===p.run-1)rushing.push([x,z]);
 }
 const on=ride>0&&ride<LONG,size=on?min(1,ride/9,(LONG-ride)/9)*SIZE:0;
 santa.visible=reins.visible=glow.visible=on;
 if(on){
  const base=max(0,ride-12),[x,z,a]=along(curve,LONG,base);rushing.push([x,z],along(curve,LONG,base+12));stand(x,z,a,size);santa.position.copy(o.position);santa.quaternion.copy(o.quaternion);santa.scale.copy(o.scale);
  santa.rotateZ(.025*sin(t*5.1));santa.updateMatrixWorld();shadow(ALL,x,z,a,2.4*size,4.6*size);
  const r=reins.geometry.attributes.position;let c=0;
  for(let i=0;i<TEAM;i++){
   if(i>=p.team){herd.setMatrixAt(n+i,none);shade.setMatrixAt(n+i,none);for(let k=0;k<4;k++)r.setXYZ(c++,x,-9,z);continue}
   const row=i>>1,s=i%2?1:-1,[X,Z,A]=along(curve,LONG,base+4.6+row*3.7),dx=X+s*.78*size*cos(A),dz=Z-s*.78*size*sin(A);
   stand(dx,dz,A,size*.98);lead.copy(o.matrix);herd.setMatrixAt(n+i,lead);shadow(n+i,dx,dz,A,1.3*size,2.5*size);
   if(row===(p.team>>1)-1&&s===-1){ // нос повторяет движение головы из шейдера бега
    const ph=time.value*9.5+beat[n+i],w=.085*sin(ph+.6),y=.67+.045*sin(ph+2.2)*1.05,z=1.51;
    glow.position.set(0,1+cos(w)*y-sin(w)*z+.16*max(0,sin(ph+1.9))-.02,sin(w)*y+cos(w)*z).applyMatrix4(lead);glow.scale.setScalar(size)}
   // Вожжи: руки — холка — следующая пара.
   v.set(s*.25,1.22,.36);if(row)v.copy(prev[s+1]);else v.applyMatrix4(santa.matrixWorld);
   const w=new T.Vector3(-s*.2,1.32,.42).applyMatrix4(lead);r.setXYZ(c++,v.x,v.y,v.z);r.setXYZ(c++,(v.x+w.x)/2,(v.y+w.y)/2-.09,(v.z+w.z)/2);r.setXYZ(c++,(v.x+w.x)/2,(v.y+w.y)/2-.09,(v.z+w.z)/2);r.setXYZ(c++,w.x,w.y,w.z);prev[s+1]=w;
  }
  r.needsUpdate=true;
  if(p.dust&&t-puffAt>.03){puffAt=t;for(const s of [-1,1]){const f=puffs[puffN++%PUFF],k=(puffN*7919%13)/13-.5;Object.assign(f,{t:0,h:.6+(puffN*37%11)/9,x:x+s*.6*size*cos(a)-1.5*size*sin(a),z:z-s*.6*size*sin(a)-1.5*size*cos(a),vx:s*cos(a)*(.7+k)-sin(a)*.6,vz:-s*sin(a)*(.7+k)-cos(a)*.6});f.y=level(f.x,f.z)}}
 }else{for(let i=0;i<TEAM;i++){herd.setMatrixAt(n+i,none);shade.setMatrixAt(n+i,none)}shade.setMatrixAt(ALL,none)}
 dust.visible=!!p.dust&&puffs.some(f=>f.t<1);
 if(dust.visible){puffs.forEach((f,i)=>{f.t+=dt*1.1;const k=f.t<1?1-f.t:0;dustPos.setXYZ(i,f.x+f.vx*f.t*1.6,f.y+.1+2.4*f.h*f.t*(1-f.t)+.25*f.t,f.z+f.vz*f.t*1.6);dustCol.setXYZW(i,1,1,1,.85*k)});dustPos.needsUpdate=dustCol.needsUpdate=true}
 // Спрятанных оленей видеочипу не отдаём: сдвигаем видимых в начало списка.
 const M=herd.instanceMatrix.array;let seen=0;
 for(let i=0;i<ALL;i++){if(!M[i*16+5])continue;if(seen!==i)M.copyWithin(seen*16,i*16,i*16+16);if(pulse.array[seen]!==beat[i]){pulse.array[seen]=beat[i];pulse.needsUpdate=true}seen++}
 herd.count=seen;
 herd.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true;
});

