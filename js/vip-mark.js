// Знак VIP в табличке базы на карте мира. Сам знак рисует map-face.js один раз, здесь только живой свет поверх:
// низкая графика — ничего, средняя — у своей базы, высокая — у всех, а у своей ещё искры.
const glow=['#eaf4fa','#fff6c4','#fff6c4','#d8f6ff','#fff1a8','#fff1a8','#7fd0ff','#fff1a8','#fff1a8','#9fdcff','#ff5a3c'];
// Отношение ширины к высоте каждой картинки img/vip: место под знак занято сразу, табличка не прыгает, когда он догрузится.
export const vipRatio=[.6741,.6259,.6037,.6037,.6741,.637,.6181,.6632,.6042,.625,.6458];
const pictures=new Map(),glints=new Map(),lights=new Map();
export function vipPicture(level){
 let i=pictures.get(level);
 if(!i){i=new Image();i.decoding='async';i.src='img/vip/'+level+'.webp';pictures.set(level,i)}
 return i.complete&&i.naturalWidth?i:null;
}
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
function halo(color){
 let c=lights.get(color);if(c)return c;
 c=sheet(96,96);const g=c.getContext('2d'),f=g.createRadialGradient(48,48,8,48,48,48);
 f.addColorStop(0,color);f.addColorStop(.5,color+'70');f.addColorStop(1,color+'00');g.fillStyle=f;g.fillRect(0,0,96,96);lights.set(color,c);return c;
}
function star(g,x,y,r){g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,k=i%2?r*.2:r;g.lineTo(x+Math.sin(a)*k,y-Math.cos(a)*k)}g.closePath();g.fill()}
const lit=(c,mode,side)=>c.vip&&(mode==='high'||mode==='medium'&&side==='mine');
export function vipGlow(ctx,c,left,top,mode,now,side){
 if(!lit(c,mode,side))return;
 const v=c.vip,a=ctx.globalAlpha,s=v.h*.78,x=left+v.x+v.w/2,y=top+v.y+v.h/2;
 ctx.globalAlpha=a*(.45+.25*Math.sin(now/760+left*.01));ctx.drawImage(halo(glow[v.level]),x-s,y-s,2*s,2*s);ctx.globalAlpha=a;
}
export function vipShine(ctx,c,left,top,mode,now,side){
 if(!lit(c,mode,side))return;
 const v=c.vip,high=mode==='high',x=left+v.x,y=top+v.y,k=(now+v.level*370)%(high?3400:6000)/850,img=vipPicture(v.level);
 if(k<1&&img){
  // Блик обрезается формой знака.
  let p=glints.get(v.level);if(!p){p=sheet(img.naturalWidth/2,img.naturalHeight/2);glints.set(v.level,p)}
  const g=p.getContext('2d'),W=p.width,H=p.height,q=-W*.5+k*W*2,f=g.createLinearGradient(q-W*.3,0,q+W*.3,H*.35);
  f.addColorStop(0,'#fff0');f.addColorStop(.5,'#fffbe0c8');f.addColorStop(1,'#fff0');
  g.globalCompositeOperation='copy';g.fillStyle=f;g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-in';g.drawImage(img,0,0,W,H);
  ctx.globalCompositeOperation='lighter';ctx.drawImage(p,x,y,v.w,v.h);ctx.globalCompositeOperation='source-over';
 }
 if(!high||side!=='mine')return;
 const a=ctx.globalAlpha;ctx.fillStyle='#fffbe2';
 for(let i=0,n=2+Math.ceil(v.level/3);i<n;i++){
  const t=now/1500+i*.618,q=Math.floor(t),seed=Math.sin((q*7+i*13)*12.9898)*43758.5453,u=seed-Math.floor(seed),e=Math.sin((t-q)*Math.PI);
  ctx.globalAlpha=a*e;star(ctx,x+v.w*(u<.5?.04+u*.3:.81+(u-.5)*.3),y+v.h*(.15+(u*17)%1*.75),4.2*e);
 }
 ctx.globalAlpha=a;
}
