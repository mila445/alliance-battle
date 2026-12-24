// Автоигроки и проверка на обман. Всё идёт через настоящий сервер в памяти, время ускорено.
// node tests/play.mjs [уровень штаба, по умолчанию 30]
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {registerHooks} from 'node:module';
registerHooks({resolve(id,ctx,next){
 if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};
 return next(id,ctx);
}});
const {CONFIG:C,migrate}=await import('../domain/engine.mjs');
C.LAUNCH=false;C.SHOWCASE=false;C.clanPrice=0;C.rps=1000;C.perMinute=1e9;
const {default:worker,Player}=await import('../server/worker.js');
const objects=new Map(),env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){
  const db=new Map(),sq=new DatabaseSync(':memory:');
  const storage={setAlarm(){},deleteAlarm(){},get:k=>structuredClone(db.get(k)),put:(k,v)=>{db.set(k,structuredClone(v))},transactionSync:f=>f(),
   sql:{exec(q,...a){if(q.startsWith('CREATE')){sq.exec(q);return}const r=sq.prepare(q).all(...a);return {toArray:()=>r}}}};
  let chain=Promise.resolve();
  objects.set(id,new Player({storage,db,blockConcurrencyWhile:f=>{const r=chain.then(f);chain=r.catch(()=>{});return r}},env));
 }
 const p=objects.get(id);return {fetch:(u,o)=>p.fetch(new Request(u,o))};
}}};
let now=Date.UTC(2026,0,5,9);Date.now=()=>now;
const H=3600000,goal=+process.argv[2]||30;
async function post(body,extra={}){
 const res=await worker.fetch(new Request('https://game/v2',{method:'POST',body:JSON.stringify(body)}),{...env,...extra});
 const text=await res.text();let data;try{data=JSON.parse(text)}catch{throw Error('не JSON: '+res.status+' '+text.slice(0,200))}
 assert(res.status<500,'сервер упал: '+JSON.stringify(body).slice(0,200)+' '+text.slice(0,300));
 return data;
}
const last={};
async function ask(guest,op,values={}){
 now+=50;const r=await post({guest,op,map:true,...values});
 if(r.state){healthy(r.state,guest+' '+op);last[guest]=r.state}
 return r;
}
// В состоянии не бывает NaN, бесконечностей и отрицательных запасов.
function healthy(s,where){
 for(const part of ['res','army','bag','wounded'])for(const [k,n] of Object.entries(s[part]||{}))assert(Number.isFinite(n)&&n>=0,`${where}: ${part}.${k} = ${n}`);
 assert(Number.isSafeInteger(s.tokens)&&s.tokens>=0,where+': жетоны '+s.tokens);
 assert(!/:null,"y"|NaN/.test(JSON.stringify(s.map.me)),where+': место на карте');
}
const goods=['fuel','energy','food'];
// Ищет свободную клетку настоящими запросами, как это делает игрок.
async function place(g,k){
 const s=last[g];
 for(let x=-s.radius*5+2.5;x<s.radius*5;x+=2.5)for(let z=-s.radius*5+2.5;z<s.radius*5;z+=2.5){
  const p={x:x/5,z:z/5};const r=await ask(g,'build',{k,...p,r:0});
  if(r.ok)return true;
  if(!['size','occupied','invalid'].includes(r.error))return false;
 }
 throw Error('нет места для '+k);
}
const errors={};
const tryIt=async(g,op,v)=>{const r=await ask(g,op,v);if(!r.ok)errors[op+':'+r.error]=(errors[op+':'+r.error]||0)+1;return r.ok};
async function visit(g){
 let s=(await ask(g,'state')).state;
 if(s.login)assert(await tryIt(g,'login'),'ежедневный вход не выдался');
 await tryIt(g,'collect');
 for(const x of last[g].steps.filter(x=>x.done&&!x.claimed).slice(0,6))await tryIt(g,'claim',{id:x.id});
 for(let i=0;i<8;i++){
  s=last[g];const busy=s.jobs.filter(j=>j.op==='build').length>=s.builders;
  const plans=busy?s.nextPlans:s.plans,all=[...Object.values(plans||{}),...(busy?[]:Object.values(s.offers))].filter(p=>p&&!p.need.length&&!(busy?false:s.jobs.some(j=>j.k===p.k)));
  const hq=plans?.hq||s.plans.hq,want=[...(hq?.need||[]),'hq','warehouse','tank','pump','wind','kitchen','voenkomat','barracks','hospital','clan','intel','research'];
  const fits=p=>goods.every(r=>(p.price[r]||0)<=s.caps[r]);
  const pick=want.map(k=>all.find(p=>(p.k===k||p.k.startsWith(k+':'))&&fits(p)&&(p.k==='hq'||p.target<=s.sites.hq.l))).filter(Boolean).find(p=>goods.every(r=>s.res[r]+(s.bag[r]||0)>=(p.price[r]||0)));
  if(!pick)break;
  for(const r of goods)if(s.res[r]<(pick.price[r]||0))await tryIt(g,'open',{id:r,n:Math.min(s.bag[r],Math.ceil(pick.price[r]-s.res[r]))});
  const ok=busy?await tryIt(g,'queue',{k:pick.k}):s.sites[pick.k]?await tryIt(g,'build',{k:pick.k}):await place(g,pick.k);
  if(!ok)break;
 }
 s=last[g];
 const unit=s.catalog.voenkomat?.filter(u=>u.available&&!u.med).at(-1);
 if(unit&&!s.jobs.some(j=>j.k==='voenkomat')){
  const n=Math.min(unit.batch,unit.maxHire??0,...goods.map(r=>Math.floor(s.res[r]*.2/(unit.price[r]||1))));if(n>0)await tryIt(g,'hire',{k:'voenkomat',id:unit.id,n});
 }
 if(s.ward?.n&&s.ward.price.food<=s.res.food&&!s.jobs.some(j=>j.k==='hospital'))await tryIt(g,'healAll');
 const node=s.tech.find(x=>!x.lock);if(node&&!s.jobs.some(j=>j.k==='research'))await tryIt(g,'study',{k:'research',id:node.id});
 const point=s.map.points.find(p=>!p.occupied&&!p.busy&&p.tier===s.map.me.tier);
 if(point&&!s.marches.some(m=>!m.enemy)&&Object.values(s.army).some(n=>n>10)){
  const army=Object.fromEntries(Object.entries(last[g].army).filter(([id,n])=>n>1&&!s.roster.find(u=>u.id===id)?.scout).map(([id,n])=>[id,Math.floor(n/2)]));
  if(Object.keys(army).length)await tryIt(g,'march',{target:point.id,army});
 }
}
const A='novichok1',B='novichok2';
await ask(A,'state');await ask(B,'state');
assert.equal(last[A].sites.hq.l,1);assert(!last[A].demo);
let friends=false,clan=false,raids=0,aids=0,days=0;
const spread=now;
while(Math.min(last[A].sites.hq.l,last[B].sites.hq.l)<goal&&days<900){
 for(let v=0;v<5;v++){await visit(A);await visit(B);now+=3.2*H}
 now=spread+(++days)*24*H;
 if(!clan&&last[A].sites.clan?.l&&last[B].sites.clan?.l){
  assert((await ask(A,'create',{name:'Тест клан',emblem:2})).ok);
  const id=(await ask(B,'alliances')).state.alliances[0].id;assert((await ask(B,'join',{key:id})).ok);
  assert((await ask(A,'squad',{act:'say',text:'привет'})).ok);
  const chat=await ask(B,'squad',{act:'chat'});assert.equal(chat.squad.chat.at(-1).text,'привет');clan=true;
 }
 if(clan){await tryIt(A,'helpAll');await tryIt(B,'helpAll')}
 if(clan&&!friends){
  const r=await ask(A,'raid',{base:last[B].pid,army:{rifle:1}});assert(!r.ok,'соклановца атаковать нельзя');
  assert((await ask(A,'friend',{target:last[B].pid,answer:'ask'})).ok);assert((await ask(B,'friend',{target:last[A].pid,answer:'yes'})).ok);friends=true;
 }
 if(friends&&days%9===0){const id=Object.keys(last[A].army).find(k=>last[A].army[k]>5&&!last[A].roster.find(u=>u.id===k)?.scout);if(id&&(await ask(A,'aid',{base:last[B].pid,army:{[id]:3}})).ok)aids++}
 // Третий игрок воюет с первым.
 if(days>4&&days%11===0){
  await ask('vrag00001','state');objects.get('g:vrag00001').ctx.db.forEach((s,k)=>{if(s?.sites){s.army={rifle:5000};s.graceUntil=0;s.shield=0;objects.get('g:vrag00001').ctx.storage.put(k,s)}});
  if((await ask('vrag00001','raid',{base:last[A].pid,army:{rifle:4000}})).ok)raids++;
 }
}
console.log(`штаб ${last[A].sites.hq.l} и ${last[B].sites.hq.l} за ${days} дней, налётов ${raids}, подкреплений ${aids}, отказы:`,errors);
assert(last[A].sites.hq.l>=goal&&last[B].sites.hq.l>=goal,'тупик: штаб '+last[A].sites.hq.l);
if(goal>=10)assert(friends&&clan&&aids);

