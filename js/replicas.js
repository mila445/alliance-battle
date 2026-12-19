import {THREE,updaters} from './core.js';
// One coloured mesh per static group. Copies share vertex buffers.
const flat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide});
const baked=new WeakMap();
export function copyModel(holder){
 if(!baked.has(holder)){
  holder.updateWorldMatrix(true,true);
  const inv=holder.matrixWorld.clone().invert(),parts=[];
  let count=0;
  holder.traverseVisible(m=>{
   if(!m.isMesh||m.isInstancedMesh||!m.geometry.attributes.position||!m.material.color||m.material.opacity<.5)return;
   const g=m.geometry;
   count+=g.index?.count??g.attributes.position.count;
   parts.push([g,inv.clone().multiply(m.matrixWorld),m.material.color]);
  });
  if(!count)return holder.clone();
  const pos=new Float32Array(3*count),col=new Float32Array(3*count),norm=new Float32Array(3*count);
  const v=new THREE.Vector3(),c=new THREE.Color();
  let at=0;
  for(const [g,m,tint] of parts){
   const a=g.attributes,normal=new THREE.Matrix3().getNormalMatrix(m);
   for(let j=0;j<(g.index?.count??a.position.count);j++){
    const i=g.index?g.index.getX(j):j;
    v.fromBufferAttribute(a.position,i).applyMatrix4(m).toArray(pos,at);
    if(a.normal)v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(norm,at);
    (a.color?c.fromBufferAttribute(a.color,i).multiply(tint):tint).toArray(col,at);at+=3;
   }
  }
  const geo=new THREE.BufferGeometry();
  for(const [key,arr] of Object.entries({position:pos,color:col,normal:norm}))geo.setAttribute(key,new THREE.BufferAttribute(arr,3));
  baked.set(holder,geo);
 }
 const out=new THREE.Group();out.scale.copy(holder.scale);
 out.add(new THREE.Mesh(baked.get(holder),flat));return out;
}
function part(g,x,y,z,w,h,d,color,angle=0){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
 m.position.set(x,y,z);m.rotation.y=angle;g.add(m);return m;
}
function aircraft(i){
 const g=new THREE.Group(),paint=i?0x79939d:0xbfb79c;
 const box=(...args)=>part(g,...args);
 box(0,0,0,.22,.19,1.48,paint);
 box(0,.12,-.27,.15,.14,.46,0x1c3e50);
 box(0,0,-.83,.13,.11,.3,paint);
 box(0,0,.75,.18,.16,.18,0x2d343c);
 for(const j of [-1,1]){
  box(j*.31,0,.08,.69,.08,i?.33:.49,paint,-j*(i?.32:.61));
  box(j*.16,.04,.61,.34,.07,.19,paint,-j*.3);
  box(j*.54,.04,.22,.08,.06,.23,i?0xffb445:0x963d32);
  if(i)box(j*.14,.18,.56,.05,.32,.25,paint).rotation.z=-j*.3;
 }
 if(!i)box(0,.21,.59,.065,.37,.3,paint);
 return copyModel(g);
}
export function detail(g,kind){
 const root=new THREE.Group(),offset=Math.random()*9;
 if(kind==='airfield'){
  for(const x of [-1,1])for(let z=-2;z<=2;z++)part(g,x,.36,z,.075,.045,.5,0xebe4d4);
  for(let i=0;i<2;i++){
   const jet=aircraft(i);jet.position.set(i?1.51:-1.51,.54,.8);root.add(jet);
   if(i)updaters.push(t=>{
    if(!root.visible)return;
    const p=Math.max(0,Math.sin((t+offset)*.4))**2;
    jet.position.set(1.51*(1-p),.54,.8-1.9*p);jet.rotation.y=.55*Math.sin(Math.PI*p);
   });
  }
 }
 if(kind==='range'){
  for(const j of [-1,1]){
   part(g,j*2.19,.65,0,.08,.09,4.2,0x494a42);
   for(let z=-2;z<=2;z++)part(g,j*2.19,.61,z,.09,.74,.09,0x635643);
  }
  part(g,-1.87,1.12,-1.92,.42,1.5,.42,0x4b554b);
  part(g,-1.87,1.96,-1.92,.72,.45,.72,0x446071);
  part(g,-1.87,2.24,-1.92,.88,.11,.88,0x918566);
  for(const [i,x] of [-1.4,0,1.4].entries()){
   for(const j of [-1,1])part(g,x+j*.45,.55,1.43,.23,.37,1.16,0x303330);
   part(g,x,.78,1.43,.78,.33,1.1,0x626b46);
   part(g,x,1.05,1.4,.59,.31,.64,0x898866);
   part(g,x,1.13,.73,.11,.11,1.1,0x313b36);
   const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.23),new THREE.MeshBasicMaterial({color:0xffdd70}));
   const smoke=new THREE.Mesh(new THREE.IcosahedronGeometry(.22),new THREE.MeshBasicMaterial({color:0xb2b4a6,transparent:true,depthWrite:false}));
   root.add(flash,smoke);flash.position.set(x,1.13,.09);
   updaters.push(t=>{
    const dt=(t+offset+2*i)%6;
    flash.visible=dt<.12;smoke.visible=dt<1;
    if(smoke.visible){smoke.position.set(x+.2*dt,1.13+dt,.07-dt*.3);smoke.material.opacity=.46*(1-dt);smoke.scale.setScalar(.55+dt)}
   });
  }
 }
 root.add(copyModel(g));return root;
}
