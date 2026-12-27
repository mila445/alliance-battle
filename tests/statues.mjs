import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};
 return next(id,ctx);
}});
// Шлюз проверяем на боевой базе, даже когда для показа включён SHOWCASE.
const {CONFIG}=await import('../domain/engine.mjs');
CONFIG.LAUNCH=false;CONFIG.SHOWCASE=false;
const {default:worker,Player}=await import('../server/worker.js');
const {STATUES,statues,statueSchema}=await import('../server/statues.mjs');
CONFIG.rps=1e9;CONFIG.perMinute=1e9;
const objects=new Map();
const env={ADMIN_TELEGRAM_ID:'9',PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sqlite=new DatabaseSync(':memory:');let lock=Promise.resolve();
  const storage={setAlarm(t){this.due=t},deleteAlarm(){this.due=null},getAlarm(){return this.due??null},deleteAll(){db.clear()},get:k=>structuredClone(db.get(k)),put:(k,v)=>db.set(k,structuredClone(v)),transactionSync:fn=>fn(),
   sql:{exec(q,...args){if(q.startsWith('CREATE')){sqlite.exec(q);return}const rows=sqlite.prepare(q).all(...args);return {toArray:()=>rows}}}};
  // Замок как у Cloudflare: запросы к одной базе идут по очереди.
  objects.set(id,new Player({storage,waitUntil:p=>{p?.catch?.(()=>{})},blockConcurrencyWhile:f=>{const r=lock.then(f);lock=r.catch(()=>{});return r}},env));
 }
 const p=objects.get(id);return {fetch:async(url,o)=>{if(cut&&url.endsWith('/world')&&JSON.parse(o.body).act==='take'){cut=false;await p.fetch(new Request(url,o));throw Error('network')}return p.fetch(new Request(url,o))}};
}}};
let now=Date.now(),cut=false;Date.now=()=>now;
const ask=async(guest,op,v={})=>{now+=1001;return (await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify({guest,op,...v})}),env)).json()};
const boss=async(op,v={})=>{now+=1001;return (await env.PLAYER.get('tg:9').fetch('https://game/base',{method:'POST',body:JSON.stringify({id:'tg:9',body:{op,...v}})})).json()};
const edit=(id,f)=>{const db=objects.get(id).ctx.storage,s=db.get('base2');f(s);db.put('base2',s);return db.get('base2')};
const st=(g,act,v={})=>ask(g,'statue',{act,...v}),A='buyer0001',B='buyer0002';
const cell=s=>{for(let x=-s.radius+.5;x<s.radius;x++)for(let z=-s.radius+.5;z<s.radius;z++)if(!s.blocked.includes([x-.5,z-.5].join())&&!Object.values(s.sites).some(b=>Math.abs(b.x-x)<1.6&&Math.abs(b.z-z)<1.6))return {x,z}};
// ---------- продажа закрыта: игрок не видит и не может ничего, владелец покупает с пробными номерами ----------
STATUES.stage='test';STATUES.lent=[];
let r=await ask(A,'state');assert(!/statue/i.test(JSON.stringify(r)));edit('g:'+A,s=>{s.tokens=9999});
for(const act of ['look','buy','put','stow'])assert.equal((await st(A,act,{id:'gold',x:.5,z:1.5})).error,'locked');
assert.equal(objects.get('g:'+A).ctx.storage.get('base2').tokens,9999);
r=await boss('state');assert(r.state.statue.test);assert.deepEqual(r.state.statue.price,{gold:300,silver:150,bronze:50});assert.deepEqual(r.state.statue.mine,{});
assert.equal((await boss('statue',{act:'buy',id:'gold'})).error,'tokens');
edit('tg:9',s=>{s.tokens=500;s.spent=0});r=await boss('statue',{act:'buy',id:'gold'});assert.equal(r.state.tokens,200);assert.equal(r.state.statue.left.gold,149);const trial=r.state.statue.mine.gold.no;assert(trial>=1&&trial<=150);
{const at=cell(r.state);assert((await boss('statue',{act:'put',id:'gold',...at})).ok);const peek=await (await env.PLAYER.get('tg:9').fetch('https://game/peek',{method:'POST',body:'{}'})).json();assert(peek.base.sites.hq);assert(!/statue/i.test(JSON.stringify(peek)),'гость видит статуэтку до продажи')}
// ---------- продажа открыта ----------
STATUES.stage='sale';
r=await boss('state');assert.deepEqual(r.state.statue.mine,{});assert.equal(r.state.tokens,500,'жетоны за пробную вернулись');assert.equal(r.state.statue.test,undefined);assert.equal((await boss('state')).state.tokens,500,'второй раз не возвращаем');
r=await st(A,'buy',{id:'gold'});assert.equal(r.state.tokens,9699);assert.equal(r.state.statue.left.gold,149,'пробные номера не занимают настоящие');const no=r.state.statue.mine.gold.no;
assert.equal((await st(A,'buy',{id:'gold'})).error,'owned');
for(const id of ['','platinum','__proto__','constructor','toString'])assert.equal((await st(A,'buy',{id})).error,'invalid');
assert.equal((await st(A,'steal',{id:'gold'})).error,'invalid');assert.equal((await st(A,'put',{id:'silver',x:.5,z:.5})).error,'locked');
// Два нажатия разом: одна статуэтка, одно списание.
{edit('g:'+A,s=>{s.tokens=1000});const all=await Promise.all([1,2,3,4].map(()=>st(A,'buy',{id:'silver'})));assert.equal(all.filter(x=>x.ok).length,1);assert.equal(objects.get('g:'+A).ctx.storage.get('base2').tokens,850)}
// Связь оборвалась после выдачи номера: жетоны целы, повтор даёт тот же номер.
{cut=true;const lost=await st(A,'buy',{id:'bronze'});assert.equal(lost.ok,false);assert.equal(objects.get('g:'+A).ctx.storage.get('base2').tokens,850);r=await st(A,'buy',{id:'bronze'});assert(r.ok);assert.equal(r.state.tokens,800);assert.equal(r.state.statue.left.bronze,149)}
// Место: только свободная клетка своей базы.
const s=r.state,good=cell(s),hq=s.sites.hq;
for(const p of [{},{x:null,z:null},{x:'0.5',z:.5},{x:0,z:0},{x:99.5,z:.5},{x:NaN,z:.5},{x:hq.x,z:hq.z},{x:hq.x-.5,z:hq.z-.5}])assert.match((await st(A,'put',{id:'gold',...p})).error,/^(occupied|invalid)$/,JSON.stringify(p));
assert((await st(A,'put',{id:'gold',...good})).ok);assert.equal((await st(A,'put',{id:'silver',...good})).error,'occupied');
assert.deepEqual((await ask(A,'state')).state.statue.mine.gold,{no,...good});
{const peek=await (await env.PLAYER.get('g:'+A).fetch('https://game/peek',{method:'POST',body:'{}'})).json();assert.deepEqual(peek.base.statues,[{kind:'gold',no,...good}])}
// На клетке выросло здание — статуэтка в рюкзаке, номер прежний.
r=await ask(A,'move',{k:'warehouse',x:good.x,z:good.z,r:0});assert(r.ok,r.error);assert.deepEqual(r.state.statue.mine.gold,{no});
assert((await st(A,'put',{id:'gold',...cell(r.state)})).ok);assert.deepEqual((await st(A,'stow',{id:'gold'})).state.statue.mine.gold,{no});
// ---------- 150 штук: все номера разные, 151-й не достаётся ----------
{const db=new DatabaseSync(':memory:');db.exec(statueSchema);const rows=(q,...a)=>db.prepare(q).all(...a),nos=[];
 for(let i=0;i<150;i++)nos.push(statues(rows,rows,{act:'take',run:'sale',kind:'gold',pid:'p'+i},i).no);
 assert.deepEqual([...nos].sort((a,b)=>a-b),Array.from({length:150},(_,i)=>i+1));assert.notDeepEqual(nos,[...nos].sort((a,b)=>a-b),'номера не по порядку');
 assert.equal(statues(rows,rows,{act:'take',run:'sale',kind:'gold',pid:'late'},1).error,'soldout');assert.equal(statues(rows,rows,{act:'take',run:'sale',kind:'gold',pid:'p7'},1).no,nos[7]);assert.equal(statues(rows,rows,{act:'left',run:'sale'},1).left.silver,150)}
