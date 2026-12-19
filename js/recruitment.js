import { stats } from './vehicles.js';
// Данные от Worker. Выбранный боец сохраняется при обновлении баланса.
let selected = null, owned = false;
export function resetRoster() { selected = null; owned = false; }

export function recruitment(S, tab, counts, fmt, now, RES, busy, barracks=false) {
  const level = S.lv.voenkomat, cost = S.costs.voenkomat;
  const troops = S.units.filter(u => S.army[u.id] > 0);
  if (!troops.length) owned = false;
  const units = owned ? troops : S.units;
  const total = troops.reduce((sum,u) => sum + S.army[u.id], 0);
  if (!units.some(u => u.id === selected)) selected = (troops[0] || units[0])?.id;
  const info = tab === 'info';
  const buy = purchase(fmt,now,RES,busy);
  let html = `<div class="vkHead"><h3>${barracks?'Казарма':'Военкомат'}</h3><span>${barracks?'Военкомат · ':''}Ур. ${level} / 30</span>
    <button class="x" data-a="close" aria-label="Закрыть">×</button></div>
    <div class="tabs"><button data-a="info" aria-pressed="${info}">${barracks?'Военкомат':'Здание'}</button>
    <button data-a="hireTab" aria-pressed="${!info}">Бойцы · ${fmt(total)}</button></div>`;
  if (info) {
    const next = S.units.filter(u=>u.vk>level).sort((a,b)=>a.vk-b.vk)[0];
    html += `<p>Нанимайте бойцов для защиты базы и походов. С каждым новым типом бойцов меняется состав доступных отрядов.</p>
      <div class="unlock">${next ? `<img alt="" src="img/units/${next.id}.jpg"><div><small>Откроется на уровне ${next.vk}</small><b>${next.name}</b></div>` : 'Все подразделения открыты'}</div>`;
    return html + (cost === null ? '<p>Достигнут максимальный уровень</p>' :
      '<h4>Стоимость улучшения</h4>'+buy('up','Улучшить до уровня '+(level+1),{fuel:cost,energy:cost,food:cost}));
  }
  html += `<div class="filters"><button data-a="all" aria-pressed="${!owned}">Все · ${S.units.length}</button>
    <button data-a="owned" aria-pressed="${owned}" ${troops.length?'':'disabled'}>В армии · ${troops.length}</button></div>
    <div class="deck">`;
  for (const u of units) {
    const locked=level<u.vk, n=counts[u.id]||1;
    const costs=Object.fromEntries(Object.entries(u.cost).map(([r,v])=>[r,v*n]));
    html += `<article data-id="${u.id}" class="unit${locked?' lock':''}">
      <div class="portrait"><img draggable="false" alt="" src="img/units/${u.id}.jpg">
      <div><b>${u.name}</b><span>В строю · ${fmt(S.army[u.id]||0)}</span>${stats(u.stats)}</div></div>
      ${locked ? `<p>Для найма нужен военкомат уровня ${u.vk}</p>` :
      `<div class="amount">Количество<button data-a="n-" data-u="${u.id}" aria-label="Меньше" ${n===1?'disabled':''}>−</button>
        <strong>${n}</strong><button data-a="n+" data-u="${u.id}" aria-label="Больше" ${n===100?'disabled':''}>+</button></div>`+
      buy('hire','Нанять × '+n,costs,u.id)}
    </article>`;
  }
  return html+`</div><div class="pager"><button data-a="prev" aria-label="Предыдущий боец">‹</button>
    <span aria-live="polite"></span><button data-a="next" aria-label="Следующий боец">›</button></div>`;
}

export function bindDeck(sheet) {
  const deck=sheet.querySelector('.deck');
  if (!deck) return;
  const cards=Array.from(deck.children);
  const pager=sheet.querySelector('.pager span');
  function update(i) {
    if (!cards[i] || !deck.isConnected) return;
    selected=cards[i].dataset.id;
    pager.textContent=(i+1)+' / '+cards.length;
    cards.forEach((card,k)=>{card.inert=k!==i;});
  }
  function show(i) {
    const index=(i+cards.length)%cards.length;
    deck.scrollLeft=deck.clientWidth*index;
    update(index);
  }
  const index=()=>cards.findIndex(c=>c.dataset.id===selected);
  show(Math.max(0,index()));
  deck.onscroll=()=>update(Math.round(deck.scrollLeft/deck.clientWidth));
  sheet.querySelector('[data-a=prev]').onclick=()=>show(index()-1);
  sheet.querySelector('[data-a=next]').onclick=()=>show(index()+1);
  sheet.querySelector('.pager').hidden=cards.length<2;
}
export function filterRoster(value) { owned=value; selected=null; }

export function purchase(fmt,now,RES,busy) {
  function price(costs) {
    return '<div class="prices">' + Object.entries(costs).map(([r,c]) =>
      `<div><small>${RES[r].icon} ${RES[r].name}</small><strong class="${now(r)<c?'no':''}">${fmt(c)}</strong></div>`).join('') + '</div>';
  }
  function buy(action,caption,costs,id='') {
    const missing = Object.entries(costs).filter(([r,v])=>now(r)<v);
    return `${price(costs)}<button class="btn" data-a="${action}" data-u="${id}" ${busy||missing.length?'disabled':''}>${caption}</button>` +
      (missing.length ? '<div class="lack">Не хватает ' + missing.map(([r,v]) => fmt(Math.ceil(v-now(r)))+' '+RES[r].gen).join(', ')+'</div>' : '');
  }
  return buy;
}
