// One instanced draw per moving part, independent of the number of marches.
import {THREE as T,scene} from './core.js';
import {CONFIG as C} from './map-config.js';
const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),ball=new T.IcosahedronGeometry(1);
const green=0x66704b,dark=0x242926,steel=0x85867a,black=0x151816,glass=0x315465,light=0xffdf92;
const kit=new Map();
function shape(name,build){
 if(kit.has(name))return kit.get(name);
 const v=[],n=[],c=[],o=new T.Object3D(),p=new T.Vector3(),normal=new T.Matrix3();
 function add(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const tint=color?.isColor?color:new T.Color(color);
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
  const matrix=o.matrix;normal.getNormalMatrix(matrix);
  for(let i=0;i<(geo.index?.count??geo.attributes.position.count);i++){
   const j=geo.index?geo.index.getX(i):i;
   p.fromBufferAttribute(geo.attributes.position,j).applyMatrix4(matrix);v.push(p.x,p.y,p.z);
   p.fromBufferAttribute(geo.attributes.normal,j).applyMatrix3(normal).normalize();n.push(p.x,p.y,p.z);
   c.push(tint.r,tint.g,tint.b);
  }
 }
 build(add);
 const g=new T.BufferGeometry();
 for(const [k,a] of [['position',v],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
 g.name=name;kit.set(name,g);return g;
}
function truck(low){
 return shape('truck'+low,a=>{
  a(box,dark,0,.38,0,1.05,.2,2.4);
  a(box,green,0,.7,-.12,1.22,.56,2.06);
  a(box,green,0,.66,1,1.2,.37,.73,.17);
  a(box,green,0,1.04,-.18,1.03,.37,1.68);
  a(box,dark,0,.49,1.37,1.43,.14,.13);
  a(box,glass,0,1.08,.68,.94,.28,.08,-.29);
  a(box,dark,0,.76,1.344,.68,.24,.05);
  a(tube,green,0,1.33,-.48,.37,.18,.37);
  a(box,dark,0,1.42,.21,.09,.09,1.15);
  for(const side of [-1,1]){
   a(box,black,side*.59,.64,0,.28,.13,2.52);
   a(box,light,side*.46,.75,1.36,.19,.14,.08);
   a(box,glass,side*.522,1.08,.32,.04,.23,.48);
   if(low)continue;
   a(box,steel,side*.65,.48,.06,.18,.07,.7);
   a(box,green,side*.62,.85,-.37,.06,.36,1.12);
   a(box,0xb1371c,side*.46,.72,-1.161,.21,.12,.04);
   a(box,dark,side*.63,1.12,.62,.23,.09,.14);
   for(let i=0;i<5;i++)a(ball,steel,side*.659,.9,-.84+i*.23,.025,.025,.025);
  }
  if(low)return;
  const tan=0xc9ac76;
  for(const s of [-1,1]){
   for(const z of [-.86,0,.86]){
    a(box,black,.679*s,.691,z,.36,.136,.71);
    a(box,tan,.685*s,.722,z,.366,.115,.238);
   }
   a(box,green,s*.638,.977,.011,.085,.489,.59);
   a(box,dark,s*.693,.987,.18,.023,.052,.129);
   a(box,0x3ae2ed,s*.684,.978,.503,.022,.078,.497,.24);
   a(box,tan,s*.482,.794,1.29,.311,.205,.132);
   for(let j=0;j<4;j++)a(box,dark,s*.679,1.007,-.921+j*.073,.04,.199,.032);
  }
  a(box,dark,0,1.314,-.91,1.044,.097,.507);
  for(const s of [-1,1]){
   a(box,green,s*.229,1.443,-.946,.421,.213,.358);
   a(box,tan,s*.229,1.448,-.946,.079,.22,.373);
  }
  for(let i=-3;i<=3;i++)a(box,steel,i*.086,.76,1.377,.024,.2,.02);
  a(box,green,0,1.08,.73,.07,.31,.06,-.29);
  a(box,green,0,1.25,-.15,1.18,.09,1.8);
  a(tube,dark,0,1.45,-.48,.33,.06,.33);
  a(tube,steel,-.49,1.76,-.92,.017,1.03,.017,-.1);
  a(tube,dark,0,.86,-1.23,.34,.18,.34,Math.PI/2);
  a(tube,steel,0,.86,-1.34,.16,.07,.16,Math.PI/2);
  for(let i=0;i<4;i++)a(box,dark,0,.91,.87+i*.075,.55,.04,.034,.17);
 });
}
function tire(low){
 return shape('wheel'+low,a=>{
  a(tube,black,0,0,0,.31,.28,.31,0,0,Math.PI/2);
  for(const s of [-1,1])a(tube,steel,s*.14,0,0,.165,.04,.165,0,0,Math.PI/2);
  if(!low)for(let i=0;i<14;i++){
   const r=i*Math.PI/7;
   a(box,dark,0,.304*Math.cos(r),.304*Math.sin(r),.295,.05,.078,r);
  }
 });
}
const soldier=(detail=false)=>shape(detail?'infantry':'soldier',a=>{
 for(const i of [-1,1]){
  a(box,dark,i*.097,.18,i*.06,.14,.38,.17,.17*i);
  a(box,green,i*.206,.54,.06,.105,.3,.126,-.34);
 }
 a(box,green,0,.52,0,.34,.39,.23);
 a(box,dark,0,.54,-.15,.29,.32,.15);
 a(ball,0xbf8960,0,.8,0,.14,.16,.14);
 a(tube,green,0,.91,0,.18,.14,.18);
 a(box,black,.16,.6,.27,.075,.075,.62);
 if(detail){
  a(box,glass,0,.836,.115,.235,.084,.078);
  a(box,dark,0,.94,.12,.32,.044,.14);
  a(box,steel,.16,.64,.57,.05,.05,.25);
  for(const i of [-1,1]){
   a(box,dark,i*.097,.056,i*.06+.027,.16,.11,.24);
   a(box,green,i*.09,.51,.142,.12,.16,.07);
  }
 }
});
const armor=()=>shape('armor',a=>{
 a(box,green,0,.25,0,1,.34,1.5);a(tube,green,0,.51,0,.37,.29,.37);
 a(box,dark,0,.58,.68,.1,.1,1.16);
 for(const i of [-1,1])a(box,black,.48*i,.2,0,.21,.35,1.6);
});
function drone(){
 const source=scene.userData.mapDrone;
 if(!source)return shape('simple',a=>a(box,steel,0,0,0,1,.35,1));
 // Bake the existing base drone once in local coordinates, including its GLB transforms.
 return shape('drone'+source.children[0]?.id,a=>{
  source.updateWorldMatrix(true,true);
  const inv=source.matrixWorld.clone().invert();
  source.traverse(o=>{
   if(!o.isMesh||!o.geometry.attributes.normal)return;
   const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
   a(g,o.material.color||steel,0,0,0,1,1,1);g.dispose();
  });
 });
}
export function mapUnits(world){
 const pools=new Map(),body=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4();
 const matte=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.61});
 const flat=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false});
 const dust=new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false});
 const tint=new T.Color();
 function put(g,mat,x,y,z,w=1,h=w,d=w,rx=0,ry=0,rz=0,color=0xffffff){
  const key=g.id+'-'+mat.id;
  let m=pools.get(key);
  if(!m||m.count===m.instanceMatrix.count){
   const next=new T.InstancedMesh(g,mat,m?m.count*2:16);next.frustumCulled=false;next.count=m?.count||0;
   if(m){next.instanceMatrix.array.set(m.instanceMatrix.array);next.setColorAt(0,tint);next.instanceColor.array.set(m.instanceColor.array);m.removeFromParent();m.dispose()}
   world.add(next);pools.set(key,next);m=next;
  }
  part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(rx,ry,rz);part.updateMatrix();
  if(g.name)m.name=g.name;
  m.setMatrixAt(m.count,matrix.multiplyMatrices(body.matrix,part.matrix));m.setColorAt(m.count++,tint.setHex(color));
 }
 let particles=0;
 function puff(...args){if(particles++<C.particles)put(ball,dust,...args)}
 function pose(x,y,z,dir,scale){
  body.position.set(x,y,z);body.rotation.set(0,dir,0);body.scale.setScalar(scale);body.updateMatrix();
 }
 function update(list,posts,roster,t,mode,x,z,range){
  particles=0;for(const m of pools.values())m.count=0;
  const low=mode==='low',high=mode==='high',mat=high?matte:flat;
  for(const p of posts){
   if(!p.strength||Math.hypot(p.x-x,p.y-z)>range)continue;
   pose(p.x,p.top,p.y,0,1);
   const count=low?1:Math.min(4,p.strength);
   for(let i=0;i<count;i++)put(soldier(high),mat,(i-(count-1)/2)*.75,.32,3.37,1,1,1,0,i*.25-.35);
   if(p.guard&&Object.keys(p.guard).some(id=>roster.find(u=>u.id===id)?.kind==='vehicles'))put(armor(),mat,3.1,.32,3.14,.7);
  }
  for(const q of list){
   if(Math.hypot(q.x-x,q.y-z)>range)continue;
   const dir=q.dir;
   pose(q.x,q.top,q.y,dir,q.scale);
   if(q.m.scout){
    put(drone(),mat,0,2.9+.09*Math.sin(t*2),0,.86);
    put(ball,dust,0,.07,0,1.17,.025,.78,0,0,0,0x48321f);
    for(const i of [-1,1]){
     for(const j of [-1,1])put(box,glow,i*.77,3.14,j*.77,.95,.04,.1,0,t*34*i,0,0xcee6ed);
     if(!low)put(box,dust,i*.72,2.88,-1.64,.045,.04,1.8,0,0,0,0xc6f1ff);
    }
    put(ball,glow,0,3.18,-.6,.09+.04*Math.sin(t*5),.1,.1,0,0,0,0xff5738);
   }else{
    put(truck(low),mat,0,.06+.032*Math.sin(11*t),0,1,1,1,.026*Math.sin(t*6),0,.018*Math.cos(t*5));
    for(const i of [-1,1]){
     for(const n of [-.86,0,.86])put(tire(low),mat,i*.65,.33,n,1,1,1,t*6);
     put(ball,glow,i*.45,.8,1.45,.13,.095,.14,0,0,0,0xffec98);
     if(high)put(ball,dust,i*.45,.37,2.11,.32,.04,.98,0,0,0,0xffdf98);
     if(!low)for(let j=0;j<6;j++){
      const f=(t*1.32+j/6)%1;
      puff(i*(.61+f*.45),.2+f*.46,-1.2-f*2,.32*(1-f),.39*(1-f),.55*(1-f),0,0,0,j?0xe8c08c:0x696862);
     }
    }
    if(!low){
     const units=Object.entries(q.m.army||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
     units.forEach(([id,n],j)=>{
      const u=roster.find(u=>u.id===id);
      const model=u?.kind==='vehicles'?armor():u?.kind==='air'?drone():soldier(high);
      put(model,mat,j%2?1.23:-1.23,u?.kind==='air'?2.5:.1+.07*Math.abs(Math.sin(t*8+j)),-1.5-1.65*Math.floor(j/2),.88);
     });
    }
   }
  }
  for(const m of pools.values()){
   m.visible=!!m.count;m.castShadow=high&&(m.material===matte);
   if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
 }
 return {update,dispose(){for(const m of pools.values()){m.removeFromParent();m.dispose()}for(const mat of [matte,flat,glow,dust])mat.dispose()}};
}