// ---------- Обман ----------
const evil=[-1,0,1.5,1e21,-1e21,'1','','__proto__','constructor',null,[],{},true,Number.MAX_SAFE_INTEGER,'x'.repeat(300),{rifle:-5},{rifle:1e15},{rifle:.5},{__proto__x:1},{constructor:3}];
const ops=['build','queue','unqueue','hire','heal','healAll','study','boost','buy','open','claim','login','collect','reserve','release','march','recall','scout','raid','aid','friend','squad','visit','join','create','leave','turret','fence','move','relocate','shield','mute','coach','profile','help','helpAll','invoice','notify','rank','alliances','window','xxx','constructor'];
const keys=['k','id','n','uid','target','base','army','x','z','y','r','slot','at','size','name','text','act','answer','key','emblem','choice','enabled','seen','center','after','seq'];
let seed=7;const rnd=n=>(seed=Math.imul(seed,1103515245)+12345>>>0)%n;
const good=()=>[last[A].pid,last[B].pid,'hq','warehouse','rifle','voenkomat','tokens','any:60',last[A].map.points[0]?.id,1,2,5][rnd(12)];
const worth=s=>s.tokens+Object.values(s.bag).reduce((a,b)=>a+b,0);
let passed=0;
// Правильная команда, в которой испорчено одно поле: так обман похож на настоящий.
const orders=()=>{const s=last[B],p=s.map.points[rnd(s.map.points.length)]?.id,j=s.jobs[0]?.uid||1,m=s.marches[0]?.uid||1,k=Object.keys(s.sites)[rnd(9)];return [
 ['build',{k}],['build',{k:'pump:3',x:3.5,z:3.5,r:0}],['queue',{k}],['unqueue',{uid:s.queue[0]?.uid||1}],['hire',{k:'voenkomat',id:'rifle',n:3}],['study',{k:'research',id:s.tech[rnd(9)].id}],
 ['boost',{id:'any:60',uid:j}],['boost',{id:'march:60',uid:m}],['buy',{id:'any:60'}],['buy',{id:'fuel',size:1}],['open',{id:'fuel',n:5}],['open',{id:'tokens',n:1}],['claim',{id:s.steps[0]?.id||'hq2'}],['login',{}],
 ['reserve',{choice:{res:{fuel:5,energy:5,food:5},army:{rifle:1}}}],['release',{}],['march',{target:p,army:{rifle:5}}],['recall',{uid:m}],['raid',{base:last[A].pid,army:{rifle:5}}],['raid',{base:s.pid,army:{rifle:5}}],['aid',{base:last[A].pid,army:{rifle:2}}],
 ['friend',{target:last[A].pid,answer:'break'}],['squad',{act:'kick',target:last[A].pid}],['squad',{act:'lead',target:s.pid}],['squad',{act:'say',text:'ок'}],['squad',{act:'erase',seq:1}],['turret',{slot:0,at:1}],['fence',{n:3}],['move',{k,x:1.5,z:1.5,r:1}],['relocate',{x:5,y:5}],['shield',{id:'shield:600'}],['help',{target:last[A].pid,uid:j}],['invoice',{n:0}],['profile',{name:'Тест'}],['mute',{id:'army',enabled:true}]]};
