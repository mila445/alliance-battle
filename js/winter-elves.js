// Жители пряничного городка: ходят друг к другу в гости по дорожке, разбегаются от Санты и оленей. И дым из труб.
import {steady} from './steady.js';
import {THREE as T,scene,renderer,updaters} from './core.js';
import {plan} from './winter.js';
import {level,road,ROAD,rushing,blob} from './winter-life.js';
import {HOUSES,turn} from './winter-town.js';
import {elf,elfMaterial,Crew} from './elf.js';
const {sin,cos,PI,abs,min,max,hypot,atan2}=Math,SIZE=1.35,LANE=1.7,SAFE=3.2,WALK=1.75,RUN=5.4;
let seed=31;const rnd=(a=0,b=1)=>{seed=seed*48271%2147483647;return a+(b-a)*seed/2147483647};
// Где дорожка домика выходит на большой круг.
const spots=[...Array(720)].map((_,i)=>[i/720*ROAD,...road(i/720*ROAD)]);
const homes=HOUSES.map(h=>{const [gx,gz]=turn(h.side,h.u,35.5),[dx,dz]=turn(h.side,h.u,h.d-3);let best=spots[0],b=1e9;for(const p of spots){const d=hypot(p[1]-gx,p[2]-gz);if(d<b){b=d;best=p}}return {s:best[0],door:[dx,dz]}}).sort((a,b)=>a.s-b.s);
const lane=(s,out)=>{const [x,z,a]=road(s);let nx=cos(a),nz=-sin(a);if(nx*x+nz*z<0){nx=-nx;nz=-nz}return [x+nx*out,z+nz*out,a,nx,nz]};
const group=new T.Group();group.name='winterElves';scene.add(group);
const material=elfMaterial(),crews=[new Crew(group,elf(0x2f9a4f,0xd8232a),material,8),new Crew(group,elf(0xc92a35,0x2f9a4f),material,8)];
const people=[...Array(12)].map((_,i)=>({home:i,at:i,to:i,mode:'in',wait:2+i*2.7,q:0,out:LANE,phase:rnd(0,9),face:0,pace:rnd(.88,1.14),x:0,z:0}));
const shade=new T.InstancedMesh(blob[0],blob[1],12);Object.assign(shade,{frustumCulled:false,renderOrder:1,name:'elfShade'});shade.raycast=()=>{};group.add(shade);
const o=new T.Object3D(),turnTo=(a,b,k)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return a+d*k};
// Путь: дверь → ворота → по краю дорожки → ворота → дверь соседа.
function step(e,dt){
 const A=homes[e.at],B=homes[e.to];
 if(e.mode==='in'){
  if((e.wait-=dt)>0)return null;
  // В гости к соседу, а из гостей — домой.
  e.to=e.at===e.home?(e.home+(rnd()<.5?1:homes.length-1))%homes.length:e.home;e.mode='walk';e.q=0;e.out=LANE;return step(e,dt);
 }
 const gate=lane(A.s,LANE),end=lane(B.s,LANE),L1=hypot(gate[0]-A.door[0],gate[1]-A.door[1]),L3=hypot(end[0]-B.door[0],end[1]-B.door[1]);
 let arc=(B.s-A.s+ROAD)%ROAD;const dir=arc<ROAD/2?1:-1;if(dir<0)arc=ROAD-arc;
 const total=L1+arc+L3,on=e.q>L1&&e.q<L1+arc;
 let danger=99;for(const [x,z] of rushing)danger=min(danger,hypot(x-e.x,z-e.z));
 const scared=danger<(e.scared?19:15)&&(on||abs(e.q-L1)<2.5||abs(e.q-L1-arc)<2.5);e.scared=scared;
 let speed=WALK*e.pace,x,z,face,stride=.95,wave=0,lean=.03;
 if(scared){
  // Прочь с дороги: бегом в снег, там разворачиваются и машут вслед.
  const before=e.out;e.out=min(SAFE,e.out+RUN*dt);speed=0;
  const s=A.s+dir*min(arc,max(0,e.q-L1)),p=lane(s,e.out);[x,z]=p;const away=atan2(p[3],p[4]);
  if(e.out>before){face=away;stride=1.5;lean=.16;e.phase+=dt*17}else{face=away+PI;stride=0;wave=1;lean=0;e.phase+=dt*4.4}
 }else{
  if(e.out>LANE+.05&&on){e.out=max(LANE,e.out-WALK*dt*1.2);speed*=.45}
  e.q+=speed*dt;e.phase+=dt*speed*4.6;
  if(e.q>=total){e.at=e.to;e.mode='in';e.wait=rnd(6,17);return null}
  if(e.q<L1){const f=e.q/L1;x=A.door[0]+(gate[0]-A.door[0])*f;z=A.door[1]+(gate[1]-A.door[1])*f;face=atan2(gate[0]-A.door[0],gate[1]-A.door[1])}
  else if(e.q<L1+arc){const p=lane(A.s+dir*(e.q-L1),e.out);[x,z]=p;face=p[2]+(dir<0?PI:0)}
  else{const f=(e.q-L1-arc)/L3;x=end[0]+(B.door[0]-end[0])*f;z=end[1]+(B.door[1]-end[1])*f;face=atan2(B.door[0]-end[0],B.door[1]-end[1]);if(L3*(1-f)<1.3){wave=1}}
 }
 e.x=x;e.z=z;e.face=turnTo(e.face,face,min(1,dt*9));
 // У двери человечек «входит»: растёт или уменьшается за полшага.
 const size=min(1,e.q/.7,(total-e.q)/.7);
 return {x,z,size,stride,wave,lean};
}
let last=0;
updaters.push(t=>{
 const dt=min(.1,max(0,t-last));last=t;if(scene.userData.region)return;
 const many=plan().elves;for(const c of crews)c.begin();let n=0;group.visible=many>0;if(!many)return;
 people.forEach((e,i)=>{
  if(i>=many)return;const p=step(e,dt);if(!p||p.size<=.02)return;
  const y=level(p.x,p.z)+.05;o.position.set(p.x,y,p.z);o.rotation.set(0,e.face,0);o.scale.setScalar(SIZE*p.size*(.92+.04*(i%4)));o.updateMatrix();
  crews[i%2].add(o.matrix,e.phase,p.stride,p.wave,p.lean);
  o.position.y=y+.07;o.scale.set(1.5*p.size,1,1.5*p.size);o.updateMatrix();shade.setMatrixAt(n++,o.matrix);
 });
 for(const c of crews)c.end();shade.count=n;shade.visible=n>0;if(n)shade.instanceMatrix.needsUpdate=true;
});
export const meet=()=>people.map(e=>[e.mode,e.x,e.z,!!e.scared]); // для проверки

