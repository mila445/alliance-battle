export function stats(values=[]){
 return '<div class="traits">'+values.map((v,i)=>v?'<div>'+['Урон','Защита','Груз','Очки марша'][i]+' <strong>+'+v+'</strong></div>':'').join('')+'</div>';
}
export const roles=['Бронепикап','Снабжение','Броневик с прицепом','Лёгкий','Разведывательный','Средний','Пустынный','Штурмовой','Тяжёлый','Ночной','Ночной тяжёлый'];
export const picture=u=>/^\d+$/.test(u.id)?'img/vehicles/'+u.id+'.webp':'img/units/'+u.id+'.jpg';
