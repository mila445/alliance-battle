// Таблички баз на карте мира: портрет игрока из Telegram в броневой рамке, имя, уровень штаба и боевая мощь.
// Каждая табличка рисуется один раз и дальше кладётся на карту готовой картинкой, поэтому сотня баз ничего не стоит.
import {vipPicture,vipRatio} from './vip-mark.js';
export const tone={mine:'#4fffe0',friend:'#7dff8a',foe:'#ff5b4a',other:'#ffc861'};
const hues=['#a8552f','#3d6f8e','#5b7a35','#7b4f94','#a07a24','#2f7d72'];
const photos=new Map(),plates=new Map(),glows=new Map();
const trim=(m,limit)=>{while(m.size>limit)m.delete(m.keys().next().value)};
function photo(url){
 if(!/^https:\/\/(?:[a-z0-9-]+\.)*(?:t\.me|telegram\.org)\//i.test(url||''))return null;
 let i=photos.get(url);
 // Без crossOrigin: карту мы только показываем, пиксели назад не читаем.
 if(!i){i=new Image();i.decoding='async';i.referrerPolicy='no-referrer';i.src=url;photos.set(url,i);trim(photos,150)}
 return i.complete&&i.naturalWidth?i:null;
}
const octagon=(g,x,y,r,cut=.42)=>{const c=r*cut;g.beginPath();for(const [a,b] of [[-r+c,-r],[r-c,-r],[r,-r+c],[r,r-c],[r-c,r],[-r+c,r],[-r,r-c],[-r,-r+c]])g.lineTo(x+a,y+b);g.closePath()};
const letter=name=>[...String(name).replace(/^[@\s]+/,'')][0]?.toUpperCase()||'?';
const short=n=>n>=1e6?(n/1e6).toFixed(1).replace('.0','')+'M':n>=1e4?Math.floor(n/1e3)+'K':String(Math.round(n||0));
function portrait(g,x,y,r,p,img,color){
 g.save();octagon(g,x,y,r-1.5);g.clip();
 if(img){const k=Math.max(2*r/img.naturalWidth,2*r/img.naturalHeight);g.drawImage(img,x-img.naturalWidth*k/2,y-img.naturalHeight*k/2,img.naturalWidth*k,img.naturalHeight*k)}
 else{
  const base=hues[[...String(p.name)].reduce((n,c)=>n*31+c.codePointAt(0)>>>0,7)%hues.length],f=g.createLinearGradient(x,y-r,x,y+r);f.addColorStop(0,base);f.addColorStop(1,'#141d22');
  g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);g.fillStyle='#fff3d6';g.font='900 '+Math.round(r*1.05)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(letter(p.name),x,y+1);
 }
 const shade=g.createLinearGradient(x,y-r,x,y+r);shade.addColorStop(0,'#ffffff2e');shade.addColorStop(.4,'#ffffff00');shade.addColorStop(1,'#00000066');g.fillStyle=shade;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
 // Рамка: тёмная кромка, металл, тонкая линия цвета «свой / союзник / враг».
 const metal=g.createLinearGradient(x-r,y-r,x+r,y+r);metal.addColorStop(0,'#fff1c4');metal.addColorStop(.35,'#b98838');metal.addColorStop(.6,'#5d3c12');metal.addColorStop(1,'#f0c46b');
 g.lineJoin='round';g.lineWidth=Math.max(3,r*.27);g.strokeStyle='#0a1013';octagon(g,x,y,r-.5);g.stroke();
 g.lineWidth=Math.max(1.6,r*.15);g.strokeStyle=metal;octagon(g,x,y,r-.5);g.stroke();
 g.lineWidth=1.3;g.strokeStyle=color;octagon(g,x,y,r-2.6);g.stroke();
}
// size: full — портрет с табличкой, small — строчка, site — хозяин захваченной точки, face и tiny — один портрет, когда табличке нет места или карта далеко.
export function plate(p,size,ratio,words){
 const lone=size==='tiny'||size==='face';
 const img=photo(p.photo),color=tone[p.side],key=[size,ratio,p.name,p.l,p.side,size==='full'?short(p.might):'',img?p.photo:'',words,size==='tiny'?'':p.vip+'/'+!!vipPicture(p.vip||0)].join('|');
 let c=plates.get(key);if(c)return c;
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 const font=size==='full'||size==='site'?'800 12px system-ui':'700 11px system-ui';g.font=font;
 let name=String(p.name);const room=size==='full'?122:104;
 if(!lone&&g.measureText(name).width>room){while(name.length>2&&g.measureText(name+'…').width>room)name=name.slice(0,-1);name+='…'}
 const line=words+' '+short(p.might);let extra=0;if(size==='full'){g.font='700 10px system-ui';extra=g.measureText(line).width;g.font=font}
 const R=size==='full'?20:size==='face'||size==='site'?15:size==='small'?11:10,pad=lone?3:4;
 // Знак VIP сидит на правом краю таблички и на углу одинокого портрета. Виден у всех, с нулевого уровня.
 const medal=size!=='tiny'&&p.vip!=null?vipPicture(p.vip):null,mh=size==='full'?47:size==='site'?33:size==='face'?24:27,badge=size!=='tiny'&&p.vip!=null,mw=badge?mh*vipRatio[p.vip]:0,seat=badge?mw-(size==='full'?7:size==='face'?9:5):0;
 const w=lone?2*R+2*pad+seat:seat+Math.ceil(2*R+Math.max(g.measureText(name).width,extra)+(size==='full'?25:17)),h=size==='full'?48:2*R+2*pad;
 canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);g.scale(ratio,ratio);
 const x=R+pad,y=size==='full'?R+pad-1:h/2;
 if(!lone){
  const top=size==='full'?y-15:size==='site'?y-11.5:y-9.5,H=size==='full'?30:size==='site'?23:19,cut=size==='full'?8:5,left=x,right=w-3-mw*.45;
  const shape=()=>{g.beginPath();g.moveTo(left,top);g.lineTo(right-cut,top);g.lineTo(right,top+cut);g.lineTo(right,top+H);g.lineTo(left,top+H);g.closePath()};
  const steel=g.createLinearGradient(0,top,0,top+H);steel.addColorStop(0,'#34454ef5');steel.addColorStop(.5,'#1a262df5');steel.addColorStop(1,'#0c1317f5');
  shape();g.fillStyle=steel;g.fill();g.lineWidth=2.6;g.strokeStyle='#070c0f';g.stroke();g.lineWidth=1.1;g.strokeStyle='#d9a44c';g.stroke();
  g.fillStyle=color;g.fillRect(left+R,top+H-1.6,right-left-R-1,1.6);
  const tx=x+R+6;g.textAlign='left';g.textBaseline='middle';g.shadowColor='#000';g.shadowBlur=2;
  g.font=font;g.fillStyle=p.side==='other'?'#fff6de':color;g.fillText(name,tx,size==='full'?top+9.5:y+.5);
  if(size==='full'){g.font='700 10px system-ui';g.fillStyle='#ffd27d';g.fillText(line,tx,top+21.5)}
  g.shadowBlur=0;
 }
 portrait(g,x,y,R,p,img,color);
 if(size==='full'){
  // Уровень штаба — жетон под портретом.
  const text=String(p.l||1),lw=Math.max(17,g.measureText(text).width+11),ly=y+R;
  g.beginPath();g.moveTo(x-lw/2+3,ly-6);g.lineTo(x+lw/2-3,ly-6);g.lineTo(x+lw/2,ly);g.lineTo(x+lw/2-3,ly+6);g.lineTo(x-lw/2+3,ly+6);g.lineTo(x-lw/2,ly);g.closePath();
  const gold=g.createLinearGradient(0,ly-6,0,ly+6);gold.addColorStop(0,'#ffe9a8');gold.addColorStop(1,'#c4872a');g.fillStyle=gold;g.fill();g.lineWidth=1.4;g.strokeStyle='#1d1206';g.stroke();
  g.font='900 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#2b1a04';g.fillText(text,x,ly+.5);
 }
 let vip=null;
 if(medal){vip={level:p.vip||0,x:w-mw-1,y:lone?h-mh:(h-mh)/2,w:mw,h:mh};g.imageSmoothingQuality='high';g.shadowColor='#000a';g.shadowBlur=4*ratio;g.drawImage(medal,vip.x,vip.y,mw,mh);g.shadowBlur=0}
 c={canvas,w,h,x,y,R,color,vip};plates.set(key,c);trim(plates,120);return c;
}
function halo(color){
 let c=glows.get(color);if(c)return c;
 c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),f=g.createRadialGradient(48,48,20,48,48,48);
 f.addColorStop(0,color);f.addColorStop(.45,color+'66');f.addColorStop(1,color+'00');g.fillStyle=f;g.fillRect(0,0,96,96);glows.set(color,c);return c;
}
// left, top — угол таблички. live — высокая графика: рамка дышит светом, у своей базы и союзников по ней бежит искра.
export function stamp(ctx,c,left,top,live,now,side){
 const x=left+c.x,y=top+c.y;
 if(live){
  const a=ctx.globalAlpha,s=c.R*1.75;ctx.globalAlpha=a*(.5+.32*Math.sin(now/(side==='foe'?330:720)+left*.013));
  ctx.drawImage(halo(c.color),x-s,y-s,2*s,2*s);ctx.globalAlpha=a;
 }
 ctx.drawImage(c.canvas,left,top,c.w,c.h);
 if(live&&(side==='mine'||side==='friend')){
  const r=c.R-.5,per=8*r-4*r*.42*(2-Math.SQRT2);ctx.save();ctx.lineCap='round';
  ctx.setLineDash([9,per-9]);ctx.lineDashOffset=-(now/22%per);octagon(ctx,x,y,r);
  ctx.lineWidth=5;ctx.strokeStyle=c.color+'66';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fffbe2';ctx.stroke();ctx.restore();
 }
}