// Раскуплено через весь сервер: жетоны не списаны.
{await ask(B,'state');edit('g:'+B,x=>{x.tokens=300});const reg=objects.get('registry:base2').ctx.storage.sql;for(let i=1;i<=150;i++)reg.exec('INSERT OR IGNORE INTO statues VALUES(?,?,?,?,?)','sale','gold',i,'x'+i,0);
 assert.equal((await st(B,'buy',{id:'gold'})).error,'soldout');assert.equal(objects.get('g:'+B).ctx.storage.get('base2').tokens,300)}
// Таймер: 10 января по Киеву ещё можно, в полночь сервер закрывает продажу сам.
{assert.equal(new Date(STATUES.until).toLocaleString('sv',{timeZone:'Europe/Kiev'}),'2027-01-11 00:00:00');const was=now;await ask(B,'state');edit('g:'+B,x=>{x.tokens=5000});
 assert.equal((await ask(B,'state')).state.statue.until,STATUES.until);now=STATUES.until-5000;assert((await st(B,'buy',{id:'bronze'})).ok);now=STATUES.until;assert.equal((await st(B,'buy',{id:'silver'})).error,'ended');
 const v=(await ask(B,'state')).state;assert(v.statue.over);assert.equal(v.tokens,4950);assert(v.statue.mine.bronze.no);await ask('buyer0003','state');assert.equal((await ask('buyer0003','state')).state.statue,undefined);
 objects.get('g:'+B).ctx.storage.put('base2',{...objects.get('g:'+B).ctx.storage.get('base2'),statues:{}});now=was}
