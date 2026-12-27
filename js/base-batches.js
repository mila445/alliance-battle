// Only used by base 2. Keep original hierarchies for animation, picking and portraits.
// Combine opaque parts with matching surface parameters, baking tint into vertex RGB.
import {THREE as T,scene,renderer} from './core.js';

// Движущиеся детали считает видеочип: место каждой лежит в маленькой картинке чисел, а сами точки больше не пересылаются.
const caps=renderer.capabilities,chip=caps.isWebGL2&&caps.maxVertexTextures>0,ROW=64;
const HEAD='#include <common>\nattribute float aPart;uniform highp sampler2D uParts;\nvoid partAt(out vec4 a,out vec4 b,out vec4 c){int i=int(aPart+.5);ivec2 p=ivec2((i%'+ROW+')*3,i/'+ROW+');a=texelFetch(uParts,p,0);b=texelFetch(uParts,p+ivec2(1,0),0);c=texelFetch(uParts,p+ivec2(2,0),0);}\n';
const NORMAL='#include <beginnormal_vertex>\n{vec4 pa,pb,pc;partAt(pa,pb,pc);vec3 u=vec3(pa.x,pb.x,pc.x),v=vec3(pa.y,pb.y,pc.y),w=vec3(pa.z,pb.z,pc.z);vec3 k=cross(v,w);objectNormal=mat3(k,cross(w,u),cross(u,v))*objectNormal*(dot(u,k)<0.?-1.:1.);}\n';
const PLACE='#include <begin_vertex>\n{vec4 pa,pb,pc;partAt(pa,pb,pc);vec4 q=vec4(position,1.);transformed=vec3(dot(pa,q),dot(pb,q),dot(pc,q));}\n';
// Одна такая картинка на все наборы: за кадр видеочипу уходит один маленький кусочек.
const bank={value:null,at:0,data:null};
function shelf(n){
 const need=bank.at+n;
 if(!bank.data||need*12>bank.data.length){
  const rows=2**Math.ceil(Math.log2(Math.max(4,need/ROW))),data=new Float32Array(rows*ROW*12);if(bank.data)data.set(bank.data);
  bank.value?.dispose();bank.data=data;bank.value=new T.DataTexture(data,ROW*3,rows,T.RGBAFormat,T.FloatType);bank.value.needsUpdate=true;
 }
 bank.at=need;return need-n;
}
function lively(material){
 material.onBeforeCompile=sh=>{
  sh.uniforms.uParts=bank;
  sh.vertexShader=sh.vertexShader.replace('#include <common>',HEAD).replace('#include <beginnormal_vertex>',NORMAL).replace('#include <begin_vertex>',PLACE);
 };
 material.customProgramCacheKey=()=>'parts';return material;
}
// Числа подряд x,y,z: у обычной геометрии берём массив как есть, у сжатой и перемешанной — разворачиваем.
function plain(a){
 if(a.array instanceof Float32Array&&!a.isInterleavedBufferAttribute&&a.itemSize===3)return a.array;
 const out=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){out[3*i]=a.getX(i);out[3*i+1]=a.getY(i);out[3*i+2]=a.getZ(i)}return out;
}

// Близкие блеск и шероховатость на глаз одинаковы: общий набор вместо десятков почти одинаковых.
const step=(v,size)=>v===undefined?'':Math.round(v/size);
function keyFor(mesh){
 const m=mesh.material,g=mesh.geometry;
 if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.morphTargetInfluences||
    !(m.isMeshStandardMaterial||m.isMeshBasicMaterial)||m.transparent||m.map||
    m.alphaMap||m.normalMap||m.bumpMap||m.roughnessMap||m.metalnessMap||m.emissiveMap||
    m.envMap||m.alphaTest||!chip&&mesh.userData.moving&&g.attributes.position.count>300||!g.attributes.normal||g.drawRange.count!==Infinity)return;
 const surface=m.emissive?.getHex()?m.uuid:[m.type,step(m.metalness,.3),step(m.roughness,.45),m.flatShading,
  m.side,m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits,m.depthWrite,m.depthTest].join();
 return [surface,mesh.castShadow,mesh.renderOrder,!!mesh.userData.moving].join('/');
}

