import {preview,rate,perSecond,production as updateRates} from './base-tools.js';
import { armyCards, shelterPanel, readReserve, bindReserve } from './army.js';
// Интерфейс экономики: полоска ресурсов вверху, панели зданий, найм в военкомате.
// Всё считает сервер (server/worker.js), здесь только показ и кнопки.
// Между обращениями к серверу числа плавно растут по скорости производства —
// так же, как в других стратегиях, без постоянных запросов.
// Вход: пока нет бота — гостем по id из браузера; в Телеграме дополнительно шлём initData.

import { shops, selectUnit, recruitment, bindDeck, purchase, resetRoster, filterRoster } from './recruitment.js';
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
import { mountBar, initData } from './topbar.js';

// ---------- стили ----------
const css = document.createElement('style');
css.textContent = `
#hud,#hud *,#profile,#profile *{box-sizing:border-box}
#hud{position:fixed;z-index:5;top:max(7px,env(safe-area-inset-top),var(--tg-content-safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:min(1050px,calc(100% - 16px));display:flex;align-items:stretch;justify-content:space-between;gap:6px;padding:5px 9px;border:1px solid #181d21;border-radius:13px;
background:linear-gradient(180deg,#ccd0cc 0,#7d878d 3%,#4c565e 7%,#242b32 10%,#141a20 89%,#525b60 94%,#2b3238 98%,#11161a);
box-shadow:0 3px 8px #0006,inset 1px 0 #a9b2b7,inset -1px 0 #7a8389;user-select:none;font:600 14px system-ui;color:#f9f5e9}
#hud:before,#hud:after{content:"";width:4px;height:4px;border-radius:50%;position:absolute;top:47%;background:#0d1115;box-shadow:0 1px #70777e}
#hud:before{left:3px}#hud:after{right:3px}
#hud button,#profile button{font:inherit;color:inherit;cursor:pointer;border:0}
#hud button{display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;background:transparent;padding:4px;position:relative;border-radius:7px}
#hud button:active{background:#485158}
#hud .identity{justify-content:flex-start;flex:1;max-width:270px}
#hud .avatar{width:42px;height:42px;flex:none;background:linear-gradient(145deg,#556559,#182826);border:2px solid #dcb473;box-shadow:0 0 0 2px #101519,inset 0 0 0 2px #202824;border-radius:9px;display:grid;place-items:center;overflow:hidden}
#hud .avatar svg{width:83%}
#hud .avatar img{width:100%;height:100%;object-fit:cover}
#hud .callsign{min-width:0;text-align:left}
#hud small,#hud b{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#hud small{font-size:11px;letter-spacing:.35px;color:#c0c8ca;font-weight:500}
#hud b{font-size:16px;font-weight:750;font-variant-numeric:tabular-nums}
#hud .callsign small,#hud [data-r=stars] b{color:#f8cb7f}
#hud .supplies{display:grid;grid-template-columns:repeat(3,1fr) .82fr;gap:4px;width:min(69%,620px);background:#10151a;padding:3px;border-radius:9px;box-shadow:0 1px #505961,inset 0 2px 4px #060a0e}
#hud .chip{background:linear-gradient(#303b44,#202830);box-shadow:inset 0 1px #48525a;text-align:left;padding:4px 3px 6px}
#hud .chip svg{width:32px;flex:none;filter:drop-shadow(0 2px 1px #1119)}
#hud .chip i{position:absolute;bottom:3px;left:8%;width:84%;height:3px;border-radius:3px;background:linear-gradient(to right,var(--tone) var(--fill,0%),#0e161a var(--fill,0%))}
#hud [hidden]{display:none!important}
#profile{background:linear-gradient(145deg,#29332f,#161e22);border:1px solid #757665;border-radius:18px;padding:20px;color:#eee;width:min(92vw,365px);font:15px system-ui}
#profile::backdrop{background:#05090dbb}
#profile h3{margin:0;font-size:21px}
#profile p{color:#f3c574;overflow-wrap:anywhere}
#profile input{width:100%;padding:12px;border:1px solid #687773;background:#121a1d;color:white;border-radius:9px;margin:7px 0;font:16px system-ui}
#profile small{color:#bdcac7}
#profile form div{display:flex;gap:10px;margin-top:18px}
#profile button{flex:1;background:#354145;border-radius:10px;padding:12px 5px}
#profile button:last-child{background:#efc374;color:#181f21;font-weight:700}
body:has(#sheet.open) #hud{pointer-events:none}
@media(max-width:760px){
 #hud{width:calc(100% - 8px);gap:3px;padding:5px 7px}
 #hud .supplies{width:66%;gap:2px;padding:2px;grid-template-columns:repeat(4,minmax(0,1fr))}
 #hint{display:none}
 #hud .chip b{letter-spacing:-.15px}
 #hud .identity{gap:6px;padding:2px}
 #hud .avatar{width:clamp(28px,9vw,40px);height:clamp(28px,9vw,40px)}
 #hud .chip{flex-direction:column;gap:0;padding:1px 0 6px;line-height:1.2}
 #hud .chip svg{width:24px}
 #hud .chip small{display:none}
 #hud b{font-size:clamp(11px,3.1vw,14px)}
 #hud .callsign small{font-size:10px}
 #hud .callsign b{font-size:clamp(12px,3.5vw,16px)}
 #hud .chip i{height:2px}
}
@media(max-width:365px){#hud .supplies{width:69%}#hud .chip b{font-size:11px;letter-spacing:-.35px}#hud .identity{gap:4px}#hud .callsign small{display:none}}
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
#toast{position:fixed;left:50%;top:calc(80px + env(safe-area-inset-top));width:max-content;max-width:92vw;text-align:center;transform:translateX(-50%);z-index:7;padding:8px 14px;border-radius:8px;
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
#sheet .fleet article{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;text-align:center;min-width:0}
#sheet .fleet img{display:block;margin:0 auto 8px;width:auto;height:clamp(125px,44vh,384px);max-width:100%;object-fit:contain;border-radius:9px}
#sheet .fleet small{color:#f6cb7b}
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
  if (openKey && !busy && !sheet.dataset.dirty) openPanel(openKey);
}
async function act(op, extra) {
  if (busy) return;
  previousPanel = "";
  busy = true;
  revision++;
  sheet.querySelectorAll('.btn,.hire').forEach(b => b.disabled = true);
  try {
    const j = await call(op, extra);
    if(j.ok&&op==='upgrade'&&openKey===extra.b&&shops[extra.b]){
      const fresh=S[shops[extra.b].field].find(u=>u.vk===S.lv[extra.b]);
      if(fresh){
        selectUnit(fresh.id);hireN[fresh.id]=1;tab=extra.b==='factory'?'stats':'hire';sheet.scrollTop=0;
      }
    }
    if (!j.ok) toast(j.error || 'Не получилось');
    else toast(({medical:'Медслужба пополнена',hire:'Бойцы наняты',build:'Техника готова',reserve:'Резерв обновлён',createClan:'Клан создан',release:'Резерв возвращён'})[op]||'Улучшено');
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
  const free=S.cap-(S.safe?.res[r]||0);
  if (v >= free) return v;
  return Math.min(free, v + S.perHour[r] * (Date.now() - got) / 3600000);
}

// ---------- полоска ресурсов ----------
const renderBar = mountBar(hud, RES, fmt);
function draw() { if(S&&!offline)updateRates(S,now); renderBar(S, offline, now); }
hud.addEventListener('click', e => {
  const c = e.target.closest('.chip');
  if (offline && e.target.closest('.reconnect')) return sync();
  if (!c || !S) return;
  const r = c.dataset.r;
  if (r === 'stars') return toast('Звёзды Telegram — покупка появится вместе с ботом');
  const R = RES[r];
  toast(`${R.name} · ${fmt(now(r))} / ${fmt(S.cap)} · в бункере ${fmt(S.safe.res[r])} · +${perSecond(S.perHour[r])}/с`);
});

// ---------- панели зданий ----------
let openKey = null, previousPanel = '';
const sites = {
  hq:['Командный центр','Отсюда можно следить за снабжением базы и численностью армии.','Управление','Центр базы'],
  clan:['Штаб клана','Место сбора союзников. Создайте свой клан во вкладке «Ваш клан». Приглашения появятся позже.','Координация','Связь с союзниками'],
  bunker:['Военный бункер','Лимит действует отдельно на топливо, еду и энергию. Места для бойцов общие. Для трат и службы верните резерв на базу.','Оборона','Бронированные ворота'],
  research:['Исследовательский центр','Лаборатория для разработки технологий базы. Исследования пока недоступны.','Наука','Голографический глобус'],
  intel:['Разведка','Радиолокационный пост для наблюдения за территорией. Отправка разведчиков пока недоступна.','Наблюдение','Вращающийся радар'],
  factory:['Танковый завод','Выпускает машины и танки. Повышайте уровень, чтобы открыть новые модели.','Бронетехника','Сборочный цех'],
  hangar:['Ангар авиации','Роботы собирают самолёт и готовят его к взлёту. Пополнение армии авиацией пока недоступно.','Авиация','4 робота-сборщика'],
  hospital:['Госпиталь','Медицинский комплекс с вертолётной площадкой. Лечение бойцов пока недоступно.','Медицина','Эвакуационный вертолёт'],
  tank:['Топливный резервуар','Здесь можно проверить запас топлива. Общий лимит хранения повышается при улучшении склада.','Снабжение','Топливо'],
  barracks:['Казарма','Улучшайте казарму, чтобы нанять больше бойцов и выпустить больше техники. Бойцы в бункере тоже занимают места.','Личный состав','Беговая площадка'],
  pump:['Топливная качалка','Добывает топливо для улучшения зданий и найма бойцов.'],
  wind:['Ветрогенератор','Вырабатывает энергию для развития базы и найма бойцов.'],
  kitchen:['Полевая кухня','Готовит еду для бойцов. Еда также нужна для улучшения зданий.'],
  warehouse:['Склад','Хранит топливо, энергию и еду. Если запас одного ресурса достигнет лимита, его производство остановится.']
};
function basePanel(b,i) {
  const [name,description,role,equipment]=sites[b];
  const production=BUILD[b], warehouse=b==='warehouse';
  const lv=production?S.lv[b][i]:S.lv[b];
  const count=production?3:0;
  const info=tab==='info';
  const row=(k,v)=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`;
  const group=body=>`<div class="summary">${body}</div>`;
  const link=(key,title)=>`<button data-a="jump" data-key="${key}" aria-current="${openKey===key}">${title}</button>`;
  const army=S.units.reduce((a,u)=>a+(S.army[u.id]||0),0);
  const untilFull=r=>{
    const minutes=Math.ceil(Math.max(0,S.cap-now(r)-(S.safe?.res[r]||0))*60/S.perHour[r]);
    return minutes?Math.floor(minutes/60)+' ч '+minutes%60+' мин':'Заполнено';
  };
  const reserves=keys=>group(keys.map(k=>row(RES[k].icon+' '+RES[k].name,fmt(now(k)+(S.safe?.res[k]||0))+' / '+fmt(S.cap))+
    `<div class="meter"><i style="width:${Math.min(100,(now(k)+(S.safe?.res[k]||0))*100/S.cap)}%"></i></div><small>До заполнения · ${untilFull(k)}</small>`).join(''));
  let html=`<div class="vkHead"><h3>${name}${count?' №'+(i+1):''}</h3>${lv?'<span>Ур. '+lv+' / 30</span>':''}
    <button class="x" data-a="close" aria-label="Закрыть">×</button></div>
    ${b==='barracks'?'':`<div class="tabs"><button data-a="info" aria-pressed="${info}">Здание</button>
    <button data-a="stats" aria-pressed="${tab==='stats'}">${production?'Выработка':warehouse||b==='tank'?'Запасы':({hq:'Армия',bunker:'Укрытие',clan:'Ваш клан',research:'Технологии',intel:'Наблюдение',hospital:'Лечение',hangar:'Авиация'})[b]||'Сводка'}</button>
    ${b==='clan'?'<button data-a="clans" aria-pressed="'+(tab==='clans')+'">Кланы</button>':''}</div>`}`;
  const buy=purchase(fmt,now,RES,busy,S);
  if(!info&&b==='bunker')return html+shelterPanel(S,RES);
  if(!info&&b==='clan'){
    if(tab==='clans')return html+'<div class="summary"><p>Поиск кланов и вступление появятся позже.</p></div>';
    if(S.clan)return html+group(row('Ваш клан',S.clan.name)+row('Ваша роль','Основатель')+row('Участники','1'))+'<p>Приглашения появятся позже.</p>';
    return html+'<div class="summary"><h4>Создайте свой клан</h4><input id="clanName" aria-label="Название клана" maxlength="20" placeholder="Название клана"><p>От 3 до 20 символов. Буквы, цифры, пробел, дефис и подчёркивание. Изменить название пока нельзя.</p></div><button class="btn" data-a="createClan">Создать клан бесплатно</button>';
  }
  if(!info && !production && !warehouse && b!=='tank'){
    const notes={research:'Здесь будут исследования для экономики и армии.',intel:'Здесь будут отчёты разведки и сведения о регионах.',hospital:'Здесь будет очередь на лечение раненых бойцов.',hangar:'Здесь будет доступно производство самолётов.'};
    if(b==='hq'){
      html+=armyCards(S);
      html+='<h4>В строю · без резерва</h4>'+group(row('Урон',fmt(S.power[0]))+row('Защита базы и марша',fmt(S.power[1]))+row('Расчётное снижение потерь',S.mitigation+'%')+row('Грузоподъёмность',fmt(S.power[2]))+row('Скорость марша','+'+S.power[3]+'%'));
    }else html+='<p>'+notes[b]+'</p>'+group(row('Назначение',role)+row('Оснащение',equipment)+row('Статус','В разработке'));
    return html+'<div class="links">'+link('voenkomat','Военкомат')+link('factory','Завод')+'</div>';
  }
  if(info){
    html+='<p>'+description+'</p>';
    const cost=production?S.costs[b][i]:S.costs[b];
    if(b==='barracks'){
      const {used,max,next}=S.space;
      html+=group(['troops','vehicles'].map((k,j)=>row(j?'Техника':'Бойцы',fmt(used[k])+' / '+fmt(max[k])+(cost===null?'':' → '+fmt(next[k])))+
        '<div class="meter"><i style="width:'+Math.min(100,used[k]*100/max[k])+'%"></i></div>').join(''));
    }else{
      const shelterValue=q=>fmt(q.res)+' ед. · '+fmt(q.army)+' мест';
      const value=l=>production?perSecond(rate(l))+' / с':b==='bunker'?
        shelterValue(l===lv?S.limits:S.nextLimits):fmt(l===lv?S.cap:S.after[b]);
      html+=group(row(production?RES[production.res].name:b==='bunker'?'Каждый ресурс · бойцы':'Склад на каждый ресурс',value(lv))+
        (cost===null?'':row('После улучшения',value(lv+1))));
    }
    if(cost===null) html+='<p>Максимальный уровень</p>';
    else {
      const costs=Object.fromEntries((production?PAY[b]:Object.keys(RES)).map(k=>[k,cost]));
      html+='<h4>Стоимость улучшения</h4>'+buy('up','Улучшить до уровня '+(lv+1),costs);
    }
  }else if(production){
    const r=production.res;
    html+=group(row('За секунду',perSecond(rate(lv)))+row('За час',fmt(rate(lv)))+row('За сутки',fmt(rate(lv)*24))+row('Все три здания',perSecond(S.perHour[r])+' / с'));
    html+='<h4>На складе</h4>'+reserves([r]);
    if(now(r)+(S.safe?.res[r]||0)>=S.cap) html+='<p>Склад заполнен. Потратьте ресурс или улучшите склад.</p>';
  }else {
    html+=reserves(b==='tank'?['fuel']:Object.keys(RES));
    html+=group(b==='tank'?row('Добыча в секунду',perSecond(S.perHour.fuel)):row('Бойцов в строю',fmt(army))+row('Уровень склада',S.lv.warehouse));
  }
  if(count) html+='<div class="links">'+Array.from({length:count},(_,k)=>link(b+':'+k,'№ '+(k+1))).join('')+'</div>';
  if(!info) html+='<div class="links">'+(warehouse?link('hq','Штаб'):link('warehouse','Склад'))+link('voenkomat','Военкомат')+'</div>';
  return html;
}

