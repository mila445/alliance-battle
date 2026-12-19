// Сервер экономики. Всё считает сервер, клиенту не верим.
// Формулы — как в ECONOMY.md. Один Durable Object на игрока.
//
// Запрос: POST /api  { initData | guest, op, ... }
//   op: 'state'                      — состояние (с начислением за прошедшее время)
//       'upgrade' { b, i }           — b: pump|wind|kitchen (i: 0..2) | warehouse | voenkomat | extra
//   build { unit, n } — производство техники, reserve/release — резерв
//       'hire'    { unit, n }        — нанять n воинов
// Пока нет бота (секрет BOT_TOKEN не задан) — вход гостем по id из браузера.
// Как появится бот — задать BOT_TOKEN, и вход будет только через подпись Telegram.
import { DurableObject } from 'cloudflare:workers';

const MAX = 30;
const START = 850;
const PROD = { pump: 'fuel', wind: 'energy', kitchen: 'food' };
const PAY = { pump: ['energy', 'food'], wind: ['fuel', 'food'], kitchen: ['fuel', 'energy'] };
const RES = ['fuel', 'energy', 'food'];

const rate = l => 100 * 1.1 ** (l - 1);                                   // в час
const upCost = l => Math.round(180 * 1.23 ** (l - 1) / 10) * 10;          // здание
const cap = l => Math.round(3000 * 1.2 ** (l - 1) / 100) * 100;           // склад

export const UNITS = [
  { id: 'rifle',  name: 'Стрелок',        vk: 1,  cost: { food: 40,  fuel: 10,  energy: 10 } },
  { id: 'shield', name: 'Щитовик',        vk: 3,  cost: { food: 70,  fuel: 25,  energy: 15 } },
  { id: 'mg',     name: 'Пулемётчик',     vk: 6,  cost: { food: 100, fuel: 40,  energy: 25 } },
  { id: 'sniper', name: 'Снайпер',        vk: 10, cost: { food: 140, fuel: 40,  energy: 60 } },
  { id: 'mortar', name: 'Миномётчик',     vk: 15, cost: { food: 180, fuel: 120, energy: 60 } },
  { id: 'night',  name: 'Ночной спецназ', vk: 20, cost: { food: 250, fuel: 120, energy: 150 } }
];

