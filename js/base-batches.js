// Only used by base 2. Keep original hierarchies for animation, picking and portraits.
// Combine opaque parts with matching surface parameters, baking tint into vertex RGB.
import {THREE as T,scene} from './core.js';

// Близкие блеск и шероховатость на глаз одинаковы: общий набор вместо десятков почти одинаковых.
const step=(v,size)=>v===undefined?'':Math.round(v/size);
function keyFor(mesh){
 const m=mesh.material,g=mesh.geometry;
 if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.morphTargetInfluences||
    !(m.isMeshStandardMaterial||m.isMeshBasicMaterial)||m.transparent||m.map||
    m.alphaMap||m.normalMap||m.bumpMap||m.roughnessMap||m.metalnessMap||m.emissiveMap||
    m.envMap||m.alphaTest||mesh.userData.moving&&g.attributes.position.count>300||!g.attributes.normal||g.drawRange.count!==Infinity)return;
 const surface=m.emissive?.getHex()?m.uuid:[m.type,step(m.metalness,.3),step(m.roughness,.45),m.flatShading,
  m.side,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.depthWrite,m.depthTest].join();
 return [surface,mesh.castShadow,mesh.renderOrder,!!mesh.userData.moving].join('/');
}

const vector=new T.Vector3(),normal=new T.Matrix3(),rgb=new T.Color();
// Many imported or baked surfaces are triangle lists. Reuse nearby corners
// only when position, shading normal and tint all match, including hard edges.
const sharedIndices=new WeakMap();
function corners(g){
 if(g.index)return g.index.array;
 if(sharedIndices.has(g))return sharedIndices.get(g);
 const {position,normal,color}=g.attributes;
 const ids=new Uint32Array(position.count);
 const same=(a,i,j)=>a.getX(i)===a.getX(j)&&a.getY(i)===a.getY(j)&&a.getZ(i)===a.getZ(j);
 for(let i=0;i<ids.length;i++){
  ids[i]=i;
  for(let j=i-1;j>=Math.max(0,i-6);j--){
   if(!same(position,i,j)||!same(normal,i,j)||color&&!same(color,i,j))continue;
   ids[i]=ids[j];break;
  }
 }
 sharedIndices.set(g,ids);return ids;
}
function assemble(parts){
 const first=parts[0],material=first.material.clone(),geometry=new T.BufferGeometry();
 if(material.isMeshStandardMaterial&&!material.emissive.getHex())for(const k of ['metalness','roughness']){
  let sum=0,all=0;for(const p of parts){const n=p.geometry.attributes.position.count;sum+=p.material[k]*n;all+=n}
  material[k]=sum/all;
 }
 material.vertexColors=true;material.color.setHex(0xffffff);
 let vertices=0,indices=0;
 const rows=parts.map(node=>{
  const g=node.geometry,count=g.attributes.position.count;
  const row={node,g,source:node.material,offset:vertices,count,world:new T.Matrix4(),
   start:indices,length:g.index?.count??count,tint:new T.Color(),painted:false,shown:null};
  vertices+=count;indices+=g.index?.count??count;
  return row;
 });
 const elements=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
 let cursor=0;
 for(const {g,offset} of rows){
  const indices=corners(g);
  for(let i=0;i<indices.length;i++)elements[cursor++]=offset+indices[i];
 }
 const index=new T.BufferAttribute(elements.slice(),1).setUsage(T.DynamicDrawUsage);
 geometry.setIndex(index);
 function attribute(name){
  const attr=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute(name,attr);return attr;
 }
 const position=attribute('position'),normals=attribute('normal'),color=attribute('color');
 const simple=material.isMeshStandardMaterial&&!material.emissive.getHex()?new T.MeshLambertMaterial({
  vertexColors:true,side:material.side,polygonOffset:material.polygonOffset,
  polygonOffsetFactor:material.polygonOffsetFactor,polygonOffsetUnits:material.polygonOffsetUnits,
  depthWrite:material.depthWrite,depthTest:material.depthTest,
  color:new T.Color().setScalar(1-material.metalness*.75)
 }):null;
 const batch=new T.Mesh(geometry,material);
 batch.castShadow=first.castShadow;batch.receiveShadow=true;batch.renderOrder=first.renderOrder;
 // The index below selects visible pieces, so a stale sphere must not cull the batch.
 batch.frustumCulled=false;batch.name='BaseBatch';scene.add(batch);
 function update(){
  batch.material=scene.userData.lowPower&&simple?simple:material;
  if(material.emissive){
   material.emissive.copy(rows[0].source.emissive);
   material.emissiveIntensity=rows[0].source.emissiveIntensity;
  }
  let reindex=false;
  for(const row of rows){
   if(row.free)continue;
   const {node,g,source,count,offset,world,tint}=row;
   // Fading tanks and switched beacon materials temporarily draw through their originals.
   let shown=node.material===source&&source.visible&&!source.transparent&&node.geometry===g;
   for(let p=node;shown&&p!==scene;p=p.parent)shown=!!p?.visible;
   row.batched=shown;
   if(shown){
    node.layers.mask=0;
    // Обрезку по краю экрана не делаем: при движении камеры она каждый кадр заново собирала и слала весь набор.
   }
   if(shown!==row.shown)reindex=true;
   const a=g.attributes;
   if(shown&&(!row.painted||!tint.equals(source.color)||row.colors!==a.color?.version)){
    row.painted=true;tint.copy(source.color);row.colors=a.color?.version;
    for(let i=0;i<count;i++){
     const c=source.vertexColors&&a.color?rgb.fromBufferAttribute(a.color,i).multiply(tint):tint;
     color.setXYZ(offset+i,c.r,c.g,c.b);
    }
    color.addUpdateRange(offset*3,count*3);
   }
   if(row.shown===shown&&(!shown||world.equals(node.matrixWorld)&&row.version===a.position.version))continue;
   // Движущиеся детали переедут в свой маленький набор: иначе каждый кадр видеочипу заново шлются мегабайты.
   if(shown&&row.shown&&!world.equals(node.matrixWorld)&&!node.userData.moving){
    node.userData.moving=true;movers++;
    // После загрузки набор не пересобирается на ходу: деталь просто рисуется сама.
    if(settled){row.free=true;row.shown=row.batched=false;node.layers.mask=1;reindex=true;continue}
   }
   row.shown=shown;
   if(shown){
    world.copy(node.matrixWorld);row.version=a.position.version;normal.getNormalMatrix(world);
    for(let i=0;i<count;i++){
     vector.fromBufferAttribute(a.position,i).applyMatrix4(world).toArray(position.array,3*(i+offset));
     vector.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(normals.array,3*(i+offset));
    }
    normals.addUpdateRange(offset*3,count*3);
    position.addUpdateRange(offset*3,count*3);
   }
  }
  if(reindex){
   let at=0;
   for(const {shown,start,length} of rows)if(shown){
    index.array.set(elements.subarray(start,start+length),at);at+=length;
   }
   geometry.setDrawRange(0,at);batch.visible=at>0;index.needsUpdate=true;
  }
  for(const attr of [position,normals,color]){
   if(!attr.updateRanges.length)continue;
   join(attr);
   attr.needsUpdate=true;
  }
 }
 return {update,restore(){for(const {node,batched} of rows)if(batched)node.layers.mask=1},
  dispose(){scene.remove(batch);geometry.dispose();material.dispose();simple?.dispose()}};
}