const nested=b=>b.army||b.choice?.res;
for(let i=0;i<6000;i++){
 let op,body={};
 if(i%4===0){op=ops[rnd(ops.length)];for(const k of keys)if(rnd(3)===0)body[k]=rnd(2)?evil[rnd(evil.length)]:good()}
 else{const list=orders();[op,body]=list[rnd(list.length)];const ks=Object.keys(body);
  if(i%4!==1&&ks.length){const k=ks[rnd(ks.length)],inner=nested(body);if(inner&&rnd(2)){const q=Object.keys(inner);inner[q[rnd(q.length)]]=evil[rnd(evil.length)]}else body[k]=evil[rnd(evil.length)]}
  if(i%50===0)now+=H}
 const before=worth(last[B]);
 const r=await ask(B,op,body);if(r.ok)passed++;
 if(!r.ok&&r.state)assert(worth(r.state)<=before,'отказ прибавил ценности '+op);
 if(!r.ok)assert(typeof r.error==='string'&&!/undefined|TypeError|cannot|read|SQLITE/i.test(r.error),op+': '+r.error+' '+JSON.stringify(body));
}
// Подпись Telegram: чужая, старая, с подменённым игроком.
const bot='1:'+crypto.randomBytes(8).toString('hex');
const signed=(user,date,by=bot)=>{const p=new URLSearchParams({auth_date:String(date),user:JSON.stringify(user)});
 const line=[...p].sort(([a],[b])=>a<b?-1:1).map(([k,v])=>k+'='+v).join('\n');
 p.set('hash',crypto.createHmac('sha256',crypto.createHmac('sha256','WebAppData').update(by).digest()).update(line).digest('hex'));return p};
