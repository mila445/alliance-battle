// Окно здания: две вкладки — сведения о здании и найм подразделений.
// Открывается по событию open-building из js/labels.js.
// Все числа берутся из js/gamedata.js — править надо там.
import { RES, BUILDINGS, UNITS, STATE, canPay, missing, hire, upgrade } from './gamedata.js';

const SVG = {
  soldier: '<circle cx="24" cy="11" r="5"/><path d="M18 17h12l3 13h-5l-1 14h-6l-1-14h-5z"/><rect x="30" y="20" width="14" height="3" rx="1"/>',
  mg: '<circle cx="20" cy="13" r="5"/><path d="M14 19h12l2 10h-4l-1 15h-6l-1-15h-4z"/><rect x="24" y="22" width="20" height="4" rx="1"/><rect x="32" y="26" width="3" height="8"/>',
  sniper: '<circle cx="18" cy="12" r="5"/><path d="M12 18h12l2 11h-4l-1 15h-6l-1-15h-4z"/><rect x="22" y="21" width="24" height="3" rx="1"/><rect x="28" y="16" width="8" height="4" rx="1"/>',
  rpg: '<circle cx="20" cy="12" r="5"/><path d="M14 18h12l2 11h-4l-1 15h-6l-1-15h-4z"/><rect x="10" y="18" width="30" height="5" rx="2"/><path d="M40 15l6 6-6 6z"/>',
  scout: '<circle cx="24" cy="11" r="5"/><path d="M18 17h12l4 10-4 2-2-5-1 20h-5l-1-12-4 12h-5l5-18z"/><rect x="18" y="8" width="12" height="4" rx="1"/>',
  crew: '<rect x="6" y="26" width="36" height="9" rx="4"/><rect x="10" y="19" width="26" height="7" rx="2"/><rect x="18" y="13" width="12" height="6" rx="2"/><rect x="28" y="14" width="18" height="3" rx="1"/>',
  building: '<rect x="6" y="20" width="36" height="22" rx="2"/><rect x="16" y="28" width="16" height="14"/><rect x="10" y="14" width="28" height="6" rx="2"/><rect x="22" y="4" width="4" height="10"/>'
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 48 48">${SVG[n] || SVG.soldier}</svg>`;

// строка стоимости: зелёная если хватает, красная если нет
function costRow(cost) {
  const miss = missing(cost);
  return `<div class="cost">` + Object.keys(cost).map(k => {
    const bad = miss[k] ? ' bad' : '';
    return `<span class="res${bad}"><i style="background:${RES[k].color}"></i>${cost[k]}</span>`;
  }).join('') + `</div>`;
}

function wallet() {
  return `<div class="wallet">` + Object.keys(RES).map(k =>
    `<span class="res"><i style="background:${RES[k].color}"></i>${STATE.resources[k] || 0}</span>`
  ).join('') + `</div>`;
}

let overlay, body, tabs, titleEl;
let openId = null, tab = 'info';

function buildDom() {
  overlay = document.createElement('div');
  overlay.id = 'win';
  overlay.innerHTML = `
    <div class="panel">
      <div class="head">
        <span class="title"></span>
        <button class="x" aria-label="Закрыть">&times;</button>
      </div>
      <div class="tabs">
        <button data-tab="info">ВОЕНКОМАТ</button>
        <button data-tab="hire">НАЙМ</button>
      </div>
      <div class="body"></div>
    </div>`;
  document.body.appendChild(overlay);

  titleEl = overlay.querySelector('.title');
  body = overlay.querySelector('.body');
  tabs = overlay.querySelector('.tabs');

  overlay.querySelector('.x').addEventListener('click', close);
  overlay.addEventListener('pointerdown', e => { if (e.target === overlay) close(); });
  tabs.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    tab = b.dataset.tab;
    render();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

function renderInfo() {
  const b = BUILDINGS[openId];
  const lv = STATE.levels[openId] || 1;
  const max = lv >= b.maxLevel;
  const cost = max ? null : b.cost(lv);
  const ok = cost ? canPay(cost) : false;

  body.innerHTML = `
    ${wallet()}
    <div class="card b-card">
      <div class="b-art">${icon('building')}<span class="lvl">Ур. ${lv}</span></div>
      <div class="b-txt">
        <h3>${b.name}</h3>
        <p>${b.about}</p>
      </div>
    </div>
    ${max ? `<div class="note">Максимальный уровень достигнут.</div>` : `
      <div class="next">
        <div class="next-h">Следующий уровень</div>
        <p>${b.next(lv).text}</p>
        <div class="cost-h">Стоимость улучшения</div>
        ${costRow(cost)}
      </div>
      <button class="go up" ${ok ? '' : 'disabled'}>УЛУЧШИТЬ</button>
      ${ok ? '' : `<div class="warn">Не хватает ресурсов</div>`}
    `}`;

  const btn = body.querySelector('.up');
  if (btn) btn.addEventListener('click', () => { if (upgrade(openId)) render(); });
}

function renderHire() {
  const lv = STATE.levels[openId] || 1;

  body.innerHTML = wallet() + `<div class="grid">` + UNITS.map(u => {
    const locked = lv < u.unlock;
    const ok = !locked && canPay(u.cost);
    const have = STATE.army[u.id] || 0;
    return `
      <div class="card u-card${locked ? ' locked' : ''}">
        <div class="u-art">${icon(u.icon)}${have ? `<span class="have">×${have}</span>` : ''}</div>
        <div class="u-name">${u.name}</div>
        <div class="stats">
          <span>Урон <b>${u.damage}</b></span>
          <span>Марш <b>${u.speed}</b></span>
          ${u.gather === null ? '' : `<span>Сбор <b>${u.gather}</b></span>`}
        </div>
        ${locked
          ? `<div class="lockmsg">Откроется на ${u.unlock} уровне военкомата</div>`
          : costRow(u.cost) + `<button class="go hire" data-id="${u.id}" ${ok ? '' : 'disabled'}>НАНЯТЬ</button>`
            + (ok ? '' : `<div class="warn">Не хватает ресурсов</div>`)}
      </div>`;
  }).join('') + `</div>`;

  body.querySelectorAll('.hire').forEach(b =>
    b.addEventListener('click', () => { if (hire(b.dataset.id)) render(); })
  );
}

function render() {
  if (!openId) return;
  titleEl.textContent = BUILDINGS[openId].name;
  tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if (tab === 'hire') renderHire(); else renderInfo();
  body.scrollTop = 0;
}

export function openWin(id) {
  if (!BUILDINGS[id]) return;
  if (!overlay) buildDom();
  openId = id;
  tab = 'info';
  render();
  overlay.classList.add('on');
}

export function close() {
  if (overlay) overlay.classList.remove('on');
  openId = null;
}

addEventListener('open-building', e => openWin(e.detail));
