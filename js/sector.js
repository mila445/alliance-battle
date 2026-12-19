import {tr} from './i18n.js';
import { icon } from './topbar.js';
import { THREE,scene,camera,renderer,updaters } from './core.js';
import { BUILDINGS as sites } from './labels.js';
import { rebuild } from './arrange.js';
const home=scene.userData.home=sites.find(b=>b.key==='hq');

import {copyModel,detail} from './replicas.js';
const models=[...sites], originals=new Map();
for(const b of models)originals.set(b.key,{...b,pos:b.holder.position.clone()});
const type=k=>k.split(':')[0];
let state,send,chosen,lastLayout,grid;
const tip=document.querySelector('#hint'),tool=document.querySelector('#build');
const rotate=document.createElement('button');
rotate.hidden=true;rotate.textContent='↻ 90°';tool.before(rotate);
function model(kind){
 const g=new THREE.Group();
 const box=(x,y,z,w,h,d,color,angle=0)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
  m.position.set(x,y,z);m.rotation.y=angle;g.add(m);
 };
 const dark=0x333f42,steel=0x63716a,gold=0xe5ac4a;
 if(kind==='gun'){
  box(0,.55,0,3,.7,3,steel);box(0,1.1,0,2,.55,2,dark);
  box(0,1.5,0,1.5,.65,1.6,0x7a815e);
  for(const x of [-.37,.37]){box(x,1.55,1.35,.21,.24,1.7,dark);box(x,1.55,2,.26,.27,.14,gold)}
 }else if(kind==='range'){
  box(0,.25,0,4.6,.16,4.6,0x917852);
  for(const x of [-1.4,0,1.4]){
   box(x,1,-1.4,.17,1.5,.18,dark);
   box(x,1.6,-1.4,1,1,.16,0xe0cf9c);
   box(x,1.6,-1.28,.52,.52,.12,0xad4337);
   box(x,.55,1.5,1.25,.45,.55,0x6c704b);
  }
 }else{
  box(0,.26,0,4.6,.15,4.6,dark);
  for(const x of [-.72,.72])box(x,.35,0,.29,.03,2.5,gold);
  box(0,.35,0,1.4,.03,.29,gold);
  for(const x of [-2,2])for(const z of [-2,2])box(x,.5,z,.23,.38,.23,0xff5533);
  box(-1.6,1,-1.5,.65,1.45,.65,steel);box(-1.6,1.9,-1.5,1,.5,1,0x528ba5);box(-1.6,2.2,-1.5,1.1,.14,1.1,gold);
 }
 return detail(g,kind);
}
export function sync(s,submit){
 state=s;send=submit;
 const layout=JSON.stringify(s.sites);if(lastLayout===layout)return;
 lastLayout=layout;
 sites.length=0;
 for(const b of models)b.holder.visible=false;
 for(const p of Object.values(s.sites)){
  const k=p.k,kind=type(k);
  let b=models.find(b=>b.key===k);
  if(!b){
   const proto=[originals.get(kind),originals.get(kind+':0')].find(p=>p?.holder);
   const holder=proto?copyModel(proto.holder):model(kind);
   b={holder,key:k,r:2.8};
   originals.set(k,proto||{pos:new THREE.Vector3(),x:0,z:0});
   models.push(b);scene.add(holder);
  }
  const orig=originals.get(k),g=b.holder;
  g.visible=true;b.x=p.x*5;b.z=p.z*5;
  g.rotation.y=-p.r*Math.PI/2;
  g.position.copy(orig.pos).sub(new THREE.Vector3(orig.x,0,orig.z)).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y);
  g.position.x+=b.x;g.position.z+=b.z;
  sites.push(b);
 }
 rebuild();
}
const size=k=>k==='hq'?2:1;
function free(k,x,z){
 const w=size(k);
 if(Math.max(Math.abs(x),Math.abs(z))+w/2>state.radius)return false;
 for(let i=0;i<w;i++)for(let j=0;j<w;j++)if(state.blocked.includes([x-w/2+i,z-w/2+j].join(',')))return false;
 return !sites.some(b=>b.key!==k&&Math.max(Math.abs(b.x/5-x),Math.abs(b.z/5-z))<(w+size(b.key))/2);
}
function clear(){
 if(grid){scene.remove(grid);grid.geometry.dispose();grid.material.map.dispose();grid.material.dispose();grid.dispose();grid=null}
 chosen=null;rotate.hidden=true;
}
export function place(k){
 clear();chosen=k;
 scene.userData.edit=edit;document.body.classList.add('editing');tool.textContent=tr('Готово');
 rotate.hidden=!state.sites[k];rotate.setAttribute('aria-label',tr('Повернуть'));
 const w=size(k),r=state.radius;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const brush=canvas.getContext('2d');brush.fillStyle='#fff';brush.globalAlpha=.53;brush.fillRect(0,0,64,64);brush.globalAlpha=1;brush.strokeStyle='#fff';brush.lineWidth=3;brush.strokeRect(0,0,64,64);
 const tile=new THREE.CanvasTexture(canvas);
 grid=new THREE.InstancedMesh(new THREE.PlaneGeometry(4.78,4.78).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tile,transparent:true,opacity:.50,depthWrite:false}),(2*r-w+1)**2);
 let i=0;
 for(let x=-r+w/2;x<=r-w/2;x++)for(let z=-r+w/2;z<=r-w/2;z++){
  grid.setMatrixAt(i,new THREE.Matrix4().makeTranslation(5*x,.32,5*z));
  grid.setColorAt(i++,new THREE.Color(free(k,x,z)?0x8affb7:0xff6655));
 }
 scene.add(grid);tip.textContent=tr('Нажмите на зелёную клетку');
}
function edit(p){
 if(!chosen){
  const b=sites.find(b=>Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))<=2.5*size(b.key));
  if(b)place(b.key);return;
 }
 const k=chosen,w=size(k),snap=v=>Math.round(v/5-w/2)+w/2,x=snap(p.x),z=snap(p.z);
 if(!free(k,x,z)){tip.textContent=tr('Занято или за границей базы');return}
 send({op:state.sites[k]?'move':'build',k,x,z,r:state.sites[k]?.r||0}).then(ok=>{if(ok)stop()});
}
rotate.onclick=()=>{const p=state.sites[chosen];send({op:'move',k:p.k,x:p.x,z:p.z,r:(p.r+1)%4})};
function stop(){clear();scene.userData.edit=null;tool.textContent='⚒';document.body.classList.remove('editing');tip.textContent=tr('Смахните для движения')+' · '+tr('Два пальца для масштаба')}
tool.onclick=()=>{
 if(!state)return;
 if(scene.userData.edit)return stop();
 scene.userData.edit=edit;tool.textContent=tr('Готово');document.body.classList.add('editing');tip.textContent=tr('Выберите здание для переноса');
};
export function panelOpen(active){
 scene.userData.panelOpen=active;
 tags.hidden=active;
 tags.style.display=active?'none':'block';
}
const tags=document.createElement('canvas'),ctx=tags.getContext('2d'),v=new THREE.Vector3();
tags.style.cssText='position:fixed;inset:0;pointer-events:none;width:100%;height:100%';
document.body.append(tags);
let last=0;
export function annotate(name,clock,duration){
 updaters.push(()=>{
  const now=performance.now();if(!state||scene.userData.panelOpen||now-last<(scene.userData.lowPower?96:48))return;last=now;
  const w=innerWidth,h=innerHeight,d=renderer.getPixelRatio();
  if(tags.width!==Math.floor(w*d)||tags.height!==Math.floor(h*d)){tags.width=w*d;tags.height=h*d}
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  if(scene.userData.edit)return;
  camera.updateMatrixWorld();ctx.font='bold 11px system-ui';ctx.textAlign='center';
  const used=[];
  const active=new Map(state.jobs.map(j=>[j.k,j]));
  const ordered=active.size?[...sites].sort((a,b)=>Number(active.has(b.key))-Number(active.has(a.key))):sites;
  const task=state.steps.find(t=>t.i!=null&&!t.done);
  for(const b of ordered){
   const p=state.sites[b.key],j=active.get(b.key),kind=type(b.key);
   v.set(b.x,kind==='wind'?5:b===home?6:3.2,b.z).project(camera);
   const x=(1+v.x)*w/2;let y=(1-v.y)*h/2;
   if(Math.abs(v.z)>1||y<80||y>h||x<0||x>w)continue;
   const far=(camera.position.x-b.x)**2+camera.position.y**2+(camera.position.z-b.z)**2>55**2;
   const label=(far?'':name(kind)+' ')+p.l;
   const arrow=task&&(({pump2:'pump:1',rifles:'voenkomat',studyStart:'research',study:'research'})[task.id]||task.id)===b.key.split(':0')[0];
   if(arrow){ctx.fillStyle='#ffdf84';ctx.font='bold 22px system-ui';ctx.fillText('▼',x,y-19+3*Math.sin(now*.005));ctx.font='bold 11px system-ui'}
   const width=Math.max(j?59:20,ctx.measureText(label).width+10);
   const collides=()=>used.some(a=>Math.abs(x-a.x)<(width+a.width)/2+2&&Math.abs(y-a.y)<(a.busy||j?38:22));
   if(j)for(let n=0;n<3&&collides();n++)y+=38;
   if(collides())continue;
   used.push({x,y,width,busy:!!j});
   ctx.fillStyle='#091820d9';ctx.fillRect(x-width/2,y-13,width,j?34:18);ctx.fillStyle='#ffe5ae';ctx.fillText(label,x,y);
   if(j){
    ctx.fillStyle=({build:'#4c9df6b0',hire:'#4abc76b0',study:'#b38deab0',heal:'#ee775fb0'})[j.op];
    ctx.fillRect(x-width/2,y+5,width*Math.min(1,(clock()-j.start)/(j.end-j.start||1)),15);
    ctx.fillStyle='white';ctx.fillText(duration((j.end-clock())/1000),x,y+17);
   }else if(state.plans[p.k].output){
    const f=(now/3000+b.z*.02+2)%1;
    ctx.globalAlpha=.72*Math.sin(f*Math.PI);ctx.font='16px system-ui';ctx.fillText(({wind:'⚡',pump:'⛽',kitchen:'🍖'})[kind],x,y-14-28*f);ctx.globalAlpha=1;ctx.font='bold 11px system-ui';
   }
  }
 });
}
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
 cam.zoom=Math.min(1.08,6/(height+1))/size(b.key)* (b===home?1.6:1);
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