function openPanel(key) {
  sheet.classList.add('vk');
  sheet.dataset.key = key;
  if (key !== openKey) {
    resetRoster();
    sheet.scrollTop = 0;
    tab = 'info';
  }
  openKey = key;
  if (!S || offline) {
    previousPanel = "";
    sheet.innerHTML = '<button class="x" data-a="close">×</button>' +
      (offline ? '<button class="btn" data-a="retry">Повторить загрузку</button>' : 'Загрузка…');
    sheet.classList.add('open');
    return;
  }

  const [b, iStr] = key.split(':');
  const i = Number(iStr) || 0;
  const markup = shops[b]
    ? recruitment(S,tab,hireN,fmt,now,RES,busy,b)
    : basePanel(b,i);
  // Фоновая синхронизация не должна прерывать прокрутку или сбрасывать фокус.
  if (markup === previousPanel && sheet.classList.contains('open')) return;
  previousPanel = markup;
  delete sheet.dataset.dirty;
  sheet.innerHTML = markup;
  if(b==='bunker'&&tab==='stats')bindReserve(sheet,S);
  const clanName=sheet.querySelector('#clanName');
  if(clanName)clanName.oninput=()=>sheet.dataset.dirty='1';
  if(tab==='info'){
    const art=preview(key);
    if(art) (sheet.querySelector('.tabs')||sheet.querySelector('.vkHead')).after(art);
  }
  sheet.classList.add('open');
  if (shops[b]) bindDeck(sheet);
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
  const [b, iStr] = (openKey || '').split(':');
  if(a==='wounded'){tab='wounded';sheet.scrollTop=0;return openPanel(openKey);}
  if(a==='choose'){
    selectUnit(t.dataset.u);hireN[t.dataset.u]=1;tab=b==='factory'?'stats':'hire';sheet.scrollTop=0;
    previousPanel='';return openPanel(openKey);
  }
  if(a==='reserve')return act(a,{choice:readReserve(sheet,S)});
  if(a==='release')return act(a,{});
  if(a==='createClan'){
    const name=sheet.querySelector('#clanName').value.trim();
    if(!/^[\p{L}\p{N}][\p{L}\p{N} _-]{2,19}$/u.test(name))return toast('Проверьте название клана');
    return act(a,{name});
  }
  if(a==='clans'){tab=a;sheet.scrollTop=0;return openPanel(openKey);}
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
    const kind=S[shops[b].field].find(item=>item.id===u).kind;
    const free=Math.max(1,S.space.max[kind]-S.space.used[kind]);
    const steps=[1,5,10,25,50,100].filter(n=>n<free);
    steps.push(Math.min(100,free));
    const n=hireN[u]||1;
    hireN[u]=a==='n+'?(steps.find(v=>v>n)??steps.at(-1)):(steps.reverse().find(v=>v<n)??1);
    return openPanel(openKey);
  }
  if (a===shops[b]?.action) return act(a, { unit: u, n: hireN[u] || 1 });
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
setInterval(()=>{
  draw();
  if(!openKey||busy||offline||!S||sheet.dataset.dirty)return;
  for(const btn of sheet.querySelectorAll('[data-need]:disabled')){
    const ready=btn.dataset.need.split(',').every(pair=>{
      const [key,n]=pair.split('=');
      return Math.floor(now(key))>=Number(n);
    });
    if(ready){openPanel(openKey);break;}
  }
},1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });

// Полноэкранная карточка открывается только по запросу.
const zoom=document.createElement('dialog');
zoom.id='unitZoom';
zoom.innerHTML='<button aria-label="Закрыть">×</button><img alt=""><div></div>';
document.body.append(zoom);
zoom.onclick=()=>zoom.close();
sheet.addEventListener('click',e=>{
 const img=e.target.closest('.mini')?.querySelector('img')||e.target.closest('.portrait img,.unlock img');
 if(!img)return;
 zoom.querySelector('img').src=img.src;
 zoom.querySelector('div').textContent=img.parentElement.querySelector('b').textContent;
 zoom.showModal();
});
