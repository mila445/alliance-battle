// Знак VIP над своей базой на карте мира. Низкая графика — неподвижный знак, средняя — дыхание света и редкий блик,
// высокая — ещё лучи, искры и частый блик. Тяжёлое рисуется один раз, в кадре только готовые картинки.
// Золото сливается с песком, поэтому у золотых знаков сияние светлое.
const glow=['#eaf4fa','#fff6c4','#fff6c4','#d8f6ff','#fff1a8','#fff1a8','#7fd0ff','#fff1a8','#fff1a8','#9fdcff','#ff5a3c'];
const pictures=new Map(),cards=new Map(),lights=new Map();
function picture(level){
 let i=pictures.get(level);
 if(!i){i=new Image();i.decoding='async';i.src='img/vip/'+level+'.webp';pictures.set(level,i)}
 return i.complete&&i.naturalWidth?i:null;
}
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
// null — картинка ещё едет, тогда карта показывает обычную табличку.
export function vipCard(level,far,ratio){
 level=Math.max(0,Math.min(10,level|0));const img=picture(level);if(!img)return null;
 const key=level+'|'+far+'|'+ratio;let c=cards.get(key);if(c)return c;
 const h=(far?50:80)+level*(far?.8:1.4),w=h*img.naturalWidth/img.naturalHeight,canvas=sheet(w*ratio,h*ratio),g=canvas.getContext('2d');
 g.imageSmoothingQuality='high';g.drawImage(img,0,0,canvas.width,canvas.height);
 c={vip:true,level,canvas,w,h,far,color:glow[level],glint:sheet(canvas.width,canvas.height)};
 if(cards.size>8)cards.clear();cards.set(key,c);return c;
}
function halo(color){
 let c=lights.get(color);if(c)return c;
 c=sheet(128,128);const g=c.getContext('2d'),f=g.createRadialGradient(64,64,10,64,64,64);
 f.addColorStop(0,color);f.addColorStop(.5,color+'70');f.addColorStop(1,color+'00');g.fillStyle=f;g.fillRect(0,0,128,128);lights.set(color,c);return c;
}
function rays(color){
 const key='r'+color;let c=lights.get(key);if(c)return c;
 c=sheet(256,256);const g=c.getContext('2d');g.translate(128,128);
 for(let i=0;i<12;i++){const f=g.createLinearGradient(0,0,0,-128);f.addColorStop(.2,color+'c8');f.addColorStop(1,color+'00');g.fillStyle=f;g.beginPath();g.moveTo(0,0);g.lineTo(i%2?-9:-17,-128);g.lineTo(i%2?9:17,-128);g.fill();g.rotate(Math.PI/6)}
 lights.set(key,c);return c;
}
function star(g,x,y,r){g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,k=i%2?r*.2:r;g.lineTo(x+Math.sin(a)*k,y-Math.cos(a)*k)}g.closePath();g.fill()}
// Блик бежит только по самому знаку: полоса света обрезается его формой.
function shine(ctx,c,left,top,k){
 const g=c.glint.getContext('2d'),W=c.glint.width,H=c.glint.height,x=-W*.5+k*W*2;
 g.globalCompositeOperation='copy';const f=g.createLinearGradient(x-W*.26,0,x+W*.26,H*.35);
 f.addColorStop(0,'#fff0');f.addColorStop(.5,'#fffbe0b8');f.addColorStop(1,'#fff0');g.fillStyle=f;g.fillRect(0,0,W,H);
 g.globalCompositeOperation='destination-in';g.drawImage(c.canvas,0,0);
 ctx.globalCompositeOperation='lighter';ctx.drawImage(c.glint,left,top,c.w,c.h);ctx.globalCompositeOperation='source-over';
}
export function vipStamp(ctx,c,left,top,mode,now){
 const high=mode==='high',live=high||mode==='medium',a=ctx.globalAlpha,level=c.level;
 if(live){
  top+=Math.sin(now/900)*(high?2.2:1.2);
  const x=left+c.w/2,y=top+c.h*.52,s=c.h*(high?.92:.8);
  if(high){
   const r=c.h*(.86+level*.018);ctx.save();ctx.translate(x,y);ctx.rotate(now/9000%(Math.PI*2));ctx.globalAlpha=a*Math.min(.62,.42+level*.03);ctx.drawImage(rays(c.color),-r,-r,2*r,2*r);ctx.restore();
  }
  ctx.globalAlpha=a*(.45+.2*Math.sin(now/760));ctx.drawImage(halo(c.color),x-s,y-s,2*s,2*s);ctx.globalAlpha=a;
 }
 ctx.drawImage(c.canvas,left,top,c.w,c.h);
 if(!live)return;
 const period=high?3400:6000,k=now%period/900;if(k<1)shine(ctx,c,left,top,k);
 if(!high)return;
 // Искры: вспыхивают по краю знака, с ростом VIP их больше; с шестого уровня ещё и поднимаются угольки.
 ctx.fillStyle='#fffbe2';
 for(let i=0,n=3+Math.ceil(level/2);i<n;i++){
  const t=now/1500+i*.618,q=Math.floor(t),f=t-q,seed=Math.sin((q*7+i*13)*12.9898)*43758.5453,u=seed-Math.floor(seed),v=(u*17)%1,e=Math.sin(f*Math.PI);
  ctx.globalAlpha=a*e;star(ctx,left+c.w*(u<.5?.04+u*.3:.81+(u-.5)*.3),top+c.h*(.2+v*.66),(c.far?3.4:5.4)*e);
 }
 if(level>5){ctx.fillStyle=c.color;for(let i=0;i<level-2;i++){const f=(now/2600+i*.377)%1;ctx.globalAlpha=a*(1-f)*.9;const x=left+c.w*(.1+.8*((i*.618)%1))+Math.sin(now/500+i)*3,r=1.7*(1-f*.5);ctx.fillRect(x-r/2,top+c.h*(.92-f*1.05),r,r)}}
 ctx.globalAlpha=a;
}
