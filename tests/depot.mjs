// Новые склады на пробе: до CONFIG.depot.open их видит и строит только владелец, соседи о резервном не узнают.
import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import assert from 'node:assert/strict';import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};return next(id,ctx)}});
const {CONFIG}=await import('../domain/engine.mjs');CONFIG.LAUNCH=false;CONFIG.SHOWCASE=false;CONFIG.rps=CONFIG.perMinute=1e9;CONFIG.depot.open=false;
const {Player}=await import('../server/worker.js');
const objects=new Map(),env={ADMIN_TELEGRAM_ID:'9',PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){const db=new Map(),sq=new DatabaseSync(':memory:');let lock=Promise.resolve();
  const storage={setAlarm(){},deleteAlarm(){},getAlarm(){return null},deleteAll(){db.clear()},get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),transactionSync:f=>f(),sql:{exec(q,...a){if(q.startsWith('CREATE')){sq.exec(q);return}const r=sq.prepare(q).all(...a);return {toArray:()=>r}}}};
  objects.set(id,new Player({storage,waitUntil:p=>{p?.catch?.(()=>{})},blockConcurrencyWhile:f=>{const r=lock.then(f);lock=r.catch(()=>{});return r}},env))}
 const p=objects.get(id);return {fetch:(u,o)=>p.fetch(new Request(u,o))}}}};
let now=Date.now();Date.now=()=>now;
const ask=async(id,op,v={},path='/base')=>{now+=1001;return (await env.PLAYER.get(id).fetch('https://game'+path,{method:'POST',body:JSON.stringify({id,body:{op,...v},...v})})).json()};
const edit=(id,f)=>{const db=objects.get(id).ctx.storage,s=db.get('base2');f(s);db.put('base2',s);return db.get('base2')};
const K='warehouse:1',rich=s=>{s.sites.hq.l=15;for(const r in s.res)s.res[r]=1e6};
for(const id of ['tg:9','tg:5']){await ask(id,'state');edit(id,rich)}
const cell=s=>{for(let x=-s.radius+.5;x<s.radius;x++)for(let z=-s.radius+.5;z<s.radius;z++)if(!s.blocked.includes([x-.5,z-.5].join())&&!Object.values(s.sites).some(b=>Math.abs(b.x-x)<1.6&&Math.abs(b.z-z)<1.6))return {x,z,r:0}};
let r=await ask('tg:5','state');assert(!r.state.depot&&!r.state.offers.warehouse&&r.state.limits.warehouse[2]===1);
r=await ask('tg:5','build',{k:K,...cell(r.state)});assert(!r.ok&&r.error==='locked');
// Владельцу резервный поставлен даром один раз; убрали — второй раз сам не появится, но построить можно.
r=await ask('tg:9','state');const gift=r.state.sites[K];assert(gift&&gift.l===1);assert.equal(Object.values(r.state.sites).filter(b=>b.k!=='hq'&&b.x===gift.x&&b.z===gift.z).length,1);assert(!(await ask('tg:5','state')).state.sites[K]);
edit('tg:9',s=>{delete s.sites[K]});r=await ask('tg:9','state');assert(!r.state.sites[K]);
assert(r.state.depot&&r.state.offers.warehouse.k===K&&r.state.limits.warehouse[2]===2);
const cap=r.state.caps.food;r=await ask('tg:9','build',{k:K,...cell(r.state)});assert(r.ok,r.error);
now+=86400000;r=await ask('tg:9','state');assert.equal(r.state.sites[K].l,1);assert(r.state.caps.food>cap);
const base=(await ask('tg:9','x',{},'/peek')).base;assert(base&&!base.sites[K]&&base.sites.warehouse,'сосед видит резервный склад');
// Открыли всем.
CONFIG.depot.open=true;r=await ask('tg:5','state');assert(r.state.depot);r=await ask('tg:5','build',{k:K,...cell(r.state)});assert(r.ok,r.error);
// Файл складов грузится только по признаку сервера.
const js=new URL('../js/',import.meta.url);for(const f of fs.readdirSync(js))for(const l of fs.readFileSync(new URL(f,js),'utf8').split('\n'))if(/depot\.js'/.test(l)&&!l.startsWith('//'))assert(f==='command.js',f+' грузит склады');
assert(/if\(!s\.depot\|\|depotOn\)return/.test(fs.readFileSync(new URL('command.js',js),'utf8')));
console.log('OK: новые склады видит только владелец, после открытия — все');process.exit(0);
