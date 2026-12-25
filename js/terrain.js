// Ставит на площадку базы текстуру потрескавшейся земли.
import { pad, THREE, ground } from './core.js';
import { crackedSoilTexture } from './soil.js';
import { winter, bare, snowTexture } from './winter.js';

const soil = winter ? snowTexture('pad', 2.2) : crackedSoilTexture(512, 14);
if (winter) { bare(pad.material); pad.material.roughness = .62; } else
soil.repeat.set(8, 8);   // плитка трещины примерно 0.45 метра
pad.material.color.set(0xffffff);
pad.material.map = soil;
if (!winter) pad.material.bumpMap = soil;
pad.material.bumpScale = 0.25;
pad.material.needsUpdate = true;

// A repeatable tile with ridges, wind-blown grit and a pair of staggered tracks.
let seed=792;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function sand(){
 if(winter){ground.material.map=snowTexture('ground',5);ground.material.needsUpdate=true;return}
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle='#fff1d5';ctx.fillRect(0,0,512,512);
 for(let j=-2;j<34;j++){
  for(let i=0;i<2;i++){
   ctx.beginPath();
   for(let x=0;x<=512;x+=4){
    const a=x*Math.PI/256,b=j*Math.PI/16;
    ctx.lineTo(x,j*16+Math.sin(3*a+b)*6+Math.sin(a+2*b)*10+Math.cos(9*a-b)*1.7+i*2);
   }
   ctx.lineWidth=i?2:3;ctx.strokeStyle=i?'#fff9e999':'#a4612428';ctx.stroke();
  }
 }
 for(let j=0;j<12000;j++){
  const x=rand()*512,y=rand()*512,r=j<125?1+rand()*3:rand()*1.6;
  ctx.fillStyle=j<125?'#73472577':'#78491b35';ctx.fillRect(x,y,r*1.35,r);
  ctx.fillStyle='#ffffff85';ctx.fillRect(x,y-1,r,.9);
 }
 for(let j=0;j<64;j++){
  const y=j*8,a=y*Math.PI/256;
  for(const side of [-1,1]){
   ctx.save();ctx.translate(247+Math.sin(a)*48+side*27,y);ctx.rotate(-.51*Math.cos(a));
   ctx.fillStyle='#88461b40';ctx.fillRect(-7,-2,14,5);ctx.fillStyle='#fffcde99';ctx.fillRect(-7,-3,14,1);
   ctx.restore();
  }
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(16,16);
 ground.material.map=tex;ground.material.needsUpdate=true;
}
if(new URLSearchParams(location.search).get('base')==='2')sand();
