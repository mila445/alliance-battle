export function stats(values=[]){
 return '<div class="traits">'+values.map((v,i)=>v?'<div>'+['Урон','Защита','Груз','Очки марша'][i]+' <strong>+'+v+'</strong></div>':'').join('')+'</div>';
}
const roles=['Бронепикап','Снабжение','Броневик с прицепом','Лёгкий','Разведывательный','Средний','Пустынный','Штурмовой','Тяжёлый','Ночной','Ночной тяжёлый'];
export function catalog(S,buy){
 return '<div class="deck fleet">'+S.fleet.map((u,i)=>`<article data-id="${u.id}">
 <div class="portrait"><img src="img/vehicles/${u.id}.webp" alt="${u.name}" loading="lazy" decoding="async" draggable="false">
 <div><small>${roles[i]}</small><b>${u.name}</b><span>В строю · ${S.army[u.id]||0}</span>${stats(u.stats)}</div></div>
 ${S.lv.factory<u.vk?'<p>Откроется на уровне завода '+u.vk+'</p>':'<h4>Стоимость производства</h4>'+buy('build','Произвести × 1',u.cost,u.id)}
 </article>`).join('')+'</div><div class="pager"><button data-a="prev" aria-label="Назад">‹</button><span aria-live="polite"></span><button data-a="next" aria-label="Далее">›</button></div>';
}
