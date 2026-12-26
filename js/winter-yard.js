// Зима вокруг базы: снеговики, ели и сугробы за стеной. На стройплощадке ничего не стоит, чтобы не торчало из зданий.
import {THREE as T,scene} from './core.js';
import {shape} from './desert.js';
import {plan} from './winter.js';
import {level,track,GROVE} from './winter-life.js';
import {taken} from './winter-town.js';
const yard=new T.Group();yard.name='winterYard';scene.add(yard);
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const list={snowman:[],acacia:[],grass:[],shrub:[]};
let seed=5;const rnd=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
const add=(kind,x,z,s,a=rnd()*6.28)=>list[kind].push([x,z,s,a]);
// За стеной: лес и большие сугробы.
// Рощи в углах: вокруг них бегают олени.
for(const x of [-GROVE,GROVE])for(const z of [-GROVE,GROVE])for(const [dx,dz,k,q] of [[0,.4,'acacia',1.9],[-2.1,-.7,'acacia',1.35],[1.9,-1,'acacia',1.2],[.5,2.2,'snowman',1.25],[-1.6,1.7,'shrub',1.3]])add(k,x+dx,z+dz,q);
// Лес и сугробы: трасса саней и круги оленей остаются свободными.
for(let i=0;i<230;i++){
 const a=rnd()*6.283,r=1+rnd()*rnd()*1.25,m=37/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),x=Math.cos(a)*m*r,z=Math.sin(a)*m*r,k=rnd(),A=rnd()*6.28,S=rnd();
 const kind=k<.46?'acacia':k<.53?'snowman':k<.8?'shrub':'grass';
 if(track(x,z)>(kind==='acacia'?1.2:.7)&&!taken(x,z,kind==='acacia'?1.6:.8))add(kind,x,z,kind==='acacia'?1.1+S*1.2:kind==='snowman'?1.3:1.5+S*1.6,A);
}
const o=new T.Object3D(),meshes=[];
for(const [kind,items] of Object.entries(list)){
 const near=items.filter(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))<52),far=items.filter(p=>!near.includes(p));
 for(const [part,detail] of [[near,2],[far,1]]){
  if(!part.length)continue;
  const m=new T.InstancedMesh(shape(kind,detail),material,part.length);
  part.forEach(([x,z,s,a],i)=>{o.position.set(x,level(x,z)-.12,z);o.rotation.y=a;o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
  m.name='winter-'+kind;m.raycast=()=>{};m.frustumCulled=false;m.userData.all=part.length;meshes.push(m);yard.add(m);
 }
}
// Уровень графики может смениться на ходу: лишние деревья просто не рисуем.
const thin=()=>{const share=plan().woods;for(const m of meshes)m.count=Math.ceil(m.userData.all*share)};
thin();setInterval(thin,1500);
