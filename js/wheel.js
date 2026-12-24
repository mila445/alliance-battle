// Рулетка: круг, анимация и шансы. Приз решает сервер, здесь только показ.
let angle=0;
export const tones=['#33454d','#2c5d7d','#6b468f','#c78b22'];
export function disc(prizes,icon){
 const step=360/prizes.length;
 const paint=prizes.map((p,i)=>{const c=tones[p.tier];return c+' '+(i*step+.6)+'deg '+((i+1)*step-.6)+'deg,#e8c67c '+((i+1)*step-.6)+'deg '+((i+1)*step+.6)+'deg'}).join(',');
 return '<div class="wheelBox"><i class="wheelPin"></i><div class="wheelDisc" style="background:conic-gradient(from '+(-step/2)+'deg,'+paint+');transform:rotate('+angle+'deg)">'+
  prizes.map((p,i)=>'<span style="transform:rotate('+i*step+'deg)"><i>'+icon(p)+'</i></span>').join('')+'</div><i class="wheelHub"></i></div>';
}
// Останавливается ровно на выпавшем секторе. onTick — щелчок при смене сектора.
export async function roll(box,at,count,onTick){
 const el=box?.querySelector('.wheelDisc');
 const from=angle%360,to=from+360*5+((360-at*360/count-from)%360+360)%360;
 angle=to;
 if(!el||!el.animate)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.style.transform='rotate('+to+'deg)';return}
 const ms=3600,ease=t=>1-(1-t)**3,start=performance.now();let last=-1;
 await new Promise(done=>{
  const frame=now=>{
   const t=Math.min(1,(now-start)/ms),a=from+(to-from)*ease(t),sector=Math.floor(a/(360/count));
   if(!el.isConnected)return done();
   el.style.transform='rotate('+a+'deg)';
   if(sector!==last&&t<1){last=sector;onTick?.()}
   t<1?requestAnimationFrame(frame):done();
  };
  requestAnimationFrame(frame);
  // Свёрнутая вкладка кадров не рисует, ждать её вечно нельзя.
  setTimeout(done,ms+1500);
 });
}
