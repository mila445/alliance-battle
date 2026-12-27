import {winter} from './winter.js';
import {layout,clearOf,radii} from './desert-layout.js';
import {CONFIG as C} from './map-config.js';
// Tiles use the same generator and site clearances as the ground scene.
export function radarLand(){
 const tiles=new Map(),edge=C.chunk,px=96;
 function tile(i,j,objects){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=px;
  const g=canvas.getContext('2d'),k=px/edge;
  g.scale(k,k);g.translate(-i*edge,-j*edge);
  const near=objects.filter(p=>p.x>=i*edge-14&&p.x<=(i+1)*edge+14&&p.y>=j*edge-14&&p.y<=(j+1)*edge+14);
  function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
  for(const p of layout(i,j)){
   if(!/^(pond|ridge|slab)/.test(p.kind)||!clearOf(p,near))continue;
   const r=radii[p.kind]*p.scale;
   g.save();g.translate(p.x,p.z);g.rotate(-p.angle);
   oval(.35,.65,r,r*.58,'#261c1788');
   if(p.kind==='pond'){
    oval(0,0,r,r*.67,winter?'#f4f9ff':'#768146');oval(0,0,r*.84,r*.54,winter?'#5f9fc4':'#128884');oval(0,-.38,r*.57,r*.31,winter?'#a5d6ee':'#2fbbb0');
    for(const x of [-.74,.49,.82]){
     g.save();g.translate(r*x,-r*.28);
     g.fillStyle='#442818';g.fillRect(-.15,-1.7,.3,2);g.translate(0,-1.7);
     for(let a=0;a<6;a++){g.rotate(1.047);oval(.63,0,.84,.24,winter?a%2?'#e9f3fb':'#2f5f55':a%2?'#abc552':'#405724')}
     g.restore();
    }
   }else{
    oval(0,0,r,r*.49,winter?'#4f5f6e':'#754230');oval(0,-.42,r*.94,r*.42,winter?'#8fa3b5':'#cb8651');
    oval(-.3,-.59,r*.63,r*.36,winter?'#66788a':'#8a4b31');oval(-.3,-1,r*.58,r*.32,winter?'#f2f8fe':'#e1aa70');
   }
   g.restore();
  }
  return canvas;
 }
 // Новые клетки рисуются по одной за кадр, а при новостях с сервера переделываются только те, где правда что-то сменилось:
 // раньше каждая сверка перерисовывала все сразу, и карта вздрагивала. Возвращает true, если что-то ещё не дорисовано.
 const around=(i,j,objects)=>{let s='';for(const p of objects)if(p.x>=i*edge-14&&p.x<=(i+1)*edge+14&&p.y>=j*edge-14&&p.y<=(j+1)*edge+14)s+=p.x+'/'+p.y+'/'+(p.type||p.l)+';';return s};
 return (g,x,z,range,k,c,objects,revision,size,budget=1)=>{
  let owed=false;
  for(let i=Math.max(0,Math.floor((x-range)/edge));i<=Math.min(Math.ceil(size/edge)-1,Math.floor((x+range)/edge));i++)
   for(let j=Math.max(0,Math.floor((z-range)/edge));j<=Math.min(Math.ceil(size/edge)-1,Math.floor((z+range)/edge));j++){
    const id=i+','+j;
    let t=tiles.get(id);
    if(t?.revision!==revision){
     const sign=around(i,j,objects);
     if(t?.sign===sign)t.revision=revision;
     else if(budget>0){
      budget--;if(!t&&tiles.size>=128)tiles.delete(tiles.keys().next().value);
      t={revision,sign,image:tile(i,j,objects)};tiles.set(id,t);
     }else owed=true;
    }
    if(t)g.drawImage(t.image,c+(i*edge-x)*k,c+(j*edge-z)*k,k*edge,k*edge);
   }
  return owed;
 };
}