const normal=new T.Matrix3(),rgb=new T.Color();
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
// Видны ли все родители: на кадр каждый проверяется один раз, а не заново для каждой детали.
let tick=0;
function seen(p){
 if(p===scene)return scene.visible;if(!p)return false;
 if(p._tick!==tick){p._tick=tick;p._seen=p.visible&&seen(p.parent)}
 return p._seen;
}
let jump=false;
function assemble(parts){
 const first=parts[0],live=chip&&!!first.userData.moving,material=first.material.clone(),geometry=new T.BufferGeometry();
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
 if(live){
  const part=new Float32Array(vertices),from=shelf(rows.length);rows.forEach((r,i)=>{r.id=from+i;part.fill(r.id,r.offset,r.offset+r.count)});
  geometry.setAttribute('aPart',new T.BufferAttribute(part,1));lively(material);
 }
 const simple=material.isMeshStandardMaterial&&!material.emissive.getHex()?new T.MeshLambertMaterial({
  vertexColors:true,side:material.side,polygonOffset:material.polygonOffset,
  polygonOffsetFactor:material.polygonOffsetFactor,polygonOffsetUnits:material.polygonOffsetUnits,
  depthWrite:material.depthWrite,depthTest:material.depthTest,
  color:new T.Color().setScalar(1-material.metalness*.75)
 }):null;
 const batch=new T.Mesh(geometry,material);
 if(live){if(simple)lively(simple);batch.customDepthMaterial=lively(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:material.side}))}
 batch.castShadow=first.castShadow;batch.receiveShadow=true;batch.renderOrder=first.renderOrder;
 // The index below selects visible pieces, so a stale sphere must not cull the batch.
 batch.frustumCulled=false;batch.name='BaseBatch';scene.add(batch);
 function update(){
  batch.material=scene.userData.lowPower&&simple?simple:material;
  if(material.emissive){
   material.emissive.copy(rows[0].source.emissive);
   material.emissiveIntensity=rows[0].source.emissiveIntensity;
  }
  let reindex=false,turn=tick%3;
  for(const row of rows){
   if(row.free)continue;
   // Неподвижные детали проверяем по очереди, треть за кадр: их две тысячи, а меняются они редко.
   if(++turn%3&&settled&&!live&&!jump&&row.shown!==null){if(row.batched)row.node.layers.mask=0;continue}
   const {node,g,source,count,offset,world,tint}=row;
   // Fading tanks and switched beacon materials temporarily draw through their originals.
   const shown=node.material===source&&source.visible&&!source.transparent&&node.geometry===g&&node.visible&&seen(node.parent);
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
   if(shown&&row.shown&&!jump&&!live&&!world.equals(node.matrixWorld)&&!node.userData.moving){
    node.userData.moving=true;movers++;
    // После загрузки набор не пересобирается на ходу: деталь просто рисуется сама.
    if(settled){row.free=true;row.shown=row.batched=false;node.layers.mask=1;reindex=true;continue}
   }
   row.shown=shown;
   if(shown){
    const m=world.copy(node.matrixWorld).elements,fresh=row.version!==a.position.version;row.version=a.position.version;
    if(live){
     const o=row.id*12;for(let r=0;r<3;r++)for(let c=0;c<4;c++)bank.data[o+r*4+c]=m[c*4+r];
     bank.value.needsUpdate=true;if(!fresh)continue;
     position.array.set(plain(a.position),offset*3);normals.array.set(plain(a.normal),offset*3);
    }else{
     const n=normal.getNormalMatrix(world).elements,from=plain(a.position),side=plain(a.normal),to=position.array,out=normals.array;
     for(let i=0,p=0,q=offset*3;i<count;i++,p+=3,q+=3){
      let x=from[p],y=from[p+1],z=from[p+2];
      to[q]=m[0]*x+m[4]*y+m[8]*z+m[12];to[q+1]=m[1]*x+m[5]*y+m[9]*z+m[13];to[q+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
      x=side[p];y=side[p+1];z=side[p+2];
      const u=n[0]*x+n[3]*y+n[6]*z,v=n[1]*x+n[4]*y+n[7]*z,w=n[2]*x+n[5]*y+n[8]*z,l=Math.sqrt(u*u+v*v+w*w)||1;
      out[q]=u/l;out[q+1]=v/l;out[q+2]=w/l;
     }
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
 return {nodes:parts,update,loose:()=>rows.filter(r=>r.free&&!r.taken).map(r=>{r.taken=true;return r.node}),restore(){for(const {node,batched} of rows)if(batched)node.layers.mask=1},
  dispose(){scene.remove(batch);geometry.dispose();material.dispose();simple?.dispose();batch.customDepthMaterial?.dispose()}};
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
let batches=[],movers=0,freed=0,known=[],settled=false,owned=new WeakSet();
// Вызывается один раз под экраном загрузки, когда всё движущееся уже замечено.
export function settleBatches(){settled=true;if(movers)whole()}
function pack(nodes){
 const groups=new Map();
 for(const node of nodes){
  const key=keyFor(node);if(!key)continue;owned.add(node);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(node);
 }
 return [...groups.values()].filter(parts=>parts.length>1).map(assemble);
}
const nodesOf=(list,fresh)=>{const out=[];for(const {holder} of list)holder.traverse(node=>{if(node.layers.mask===1&&!(fresh&&owned.has(node)))out.push(node)});return out};
function whole(){
 movers=0;for(const b of batches)b.dispose();
 owned=new WeakSet();bank.at=0;late=[];to=-1;batches=pack(nodesOf(known));
}
// Детали, которые поехали уже после загрузки (краны, машины, ворота), собираем в общий набор движущихся: сначала часто, потом всё реже.
// Остальное не трогаем: пересборка всей базы замирала бы на полсекунды.
let late=[],pause=1000,from=0,to=-1;
function gather(){
 const nodes=[];for(const b of batches)nodes.push(...b.loose());
 for(const b of late){nodes.push(...b.nodes);b.restore();b.dispose()}
 batches=batches.filter(b=>!late.includes(b));if(bank.at===to)bank.at=from;from=bank.at;late=pack(nodes);to=bank.at;batches.push(...late);
 movers=0;freed=performance.now();pause=Math.min(20000,pause*1.6);
}
export function rebuildBatches(buildings){
 known=buildings;
 if(!settled)return whole();
 // После загрузки: новое здание получает свои наборы, а переставленное просто пересчитывается на новом месте.
 const fresh=nodesOf(buildings,true);if(fresh.length)batches.push(...pack(fresh));
 jump=true;
}
// Three.js calls these hooks after updating world matrices and around the main pass.
// Other scenes, including animated portraits and the region, keep their own objects.
scene.onBeforeRender=()=>{
 tick++;for(const b of batches)b.update();jump=false;
 if(settled&&movers>(chip?3:15)&&performance.now()-freed>pause)gather();
};
scene.onAfterRender=()=>{for(const b of batches)b.restore()};
