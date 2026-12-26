// Пряничный городок вокруг базы: домики, леденцы, дорожки, фонари по четыре на сторону и гирлянды между ними.
// Всё стоит за забором: внутри, где строят здания, ничего нет. Днём фонари и их гирлянды погашены.
import {THREE as T,scene,renderer,updaters} from './core.js';
import {bare,plan} from './winter.js';
import {level,clay,road,ROAD} from './winter-life.js';
import {string,lampMaterial,wireMaterial} from './garland.js';
import {dark,WARM,LAMP} from './winter-night.js';
const {sin,cos,PI,abs,hypot,floor,min,max}=Math,tau=PI*2;
const town=new T.Group();town.name='winterTown';scene.add(town);
const skin=bare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
const COOKIE=0xb0642c,BAKED=0x7d3f1a,ICING=0xfffaf2,CHOCO=0x4a2413,RED=0xd8232a,CANDY=[0xe8323c,0x35b95a,0xffc02e,0x3d8ff0,0xf06ab8,0xf47a2a];

// ---------- места: сторона базы, вдоль стороны, от центра, поворот, вид ----------
const turn=(side,u,d)=>{const a=side*PI/2,c=Math.round(cos(a)),s=Math.round(sin(a));return [c*u+s*d,c*d-s*u,a]};
const HOUSES=[[0,-17,40.6,.12,0],[0,1,42,-.05,1],[0,18,40.4,-.14,2],[1,-18,40.5,.12,1],[1,0,41.8,.04,2],[1,17,40.6,-.12,0],[2,-17,40.5,.1,2],[2,1,42,0,0],[2,18,40.6,-.12,1],[3,13,41,-.1,1],[3,-1,41.6,.05,0],[3,24,40.4,-.16,2]]
 .map(([side,u,d,r,kind])=>{const [x,z,a]=turn(side,u,d);return {x,z,a:a+PI+r,kind,side,u,d}});
const LAMPS=[0,1,2,3].flatMap(side=>[-26.6,-8.9,8.9,26.6].map(u=>{const [x,z,a]=turn(side,u,30.1);return {x,z,a,side,k:abs(u)>20?.55:1}}));
export const taken=(x,z,r=0)=>HOUSES.some(h=>hypot(h.x-x,h.z-z)<5.6+r)||PROPS.some(p=>hypot(p.x-x,p.z-z)<1.4+r)||HOUSES.some(h=>{ // дорожка к двери
 const c=cos(h.side*PI/2),s=sin(h.side*PI/2),u=c*x-s*z,d=s*x+c*z;return abs(u-h.u)<1.5+r&&d>33&&d<h.d});
// Леденцы и сладости между домиками.
const PROPS=[];
for(const h of HOUSES)for(const s of [-1,1]){
 const put=(kind,u,d,size,r=0)=>{const [x,z,a]=turn(h.side,h.u+s*u,d);PROPS.push({side:h.side,kind,x,z,a:a+PI+r,size,seed:PROPS.length})};
 put('cane',1.55,35.6,1.25,s>0?PI:0);                    // пара тростей у начала дорожки
 put('lolly',4.9,h.d-2.6+.5*s,s>0?1.25:1.05,-.25*s);
 put('gift',3.3,h.d-4.1,1.1,.5*s);
}

