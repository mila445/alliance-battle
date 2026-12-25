// Рулетка: общий выключатель и счётчики. Прокруты считает сама база игрока (domain/engine.mjs), здесь только «включено» и итоги.
import {CONFIG as C} from '../domain/engine.mjs';
export function wheel(rows,exec,d,t){
 const w={on:false,sale:false,...JSON.parse(rows("SELECT value FROM settings WHERE key='wheel'")[0]?.value||'{}')};
 const save=()=>exec("INSERT OR REPLACE INTO settings VALUES('wheel',?)",JSON.stringify(w));
 if(d.act==='set'){
  if('on' in d){if(d.on&&!w.on)w.since=t;w.on=!!d.on}
  if('sale' in d)w.sale=!!d.sale;
  // Зимний вид игры для всех. Живёт здесь же: это такой же общий выключатель владельца.
  if('snow' in d)w.snow=!!d.snow;
  // Час удачи кончается сам. Повторное нажатие кнопки идущий час не продлевает.
  if('lucky' in d){if(!d.lucky)w.lucky=0;else if(w.on&&!(w.lucky>t))w.lucky=t+C.wheel.lucky.ms}
  save();
 }
 if(d.act==='log'){
  w.spins=(w.spins||0)+(d.spins||0);w.sold=(w.sold||0)+(d.sold||0);w.bought=(w.bought||0)+(d.bought||0);
  w.prizes=(w.prizes||0)+(d.prizes||0);
  w.won??={};for(const id of d.won||[])w.won[id]=(w.won[id]||0)+1;
  save();
 }
 return d.act==='get'?{on:w.on,sale:w.sale,lucky:w.lucky>t?w.lucky:0,...(w.snow?{snow:true}:{})}:w;
}
