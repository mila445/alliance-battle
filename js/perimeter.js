// The four sockets follow the buildable square. Only constructed turrets occupy them.
import {THREE as T,scene} from './core.js';
import {CONFIG as C} from './map-config.js';
const material=new T.MeshStandardMaterial({roughness:.57,metalness:.36,flatShading:true});
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16);
const perimeter=new T.Group();perimeter.name='perimeter-turrets';scene.add(perimeter);
let signature;
export function syncTurrets(s){
 const active=(s.turrets||[]).filter(t=>t.l>0);
 const edge=(s.radius+.5)*5+C.socketOffset;
 const key=[edge,...active.map(t=>t.slot+'/'+t.l)].join(',');
 if(signature===key)return;
 signature=key;
 for(const mesh of [...perimeter.children]){mesh.dispose();perimeter.remove(mesh)}
 perimeter.userData.count=active.length;
 if(!active.length)return;
 const parts=new Map([[cube,[]],[round,[]]]),o=new T.Object3D(),root=new T.Object3D();
 for(const {slot,l} of active){
  const x=slot%2?edge:-edge,z=slot<2?-edge:edge;
  root.position.set(x,0,z);root.rotation.y=Math.atan2(x,z);root.updateMatrix();
  const add=(shape,color,x,y,z,w,h,d,rx=0)=>{
   o.position.set(x,y,z);o.rotation.set(rx,0,0);o.scale.set(w,h,d);o.updateMatrix();
   parts.get(shape).push([new T.Matrix4().multiplyMatrices(root.matrix,o.matrix),new T.Color(color)]);
  };
  const graphite=0x292f30,steel=0x727d78,olive=0x696b45,sand=0xada28a;
  add(round,sand,0,.29,0,3.67,.89,3.67);
  add(round,graphite,0,.83,0,3.27,.28,3.27);
  add(round,olive,0,1.17,0,2.78,.54,2.78);
  add(round,steel,0,1.51,0,2.51,.19,2.51);
  add(cube,olive,0,1.99,0,2.14,.91,1.85);
  add(round,graphite,0,2.47,-.35,.99,.12,.99);
  add(round,olive,0,2.55,-.35,.83,.11,.83);
  for(const side of [-1,1]){
   add(cube,steel,side*1.04,2.02,0,.27,.75,1.49);
   add(cube,graphite,side*.73,2.09,.97,.39,.39,.17);
   add(cube,side>0?0xf6b83e:0x5ccfe7,side*.73,2.09,1.06,.24,.23,.05);
   for(let j=-2;j<=2;j++)add(cube,graphite,side*1.18,2,j*.24,.05,.46,.11,.24);
  }
  for(const dx of l>=C.twinLevel?[-.25,.25]:[0]){
   const barrel=(color,d,len,r)=>add(round,color,dx,2.04+d*.16,.78+d,r,len,r,Math.PI/2-.16);
   barrel(graphite,.37,.9,.46);barrel(steel,1.48,1.71,.23);
   barrel(graphite,2.35,.35,.32);barrel(0x0b1012,2.53,.06,.19);
  }
  add(round,graphite,.8,2.95,-.71,.05,1.26,.05);
  add(round,0xff5936,.8,3.59,-.71,.1,.12,.1);
 }
 for(const [geometry,list] of parts){
  const mesh=new T.InstancedMesh(geometry,material,list.length);
  list.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)});
  mesh.castShadow=mesh.receiveShadow=true;perimeter.add(mesh);
 }
}
