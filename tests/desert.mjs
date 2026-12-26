import assert from 'node:assert/strict';
import {CONFIG} from '../domain/engine.mjs';
import {CONFIG as C} from '../js/map-config.js';
import {clearOf,layout,radii,sandPixels,grassland} from '../js/desert-layout.js';
assert.deepEqual(C.trailCenters,CONFIG.map.centers);
assert.deepEqual(sandPixels(64,C.seed),sandPixels(64,C.seed));
assert.notDeepEqual(sandPixels(64,C.seed),sandPixels(64,C.seed+1));
assert(grassland(0,0)>grassland(100,100));
const kinds=new Set();
let pools=0,objects=0;
for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const tile=layout(i,j);
 assert.deepEqual(tile,layout(i,j));
 const pads=[{x:i*25+11,y:j*25+15,type:'fuel'},{x:i*25+20,y:j*25+3,l:20}];
 for(const p of tile){
  objects++;
  assert(Number.isFinite(p.x+p.z+p.scale+p.angle));
  kinds.add(p.kind);if(p.kind==='pond')pools++;
  assert(!clearOf(p,[{x:p.x,y:p.z,l:1}]));
  if(!clearOf(p,pads)||p.kind==='path')continue;
  for(const q of pads){
   const h=q.type?C.siteScale*2.34:1.2*2.55;
   const d=Math.hypot(Math.max(0,Math.abs(p.x-q.x)-h),Math.max(0,Math.abs(p.z-q.y)-h));
   assert(d>=3+p.scale*radii[p.kind]);
  }
 }
}
assert(pools>=6);
assert(Object.keys(radii).filter(k=>!['snowman','lantern','xtree'].includes(k)).every(k=>kinds.has(k)));
console.log('OK: stable terrain, paths and clearances',objects,'objects,',pools,'oases');