// Продажа закончилась, зима выключена: купленное остаётся навсегда, его можно двигать, гости видят; остальным раздел закрыт.
{STATUES.stage='over';const own=(await ask(A,'state')).state;assert.equal(own.winter,undefined);assert(own.statue.over);assert.equal(own.statue.mine.gold.no,no);assert.equal(own.statue.mine.silver.no,objects.get('g:'+A).ctx.storage.get('base2').statues.silver.no);
 const at=cell(own);assert((await st(A,'put',{id:'gold',...at})).ok);const peek=await (await env.PLAYER.get('g:'+A).fetch('https://game/peek',{method:'POST',body:'{}'})).json();assert.deepEqual(peek.base.statues,[{kind:'gold',no,...at}]);
 now+=400*86400000;assert.deepEqual((await ask(A,'state')).state.statue.mine.gold,{no,...at},'через год на месте');assert((await st(A,'stow',{id:'gold'})).ok);
 assert.equal((await ask(B,'state')).state.statue,undefined);assert.equal((await st(B,'buy',{id:'silver'})).error,'locked');assert.equal((await boss('statue',{act:'buy',id:'silver'})).error,'ended');STATUES.stage='sale'}
// Удалил аккаунт: номер остаётся занятым, вторую такую же никто не получит.
assert((await ask(A,'erase',{text:'erase'})).ok);assert.equal(objects.get('registry:base2').ctx.storage.sql.exec('SELECT pid FROM statues WHERE run=? AND kind=? AND no=?','sale','gold',no).toArray()[0].pid,null);
// На время владельцу: бесплатно, на базе, номер занят; забрали — номер снова в продаже, купленное не тронуто.
{const reg=objects.get('registry:base2').ctx.storage.sql,used=()=>reg.exec('SELECT count(*) AS n FROM statues WHERE run=? AND kind=?','sale','bronze').toArray()[0].n,was=used();edit('tg:9',s=>{s.statues={};s.tokens=100});STATUES.lent=['bronze'];
 let v=(await boss('state')).state;const b=v.statue.mine.bronze;assert(b.no>=1&&b.no<=150);assert(b.x!=null);assert.equal(v.tokens,100);assert.equal(used(),was+1);assert.deepEqual((await boss('state')).state.statue.mine.bronze,b,'второй раз не выдаём');
 assert((await boss('statue',{act:'stow',id:'bronze'})).ok);assert.deepEqual((await boss('state')).state.statue.mine.bronze,{no:b.no});assert.equal((await ask('buyer0004','state')).state.statue?.mine.bronze,undefined,'только владельцу');
 STATUES.lent=[];v=(await boss('state')).state;assert.equal(v.statue.mine.bronze,undefined);assert.equal(v.tokens,100);assert.equal(used(),was)}
console.log('OK: статуэтки: номера, деньги, клетки, закрытая продажа');
