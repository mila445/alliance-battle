// Каждая кнопка нажимается как клавиша. Класс держится не меньше 90 мс, чтобы было видно и быстрое касание.
let key=null,since=0;
function release(){
 if(!key)return;
 const el=key;key=null;
 setTimeout(()=>el.classList.remove('pressed'),Math.max(0,90-(performance.now()-since)));
}
addEventListener('pointerdown',e=>{
 release();
 const el=e.target.closest?.('button,summary');
 if(!el||el.disabled)return;
 key=el;since=performance.now();el.classList.add('pressed');
},{capture:true,passive:true});
for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,release,{capture:true,passive:true});
