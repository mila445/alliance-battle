// Зима на базе: снеговики, ели и сугробы между зданиями и за стеной. Только украшение, нажатиям не мешает.
import {THREE as T,scene,ground} from './core.js';
import {shape} from './desert.js';
const yard=new T.Group();yard.name='winterYard';scene.add(yard);
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const list={snowman:[],acacia:[],grass:[],shrub:[]};
let seed=5;const rnd=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
const add=(kind,x,z,s,a=rnd()*6.28)=>list[kind].push([x,z,s,a]);
// Перекрёстки клеток: между зданиями всегда остаётся просвет.
for(const [x,z,a] of [[10,15,.6],[-15,10,.9],[15,-10,.7],[-10,-15,.8],[-5,20,.7],[20,5,.8],[5,-20,.8],[-20,-5,.7]])add('snowman',x,z,.78,a);
for(const [x,z] of [[-20,15],[20,-15],[15,20],[-15,-20],[20,20],[-20,-20]])add('acacia',x,z,.36);
for(let x=-20;x<=20;x+=5)for(let z=-20;z<=20;z+=5)if(Math.max(Math.abs(x),Math.abs(z))>6&&rnd()<.55&&![...list.snowman,...list.acacia].some(p=>p[0]===x&&p[1]===z))add('grass',x,z,.55+rnd()*.35);
// Дорожка у стены: намело к краям.
for(let side=0;side<4;side++)for(let u=-23;u<=23;u+=3.4+rnd()*2.4){
 const d=25.6+rnd()*.7,c=[1,0,-1,0][side],s=[0,1,0,-1][side];add(rnd()<.5?'shrub':'grass',c*u+s*d,c*d-s*u,.75+rnd()*.6);
}
// За стеной: лес и большие сугробы.
for(let i=0;i<150;i++){
 const a=rnd()*6.283,r=1+rnd()*rnd()*1.1,m=37/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),x=Math.cos(a)*m*r,z=Math.sin(a)*m*r,k=rnd();
 add(k<.42?'acacia':k<.5?'snowman':k<.8?'shrub':'grass',x,z,k<.42?1.1+rnd()*1.1:k<.5?1.25:1.6+rnd()*2);
}
// Высота земли под каждой фигурой берётся из самой земли.
const g=ground.geometry.attributes.position,{width,widthSegments:n}=ground.geometry.parameters;
const level=(x,z)=>{const i=Math.round((x/width+.5)*n),j=Math.round((z/width+.5)*n);return i<0||j<0||i>n||j>n?0:g.getY(j*(n+1)+i)};
const o=new T.Object3D();
for(const [kind,items] of Object.entries(list)){
 const near=items.filter(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))<34),far=items.filter(p=>!near.includes(p));
 for(const [part,detail] of [[near,2],[far,1]]){
  if(!part.length)continue;
  const m=new T.InstancedMesh(shape(kind,detail),material,part.length);
  part.forEach(([x,z,s,a],i)=>{const inner=Math.max(Math.abs(x),Math.abs(z))<27;o.position.set(x,inner?.07:level(x,z)-.12,z);o.rotation.y=kind==='snowman'&&inner?a:a;o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
  m.name='winter-'+kind;m.raycast=()=>{};m.castShadow=detail===2&&kind!=='grass';m.frustumCulled=false;yard.add(m);
 }
}
