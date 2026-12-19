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
// All dimensions in metres. Keep each compound within a 5×5 pad.
const charcoal=0x263034,steel=0x566268,concrete=0x93918a,brass=0xe3ad49,cream=0xefe3bd,glass=0x609db5;
const materials=new Map(),cube=new THREE.BoxGeometry(),tubes=new Map();
const mesh=(g,geometry,c,x,y,z,w,h,d)=>{
 if(!materials.has(c))materials.set(c,new THREE.MeshBasicMaterial({color:c}));
 const m=new THREE.Mesh(geometry,materials.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;
};
const box=(g,x,y,z,w,h,d,c,angle=0)=>{
 const m=mesh(g,cube,c,x,y,z,w,h,d);m.rotation.y=angle;return m;
};
function tube(g,x,y,z,r,h,c,n=12,taper=1){
 const key=n+'-'+taper;
 if(!tubes.has(key))tubes.set(key,new THREE.CylinderGeometry(taper,1,1,n));
 return mesh(g,tubes.get(key),c,x,y,z,r,h,r);
}
function tower(g,x,z){
 const p=(y,w,h,c)=>box(g,x,y,z,w,h,w,c);
 p(.43,.78,.22,charcoal);p(1.09,.55,1.18,concrete);p(1.56,.66,.18,brass);
 p(1.72,.94,.13,charcoal);p(1.96,.81,.42,glass);
 for(const i of [-1,1])for(const j of [-1,1])box(g,x+i*.395,1.97,z+j*.395,.06,.45,.06,charcoal);
 p(2.2,1,.11,steel);p(2.28,.78,.06,cream);
 tube(g,x+.2,2.57,z,.022,.6,charcoal);tube(g,x+.2,2.89,z,.052,.08,0xff4025);
 box(g,x,1,z+.28,.25,.85,.04,steel);
 for(let i=0;i<6;i++)box(g,x-.3,.64+i*.156,z,.06,.03,.32,charcoal);
}
function range(g,root){
 box(g,0,.245,0,4.77,.14,4.77,0x927c5d);
 for(const x of [-1.91,-.1,1.91])box(g,x,.322,.45,.048,.012,3.6,cream);
 for(const i of [-1,1]){
  for(let j=-2;j<=2;j++){
   box(g,i*2.3,.63,j,.075,.66,.075,steel);
   box(g,j,.57,i*2.3,.075,.54,.075,steel);
  }
  for(const h of [.48,.71]){
   box(g,i*2.3,h,0,.045,.055,4.6,charcoal);
   box(g,0,h,i*2.3,4.6,.055,.045,steel);
  }
 }
 tower(g,-1.76,-1.75);
 for(let j=0;j<14;j++)box(g,-.96+j*.225,.45,-2.03,.2,.26,.27,j%2?brass:charcoal);
 for(const [i,x] of [-.72,1.07].entries()){
  const camo=i?0x596445:0xac874f;
  box(g,x,.73,-1.65,.11,.9,.11,steel);
  for(let k=0;k<4;k++)tube(g,x,1.18,-1.65+k*.037,.48-.121*k,.042,k%2?0xb53122:cream,20).rotation.x=Math.PI/2;
  const z=1.1;
  for(const side of [-1,1]){
   const a=x+side*.52;
   box(g,a,.56,z,.30,.43,1.75,charcoal);
   for(let l=0;l<6;l++){
    const wheel=tube(g,a+side*.16,.54,z-.68+l*.27,.126,.05,steel,10);wheel.rotation.z=Math.PI/2;
    box(g,a,.773,z-.71+l*.28,.33,.055,.19,0x464235);
   }
   box(g,a,.83,z,.36,.10,1.88,camo);
   box(g,a,.9,z-.79,.14,.1,.11,cream);
   box(g,a,.9,z+.79,.14,.1,.11,0xa33a29);
   box(g,a,.327,-.49,.31,.014,1.22,0x73604a);
  }
  box(g,x,.77,z,.99,.52,1.57,camo);
  box(g,x,.81,z-.73,.99,.38,.32,camo).rotation.x=-.46;
  for(let l=0;l<4;l++)box(g,x,1.04,z+.52+l*.07,.69,.025,.039,charcoal);
  tube(g,x,1.17,z-.08,.56,.4,camo,8,.77);
  tube(g,x-.16,1.396,z-.05,.18,.08,steel);
  box(g,x+.22,1.41,z-.19,.19,.11,.21,charcoal);
  tube(g,x-.32,1.59,z+.11,.015,.53,charcoal,6);
  tube(g,x,1.2,z-.94,.074,1.26,charcoal).rotation.x=Math.PI/2;
  tube(g,x,1.2,z-.61,.125,.42,camo).rotation.x=Math.PI/2;
  tube(g,x,1.2,z-1.54,.105,.23,steel).rotation.x=Math.PI/2;
  const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.22),new THREE.MeshBasicMaterial({color:0xffce69}));
  const smoke=new THREE.Mesh(new THREE.IcosahedronGeometry(.23),new THREE.MeshBasicMaterial({color:0xc9bea9,transparent:true,depthWrite:false}));
  root.add(flash,smoke);flash.position.set(x,1.2,-.71);
  updaters.push(t=>{
   const f=(t+root.id*.33+3*i)%6;
   flash.visible=f<.12;smoke.visible=f<1.1;
   if(smoke.visible){smoke.position.set(x+.23*f,1.2+.61*f,-.71-.32*f);smoke.scale.setScalar(.4+f);smoke.material.opacity=.48*(1-f/1.1)}
  });
 }
}
function field(g,root){
 box(g,0,.245,0,4.77,.14,4.77,concrete);
 box(g,.05,.32,0,1.11,.04,4.7,charcoal);
 for(const side of [-1,1]){
  box(g,.05+side*.49,.35,0,.038,.015,4.55,cream);
  for(let i=-4;i<=4;i++){
   box(g,.05+side*.57,.39,i*.51,.061,.073,.076,Math.abs(i)===4?0xff6436:0xc6f7ff);
   if(side>0)box(g,.05,.35,i*.49,.061,.015,.27,cream);
  }
 }
 tower(g,-1.7,-1.65);
 box(g,1.56,.69,-1.65,1.47,.75,1.18,steel);
 box(g,1.56,.65,-1.04,1.19,.66,.04,charcoal);
 for(let i=0;i<4;i++)box(g,1.56,.9+i*.065,-1.014,1.18,.045,.05,concrete);
 for(const i of [-1,1])box(g,1.56+i*.377,1.16,-1.65,.84,.11,1.4,0x687f86).rotation.z=-i*.32;
 for(let i=0;i<3;i++){
  const x=i===2?-1.48:1.5,z=i===0?-.08:1.53;
  const paint=[0x788791,0xd2bd91,0xa4b7be][i];
  tube(g,x,.52,z,.135,1.12,paint,8,.66).rotation.x=-Math.PI/2;
  tube(g,x,.52,z-.64,.10,.27,paint,8,.02).rotation.x=-Math.PI/2;
  box(g,x,.63,z-.25,.13,.095,.31,0x23495e);
  for(const j of [-1,1]){
   box(g,x+j*.291,.52,z+.04,.72,.068,i===1?.25:.338,paint,-j*(.25+i*.19));
   box(g,x+j*.16,.55,z+.48,.32,.05,.18,paint,-j*.29);
   box(g,x+j*.51,.56,z+.16,.065,.044,.18,i?brass:0xc54933);
   if(i!==1||j===1)box(g,x+(i===1?0:j*.1),.676,z+.45,.044,.32,.21,steel).rotation.z=i===1?0:-j*.26;
  }
 }
 const x=-1.5,z=.03;
 tube(g,x,.34,z,.79,.042,brass,32);tube(g,x,.372,z,.71,.026,steel,32);
 for(const i of [-1,1])box(g,x+i*.214,.394,z,.088,.012,.75,cream);
 box(g,x,.394,z,.446,.012,.082,cream);
 const heli=new THREE.Group();
 tube(heli,0,.23,0,.21,.68,0x4b573c,10,.75).rotation.x=Math.PI/2;
 box(heli,0,.28,.28,.32,.21,.19,0x2e5260);
 box(heli,0,.25,-.44,.095,.106,.59,0x566446);
 box(heli,0,.35,-.69,.044,.29,.14,brass);
 for(const i of [-1,1]){
  box(heli,i*.171,.031,0,.033,.043,.56,charcoal);
  box(heli,i*.171,.116,0,.033,.16,.055,steel);
 }
 tube(heli,0,.46,0,.037,.21,charcoal);
 const cabin=copyModel(heli),blades=new THREE.Group();
 box(blades,0,0,0,1.51,.023,.082,charcoal);box(blades,0,0,0,.082,.023,1.51,charcoal);
 const rotor=copyModel(blades);rotor.position.y=.58;cabin.add(rotor);root.add(cabin);
 cabin.position.set(x,.41,z);
 updaters.push(t=>{
  const p=(t+root.id*.41)%18,up=Math.max(0,Math.min(1,(p-3)/3,(13-p)/3));
  cabin.position.y=.41+up*up*(3-2*up)*1.67;
  rotor.rotation.y=t*12;
 });
}
export function facility(kind){
 const g=new THREE.Group(),root=new THREE.Group();
 if(kind==='range')range(g,root);else if(kind==='airfield')field(g,root);
 root.add(copyModel(g));return root;
}