const E={BOT_TOKEN:bot},day=Math.floor(now/1000),me={id:77,first_name:'Я'};
const enter=p=>post({op:'state',initData:p.toString()},E);
assert((await enter(signed(me,day))).ok);
assert(!(await enter(signed(me,day,'2:x'))).ok);
assert(!(await enter(signed(me,day-90000))).ok);
{const p=signed(me,day);p.set('user',JSON.stringify({id:1}));assert(!(await enter(p)).ok)}
{const p=signed(me,day);p.delete('hash');assert(!(await enter(p)).ok)}
C.LAUNCH=true;assert(!(await post({op:'state',guest:A},E)).ok,'после запуска гостей нет');C.LAUNCH=false;
// Спам одного игрока упирается в предел.
C.rps=5;{const r=await Promise.all(Array.from({length:40},()=>post({op:'state',guest:A})));assert(r.filter(x=>x.ok).length<=6);assert(r.some(x=>x.error==='rate'))}
C.rps=1000;C.perMinute=150;now+=120000;{let ok=0;for(let i=0;i<200;i++){now+=10;ok+=(await post({op:'state',guest:B})).ok?1:0}assert(ok<=151)}
console.log('OK: play —',goal,'уровней без тупика, 6000 плохих запросов (прошло '+passed+'), подпись, спам');
