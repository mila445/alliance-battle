import { icon } from './topbar.js';
import { THREE,scene,camera,renderer,updaters } from './core.js';
import { BUILDINGS as sites } from './labels.js';
import { rebuild } from './arrange.js';
const home=scene.userData.home=sites.find(b=>b.key==='hq');
const storage='ab_layout_v2';
const size=b=>b===home?2:1;
const cells=b=>[...Array(size(b)**2)].map((_,i)=>[b.x/5-size(b)/2+i%size(b),b.z/5-size(b)/2+Math.floor(i/size(b))]);
const wrecks=['-5,-5','1,-5','4,-4','-5,3','3,4','4,4'];
function valid(list){
 const used=new Set(wrecks);
 for(const b of list) for(const pair of cells(b)){
   if(pair.some(n=>!Number.isInteger(n)||n< -5||n>4)||used.has(String(pair))) return false;
   used.add(String(pair));
 }
 return true;
}
function move(b,x,z){
 b.holder.position.x+=x-b.x;b.holder.position.z+=z-b.z;
 b.x=x;b.z=z;
}
queueMicrotask(()=>{
 try{
 const saved=JSON.parse(localStorage.getItem(storage));
 if(!saved||!sites.every(b=>b.holder&&Array.isArray(saved[b.key])))return;
 const original=sites.map(b=>[b.x,b.z]);
 sites.forEach(b=>[b.x,b.z]=saved[b.key]);
 const ok=valid(sites);
 sites.forEach((b,i)=>{[b.x,b.z]=original[i];if(ok)move(b,...saved[b.key]);});
 if(ok) rebuild();
 }catch{}
});
const button=document.querySelector('#build'),tip=document.querySelector('#hint');
let chosen, grid;
function clear(){
 if(grid){scene.remove(grid);grid.geometry.dispose();grid.material.dispose();grid.dispose();grid=null;}
}
function allowed(x,z){
 const before=[chosen.x,chosen.z];chosen.x=x;chosen.z=z;
 const ok=valid(sites);[chosen.x,chosen.z]=before;return ok;
}
function select(b){
 chosen=b;clear();
 const n=size(b),side=11-n;
 grid=new THREE.InstancedMesh(new THREE.PlaneGeometry(4.7,4.7).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({transparent:true,opacity:.55,depthWrite:false}),side*side);
 let i=0;
 for(let c=-5;c<=5-n;c++)for(let r=-5;r<=5-n;r++){
   const x=(c+n/2)*5,z=(r+n/2)*5;
   grid.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,.28,z));
   grid.setColorAt(i++,new THREE.Color(allowed(x,z)?0x44ed85:0xff4745));
 }
 scene.add(grid);tip.textContent=b.name+' · Нажмите на зелёное место';
}
function edit(p){
 if(!chosen){
   const b=sites.find(b=>Math.abs(p.x-b.x)<=size(b)*2.5&&Math.abs(p.z-b.z)<=size(b)*2.5);
   if(b?.holder)select(b);return;
 }
 const snap=v=>(Math.round(v/5-size(chosen)/2)+size(chosen)/2)*5;
 const x=snap(p.x),z=snap(p.z);
 if(!allowed(x,z)){tip.textContent='Занято · Выберите зелёную клетку';return;}
 move(chosen,x,z);rebuild();clear();chosen=null;
 try{localStorage.setItem(storage,JSON.stringify(Object.fromEntries(sites.map(b=>[b.key,[b.x,b.z]]))));tip.textContent='Сохранено · Выберите здание или нажмите «Готово»';}
 catch{tip.textContent='Перемещено только на этот сеанс';}
}
button.onclick=()=>{
 clear();chosen=null;
 scene.userData.edit=scene.userData.edit?null:edit;
 document.body.classList.toggle('editing',!!scene.userData.edit);
 button.textContent=scene.userData.edit?'Готово':'⚒';
 tip.textContent=scene.userData.edit?'Выберите здание для переноса':'Проведите для движения · Два пальца для масштаба';
};
const types={pump:"fuel",wind:"energy",kitchen:"food"};
const labels=sites.filter(b=>/^(pump|kitchen|wind):/.test(b.key)).map((b,i)=>{
 const el=document.createElement('div');el.className='yield';document.body.append(el);
 const kind=b.key.split(':')[0],resource=types[kind];
 el.hidden=true;
 el.innerHTML=icon(resource).replaceAll('alloy-', 'yield-'+i+'-');
 el.style.setProperty('--delay',-i*.73+'s');
 return {el,b,resource,height:kind==='wind'?5:2.6,active:false};
});
const v=new THREE.Vector3();
// Используем тот же кадр и дробные координаты, что и при отрисовке базы.
updaters.push(()=>{
 camera.updateMatrixWorld();
 const w=innerWidth/2,h=innerHeight/2;
 for(const item of labels){
  const {el,b}=item;
  if(!item.active)continue;
  v.set(b.x,item.height,b.z).project(camera);
  const x=(1+v.x)*w,y=(1-v.y)*h;
  const hide=v.z>1||v.z< -1||y<70||y>2*h+65||x< -50||x>2*w+50;
  if(el.hidden!==hide)el.hidden=hide;
  if(hide||(x===item.x&&y===item.y))continue;
  item.x=x;item.y=y;
  el.style.transform='translate3d('+x+'px,'+y+'px,0) translateX(-50%)';
 }
});
export const rate=l=>100*1.1**(l-1);
export const perSecond=hourly=>(hourly/3600).toFixed(3).replace('.',',');
export function production(S,now){
 for(const item of labels){
  const r=item.resource;
  item.active=now(r)+(S.safe?.res[r]||0)<S.cap;
  if(!item.active&&!item.el.hidden)item.el.hidden=true;
 }
}
// Одно изображение из реальной геометрии без второго контекста WebGL.
export function preview(key){
 const b=sites.find(o=>o.key===key);
 if(!b?.holder)return;
 const root=new THREE.Scene(),model=b.holder.clone();
 model.position.x-=b.x;model.position.z-=b.z;
 root.add(model,new THREE.HemisphereLight(0xfff7ed,0x999999,2));
 const sun=new THREE.DirectionalLight(0xfff3d6,2.2);sun.position.set(4,8,5);root.add(sun);
 const cam=new THREE.OrthographicCamera(-5,5,4,-4,.1,80);
 const a=b.holder.children[0].rotation.y+.48;
 cam.position.set(14*Math.sin(a),10,14*Math.cos(a));cam.lookAt(0,1.5,0);
 const bounds=new THREE.Box3().setFromObject(model);
 const height=bounds.max.y;
 cam.zoom=Math.min(1.08,6/(height+1))/size(b)* (b===home?1.6:1);
 cam.lookAt(0,height*.42,0);cam.updateProjectionMatrix();
 const canvas=document.createElement('canvas');canvas.width=340;canvas.height=272;canvas.className='buildingArt';
 const old=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha();
 try{
  renderer.setClearColor(0x243436,1);
  renderer.render(root,cam);
  canvas.getContext('2d').drawImage(renderer.domElement,0,0,340,272);
 }finally{renderer.setClearColor(old,alpha);}
 return canvas;
}
