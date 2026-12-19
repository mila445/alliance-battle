// Интерфейс экономики: полоска ресурсов вверху, панели зданий, найм в военкомате.
// Всё считает сервер (server/worker.js), здесь только показ и кнопки.
// Между обращениями к серверу числа плавно растут по скорости производства —
// так же, как в других стратегиях, без постоянных запросов.
// Вход: пока нет бота — гостем по id из браузера; в Телеграме дополнительно шлём initData.

import { recruitment, bindDeck, purchase, resetRoster, filterRoster } from './recruitment.js';
const API = 'https://alliance-battle.mi-la.workers.dev/api';
const RES = {
  fuel:   { icon: '⛽', name: 'Топливо', gen: 'топлива', src: '3 нефтяные качалки' },
  energy: { icon: '⚡', name: 'Энергия', gen: 'энергии', src: '3 ветрогенератора' },
  food:   { icon: '🍖', name: 'Еда',     gen: 'еды',     src: '3 полевые кухни' }
};
const BUILD = {
  pump:    { name: 'Топливная качалка', res: 'fuel' },
  wind:    { name: 'Ветрогенератор',    res: 'energy' },
  kitchen: { name: 'Полевая кухня',     res: 'food' }
};
const PAY = { pump: ['energy', 'food'], wind: ['fuel', 'food'], kitchen: ['fuel', 'energy'] };
const rate = l => 60 * 1.1 ** (l - 1);
const capOf = l => Math.round(2000 * 1.2 ** (l - 1) / 100) * 100;
const fmt = n => Math.floor(n).toLocaleString('ru-RU');

// ---------- кто играет ----------
function guestId() {
  try {
    let g = localStorage.getItem('ab_guest');
    if (!g) { g = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('ab_guest', g); }
    return g;
  } catch { return 'nostorage' + Math.floor(Math.random() * 1e9); }
}
const guest = guestId();
const initData = (window.Telegram && Telegram.WebApp && Telegram.WebApp.initData) || '';

