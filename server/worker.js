// Сервер экономики. Всё считает сервер, клиенту не верим.
// Формулы — как в ECONOMY.md. Один Durable Object на игрока.
//
// Запрос: POST /api  { initData | guest, op, ... }
//   op: 'state'                      — состояние (с начислением за прошедшее время)
//       'upgrade' { b, i }           — b: pump|wind|kitchen (i: 0..2) | warehouse | voenkomat
//       'hire'    { unit, n }        — нанять n воинов
// Пока нет бота (секрет BOT_TOKEN не задан) — вход гостем по id из браузера.
// Как появится бот — задать BOT_TOKEN, и вход будет только через подпись Telegram.
import { DurableObject } from 'cloudflare:workers';

const MAX = 30;
const START = 500;
const PROD = { pump: 'fuel', wind: 'energy', kitchen: 'food' };
const PAY = { pump: ['energy', 'food'], wind: ['fuel', 'food'], kitchen: ['fuel', 'energy'] };
const RES = ['fuel', 'energy', 'food'];

const rate = l => 60 * 1.1 ** (l - 1);                                   // в час
const upCost = l => Math.round(150 * 1.22 ** (l - 1) / 10) * 10;          // здание
const cap = l => Math.round(2000 * 1.2 ** (l - 1) / 100) * 100;           // склад
const bigCost = l => Math.round(400 * 1.24 ** (l - 1) / 10) * 10;         // склад, военкомат

export const UNITS = [
  { id: 'rifle',  name: 'Стрелок',        vk: 1,  cost: { food: 40,  fuel: 10,  energy: 10 } },
  { id: 'shield', name: 'Щитовик',        vk: 3,  cost: { food: 70,  fuel: 25,  energy: 15 } },
  { id: 'mg',     name: 'Пулемётчик',     vk: 6,  cost: { food: 100, fuel: 40,  energy: 25 } },
  { id: 'sniper', name: 'Снайпер',        vk: 10, cost: { food: 140, fuel: 40,  energy: 60 } },
  { id: 'mortar', name: 'Миномётчик',     vk: 15, cost: { food: 180, fuel: 120, energy: 60 } },
  { id: 'night',  name: 'Ночной спецназ', vk: 20, cost: { food: 250, fuel: 120, energy: 150 } }
];

const fresh = now => ({
  res: { fuel: START, energy: START, food: START },
  stars: 0,
  lv: { pump: [1, 1, 1], wind: [1, 1, 1], kitchen: [1, 1, 1], warehouse: 1, voenkomat: 1 },
  army: {},
  t: now
});

// начисление за прошедшее время, не выше вместимости склада
function tick(s, now) {
  const h = Math.max(0, (now - s.t) / 3600000);
  const c = cap(s.lv.warehouse);
  for (const b in PROD) {
    const r = PROD[b];
    if (s.res[r] >= c) continue;
    const perHour = s.lv[b].reduce((a, l) => a + rate(l), 0);
    s.res[r] = Math.min(c, s.res[r] + perHour * h);
  }
  s.t = now;
}

function view(s) {
  const perHour = {};
  for (const b in PROD) perHour[PROD[b]] = Math.round(s.lv[b].reduce((a, l) => a + rate(l), 0));
  const res = {};
  for (const r of RES) res[r] = Math.floor(s.res[r]);
  const costs = {};
  for (const b in PROD) costs[b] = s.lv[b].map(l => (l >= MAX ? null : upCost(l)));
  costs.warehouse = s.lv.warehouse >= MAX ? null : bigCost(s.lv.warehouse);
  costs.voenkomat = s.lv.voenkomat >= MAX ? null : bigCost(s.lv.voenkomat);
  return { res, cap: cap(s.lv.warehouse), perHour, stars: s.stars, lv: s.lv, army: s.army, costs, units: UNITS };
}

function pay(s, need) {
  for (const r in need) if (s.res[r] < need[r]) return 'Не хватает: ' + ({ fuel: 'топлива', energy: 'энергии', food: 'еды' })[r];
  for (const r in need) s.res[r] -= need[r];
  return null;
}

export class Player extends DurableObject {
  async fetch(req) {
    const body = await req.json();
    const now = Date.now();
    let s = (await this.ctx.storage.get('s')) || fresh(now);
    tick(s, now);
    let error = null;

    if (body.op === 'upgrade') {
      const b = body.b;
      if (PROD[b]) {
        const i = body.i | 0;
        const l = s.lv[b][i];
        if (l === undefined) error = 'Нет такого здания';
        else if (l >= MAX) error = 'Максимальный уровень';
        else {
          const c = upCost(l), need = {};
          for (const r of PAY[b]) need[r] = c;
          error = pay(s, need);
          if (!error) s.lv[b][i] = l + 1;
        }
      } else if (b === 'warehouse' || b === 'voenkomat') {
        const l = s.lv[b];
        if (l >= MAX) error = 'Максимальный уровень';
        else {
          const c = bigCost(l);
          error = pay(s, { fuel: c, energy: c, food: c });
          if (!error) s.lv[b] = l + 1;
        }
      } else error = 'Нет такого здания';
    } else if (body.op === 'hire') {
      const u = UNITS.find(x => x.id === body.unit);
      const n = Math.floor(Number(body.n));
      if (!u) error = 'Нет такого воина';
      else if (!(n >= 1 && n <= 1000)) error = 'Неверное количество';
      else if (s.lv.voenkomat < u.vk) error = 'Нужен военкомат ' + u.vk + ' уровня';
      else {
        const need = {};
        for (const r in u.cost) need[r] = u.cost[r] * n;
        error = pay(s, need);
        if (!error) s.army[u.id] = (s.army[u.id] || 0) + n;
      }
    }

    await this.ctx.storage.put('s', s);
    return Response.json({ ok: !error, error, state: view(s) });
  }
}

// ---------- вход ----------
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)));
}
const hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');

// проверка подписи Telegram WebApp initData
async function telegramId(initData, botToken) {
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const check = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
  const secret = await hmac('WebAppData', botToken);
  if (hex(await hmac(secret, check)) !== hash) return null;
  const user = JSON.parse(p.get('user') || '{}');
  return user.id ? 'tg:' + user.id : null;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname !== '/api' || req.method !== 'POST') {
      return new Response('Битва альянсов: сервер работает', { headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    let body;
    try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'Плохой запрос' }, { status: 400, headers: CORS }); }

    let id = null;
    if (env.BOT_TOKEN) {
      id = body.initData ? await telegramId(body.initData, env.BOT_TOKEN) : null;
    } else if (typeof body.guest === 'string' && /^[a-z0-9]{8,64}$/.test(body.guest)) {
      id = 'g:' + body.guest;
    }
    if (!id) return Response.json({ ok: false, error: 'Вход не подтверждён' }, { status: 401, headers: CORS });

    const stub = env.PLAYER.get(env.PLAYER.idFromName(id));
    const res = await stub.fetch('https://player/', { method: 'POST', body: JSON.stringify(body) });
    const out = new Response(res.body, res);
    for (const k in CORS) out.headers.set(k, CORS[k]);
    return out;
  }
};
