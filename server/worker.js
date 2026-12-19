// /api — клиент предыдущего выпуска. /v2 — новый протокол базы.
import { Player as Legacy } from './legacy.js';
import { CONFIG as C, migrate, settle, act, view, help, assisted } from '../domain/engine.mjs';
import { registry } from './world.mjs';
// Keep the engine deploy in sync with changes in /server.
const slot=C.SHOWCASE?'show2':'base2';
const reply=(v,status=200)=>Response.json(v,{status,headers:CORS});
const fail=(error,status=400)=>reply({ok:false,error},status);
const call=(env,id,path,data)=>env.PLAYER.get(env.PLAYER.idFromName(id))
 .fetch('https://internal/'+path,{method:'POST',body:JSON.stringify(data)});
const world=async(env,data)=>(await call(env,'registry:'+slot,'world',data)).json();

export class Player extends Legacy {
  hits=[];
  async fetch(req){
    const path=new URL(req.url).pathname;
    if(path==='/world'){
      const data=await req.json();
      return reply(registry(this.ctx.storage,data,Date.now()));
    }
    if(path!=='/assist'){
      const now=Date.now();
      this.hits=this.hits.filter(t=>t>now-1000);
      if(this.hits.length>=C.rps)return fail('rate',429);
      this.hits.push(now);
    }
    if(path==='/')return super.fetch(req);
    const data=await req.json();
    if(path==='/base'&&data.body.op==='help'){
      const s=await this.ctx.storage.get(slot);
      const {body,id}=data;
      if(!s?.clan||body.target===s.pid)return fail('locked');
      const target=await world(this.env,{op:'help',target:body.target,clan:s.clan.id});
      if(!target.id||target.id===id)return fail('unavailable');
      const done=await call(this.env,target.id,'assist',{ally:s.pid,clan:s.clan.id,uid:body.uid});
      if(!done.ok)return fail('unavailable');
    }
    return this.ctx.blockConcurrencyWhile(()=>this.base(data,path));
  }

  async base({id,body,ally,clan,uid,chat},path){
    const db=this.ctx.storage;
    const saved=await db.get(slot);
    if(saved&&saved.schemaVersion!==C.schema)return fail('schema',409);
    const previous=saved||await db.get('s');
    const before=previous&&{res:{...previous.res},seq:previous.log?.at(-1)?.t||0};
    const now=Date.now();
    const s=migrate(previous,now);
    s.pid??=crypto.randomUUID();
    settle(s,now);
    if(path==='/assist'){
      if(!clan||s.clan?.id!==clan||ally===s.pid||!help(s,uid,ally,now))return fail('unavailable');
      await db.put(slot,s);
      return reply({ok:true});
    }
    const {op}=body;
    if(op==='profile'){
      if(!valid(body.name))return fail('name');
      s.name=body.name.trim();
    }else if(['create','join'].includes(op)){
      if(s.clan||!s.sites.clan?.l)return fail('locked');
      if(op==='create'&&!valid(body.name))return fail('name');
      const result=await world(this.env,{op,id,pid:s.pid,name:body.name?.trim(),key:body.key});
      if(result.error)return fail(result.error);
      s.clan=result.clan;
    }else if(op==='help'){
      assisted(s);
    }else if(!['rank','alliances'].includes(op)){
      try{act(s,body,now)}catch(e){
        return fail(/^[a-z]{2,24}$/.test(e.message)?e.message:'invalid');
      }
    }
    const state=view(s);
    if(before&&body.arrival&&saved){
      state.away={gain:Object.fromEntries(Object.keys(state.income).map(r=>[r,Math.max(0,Math.floor(s.res[r]-before.res[r]))])),completed:s.log.filter(j=>j.t>before.seq)};
    }
    state.pid=s.pid;state.name=s.name||'AB-'+s.pid.slice(0,5);
    await db.put(slot,s);
    const builds=s.jobs.filter(j=>j.op==='build').map(({uid,k,end})=>({uid,k,end}));
    // No callback to another player while the registry holds a transaction.
    const data={op:'sync',list:op,id,pid:s.pid,name:state.name,might:state.might,clan:s.clan?.id,builds,chat};
    try{Object.assign(state,await world(this.env,data))}catch{state.socialOffline=true}
    return reply({ok:true,state});
  }
}
const valid=name=>typeof name==='string'&&/^[\p{L}\p{N} _.-]{2,22}$/u.test(name.trim());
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
    if(C.MAINTENANCE)return fail('maintenance',503);
    if (!['/v2','/api'].includes(url.pathname) || req.method !== 'POST') {
      return new Response('Битва альянсов: сервер работает', { headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    let body;
    try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'Плохой запрос' }, { status: 400, headers: CORS }); }

    if(!body||typeof body!=='object'||JSON.stringify(body).length>16384)return fail('invalid');
    for(const k of ['op','id','name','key','target','k','initData'])if(k in body&&typeof body[k]!=='string')return fail('invalid');
    let id = null;
    if (env.BOT_TOKEN) {
      id = body.initData ? await telegramId(body.initData, env.BOT_TOKEN) : null;
    } else if (typeof body.guest === 'string' && /^[a-z0-9]{8,64}$/.test(body.guest)) {
      id = 'g:' + body.guest;
    }
    if (!id) return Response.json({ ok: false, error: 'Вход не подтверждён' }, { status: 401, headers: CORS });

    if(url.pathname==='/v2'){
      const params=new URLSearchParams(body.initData);
      if(env.BOT_TOKEN&&!(Math.abs(Date.now()/1000-Number(params.get('auth_date')))<86400))return fail('expired',401);
      const chat=env.BOT_TOKEN?params.get('chat_instance'):null;
      return call(env,id,'base',{id,body,chat});
    }
    const stub = env.PLAYER.get(env.PLAYER.idFromName(id));
    const res = await stub.fetch('https://player/', { method: 'POST', body: JSON.stringify(body) });
    const out = new Response(res.body, res);
    for (const k in CORS) out.headers.set(k, CORS[k]);
    return out;
  }
};
