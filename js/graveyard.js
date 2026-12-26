// Пустошь вокруг базы: подбитая техника, ящики, бочки, блоки, развалины и мины.
// Всё, что стоит с одной стороны, слито в одну модель: четыре вызова отрисовки на всю пустошь.
import {winter} from './winter.js';
import {THREE as T,scene,ground} from './core.js';
import {copyModel} from './replicas.js';
let seed=412;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const yard=new T.Group();yard.name='Graveyard';scene.add(yard);

// Высота песка: те же треугольники, что и у земли.
const terrain=ground.geometry,grid=terrain.attributes.position,{width,widthSegments:n}=terrain.parameters;
function height(x,z){
 const u=(x/width+.5)*n,v=(z/width+.5)*n,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*(n+1)+i;
 const p=grid.getY(k+1),q=grid.getY(k+n+1);
 return a+b<=1?grid.getY(k)*(1-a-b)+p*a+q*b:grid.getY(k+n+2)*(a+b-1)+p*(1-b)+q*(1-a);
}
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,9),colors=new Map();
const paint=c=>{if(!colors.has(c))colors.set(c,new T.MeshBasicMaterial({color:c}));return colors.get(c)};
const put=(g,geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(geo,paint(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);g.add(m);return m};
const box=(g,...a)=>put(g,cube,...a),tube=(g,...a)=>put(g,round,...a);
const wedge=(low,high,h,d)=>{const s=new T.BoxGeometry(low,h,d),p=s.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setX(i,Math.sign(p.getX(i))*high/2);s.computeVertexNormals();return s};
const beam=(g,c,a,b,r=.06)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),m=box(g,c,0,0,0,r,A.distanceTo(B),r);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())};
const dark=0x242324,ash=0x191817,iron=0x4b443c,rust=0x8a4b2b,olive=0x5c6344,wood=0x7a5c3b,concrete=0x9a958a,yellow=0xd9a62c;
const hullShape=wedge(5,3.9,.85,2.3),block=(()=>{const s=wedge(.95,.34,1.05,1);return s})();
const models={
 tank(g,kind=0){
  const c=[olive,0x3c3833,0x6d4a35][kind];
  put(g,hullShape,c,0,1,0,1,1,1);box(g,iron,0,.55,0,4.3,.4,1.9);
  for(const s of [-1,1]){
   box(g,dark,0,.5,s*1.4,4.5,.7,.5);box(g,kind===2&&s>0?rust:c,-.1,.98,s*1.42,4.9,.09,.72,0,0,kind===2&&s>0?.09:0);
   for(let i=0;i<6;i++)tube(g,i%2?iron:dark,-1.9+i*.76,.45,s*1.5,.36,.5,.36,Math.PI/2);
   for(let i=0;i<9;i++)box(g,iron,-2+i*.5,.87,s*1.4,.3,.06,.56);
  }
  if(kind===0){tube(g,c,.3,1.75,0,1.05,.62,.95);tube(g,iron,.1,2.12,.25,.33,.12,.33);tube(g,dark,2.25,1.62,.1,.11,3,.11,0,0,Math.PI/2-.1);tube(g,iron,3.6,1.48,.1,.17,.35,.17,0,0,Math.PI/2-.1)}
  else if(kind===1){for(const s of [-1,1])box(g,c,-.4,1.75,s*.98,3.1,.75,.12,s*-.08);box(g,c,-1.95,1.7,0,.12,.7,1.9);box(g,ash,-.4,1.44,0,3,.04,1.8);box(g,iron,.6,1.6,.2,.7,.3,.6,0,.4);tube(g,dark,2,1.75,0,.09,2,.09,0,0,Math.PI/2)}
  else{tube(g,ash,.3,1.46,0,.8,.05,.8);put(g,new T.TorusGeometry(.82,.09,4,14),iron,.3,1.49,0,1,1,1,Math.PI/2);box(g,rust,-1.4,1.52,.2,1,.05,1.3,.12,0,.2);tube(g,0x6d4a35,-.9,.35,2.9,1,.5,.9,.5,0,.3);tube(g,dark,.7,.3,3.2,.1,2.6,.1,0,.4,Math.PI/2)}
 },
 truck(g){
  box(g,iron,0,.8,0,6,.3,1.5);box(g,olive,2.3,1.75,0,1.5,1.6,2);box(g,dark,2.75,2.05,0,.7,.7,1.7);box(g,olive,3.4,1.35,0,1,.8,1.7);box(g,ash,3.92,1.3,0,.06,.5,1.3);
  box(g,olive,-1,1.3,0,4,.6,2.1);box(g,ash,-1,1.62,0,3.7,.04,1.85);
  for(let i=0;i<4;i++){const x=-2.8+i*1.2;for(const s of [-1,1])beam(g,iron,[x,1.5,s],[x,3,s*.92],.07);beam(g,iron,[x,3,-.92],[x,3,.92],.07)}
  box(g,0x6f6a4c,-2,2.6,.96,1.6,.8,.05,.1,0,.1);box(g,0x6f6a4c,-1.6,3.04,-.3,2.5,.05,1.1,.12);
  for(const x of [-2.6,-1.5,2.7])for(const s of [-1,1])tube(g,dark,x,.5,s*1.02,.52,.36,.52,Math.PI/2);
 },
 crates(g){
  const crate=(c,x,y,z,w,h,d,r)=>{const a=new T.Group();a.position.set(x,y,z);a.rotation.y=r;box(a,c,0,0,0,w,h,d);for(const s of [-1,1]){box(a,dark,s*w*.3,0,0,.07,h*1.04,d*1.04);box(a,0x83875f,0,s*h*.36,0,w*1.03,.07,d*1.03)}g.add(a)};
  crate(olive,0,.45,0,1.4,.9,1,.1);crate(0x4c5540,1.4,.4,.5,1,.8,1,-.4);crate(olive,.2,1.25,.05,1.1,.7,.85,.35);crate(0x6b6346,-.4,.3,1.4,1.3,.6,.8,.9);
 },
 barrels(g){
  [[0xa33a2a,0,0],[0x6c7275,.85,.25],[0x6c7275,.3,.95],[0xa33a2a,-.7,.7]].forEach(([c,x,z],i)=>{tube(g,c,x,.6,z,.38,1.2,.38);for(const y of [.25,.95])tube(g,iron,x,y,z,.41,.07,.41);box(g,yellow,x+.02,.62,z+.36,.28,.28,.06,0,.05,Math.PI/4)});
  tube(g,0x6c7275,1.7,.38,-.7,.38,1.2,.38,Math.PI/2,0,.6);
 },
 blocks(g){for(let i=0;i<3;i++){const a=new T.Group();a.position.set(-2.3+i*2.25,i===2?.4:.52,i===2?.35:0);a.rotation.set(i===2?.25:0,i===2?.35:0,0);put(a,block,i%2?0x8b877d:concrete,0,0,0,1,1,2.1,0,Math.PI/2,0);if(i!==1)for(let k=0;k<4;k++)for(const s of [-1,1])box(a,k%2?dark:yellow,-.75+k*.5,.02,s*.34,.26,.55,.04,s*-.28,0,.35);g.add(a)}},
 hedgehog(g){beam(g,rust,[-1,0,-.7],[.9,1.8,.7],.22);beam(g,iron,[1,0,-.6],[-.9,1.8,.6],.22);beam(g,rust,[-.1,0,1.1],[.1,1.8,-1],.22)},
 bags(g){for(let y=0;y<3;y++)for(let i=0;i<5-y;i++)put(g,round,i%2?0xa89468:0x96825a,-1.6+y*.4+i*.8,.18+y*.31,(i%2)*.06,.24,.78,.36,0,0,Math.PI/2)},
 house(g){
  const w=concrete,q=0x7f7a70;
  box(g,q,0,.1,0,6,.2,5);box(g,w,0,1.6,-2.4,6,3,.25);box(g,w,-2.9,1.6,0,.25,3,5);box(g,w,-1.9,1.6,2.4,2,3,.25);box(g,w,.6,.6,2.4,3,1,.25);box(g,w,2.9,1.2,-1.2,.25,2.2,2.6);box(g,q,2.9,.5,1.1,.25,.8,2);box(g,w,-.2,2.75,2.4,1.5,.7,.25);
  box(g,dark,-2.76,1.8,.2,.05,1.1,1.3);box(g,ash,-1.8,1.8,2.54,.9,1,.05);
  for(let i=0;i<7;i++)box(g,i%2?rust:0x6b625a,-2.7+i*.72,3.25+(i>4?-.25*(i-4):0),-.5,.66,.08,4.3-(i%3)*.7,.05,0,i>4?-.35:0);
  for(let i=0;i<9;i++)box(g,i%2?q:w,1.4+rand()*2.4,.25,1.2+rand()*2.6,.3+rand()*.5,.25+rand()*.3,.3+rand()*.4,rand(),rand()*3,rand());
 },
 tower(g){
  const h=6.4;for(const x of [-1,1])for(const z of [-1,1]){beam(g,wood,[x*1.35,0,z*1.35],[x*.95,h,z*.95],.2);beam(g,wood,[x*.95,h,z*.95],[x*.95,h+1.9,z*.95],.14)}
  for(let k=0;k<3;k++){const y=k*2.1+.1,t=y+2,a=1.35-.4*y/h,b=1.35-.4*t/h;for(const s of [-1,1]){beam(g,0x5e472f,[-a,y,s*a],[b,t,s*b],.1);beam(g,0x5e472f,[s*a,y,a],[s*b,t,-b],.1);beam(g,wood,[-b,t,s*b],[b,t,s*b],.12);beam(g,wood,[s*b,t,-b],[s*b,t,b],.12)}}
  box(g,wood,0,h,0,2.7,.14,2.7);for(const s of [-1,1]){box(g,0x5e472f,0,h+.8,s*1.2,2.5,.09,.06);box(g,0x5e472f,s*1.2,h+.8,0,.06,.09,2.5)}
  box(g,0x7d7064,-.5,h+2.05,0,1.5,.08,2.9,0,0,.32);box(g,rust,.6,h+1.9,.2,1.2,.08,2.5,.08,0,-.5);
 },
 mesh(g){
  for(const x of [-2.6,0,2.6])box(g,iron,x,1.1,x?0:.12,.12,2.2,.12,0,0,x?0:.08);
  for(const y of [.3,2])box(g,iron,0,y,0,5.2,.05,.05);
  for(let i=0;i<15;i++){const x=-2.5+i*.36;if(i>8&&i<12)continue;beam(g,0x7b8080,[x,.3,0],[Math.min(2.6,x+.75),2,0],.025);beam(g,0x7b8080,[Math.min(2.6,x+.75),.3,0],[x,2,0],.025)}
 },
 spool(g){for(const y of [.1,1.3])tube(g,wood,0,y,0,1,.14,1);tube(g,dark,0,.7,0,.68,1.1,.68);tube(g,ash,0,1.38,0,.2,.03,.2)},
 tires(g){for(const [x,y,z] of [[0,.16,0],[.05,.46,.04],[-.03,.76,0],[1.1,.16,.3],[1.05,.46,.25]])put(g,new T.TorusGeometry(.42,.17,6,12),dark,x,y,z,1,1,1,Math.PI/2)},
 grass(g){for(let i=0;i<13;i++){const a=i*2.4,r=.15+.4*rand(),h=.6+rand()*.7;put(g,new T.ConeGeometry(.06,1,3),i%3?0x9a9a4c:0xb8a552,r*Math.cos(a),h*.45,r*Math.sin(a),1,h,1,.35*Math.sin(a),0,-.35*Math.cos(a))}},
 rocks(g){for(let i=0;i<5;i++)put(g,new T.DodecahedronGeometry(1),i%2?0x8d7d68:0x7c6f60,rand()*2-1,.15,rand()*1.6-.8,.25+rand()*.4,.2+rand()*.35,.25+rand()*.35,rand(),rand()*3,0)},
 crater(g){tube(g,0x4c3423,0,.05,0,1.9,.02,1.6);tube(g,0x2d1f16,0,.07,0,1.1,.02,.95);for(let i=0;i<8;i++){const a=i*.8;put(g,new T.DodecahedronGeometry(1),0x7a5638,1.75*Math.cos(a),.08,1.5*Math.sin(a),.35,.16,.3)}},
 mine(g){tube(g,0x3a3d33,0,.08,0,.36,.15,.36);tube(g,0x26282a,0,.18,0,.24,.07,.24);tube(g,0x9a3527,0,.23,0,.11,.04,.11)},
};
const cache=new Map();
function model(name){
 if(!cache.has(name)){const g=new T.Group(),[id,kind]=name.split(':');models[id](g,+kind||0);cache.set(name,copyModel(g).children[0].geometry)}
 return cache.get(name);
}
// u — вдоль стороны базы, d — от центра базы, r — поворот, размер.
const sides=[
 [['tank:0',-20,37,.5],['house',-6,43,.1],['crates',-1,36.5,.3],['mesh',9,36,.05],['tank:2',19,41,2.5],['crater',13,45,0,1.3],['barrels',25,35.5,.4],['blocks',-28,35.2,.1],['grass',-12,36,0,1.3],['grass',4,40,0,1.4],['rocks',28,42,0,1.3],['tires',-14,46,.7],['bags',3,34.6,0]],
 [['truck',-18,39,.3],['tower',-4,39,.2,1.05],['crates',2,37,1.2],['blocks',12,35.4,-.05],['tank:1',21,40,-.5],['hedgehog',29,36,.4],['spool',-25,35.5,0],['grass',-9,35.4,0,1.4],['grass',26,44,0,1.5],['rocks',7,43,0,1.4],['crater',-28,44,0,1.1],['mesh',-14,46,.3]],
 [['tank:2',-23,40,-.4],['bags',-13,35,.1],['hedgehog',-7,36,0],['hedgehog',-3.4,37,.9],['truck',9,40,2.8],['barrels',17,36,1.7],['crates',21,38,.2],['blocks',27,35.4,.15],['grass',2,35.6,0,1.2],['grass',-29,36,0,1.4],['tank:0',0,47,1.9],['crater',18,45,0,1.4],['tires',-18,45,0]],
 [['tank:1',-14,38,.2],['blocks',-24,35.4,0],['mesh',-3,35.6,-.04],['crates',4,38,.8],['tank:0',14,41,-2.6],['barrels',6,35.3,0],['spool',22,36,0],['hedgehog',28,37,.3],['house',-28,45,-.4,.85],['grass',10,35.8,0,1.4],['grass',-19,43,0,1.4],['rocks',1,45,0,1.5],['bags',19,35,-.1]],
];
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide});
let mines=0;
sides.forEach((list,side)=>{
 // Зимой вместо подбитой техники стоит пряничный городок (js/winter-town.js).
 if(winter)return;
 const parts=[...list];
 // Зимой мины под снегом: по этой полосе бегают олени и едет Санта.
 if(!winter)
 for(let i=0;i<6;i++){parts.push(['mine',-27+i*10.5+rand()*4,32.2+rand()*1.6,0]);mines++}
 const turn=side*Math.PI/2,s=Math.round(Math.sin(turn)),c=Math.round(Math.cos(turn)),pose=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3(),rgb=new T.Color(),turned=new T.Matrix3();
 const total=parts.reduce((a,[id])=>a+model(id).attributes.position.count,0);
 const position=new Float32Array(total*3),normal=new Float32Array(total*3),color=new Float32Array(total*3);let at=0;
 for(const [id,u,d,r,size=1] of parts){
  const g=model(id),x=c*u+s*d,z=c*d-s*u,flat=id==='mine'||id==='crater';
  pose.position.set(x,height(x,z)-(flat?.02:.1),z);
  const slope=new T.Vector3(height(x-1,z)-height(x+1,z),2,height(x,z-1)-height(x,z+1)).normalize();
  pose.quaternion.setFromUnitVectors(up,id==='tower'||id==='house'?up:slope);pose.rotateY(turn+r);pose.scale.setScalar(size);pose.updateMatrix();turned.getNormalMatrix(pose.matrix);
  const tint=.88+rand()*.2,a=g.attributes;
  for(let i=0;i<a.position.count;i++,at+=3){
   v.fromBufferAttribute(a.position,i);const low=Math.min(1,.62+v.y*.3);
   v.applyMatrix4(pose.matrix).toArray(position,at);v.fromBufferAttribute(a.normal,i).applyMatrix3(turned).normalize().toArray(normal,at);
   // Низ темнее, пятна копоти и ржавчины неровные.
   rgb.fromBufferAttribute(a.color,i).multiplyScalar(tint*low*(.9+.16*rand())).toArray(color,at);
  }
 }
 const geo=new T.BufferGeometry();
 for(const [k,arr] of Object.entries({position,normal,color}))geo.setAttribute(k,new T.BufferAttribute(arr,3));
 const mesh=new T.Mesh(geo,material);mesh.name='waste'+side;mesh.matrixAutoUpdate=false;yard.add(mesh);
});
yard.userData={mines,wrecks:sides.flat().filter(([id])=>/^(tank|truck)/.test(id)).length,kinds:new Set(sides.flat().map(([id])=>id)).size};