// Соседние куски шлются одним: и вызовов мало, и лишнего почти нет.
function join(attr){
 const list=attr.updateRanges;if(list.length<2)return;
 list.sort((a,b)=>a.start-b.start);
 const out=[{...list[0]}];
 for(const r of list.slice(1)){const p=out.at(-1),end=p.start+p.count;if(r.start-end<400)p.count=Math.max(end,r.start+r.count)-p.start;else out.push({...r})}
 attr.clearUpdateRanges();
 for(const r of out)attr.addUpdateRange(r.start,r.count);
}
let batches=[],movers=0,known=[],settled=false;
// Вызывается один раз под экраном загрузки, когда всё движущееся уже замечено.
export function settleBatches(){settled=true;if(movers)rebuildBatches(known)}
// Пока игрок смотрит в окно и база стоит, собираем отдельно нарисованные детали обратно в наборы.
export function regroup(){if(settled&&movers>15)setTimeout(()=>rebuildBatches(known),350)}
export function rebuildBatches(buildings){
 known=buildings;movers=0;
 for(const b of batches)b.dispose();
 const groups=new Map();
 for(const {holder} of buildings)holder.traverse(node=>{
  if(node.layers.mask!==1)return;
  const key=keyFor(node);if(!key)return;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(node);
 });
 batches=[...groups.values()].filter(parts=>parts.length>1).map(assemble);
}
// Three.js calls these hooks after updating world matrices and around the main pass.
// Other scenes, including animated portraits and the region, keep their own objects.
scene.onBeforeRender=()=>{
 for(const b of batches)b.update();
};
scene.onAfterRender=()=>{for(const b of batches)b.restore()};