// ---------- стили ----------
const css = document.createElement('style');
css.textContent = `
#hud{position:fixed;left:0;right:0;top:0;display:flex;gap:6px;padding:8px 8px 0;justify-content:center;
  font:600 13px sans-serif;color:#efe6c8;user-select:none;-webkit-user-select:none;z-index:5;pointer-events:none}
.chip{pointer-events:auto;position:relative;display:flex;align-items:center;gap:5px;padding:5px 9px 7px;
  background:rgba(20,22,26,.82);border:1px solid #5d6168;border-radius:10px;min-width:0}
.chip .bar{position:absolute;left:6px;right:6px;bottom:3px;height:3px;border-radius:2px;background:#3a3e45;overflow:hidden}
.chip .bar i{display:block;height:100%;background:#c9a24a}
.chip.full .bar i{background:#d9534f}
.chip small{color:#9a9480;font-weight:400}
#hud.off .chip{opacity:.5}
#sheet{position:fixed;left:0;right:0;bottom:0;max-height:62%;overflow:auto;z-index:6;box-sizing:border-box;width:min(100%,520px);margin:auto;overscroll-behavior:contain;touch-action:pan-y;
  background:rgba(18,20,24,.96);border-top:2px solid #c9a24a;border-radius:16px 16px 0 0;
  color:#e8e0c4;font:14px sans-serif;padding:14px 16px 18px;transform:translateY(105%);transition:transform .25s}
#sheet.open{transform:none}
#sheet:not(.open){visibility:hidden}
#sheet h3{padding-right:36px}
#sheet button,.chip{cursor:pointer}
#sheet .tabs{display:flex;gap:6px;margin:12px 0}
#sheet .tabs button{flex:1;padding:10px;background:#292d33;border:1px solid #454e59;color:#dad5c6;border-radius:9px;font-weight:bold}
#sheet .tabs [aria-pressed=true]{color:#f0d98a;border-color:#c9a24a}
@media(max-width:540px){
 #hud{font-size:11px;gap:3px;padding:6px 3px}
 #hud .chip{padding:6px 4px 8px;gap:2px;white-space:nowrap}
 #hud small{display:none}
 #sheet .unit{flex-wrap:wrap}
 #sheet .step{width:100%;justify-content:flex-end}
 #sheet .step button{min-height:40px;min-width:40px}
 #sheet .row{flex-wrap:wrap}
}
#sheet h3{margin:0 0 2px;color:#f0d98a;font-size:17px;letter-spacing:.5px}
#sheet .lv{color:#9a9480;margin-bottom:10px}
#sheet .row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #2c3036}
#sheet .x{position:absolute;right:12px;top:8px;background:none;border:0;color:#9a9480;font-size:24px}
#sheet .btn{width:100%;margin-top:12px;padding:12px;border-radius:10px;border:0;background:#c9a24a;color:#1a1a1a;font:bold 15px sans-serif}
#sheet .btn:disabled{background:#4a4d53;color:#8d8a80}
#sheet .no{color:#e07a72}
#toast{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:7;padding:8px 14px;border-radius:8px;
  background:rgba(20,22,26,.92);border:1px solid #c9a24a;color:#f0d98a;font:14px sans-serif;opacity:0;transition:opacity .3s;pointer-events:none}
#sheet.vk{inset:0;margin:auto;height:fit-content;max-height:88vh;max-height:88dvh;width:min(430px,94vw);padding:16px;border:1px solid #636353;border-radius:20px;background:linear-gradient(145deg,#29332f,#161e22 55%);box-shadow:0 0 0 100vmax #070d13aa,0 12px 36px #0007;font:15px system-ui;color:#f1f0e6;touch-action:auto;transition:none;font-variant-numeric:tabular-nums}
#sheet.vk *{box-sizing:border-box}
#sheet.vk h3{font-size:21px;padding:0;color:#fff}
#sheet.vk .vkHead{display:flex;align-items:center;gap:10px;min-height:40px}
#sheet.vk .vkHead span{color:#ffd27e;font-size:13px;font-weight:700}
#sheet.vk button{min-height:42px;font:inherit;font-weight:650}
#sheet.vk button:disabled{opacity:.6;cursor:default}
#sheet.vk .x{font-size:26px;width:42px;top:14px;color:#eee}
#sheet.vk p{line-height:1.5;color:#cbd5d2;margin:14px 0}
#sheet.vk h4{margin:18px 0 9px;font-size:14px}
#sheet.vk .unlock,#sheet.vk .portrait{display:flex;gap:16px;align-items:center;background:linear-gradient(115deg,#404f49,#263431);border-radius:13px;overflow:hidden}
#sheet.vk img{width:62px;height:82px;object-fit:cover;display:block}
#sheet.vk b{display:block;font-size:18px;margin:3px 0}
#sheet.vk small{color:#c4ccc8;font-size:12px}
#sheet.vk .prices{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#sheet.vk .prices div{padding:9px 0;background:#10181ba8;border-radius:9px;text-align:center}
#sheet.vk strong{display:block;margin-top:3px}
#sheet.vk .btn{background:#f4c56b;color:#20251e;min-height:48px}
#sheet.vk .btn:disabled{background:#535c59;color:#fff}
#sheet.vk .lack{font-size:13px;color:#ffaca0;margin-top:8px}
#sheet.vk .deck{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none}
#sheet.vk .deck::-webkit-scrollbar{display:none}
#sheet.vk .unit{flex:0 0 100%;min-width:0;display:block;scroll-snap-align:start;scroll-snap-stop:always;border:none;padding:0;opacity:1}
#sheet.vk .portrait img{width:34%;height:clamp(104px,19vh,168px);object-position:center 20%}
#sheet.vk .portrait b{font-size:20px}
#sheet.vk .portrait span{color:#f4cd83}
#sheet.vk .lock img{filter:grayscale(1)}
#sheet.vk .filters,#sheet.vk .amount,#sheet.vk .pager:not([hidden]){display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0}
#sheet.vk .pager{margin-bottom:0}
#sheet.vk .amount button,#sheet.vk .pager button,#sheet.vk .filters button{background:#303c40;border:1px solid #485656;border-radius:10px;color:#fff;font-size:21px;min-width:46px}
#sheet.vk .amount button:first-child{margin-left:auto}
#sheet.vk .amount strong{min-width:30px;text-align:center}
#sheet.vk .filters button{font-size:13px;flex:1;background:transparent;border:none;color:#b5c3c2}
#sheet.vk .filters [aria-pressed=true]{background:#35463e;color:#b9e7bf}
#sheet.vk .pager button{width:30%;font-size:27px}
#sheet.vk .pager span{color:#c3cfc9}
#sheet.vk.open~#toast{top:4px}
@media(max-height:680px){#sheet.vk{padding:10px;max-height:94dvh}#sheet.vk .tabs,#sheet.vk .filters{margin:4px 0}#sheet.vk .x{top:8px}}
#sheet.vk .vkHead{padding-right:40px;flex-wrap:wrap;gap:4px 10px}
#sheet.vk .vkHead h3{font-size:clamp(17px,5vw,21px)}
#sheet.vk .prices{grid-template-columns:repeat(auto-fit,minmax(30%,1fr))}
#sheet.vk .summary{border:1px solid #45554e;border-radius:12px;background:#1a2425;padding:6px 13px}
#sheet.vk .summary .row{padding:10px 0;align-items:center;flex-wrap:wrap;border-color:#35413e;font-size:14px}
#sheet.vk .summary .row:last-child{border:0}
#sheet.vk .summary strong{color:#f6d18b;margin:0}
#sheet.vk .meter{height:5px;background:#394846;border-radius:4px;overflow:hidden;margin-bottom:8px}
#sheet.vk .meter i{display:block;background:#d9af61;height:100%}
#sheet.vk .links{display:flex;gap:7px;margin-top:14px;flex-wrap:wrap}
#sheet.vk .links button{flex:1;background:#30403d;color:#f0d8a7;border:1px solid #57655e;border-radius:10px;padding:8px}
#sheet.vk .links button[aria-current=true]{border-color:#efbe64;color:#ffda90}
body:has(#sheet.open) #ctrl,body:has(#sheet.open) #label{visibility:hidden}
#sheet.vk .tabs button{padding:9px 4px}
`;
document.head.appendChild(css);

