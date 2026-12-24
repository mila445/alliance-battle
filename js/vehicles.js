import {sharp} from './hd.js';
export function stats(values=[]){
 return '<div class="traits">'+values.map((v,i)=>v?'<div>'+['Урон','Защита','Груз','Очки марша'][i]+' <strong>+'+v+'</strong></div>':'').join('')+'</div>';
}
export const roles=['Бронепикап','Снабжение','Броневик с прицепом','Лёгкий','Разведывательный','Средний','Пустынный','Штурмовой','Тяжёлый','Ночной','Ночной тяжёлый'];
const usual=u=>u.id?.startsWith('cmd')?'img/commanders/'+u.id+'.webp':u.scout||/^(drone|uav)\d$/.test(u.id)?'img/scouts/'+u.id+'.webp':u.category==='plane'||u.category==='rotor'?'img/cards/aviation/'+u.id+'.webp':['10446','10451','10453'].includes(u.id)?'img/medical/'+u.id+'.webp':/^\d+$/.test(u.id)?'img/vehicles/'+u.id+'.webp':'img/units/'+u.id+'.jpg';
// На высокой графике — та же карточка в полном качестве, если уже скачана (js/hd.js).
export const picture=u=>sharp(usual(u));