// Урон, защита, груз, вклад в скорость марша
const stats=[[12,0,18,2],[4,32,12,0],[38,0,23,0],[62,0,14,0],[130,0,0,0],[178,0,65,0]];
UNITS.forEach((u,i)=>u.stats=stats[i]);
const fleet=[
 [10459,'БП-4',1,0,110,0,0,160],
 [10460,'ГС-6',2,0,0,300,12,220],
 [10468,'БТ-8',4,55,0,420,8,380],
 [10467,'Т-12',5,125,65,80,0,480],
 [10466,'Т-18Р',7,165,90,105,0,620],
 [10465,'Т-32',9,225,140,120,0,840],
 [10469,'Т-44П',12,310,190,165,0,1100],
 [10470,'Т-58Ш',15,440,250,195,0,1480],
 [10471,'Т-72Т',18,540,420,240,0,1980],
 [10473,'Т-86Н',22,825,500,310,0,2650],
 [10474,'Т-98Н',26,1100,780,400,0,3500]
].map(([id,name,vk,d,a,c,m,p])=>({id:String(id),name,vk,stats:[d,a,c,m],cost:{fuel:p,energy:Math.round(p*.75),food:Math.round(p*.25)}}));
const extra=['factory','bunker','hq','clan','research','intel','hospital','tank','hangar','barracks'];
const medical=[
 {id:'10446',name:'Полевой медик',vk:1,kind:'troops',role:'Первая помощь',cost:{food:60,fuel:15,energy:25}},
 {id:'10451',name:'Бронеэвакуация',vk:3,kind:'vehicles',role:'Санитарный броневик',cost:{food:90,fuel:180,energy:120}},
 {id:'10453',name:'Санавиация',vk:6,kind:'vehicles',role:'Медицинский вертолёт',cost:{food:180,fuel:480,energy:320}}
];
const shops={
 hire:{building:'voenkomat',list:UNITS,kind:'troops'},
 build:{building:'factory',list:fleet,kind:'vehicles'},
 medical:{building:'hospital',list:medical}
};
const infantry=[...UNITS,medical[0]];
const equipment=[...fleet,...medical.slice(1)];
function limits(level){
 return {res:Math.round(30*1.26**(level-1))*10,army:Math.round(5*1.2**(level-1))};
}
const infrastructure={hq:2,tank:1,clan:1,research:1,intel:1,hospital:1,hangar:1};
function capacity(s){
 const bonus=Object.entries(infrastructure).reduce((sum,[k,p])=>sum+p*(s.lv[k]-1),0);
 return Math.round(cap(s.lv.warehouse)*(100+bonus)/100);
}
function price(b,l){
 const base=b==='voenkomat'&&l<=2?320:b==='hq'?480:b==='barracks'?240:Object.hasOwn(infrastructure,b)?270:360;
 return Math.round(base*1.25**(l-1)/10)*10;
}
function slots(l){
 return {troops:Math.round(50*1.15**(l-1)),vehicles:Math.round(5*1.16**(l-1))};
}
function owned(s,id){return (s.army[id]||0)+(s.safe.army[id]||0);}
function space(s){
 const count=list=>list.reduce((n,u)=>n+owned(s,u.id),0);
 return {used:{troops:count(infantry),vehicles:count(equipment)},max:slots(s.lv.barracks),next:slots(s.lv.barracks+1)};
}
function quota(s){
 const cap=limits(s.lv.bunker);
 const saved=Object.values(s.safe.army).reduce((sum,n)=>sum+n,0);
 return {army:Math.max(cap.army,saved),
 res:Object.fromEntries(RES.map(r=>[r,Math.min(Math.floor(s.res[r]+s.safe.res[r]),Math.max(cap.res,s.safe.res[r]))]))};
}
// Абсолютные количества. Сначала проверяем весь запрос, затем меняем обе части запаса.
function reserve(s,choice){
 const limit=quota(s),ids=infantry.map(u=>u.id);
 if(choice?.army&&typeof choice.army==='object'&&!Array.isArray(choice.army)&&!Object.hasOwn(choice.army,'10446'))choice.army['10446']=s.safe.army['10446']||0;
 const valid=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
   Object.keys(obj).length===keys.length&&keys.every(k=>Number.isSafeInteger(obj[k])&&obj[k]>=0);
 if(!valid(choice?.res,RES)||!valid(choice?.army,ids))return 'Проверьте количество';
 const {res,army}=choice;
 // Ранее спрятанные запасы можно сохранить или уменьшить после трат.
 if(RES.some(k=>res[k]>Math.max(limit.res[k],s.safe.res[k])))return 'Превышен лимит ресурсов';
 if(ids.some(k=>army[k]>owned(s,k))||ids.reduce((n,k)=>n+army[k],0)>limit.army)return 'Превышен лимит бойцов';
 for(const k of RES)s.res[k]+=s.safe.res[k]-res[k];
 for(const k of ids)s.army[k]=owned(s,k)-army[k];
 s.safe={res,army};
 return null;
}
const emptyReserve=()=>({res:{fuel:0,energy:0,food:0},army:Object.fromEntries(infantry.map(u=>[u.id,0]))});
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
  const c = capacity(s);
  for (const b in PROD) {
    const r = PROD[b];
    if (s.res[r] >= c-s.safe.res[r]) continue;
    const perHour = s.lv[b].reduce((a, l) => a + rate(l), 0);
    s.res[r] = Math.min(c-s.safe.res[r], s.res[r] + perHour * h);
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
  const after={};
  for(const b of ['warehouse','voenkomat',...extra]){
    costs[b]=s.lv[b]>=MAX?null:price(b,s.lv[b]);
    if(b==='warehouse'||Object.hasOwn(infrastructure,b))
      after[b]=capacity({lv:{...s.lv,[b]:s.lv[b]+1}});
  }
  const power=[0,0,0,0];
  for(const u of [...UNITS,...fleet]) u.stats.forEach((v,i)=>power[i]+=v*(s.army[u.id]||0));
  power[3]=Math.round(60*power[3]/(100+power[3]));
  // Эффект защиты относительно численности активного отряда.
  const count=[...UNITS,...fleet].reduce((sum,u)=>sum+(s.army[u.id]||0),0);
  const mitigation=count?Math.round(60*power[1]/(power[1]+30*count)):0;
  const catalog=shop=>shop.list.map(u=>({...u,kind:u.kind||shop.kind,available:s.lv[shop.building]>=u.vk}));
  return { fleet:catalog(shops.build),medical:catalog(shops.medical),wounded:s.wounded||{},power, mitigation, safe:s.safe, limits:limits(s.lv.bunker),nextLimits:limits(s.lv.bunker+1), res, cap:capacity(s),after,space:space(s),quota:quota(s),clan:s.clan||null, perHour, stars: s.stars, lv: s.lv, army: s.army, costs, units:catalog(shops.hire) };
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
    for(const b of extra) s.lv[b]??=1;
    s.safe??={res:{fuel:0,energy:0,food:0},army:{}};
    tick(s, now);
    let error = null;

    if (body.op === 'upgrade') {
      const b = body.b;
      if (typeof b==='string'&&Object.hasOwn(PROD,b)) {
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
      } else if (b === 'warehouse' || b === 'voenkomat' || extra.includes(b)) {
        const l = s.lv[b];
        if (l >= MAX) error = 'Максимальный уровень';
        else {
          const c = price(b,l);
          error = pay(s, { fuel: c, energy: c, food: c });
          if (!error) s.lv[b] = l + 1;
        }
      } else error = 'Нет такого здания';
    } else if(body.op==='reserve'||body.op==='release'){
      error=reserve(s,body.op==='release'?emptyReserve():body.choice);
    } else if(body.op==='store'){
      error='Обновите игру для ручного выбора резерва';
    } else if(body.op==='createClan'){
      const name=typeof body.name==='string'?body.name.trim():'';
      if(s.clan)error='У вас уже есть клан';
      else if(!/^[\p{L}\p{N}][\p{L}\p{N} _-]{2,19}$/u.test(name))error='Название от 3 до 20 символов';
      else s.clan={name};

    } else if (typeof body.op==='string'&&Object.hasOwn(shops,body.op)) {
      const shop=shops[body.op],u=shop.list.find(x=>x.id===body.unit);
      const n=body.n,room=space(s),kind=u?.kind||shop.kind;
      if (!u) error = 'Нет такого воина';
      else if (!(Number.isSafeInteger(n)&&n >= 1 && n <= 1000)) error = 'Неверное количество';
      else if(s.lv[shop.building]<u.vk)error='Нужен уровень здания '+u.vk;
      else if(room.used[kind]+n>room.max[kind])error='Недостаточно мест. Улучшите казарму';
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
