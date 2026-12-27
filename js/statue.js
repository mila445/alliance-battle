// Лимитированная статуэтка: золотой майор Грач на постаменте (3D-модель по картинке Куна). Просто украшение, силы не даёт.
// Сама модель — models/grach.bin, её собирает tools/statue.py: золото с постаментом, алмазная перчатка, жетон.
// Пока её видит только владелец (view.statue), остальным этот файл даже не загружается.
import {THREE as T,scene,camera,updaters} from './core.js';
import {freeCells} from './sector.js';
import {bare} from './winter.js';
const {sin,cos,PI,abs,hypot,min,max}=Math,tau=2*PI;
const V=(x,y,z)=>new T.Vector3(x,y,z);
// Золото: нарисованное отражение неба и земли. Поворачиваешь базу — блики едут по граням, а телефону это почти ничего не стоит.
function shine(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const b=g.createLinearGradient(20,0,100,128);for(const [k,v] of [[0,'#ffe58a'],[.16,'#f7bf3a'],[.34,'#d48f14'],[.5,'#a5650a'],[.66,'#6b3d05'],[.82,'#4a2803'],[1,'#8a5210']])b.addColorStop(k,v);g.fillStyle=b;g.fillRect(0,0,128,128);
 const spot=(x,y,r,a,z)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,a);f.addColorStop(1,z);g.fillStyle=f;g.fillRect(0,0,128,128)};
 spot(44,32,27,'rgba(255,250,215,1)','rgba(255,240,170,0)');spot(106,66,20,'rgba(255,214,110,.75)','rgba(255,200,80,0)');spot(64,120,22,'rgba(255,190,80,.45)','rgba(255,190,80,0)');
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
// Бриллиант: холодные грани, резкие белые и голубые пятна.
function frost(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#8fb9dc';g.fillRect(0,0,128,128);
 let r=11;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,tint=['#ffffff','#eaf7ff','#bfe2f8','#6fa3cf','#4d7fb0','#d9d2f5','#fff3d6'];
 for(let i=0;i<70;i++){const a=rnd()*tau,q=Math.sqrt(rnd())*62,x=64+cos(a)*q,y=64+sin(a)*q;g.fillStyle=tint[(rnd()*tint.length)|0];g.beginPath();for(let k=0;k<3;k++){const e=rnd()*tau,w=8+rnd()*16;g.lineTo(x+cos(e)*w,y+sin(e)*w)}g.fill()}
 const f=g.createRadialGradient(42,34,0,42,34,34);f.addColorStop(0,'rgba(255,255,255,.95)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,128,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
const box=new T.Group();box.name='statue';box.visible=false;scene.add(box);
const glow={value:-99},beat={value:1},coin=new T.Group(),PALM=[-2.2,0,1.12];let ready=false;
// Полоса света бежит снизу вверх; голубая линия постамента светится сама.
function metal(map,gain,key){
 const m=bare(new T.MeshMatcapMaterial({matcap:map,vertexColors:true}));m.color.setScalar(gain);
 m.onBeforeCompile=s=>{s.uniforms.uGlow=glow;s.uniforms.uBeat=beat;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vRun;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRun=position.y+position.x*.45;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vRun;uniform float uGlow,uBeat;').replace('#include <opaque_fragment>','outgoingLight+=vec3(1.,.86,.5)*pow(max(0.,1.-abs(vRun-uGlow)*1.5),1.5)*.5*step(.12,vColor.r);\noutgoingLight=mix(outgoingLight,vec3(.12,.85,1.)*uBeat,vColor.a);\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>key;return m;
}
async function build(){
 const r=await fetch(new URL('../models/grach.bin'+new URL(import.meta.url).search,import.meta.url));if(!r.ok)throw Error('statue '+r.status);
 const data=await r.arrayBuffer(),view=new DataView(data);let at=0;
 const next=()=>{
  const nv=view.getUint32(at,true),ni=view.getUint32(at+4,true),top=view.getFloat32(at+8,true),g=new T.BufferGeometry();at+=12;
  const put=(name,A,size,norm)=>{g.setAttribute(name,new T.BufferAttribute(new A(data,at,nv*4),size,norm));at+=nv*4*A.BYTES_PER_ELEMENT};
  put('position',Int16Array,4,true);put('normal',Int8Array,4,true);put('color',Uint8Array,4,true);
  g.setIndex(new T.BufferAttribute(new Uint16Array(data,at,ni),1));at+=(ni+(ni&1))*2;g.boundingSphere=new T.Sphere(V(),1.75);return [g,top];
 };
 const lit=metal(shine(),1.5,'statue'),ice=metal(frost(),1.35,'statue');
 for(const [name,mat] of [['statueBody',lit],['statueGlove',ice],['statueCoin',lit]]){
  const [g,top]=next(),m=new T.Mesh(g,mat);m.name=name;m.castShadow=true;m.raycast=()=>{};m.scale.setScalar(top);(name==='statueCoin'?coin:box).add(m);
 }
 box.add(coin);ready=true;
}
// Искры-звёздочки: одна сетка на все, на «Экономной» их нет.
const STARS=[[-.95,7.6,.7],[.4,8.7,.6],[1.9,6.5,.5],[-1.5,6.4,.6],[.3,6.3,1.1],[1.1,4.7,1],[-1,4.6,1],[2.1,1.4,1.9],[-2.1,1.4,1.9],[.3,6.5,-1],[-2.5,7.1,1.35],[-1.9,6.75,1.5]];
const star=(()=>{
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);
 const f=g.createRadialGradient(0,0,0,0,0,14);f.addColorStop(0,'rgba(255,255,240,1)');f.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=f;g.fillRect(-32,-32,64,64);
 g.fillStyle='#fffbe0';g.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?3.2:30;g.lineTo(cos(a)*r,sin(a)*r)}g.fill();
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),STARS.length);
 m.name='statueStars';m.frustumCulled=false;m.raycast=()=>{};m.renderOrder=6;m.instanceMatrix.setUsage(T.DynamicDrawUsage);box.add(m);return m;
})();
// Ночью у постамента горит своя подсветка.
scene.userData.statueLight=(night,warm)=>{if(!box.visible||night.level<.2)return;const k=night.level;night.spot(box.position.x,6.2,box.position.z,7,warm,.45*k);night.spot(box.position.x+2.4,.4,box.position.z+2.4,5,warm,.6*k)};
let state=()=>null,spot=null,burst=-9,now=0;
// Одна свободная клетка у штаба. Построили на ней — статуэтка переезжает.
function settle(){
 const s=state(),show=ready&&!!s?.statue&&!document.body.classList.contains('visiting');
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
 const f=t-burst,run=f<1.6?f/1.6:(t%5)/1.5;glow.value=run<1?-2+run*13:-99;beat.value=.85+.25*sin(t*2.2);
 // Жетон парит над ладонью и крутится; после нажатия — быстрее.
 coin.position.set(PALM[0],8.05+sin(t*1.6)*.1,PALM[2]);const turn=t*.9+(f<1.8?6*(1-(1-f/1.8)**3):6)%tau;coin.rotation.y=turn;
 const rich=document.documentElement.dataset.fx!=='low';star.visible=rich;if(!rich)return;
 face.copy(camera.quaternion);const big=f<1.8?1.7*(1-f/1.8):0;
 STARS.forEach((p,i)=>{const w=(t*.42+i*.377)%1,k=max(w<.3?sin(w/.3*PI):0,big*abs(sin(i*1.7+f*6)));size.setScalar(max(.0001,k*(.8+.35*(i%3))));roll.setFromAxisAngle(axis,t*.5+i).premultiply(face);star.setMatrixAt(i,m4.compose(pos.set(...p),roll,size))});
 star.instanceMatrix.needsUpdate=true;
});
const ball=new T.Sphere(V(),2.4);
scene.userData.statuePick=ray=>{
 if(!box.visible||document.querySelector('#grand'))return false;
 for(const y of [2.4,6.2]){ball.center.set(box.position.x,y,box.position.z);if(ray.intersectsSphere(ball)){burst=now;return true}}
 return false;
};
export async function start(get){state=get;await build();settle();setInterval(settle,400)}