// ---------- дым из труб ----------
const PUFF=9,pos=[],age=[],v=new T.Vector3();
for(let k=0;k<PUFF;k++)HOUSES.forEach((h,i)=>{v.set(-1.35,6,-.9).applyMatrix4(h.at);pos.push(v.x,v.y,v.z);age.push(k,i*.37)});
const time={value:0},high={value:1},some={value:PUFF},g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('age',new T.Float32BufferAttribute(age,2));
const smoke=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time,high,some},
 vertexShader:steady(`attribute vec2 age;uniform float time,high,some;varying float a;void main(){float f=fract(time*.105+age.x/some+age.y);
  vec3 p=position+vec3(.35*sin(time*.6+age.y*9.+f*4.)+2.4*f*f,4.6*f,.3*cos(time*.5+age.y*7.+f*3.)+.9*f*f);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=projectionMatrix[1][1]*high*.5/gl_Position.w*(1.15+3.3*f);a=min(1.,f*9.)*(1.-f)*1.05;}`),
 fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float s=(1.-d*d);vec3 c=mix(vec3(.5,.54,.62),vec3(.84,.87,.93),clamp(1.1-gl_PointCoord.y*1.1,0.,1.));gl_FragColor=vec4(c,a*s*s);}'}));
smoke.name='chimneySmoke';smoke.frustumCulled=false;smoke.raycast=()=>{};smoke.renderOrder=4;scene.add(smoke);
const size=new T.Vector2();
updaters.push(t=>{const n=plan().smoke;time.value=t%9500;some.value=n;g.setDrawRange(0,n*HOUSES.length);renderer.getDrawingBufferSize(size);high.value=size.y});
