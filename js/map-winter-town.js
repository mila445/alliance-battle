// Город Санты на общей карте. Участок в 30 клеток отдаёт сервер (map.north), баз и точек там нет.
// Всё неподвижное склеено в несколько сеток с готовым светом; живое (дети, эльфы, поезд, сани, письма, дым) — экземплярами.
// Сколько чего рисовать, решает уровень графики: q 0 — экономно, 1 — средне, 2 — по максимуму.
import {THREE as T,renderer} from './core.js';
import {plan} from './winter.js';
import {tones,lampMaterial} from './garland.js';
import {elf,elfMaterial,Crew} from './elf.js';
import {house,lolly,stick,gift,post,deer,sitter,sleigh,gallop,RED,CANDY,HEAD} from './winter-parts.js';
import {clay} from './clay.js';
import {lodge,factory,gear,mail,palace,clock,ferris,carousel,TIERS,TREE_TOP,grandTree,star,gate,stall,hill,SLIDE,sled,kid,walker,fir,M} from './winter-city.js';
import {bench,wagon,throne,hand} from './winter-throne.js';
import {AMBER,LAMP,WARM,dark} from './winter-night.js';
import {tr} from './i18n.js';
const {sin,cos,PI,atan2,hypot,min,max,floor,abs,random}=Math,tau=PI*2;
const smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const level=()=>plan().elves>9?2:plan().elves?1:0;
// ---------- план города: x вправо, z к зрителю ----------
const TREE=[0,-6],RAIL=11.6,SEAT=[0,11.2],SLED=[8.6,23],PLANT=[-18.6,3,.42],MAIL=[19.2,1.4,-.5],WHEEL=[20.5,-13.5,-.35],RIDE=[-20.4,-12.6],RINK=[19,15.2,5.9,4.3],SLOPE=[-19.6,20.6,.35],GATE=[0,28.8];
const LODGES=[[-14.8,-21.6,.5,{wall:0x3f7f5b,roof:0x274d3a,floors:2}],[15.8,-23,-.45,{wall:0xd9a441,roof:0x7a2b22,floors:2}],[-26.3,-4.6,1.1,{wall:0x3a78b5,roof:0x23466b}],[26.4,-4.4,-1.15,{wall:0xc9543f,roof:0x5d2019,floors:2}],[27.3,6.6,-1.35,{wall:0x8b62b5,roof:0x4a3165}],[-27.4,9.6,1.35,{wall:0xe08a3c,roof:0x7a2b22}],
 [11.4,26.2,-.42,{wall:0xd8dfe8,roof:0x9c1e28,shop:0xc62a35}],[-10.6,26.6,.4,{wall:0x55a06f,roof:0x274d3a,shop:0x2f6fc4}]];