const hud = document.createElement('div');
hud.id = 'hud';
document.body.appendChild(hud);
const sheet = document.createElement('div');
sheet.id = 'sheet';
document.body.appendChild(sheet);
const toastEl = document.createElement('div');
toastEl.id = 'toast';
document.body.appendChild(toastEl);
let toastT = 0;
function toast(t) {
  toastEl.textContent = t;
  toastEl.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toastEl.style.opacity = 0), 2200);
}
// панель не должна двигать камеру
for (const ev of ['pointerdown', 'pointerup', 'wheel']) sheet.addEventListener(ev, e => e.stopPropagation());

// ---------- связь с сервером ----------
let S = null, got = 0, busy = false, syncing = false, revision = 0;
let offline = false, tab = 'info';
async function call(op, extra = {}) {
  const start = revision;
  const r = await fetch(API, {
    signal: AbortSignal.timeout(12000),
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guest, initData, op, ...extra })
  });
  const j = await r.json();
  if (start !== revision) return j;
  if (!r.ok || !j.state) throw new Error(j.error || 'Нет ответа сервера');
  offline = false;
  hud.classList.remove('off');
  if (j.state) { S = j.state; got = Date.now(); }
  return j;
}
async function sync() {
  if (syncing || busy) return;
  syncing = true;
  const start = revision;
  try { await call('state'); }
  catch (err) {
    if (start === revision) {
      offline = true;
      hud.classList.add('off');
      toast(err.message === 'Вход не подтверждён' ? err.message : 'Нет связи с сервером');
    }
  } finally { syncing = false; }
  draw();
  if (openKey && !busy) openPanel(openKey);
}
async function act(op, extra) {
  if (busy) return;
  previousPanel = "";
  busy = true;
  revision++;
  sheet.querySelectorAll('.btn,.hire').forEach(b => b.disabled = true);
  try {
    const j = await call(op, extra);
    if (!j.ok) toast(j.error || 'Не получилось');
    else toast(op === 'hire' ? 'Воины наняты' : 'Улучшено');
  } catch { offline = true; hud.classList.add('off'); toast('Проверьте связь и обновите данные'); }
  busy = false;
  previousPanel = '';
  draw();
  if (openKey) openPanel(openKey);
}

// текущее количество с учётом накопления с момента ответа сервера
function now(r) {
  if (!S) return 0;
  const v = S.res[r];
  if (v >= S.cap) return v;
  return Math.min(S.cap, v + S.perHour[r] * (Date.now() - got) / 3600000);
}

// ---------- полоска ресурсов ----------
function draw() {
  if (offline) { hud.innerHTML = '<button class="chip" style="color:inherit">Нет связи · Повторить</button>'; return; }
  if (!S) { hud.innerHTML = '<div class="chip">Загрузка…</div>'; return; }
  let h = '';
  for (const r in RES) {
    const v = now(r), p = Math.min(100, v / S.cap * 100);
    h += `<div class="chip${v >= S.cap ? ' full' : ''}" data-r="${r}">${RES[r].icon} ${fmt(v)}<small>/${fmt(S.cap)}</small><span class="bar"><i style="width:${p}%"></i></span></div>`;
  }
  h += `<div class="chip" data-r="stars">⭐ ${S.stars}</div>`;
  hud.innerHTML = h;
}
hud.addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (offline) return sync();
  if (!c || !S) return;
  const r = c.dataset.r;
  if (r === 'stars') return toast('Звёзды Telegram — покупка появится вместе с ботом');
  const R = RES[r];
  toast(`${R.name}: ${R.src}, +${fmt(S.perHour[r])} в час. Тратится на улучшения и найм.`);
});

