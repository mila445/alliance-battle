import { stats, roles, picture } from './vehicles.js';
// Данные от Worker. Выбранный боец сохраняется при обновлении баланса.
let selected = null, owned = false;
export function resetRoster() { selected = null; owned = false; }

export const shops={
 voenkomat:{title:'Военкомат',field:'units',action:'hire'},
 factory:{title:'Танковый завод',field:'fleet',action:'build'},
 hospital:{title:'Госпиталь',field:'medical',action:'medical'}
};
export function selectUnit(id){owned=false;selected=id;}
export function recruitment(S, tab, counts, fmt, now, RES, busy, key='voenkomat') {
  const vehicle=key==='factory',medical=key==='hospital';
  const {title,field,action}=shops[key];
  const level=S.lv[key],cost=S.costs[key],list=S[field];
  const room=kind=>Math.max(0,S.space.max[kind]-S.space.used[kind]);
  const troops = list.filter(u => S.army[u.id] > 0);
  if (!troops.length) owned = false;
  const units = owned ? troops : list;
  const total = troops.reduce((sum,u) => sum + S.army[u.id], 0);
  if (!units.some(u => u.id === selected)) selected = (units.filter(u=>u.available).at(-1)||units[0])?.id;
  const info = tab === 'info';
  const buy = purchase(fmt,now,RES,busy,S);
  let html = `<div class="vkHead"><h3>${title}</h3><span>Ур. ${level} / 30</span>
    <button class="x" data-a="close" aria-label="Закрыть">×</button></div>
    <div class="tabs"><button data-a="info" aria-pressed="${info}">Здание</button>
    <button data-a="${vehicle?'stats':'hireTab'}" aria-pressed="${!info&&tab!=='wounded'}">${medical?'Найм':vehicle?'Техника':'Бойцы'} · ${fmt(total)}</button>
    ${medical?'<button data-a="wounded" aria-pressed="'+(tab==='wounded')+'">Раненые</button>':''}</div>`;
  if(medical&&tab==='wounded'){
    const rows=[...S.units,...S.medical].filter(u=>S.wounded[u.id]>0).map(u=>'<div class="row"><span>'+u.name+'</span><strong>'+fmt(S.wounded[u.id])+'</strong></div>');
    return html+'<div class="summary"><h4>Раненые войска</h4>'+(rows.join('')||'<p>Пусто</p>')+'</div>';
  }
  const latest=list.filter(u=>u.available).at(-1);
  if (info) {
    const next = list.filter(u=>u.vk>level).sort((a,b)=>a.vk-b.vk)[0];
    const free=room(vehicle?'vehicles':'troops');
    html += `<p>${medical?'Нанимайте медиков и экипажи эвакуации. Медик занимает место бойца, машины и вертолёты — техники.':vehicle?'Производите транспорт и танки. Новые модели открываются с уровнем завода.':'Нанимайте бойцов для защиты базы и походов.'} ${medical?'':('Свободных мест в казарме — '+fmt(free)+'.')}</p>
      <div class="unlock">${next ? `<img alt="" src="${picture(next)}"><div><small>Откроется на уровне ${next.vk}</small><b>${next.name}</b></div>` : 'Всё открыто'}</div>`;
    if(latest&&level>1)html+='<div class="links"><button data-a="choose" data-u="'+latest.id+'">Доступно · '+latest.name+' ›</button></div>';
    return html + (cost === null ? '<p>Достигнут максимальный уровень</p>' :
      '<h4>Стоимость улучшения</h4>'+buy('up','Улучшить до уровня '+(level+1),{fuel:cost,energy:cost,food:cost}));
  }
  html += `<div class="filters"><button data-a="all" aria-pressed="${!owned}">Все · ${list.length}</button>
    <button data-a="owned" aria-pressed="${owned}" ${troops.length?'':'disabled'}>В армии · ${troops.length}</button></div>
    <div class="deck${vehicle?' fleet':''}">`;
  for (const u of units) {
    const locked=!u.available,free=room(u.kind),n=counts[u.id]||1;
    const costs=Object.fromEntries(Object.entries(u.cost).map(([r,v])=>[r,v*n]));
    html += `<article data-id="${u.id}" class="unit${locked?' lock':''}">
      <div class="portrait"><img draggable="false" alt="${u.name}" src="${picture(u)}" decoding="async" loading="lazy">
      <div>${vehicle?'<small>'+roles[list.indexOf(u)]+'</small>':medical?'<small>'+u.role+'</small>':''}<b>${u.name}</b><span>В строю · ${fmt(S.army[u.id]||0)}</span>${medical?'<p>'+ (u.kind==='troops'?'Место бойца':'Место техники')+'</p>':stats(u.stats)}</div></div>
      ${locked ? `<p>Нужен ${medical?'госпиталь':vehicle?'завод':'военкомат'} уровня ${u.vk}</p>` :
      `<div class="amount">Мест · ${fmt(free)}<button data-a="n-" data-u="${u.id}" aria-label="Меньше" ${n===1?'disabled':''}>−</button>
        <strong>${n}</strong><button data-a="n+" data-u="${u.id}" aria-label="Больше" ${n>=Math.min(100,free)?'disabled':''}>+</button></div>`+
      (n>free?'<div class="links"><button data-a="jump" data-key="barracks">Мало мест · Улучшить казарму</button></div>':buy(action,(vehicle?'Произвести':'Нанять')+' × '+n,costs,u.id))}
    </article>`;
  }
  return html+`</div><div class="pager"><button data-a="prev" aria-label="Назад">‹</button>
    <span aria-live="polite"></span><button data-a="next" aria-label="Далее">›</button></div>`;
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

export function purchase(fmt,now,RES,busy,S) {
  function price(costs) {
    return '<div class="prices">' + Object.entries(costs).map(([r,c]) =>
      `<div><small>${RES[r].icon} ${RES[r].name}</small><strong class="${now(r)<c?'no':''}">${fmt(c)}</strong></div>`).join('') + '</div>';
  }
  function buy(action,caption,costs,id='') {
    const missing = Object.entries(costs).filter(([r,v])=>now(r)<v);
    const storage=missing.some(([,v])=>v>S.cap);
    const reserve=missing.some(([r,v])=>v>S.cap-S.safe.res[r]);
    const hint=storage?'<div class="links"><button data-a="jump" data-key="warehouse">Цена выше лимита · К складу</button></div>':
      reserve?'<div class="links"><button data-a="jump" data-key="bunker">Верните запасы из бункера</button></div>':'';
    return `${price(costs)}<button data-need="${Object.entries(costs).map(([r,c])=>r+'='+c).join(',')}" class="btn" data-a="${action}" data-u="${id}" ${busy||missing.length?'disabled':''}>${caption}</button>` +
      (missing.length ? '<div class="lack">Не хватает ' + missing.map(([r,v]) => fmt(Math.ceil(v-now(r)))+' '+RES[r].gen).join(', ')+'</div>' : '')+hint;
  }
  return buy;
}
