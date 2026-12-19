const fleet = [
  [10460,'Грузовик снабжения'], [10459,'Бронепикап'], [10468,'Броневик с прицепом'],
  [10467,'Лёгкий танк'], [10466,'Разведывательный танк'], [10465,'Средний танк'],
  [10469,'Пустынный танк'], [10470,'Штурмовой танк'], [10471,'Тяжёлый танк'], [10473,'Ночной танк'],
  [10474,'Ночной тяжёлый танк']
];
export function catalog(){
  return '<div class="deck fleet">'+fleet.map(([id,name],i)=>`<article data-id="${id}">
    <img src="img/vehicles/${id}.webp" alt="${name}" loading="lazy" decoding="async" draggable="false">
    <small>${i<3?'Машины':'Танки'}</small><b>${name}</b></article>`).join('')+
    '</div><div class="pager"><button data-a="prev" aria-label="Назад">‹</button><span aria-live="polite"></span><button data-a="next" aria-label="Далее">›</button></div>';
}
