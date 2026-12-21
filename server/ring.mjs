import {act,CONFIG} from '../domain/engine.mjs';
// Corners have their own four addresses after the line segments.
// The engine still owns payment, attack restrictions and all combat values.
export function alignRing(s){
 const n=CONFIG.fence.slots;
 s.towerAt=[n,n+1,n+2,n+3];
 s.fence=Array.from({length:s.fence?.length||0},(_,i)=>i);
}
export function ringAction(s,a,now){
 if(a.op==='turret'){
  const slot=s.turrets[a.slot]?a.slot:s.turrets.indexOf(0);
  if(!Number.isInteger(a.slot)||a.slot<0||a.slot>3||slot!==a.slot)throw Error('busy');
  return act(s,{op:'turret',slot},now);
 }
 if(a.op==='fence'){
  const count=a.count??(Array.isArray(a.at)?new Set(a.at).size:0);
  if(!Number.isInteger(count)||count<1||count>CONFIG.fence.slots-s.fence.length||
     (a.from!==undefined&&a.from!==s.fence.length))throw Error('busy');
  return act(s,{op:'fence',at:Array.from({length:count},(_,i)=>s.fence.length+i)},now);
 }
 return act(s,a,now);
}