// ---------- лепка ----------
const flat=(pos)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g};
// Полосатая трость: полоски идут винтом, у каждой грани один цвет.
function cane(k,pts,r,n=8,a=ICING,b=RED,twist=.5){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),steps=max(10,Math.round(curve.getLength()/(r*1.15))),ring=[],t=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
 for(let i=0;i<=steps;i++){const p=curve.getPointAt(i/steps);curve.getTangentAt(i/steps,t);u.set(0,0,1);w.crossVectors(t,u).normalize();u.crossVectors(w,t);ring.push(Array.from({length:n},(_,j)=>p.clone().addScaledVector(u,r*cos(j*tau/n)).addScaledVector(w,r*sin(j*tau/n))))}
 const pos=[],hue=[];
 for(let i=0;i<steps;i++)for(let j=0;j<n;j++){const A=ring[i][j],B=ring[i][(j+1)%n],C=ring[i+1][j],D=ring[i+1][(j+1)%n];pos.push(...A,...B,...C,...B,...D,...C);hue.push(((floor(i*twist+j*2/n)%2)+2)%2?b:a)}
 let q=0;k.put(flat(pos),()=>hue[floor(q++/6)]);
 for(const e of [0,steps]){const p=curve.getPointAt(e/steps);k.ball(a,p.x,p.y,p.z,r,r,r,0,0,0,6)}
}
const gum=(k,c,x,y,z,s)=>{k.ball(c,x,y,z,s,s*.95,s,0,0,0,6)};
const panes=[]; // стёкла окон и фонарей: ночью светятся
function house(kind){
 const k=clay(),glass=[],W=2.5,D=2.15,H=2.5,top=5.3,wall=(x,y,z)=>new T.Color(COOKIE).lerp(new T.Color(BAKED),min(.7,max(0,.55-y*.3))+.12*sin(x*7+y*5+z*6));
 const roof=[[0x6b3216,0xfffaf2],[0xc92a35,0xfffaf2],[0x2f8f62,0xfffaf2]][kind][0];
 k.box(ICING,0,.06,0,2*W+1.5,.22,2*D+1.5);
 // Стены с фронтоном одним куском.
 const S=new T.Shape();S.moveTo(-W,0);S.lineTo(W,0);S.lineTo(W,H);S.lineTo(0,top);S.lineTo(-W,H);S.closePath();
 k.put(new T.ExtrudeGeometry(S,{depth:2*D,bevelEnabled:false}),wall,new T.Matrix4().makeTranslation(0,.12,-D));
 // Крыша: толстый корж, глазурь сверху и подтёки по краю.
 const slope=Math.atan2(top-H,W),len=hypot(W,top-H)+.75,R=D+.55;
 for(const s of [-1,1]){
  const mx=s*(len/2-.05)*cos(slope),my=top+.22-(len/2-.05)*sin(slope);
  k.box(roof,mx,my,0,len,.24,2*R,0,0,-s*slope);k.box(ICING,s*.62,top-.02,0,1.45,.2,2*R+.06,0,0,-s*slope);
  const ex=s*(len-.1)*cos(slope),ey=top+.2-(len-.1)*sin(slope);
  k.box(ICING,ex,ey,0,.3,.24,2*R+.08,0,0,-s*slope);
  for(let i=0;i<9;i++){const z=-R+.25+i*(2*R-.5)/8,l=.2+.14*((i*7+kind)%3);k.ball(ICING,ex+s*.03,ey-.1-l*.55,z,.13,l,.17,0,0,0,5)}
  // Конфеты на скате.
  for(let r=0;r<2;r++)for(let i=0;i<5;i++){const q=1.75+r*1.05,z=-R+.6+i*(2*R-1.2)/4+(r%2?.25:-.05),x=s*q*cos(slope),y=top+.4-q*sin(slope);k.ball(CANDY[(i*2+r*3+kind+(s>0?1:0))%6],x,y,z,.24,.14,.24,0,0,-s*slope,6)}
  // Глазурь по фронтону с двух сторон.
  for(const f of [-1,1]){k.box(ICING,mx,my-.2,f*(R+.02),len,.2,.14,0,0,-s*slope);k.box(ICING,s*W,H/2+.1,f*D,.2,H,.2)}
 }
 for(let i=0;i<6;i++)gum(k,CANDY[(i+kind)%6],0,top+.42,-R+.35+i*(2*R-.7)/5,.27);
 // Труба с глазурью.
 k.box(BAKED,-1.35,4.95,-.9,.75,1.5,.75);k.box(ICING,-1.35,5.75,-.9,.95,.22,.95);for(const [x,z] of [[-1.7,-.5],[-1,-.5],[-1.75,-1.2]])k.ball(ICING,x,5.6,z,.13,.24,.13,0,0,0,6);
 // Дверь — шоколадка в глазури, окна круглые и с перекладиной.
 const face=D+.13;
 k.box(ICING,0,.98,face-.02,1.42,1.9,.12);k.put(new T.CylinderGeometry(.71,.71,.12,14),ICING,new T.Matrix4().makeRotationX(PI/2).setPosition(0,1.93,face-.02));
 k.box(CHOCO,0,.95,face+.05,1.1,1.75,.1);k.put(new T.CylinderGeometry(.55,.55,.1,14),CHOCO,new T.Matrix4().makeRotationX(PI/2).setPosition(0,1.83,face+.05));
 for(const y of [.55,1.2])for(const x of [-.25,.25])k.box(0x693619,x,y,face+.11,.36,.46,.05);
 k.ball(0xffc02e,.36,.95,face+.15,.08,.08,.08,0,0,0,7);
 const window_=(x,y,z,r,side)=>{
  const m=new T.Matrix4().makeRotationY(side?side*PI/2:0).setPosition(x,y,z),disc=new T.TorusGeometry(r,.1,4,12);k.put(disc,ICING,m);
  const g=new T.CircleGeometry(r,14);g.applyMatrix4(m);glass.push(g.toNonIndexed());k.put(new T.CircleGeometry(r,14),0xf3cf7a,m);
  const bar=(w,h)=>k.put(new T.BoxGeometry(w,h,.07),ICING,m.clone().multiply(new T.Matrix4().makeTranslation(0,0,.05)));bar(2*r,.09);bar(.09,2*r);
 };
 window_(0,3.55,face-.02,.5);for(const s of [-1,1]){window_(s*1.6,1.55,face-.02,.42);window_(s*(W+.02),1.6,0,.5,s);k.box(CANDY[(kind*2+(s>0?1:0))%6],s*1.6,.86,face+.08,1.05,.2,.24);for(const q of [-.3,0,.3])gum(k,CANDY[floor(q*10+kind+9)%6],s*1.6+q,1,face+.12,.12)}
 // Леденцовые столбики у двери.
 for(const s of [-1,1])cane(k,[[s*.95,.15,face+.42],[s*.95,1.1,face+.42],[s*.95,2.25,face+.42]],.11,5);
 k.box(ICING,0,2.62,face+.3,2.5,.2,.85,.18);for(let i=0;i<5;i++)gum(k,CANDY[(i+kind+2)%6],-1+i*.5,2.68,face+.7,.15);
 return [k.done(),glass];
}
function lolly(){
 const k=clay(),R=1.05,rows=6,cols=24,pos=[],hue=[];k.tube(ICING,[[0,0,0,.075],[0,1.5,0,.075],[0,2.6,0,.075]],7);
 for(const f of [-1,1])for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const p=(r,a)=>[R*r*cos(a),3.2+R*r*sin(a),f*(.06+.2*Math.sqrt(max(0,1-r*r)))],step=tau/cols,w=f*.42,a=j*step+i*w,b=a+step,c=a+w,e=b+w,A=p(i/rows,a),B=p((i+1)/rows,c),C=p((i+1)/rows,e),E=p(i/rows,b);
  pos.push(...(f>0?[...A,...B,...C,...A,...C,...E]:[...A,...C,...B,...A,...E,...C]));hue.push(floor(j/4)%2);
 }
 k.put(new T.TorusGeometry(R,.07,5,cols),ICING,new T.Matrix4().makeTranslation(0,3.2,0));
 let q=0;k.put(flat(pos),()=>hue[floor(q++/6)]?RED:ICING);
 for(const s of [-1,1])k.ball(0x2fae5a,s*.24,2.08,.02,.24,.15,.08,0,0,s*.4,7);k.ball(0x2fae5a,0,2.08,.04,.09,.09,.09,0,0,0,6);
 k.ball(ICING,0,.02,0,.55,.2,.5,0,0,0,9);return k.done();
}
function stick(){const k=clay();cane(k,[[0,0,0],[0,1.3,0],[0,2.2,0],[.14,2.72,0],[.55,2.98,0],[.96,2.72,0],[1.06,2.3,0]],.17,7);k.box(0x2fae5a,0,1.75,.14,.5,.22,.1,0,0,.35);k.box(0x2fae5a,0,1.75,.15,.5,.22,.1,0,0,-.35);k.ball(0xffc02e,0,1.75,.22,.1,.1,.08,0,0,0,7);k.ball(ICING,0,.02,0,.5,.18,.5,0,0,0,9);return k.done()}
function gift(){
 const k=clay(),one=(c,r,x,z,s,h,a)=>{k.box(c,x,h/2,z,s,h,s,0,a);k.box(r,x,h/2+.01,z,s*1.03,h*1.01,s*.2,0,a);k.box(r,x,h/2+.01,z,s*.2,h*1.01,s*1.03,0,a);for(const q of [-1,1])k.ball(r,x+q*.15*cos(a),h+.1,z-q*.15*sin(a),.18,.1,.1,0,a,q*.4,7)};
 one(0xd8232a,0xffd75e,0,0,.95,.8,.2);one(0x2f8fe0,ICING,.85,.25,.65,.6,-.3);one(0x2fae5a,0xd8232a,.3,.8,.55,.45,.5);return k.done();
}
// Фонарь: леденцовый столб, фонарная клетка, шапка снега и бант.
const HEAD=4.75;
function post(){
 const k=clay(),iron=0x22352f,gold=0xe2ad3d;
 k.ball(ICING,0,.02,0,.75,.24,.75,0,0,0,10);k.put(new T.CylinderGeometry(.3,.42,.55,8),iron,new T.Matrix4().makeTranslation(0,.3,0));k.put(new T.TorusGeometry(.3,.05,5,12),gold,new T.Matrix4().makeRotationX(PI/2).setPosition(0,.6,0));
 cane(k,[[0,.5,0],[0,2.4,0],[0,4.2,0]],.15,7);
 k.put(new T.CylinderGeometry(.42,.2,.28,6),iron,new T.Matrix4().makeTranslation(0,4.25,0));
 for(let i=0;i<6;i++){const a=i*tau/6;k.tube(iron,[[.4*cos(a),4.35,.4*sin(a),.035],[.47*cos(a),4.8,.47*sin(a),.035],[.52*cos(a),5.2,.52*sin(a),.035]],4)}
 k.put(new T.ConeGeometry(.72,.5,6),iron,new T.Matrix4().makeTranslation(0,5.45,0));k.put(new T.ConeGeometry(.66,.42,10),ICING,new T.Matrix4().makeTranslation(0,5.6,0));k.ball(gold,0,5.9,0,.1,.12,.1,0,0,0,7);
 for(const s of [-1,1]){k.ball(RED,s*.27,3.72,.17,.27,.17,.09,0,0,s*.45,8);k.ball(RED,s*.16,3.38,.17,.09,.3,.05,0,0,s*.35,7)}k.ball(0xb0161d,0,3.7,.22,.11,.11,.1,0,0,0,7);
 return k.done();
}
const o=new T.Object3D();
// Каждая сторона — одна модель (вторая — мелочи): сторону, которой не видно, видеочип пропускает целиком.
const heap=[...Array(8)].map(()=>[]);
function crowd(geo,list,size,extra=0){
 for(const p of list){o.position.set(p.x,level(p.x,p.z)-.06,p.z);o.rotation.set(0,p.a,0);o.scale.setScalar(size(p));o.updateMatrix();p.at=o.matrix.clone();heap[p.side+4*extra].push([geo,p.at])}
}
function pour(list,name){
 const total=list.reduce((a,[g])=>a+g.attributes.position.count,0),P=new Float32Array(total*3),N=new Int8Array(total*3),C=new Uint8Array(total*3),v=new T.Vector3(),nm=new T.Matrix3();let at=0;
 for(const [g,m] of list){const {position,normal,color}=g.attributes;nm.getNormalMatrix(m);
  for(let i=0;i<position.count;i++,at+=3){v.fromBufferAttribute(position,i).applyMatrix4(m).toArray(P,at);v.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize();N[at]=v.x*127;N[at+1]=v.y*127;N[at+2]=v.z*127;C[at]=min(255,color.getX(i)*255);C[at+1]=min(255,color.getY(i)*255);C[at+2]=min(255,color.getZ(i)*255)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('color',new T.BufferAttribute(C,3,true));g.computeBoundingSphere();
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
 const m=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
 m.renderOrder=order;m.frustumCulled=false;m.raycast=()=>{};town.add(m);return m;
}
pane(lampPanes,0xc9d8df,2,.75).name='lantern-off';
const lit=pane([...panes,...lampPanes],0xffdf8a,1003,0);lit.name='town-lit';lit.visible=false;

// ---------- дорожки: пряничная плитка с кромкой из глазури ----------
function tile(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');let s=9;const r=()=>(s=s*48271%2147483647)/2147483647;
 g.fillStyle='#f4ece2';g.fillRect(0,0,256,256);
 for(let y=0;y<4;y++)for(let x=-1;x<4;x++){
  const X=26+x*68+(y%2)*34,Y=y*64+4,w=60,h=56;if(X+w<28||X>228)continue;const a=max(28,X),b=min(228,X+w);
  g.fillStyle=['#b9743a','#c47f45','#a9652f','#bd7a40'][floor(r()*4)];g.beginPath();g.roundRect?g.roundRect(a,Y,b-a,h,11):g.rect(a,Y,b-a,h);g.fill();
  g.fillStyle='#ffffff30';g.fillRect(a+6,Y+5,max(0,b-a-12),5);g.fillStyle='#6b371820';g.fillRect(a+4,Y+h-9,max(0,b-a-8),6);
  if(b-a>40){g.fillStyle='#fff6e8b0';for(const [p,q] of [[.3,.35],[.7,.35],[.5,.68]]){g.beginPath();g.arc(a+(b-a)*p,Y+h*q,3,0,7);g.fill()}}
 }
 // Кромка: глазурь волной и цветные драже.
 for(const side of [0,1])for(let i=0;i<8;i++){const x=side?256-15:15,y=i*32+16;g.fillStyle='#ffffff';g.beginPath();g.arc(side?256-20:20,y,17,0,7);g.fill();g.fillStyle=['#e8323c','#35b95a','#ffc02e','#3d8ff0'][i%4];g.beginPath();g.arc(x,y,7,0,7);g.fill();g.fillStyle='#ffffffa0';g.beginPath();g.arc(x-2,y-2.5,2,0,7);g.fill()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
{
 const pos=[],uv=[],idx=[];
 const ribbon=(points,width,close)=>{let run=0;const base=pos.length/3;points.forEach(([x,z,a],i)=>{if(i)run+=hypot(x-points[i-1][0],z-points[i-1][1]);for(const s of [-1,0,1]){const X=x+s*width/2*cos(a),Z=z-s*width/2*sin(a);pos.push(X,level(X,Z)+.09,Z);uv.push((s+1)/2,run/width)}if(i)for(const e of [0,1]){const k=base+(i-1)*3+e;idx.push(k,k+1,k+3,k+1,k+4,k+3)}})};
 // Большой круг идёт по трассе саней: олени и Санта бегут по дорожке.
 const n=150;ribbon(Array.from({length:n+1},(_,i)=>road(i/n*ROAD)),4.4);
 for(const h of HOUSES){const list=[];for(let i=0;i<=5;i++){const [x,z,a]=turn(h.side,h.u,34.6+(h.d-3.1-34.6)*i/5);list.push([x,z,a])}ribbon(list,2.1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,bare(new T.MeshLambertMaterial({map:tile(),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));m.name='ginger-road';m.receiveShadow=true;m.raycast=()=>{};m.matrixAutoUpdate=false;town.add(m);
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