const GINGER=[[-23.2,-19.2,.75,0,.78],[23.6,-19.9,-.8,1,.78]],STALLS=[[-7.4,15.2],[-7.4,18.8],[-7.4,22.4]],CASTLE=[-6.6,-24.6,.14],TOWER=[8,-25];
const RING=[...Array(40)].map((_,i)=>{const a=i*tau/40;return [15.1*cos(a),-4.6+15.1*sin(a)]});
const ROADS=[[[0,28],[0,24],[0,19],[0,14]],[...RING,RING[0]],[[-14,1.6],[-15.6,6],[-17.4,10.6]],[[14.6,-.6],[17.4,5.2]],[[-14.6,-8.4],[-17,-10.4]],[[14.2,-9.8],[17.6,-11]],[[4,24.8],[9.4,24.4],[13.5,21]],[[-3,25],[-8,24.6],[-13.4,22.4],[-15.6,24.4]],[[-5,-19],[-6,-21]],[[5.5,-18.6],[7.6,-22.6]]];
const LAMPS=[[-2.6,26],[2.6,26],[-3,20.6],[3,20.6],[-21.6,10.6],[14.4,8.6],[-16.6,-3.4],[16.8,-5.2],[-14.4,-14.2],[13.8,-15.4],[-6.6,-19.6],[4.4,-20.4],[12.8,20.2],[-13,24.6],[-11.4,12.4],[23.6,6.2]];
const FIRS=[[-29,2.4,5],[-28.8,-10,4.4],[-24.4,-14.6,3.6],[-19.8,-24,5.2],[-10.6,-28.2,4.6],[2,-29.4,5.2],[13,-28,4.4],[20.8,-25.6,5.2],[27.4,-13.8,4.8],[29.4,1.2,4.6],[29,12.4,4.2],[25.8,17.4,5],[21.6,22.4,4.4],[16.2,26.4,4.8],[-15.6,28.4,4.6],[-24.6,17.2,5],[-28.6,14.6,4.2],[-25.4,25,3.6],[-28,-15.4,3.4],[24.8,-24.4,3.6],[12.4,-19.6,3.2],[-17.4,-16.8,3],[29.6,-8,3.4],[-22.8,-23.4,3.8],[7,28.8,3],[-6.6,29,3]];
const CANES=[[-1.7,25.4,0],[1.7,25.4,PI],[-1.7,17.6,0],[1.7,17.6,PI]],SWEETS=[[-12.8,-11.4],[12.4,-12.6],[-12.6,6.6],[12.8,3.6],[24.4,-1.6],[-23,-8.4]];
const PILES=[[-4.8,11.6,.3],[4.9,11.2,2],[-5.2,13.6,1.2],[5.6,8,.8],[-5.9,8.4,2.2],[-13.4,13.6,.4],[-11.8,14.6,1.5],[7,-13.4,.6],[-8.4,-12.6,2.6],[4.2,-15,1.1]];
// ---------- свет считаем заранее ----------
const SUN=new T.Vector3(-40,65,24).normalize(),RAY=new T.Color(0xfff0de),SKY=new T.Color(0xe3efff),SOIL=new T.Color(0x8fa8c8);
function merge(list){
 const n=list.reduce((a,[g])=>a+g.attributes.position.count,0),P=new Float32Array(n*3),C=new Uint8Array(n*4),nm=new T.Matrix3();let at=0,q=0;
 const base=['r','g','b'].map(k=>2.05*(SOIL[k]+SKY[k])/2/PI),tilt=['r','g','b'].map(k=>2.05*(SKY[k]-SOIL[k])/2/PI),ray=['r','g','b'].map(k=>2.25*RAY[k]/PI);
 for(const [g,m] of list){
  const p=g.attributes.position.array,r=g.attributes.normal.array,c=g.attributes.color.array,e=m.elements,k=nm.getNormalMatrix(m).elements;
  for(let i=0;i<p.length;i+=3,at+=3,q+=4){
   const x=p[i],y=p[i+1],z=p[i+2],a=r[i],b=r[i+1],d=r[i+2];
   P[at]=e[0]*x+e[4]*y+e[8]*z+e[12];P[at+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[at+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
   let u=k[0]*a+k[3]*b+k[6]*d,v=k[1]*a+k[4]*b+k[7]*d,w=k[2]*a+k[5]*b+k[8]*d;const l=Math.sqrt(u*u+v*v+w*w)||1;u/=l;v/=l;w/=l;
   const sun=max(0,u*SUN.x+v*SUN.y+w*SUN.z);
   for(let j=0;j<3;j++)C[q+j]=min(255,c[i+j]*(base[j]+tilt[j]*v+sun*ray[j])*255);C[q+3]=255;
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,4,true));g.computeBoundingSphere();return g;
}
const one=g=>merge([[g,M()]]);
// Земля: снежный круг, площадь ёлки с рельсами, красная дорожка, каток, взлётная полоса саней.
function yard(q){
 const k=clay(),flat=(r0,r1,x,y,z,c,sx=1,sz=1,n=q?64:36)=>k.put(new T.RingGeometry(r0,r1,n,1),c,new T.Matrix4().makeScale(sx,1,sz).multiply(new T.Matrix4().makeRotationX(-PI/2)).setPosition(x,y,z));
 k.put(new T.CylinderGeometry(29.4,30.4,.1,q?80:48,1),0xd8e2ee,M(0,.05,0));
 const n=q?120:60;for(let i=0;i<n;i++){const a=i*tau/n;if(abs(29.6*cos(a))<5&&sin(a)>0)continue;k.box(i%2?RED:0xfffaf2,29.6*cos(a),.28,29.6*sin(a),.42,.5,29.6*tau/n,0,-a)}
 flat(0,13.3,TREE[0],.12,TREE[1],0xc6d5e5);flat(RAIL-.95,RAIL+.95,TREE[0],.15,TREE[1],0xacc0d4);for(const d of [-.5,.5])flat(RAIL+d-.07,RAIL+d+.07,TREE[0],.3,TREE[1],0x59636d);
 const m=q>1?84:q?56:32;for(let i=0;i<m;i++){const a=i*tau/m;k.box(0x7a5230,TREE[0]+RAIL*cos(a),.21,TREE[1]+RAIL*sin(a),1.5,.09,.26,0,-a)}
 k.box(0xc21a24,0,.19,21.2,2.6,.08,13);for(const s of [-1,1])k.box(0xf0b840,s*1.25,.21,21.2,.12,.08,13);
 // Каток с бортиком.
 const [rx,rz,a,b]=RINK;flat(0,1,rx,.17,rz,0x9fd2ec,a,b);flat(1,1.12,rx,.2,rz,0xffffff,a,b);if(q){const L=q>1?44:26;for(let i=0;i<L;i++){const w=i*tau/L;if(abs(w-PI)<.34)continue;k.box(i%2?RED:0xfffaf2,rx+a*1.13*cos(w),.5,rz+b*1.13*sin(w),.16,.62,.85,0,-atan2(b*cos(w)*0+a*sin(w),b*cos(w)))}}
 for(let i=0;i<9;i++){const w=i*2.4,r=.25+.6*((i*37%10)/10);k.box(0xe9f7ff,rx+a*r*cos(w),.185,rz+b*r*sin(w),1.6,.015,.05,0,w*1.7)}
 // Полоса саней: примятый снег и огни по краям.
 k.box(0xd3e2ef,SLED[0],.14,18,3.6,.06,15);for(let i=0;i<8;i++)for(const s of [-1,1])k.ball(i%2?0xffd75e:RED,SLED[0]+s*1.95,.28,11+i*2,.16,.16,.16,0,0,0,5);
 return k.done();
}
// Дороги из той же брусчатки, что у базы.
function roads(){
 const pos=[],uv=[],idx=[];
 for(const line of ROADS){
  const c=new T.CatmullRomCurve3(line.map(([x,z])=>new T.Vector3(x,0,z))),n=max(4,Math.round(c.getLength()*1.2)),p=new T.Vector3(),t=new T.Vector3(),base=pos.length/3,L=c.getLength();
  for(let i=0;i<=n;i++){c.getPointAt(i/n,p);c.getTangentAt(i/n,t);for(const s of [-1,0,1]){pos.push(p.x-s*1.35*t.z,.165,p.z+s*1.35*t.x);uv.push((s+1)/2,i/n*L/2.7)}if(i)for(const e of [0,1]){const k=base+(i-1)*3+e;idx.push(k,k+3,k+1,k+1,k+3,k+4)}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
// ---------- вывеска на воротах ----------
function sign(){
 const c=document.createElement('canvas');c.width=1024;c.height=230;const g=c.getContext('2d'),text=tr('ГОРОД САНТЫ');
 g.fillStyle='#7a1018';g.fillRect(0,0,1024,230);let s=150;g.font='900 '+s+'px system-ui';while(g.measureText(text).width>930&&s>60){s-=6;g.font='900 '+s+'px system-ui'}
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=20;g.strokeStyle='#3b0508';g.strokeText(text,512,122);const f=g.createLinearGradient(0,50,0,190);f.addColorStop(0,'#fff8d4');f.addColorStop(.5,'#ffd358');f.addColorStop(1,'#f2a020');g.fillStyle=f;g.fillText(text,512,118);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
let kit=null;
const COATS=[[0xe0453a,0x2f8fe0],[0x2f7fd0,0xffc02e],[0x35a860,0xe0453a],[0xf2a63a,0x8a4fc0]];
const people=q=>({kids:(q>1?COATS:COATS.slice(0,q?3:2)).map(c=>()=>kid(...c)),elves:[[0x2f9a4f,RED],[0xc92a35,0x2f9a4f]].map(c=>()=>elf(...c)),skaters:q?[0x2f9a4f,0xc92a35].map(c=>()=>elf(c,0xf0b840,true)):[]});
// Собирается один раз на уровень графики, по кусочку: под экраном загрузки между кусочками успевает рисоваться сама загрузка.
let job=null;
export function ready(q=level()){
 if(kit?.q===q)return true;
 if(job?.q!==q)job={q,it:make(q)};
 if(job.it.next().done)job=null;
 return kit?.q===q;
}
function build(q){while(!ready(q));return kit}
function* make(q){
 const list=[],glass=[],heads=[],put=(g,m)=>list.push([g,m]),lit=(gs,m)=>{for(const g of gs)glass.push(g.clone().applyMatrix4(m))};
 const some=(a,k)=>a.slice(0,k);
 put(yard(q),M());yield;put(grandTree(q),M(TREE[0],.12,TREE[1]));yield;put(throne(),M(SEAT[0],.15,SEAT[1],0,1.55));put(gate(),M(GATE[0],.1,GATE[1],0,.92));
 yield;{const m=M(PLANT[0],.1,PLANT[1],PLANT[2]),[g,w]=factory(q);put(g,m);lit(w,m)}
 yield;{const m=M(MAIL[0],.1,MAIL[1],MAIL[2]),[g,b,w]=mail(q);put(g,m);put(b,m);lit(w,m)}
 yield;{const m=M(CASTLE[0],.05,CASTLE[1],CASTLE[2],.86),[g,w]=palace(q);put(g,m);lit(w,m)}
 yield;{const m=M(TOWER[0],.05,TOWER[1],0,.92),[g,w]=clock(q);put(g,m);lit(w,m)}
 for(const [x,z,a,o] of q?LODGES:LODGES.filter((_,i)=>i%2===0)){yield;const m=M(x,.08,z,a),[g,w]=lodge({...o,q});put(g,m);lit(w,m)}
 yield;if(q>1){const S=[0,1].map(i=>house(i));for(const [x,z,a,i,s] of GINGER){const m=M(x,.08,z,a,s);put(S[i][0],m);lit(S[i][1],m)}}
 yield;put(ferris.base(),M(WHEEL[0],.1,WHEEL[1],WHEEL[2]));put(carousel.base(),M(RIDE[0],.1,RIDE[1]));put(hill(q),M(SLOPE[0],.1,SLOPE[1],SLOPE[2]));
 yield;STALLS.forEach(([x,z],i)=>put(stall([RED,0x2f8f5b,0x2f6fc4][i],i,q),M(x,.1,z,1.15)));
 yield;const F=[0,1].map(i=>fir(q,3.6+i*.8));some(FIRS,q>1?26:q?18:10).forEach(([x,z,h],i)=>put(F[i%2],M(x,.05,z,i,h/4)));
 const L=post(),lamps=some(LAMPS,q>1?16:q?12:8);for(const [x,z] of lamps){put(L,M(x,.1,z,0,.8));heads.push([x,z])}
 for(const [x,z,a] of CANES)put(stick(),M(x,.1,z,a,1.15));
 yield;if(q){const G=gift(),Y=lolly();some(PILES,q>1?10:6).forEach(([x,z,a])=>put(G,M(x,.12,z,a,1.25)));some(SWEETS,q>1?6:3).forEach(([x,z],i)=>put(Y,M(x,.1,z,i,.85)));put(bench(0),M(-10.6,.1,11.4,.75,1.05));put(bench(1),M(-14.6,.1,13,.35,1.05))}
 yield;
 // Делим на шесть кусков: чего нет на экране, видеочип пропускает целиком.
 const cells=[...Array(6)].map(()=>[]);for(const [g,m] of list){const x=m.elements[12],z=m.elements[14];cells[g===list[0][0]?0:(x<-10?0:x>10?2:1)+(z<4?0:3)].push([g,m])}
 const panes=[];for(const g of glass)panes.push(...g.attributes.position.array);
 const bulb=new T.CylinderGeometry(.49,.38,.82,6).toNonIndexed();for(const [x,z] of heads){const g=bulb.clone();g.translate(0,HEAD+.02,0);g.applyMatrix4(M(x,.1,z,0,.8));panes.push(...g.attributes.position.array)}
 yield;const seat=clay();sitter(seat,1);const rider=clay();sitter(rider);
 const merged=[];for(const c of cells)if(c.length){merged.push(merge(c));yield}
 const folk={};for(const [k,list] of Object.entries(people(q))){folk[k]=[];for(const f of list){folk[k].push(f());yield}}
 kit?.all.forEach(g=>g.dispose());
 const K={q,heads,folk,cells:merged},rest={
  panes:()=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(panes,3)),road:roads,star:()=>one(star()),santa:()=>one(seat.done()),arm:()=>one(hand()),walk:walker,rider:()=>one(rider.done()),sleigh:()=>one(sleigh(false)),
  gear:()=>one(gear()),wheel:()=>one(ferris.wheel(q)),cabin:()=>one(ferris.cabin()),wheelLamps:()=>ferris.bulbs(q),ride:()=>one(carousel.top(q)),rideLamps:()=>carousel.bulbs(),sled:()=>one(sled()),deer};
 for(const [k,f] of Object.entries(rest)){K[k]=f();yield}
 K.cars=[];for(const i of q?[0,1,2,3,2]:[0,1,2]){K.cars.push(one(wagon(i)));yield}
 K.all=[...K.cells,K.panes,K.road,K.star,K.santa,K.arm,K.walk,K.rider,K.sleigh,...K.cars,K.gear,K.wheel,K.cabin,K.wheelLamps,K.ride,K.rideLamps,K.sled,K.deer];
 return kit=K;
}
// ---------- гирлянды: нити в клетках города ----------
const BULB=1.45,treeLines=()=>TIERS.map(({y,r},i)=>{const n=max(9,16-i);return {tier:0,closed:true,line:[...Array(n)].map((_,j)=>{const a=j*tau/n+i*.37;return [r*.97*cos(a)/BULB,(y+.12)/BULB,r*.97*sin(a)/BULB]})}}).concat(TIERS.slice(0,-1).map(({y,r,h},i)=>({tier:0,closed:true,line:[...Array(9)].map((_,j)=>{const a=j*tau/9+i*.7;return [r*.68*cos(a)/BULB,(y+h*.36)/BULB,r*.68*sin(a)/BULB]})})));
const top=(HEAD-.35)*.8,chain=(...ids)=>({tier:0,line:ids.map(i=>[LAMPS[i][0],top,LAMPS[i][1]])});
const streetLines=q=>()=>[chain(0,2),chain(1,3),chain(2,14,4),chain(3,5),chain(4,6),chain(5,7),...(q>1?[chain(6,8,10,11,9,7),chain(1,12),chain(0,13)]:q?[chain(6,8,10)]:[]),{tier:0,line:[[-4,8.7,28.8],[-1.6,10.2,28.8],[1.6,10.2,28.8],[4,8.7,28.8]]}];
const roofLines=()=>{const out=[],edge=(m,w,d,y)=>{const p=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>new T.Vector3(a*w/2,y,b*d/2).applyMatrix4(m).toArray());out.push({tier:0,closed:true,line:p})};edge(M(PLANT[0],.1,PLANT[1],PLANT[2]),12.9,8.1,4.5);edge(M(MAIL[0],.1,MAIL[1],MAIL[2]),5.5,4.5,2.6);edge(M(CASTLE[0],.05,CASTLE[1],CASTLE[2],.86),10.6,6,5.4);for(const [x,z,a,o] of LODGES)edge(M(x,.08,z,a),4.3,3.9,o.floors>1?4.4:2.5);return out};
// Замкнутая петля полёта: разбег от трона на север, круг над городом, посадка с юга.
const LOOP=new T.CatmullRomCurve3([[8.6,.1,23],[8.6,.1,15],[8.8,.6,8.4],[11.5,5,-1],[14,11,-12],[9,18,-23],[-4,22,-26],[-17,22,-20],[-24,21,-6],[-20,19,10],[-5,17,20],[11,17,16],[23,16,2],[29,15,14],[25,11,30],[15,6.5,41],[9.2,2.6,41],[8.6,.35,33],[8.6,.1,28]].map(p=>new T.Vector3(...p)),true,'centripetal');LOOP.arcLengthDivisions=600;
const LONG=LOOP.getLength(),PATH=new T.CatmullRomCurve3([[0,0,SEAT[1]+2.6],[3.4,0,15.6],[5.6,0,20],[6.9,0,23.2]].map(p=>new T.Vector3(...p))),STEPS=PATH.getLength();
// Сценка по секундам: встал, дошёл, сел, полёт, вернулся.
const UP=1.1,GO=UP+STEPS/2.7,SIT=GO+.9,RUN=SIT+.8,LAND=RUN+23,OFF=LAND+.9,HOME=OFF+STEPS/2.4,END=HOME+.8,EVERY=150;

export function northTown(world,{x:zx,y:zy,r:zr}){
 const zone={x:zx,y:zy,r:zr};
 const q=level(),K=build(q),f=zone.r/30,g=new T.Group();g.name='northTown';g.position.set(zone.x,0,zone.y);g.scale.setScalar(f);world.add(g);const town=g;
 const flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),shine=new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:0,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
 const stones=new T.TextureLoader().load(new URL('../img/winter/road.webp',import.meta.url).href);stones.colorSpace=T.SRGBColorSpace;stones.wrapT=T.RepeatWrapping;stones.anisotropy=8;
 const cobble=new T.MeshBasicMaterial({map:stones,transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide}),neon=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),plate=new T.MeshBasicMaterial({map:sign(),transparent:true});
 const mesh=(geo,mat,parent=g)=>{const m=new T.Mesh(geo,mat);m.raycast=()=>{};m.castShadow=q>1&&mat===flat;parent.add(m);return m};
 const still=K.cells.map(c=>mesh(c,flat)),lit=mesh(K.panes,shine);lit.renderOrder=1003;
 const road=mesh(K.road,cobble);road.renderOrder=1;const board=mesh(new T.PlaneGeometry(6.2,1.39),plate);board.position.set(GATE[0],.1+6.6*.92,GATE[1]+.17);board.scale.setScalar(.98);board.renderOrder=1003;
 // Тени домов ложатся на снег отдельной прозрачной плоскостью: земля города без живого света и сама их не ловит.
 let shade=null;if(q>1){shade=new T.Mesh(new T.CircleGeometry(29.4,48).rotateX(-PI/2),new T.ShadowMaterial({color:0x27406e,opacity:.3,depthWrite:false}));shade.position.y=.24;shade.receiveShadow=true;shade.raycast=()=>{};shade.renderOrder=2;g.add(shade)}
 const crown=mesh(K.star,flat);crown.position.set(TREE[0],TREE_TOP,TREE[1]);
 // Трон, сани, Санта-пешеход.
 const sit=new T.Group();sit.position.set(SEAT[0],.05,SEAT[1]+.86);sit.scale.setScalar(2.35);g.add(sit);mesh(K.santa,flat,sit);const arm=mesh(K.arm,flat,sit);arm.position.set(.34,1.5,-.42);
 const cart=new T.Group();g.add(cart);mesh(K.sleigh,flat,cart);const rider=mesh(K.rider,flat,cart);rider.visible=false;
 const figure=elfMaterial(),santa=new Crew(g,K.walk.clone(),figure,1);
 const runT={value:0},amp={value:0},TEAM=q?8:4,herdGeo=K.deer.clone();herdGeo.setAttribute('beat',new T.InstancedBufferAttribute(new Float32Array(TEAM).map((_,i)=>i*1.7),1));
 const hide=gallop(new T.MeshLambertMaterial({vertexColors:true,defines:{NO_FROST:''}}),runT,amp),herd=new T.InstancedMesh(herdGeo,hide,TEAM);herd.frustumCulled=false;herd.raycast=()=>{};herd.castShadow=q>1;g.add(herd);
 const reins=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(TEAM*6),3)),new T.LineBasicMaterial({color:0x7a1c18}));reins.frustumCulled=false;reins.raycast=()=>{};g.add(reins);
 // Аттракционы.
 const hub=new T.Group();hub.position.set(WHEEL[0],.1,WHEEL[1]);hub.rotation.y=WHEEL[2];g.add(hub);const wheel=mesh(K.wheel,flat,hub),wheelLamps=mesh(K.wheelLamps,neon,hub);for(const m of [wheel,wheelLamps])m.position.y=ferris.HUB;wheelLamps.renderOrder=1003;
 const cabins=new T.InstancedMesh(K.cabin,flat,12);cabins.frustumCulled=false;cabins.raycast=()=>{};hub.add(cabins);
 const spin=new T.Group();spin.position.set(RIDE[0],.1,RIDE[1]);g.add(spin);mesh(K.ride,flat,spin);const rideLamps=mesh(K.rideLamps,neon,spin);rideLamps.renderOrder=1003;
 const cogs=q?[[-3.4,4.7,1.1],[3.4,4.7,1.1],[4.55,3.95,.62]].map(([x,y,s])=>{const m=mesh(K.gear,flat);m.position.set(x,y,4.1).applyMatrix4(M(PLANT[0],.1,PLANT[1],PLANT[2]));m.rotation.order='YXZ';m.rotation.y=PLANT[2];m.scale.setScalar(s);return m}):[];
 const cars=K.cars.map(c=>{const m=mesh(c,flat);m.scale.setScalar(1.55);return m});
 // ---------- жители ----------
 const kids=K.folk.kids.map(g=>new Crew(town,g,figure,18)),elves=K.folk.elves.map(g=>new Crew(town,g,figure,14)),skaters=K.folk.skaters.map(g=>new Crew(town,g,figure,5));
 const crews=[...kids,...elves,...skaters,santa],o=new T.Object3D(),v=new T.Vector3(),w=new T.Vector3(),mt=new T.Matrix4();
 const place=(crew,x,y,z,a,s,ph,stride,wave=0,lean=0)=>{o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.setScalar(s);o.updateMatrix();crew.add(o.matrix,ph,stride,wave,lean)};
 const many=(geo,mat,n)=>{const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;m.raycast=()=>{};m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;g.add(m);return m};
 const boxGeo=(()=>{const k=clay();k.box(0xffffff,0,0,0,1,1,1);k.box(0xfff3c4,0,0,0,1.03,1.03,.2);k.box(0xfff3c4,0,0,0,.2,1.03,1.03);for(const s of [-1,1])k.ball(0xfff3c4,s*.2,.58,0,.24,.13,.12,0,0,s*.45,5);return one(k.done())})(),boxes=many(boxGeo,flat,40),tint=new T.Color();for(let i=0;i<40;i++)boxes.setColorAt(i,tint.setHex(CANDY[i%6]));
 const letterGeo=(()=>{const k=clay();k.box(0xffffff,0,0,0,.95,.6,.05);k.box(0xd9c49a,-.22,.1,0,.56,.04,.07,0,0,-.6);k.box(0xd9c49a,.22,.1,0,.56,.04,.07,0,0,.6);k.ball(RED,0,0,.03,.1,.1,.04,0,0,0,6);return one(k.done())})(),letters=q?many(letterGeo,flat,18):null;
 const fog=new T.MeshBasicMaterial({color:0xeaf1f8,transparent:true,opacity:.42,depthWrite:false}),smoke=many(new T.IcosahedronGeometry(1,1),fog,40);
 const sleds=q?many(K.sled,flat,5):null;
 // Искры за санями и салют: те же лампочки, что в гирляндах.
 const SPARK=q>1?620:q?340:120,sg=new T.BufferGeometry();for(const [n,k] of [['position',3],['tint',3],['turn',1]])sg.setAttribute(n,new T.BufferAttribute(new Float32Array(SPARK*k),k).setUsage(T.DynamicDrawUsage));
 const shared={time:{value:0},high:{value:1},dense:{value:1},bulb:{value:.46},least:{value:2.4},night:{value:1}},sparkle=new T.Points(sg,lampMaterial(shared,false));sparkle.renderOrder=1004;sparkle.frustumCulled=false;sparkle.raycast=()=>{};g.add(sparkle);
 const live=[],size=new T.Vector2(),spark=(x,y,z,vx,vy,vz,c,life,fall=1.5)=>{if(live.length<SPARK)live.push({x,y,z,vx,vy,vz,c,t:0,life,fall})};
 const burst=(x,y,z,c)=>{const n=q>1?70:q?44:18;for(let i=0;i<n;i++){const h=1-2*(i+.5)/n,a=i*2.39996,r=Math.sqrt(1-h*h),p=13+random()*4;spark(x,y,z,p*r*cos(a),p*h,p*r*sin(a),i%4?c:[1,.95,.75],1.25+random()*.5,3)}};
 const HUES=[[1,.25,.2],[1,.75,.2],[.25,.95,.45],[.3,.65,1],[1,.4,.85]];
 const turnOf=(line)=>{const c=new T.CatmullRomCurve3(line.map(([x,z])=>new T.Vector3(x,0,z)));return {c,L:c.getLength()}},ways=ROADS.map(turnOf);
 // Прохожие эльфы: у каждого своя улица, ходят туда и обратно, половина несёт подарки.
 const strollers=[...Array(q>1?16:q?9:3)].map((_,i)=>({w:ways[[1,0,1,2,1,3,1,6,1,7,1,4,1,5,2,0][i]],at:i*.37%1,v:1.15+.35*(i%3)/2,side:(i%2?1:-1)*(.45+.4*(i%3)/2),gift:i%2===0,k:i%2}));
 const factoryM=M(PLANT[0],.1,PLANT[1],PLANT[2]),mailM=M(MAIL[0],.1,MAIL[1],MAIL[2]),hillM=M(SLOPE[0],.1,SLOPE[1],SLOPE[2]),slide=new T.CatmullRomCurve3(SLIDE.map(p=>new T.Vector3(...p)));
 const chimneys=[[-4.6,11.1,-2.2,1.1],[-2.6,9.9,-2.7,.9]].map(([x,y,z,s])=>[...new T.Vector3(x,y,z).applyMatrix4(factoryM).toArray(),s]);for(const [x,z,a,c] of LODGES.filter((_,i)=>q>1||i%3===0))chimneys.push([...new T.Vector3(-1.03,(c.floors||1)*1.95+2.9,-.68).applyMatrix4(M(x,.08,z,a)).toArray(),.55]);
 let start=-1e9,last=0,wind=0,emit=0,boom=0,cheer=0;const born=performance.now()/1000;let next=null;
 const seat={x:0,y:0,z:0};
 return {
  zone,
  quality:q,
  // Участок мог смениться: город целиком переезжает, а не строится заново.
  move(n){zone.x=n.x;zone.y=n.y;g.position.set(n.x,0,n.y)},
  // Карту открыли заново: сценка начинается с покоя.
  fresh(){last=performance.now()/1000;start=-1e9;next=null;live.length=0},
  // Санта идёт к саням и взлетает. Если он уже в пути, сценку не прерываем.
  show(){if(last-start>END+.5)start=last+.9;return start-last},
  // Где сейчас сани — для камеры: u — доля круга, over — сценка закончилась.
  ride(){const s=last-start,u=(s-RUN)/(LAND-RUN);return {x:zone.x+seat.x*f,z:zone.y+seat.z*f,y:seat.y*f,u,fly:u>.03&&u<1,over:s>END}},
  hit(a,b,project){const p=project({x:zone.x+TREE[0]*f,y:zone.y+TREE[1]*f},0),r=project({x:zone.x+TREE[0]*f,y:zone.y+TREE[1]*f},(TREE_TOP+2)*f),h=p[1]-r[1],t=(p[1]-b)/h;return t>-.18&&t<1.05&&abs(a-p[0])<h*(.33*(1-max(0,t))+.05)},
  draw(t,span,x,z,festoon,night){
   const near=hypot(x-zone.x,z-zone.y)<span*1.25+zone.r+14;g.visible=near;const dt=min(.08,max(0,t-last));last=t;next??=t+22;if(!near)return;
   if(t>next&&t-start>END){start=t;next=t+EVERY}
   const n=night?.level||0,close=span<118;shine.opacity=n>.25?min(1,(n-.25)*2.2):0;lit.visible=shine.opacity>0;
   for(const c of crews)c.begin();let nb=0,ns=0;
   // ---------- сценка Санты ----------
   const s=t-start,away=s>0&&s<END;sit.visible=!away||s<UP*.55||s>HOME+.3;arm.rotation.z=.12+.32*sin(t*3.1)*(sin(t*.55)>-.35?1:.1);
   if(away&&!sit.visible){
    const foot=(u,back)=>{PATH.getPointAt(min(1,max(0,u)),v);PATH.getTangentAt(min(1,max(0,u)),w);place(santa,v.x,.15,v.z,atan2(w.x,w.z)+(back?PI:0),1.95,t*7.2,.85,0,.05)};
    if(s<UP)place(santa,0,.75*(1-smooth(UP*.55,UP,s))+.15,SEAT[1]+1.4+1.2*smooth(UP*.55,UP,s),0,1.95,t*5,.3,.9);
    else if(s<GO)foot((s-UP)/(GO-UP));
    else if(s<SIT){const u=(s-GO)/(SIT-GO);PATH.getPointAt(1,v);place(santa,v.x+(SLED[0]-v.x)*u,.15+2.3*sin(u*PI)*.55+.7*u,v.z+(SLED[1]-v.z)*u,PI*.5+u*PI*.5,1.95,t*6,.5,.6)}
    else if(s>LAND&&s<OFF){const u=1-(s-LAND)/(OFF-LAND);PATH.getPointAt(1,v);place(santa,v.x+(SLED[0]-v.x)*u,.15+2.3*sin(u*PI)*.55+.7*u,v.z+(SLED[1]-v.z)*u,-PI*.5,1.95,t*6,.5,.6)}
    else if(s>=OFF&&s<HOME)foot(1-(s-OFF)/(HOME-OFF),true);
    else if(s>=HOME)place(santa,0,.3,SEAT[1]+2.2,0,1.95,t*5,.2,.8);
   }
   rider.visible=away&&s>=SIT&&s<=LAND;
   const u=away?min(1,max(0,(s-RUN)/(LAND-RUN))):0,gone=u>0&&u<1?u-sin(tau*u)/tau:0,S=gone*LONG,pace=u>0&&u<1?(1-cos(tau*u))*LONG/(LAND-RUN):0;
   const spotAt=d=>{const k=(((S+d)%LONG)+LONG)%LONG/LONG;LOOP.getPointAt(k,v);LOOP.getTangentAt(k,w)};
   spotAt(0);cart.position.copy(v);cart.scale.setScalar(1.95);cart.rotation.order='YXZ';cart.rotation.y=atan2(w.x,w.z);cart.rotation.x=-Math.asin(max(-1,min(1,w.y)));cart.rotation.z=pace>4?.05*sin(t*2.3):0;seat.x=v.x;seat.y=v.y;seat.z=v.z;
   runT.value=t%900*1.15;amp.value=away&&s>SIT?max(min(1,pace/6),s<RUN+1&&s>SIT?smooth(SIT,RUN,s)*.6:0):0;
   const line=reins.geometry.attributes.position;
   for(let i=0;i<TEAM;i++){const row=floor(i/2),e=i%2?1:-1;spotAt(4.6+row*2.9);const a=atan2(w.x,w.z),lift=i===0||i===1?0:0;o.rotation.order='YXZ';o.position.set(v.x+e*.85*cos(a),v.y+.02+lift,v.z-e*.85*sin(a));o.rotation.set(-Math.asin(max(-1,min(1,w.y))),a,0);o.scale.setScalar(1.42);o.updateMatrix();herd.setMatrixAt(i,o.matrix);
    line.setXYZ(i*2,o.position.x,o.position.y+1.75,o.position.z);if(row===0)line.setXYZ(i*2+1,cart.position.x+w.x*2.2,cart.position.y+2+w.y*2,cart.position.z+w.z*2.2);else line.setXYZ(i*2+1,line.getX((i-2)*2),line.getY((i-2)*2),line.getZ((i-2)*2))}
   herd.instanceMatrix.needsUpdate=true;line.needsUpdate=true;o.rotation.order='XYZ';
   if(pace>5){emit+=dt*(q>1?130:q?60:20);while(emit>1){emit--;const c=random()<.5?[1,.82,.35]:random()<.5?[1,.96,.82]:HUES[floor(random()*5)];spark(cart.position.x+(random()-.5)*2.2,cart.position.y+.4+random(),cart.position.z+(random()-.5)*2.2,(random()-.5)*1.6,-.4-random(),(random()-.5)*1.6,c,1+random()*1.3,.8)}
    if(t>boom&&u>.14&&u<.8){boom=t+(q>1?.75:1.3);const a=random()*tau;burst(TREE[0]+(9+random()*12)*cos(a),17+random()*11,TREE[1]+(9+random()*12)*sin(a),HUES[floor(random()*5)])}}
   else if(n>.6&&t>cheer){cheer=t+7+random()*6;if(q){const a=random()*tau;burst(TREE[0]+16*cos(a),20+random()*8,TREE[1]-4+12*sin(a),HUES[floor(random()*5)])}}
   // ---------- аттракционы, поезд, шестерни ----------
   const turn=t*.16;wheel.rotation.z=wheelLamps.rotation.z=turn;for(let i=0;i<12;i++){const a=turn+i*tau/12;o.position.set(ferris.R*cos(a),ferris.HUB+ferris.R*sin(a),0);o.rotation.set(0,0,.09*sin(t*1.3+i));o.scale.setScalar(1);o.updateMatrix();cabins.setMatrixAt(i,o.matrix)}cabins.count=12;cabins.instanceMatrix.needsUpdate=true;
   spin.rotation.y=-t*.42;neon.opacity=.82+.18*sin(t*4);cogs.forEach((c,i)=>{c.rotation.z=(i%2?-1:1)*t*.8});crown.rotation.y=.35*sin(t*.5);crown.scale.setScalar(1+.035*sin(t*2.6));
   cars.forEach((m,i)=>{const a=t*.19-i*2.55/RAIL;m.position.set(TREE[0]+RAIL*cos(a),.28,TREE[1]+RAIL*sin(a));m.rotation.y=-a});
   if(close){
    // ---------- очередь к Санте: раз в шесть секунд первый получает подарок и убегает, остальные шагают вперёд ----------
    const rows=q>1?11:q?8:4,cyc=t/6,k0=floor(cyc),ph=cyc-k0,step=smooth(.78,1,ph);
    for(let i=0;i<rows;i++)for(const e of [-1,1]){
     const id=k0+i,z0=16.4+(i-step)*1.02,crew=kids[(id*2+(e>0?1:0))%kids.length],jump=away?0:i<3?.5+.5*sin(t*5+i):0;
     if(i===0){
      // Первая пара уходит вбок с коробками.
      const go=smooth(.3,1,ph);place(crew,e*(.62+go*3.6),.15+(ph>.12&&ph<.3?.35*abs(sin(ph*40)):0),16.4-.4*go+go*go*1.2,go>.02?e*1.35:PI,1.12,t*9,go>.02?1:.05,ph<.3?.7:0);
      if(ph>.16&&nb<40){o.position.set(e*(.62+go*3.6)+e*.45*(go>.02?1:0),1.05,16-.4*go+go*go*1.2);o.rotation.set(0,id,0);o.scale.setScalar(.52);o.updateMatrix();boxes.setMatrixAt(nb++,o.matrix)}
     }else place(crew,e*.62,.15+(i%4===2?.12*abs(sin(t*4+i)):0),z0,PI+.25*sin(t*.8+i*2+e),1.12,t*8+i,step>.01&&step<.99?.8:.04,away?.55+.4*sin(t*4+i):jump*(i<3?1:0)*.8);
    }
    // Хоровод вокруг ёлки.
    const ringN=q>1?16:q?10:0;for(let i=0;i<ringN;i++){const a=i*tau/ringN+t*.16;place(kids[i%kids.length],TREE[0]+9.9*cos(a),.14+.16*abs(sin(t*4.6+i*PI)),TREE[1]+9.9*sin(a),atan2(-cos(a),-sin(a))+PI*0,1.12,t*9+i,.5,.42)}
    // Эльфы на улицах.
    for(const [i,e] of strollers.entries()){const L=e.w.L,D=((e.at*2*L+t*e.v)%(2*L)+2*L)%(2*L),back=D>L,k=(back?2*L-D:D)/L;e.w.c.getPointAt(min(1,max(0,k)),v);e.w.c.getTangentAt(min(1,max(0,k)),w);const d=back?-1:1,a=atan2(w.x*d,w.z*d),X=v.x-w.z*e.side*d,Z=v.z+w.x*e.side*d;place(elves[e.k],X,.17,Z,a,.98,t*5.4*e.v+i,.9,e.gift?.38:i%3?0:.4+.4*sin(t+i),.04);
     if(e.gift&&nb<40){o.position.set(X+.42*sin(a),1.32,Z+.42*cos(a));o.rotation.set(0,a,0);o.scale.setScalar(.5);o.updateMatrix();boxes.setMatrixAt(nb++,o.matrix)}}
    // Работают у верстаков и у ворот фабрики.
    if(q)for(const [i,[X,Z,a]] of [[-10.6,11.4,.75],[-14.6,13,.35]].entries())for(const e of [-1,1])place(elves[(i+(e>0))%2],X+e*.8*cos(a)-1.1*sin(a),.17,Z-e*.8*sin(a)-1.1*cos(a),a,.98,t*7+i*2+e,.05,.38+.3*sin(t*7+i*2+e),.12);
    // Каток.
    if(q)for(let i=0;i<(q>1?9:5);i++){const [rx,rz,A,B]=RINK,pir=i%4===3,dir=i%2?-1:1,r=.42+.4*((i*5%7)/7),at=T0=>pir?[rx+1.6*sin(T0*.3+i),rz+1.1*cos(T0*.24+i)]:[rx+A*r*cos(dir*T0*(.42+.05*(i%3))+i*1.7),rz+B*r*sin(dir*T0*(.42+.05*(i%3))+i*1.7)],[X,Z]=at(t),[X1,Z1]=at(t+.1);place(i%3===2?kids[i%kids.length]:skaters[i%2],X,.21,Z,pir?t*(3+2*sin(t*.4+i)):atan2(X1-X,Z1-Z),1,t*(pir?1:4)+i*2,pir?.1:.7,pir?.85:0,.18)}
    // Горка: съехал — исчез внизу, наверху уже следующий; двое поднимаются по лесенке.
    if(sleds){const m=q>1?5:3;for(let i=0;i<m;i++){const k=(t*.115+i/m)%1,e=k*k*.75+k*.25;slide.getPointAt(min(1,e),v);slide.getTangentAt(min(1,e),w);o.position.copy(v);o.rotation.set(Math.asin(-w.y),0,.05*sin(t*6+i));o.scale.setScalar(k>.94?(1-k)/.06:min(1,k*18));o.updateMatrix();sleds.setMatrixAt(i,mt.multiplyMatrices(hillM,o.matrix))}sleds.count=m;sleds.instanceMatrix.needsUpdate=true;
     for(let i=0;i<(q>1?4:2);i++){const k=(t*.07+i/4)%1;v.set(-3.2,.45+k*4.2,1.6-k*4.7).applyMatrix4(hillM);place(kids[(i+1)%kids.length],v.x,v.y,v.z,SLOPE[2]+PI,1.05,t*7+i,.8)}}
    // Конвейер: игрушки выезжают из ворот и падают в кучу.
    for(let i=0;i<(q?7:4);i++){const c=q?7:4,k=(t*.09+i/c)%1;v.set(0,1.2-(k>.95?(k-.95)*14:0),4+k*6.2).applyMatrix4(factoryM);o.position.copy(v);o.rotation.set(0,PLANT[2]+i,0);o.scale.setScalar(k<.05?k*13:.62);o.updateMatrix();if(nb<40)boxes.setMatrixAt(nb++,o.matrix)}
    // Письма: одни вылетают из трубы, другие слетаются в ящик.
    if(letters){const c=q>1?18:9;for(let i=0;i<c;i++){const k=(t*(.1+.012*(i%4))+i/c)%1,out=i%2===0;if(out){v.set(-1.35,4.7,-.8).applyMatrix4(mailM);const a=i*1.9+k*5,r=1+k*9;o.position.set(v.x+r*cos(a),v.y+k*13+.6*sin(t*2+i),v.z+r*sin(a))}else{v.set(3.9,3,2.7).applyMatrix4(mailM);const a=i*2.3-k*4,r=(1-k)*11;o.position.set(v.x+r*cos(a),v.y+(1-k)*(1-k)*11,v.z+r*sin(a))}o.rotation.set(.5*sin(t*5+i),t*1.2+i,.4*cos(t*4+i));o.scale.setScalar(min(1,k*9,(1-k)*9)*.95);o.updateMatrix();letters.setMatrixAt(i,o.matrix)}letters.count=c;letters.instanceMatrix.needsUpdate=true}
    // Дым.
    const puffs=q>1?4:q?3:2;for(const [i,[X,Y,Z,s1]] of chimneys.entries())for(let j=0;j<puffs&&ns<40;j++){const k=(t*.16+j/puffs+i*.31)%1;o.position.set(X+k*k*2.4+.25*sin(t+i+j*2),Y+k*4.4*s1,Z-.6*k);o.rotation.set(0,i,0);o.scale.setScalar(s1*(.35+1.1*k)*min(1,(1-k)*3));o.updateMatrix();smoke.setMatrixAt(ns++,o.matrix)}
   }
   if(letters)letters.visible=close;if(sleds)sleds.visible=close;
   boxes.count=nb;boxes.visible=nb>0;boxes.instanceMatrix.needsUpdate=true;smoke.count=ns;smoke.visible=ns>0;smoke.instanceMatrix.needsUpdate=true;fog.opacity=.42*(1-.45*n);
   for(const c of crews)c.end();
   // ---------- искры ----------
   let m=0;for(let i=live.length-1;i>=0;i--){const b=live[i];b.t+=dt;if(b.t>b.life){live[i]=live.at(-1);live.pop();continue}const drag=Math.exp(-1.7*dt);b.vx*=drag;b.vy=b.vy*drag-b.fall*dt;b.vz*=drag;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const k=min(1,(1-b.t/b.life)*2.2);sg.attributes.position.setXYZ(m,b.x,b.y,b.z);sg.attributes.tint.setXYZ(m,b.c[0]*k,b.c[1]*k,b.c[2]*k);sg.attributes.turn.setX(m++,i%50*2)}
   sparkle.visible=m>0;sg.setDrawRange(0,m);if(m){for(const k in sg.attributes)sg.attributes[k].needsUpdate=true;renderer.getDrawingBufferSize(size);shared.time.value=t%3600;shared.high.value=size.y;shared.least.value=2.2*renderer.getPixelRatio();shared.night.value=max(.4,dark())}
   // ---------- гирлянды ----------
   festoon?.show('cityTree'+q,treeLines,{step:q>1?.34:q?.44:.7,sag:.09,deep:.35,tone:()=>tones.party},zone.x+TREE[0]*f,.12*f,zone.y+TREE[1]*f,BULB*f);
   festoon?.show('cityStreets'+q,streetLines(q),{step:q>1?.55:.8,sag:.12,deep:.9,tone:()=>tones.party},zone.x,.1*f,zone.y,f);
   if(q)festoon?.show('cityRoofs',roofLines,{step:.62,sag:.05,deep:.25,tone:()=>tones.party},zone.x,0,zone.y,f);
   if(n>.02){
    const s=(X,Y,Z,r,c,k)=>night.spot(zone.x+X*f,Y*f,zone.y+Z*f,r*f,c,k*n);
    s(0,.5,0,36,WARM,.8);s(TREE[0],5,TREE[1],15,LAMP,.8);s(TREE[0],15,TREE[1],10,LAMP,.6);for(const r of [8,4.6,2.8])s(TREE[0],TREE_TOP,TREE[1],r,AMBER,1.1);
    s(SEAT[0],3.4,SEAT[1],7.5,LAMP,1.2);s(SEAT[0],3.4,SEAT[1]+.6,4.4,LAMP,1);s(0,1,21,7,WARM,1);s(0,6,GATE[1],6.5,LAMP,1.1);
    s(PLANT[0],3,PLANT[1],11,WARM,1.1);s(PLANT[0]+1.8,2.4,PLANT[1]+5,6,LAMP,1);s(MAIL[0],2.4,MAIL[1],8,WARM,1.1);s(MAIL[0],2.4,MAIL[1],4.8,LAMP,.8);s(CASTLE[0],5,CASTLE[1],10,WARM,1);s(TOWER[0],10,TOWER[1],5,LAMP,1);
    s(RINK[0],.5,RINK[1],9,LAMP,1);s(SLOPE[0],2,SLOPE[1]+1,8,WARM,1);s(WHEEL[0],6.6,WHEEL[1],8.5,LAMP,.75);s(RIDE[0],3.5,RIDE[1],7,LAMP,1.1);s(cart.position.x,cart.position.y+1.5,cart.position.z,6.5,LAMP,1.3);for(let i=0;i<TEAM;i+=2)s((line.getX(i*2)+line.getX(i*2+2))/2,line.getY(i*2)-.3,(line.getZ(i*2)+line.getZ(i*2+2))/2,4,LAMP,1.1);
    for(const [X,Z] of q?LODGES:LODGES.filter((_,i)=>i%2===0))s(X,2,Z,5.6,WARM,1);if(q)for(const [X,Z] of K.heads){s(X,.6,Z,4.6,WARM,.9);s(X,HEAD*.8,Z,2.1,AMBER,1)}for(const [X,Z] of q?STALLS:[])s(X,1.6,Z,3.4,LAMP,1);
   }
  },
  dispose(){g.removeFromParent();
   // Всё, что не лежит в заготовке kit, живёт только до выхода с карты.
   const keep=new Set(K.all);g.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&!keep.has(m.geometry))m.geometry.dispose()});shade?.geometry.dispose();shade?.material.dispose();for(const c of crews)c.dispose();for(const m of [flat,shine,cobble,neon,plate,figure,hide,fog,sparkle.material,reins.material])m.dispose();stones.dispose();plate.map.dispose();sg.dispose();herdGeo.dispose();boxGeo.dispose();letterGeo.dispose()}
 };
}
