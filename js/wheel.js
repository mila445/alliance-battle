// Рулетка: круг, анимация и шансы. Приз решает сервер, здесь только показ.
let angle=0;
export const tones=['#45552e','#1d5185','#4a3da6','#c9951f'];
export function disc(prizes,icon){
 const step=360/prizes.length;
 const paint=prizes.map((p,i)=>{const c=tones[p.tier];return c+' '+(i*step+.6)+'deg '+((i+1)*step-.6)+'deg,#b9a27a '+((i+1)*step-.6)+'deg '+((i+1)*step+.6)+'deg'}).join(',');
 return '<div class="wheelBox"><div class="wheelDisc" style="background:conic-gradient(from '+(-step/2)+'deg,'+paint+');transform:rotate('+angle+'deg)">'+
  prizes.map((p,i)=>'<span style="transform:rotate('+i*step+'deg)"><i>'+icon(p)+'</i></span>').join('')+'</div><img class="wheelRim" alt="" src="img/wheel/rim.webp"><img class="wheelHub" alt="" src="img/wheel/hub.webp"></div>';
}
// Колесо-моделька на базе и в баннере, по картинке Куна: корпус стоит, круг под ним крутится (img/wheel).
export const wheelModel=()=>'<span class="fw" aria-hidden="true"><img class="fwSpin" alt="" src="img/wheel/disc.webp"><img class="fwBody" alt="" src="img/wheel/body.webp"></span>';
// Кнопка рулетки на базе, тоже по картинке Куна: рамка стоит, круг крутится, лампочки мигают, пробегает блик.
export const wheelButton=()=>'<span class="fb" aria-hidden="true"><img class="fwSpin" alt="" src="img/wheel/button-disc.webp"><img class="fbCard" alt="" src="img/wheel/button.webp"><i class="lamps"></i><i class="lamps odd"></i><i class="shine"></i><em></em></span>';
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
