// Лимитированная статуэтка: золотой майор Грач на постаменте (по картинке Куна). Просто украшение, силы не даёт.
// Пока её видит только владелец (view.statue), остальным этот файл даже не загружается.
import {THREE as T,scene,camera,updaters} from './core.js';
import {freeCells} from './sector.js';
import {bare} from './winter.js';
const {sin,cos,PI,abs,hypot,min,max}=Math,tau=2*PI;
const V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// ---------- лепка гранями: каждый треугольник плоский, как на картинке ----------
const P=[],N=[],C=[],ab=V(),ac=V(),nn=V();
const GOLD=1.3,DARK=-1;
function tri(a,c,b,tone){
 ab.subVectors(b,a);ac.subVectors(c,a);nn.crossVectors(ab,ac);const l=nn.length();if(l<1e-6)return;nn.divideScalar(l);
 const k=tone===DARK?0:tone*(.93+rnd()*.12);
 for(const p of [a,b,c]){P.push(p.x,p.y,p.z);N.push(nn.x,nn.y,nn.z);if(tone===DARK)C.push(.04,.05,.11);else C.push(k,k*.985,k*.95)}
}
// Тело по сечениям: каждое — кольцо точек. Снаружи грани чуть неровные, поэтому золото играет.
function skin(rings,tone=GOLD,caps=3){
 const n=rings[0].length;
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
  const a=rings[i][j],b=rings[i][(j+1)%n],c=rings[i+1][j],d=rings[i+1][(j+1)%n];
  if((i+j)%2){tri(a,c,b,tone);tri(b,c,d,tone)}else{tri(a,c,d,tone);tri(a,d,b,tone)}
 }
 const cap=(r,flip)=>{const m=V();for(const p of r)m.add(p);m.divideScalar(n);for(let j=0;j<n;j++)flip?tri(m,r[(j+1)%n],r[j],tone):tri(m,r[j],r[(j+1)%n],tone)};
 if(caps&1)cap(rings[0]);if(caps&2)cap(rings.at(-1),true);
}
const spin=(p,o,q)=>q?p.applyQuaternion(q).add(o):p.add(o);
const turn=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
// Стоячее тело: [высота, полуширина, полуглубина, сдвиг x, сдвиг z].
function pillar(list,n=10,rough=.05,tone=GOLD){
 skin(list.map(([y,rx,rz,x=0,z=0],i)=>Array.from({length:n},(_,j)=>{const a=(j+(i%2)*.5)/n*tau,k=1+(rnd()-.5)*2*rough;return V(x-cos(a)*rx*k,y+(rnd()-.5)*rough*1.5,z+sin(a)*rz*k)})),tone);
}
// Труба по точкам [x,y,z,r]: рукава, шарф, колпак.
function tube(pts,n=7,rough=.07,squash=1,loop=false){
 const q=pts.map(p=>V(...p)),m=q.length,rings=[];let up=V(0,1,0);
 for(let i=0;i<m;i++){
  const d=V().subVectors(loop?q[(i+1)%m]:q[min(m-1,i+1)],loop?q[(i+m-1)%m]:q[max(0,i-1)]).normalize();
  if(abs(d.dot(up))>.9)up=abs(d.z)<.9?V(0,0,1):V(1,0,0);
  const s=V().crossVectors(up,d).normalize(),u=V().crossVectors(d,s).normalize();up=u.clone();
  rings.push(Array.from({length:n},(_,j)=>{const a=(j+(loop?0:(i%2)*.5))/n*tau,r=pts[i][3]*(1+(rnd()-.5)*2*rough);return q[i].clone().addScaledVector(s,cos(a)*r*squash).addScaledVector(u,sin(a)*r)}));
 }
 if(loop)rings.push(rings[0]);skin(rings,GOLD,loop?0:3);
}
// Гранёный шар.
function lump(x,y,z,rx,ry=rx,rz=rx,rough=.06,n=9){
 const L=[-.95,-.6,0,.6,.95];skin(L.map((h,i)=>{const r=Math.sqrt(1-h*h);return Array.from({length:n},(_,j)=>{const a=(j+(i%2)*.5)/n*tau,k=1+(rnd()-.5)*2*rough;return V(x-cos(a)*r*rx*k,y+h*ry,z+sin(a)*r*rz*k)})}));
}
// Коробочка со снятой фаской: подсумки, ремни, пряжка.
function brick(x,y,z,w,h,d,q=null,tone=GOLD,b=min(w,h,d)*.2){
 const o=V(x,y,z),ring=(yy,i)=>{const X=w/2-i,Z=d/2-i,c=b;return [[-X,-Z+c],[-X,Z-c],[-X+c,Z],[X-c,Z],[X,Z-c],[X,-Z+c],[X-c,-Z],[-X+c,-Z]].map(([a,e])=>spin(V(a,yy,e),o,q))};
 skin([ring(-h/2,b),ring(-h/2+b,0),ring(h/2-b,0),ring(h/2,b)],tone);
}
// Пластина в n углов, лицом по +z.
function plate(x,y,z,r,ry,th,q=null,n=8,tone=GOLD,phase=.5){
 const o=V(x,y,z),ring=(k,zz)=>Array.from({length:n},(_,j)=>{const a=(j+phase)/n*tau;return spin(V(cos(a)*r*k,sin(a)*ry*k,zz),o,q)});
 skin([ring(1,-th/2),ring(1,th/4),ring(.9,th/2)],tone);
}
// Простая планка без фасок: лучи снежинок мелкие.
function bar4(o,w,h,d,q,tone){
 const ring=y=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,e])=>spin(V(a*w/2,y,e*d/2),o,q));skin([ring(-h/2),ring(h/2)],tone);
}
function flake(x,y,z,r,q=null,th=.09){
 const o=V(x,y,z),base=q||turn();
 for(let i=0;i<6;i++){const a=i*tau/6,t=base.clone().multiply(turn(0,0,a)),bar=(u,v,w,h,k)=>{bar4(V(u,v,0).applyQuaternion(t).add(o),w,h,th,t.clone().multiply(turn(0,0,k)),1.12)};
  bar(0,r*.5,r*.15,r,0);for(const s of [-1,1]){bar(s*r*.17,r*.62,r*.11,r*.42,-s*.85);bar(s*r*.13,r*.88,r*.1,r*.3,-s*.85)}}
}
// Плечо к точке: коробочка, повёрнутая вдоль линии наружу.
const out=a=>turn(0,a,0);
function figure(){
 for(const s of [-1,1]){
  // Ботинки, штаны, карман.
  const x=s*1.3,q=turn(0,s*.22,0);
  brick(x+s*.08,.14,.32,1.08,.28,2.1,q,GOLD,.1);
  tube([[x-s*.06,.62,-.5,.44],[x+s*.02,.7,.1,.5],[x+s*.13,.56,.72,.47],[x+s*.2,.46,1.12,.32]],8,.05);
  pillar([[.5,.5,.55,x,-.25],[1.1,.47,.5,x,-.22],[1.75,.56,.6,x,-.2]],8,.04);
  brick(x,1.55,-.18,1.22,.34,1.28,null,1.06);for(const h of [.85,1.08,1.3])brick(x+s*.06,h,.32-(h-.85)*.2,.5,.13,.22,q,1.08);
  pillar([[1.7,.56,.6,x,-.18],[2.05,.86,.86,x,-.15],[2.4,.78,.82,x,-.12],[3,.86,.88,x-s*.08,-.1],[3.7,1.02,.98,x-s*.3,-.05],[4.1,1,.95,x-s*.42,0]],9,.08);
  brick(x+s*.86,2.95,0,.4,.92,.86,turn(0,0,s*.08));brick(x+s*.95,3.2,0,.36,.34,.92,turn(0,0,s*.08),1.08);
  // Полы куртки с оторочкой: спереди вырез.
  tube([...Array(8)].map((_,i)=>{const a=PI/2+(.24+i*.415)*(s);return [cos(a)*1.86*-1,3.42-(i===0?.12:0)+(i===7?.05:0),sin(a)*1.36,.42]}),7,.09,.85);
  tube([[s*.42,3.25,1.35,.27],[s*.3,3.65,1.28,.26],[s*.16,4.02,1.2,.22]],6,.08);
 }
 pillar([[3.35,1.6,1.12],[3.8,1.6,1.12],[4.3,1.55,1.1],[5.1,1.68,1.16],[5.8,1.92,1.25],[6.6,2.08,1.32],[7.25,1.9,1.15],[7.75,1.2,.9]],12,.05);
 // Ремни и подсумки.
 pillar([[3.78,1.74,1.27],[4.2,1.74,1.27]],14,0,.92);
 for(const a of [.38,.8,1.25,1.75,2.4])for(const s of [-1,1]){const t=s*a;brick(sin(t)*1.82,3.98,cos(t)*1.34,.52,.62,.42,out(t));brick(sin(t)*1.88,4.18,cos(t)*1.4,.54,.24,.42,out(t),1.08)}
 brick(0,3.98,1.38,.74,.66,.2,null,1.1,.07);brick(0,3.98,1.47,.4,.34,.12,null,.45,.03);
 pillar([[4.62,1.72,1.24],[4.95,1.76,1.26]],14,0,.9);
 for(const a of [0,.36,.76,1.2,1.7,2.35])for(const s of a?[-1,1]:[1]){const t=s*a;brick(sin(t)*1.86,4.78,cos(t)*1.36,.5,.74,.4,out(t));brick(sin(t)*1.92,5.02,cos(t)*1.42,.52,.24,.4,out(t),1.08)}
 // Нагрудная табличка и лямки.
 brick(.08,6.72,1.42,1.5,.86,.24,turn(-.1),1.02);flake(.08,6.73,1.58,.34,turn(-.1));
 for(const s of [-1,1]){for(let i=0;i<5;i++)brick(s*(1.12+i*.03),7.42-i*.3,1.12+min(i,3)*.09,.5,.24,.26,turn(-.35+i*.07,s*.25,0),i%2?1:1.1);brick(s*1.2,6.05,1.38,.56,.3,.24,turn(0,s*.25,0),1.08)}
 // Руки скрещены: одна лежит снизу, кисть другой сверху.
 for(const s of [-1,1]){
  lump(s*2.12,6.95,0,.95,.92,.95,.08,9);
  tube([[s*2.1,7.2,0,.7],[s*2.3,6.5,.1,.88],[s*2.38,5.85,.35,.86],[s*2.1,5.35,.85,.74]],8,.09);
  plate(s*2.72,6.82,.55,.72,.78,.26,turn(-.08,s*.95,0),8,1.06);plate(s*2.77,6.82,.58,.58,.64,.24,turn(-.08,s*.95,0),8,.7);flake(s*2.9,6.82,.68,.5,turn(-.08,s*.95,0),.1);
 }
 tube([[-2.15,5.4,.75,.76],[-1.3,5.38,1.45,.74],[-.3,5.55,1.75,.66],[.7,5.8,1.78,.52]],8,.09);
 tube([[.62,5.82,1.8,.5],[1.05,5.95,1.72,.56],[1.45,6.05,1.5,.42]],7,.08);
 tube([[2.15,5.42,.8,.74],[1.7,5.55,1.4,.7],[1.1,5.78,1.75,.56]],8,.09);
 tube([[.75,5.98,2.05,.36],[.25,6.1,2.2,.38],[-.2,6.2,2.24,.32]],8,.03);brick(.2,6.12,2.2,.3,.84,.84,turn(0,0,-.2),1.1);
 brick(-.62,6.3,2.16,.74,.62,.4,turn(0,-.2,-.16));
 for(let i=0;i<4;i++)tube([[-.86,6.5-i*.17,2.22,.12],[-1.2,6.48-i*.18,2.12,.125],[-1.46,6.36-i*.17,1.86,.1]],6,.02);
 // Шарф: три складки, спереди опущены.
 const wrap=(y,rx,rz,r,dip,z=0)=>tube([...Array(12)].map((_,i)=>{const a=i/12*tau;return [cos(a)*rx,y-max(0,sin(a))*dip+(rnd()-.5)*.08,sin(a)*rz+z,r*(1+.12*sin(i*2.3))]}),7,.09,1,true);
 wrap(7.72,1.62,1.2,.46,.42);wrap(8.02,1.28,1.05,.4,.5,.1);wrap(8.18,.95,.9,.3,.34,.1);
 // Голова: борода клином, скулы, нос, брови, шрам.
 pillar([[7.95,.42,.5,0,.2],[8.25,.62,.66,0,.24],[8.6,.72,.76,0,.2],[9.05,.73,.76,0,.15],[9.5,.7,.72,0,.1]],10,.03);
 tube([[-.6,8.66,.5,.2],[-.42,8.4,.78,.26],[0,8.26,.94,.31],[.42,8.4,.78,.26],[.6,8.66,.5,.2]],7,.08);
 for(const s of [-1,1]){
  tube([[0,8.72,1.02,.1],[s*.2,8.68,.98,.11],[s*.38,8.54,.84,.07]],6,.04);
  brick(s*.3,9.13,.88,.44,.13,.22,turn(0,s*.35,s*.3),1.08,.03);brick(s*.3,9,.86,.26,.07,.1,turn(0,s*.35,s*.12),.3,.02);
  lump(s*.44,8.84,.7,.2,.15,.18,.04,7);lump(s*.76,8.92,.15,.13,.22,.17,.04,7);
 }
 brick(0,8.93,1,.17,.4,.24,turn(-.2),1.08,.05);lump(0,8.78,1.06,.14,.1,.13,.02,7);brick(0,8.55,.98,.32,.05,.1,null,.35,.015);
 for(const k of [-.75,.75])brick(-.47,8.86,.86,.045,.4,.06,turn(0,-.5,k),.35,.01);
 // Колпак: мех, верх завален набок, помпон.
 tube([...Array(12)].map((_,i)=>{const a=i/12*tau;return [cos(a)*.82,9.46+cos(a)*.03-sin(a)*.05,sin(a)*.86+.1,.29]}),7,.09,1,true);
 tube([[0,9.45,.08,.86],[-.08,9.95,.04,.8],[-.5,10.32,0,.6],[-1.05,10.12,-.02,.46],[-1.42,9.6,0,.33],[-1.56,9.12,.03,.18]],8,.08);
 lump(-1.6,8.78,.05,.42,.42,.42,.05,8);
}
function pedestal(){
 const ring=(y,r)=>Array.from({length:8},(_,j)=>{const a=(j+.5)/8*tau;return V(-cos(a)*r,y,sin(a)*r)}),band=(a,tone,caps=0)=>skin(a.map(([y,r])=>ring(y,r)),tone,caps);
 band([[0,3.42],[.62,3.42],[.78,3.28]],GOLD);band([[.78,3.28],[1.5,2.78]],DARK);
 band([[1.5,2.88],[1.58,2.96],[1.86,2.96],[1.96,2.84]],GOLD,1);band([[1.96,2.84],[1.96,2.5]],GOLD);band([[1.94,2.52],[1.945,2.4]],DARK,2);
 for(let i=0;i<4;i++){const a=i*PI/2,q=turn(0,a,0).multiply(turn(-.6));flake(sin(a)*2.84,1.12,cos(a)*2.84,.46,q,.12)}
}
// Золото: нарисованное отражение неба и земли. Поворачиваешь базу — блики едут по граням, а телефону это почти ничего не стоит.
function shine(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const b=g.createLinearGradient(20,0,100,128);for(const [k,v] of [[0,'#ffe58a'],[.16,'#f7bf3a'],[.34,'#d48f14'],[.5,'#a5650a'],[.66,'#6b3d05'],[.82,'#4a2803'],[1,'#8a5210']])b.addColorStop(k,v);g.fillStyle=b;g.fillRect(0,0,128,128);
 const spot=(x,y,r,a,z)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,a);f.addColorStop(1,z);g.fillStyle=f;g.fillRect(0,0,128,128)};
 spot(44,32,27,'rgba(255,250,215,1)','rgba(255,240,170,0)');spot(106,66,20,'rgba(255,214,110,.75)','rgba(255,200,80,0)');spot(64,120,22,'rgba(255,190,80,.45)','rgba(255,190,80,0)');
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const box=new T.Group();box.name='statue';box.visible=false;scene.add(box);
const glow={value:-9},SIZE=.72;
{
 pedestal();const from=P.length;figure();
 // Тень в складках: чем глубже точка под соседними деталями, тем золото темнее.
 const edge=new Map(),slot=i=>Math.round(P[i+1]*4)+'/'+Math.round(Math.atan2(P[i+2],P[i])/tau*18),off=i=>hypot(P[i],P[i+2]*1.25);
 for(let i=from;i<P.length;i+=3){const k=slot(i);edge.set(k,max(edge.get(k)||0,off(i)))}
 for(let i=from;i<P.length;i+=9){let d=0;for(let j=0;j<9;j+=3)d+=edge.get(slot(i+j))-off(i+j);const k=max(.34,1-max(0,d/3-.06)*.95);for(let j=0;j<9;j++)C[i+j]*=k*(j%3===2?k**.4:1)}
 for(let i=from+1;i<P.length;i+=3)P[i]+=1.96;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeBoundingSphere();
 const gold=bare(new T.MeshMatcapMaterial({matcap:shine(),vertexColors:true}));
 // Полоса света пробегает снизу вверх.
 gold.onBeforeCompile=s=>{s.uniforms.uGlow=glow;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vRun;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRun=position.y+position.x*.45;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vRun;uniform float uGlow;').replace('#include <opaque_fragment>','outgoingLight+=vec3(1.,.86,.5)*pow(max(0.,1.-abs(vRun-uGlow)*1.5),1.5)*.5*step(.2,vColor.r);\n#include <opaque_fragment>')};
 gold.customProgramCacheKey=()=>'statue';
 const body=new T.Mesh(g,gold);body.name='statueBody';body.castShadow=true;body.raycast=()=>{};body.scale.setScalar(SIZE);box.add(body);
 for(const a of [P,N,C])a.length=0;
}
// Искры-звёздочки: одна сетка на все, на «Экономной» их нет.
const STARS=[[-1.6,10.6,.6],[.7,11.6,.7],[2.7,9,1],[-2.6,8.6,1.1],[.3,8.7,1.8],[1.9,6,1.4],[-1.8,5.9,1.5],[2.9,1.7,1.3],[-2.9,1.7,1.2],[0,1.9,2.9],[.3,8.6,-1.5],[-2.3,6.6,-1.2]].map(p=>p.map(n=>n*SIZE));
const star=(()=>{
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);
 const f=g.createRadialGradient(0,0,0,0,0,14);f.addColorStop(0,'rgba(255,255,240,1)');f.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=f;g.fillRect(-32,-32,64,64);
 g.fillStyle='#fffbe0';g.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?3.2:30;g.lineTo(cos(a)*r,sin(a)*r)}g.fill();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),STARS.length);
 m.name='statueStars';m.frustumCulled=false;m.raycast=()=>{};m.renderOrder=6;m.instanceMatrix.setUsage(T.DynamicDrawUsage);box.add(m);return m;
})();
// Ночью у постамента горит своя подсветка.
scene.userData.statueLight=(night,warm)=>{if(!box.visible||night.level<.2)return;const k=night.level;night.spot(box.position.x,5.2,box.position.z,7.5,warm,1.0*k);night.spot(box.position.x+2.4,.4,box.position.z+2.4,5,warm,.8*k)};
let state=()=>null,spot=null,burst=-9,now=0;
// Одна свободная клетка у штаба. Построили на ней — статуэтка переезжает.
function settle(){
 const s=state(),show=!!s?.statue&&!document.body.classList.contains('visiting');
 if(!show){box.visible=false;scene.userData.statueCell=null;return}
 const list=freeCells();if(!list)return;
 if(!spot||!list.some(([a,b])=>a===spot[0]&&b===spot[1])){
  const has=new Set(list.map(String)),room=([a,b])=>{let n=0;for(let x=-1;x<2;x++)for(let z=-1;z<2;z++)n+=has.has(String([a+x,b+z]));return n};
  const hq=s.sites.hq,rank=p=>abs(hypot(p[0]-hq.x,p[1]-hq.z)-2.2)+(9-room(p))*.35-(p[0]+p[1])*.1;
  spot=list.sort((p,q)=>rank(p)-rank(q))[0]||null;if(!spot){box.visible=false;return}
  box.position.set(spot[0]*5,0,spot[1]*5);burst=now;
 }
 scene.userData.statueCell=String(spot);box.visible=true;
}
const m4=new T.Matrix4(),pos=V(),size=V(),roll=new T.Quaternion(),face=new T.Quaternion(),axis=V(0,0,1);
updaters.push(t=>{
 now=t;if(!box.visible)return;
 // Блик раз в пять секунд, по нажатию — сразу и со вспышкой искр.
 const f=t-burst,run=f<1.6?f/1.6:(t%5)/1.5;glow.value=run<1?-2.5+run*18:-99;
 const rich=document.documentElement.dataset.fx!=='low';star.visible=rich;if(!rich)return;
 face.copy(camera.quaternion);const big=f<1.8?1.7*(1-f/1.8):0;
 STARS.forEach((p,i)=>{const w=(t*.42+i*.377)%1,k=max(w<.3?sin(w/.3*PI):0,big*abs(sin(i*1.7+f*6)));size.setScalar(max(.0001,k*(.8+.35*(i%3))));roll.setFromAxisAngle(axis,t*.5+i).premultiply(face);star.setMatrixAt(i,m4.compose(pos.set(...p),roll,size))});
 star.instanceMatrix.needsUpdate=true;
});
const ball=new T.Sphere(V(),2.6);
scene.userData.statuePick=ray=>{
 if(!box.visible||document.querySelector('#grand'))return false;
 for(const y of [2.6,6]){ball.center.set(box.position.x,y,box.position.z);if(ray.intersectsSphere(ball)){burst=now;return true}}
 return false;
};
export function start(get){state=get;settle();setInterval(settle,400)}
