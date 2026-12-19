// Интерфейс экономики: полоска ресурсов вверху, панели зданий, найм в военкомате.
// Всё считает сервер (server/worker.js), здесь только показ и кнопки.
// Между обращениями к серверу числа плавно растут по скорости производства —
// так же, как в других стратегиях, без постоянных запросов.
// Вход: пока нет бота — гостем по id из браузера; в Телеграме дополнительно шлём initData.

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
const UNIT_ICON = { rifle: '🎯', shield: '🛡️', mg: '🔫', sniper: '🔭', mortar: '💣', night: '🌙' };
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
.unit{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid #2c3036}
.unit .ic{width:52px;height:78px;border-radius:8px;background:#2a2e34;display:flex;align-items:center;justify-content:center;font-size:24px;flex:none;overflow:hidden;box-shadow:0 0 0 1px #4a4536}
.unit .ic img{width:100%;height:100%;object-fit:cover;display:block}
.unit.lock .ic img{filter:grayscale(1)}
.unit .tx{flex:1;min-width:0}
.unit .tx b{color:#f0d98a}
.unit .tx div{color:#9a9480;font-size:12px}
.unit.lock{opacity:.45}
.step{display:flex;align-items:center;gap:6px;flex:none}
.step button{width:30px;height:30px;border-radius:8px;border:1px solid #5d6168;background:#23262b;color:#e8e0c4;font-size:16px}
.step .hire{width:auto;padding:0 10px;background:#c9a24a;color:#1a1a1a;border:0;font-weight:bold}
.step .hire:disabled{background:#4a4d53;color:#8d8a80}
#toast{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:7;padding:8px 14px;border-radius:8px;
  background:rgba(20,22,26,.92);border:1px solid #c9a24a;color:#f0d98a;font:14px sans-serif;opacity:0;transition:opacity .3s;pointer-events:none}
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
  busy = true;
  revision++;
  sheet.querySelectorAll('.btn,.hire').forEach(b => b.disabled = true);
  try {
    const j = await call(op, extra);
    if (!j.ok) toast(j.error || 'Не получилось');
    else toast(op === 'hire' ? 'Воины наняты' : 'Улучшено');
  } catch { offline = true; hud.classList.add('off'); toast('Проверьте связь и обновите данные'); }
  busy = false;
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
let openKey = null;
function need(costs) {
  return Object.entries(costs).map(([r, c]) =>
    `<span class="${now(r) < c ? 'no' : ''}">${RES[r].icon} ${fmt(c)}</span>`).join(' &nbsp; ');
}
const enough = costs => Object.entries(costs).every(([r, c]) => now(r) >= c);

function openPanel(key) {
  if (key !== openKey) {
    sheet.scrollTop = 0;
    tab = key === 'barracks' ? 'hire' : 'info';
  }
  openKey = key;
  if (!S || offline) {
    sheet.innerHTML = '<button class="x" data-a="close">×</button>' +
      (offline ? '<button class="btn" data-a="retry">Повторить загрузку</button>' : 'Загрузка…');
    sheet.classList.add('open');
    return;
  }
  if (key === 'barracks') key = 'voenkomat';
  const [b, iStr] = key.split(':');
  const i = Number(iStr) || 0;
  let h = '<button class="x" data-a="close">×</button>';

  if (BUILD[b]) {
    const B = BUILD[b], l = S.lv[b][i], c = S.costs[b][i], R = RES[B.res];
    h += `<h3>${B.name.toUpperCase()} №${i + 1}</h3><div class="lv">Уровень ${l} из 30</div>`;
    h += `<div class="row"><span>Производит</span><span>${R.icon} ${fmt(rate(l))} в час</span></div>`;
    h += `<div class="row"><span>За сутки</span><span>${fmt(rate(l) * 24)}</span></div>`;
    if (c !== null) {
      const costs = {}; for (const r of PAY[b]) costs[r] = c;
      h += `<div class="row"><span>После улучшения</span><span>${fmt(rate(l + 1))} в час (+10%)</span></div>`;
      h += `<div class="row"><span>Цена</span><span>${need(costs)}</span></div>`;
      h += `<button class="btn" data-a="up" ${enough(costs) ? '' : 'disabled'}>Улучшить до ${l + 1} ур.</button>`;
    } else h += '<div class="lv">Максимальный уровень</div>';
  } else if (b === 'warehouse') {
    const l = S.lv.warehouse, c = S.costs.warehouse;
    h += `<h3>СКЛАД</h3><div class="lv">Уровень ${l} из 30 · хранит каждый ресурс отдельно</div>`;
    for (const r in RES) h += `<div class="row"><span>${RES[r].icon} ${RES[r].name}</span><span>${fmt(now(r))} / ${fmt(S.cap)}</span></div>`;
    if (c !== null) {
      const costs = { fuel: c, energy: c, food: c };
      h += `<div class="row"><span>После улучшения</span><span>${fmt(capOf(l + 1))} каждого</span></div>`;
      h += `<div class="row"><span>Цена</span><span>${need(costs)}</span></div>`;
      h += `<button class="btn" data-a="up" ${enough(costs) ? '' : 'disabled'}>Улучшить до ${l + 1} ур.</button>`;
    }
  } else if (b === 'voenkomat') {
    const l = S.lv.voenkomat, c = S.costs.voenkomat;
    const total = Object.values(S.army).reduce((a, n) => a + n, 0);
    h += `<h3>ВОЕНКОМАТ</h3><div class="lv">Уровень ${l} из 30 · армия: ${fmt(total)} бойцов</div>`;
    h += `<div class="tabs"><button data-a="info" aria-pressed="${tab === 'info'}">Военкомат</button><button data-a="hireTab" aria-pressed="${tab === 'hire'}">Найм</button></div>`;
    if (tab === 'info') {
      const next = S.units.filter(u => u.vk > l).sort((a,b) => a.vk - b.vk)[0];
      h += '<p>Улучшайте военкомат, чтобы открывать новые подразделения.</p>';
      h += next ? `<p>${next.name} — с ${next.vk} уровня</p>` : '<p>Все подразделения открыты</p>';
      if (c === null) h += '<p>Максимальный уровень</p>';
    }
    if (tab === 'hire') for (const u of S.units) {
      const lock = l < u.vk, have = S.army[u.id] || 0, n = hireN[u.id] || 1;
      const costs = {}; for (const r in u.cost) costs[r] = u.cost[r] * n;
      h += `<div class="unit${lock ? ' lock' : ''}"><div class="ic"><img src="img/units/${u.id}.jpg" alt="" loading="lazy" onerror="this.replaceWith('${UNIT_ICON[u.id] || '🪖'}')"></div><div class="tx"><b>${u.name}</b> <small>×${have}</small>`;
      h += lock ? `<div>Откроется на ${u.vk} уровне военкомата</div>` : `<div>${need(costs)}</div>`;
      h += '</div>';
      if (!lock) h += `<div class="step"><button data-a="n-" data-u="${u.id}">−</button><span>${n}</span><button data-a="n+" data-u="${u.id}">+</button><button class="hire" data-a="hire" data-u="${u.id}" ${enough(costs) ? '' : 'disabled'}>Нанять</button></div>`;
      h += '</div>';
    }
    if (tab === 'info' && c !== null) {
      const costs = { fuel: c, energy: c, food: c };
      h += `<div class="row"><span>Улучшить военкомат</span><span>${need(costs)}</span></div>`;
      h += `<button class="btn" data-a="up" ${enough(costs) ? '' : 'disabled'}>Улучшить до ${l + 1} ур.</button>`;
    }
  } else return;

  sheet.innerHTML = h;
  sheet.classList.add('open');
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
