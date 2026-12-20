// V2 keeps moving pivots separate from baked surfaces on the map and in previews.
import {THREE} from './core.js';
import {copyModel} from './replicas.js';
import {posePump} from './pumpjack.js';
import {drill,paradeGround} from './barracks.js';

function pump(source,phase){
 const {beam,crank,rod,arms}=source.userData.anim;
 const pivots=[beam,crank,rod,...arms];
 // Bake the chassis once without the articulated linkage.
 for(const node of pivots)node.visible=false;
 let body;
 try{body=copyModel(source)}finally{for(const node of pivots)node.visible=true}
 const parts=pivots.map((node,i)=>{
  const part=node.isMesh?node.clone():copyModel(node);
  part.name=['beam','crank','rod','linkL','linkR'][i];
  part.position.copy(node.position);body.add(part);return part;
 });
 const rig={beam:parts[0],crank:parts[1],rod:parts[2],arms:parts.slice(3)};
 body.animateParts=t=>posePump(rig,t*1.25+phase);
 return body;
}
function wind(source,phase){
 const body=new THREE.Group();
 const {rotor,charge}=source.userData;
 for(const part of source.children){
  const copy=part.clone();
  if(part===rotor)copy.name='windRotor';
  if(part===charge)copy.name='charge';
  body.add(copy);
 }
 const wheel=body.getObjectByName('windRotor'),bar=body.getObjectByName('charge');
 body.animateParts=t=>{
  wheel.rotation.z=phase+t*(.86+.11*Math.sin(phase));
  bar.scale.y=.6+.4*Math.sin(t*.15+phase);
 };
 return body;
}
function barracks(phase){
 const body=paradeGround(),walk=drill(body,phase);
 const flag=body.getObjectByName('flag'),lamp=body.getObjectByName('lamp');
 body.animateParts=t=>{
  walk(t);flag.rotation.y=.25*Math.sin(t*1.4);lamp.rotation.y=1.3*Math.sin(t*.5);
 };
 return body;
}
export function movingModel(holder,key){
 const [kind,index]=key.split(':'),phase=Number(index||0)*1.37;
 const source=holder.children[0];
 const body=kind==='barracks'?barracks(phase):kind==='pump'?pump(source,phase):wind(source,phase);
 body.rotation.copy(source.rotation);
 const out=new THREE.Group();
 out.scale.copy(holder.scale);out.add(body);out.animateParts=body.animateParts;
 out.animateParts(0);
 return out;
}