// ---------- панели зданий ----------
let openKey = null, previousPanel = '';
const sites = {
  hq:['Командный центр','Отсюда можно следить за снабжением базы и численностью армии.','Управление','Центр базы'],
  clan:['Штаб клана','Место сбора союзников. Создание клана и вступление в альянс пока недоступны.','Координация','Связь с союзниками'],
  bunker:['Военный бункер','Укрытие для личного состава и запасов. Размещение войск и защита ресурсов пока недоступны.','Оборона','Бронированные ворота'],
  research:['Исследовательский центр','Лаборатория для разработки технологий базы. Исследования пока недоступны.','Наука','Голографический глобус'],
  intel:['Разведка','Радиолокационный пост для наблюдения за территорией. Отправка разведчиков пока недоступна.','Наблюдение','Вращающийся радар'],
  factory:['Танковый завод','Здесь показана сборка и выезд танка. Заказать технику для армии пока нельзя.','Бронетехника','Сборочный цех'],
  hangar:['Ангар авиации','Роботы собирают самолёт и готовят его к взлёту. Пополнение армии авиацией пока недоступно.','Авиация','4 робота-сборщика'],
  hospital:['Госпиталь','Медицинский комплекс с вертолётной площадкой. Лечение бойцов пока недоступно.','Медицина','Эвакуационный вертолёт'],
  tank:['Топливный резервуар','Здесь можно проверить запас топлива. Общий лимит хранения повышается при улучшении склада.','Снабжение','Топливо'],
  gun:['Орудие обороны','Одна из четырёх огневых точек по периметру базы. Боевой режим пока недоступен.','Оборона','Охрана периметра'],
  pump:['Топливная качалка','Добывает топливо для улучшения зданий и найма бойцов.'],
  wind:['Ветрогенератор','Вырабатывает энергию для развития базы и найма бойцов.'],
  kitchen:['Полевая кухня','Готовит еду для бойцов. Еда также нужна для улучшения зданий.'],
  warehouse:['Склад','Хранит топливо, энергию и еду. Если запас одного ресурса достигнет лимита, его производство остановится.']
};
function basePanel(b,i) {
  const [name,description,role,equipment]=sites[b];
  const production=BUILD[b], warehouse=b==='warehouse';
  const lv=production?S.lv[b][i]:warehouse?S.lv.warehouse:null;
  const count=production?3:b==='gun'?4:0;
  const info=tab==='info';
  const row=(k,v)=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`;
  const group=body=>`<div class="summary">${body}</div>`;
  const link=(key,title)=>`<button data-a="jump" data-key="${key}" aria-current="${openKey===key}">${title}</button>`;
  const army=Object.values(S.army).reduce((a,n)=>a+n,0);
  const reserves=keys=>group(keys.map(k=>row(RES[k].icon+' '+RES[k].name,fmt(now(k))+' / '+fmt(S.cap))+
    `<div class="meter"><i style="width:${Math.min(100,now(k)*100/S.cap)}%"></i></div>`).join(''));
  let html=`<div class="vkHead"><h3>${name}${count?' №'+(i+1):''}</h3>${lv?'<span>Ур. '+lv+' / 30</span>':''}
    <button class="x" data-a="close" aria-label="Закрыть">×</button></div>
    <div class="tabs"><button data-a="info" aria-pressed="${info}">Здание</button>
    <button data-a="stats" aria-pressed="${!info}">${production?'Выработка':warehouse||b==='tank'?'Запасы':'Сводка базы'}</button></div>`;
  if(info){
    html+='<p>'+description+'</p>';
    if(lv){
      const cost=production?S.costs[b][i]:S.costs.warehouse;
      const value=l=>production?fmt(rate(l))+' / ч':fmt(capOf(l));
      html+=group(row(production?RES[production.res].name:'Лимит на ресурс',value(lv))+
        (cost===null?'':row('После улучшения',value(lv+1))));
      if(cost===null) html+='<p>Максимальный уровень</p>';
      else {
        const costs=Object.fromEntries((production?PAY[b]:Object.keys(RES)).map(k=>[k,cost]));
        html+='<h4>Стоимость улучшения</h4>'+purchase(fmt,now,RES,busy)('up','Улучшить до уровня '+(lv+1),costs);
      }
    }else{
      html+=group(row('Назначение',role)+row('Объект',equipment)+(b==='hq'?row('В строю',fmt(army)):'')); 
    }
  }else if(production){
    const r=production.res;
    html+=group(row('За час',fmt(rate(lv)))+row('За сутки',fmt(rate(lv)*24))+row('Все три здания',fmt(S.perHour[r])+' / ч'));
    html+='<h4>На складе</h4>'+reserves([r]);
    if(now(r)>=S.cap) html+='<p>Склад заполнен. Потратьте ресурс или улучшите склад.</p>';
  }else {
    html+=reserves(b==='tank'?['fuel']:Object.keys(RES));
    html+=group(b==='tank'?row('Добыча в час',fmt(S.perHour.fuel)):row('Бойцов в строю',fmt(army))+row('Уровень склада',S.lv.warehouse));
  }
  if(count) html+='<div class="links">'+Array.from({length:count},(_,k)=>link(b+':'+k,'№ '+(k+1))).join('')+'</div>';
  if(!info || (!lv && !count)) html+='<div class="links">'+(warehouse?link('hq','Штаб'):link('warehouse','Склад'))+link('voenkomat','Военкомат')+'</div>';
  return html;
}

function openPanel(key) {
  sheet.classList.add('vk');
  sheet.dataset.key = key;
  if (key !== openKey) {
    resetRoster();
    sheet.scrollTop = 0;
    tab = key === 'barracks' ? 'hire' : 'info';
  }
  openKey = key;
  if (!S || offline) {
    previousPanel = "";
    sheet.innerHTML = '<button class="x" data-a="close">×</button>' +
      (offline ? '<button class="btn" data-a="retry">Повторить загрузку</button>' : 'Загрузка…');
    sheet.classList.add('open');
    return;
  }
  if (key === 'barracks') key = 'voenkomat';
  const [b, iStr] = key.split(':');
  const i = Number(iStr) || 0;
  const markup = b==='voenkomat'
    ? recruitment(S,tab,hireN,fmt,now,RES,busy,openKey==='barracks')
    : basePanel(b,i);
  // Фоновая синхронизация не должна прерывать прокрутку или сбрасывать фокус.
  if (markup === previousPanel && sheet.classList.contains('open')) return;
  previousPanel = markup;
  sheet.innerHTML = markup;
  sheet.classList.add('open');
  if (b === 'voenkomat') bindDeck(sheet);
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
}
function closePanel() {
  openKey = null;
  sheet.classList.remove('open');
  document.getElementById('hint').style.display = '';
}
const hireN = {};
sheet.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t) return;
  const a = t.dataset.a;
  const [b, iStr] = (openKey === 'barracks' ? 'voenkomat' : openKey || '').split(':');
  if (a === 'jump') return openPanel(t.dataset.key);
  if (a === 'stats') { tab='stats'; sheet.scrollTop=0; return openPanel(openKey); }
  if (a === 'all' || a === 'owned') {
    filterRoster(a === 'owned');
    return openPanel(openKey);
  }
  if (a === 'retry') return sync();
  if (a === 'info' || a === 'hireTab') {
    tab = a === 'info' ? 'info' : 'hire';
    sheet.scrollTop = 0;
    return openPanel(openKey);
  }
  if (a === 'close') return closePanel();
  if (a === 'up') return act('upgrade', { b, i: Number(iStr) || 0 });
  const u = t.dataset.u;
  if (a === 'n+' || a === 'n-') {
    const steps = [1, 5, 10, 25, 50, 100];
    const k = steps.indexOf(hireN[u] || 1);
    hireN[u] = steps[Math.max(0, Math.min(steps.length - 1, k + (a === 'n+' ? 1 : -1)))];
    return openPanel(openKey);
  }
  if (a === 'hire') return act('hire', { unit: u, n: hireN[u] || 1 });
});

// нажатие на здание (labels.js шлёт событие с ключом здания)
window.addEventListener('building', e => {
  if (e.detail && e.detail.key) openPanel(e.detail.key);
  else closePanel();
});

window.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
// ---------- запуск ----------
draw();
sync();
setInterval(sync, 60000);
setInterval(() => { draw(); }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
