// The base sand and its perimeter are fixed. Only update their draw lists when
// the camera actually changes. Keep the full buffers for picking and close-ups.
import {THREE as T,ground} from './core.js';
const previous=new T.Matrix4(),tiles=[],groups=[];
ground.name='BaseSand';
const terrain=ground.geometry,grid=terrain.attributes.position;
const {widthSegments:w,heightSegments:h}=terrain.parameters;
const source=terrain.index.array.slice();
const v=new T.Vector3();
for(let z=0;z<h;z+=10)for(let x=0;x<w;x+=10){
 const box=new T.Box3(),indices=[];
 for(let j=z;j<=Math.min(z+10,h);j++)for(let i=x;i<=Math.min(x+10,w);i++){
  box.expandByPoint(v.fromBufferAttribute(grid,j*(w+1)+i));
  if(i===x||j===z)continue;
  const first=6*((j-1)*w+i-1);
  for(let k=0;k<6;k++)indices.push(source[first+k]);
 }
 tiles.push({box,indices});
}
let dirty=true;
export function fixedInstances(mesh){
 mesh.geometry.computeBoundingSphere();
 const matrix=new T.Matrix4(),bounds=[];
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix);
  bounds.push(mesh.geometry.boundingSphere.clone().applyMatrix4(matrix));
 }
 groups.push({mesh,bounds,full:mesh.instanceMatrix.array.slice()});
 dirty=true;
}
export function clipBase(frustum,projection){
 if(!dirty&&previous.equals(projection))return;
 dirty=false;previous.copy(projection);
 let n=0;
 for(const {box,indices} of tiles)if(frustum.intersectsBox(box)){
  terrain.index.array.set(indices,n);n+=indices.length;
 }
 terrain.setDrawRange(0,n);terrain.index.needsUpdate=true;
 for(const {mesh,bounds,full} of groups){
  let used=0;
  for(let i=0;i<bounds.length;i++)if(frustum.intersectsSphere(bounds[i])){
   mesh.instanceMatrix.array.set(full.subarray(i*16,i*16+16),used++*16);
  }
  mesh.count=used;mesh.instanceMatrix.needsUpdate=true;
 }
}
