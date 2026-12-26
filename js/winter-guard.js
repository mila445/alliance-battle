// Охрана подарка: двое стрелков в новогодней форме. Время от времени издали выскакивает снеговик — его расстреливают в снежки.
import {THREE as T,scene,updaters} from './core.js';
import {bare,plan} from './winter.js';
import {clay} from './clay.js';
import {giftAt} from './winter-gift.js';
import {freeCells} from './sector.js';
const {sin,cos,PI,abs,hypot,atan2,min,max,random}=Math;
const skin=bare(new T.MeshLambertMaterial({vertexColors:true})),fire=new T.MeshBasicMaterial({color:0xffd257,transparent:true,depthWrite:false});
const group=new T.Group();group.name='giftGuard';group.visible=false;scene.add(group);
const FLOOR=.33;
// Белый камуфляж с красной отделкой, колпак поверх каски, автомат с бантом. Лицом по +Z.
function shooter(){
 const k=clay(),white=0xeef3f8,grey=0xaebccb,red=0xc81e28,dark=0x23292e,gold=0xf0b840,face=0xe3ac86;
 const camo=(x,y,z)=>sin(x*19+y*7)+sin(y*17-z*13)>.95?grey:white;
 for(const s of [-1,1]){k.tube(camo,[[s*.15,.78,s*.02,.125],[s*.19,.45,s*.09,.115],[s*.2,.16,s*.05,.1]],8);k.tube(dark,[[s*.2,.2,s*.05,.115],[s*.2,.07,s*.05,.12,.09],[s*.21,.06,s*.05+.2,.075]],8);k.tube(red,[[s*.195,.2,s*.06,.128],[s*.195,.27,s*.06,.128]],8)}
 k.tube(camo,[[0,.72,0,.25,.2],[0,.95,0,.27,.21],[0,1.2,0,.29,.21],[0,1.34,0,.17,.15]],11);k.tube(red,[[0,.8,0,.265,.215],[0,.87,0,.265,.215]],11);k.box(gold,0,.835,.21,.1,.08,.03);
 k.box(0xd9e2ea,0,1.08,.17,.36,.3,.12);for(const s of [-1,0,1])k.box(red,s*.12,1,.245,.09,.14,.05);
 k.box(0x9c1620,0,1.12,-.27,.36,.46,.2);k.box(white,0,1.31,-.27,.38,.1,.22);k.ball(gold,0,1.1,-.385,.06,.06,.03,0,0,0,7);
 k.tube(0xf8fbff,[[0,1.32,0,.21,.18],[0,1.4,0,.2,.17]],11);
 k.ball(face,0,1.55,.015,.155,.17,.155,0,0,0,10);k.box(dark,0,1.585,.135,.25,.085,.07);k.box(0xff9f2e,0,1.585,.172,.2,.05,.02);k.tube(red,[[0,1.44,.06,.165,.13],[0,1.5,.065,.16,.13]],9);
 k.tube(0xfafcff,[[0,1.64,0,.19,.185],[0,1.7,0,.185,.18]],12);k.tube(red,[[0,1.69,0,.17],[0,1.85,-.02,.13],[.05,1.98,-.08,.08],[.14,2,-.14,.045]],9);k.ball(0xfafcff,.17,1.97,-.16,.065,.065,.065,0,0,0,7);
 // Руки держат автомат у плеча.
 k.tube(camo,[[-.27,1.26,0,.1],[-.33,1.06,.2,.085],[-.05,1.13,.42,.07]],8);k.tube(camo,[[.27,1.26,0,.1],[.36,1.04,.08,.085],[.17,1.13,.2,.07]],8);for(const [x,z] of [[-.03,.45],[.16,.22]])k.ball(dark,x,1.13,z,.07,.07,.07,0,0,0,7);
 k.box(0x2c3338,.08,1.2,.34,.075,.12,.62);k.box(0x5b3a22,.08,1.18,.02,.07,.14,.22);k.box(0x20262a,.08,1.07,.36,.055,.2,.09,.25);k.tube(0x15191c,[[.08,1.21,.6,.026],[.08,1.21,.98,.026]],6);k.box(0x15191c,.08,1.3,.3,.04,.06,.2);
 for(const s of [-1,1])k.ball(red,.08+s*.075,1.22,.56,.075,.05,.03,0,0,s*.5,6);k.ball(gold,.08,1.22,.58,.035,.035,.03,0,0,0,6);
 return k.done();
}
// Злой снеговик: брови, угольные зубы, ведро и поднятые ветки.
function snowman(){
 const k=clay(),snow=0xf4f9ff,coal=0x15181c,wood=0x5a3d28;
 k.ball(snow,0,.48,0,.56,.5,.56,0,0,0,16);k.ball(snow,0,1.16,0,.41,.39,.41,0,0,0,14);k.ball(snow,0,1.68,0,.3,.29,.3,0,0,0,14);
 for(const s of [-1,1]){k.ball(coal,s*.11,1.74,.255,.045,.05,.03,0,0,0,6);k.box(coal,s*.12,1.84,.25,.17,.035,.04,0,0,s*.45);
  k.tube(wood,[[s*.34,1.24,0,.035],[s*.62,1.5,.12,.03],[s*.82,1.86,.2,.022]],5);k.tube(wood,[[s*.74,1.7,.17,.02],[s*.94,1.76,.2,.012]],4);k.tube(wood,[[s*.72,1.66,.16,.02],[s*.66,1.86,.22,.012]],4)}
 k.tube(0xf07a1e,[[0,1.67,.27,.06],[0,1.66,.45,.035],[0,1.65,.6,.006]],7);for(let i=-2;i<=2;i++)k.box(coal,i*.055,1.555+abs(i)*.022,.265,.035,.04,.03);
 for(const y of [1.02,1.18,1.33])k.ball(coal,0,y,.4-(y-1.18)*.12,.04,.04,.025,0,0,0,6);
 k.tube(0xc81e28,[[0,1.41,0,.31,.3],[0,1.49,0,.29,.28]],12);k.box(0xc81e28,.2,1.2,.34,.13,.42,.05,-.1,0,.12);
 k.put(new T.CylinderGeometry(.3,.22,.38,12),0x7e8a93,new T.Matrix4().compose(new T.Vector3(.04,2.08,-.02),new T.Quaternion().setFromEuler(new T.Euler(-.08,0,-.14)),new T.Vector3(1,1,1)));k.put(new T.TorusGeometry(.225,.03,5,14),0xaab4bb,new T.Matrix4().compose(new T.Vector3(.01,1.9,0),new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),new T.Vector3(1,1,1)));
 return k.done();
}
const gun=shooter();
const men=[-1,1].map(s=>{const m=new T.Mesh(gun,skin);m.castShadow=true;m.raycast=()=>{};m.s=s;group.add(m);const f=new T.Mesh(new T.OctahedronGeometry(.13).scale(1,1,2.2),fire);f.position.set(.08,1.21,1.2);f.visible=false;f.raycast=()=>{};m.add(f);m.flash=f;m.scale.setScalar(1.12);return m});
const foe=new T.Mesh(snowman(),skin);foe.castShadow=true;foe.visible=false;foe.raycast=()=>{};foe.name='badSnowman';group.add(foe);
// Осколки: снежки, угольки, морковка. Снег летит и тает.
const MAX=72,bits=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({color:0xffffff}),MAX);bare(bits.material);bits.frustumCulled=false;bits.raycast=()=>{};bits.count=0;bits.name='snowBits';group.add(bits);
const tint=new T.Color();for(let i=0;i<MAX;i++)bits.setColorAt(i,tint);
const live=[],o=new T.Object3D();
const shard=(x,y,z,v,r,c,life)=>{if(live.length<MAX)live.push({x,y,z,vx:v[0],vy:v[1],vz:v[2],r,c,t:0,life})};
// Трассеры.
const shots=[...Array(4)].map(()=>{const m=new T.Mesh(new T.CylinderGeometry(.022,.022,1,5).rotateX(PI/2),new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.9,depthWrite:false}));m.visible=false;m.raycast=()=>{};group.add(m);return {m,t:-9}});
let run=null,next=12,last=0,shotAt=0,turn=0;
const from=new T.Vector3(),to=new T.Vector3();
// Откуда бежать: прямая до подарка должна идти по пустым клеткам.
function plot([gx,gz]){
 const free=new Set((freeCells()||[]).map(String)),cell=v=>Math.floor(v/5)+.5,own=[cell(gx),cell(gz)].join();let best=null;
 for(let i=0;i<20;i++){
  const a=i*PI/10+random()*.2;let d=3;for(;d<17;d+=.8){const c=[cell(gx+d*cos(a)),cell(gz+d*sin(a))].join();if(c!==own&&!free.has(c))break}
  // Лучше издали и с той стороны, что ближе к игроку.
  const score=d+1.4*(cos(a)+sin(a))+random()*3;if(d>7&&(!best||score>best.score))best={a,d:min(d-.9,15),score};
 }
 return best;
}
export const ambush=()=>{next=0};
export function step(t){
 const dt=min(.06,max(0,t-last));last=t;const at=giftAt(),on=!!at&&!scene.userData.region&&!document.querySelector('#boot');group.visible=on;if(!on){run=null;foe.visible=false;return}
 const [gx,gz]=at;
 if(!run&&t>next){const p=plot(at);if(p){run={...p,q:p.d,hp:7,born:t,dead:0};foe.visible=true}next=t+26+random()*16}
 const aim=run&&!run.dead?[gx+run.q*cos(run.a),gz+run.q*sin(run.a)]:null;
 for(const m of men){
  // Стоят по бокам от коробки со стороны игрока, в той же клетке.
  const x=gx+(m.s>0?1.95:.35),z=gz+(m.s>0?.35:1.95);m.position.set(x,FLOOR,z);
  const idle=PI/4+.28*sin(t*.35+m.s)+(m.s*.2),want=aim?atan2(aim[0]-x,aim[1]-z):idle;let d=(want-m.rotation.y)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;m.rotation.y+=d*min(1,dt*(aim?9:2.5));
  const kick=m.kick?min(1,max(0,1-(t-m.kick)/.12)):0;m.rotation.x=-.05*kick;m.position.y=FLOOR+.012*sin(t*2+m.s);m.position.x-=.06*kick*sin(m.rotation.y);m.position.z-=.06*kick*cos(m.rotation.y);m.flash.visible=kick>.3;m.flash.scale.setScalar(.6+kick*(.7+.6*random()));
 }
 if(run){
  if(!run.dead){
   const pop=min(1,(t-run.born)/.6);if(pop>=1&&run.q>3.1)run.q-=dt*(run.q<6.2?1.15:2.5);
   const [x,z]=aim,j=abs(sin((t-run.born)*7.4))*(pop<1?0:1),hurt=run.hit?max(0,1-(t-run.hit)/.16):0;
   foe.position.set(x,FLOOR+.34*j-(1-pop)*2,z);foe.rotation.set(-.3*hurt,atan2(gx-x,gz-z)+.12*sin((t-run.born)*7.4),.13*sin((t-run.born)*7.4));foe.scale.set(1.05*(1+.08*(1-j)),1.05*(1-.1*(1-j)*(pop<1?0:1)),1.05*(1+.08*(1-j)));
   if(pop<1&&random()<dt*30)shard(x+random()-.5,FLOOR+.1,z+random()-.5,[random()*2-1,2+random()*2,random()*2-1],.07+random()*.08,0xffffff,.8);
   if(run.q<6.2&&t>shotAt){
    shotAt=t+.17;const m=men[turn++%2];m.kick=t;run.hp--;run.hit=t;
    from.set(.08,1.21,1.05).applyMatrix4(m.matrixWorld);to.set(x+(random()-.5)*.3,FLOOR+.7+random()*1.1,z+(random()-.5)*.3);const s=shots[turn%4];s.t=t;s.a=from.clone();s.b=to.clone();
    for(let i=0;i<(plan().elves?4:2);i++)shard(to.x,to.y,to.z,[(random()-.5)*4+cos(run.a)*1.5,1+random()*2.5,(random()-.5)*4+sin(run.a)*1.5],.06+random()*.08,0xf4f9ff,.9);
    if(run.hp<=0){
     run.dead=t;foe.visible=false;const n=plan().elves>9?46:plan().elves?30:14;
     for(let i=0;i<n;i++){const y=random()*1.9,a=random()*2*PI,v=1.6+random()*3.4;shard(x+.35*cos(a),FLOOR+.2+y,z+.35*sin(a),[v*cos(a)+cos(run.a),1.4+random()*4.4,v*sin(a)+sin(run.a)],.1+random()*(i%9===4||i%11===6?.02:.17),i%9===4?0x15181c:i===2?0xf07a1e:i%11===6?0xc81e28:0xf4f9ff,1.9+random()*.9)}
     shard(x,FLOOR+2.1,z,[1,5.4,.6],.27,0x7e8a93,3);
    }
   }
  }else if(t-run.dead>3.2)run=null;
 }
 for(const s of shots){const f=(t-s.t)/.09;s.m.visible=f<1;if(f>=1)continue;s.m.position.lerpVectors(s.a,s.b,.15+.7*f);s.m.lookAt(s.b);s.m.scale.set(1,1,1.1)}
 let n=0;for(let i=live.length-1;i>=0;i--){const b=live[i];b.t+=dt;if(b.t>b.life){live.splice(i,1);continue}b.vy-=11*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const g=FLOOR+b.r*.6;if(b.y<g){b.y=g;b.vy=abs(b.vy)*.28;b.vx*=.55;b.vz*=.55}
  const s=b.r*min(1,(b.life-b.t)*2.2);o.position.set(b.x,b.y,b.z);o.rotation.set(b.t*b.vx,b.t*3,0);o.scale.setScalar(max(.001,s));o.updateMatrix();bits.setMatrixAt(n,o.matrix);bits.setColorAt(n++,tint.setHex(b.c))}
 bits.count=n;bits.visible=n>0;if(n){bits.instanceMatrix.needsUpdate=true;bits.instanceColor.needsUpdate=true}
}
updaters.push(step);
