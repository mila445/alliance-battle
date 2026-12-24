// Рулетка: круг, анимация и шансы. Приз решает сервер, здесь только показ.
let angle=0;
export const tones=['#33454d','#2c5d7d','#6b468f','#c78b22'];
export function disc(prizes,icon){
 const step=360/prizes.length;
 const paint=prizes.map((p,i)=>{const c=tones[p.tier];return c+' '+(i*step+.6)+'deg '+((i+1)*step-.6)+'deg,#e8c67c '+((i+1)*step-.6)+'deg '+((i+1)*step+.6)+'deg'}).join(',');
 return '<div class="wheelBox"><i class="wheelPin"></i><div class="wheelDisc" style="background:conic-gradient(from '+(-step/2)+'deg,'+paint+');transform:rotate('+angle+'deg)">'+
  prizes.map((p,i)=>'<span style="transform:rotate('+i*step+'deg)"><i>'+icon(p)+'</i></span>').join('')+'</div><i class="wheelHub"></i></div>';
}
// Колесо-моделька на базе: золотой обод с лампочками на стойке, медленно крутится само.
export function wheelModel(mark=''){
 const n=8,p=(r,a)=>[(40+r*Math.sin(a)).toFixed(1),(38+r*Math.cos(a)).toFixed(1)].join(' '),turn=2*Math.PI/n;
 const slices=Array.from({length:n},(_,i)=>'<path d="M40 38L'+p(27,i*turn)+'A27 27 0 0 0 '+p(27,(i+1)*turn)+'Z" fill="'+tones[[3,0,1,2,0,1,0,2][i]]+'" stroke="#e8c67c" stroke-width="1"/>').join('');
 const lamps=Array.from({length:12},(_,i)=>{const [x,y]=p(30.5,i*Math.PI/6).split(' ');return '<circle cx="'+x+'" cy="'+y+'" r="1.7" fill="'+(i%2?'#fff3c0':'#8fe6ff')+'"/>'}).join('');
 const svg='<svg aria-hidden="true" viewBox="0 0 80 92"><defs><linearGradient id="fwRim" x2="0" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#c98f35"/><stop offset="1" stop-color="#6d4413"/></linearGradient><linearGradient id="fwLeg" x2="1"><stop stop-color="#6b7a84"/><stop offset=".5" stop-color="#36444d"/><stop offset="1" stop-color="#1a242a"/></linearGradient></defs>'+
  '<ellipse cx="40" cy="87" rx="29" ry="4.500" fill="#0008"/><path d="M34 40L18 86H28L40 52L52 86H62L46 40Z" fill="url(#fwLeg)" stroke="#0d1418"/><path d="M14 82H66L69 88H11Z" fill="url(#fwLeg)" stroke="#d2a557"/>'+
  '<circle cx="40" cy="38" r="34" fill="url(#fwRim)" stroke="#1a1208"/><g class="fwSpin"><circle cx="40" cy="38" r="28.500" fill="#1a2126"/>'+slices+lamps+'</g>'+
  '<circle cx="40" cy="38" r="8.500" fill="url(#fwRim)" stroke="#1a1208"/><path d="M40 31.500L42 36L46.500 36.400L43 39.300L44.100 43.800L40 41.300L35.900 43.800L37 39.300L33.500 36.400L38 36Z" fill="#5b340b"/>'+
  '<path d="M33 0H47L40 13Z" fill="#ffe08a" stroke="#4d2f0a"/><path d="M14 22A32 32 0 0 1 40 6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/></svg>';
 return svg.replace(/fw(Rim|Leg)/g,'fw$1'+mark);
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
