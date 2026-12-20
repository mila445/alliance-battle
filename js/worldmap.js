import {THREE as T,renderer,scene} from './core.js';
import {landscape,models,decorate,lights,remove} from './region-models.js';
import {tr} from './i18n.js';

const colors={fuel:'#ff904d',food:'#95e46c',energy:'#ffe678',steel:'#c6dcf8',tokens:'#ffbf21'};
const clamp=(n,m)=>Math.min(m,Math.max(0,n));
const tau=Math.PI*2,tilt=.78;
export function openRegion(root,state,target,title,select,clock,loadWindow){
 const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,400);
 const sun=new T.DirectionalLight(0xffefcd,1.95);sun.position.set(-40,65,24);
 world.add(sun,new T.HemisphereLight(0xfff4e6,0xb18572,1.75));
 world.background=new T.Color(0xe2b984);
 world.fog=new T.Fog(0xe4bd8a,175,205);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.id='atlas';canvas.setAttribute('aria-label',tr('Карта региона'));root.append(canvas);
 scene.userData.region=true;document.body.classList.add('regionMode');
 // Новое окно мира строится в фоне (next), старое видно до готовности — без мигания при движении.
 const fades=new Map();
 let data=state,objects=[],chunks=[],land,next=null,signature,labels=[],mini,frame,last=-100;
 let size=data.map.size,requested=0;
 const low=scene.userData.lowPower||/2g|3g/.test(navigator.connection?.effectiveType||'');
 let menuAt=null;
 const menu=document.createElement('div');menu.id='baseMenu';menu.hidden=true;root.append(menu);
 let x=target.x,z=target.y,yaw=.22,span=target===data.map.me?59:31,w=0,h=0;
 const point=new T.Vector3();
 function update(s){
  data=s;size=s.map.size;
  const sig=JSON.stringify([size,s.map.me,s.map.bases,s.map.points.map(p=>[p.id,!!p.guard,p.occupied,p.busy,p.occupant])]);
  if(sig===signature)return;
  signature=sig;
  objects=[{...s.map.me,mine:true,id:'me'},...s.map.points,...s.map.bases];
  const group=new T.Group();group.visible=false;world.add(group);
  const height=landscape(group,size,objects);
  const list=[];
  const origin=s.map.center||{x:size/2,y:size/2},range=s.map.window?100:size;
  for(let a=Math.max(0,Math.floor((origin.x-range)/25)*25);a<Math.min(size,origin.x+range);a+=25)
  for(let b=Math.max(0,Math.floor((origin.y-range)/25)*25);b<Math.min(size,origin.y+range);b+=25){
   const inside=objects.filter(o=>Math.min(Math.ceil(size/25)-1,Math.floor(o.x/25))===a/25&&Math.min(Math.ceil(size/25)-1,Math.floor(o.y/25))===b/25);
   list.push({a,b,list:inside,height});
  }
  if(next)remove(next.group);
  next={group,chunks:list};
  if(!land)swap();
 }
 function swap(){
  if(land)remove(land);
  land=next.group;chunks=next.chunks;land.visible=true;next=null;
 }
 function build(t){
  const bound=Math.hypot(span*w/h,span/tilt)/2+19;
  if(next){
   // Готовим ближние куски нового окна по несколько за кадр, потом подменяем разом.
   let made=0;
   for(const c of next.chunks){
    c.distance=Math.hypot(c.a+12.5-x,c.b+12.5-z);
    if(c.distance<bound&&!c.group&&made<3){c.group=new T.Group();next.group.add(c.group);c.anim=[];c.detail=false;models(c.group,c.list,c.anim,low);made++}
   }
   if(next.chunks.every(c=>c.distance>=bound||c.group))swap();
  }
  for(const c of chunks){
   c.distance=Math.hypot(c.a+12.5-x,c.b+12.5-z);
   if(c.group&&c.distance>bound+14){remove(c.group);c.group=null}
  }
  const near=chunks.filter(c=>c.distance<bound).sort((a,b)=>a.distance-b.distance);
  const c=near.find(c=>!c.group&&c.list.length)||near.find(c=>!c.group)||near.find(c=>!c.detail&&c.distance<54);
  if(c){
   if(!c.group){
    c.group=new T.Group();land.add(c.group);c.anim=[];c.detail=false;
    models(c.group,c.list,c.anim,low);
   }else{decorate(c.group,c.a,c.b,c.height,objects,low);c.detail=true}
  }
  for(const q of near)if(q.group)for(const fn of q.anim)fn(t);
  lights(t);
 }
 function project(p,y=0){
  point.set(p.x,y,p.y).project(camera);
  return [(point.x+1)*w/2,(1-point.y)*h/2];
 }
 function offset(dx,dy){
  const a=dx*span/h,b=dy*span/h/tilt;
  return [a*Math.cos(yaw)+b*Math.sin(yaw),-a*Math.sin(yaw)+b*Math.cos(yaw)];
 }
 function line(a,b,color){
  ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
 }
 function dot(a,b,r,color){
  ctx.beginPath();ctx.arc(a,b,r,0,tau);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#302213';ctx.stroke();
 }
 function badge(label,a,b,color,fill='#142027e0'){
  const width=ctx.measureText(label).width+14;
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(a-width/2,b-10,width,20,5);ctx.fill();
  ctx.fillStyle=color;ctx.fillText(label,a,b+.5);return width;
 }
 function overlay(){
  ctx.clearRect(0,0,w,h);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 11px system-ui';
  const own=data.map.me,now=clock(),units=[];
  ctx.lineWidth=1.5;
  for(const m of data.marches){
   if(!m.at||m.enemy)continue;
   const f=clamp((now-m.start)/(m.end-m.start),1),k=m.kind==='return'?1-f:m.kind==='camp'?1:f;
   const p={x:own.x+k*(m.at.x-own.x),y:own.y+k*(m.at.y-own.y)};
   units.push(p);
   if(m.kind!=='camp'){
    ctx.setLineDash([5,4]);line(project(own),project(m.at),'#273f49');ctx.setLineDash([]);
    dot(...project(p,1),5,'#18ffce');
   }
  }
  labels=[];
  const busy=[];
  for(const p of objects){
   const [a,b]=project(p,1);
   if(a<0||b<68||a>w||b>h)continue;
   const color=p.mine||p.occupied?'#69ffda':colors[p.type]||'#ffdfbe';
   const text=(p.mine?tr('Моя база'):title(p))+(span<74?' · '+(p.l||p.tier):'');
   const height=p.type==='energy'?4.4:p.l||p.type==='steel'||p.occupied?3.4:2.15;
   const cy=b-14-height*h/span;
   const width=ctx.measureText(text).width+14;
   const cx=Math.min(w-width/2-2,Math.max(width/2+2,a));
   const visible=cy>92&&(p.mine||span<105)&&!busy.some(([i,j,d])=>Math.abs(i-cx)<(d+width)/2+3&&Math.abs(j-cy)<24);
   // Плавное появление подписей вместо мигания: у каждой своя прозрачность.
   const key=p.id||'me',was=fades.get(key)??+visible,fade=was+((+visible)-was)*.18;fades.set(key,fade);p.fade=fade;
   if(visible)busy.push([cx,cy,width]);
   if(p.fade>.04){ctx.globalAlpha=p.fade;badge(text,cx,cy,color);ctx.globalAlpha=1}
   if(p.fade<.96){ctx.globalAlpha=1-p.fade;dot(a,b,3.4,color);ctx.globalAlpha=1}
   labels.push({a,b,p,cx,cy,width:visible?width:0});
  }
  const side=mini=Math.min(120,Math.round(w*.27)),left=w-side-10,top=h-side-24;
  ctx.save();ctx.translate(left,top);ctx.fillStyle='#16272bd1';ctx.fillRect(0,0,side,side);
  ctx.strokeStyle='#f6d297';ctx.strokeRect(0,0,side,side);ctx.beginPath();ctx.rect(0,0,side,side);ctx.clip();
  const factor=side/size;
  ctx.lineWidth=1;
  for(const p of [...data.map.bases,...data.map.points,...units,own]){
   const a=p.x*factor,b=p.y*factor;
   if(p.type){
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.PI/4);ctx.fillStyle=colors[p.type];ctx.fillRect(-2.6,-2.6,5.2,5.2);ctx.restore();
   }else dot(a,b,p===own?4:2,p===own?'#37ffbf':p.l?'#f1e0c2':'#00dbff');
  }
  ctx.beginPath();
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const [dx,dz]=offset(i*w/2,j*h/2);ctx.lineTo((x+dx)*factor,(z+dz)*factor);
  }
  ctx.closePath();ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();
  // Щит: прозрачный голубой купол из сот над базой.
  for(const p of objects){
   if(!(p.shield>now)&&!(p.mine&&data.shield>now))continue;
   const [a,b]=project(p,1),r=Math.max(9,4.2*h/span);
   const g=ctx.createRadialGradient(a,b-r*.3,r*.2,a,b,r);g.addColorStop(0,'#9fe8ff22');g.addColorStop(1,'#5fc8ff66');
   ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(a,b-r*.25,r,r*.8,0,Math.PI,0);ctx.lineTo(a+r,b);ctx.closePath();ctx.fill();
   ctx.strokeStyle='#bff2ff88';ctx.lineWidth=1;
   for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(a+i*r/3,b);ctx.lineTo(a+i*r/3.3,b-r*.95+Math.abs(i)*r*.18);ctx.stroke()}
  }
  if(menuAt){
   const [a,b]=project(menuAt,4);
   menu.style.left=Math.min(w-90,Math.max(90,a))+'px';menu.style.top=Math.max(110,b-30)+'px';
  }
  ctx.font='bold 13px monospace';badge('X: '+Math.round(x)+'  Y: '+Math.round(z),w/2,h-25,'#fff3cb');
  canvas.dataset.center=Math.round(x)+','+Math.round(z);
 }
 function draw(ms){
  frame=requestAnimationFrame(draw);
  if(document.hidden||ms-last<(low?48:31))return;
  last=ms;
  const center=data.map.center;
  if(center&&loadWindow&&ms-requested>650&&Math.max(Math.abs(center.x-x),Math.abs(center.y-z))>data.map.window/5){
   requested=ms;loadWindow({x:Math.round(x),y:Math.round(z)});
  }
  if(w!==innerWidth||h!==innerHeight){
   w=innerWidth;h=innerHeight;const d=Math.min(2,devicePixelRatio);
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  }
  const depth=Math.sqrt(1-tilt*tilt);
  camera.position.set(x+160*depth*Math.sin(yaw),160*tilt,z+160*depth*Math.cos(yaw));camera.lookAt(x,0,z);
  camera.right=span*w/h/2;camera.left=-camera.right;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();
  world.fog.near=160+.18*span;world.fog.far=160+.68*span;
  build(ms/1000);renderer.render(world,camera);overlay();
 }
 const fingers=new Map();
 let tap=null;
 function gesture(){
  const [[a,b],[i,j]=[a,b]]=[...fingers.values()];
  return {a:(a+i)/2,b:(b+j)/2,len:Math.hypot(i-a,j-b),angle:Math.atan2(j-b,i-a)};
 }
 function center(u,v){x=clamp(u,size);z=clamp(v,size)}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);tap=fingers.size===1?gesture():null;
 };
 canvas.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  const prev=gesture();fingers.set(e.pointerId,[e.clientX,e.clientY]);const now=gesture();
  if(tap&&Math.hypot(now.a-tap.a,now.b-tap.b)>6)tap=null;
  const [u,v]=offset(prev.a-w/2,prev.b-h/2);
  if(prev.len>2&&now.len>2){span=Math.max(14,Math.min(142,span*prev.len/now.len));yaw+=now.angle-prev.angle}
  const [i,j]=offset(now.a-w/2,now.b-h/2);center(x+u-i,z+v-j);
 };
 canvas.onpointercancel=e=>{fingers.delete(e.pointerId);tap=null};
 canvas.onpointerup=e=>{
  fingers.delete(e.pointerId);if(!tap)return;
  const {a,b}=tap;tap=null;menuAt=null;menu.hidden=true;
  const u=a-w+mini+10,v=b-h+mini+24;
  if(u>=0&&v>=0&&u<=mini&&v<=mini){center(u/mini*size,v/mini*size);return}
  const hit=labels.find(q=>q.width&&Math.abs(q.cx-a)<q.width/2&&Math.abs(q.cy-b)<12)||
   labels.map(q=>({...q,d:Math.hypot(q.a-a,q.b-b)})).sort((a,b)=>a.d-b.d)[0];
  if(hit&&(hit.d==null||hit.d<Math.max(17,2.7*h/span)))select(hit.p);
  else{
   const [dx,dz]=offset(a-w/2,b-h/2);
   select({x:Math.round(clamp(x+dx,size)),y:Math.round(clamp(z+dz,size))});
  }
 };
 canvas.onwheel=e=>{e.preventDefault();span=Math.max(14,Math.min(142,span*Math.exp(e.deltaY*.001)))};
 update(state);draw(performance.now());
 return {menu(p,html){menuAt=p;menu.innerHTML=html||'';menu.hidden=!p},update,center:()=>({x:Math.round(x),y:Math.round(z)}),focus:p=>{center(p.x,p.y);span=31},close(){
  cancelAnimationFrame(frame);remove(land);canvas.remove();menu.remove();document.body.classList.remove('regionMode');scene.userData.region=false;
 }};
}
