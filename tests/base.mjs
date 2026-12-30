import assert from 'node:assert/strict';
import {siteBattle,migrate,act,view,help,settle,casualties,battleLosses,scout,raidStart,defend,raidEnd,resistance,CONFIG,cells,fits} from '../domain/engine.mjs';
CONFIG.LAUNCH=false;CONFIG.SHOWCASE=true;
let t=Date.UTC(2026,11,19,9);
const fresh=demo=>{const s=migrate(null,t,demo);settle(s,t);return s};
let s=fresh(false);
const doIt=a=>act(s,a,t), advance=ms=>settle(s,t+=ms);
assert.equal(Object.keys(s.sites).length,8);
assert.equal(view(s).income.fuel,100*CONFIG.pace.output);
assert.throws(()=>doIt({op:'build',k:'barracks'}),/locked/);
assert.throws(()=>doIt({op:'build',k:'pump:1',x:.5,z:.5,r:0}),/occupied/);
assert.throws(()=>doIt({op:'build',k:'factory',x:.5,z:2.5,r:0}),/locked/);
doIt({op:'build',k:'pump:1',x:.5,z:2.5,r:0});
assert.equal(view(s).income.fuel,100*CONFIG.pace.output);
assert.throws(()=>doIt({op:'build',k:'hq'}),/builders/);
advance(30000);assert.equal(view(s).income.fuel,200*CONFIG.pace.output);
doIt({op:'claim',id:'pump2'});assert.throws(()=>doIt({op:'claim',id:'pump2'}));
doIt({op:'build',k:'hq'});advance(60000);
assert.deepEqual(view(s).plans.hq.need,['warehouse']);
assert.equal(CONFIG.hqNeeds.length,30);
assert.deepEqual(CONFIG.hqNeeds[7],['research','barracks']);
assert.equal(cells({k:'x',r:1,x:.5,z:0},[2,1]).length,2);
s=fresh(true);
for(const p of Object.values(s.sites))assert(fits(s,p),p.k);
assert.equal(view(s).space.troops.max,300);
assert.equal(view(s).space.vehicles.max,30);
assert.equal(view(s).space.air.max,12);
s.res.steel=50000;
s.sites.voenkomat.l=8;s.sites['voenkomat:1'].l=3;s.sites.factory.l=13;
for(const [k,id,n] of [['voenkomat','rifle',100],['voenkomat:1','shield',50],['factory','10459',30],['hangar','10453',12]]){
 doIt({op:'hire',k,id,n});
 assert.equal(s.jobs.at(-1).end-t,CONFIG.demoTime*1000);
 assert.throws(()=>doIt({op:'hire',k,id,n}),/busy/);
}
assert.throws(()=>doIt({op:'hire',k:'factory:1',id:'10459',n:1}),/limit/);
advance(2500000);
assert.equal(s.army.rifle,100);
s.army['10446']=5;assert.equal(casualties(s,'rifle',20),12);
doIt({op:'heal',k:'hospital',id:'rifle',n:5});
assert.equal(s.wounded.rifle,12);
advance(16000);assert.equal(s.wounded.rifle,7);assert.equal(s.army.rifle,85);
const choice={res:{fuel:600,food:0,energy:0},army:{rifle:10,'10459':10}};
doIt({op:'reserve',choice});assert.equal(s.army.rifle,75);assert.equal(s.safe.army['10459'],10);
assert.throws(()=>doIt({op:'reserve',choice:{...choice,army:{rifle:11,'10459':10}}}));
doIt({op:'release'});assert.equal(s.army.rifle,85);
{ // Бункер отдельно от склада: спрятанное не мешает добыче, а достать можно только то, что влезет.
 const b=fresh(false);b.sites.bunker={...b.sites.warehouse,k:'bunker',l:5};const cap=view(b).caps.food,put=n=>act(b,{op:'reserve',choice:{res:{fuel:0,energy:0,food:n},army:{}}},b.t);
 const hide=Math.min(view(b).hide.res,Math.floor(cap/2));b.res.food=cap;put(hide);
 assert.equal(b.safe.res.food,hide);assert.equal(b.res.food,cap-hide);
 settle(b,b.t+400*3600000);assert.equal(b.res.food,cap,'склад добирается до края');assert.equal(b.safe.res.food,hide);
 put(0);assert.equal(b.safe.res.food,hide,'склад полон – запас остаётся в бункере');assert.equal(b.res.food,cap);
 b.res.food=cap-10.5;put(0);assert.equal(b.safe.res.food,hide-10);assert(b.res.food<=cap);
}
doIt({op:'study',k:'research',id:'economy:fuel:0'});
advance(31000);assert(Math.abs(view(s).income.fuel-606*CONFIG.pace.output)<1e-8);
doIt({op:'build',k:'warehouse'});assert(help(s,s.seq,'a',t));assert.equal(s.sites.warehouse.l,2);
doIt({op:'login'});assert.throws(()=>doIt({op:'login'}));advance(86400000);doIt({op:'login'});assert.equal(s.streak,2);
advance(172800000);doIt({op:'login'});assert.equal(s.streak,1);
s=fresh(false);s.sites.hq.l=12;s.res.food=2999;s.bag.food=30;doIt({op:'open',id:'food',n:30});assert.equal(s.bag.food,29);
s.res.fuel=20000;s.res.energy=20000;s.res.food=20000;s.sites.barracks.l=10;
doIt({op:'build',k:'barracks'});const uid=s.seq;
for(let i=0;i<5;i++)assert(help(s,uid,String(i),t));
assert(!help(s,uid,'11',t));assert(!help(s,uid,'0',t));
s.sites.clan={k:'clan',l:3};assert(help(s,uid,'6',t));assert(!help(s,uid,'7',t));
doIt({op:'boost',uid,id:'any:60'});assert.equal(s.bag['any:60'],1);
const old={lv:{hq:1,warehouse:3,voenkomat:5,barracks:2,pump:[2,3,1]},res:{fuel:4000},safe:{res:{food:100,energy:0,fuel:0},army:{rifle:1}},army:{shield:22},t};
s=migrate(old,t,false);settle(s,t);assert.equal(s.army.shield,22);assert.equal(s.res.fuel,4000);assert.equal(s.sites['pump:1'].l,3);
assert.equal(migrate(s,t,false),s);
console.log('OK: migration, gates, queues, help, storage, casualties, reserve, research, daily and rewards');


{
 const base=fresh(false);
 base.res.food=170;
 assert.equal(view(base).catalog.voenkomat.find(u=>u.id==='rifle').maxHire,2);
 assert.equal(view(base).catalog.voenkomat.find(u=>u.id==='shield').maxHire,0);
 base.army.rifle=99;
 assert.equal(view(base).catalog.voenkomat.find(u=>u.id==='rifle').maxHire,1);
 base.wounded.rifle=3;base.res.food=21;settle(base,base.t);
 assert.equal(view(base).healing.rifle.maxHeal,1);
}

{
 const d=fresh(true);
 assert(!Object.keys(d.sites).some(k=>k.startsWith('gun')));
 d.sites.gun={k:'gun',l:4,x:.5,z:1.5,r:0};
 migrate(d,t,true);
 assert.equal(d.parked.gun.l,4);assert(!d.sites.gun);
 assert(!view(d).offers.gun);
}

{
 // Экономика под 5 млн, вместимость +1 за уровень, исследования по порядку, таймеры от 30 с.
 const C=CONFIG,base=fresh(false);
 const v=view(base);
 assert.equal(v.plans['pump:0'].seconds,30);
 assert(C.hqTime[29]===1209600);
 for(const kind of ['troops','vehicles','air']){let prev=0;for(let l=1;l<=30;l++){const m=Math.max(Math.round(C.slots[kind][1]*C.slots[kind][2]**(l-1)),C.slots[kind][1]+l-1);assert(m>prev,kind+l);prev=m}}
 const top=C.storage[0]*C.storage[1]**29*1.3;assert(top>4.5e6&&top<5.5e6,String(top));
 const fuelTop=4*C.tankStorage[0]*C.tankStorage[1]**29*1.3;assert(fuelTop>4.5e6&&fuelTop<5.5e6,String(fuelTop));
 const d=fresh(true);d.t=t;
 const lock=id=>view(d).research?.find?.(n=>n.id===id)?.lock;
 d.tech={};
 assert.throws(()=>act(d,{op:'study',k:'research',id:'economy:fuel:1'},t),/locked/);
 assert.throws(()=>act(d,{op:'study',k:'research',id:'economy:tanks:0'},t),/locked/);
 d.tech['economy:fuel:0']=3;act(d,{op:'study',k:'research',id:'economy:fuel:1'},t);
 d.jobs=[];d.tech['economy:fuel:0']=2;d.tech['economy:fuel:1']=0;
 assert.throws(()=>act(d,{op:'study',k:'research',id:'economy:tanks:0'},t),/locked/);
 d.tech['economy:fuel:0']=3;act(d,{op:'study',k:'research',id:'economy:tanks:0'},t);
 console.log('OK: economy 5M, slots, research order, timers');
}

{
 const d=fresh(true);
 d.marches=[{uid:1,enemy:true,scout:true,start:t,end:t+90000},{uid:2,start:t,end:t+90000,army:{}}];
 const use=uid=>act(d,{op:'boost',uid,id:'march:60'},t);
 act(d,{op:'buy',id:'march:60'},t);
 assert.throws(()=>use(1));assert.equal(d.bag['march:60'],1);
 use(2);assert.equal(d.marches[1].end,t+30000);assert.throws(()=>use(2));
 assert(view(d).steps.some(task=>task.reward['march:60']));
 assert(view(d).marches[0].scout&&!view(d).marches[0].uid);
}

import {deliveryMode} from '../js/delivery.js';
assert.equal(deliveryMode({type:'wifi'},[],0),'wide');
assert.equal(deliveryMode({type:'cellular'},[],0),'paced');
assert.equal(deliveryMode({type:'wifi',saveData:true},[],0),'demand');
assert.equal(deliveryMode(null,[{transferSize:120000,requestStart:1,responseEnd:101}],2200),'wide');
assert.equal(deliveryMode(null,[{transferSize:120000,requestStart:1,responseEnd:1001}],4500),'paced');

{
 assert.equal(CONFIG.SHOWCASE,true);
 const base=fresh(true);base.demo=false;base.sites.hq.l=30;
 const sites=Object.values(base.sites);
 assert.deepEqual(CONFIG.blocked,[]);
 assert.equal(100-CONFIG.blocked.length-sites.flatMap(p=>cells(p)).length>=6,true);
 for(const [b,n] of Object.entries({voenkomat:4,factory:3,hangar:3})){
  assert.equal(sites.filter(p=>p.k.split(':')[0]===b).length,n);
 }
 const previous={};
 for(let l=1;l<30;l++){
  for(const p of sites)p.l=l;
  for(const [k,plan] of Object.entries(view(base).plans)){
   assert(plan.seconds>(previous[k]||0),k+' '+l);
   assert(!('steel' in plan.price));previous[k]=plan.seconds;
  }
 }
 assert.equal(previous.hq,Math.ceil(14*86400*CONFIG.pace.late));
 base.res.steel=500000;
 for(const p of sites)p.l=30;
 const {catalog,tech}=view(base);
 for(const [k,offers] of Object.entries(catalog))for(const u of offers){
  const [first,last,min,max]=({troops:[1,10,25,60],vehicles:[10,22,60,180],air:[20,30,180,300],scouts:[1,20,25,60]})[u.kind];
  assert.equal(u.seconds,5*Math.round((min+(max-min)*(u.vk-first)/(last-first))/5),u.name);
  assert.equal(u.batch,k.startsWith('voenkomat')?320:k.startsWith('factory')?64:k==='intel'?65:u.med?160:31);
  assert.equal(!!u.price.steel,!u.med&&['vehicles','air'].includes(u.kind));
 }
 const times=Object.fromEntries(Object.values(catalog).flat().map(u=>[u.id,u.seconds]));
 for(const [id,seconds] of Object.entries({rifle:25,night:60,10459:60,10474:160,10739:180,10764:300,drone1:25,10446:35,10451:80,10453:180,uav3:180}))assert.equal(times[id],seconds,id);
 for(const n of tech)assert.equal(!!n.price.steel,/^(vehicles|air):/.test(n.id));
 base.spent=500;base.tech['troops:speed:0']=5;
 for(const k of ['voenkomat','voenkomat:1','voenkomat:2','voenkomat:3']){
  base.sites[k].l=1;
  const hire=n=>act(base,{op:'hire',k,id:'rifle',n},t);
  assert.equal(view(base).catalog[k][0].maxHire,30);
  assert.throws(()=>hire(31),/limit/);hire(30);
  assert.equal(base.jobs.at(-1).end-t,676000);
 }
 const uid=base.jobs[0].uid;
 base.bag.tokens=5;
 assert.throws(()=>act(base,{op:'boost',id:'tokens',uid},t));
 assert.equal(base.jobs[0].end-t,676000);
 base.bag['troops:60']=1;act(base,{op:'boost',id:'troops:60',uid},t);
 assert.equal(base.jobs[0].end-t,616000);
 assert.equal(base.jobs[1].end-t,676000);
}
{
 // Сталь в магазине без лимита, но дорого; пачки ресурсов растут со складом и штабом.
 const base=fresh(false);base.tokens=12800;
 const buy=size=>act(base,{op:'buy',id:'steel',size},base.t);
 for(let i=0;i<6;i++)buy(0);
 buy(1);buy(2);assert.equal(base.tokens,0);assert.equal(base.bag.steel,6*500+2000+10000);
 assert.throws(()=>buy(3));assert.throws(()=>buy('1'));
 act(base,{op:'open',id:'steel',n:500},t);
 assert.equal(base.res.steel,500);
 const packs=view(base).shop.goods.fuel;
 assert.deepEqual(packs.map(p=>p.price),[40,80,140]);
 assert(packs.every((p,i)=>!i||p.n>packs[i-1].n));
 base.sites.hq.l=20;assert.deepEqual(view(base).shop.goods.fuel.map(p=>p.price),[160,320,560]);
 base.tokens=160;act(base,{op:'buy',id:'fuel',size:0},t);assert.equal(base.bag.fuel,packs[0].n);
 assert.equal(CONFIG.durations.at(-1),86400);
 base.sites.hq.l=9;assert(!view(base).steps.some(x=>x.reward.steel));
 base.sites.hq.l=10;base.goal=9;
 assert.equal(view(base).steps.find(x=>x.goal).reward.steel,200);
 assert(view(base).steps.filter(x=>x.key).every(x=>x.reward.steel===50));
 assert(!CONFIG.dailyReward.steel);
 // В режиме показа ресурсы, сталь и жетоны не кончаются.
 const d=fresh(true);d.res.steel=0;d.tokens=0;settle(d,t+1000);
 assert(d.res.steel>=CONFIG.demoStock&&d.tokens>=CONFIG.demoTokens);
}
{
 // Строгий поход: без медиков раненых нет, один медик всех не вытащит, хватает медиков — как раньше. Дома госпиталь спасает сам.
 const b=fresh(false);b.sites.hospital={k:'hospital',l:1,x:4.5,z:4.5,r:0};const go=(army,n)=>battleLosses(b,{rifle:n},army,true);
 assert.equal(go({rifle:100},100),0);assert.equal(go({rifle:100,'10446':1},100),4);assert.equal(go({rifle:100,'10446':50},100),60);
 assert.equal(battleLosses(b,{rifle:100},{rifle:100}),30);
 // Выход по часам: до срока отряд идёт по старым правилам, после — по строгим. Добыча сверх склада пропадает, рюкзак не трогаем.
 for(const [at,strict] of [[CONFIG.rules.at-7200000,false],[CONFIG.rules.at+1000,true]]){
  const s=fresh(false);s.t=at;s.shield=0;settle(s,at);s.army={rifle:500};s.res.food=view(s).caps.food;s.bag.food=7;
  assert.equal(view(s).strict,strict);
  const m=raidStart(s,{army:{rifle:100}},at,{id:'zz',name:'Z',x:s.map.me.x+3,y:s.map.me.y});assert.equal(!!m.strict,strict);
  raidEnd(s,m,{win:true,attack:1,defense:1,loot:{food:900,steel:5}},m.end);const steel=s.res.steel;settle(s,m.end+1);
  const r=s.reports.at(-1);assert.equal(s.bag.food,strict?7:907);assert.equal(s.res.steel,steel+5);
  assert.deepEqual(r.goods,{food:strict?0:900,steel:5});assert.deepEqual(r.over,strict?{food:900}:undefined);
 }
}
{
 // Госпиталь: 30% потерь всегда ранены, медики поднимают до 60%, без госпиталя раненых нет.
 const none=fresh(false);none.army={rifle:100,'10446':50};assert.equal(battleLosses(none,{rifle:10}),0);
 const base=fresh(false);base.army={rifle:200,'10459':20};
 base.sites.hospital={k:'hospital',l:1,x:4.5,z:4.5,r:0};
 assert.equal(battleLosses(base,{rifle:100,'10459':10}),33);
 assert.deepEqual(base.wounded,{rifle:30,'10459':3});assert.equal(base.army.rifle,100);
 base.army['10446']=100;assert.equal(battleLosses(base,{rifle:50}),30);
 // Лечить всех одной работой; кто лечится, уже не погибнет. Остальные теряются через сутки.
 base.res.food=50;act(base,{op:'heal',k:'hospital',id:'rifle',n:1},t);assert.equal(view(base).healing.rifle.maxHeal>0,true);
 const free=structuredClone(base);
 settle(free,t+3600000);assert.equal(free.wounded.rifle,59);
 free.res.food=3000;free.sites.warehouse.l=10;const n=view(free).ward.n;assert.equal(n,62);
 act(free,{op:'healAll'},t+3600000);assert.equal(free.jobs[0].n,62);assert.throws(()=>act(free,{op:'healAll'},t+3600000));
 settle(free,t+86400000*3);assert.equal(free.wounded.rifle,0);assert.equal(free.army.rifle,50+60);
 settle(base,t+86400001);assert.equal(base.wounded.rifle,0);assert.equal(base.army.rifle,51);
 assert.equal(base.reports.at(-1).title,'Раненые потеряны');
 // Прежнее сохранение без сроков получает полные сутки.
 const old=fresh(false);old.wounded={rifle:4};delete old.hurt;delete old.queue;settle(old,t+1000);
 assert.equal(old.hurt[0].end,old.hurt[0].end);settle(old,t+86000000);assert.equal(old.wounded.rifle,4);settle(old,t+86500000);assert.equal(old.wounded.rifle,0);
 const r=fresh(false);r.sites.hangar={k:'hangar',l:20,x:4.5,z:4.5,r:0};r.army={'10739':3};
 act(r,{op:'reserve',choice:{res:{fuel:0,food:0,energy:0},army:{'10739':0}}},t);
}
{
 const c=fresh(false);
 act(c,{op:'coach',seen:5},t);assert.throws(()=>act(c,{op:'coach',seen:5},t));assert.throws(()=>act(c,{op:'coach',seen:6},t));
 act(c,{op:'coach',skip:true},t);assert.deepEqual(view(c).coach,{skip:true,seen:[5]});
 act(c,{op:'coach',seen:20},t);assert.deepEqual(view(c).coach.seen,[5,7,10,20]);
}
{
 // Разведка: очки складываются, защита = 20 × радар²; ≥1 ресурсы, ≥2 численность, ≥4 состав, <1 потеря 20%.
 const me=fresh(false);me.army={drone1:10,uav1:4};
 const target={sites:{intel:{k:'intel',l:3}},res:{fuel:100,energy:200,food:300},army:{rifle:500,shield:100}};
 let rep=scout(me,target,{drone1:10},t);
 assert.equal(rep.defense,180);assert(rep.text.includes('не удалась'));assert.equal(me.army.drone1,8);
 rep=scout(me,target,{uav1:4},t);assert(rep.text.includes('Ресурсы: 100 / 200 / 300')&&rep.text.includes('Армия: 600')&&!rep.army);
 me.army.uav1=8;rep=scout(me,target,{uav1:8},t);assert.deepEqual(rep.army,target.army);
 assert.throws(()=>scout(me,target,{rifle:1},t));assert.throws(()=>scout(me,target,{uav1:99},t));
 assert.equal(view(me).reports.length,3);
 const d=fresh(true);d.army={drone5:50};act(d,{op:'scout',drill:true},t);assert.equal(d.reports.at(-1).power,2000);
}
// Последние бойцы каждого рода войск возвращаются из госпиталя сразу, но за жетоны.
{const h=migrate(null,t,false);settle(h,t);h.sites.hospital={k:'hospital',l:1,x:0,z:3,r:0};h.tokens=12;
 h.wounded={night:25,10474:3,rifle:4};h.hurt=[['night',25],['10474',3],['rifle',4]].map(([id,n])=>({id,n,end:t+9e6}));
 assert.deepEqual(view(h).ward.list,{rifle:4});assert.equal(view(h).healing[10474].maxHeal,2);
 act(h,{op:'heal',k:'hospital',id:'night',n:11},t);assert.equal(h.tokens,10);assert.equal(h.army.night,11);assert.equal(h.wounded.night,14);
 act(h,{op:'heal',k:'hospital',id:'10474',n:2},t);assert.equal(h.tokens,0);assert.equal(h.army[10474],2);
 assert.throws(()=>act(h,{op:'heal',k:'hospital',id:'10474',n:1},t),/tokens/);assert.throws(()=>act(h,{op:'heal',k:'hospital',id:'night',n:99},t),/limit/);
 assert.equal(h.jobs.length,0)}
console.log('OK: growth, queues, steel costs and limits, battle rescue budgets, beds priority, coach, scouting');

{
 const base=fresh(false);
 base.sites.hq.l=19;
 assert.deepEqual(view(base).offers.hangar.need,['hq']);
 base.sites.hq.l=20;
 assert.deepEqual(view(base).offers.hangar.need,[]);
 const d=fresh(true);d.demo=false;d.sites.hq.l=30;d.res.steel=500000;
 const ids=['10739','10740','10743','10738','10741','10742','10744','10761','10763','10764'];
 const levels=[20,21,22,23,24,25,26,27,28,30];
 for(let l=19;l<=30;l++){
  d.sites.hangar.l=l;
  const cards=view(d).catalog.hangar.filter(u=>!u.med);
  assert.deepEqual(cards.map(u=>u.id),ids);
  assert.deepEqual(cards.map(u=>u.available),levels.map(level=>l>=level));
  assert(cards.every(u=>u.stats[1]===0&&u.stats[3]===0&&u.price.steel&&u.price.food&&u.price.fuel&&u.price.energy));
 }
 const roster=view(d).roster.filter(u=>!u.commander),tanks=roster.filter(u=>u.kind==='vehicles');
 const best=Math.max(...tanks.map(u=>u.stats[0]));
 const planes=roster.filter(u=>u.category),combat=planes.filter(u=>u.id!=='10743');
 assert.equal(combat[0].stats[0],1.5*best);
 assert.equal(combat.at(-1).stats[0],4*best);
 assert(combat.every((u,i)=>u.stats[0]>(i?combat[i-1].stats[0]:best)));
 assert.deepEqual(planes[2].stats,[0,0,2100,0]);assert(planes[2].stats[2]>2*Math.max(...roster.filter(u=>u.id!=='10743').map(u=>u.stats[2])));
 const hire=(id,k='hangar')=>act(d,{op:'hire',k,id,n:1},t);
 d.sites.hangar.l=29;assert.throws(()=>hire('10764'),/locked/);
 d.sites.hangar.l=30;d.sites['hangar:1'].l=23;
 const steel=d.res.steel;
 hire('10743');hire('10738','hangar:1');
 assert.equal(d.res.steel,steel-150-200);
 assert.equal(d.jobs[0].type,'air');
 assert.deepEqual(d.jobs.map(j=>j.end-t),[205000,215000]);
 settle(d,t+214999);assert.equal(d.jobs.length,1);
 settle(d,t+215000);
 assert.deepEqual(view(d).stats,[2250,0,2260,0]);
 assert.equal(view(d).space.air.used,2);
 console.log('OK: aviation unlocks, prices, stats, cargo, independent production');
}

{
 const {createRegion}=await import('../domain/region.mjs');
 const c=CONFIG.map;
 for(let seed=0;seed<100;seed++){
  const r=createRegion(c,seed%3+1,seed);
  assert.equal(r.bases.length,26);
  assert.deepEqual(r,createRegion(c,seed%3+1,seed));
  const objects=[r.me,...r.bases,...r.points];
  objects.forEach((p,i)=>{
   const [x,y]=c.centers[p.tier-1],d=Math.hypot(x-p.x,y-p.y);
   assert(p.type?d>=8&&d<=48:d>=6&&d<=32);
   for(const q of objects.slice(i+1))assert(Math.hypot(q.x-p.x,q.y-p.y)>=(p.type&&q.type?c.siteGap:p.type||q.type?c.siteBase:c.gap));
  });
 }
 const base=fresh(false);base.sites.hospital={k:'hospital',l:1,x:4,z:4,r:0};base.map=createRegion(c,1,123);
 const region=view(base).map;
 assert.deepEqual(migrate(structuredClone(base),t,false).map,base.map);
 for(const k of Object.keys(c.yields[0]))assert.equal(region.points.filter(p=>p.type===k).length,k==='tokens'?2:3);
 assert(region.points.every(p=>p.tier===1));
 base.army={rifle:1000,'10446':5,'10468':10,drone5:20};
 const b=region.bases.find(b=>b.l<=5);
 const reconState=structuredClone(base);
 act(reconState,{op:'scout',base:b.id,army:{drone5:20}},t);
 const recon=reconState.marches[0];assert.equal(recon.kind,'recon');assert(!view(reconState).marches[0].brief);
 const flight=structuredClone(reconState);settle(flight,recon.end);assert(flight.reports.at(-1).title.includes(b.name));
 act(reconState,{op:'recall',uid:recon.uid},t);settle(reconState,t+1000);assert.equal(reconState.army.drone5,20);
 const p=base.map.points.find(p=>p.type==='steel'),send=(s,army,target=p.id)=>act(s,{op:'march',target,army},t);
 for(const army of [{},{rifle:0},{rifle:1.2},{rifle:1001},{10446:1},{drone5:1},{fake:1}])assert.throws(()=>send(base,army));
 assert.throws(()=>send(base,{rifle:1},b.id));
 assert.throws(()=>send(base,{rifle:1},base.map.points.find(p=>p.tier===2).id));
 p.guard={rifle:60,shield:30};p.owner='Беркут-27';
 const lost=structuredClone(base);send(lost,{rifle:10});settle(lost,lost.marches[0].end);
 assert.equal(lost.marches[0].kind,'return');assert.equal(lost.marches[0].army.rifle,5);
 const d=structuredClone(base);d.demo=true;send(d,{rifle:10});assert.equal(d.marches[0].end-t,40000);
 d.bag['march:60']=1;act(d,{op:'boost',uid:d.marches[0].uid,id:'march:60'},t);assert.equal(d.marches[0].kind,'return');
 const free=structuredClone(base);free.map.points.find(q=>q.id===p.id).guard=null;
 const small=structuredClone(free);send(small,{10468:1});
 settle(small,small.marches[0].end);settle(small,small.marches[0].end);
 assert.equal(small.marches[0].loot,420);
 const coins=structuredClone(base),token=coins.map.points.find(q=>q.type==='tokens');
 token.guard=null;
 { // Вес: один стрелок увозит один жетон, отряд, ушедший до правила, довозит по-старому, отметка есть у каждого нового.
  const one=structuredClone(coins);send(one,{rifle:1},token.id);assert.equal(one.marches[0].heavy,true);
  const old=structuredClone(one);delete old.marches[0].heavy;
  for(const [q,n] of [[one,1],[old,100]]){settle(q,q.marches[0].end);settle(q,q.marches[0].end);assert.equal(q.marches[0].loot,n)}
  // Общая карта считает так же, как база игрока.
  for(const [type,tier,army,n] of [['tokens',1,{rifle:56},100],['tokens',2,{10460:8},150],['tokens',2,{10460:4},80],['tokens',3,{10743:10},200],['steel',1,{10460:1},600],['steel',2,{10468:15},1000],['steel',2,{rifle:20},60],['steel',3,{10743:10},1500]]){
   const left=CONFIG.map.yields[tier-1][type],m={army,tech:{},heavy:true,start:t,duration:1e7,eta:10,l:30};
   assert.equal(left-siteBattle({type,tier,total:left,left},m,null,t).remaining,n,type+tier);
   if(type==='tokens')assert.equal(siteBattle({type,tier,total:left,left},{...m,heavy:false,army:{rifle:1}},null,t).remaining,0);
  }
 }
 send(coins,{rifle:56},token.id);
 const offline=structuredClone(coins);settle(offline,t+86400000);
 assert.equal(offline.tokens,100);assert.equal(offline.marches.length,0);
 settle(coins,coins.marches[0].end);assert.equal(coins.marches[0].end-coins.t,21600000);
 settle(coins,coins.marches[0].end);assert.equal(coins.marches[0].loot,100);
 assert(!coins.map.points.some(q=>q.id===token.id));
 const due=coins.t+1800000;settle(coins,due-1);assert.equal(coins.map.pending.length,1);
 settle(coins,due);assert.equal(coins.map.pending.length,0);
 assert.notDeepEqual([coins.map.points.at(-1).x,coins.map.points.at(-1).y],[token.x,token.y]);
 const used=view(base).space.troops.used;
 send(base,{rifle:800,10446:5,10468:10});
 assert.equal(view(base).space.troops.used,used);assert.throws(()=>send(base,{rifle:1}));
 const m=base.marches[0];settle(base,m.end);
 assert.equal(m.kind,'camp');assert.equal(base.reports.at(-1).win,true);
 assert(base.reports.at(-1).saved>0);assert.equal(p.guard,null);
 base.sites.hq.l=11;settle(base,base.t+5400000);
 assert.equal(view(base).marches[0].gathered,300);
 assert(view(base).map.points.every(q=>q.tier===2||q.id===p.id));
 base.bag['march:60']=1;const speed=()=>act(base,{op:'boost',uid:m.uid,id:'march:60'},base.t);
 assert.throws(speed);assert.equal(base.bag['march:60'],1);
 act(base,{op:'recall',uid:m.uid},base.t);
 assert.equal(m.loot,300);assert.equal(p.left,300);
 assert(view(base).map.points.every(q=>q.tier===2));
 const end=m.end;speed();assert.equal(m.end,end-60000);
 settle(base,m.end);assert.equal(base.res.steel,300);assert.equal(base.marches.length,0);
 assert.equal(base.reports.at(-1).title,'Добыча доставлена');
 console.log('OK: seeded region, scouting, combat, camp, recall, loot, respawn, offline events and tiers');
}
{
 const base=fresh(false);
 assert.equal(view(base).map.bases.length,0);
 base.marches=[1,2,86401].map(uid=>({uid,kind:'return',to:'p'+uid,type:'tokens',at:{x:1,y:2},army:{rifle:1},loot:200,start:t,end:t+1000*uid}));
 settle(base,t+3000);assert.equal(base.tokens,300);
 settle(base,t+86401000);assert.equal(base.tokens,500);
 {
 // Щиты: новичку 3 дня; покупка и включение только в покое; разведка или атака снимают щит.
 const n=migrate(null,t,false);assert(n.newbie&&n.shield===t+CONFIG.shield.newbie*1000);
 const old=fresh(false);old.shield=0;
 old.tokens=600;act(old,{op:'buy',id:'shield:86400'},t);assert.equal(old.tokens,100);assert.equal(old.bag['shield:86400'],1);
 assert.throws(()=>act(old,{op:'buy',id:'shield:999'},t));
 old.marches.push({enemy:true,raidIn:true,uid:'in:x',start:t,end:t+1000,army:{}});
 assert.throws(()=>act(old,{op:'shield',id:'shield:86400'},t),/busy/);
 old.marches=[];act(old,{op:'shield',id:'shield:86400'},t);assert.equal(old.shield,t+86400000);
 assert.equal(view(old).shields.fees.at(-1),2500);
 // Турели: открываются со штабом, уровень не выше штаба, строятся как стройка.
 const g=fresh(false);g.res={fuel:1e7,energy:1e7,food:1e7,steel:0};
 assert.throws(()=>act(g,{op:'turret',slot:0},t),/locked/);
 g.sites.hq.l=4;act(g,{op:'turret',slot:0,at:7},t);assert.equal(g.turrets[0],1);assert.equal(g.towerAt[0],7);
 assert.equal(view(g).turrets[0].defense,100);
 // Вышка и забор: сразу, без таймера; забор не на месте вышки; каждая секция дороже; бонус к защите с потолком.
 assert.throws(()=>act(g,{op:'turret',slot:1,at:7},t),/busy/);
 assert.throws(()=>act(g,{op:'fence',at:[7]},t),/busy/);
 const before=resistance(g),p1=view(g).fence.one.fuel;act(g,{op:'fence',at:[8,9]},t);
 assert.deepEqual(g.fence,[8,9]);assert(view(g).fence.one.fuel>p1);assert(Math.abs(resistance(g)/before-1.0075)<1e-9);
 assert.throws(()=>act(g,{op:'fence',at:[8]},t),/busy/);
 g.marches.push({enemy:true,uid:'in:y',start:t,end:t+1000,army:{}});assert.throws(()=>act(g,{op:'fence',at:[10]},t),/busy/);g.marches=[];
 const cheap=fresh(false);cheap.sites.hq.l=4;cheap.res={fuel:1000,energy:1000,food:1000,steel:0};
 assert.throws(()=>act(cheap,{op:'turret',slot:0,at:3},t),/funds/);
 // Атака базы: грабёж только вне бункера и не больше трети, анти-ферма, щит цели.
 const a=fresh(false);a.army={'10473':200,rifle:100};a.map={shared:true,me:{x:10,y:10,tier:2},points:[],bases:[],pending:[]};
 const d=fresh(false);d.shield=0;d.pid='def';d.army={rifle:20};d.res={fuel:90000,energy:90000,food:90000,steel:300};d.safe.res={fuel:50000,energy:0,food:0};
 assert.throws(()=>raidStart(a,{army:{'10473':10}},t,{id:'def',x:12,y:10,name:'D',shield:t+5000}),/shield/);
 a.shield=t+9999;const m=raidStart(a,{army:{'10473':200,rifle:100}},t,{id:'def',x:12,y:10,name:'D',shield:0});
 assert.equal(a.shield,0);assert.equal(a.army['10473'],0);
 const might=m.might;
 m.might=1;let res=defend(d,{...m,from:a.pid||'att'},t);
 assert(res.win);assert(res.loot.fuel>0&&res.loot.fuel<=30000);assert.equal(d.res.fuel,90000-res.loot.fuel);assert(res.loot.steel<=100);
 assert(Object.values(res.loot).reduce((x,y)=>x+y,0)<=Object.entries(res.survivors).reduce((n,[id,k])=>n+k*view(a).roster.find(u=>u.id===id).stats[2],0)*1.01);
 assert.deepEqual(defend(d,{...m,from:a.pid||'att'},t),res);
 const d2=fresh(false);d2.shield=0;d2.res={fuel:90000,energy:0,food:0,steel:0};
 res=defend(d2,{...m,uid:99,might:might*10,from:'att'},t);assert(res.win&&!res.loot.fuel);
 const d3=fresh(false);d3.shield=t+1000;assert(defend(d3,{...m,uid:5,from:'x'},t).shielded);
 // Без прикрытия нет добычи: один «Кабан» (атака 0) проигрывает даже пустой базе.
 const d4=fresh(false);d4.shield=0;d4.army={};
 assert(!defend(d4,{from:'k',uid:1,army:{'10743':5},tech:{},might:1,name:'K'},t).win);
 raidEnd(a,m,{win:true,attack:1,defense:0,attackerLosses:{rifle:10},survivors:{},loot:{fuel:500}},t);
 assert.equal(m.kind,'return');assert.equal(m.raidLoot.fuel,500);
}
for(const boundary of ['2026-12-19T22:00:00Z','2026-07-19T21:00:00Z']){
 const midnight=Date.parse(boundary),s=migrate(null,midnight-5000,false);
 settle(s,midnight-5000);
 const day=s.day;
 s.marches=[-1,0,1].map((delta,i)=>({uid:i+1,kind:'return',type:'tokens',army:{},loot:300,end:midnight+delta}));
 settle(s,midnight-1);assert.equal(s.tokens,300);
 settle(s,midnight+1);assert.equal(s.tokens,600);assert.equal(s.day,day+1);
 assert.equal(s.mapTokens.day,s.day);assert.equal(s.mapTokens.amount,300);
 assert(!s.daily.tasks.includes('study'));
 s.sites.hq.l=3;s.claims=Object.fromEntries(CONFIG.tutorial.slice(0,-1).map(k=>[k,true]));
 assert(view(s).steps.find(k=>k.id==='clan').done);
 s.claims.clan=true;assert(!view(s).steps.some(k=>k.i!=null));
}
console.log('OK: Kyiv daily and token reset in winter and summer, HQ3 tutorial');
}
{
 const x=fresh(false),v=view(x)
 for(const k of CONFIG.goods)assert(x.res[k]<=v.caps[k],k)
 assert.equal(v.caps.fuel,2500)
 assert.equal(v.catalog.voenkomat[0].seconds,25)
 x.spent=15000;x.tech['troops:speed:0']=10
 assert.equal(view(x).catalog.voenkomat[0].seconds,20)
 act(x,{op:'hire',k:'voenkomat',id:'rifle',n:30},t)
 assert.equal(x.jobs[0].end-t,577000)
 for(let d=1;d<=30;d++){
  settle(x,t+d*86400000)
  assert(!x.daily.tasks.some(k=>['assist','study'].includes(k)))
  assert(x.daily.tasks.filter(k=>k!=='boost').length>=2)
 }
 x.sites.hq.l=10;x.sites.research={k:'research',l:5}
 for(const k of ['fuel','energy','food','storage','tanks']){
  const id='economy:'+k+':0'
  assert(!view(x).tech.find(n=>n.id===id).lock)
  x.tech[id]=10
 }
 assert(!view(x).tech.find(n=>n.id==='economy:construction:0').lock)
 assert(view(x).tech.filter(n=>!n.lock).length>=3)
 for(const [i,l] of [5,15,25].entries()){
  const id='troops:damage:'+i
  x.sites.research.l=l-1
  assert.equal(view(x).tech.find(n=>n.id===id).lock,'research')
  x.sites.research.l=l
  assert(!view(x).tech.find(n=>n.id===id).lock)
  x.tech[id]=5
 }
}
{
 const day=86400000
 for(const d of [3,13.999,14]){
  const x=fresh(false),at=t+day*d
  x.res={fuel:600,food:0,energy:0,steel:0}
  const a={from:'a',uid:1,name:'A',tech:{},army:{rifle:200},might:1}
  const hit=defend(x,a,at)
  assert.equal(hit.loot.fuel,d<14?100:200)
  assert.equal(x.graceUntil,d<14?0:at+14400000)
  if(d===14){
   assert.deepEqual(defend(x,a,at+1),hit)
   assert(defend(x,{...a,uid:2},at+14399999).shielded)
   assert(!defend(x,{...a,uid:3},at+14400000).shielded)
  }
 }
}
{
 const x=fresh(true)
 x.demo=false;x.spent=15000
 for(const site of Object.values(x.sites))site.l=30
 for(const branch of ['troops','vehicles','air'])x.tech[branch+':speed:0']=10
 for(const [k,list] of Object.entries(view(x).catalog))for(const u of list){
  const copy=structuredClone(x)
  act(copy,{op:'hire',k,id:u.id,n:3},t)
  assert.equal(copy.jobs[0].end-t,1000*Math.ceil(3*u.baseSeconds/1.3),u.id)
 }
 const a=fresh(false)
 a.army.rifle=20;a.graceUntil=t+7200000;a.map.me={x:0,y:0,tier:1}
 const dest={x:1,y:2,id:'target',name:'T',graceUntil:t+1}
 assert.throws(()=>raidStart(a,{army:{rifle:3}},t,dest),/shield/)
 raidStart(a,{army:{rifle:3}},t+2,dest)
 assert.equal(a.graceUntil,t+7200000)
 assert.equal(view(a).graceUntil,a.graceUntil)
 const old=fresh(false)
 delete old.registeredAt;delete old.graceUntil
 const prior=structuredClone(old)
 migrate(old,t+5000,false)
 assert.equal(old.registeredAt,t)
 for(const key of Object.keys(prior))assert.deepEqual(old[key],prior[key])
 console.log('OK: recruitment, grace protection and previous saves')
}
{
 const x=fresh(false)
 x.sites.hq.l=8;x.sites.research={k:'research',l:4}
 for(let day=1;day<=15;day++){
  settle(x,t+day*86400000)
  assert(!x.daily.tasks.includes('study'))
 }
 x.sites.research.l=5
 x.jobs.push({op:'study',type:'research',id:'economy:fuel:0',k:'research',end:t+40*86400000})
 for(let day=16;day<=30;day++){
  settle(x,t+day*86400000)
  assert(!x.daily.tasks.includes('study'))
 }
}
{
 // Очередь стройки: оплата сразу, старт сам по себе, отмена возвращает всё.
 const x=fresh(false);Object.assign(x.res,{fuel:2500,energy:3000,food:3000});
 assert.throws(()=>act(x,{op:'queue',k:'warehouse'},t),/invalid/);x.sites.hq.l=3;
 act(x,{op:'build',k:'warehouse'},t);
 const before={...x.res};act(x,{op:'queue',k:'warehouse'},t);
 assert.equal(x.queue[0].target,3);assert(x.res.fuel<before.fuel);
 act(x,{op:'queue',k:'tank'},t);act(x,{op:'unqueue',uid:x.queue[1].uid},t); // до штаба 10 — две работы в очереди
 x.sites.hq.l=10;assert.throws(()=>act(x,{op:'queue',k:'tank'},t),/busy/);x.sites.hq.l=3;
 act(x,{op:'unqueue',uid:x.queue[0].uid},t);assert.deepEqual(x.res,before);
 act(x,{op:'queue',k:'warehouse'},t);settle(x,t+86400000);
 assert.equal(x.sites.warehouse.l,3);assert(!x.queue.length&&!x.jobs.length);
}
{
 // Налёты: тот же игрок раз в 12 часов, за сутки не больше 40%, гарнизон защищает пустую базу.
 const x=fresh(false),at=t+20*86400000;x.t=at;
 Object.assign(x.res,{fuel:1000,energy:1000,food:1000,steel:0});
 const army={rifle:900},hit=(from,uid,time)=>{x.graceUntil=0;return defend(x,{from,uid,name:from,tech:{},army,might:1},time)};
 assert.equal(defend(fresh(false),{from:'z',uid:1,name:'z',tech:{},army:{rifle:1},might:1},at).win,false);
 const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
 const a=sum(hit('a',1,at).loot);assert.equal(a,999);
 const again=hit('a',2,at+3600000);assert.equal(sum(again.loot),0);assert.match(again.reason,/12 часов/);
 const b=hit('b',1,at+7200000);assert(sum(b.loot)<=201&&sum(b.loot)>190);assert.match(b.reason,/разграблена/);
 assert(x.dryUntil>at);assert.equal(sum(hit('c',1,at+7200001).loot),0);
 assert(sum(hit('c',2,at+86400001).loot)>0);
}
{
 // Наука: 3 уровня вместо целого ряда, техника только с заводом, начатое не закрывается.
 const x=fresh(false);x.sites.hq.l=9;x.sites.research={k:'research',l:15};
 const lock=id=>view(x).tech.find(n=>n.id===id).lock;
 assert.equal(lock('economy:storage:0'),'previous');x.tech['economy:food:0']=3;assert.equal(lock('economy:storage:0'),'');
 assert.equal(lock('economy:food:1'),'');assert.equal(lock('vehicles:damage:0'),'site');
 x.sites.factory={k:'factory',l:1};assert.equal(lock('vehicles:damage:0'),'');
 x.tech={'troops:armor:0':1};assert.equal(lock('troops:armor:0'),'');
}
{
 // Ежедневный вход: 7 разных дней, отряд только из открытого рода войск, полный склад — в рюкзак.
 for(const [level,kind,extra] of [[1,'troops'],[12,'vehicles','factory'],[22,'air','hangar']]){
  const x=fresh(false);for(const k in x.sites)x.sites[k].l=level;
  if(extra)x.sites[extra]={k:extra,l:level,x:4.5,z:-3.5,r:0};
  const gifts=view(x).dailyGifts;assert.equal(gifts.length,7);
  for(let i=0;i<5;i++)assert(gifts[i].fuel>0&&gifts[i].fuel<=view(x).caps.fuel*.31);
  assert.equal(!!gifts[5].steel,level>=10);
  assert.equal(view(x).roster.find(u=>u.id===gifts[6].squad.id).kind,kind);
  x.streak=6;x.lastDay=x.day-1;act(x,{op:'login'},t);
  const {id,n}=gifts[6].squad;assert.equal((x.army[id]||0)+(x.bag['squad:'+id]||0),n);
 }
 const x=fresh(false);x.bag['squad:rifle']=5;act(x,{op:'open',id:'squad:rifle',n:5},t);assert.equal(x.army.rifle,5);
}
console.log('OK: build queue, raid limits, garrison, research links, daily login');
{
 // Командиры и рулетка.
 const {spin,defend,scout,raidStart}=await import('../domain/engine.mjs'),t=Date.UTC(2026,11,24,12),s=migrate(null,t,false);
 settle(s,t);
 assert.equal(Math.round(CONFIG.wheel.prizes.reduce((n,p)=>n+p[2],0)*1e4),1e6);
 assert.throws(()=>act(s,{op:'spin',n:1},t),/spins/);
 assert.throws(()=>act(s,{op:'spins'},t),/tokens/);
 s.tokens=500;act(s,{op:'spins'},t);assert.equal(s.bag.spin,10);assert.equal(s.tokens,0);
 s.tokens=200;act(s,{op:'spins',n:1},t);act(s,{op:'spins',n:3},t);assert.equal(s.bag.spin,14);assert.equal(s.tokens,0);s.tokens=999;for(const n of [0,2,-1,1.5,'toString',1e9])assert.throws(()=>act(s,{op:'spins',n},t));assert.equal(s.tokens,999);s.bag.spin=10;s.tokens=0;
 for(const n of [0,11,1.5,-1,NaN])assert.throws(()=>act(s,{op:'spin',n},t));
 { // Час удачи: ровно 50% на ночной спецназ, сумма 100, командир не меняется, по окончании всё как было.
  const q=structuredClone(s),chance=v=>v.wheel.prizes.flatMap(p=>p.list||[p]).find(p=>p.key==='squad:night').chance,sum=v=>v.wheel.prizes.reduce((n,p)=>n+p.chance,0),usual=view(q);
  q.wheelOn=true;q.wheelLucky=q.t+1000;const v=view(q);assert(Math.abs(chance(v)-50)<1e-9);assert(Math.abs(sum(v)-100)<1e-9);assert.equal(v.wheel.prizes[0].chance,.0001);assert.equal(v.wheel.lucky.until,q.t+1000);
  for(const p of v.wheel.prizes)if(p.list)assert(Math.abs(p.list.reduce((n,x)=>n+x.chance,0)-p.chance)<1e-9);
  let seed=7,hit=0;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;for(let i=0;i<2000;i++){q.bag.spin=10;q.wheel={dry:0,seq:0};hit+=spin(q,10,rnd).filter(p=>p.key==='squad:night').length}assert(hit>9600&&hit<10400,'выпало '+hit);
  q.wheelLucky=q.t;assert.equal(view(q).wheel.lucky,0);assert.equal(chance(view(q)),chance(usual));hit=0;for(let i=0;i<2000;i++){q.bag.spin=10;q.wheel={dry:0,seq:0};hit+=spin(q,10,rnd).filter(p=>p.key==='squad:night').length}assert(Math.abs(hit/200-chance(usual))<.4,'обычный '+hit/200);
 }
 // Командир ровно на 150-м прокруте без удачи, недоступный лежит закрытым в рюкзаке.
 s.bag.spin=150;for(let i=0;i<14;i++)spin(s,10,()=>.5);
 assert(!Object.keys(s.bag).some(k=>k.startsWith('squad:cmd')));
 const last=spin(s,10,()=>.6);assert.equal(last.filter(p=>p.key==='cmd').length,1);assert.equal(last[9].key,'cmd');assert.equal(s.wheel.dry,0,'гарантия сброшена');assert.equal(s.bag.spin,0);assert.equal(s.wheel.picks,1);
 // Командира выбирает игрок: по 5, без здания они ждут закрытыми в рюкзаке. Второй раз тот же приз не взять.
 assert.equal(view(s).wheel.advice,'cmdghost','без завода и ангара советуем пехоту');
 for(const id of ['rifle','cmdx',undefined])assert.throws(()=>act(s,{op:'pick',id},t),/locked/);
 act(s,{op:'pick',id:'cmdnuke'},t);assert.equal(s.bag['squad:cmdnuke'],5);assert.equal(s.wheel.picked.kept,true);
 assert.throws(()=>act(s,{op:'pick',id:'cmdnuke'},t),/locked/);
 const id='squad:cmdnuke';assert.throws(()=>act(s,{op:'open',id,n:1},t),/closed/);
 s.sites.hangar={k:'hangar',l:1,x:1,z:1,r:0};s.sites.factory={k:'factory',l:1,x:2,z:2,r:0};s.sites.intel={k:'intel',l:1,x:3,z:3,r:0};
 assert.equal(view(s).wheel.advice,'cmdtank','авиация уже есть, советуем технику');
 const used=JSON.stringify(view(s).space);act(s,{op:'open',id,n:5},t);assert.equal(s.army.cmdnuke,5);assert.equal(JSON.stringify(view(s).space),used,'командир не занимает мест');
 s.wheel.picks=1;act(s,{op:'pick',id:'cmdtank'},t);assert.equal(s.army.cmdtank,5);assert.equal(s.wheel.picked.kept,false);
 // В бою командир гибнет редко: около 10% при поражении, при большом перевесе почти никогда. Выкуп в госпитале без срока.
 s.shield=0;s.sites.hospital={k:'hospital',l:1,x:0,z:-2,r:0};
 let dead=0;for(let i=0;i<3000;i++){s.army={cmdtank:1};s.wounded={};s.hurt=[];s.raided={};defend(s,{from:'x',uid:i,name:'x',army:{cmdghost:10},might:1e9},t);dead+=s.wounded.cmdtank||0}
 assert(dead>220&&dead<390,'поражение '+dead);
 dead=0;for(let i=0;i<1000;i++){s.army={cmdtank:20};s.wounded={};s.hurt=[];s.raided={};defend(s,{from:'x',uid:i,name:'x',army:{rifle:10},might:1e9},t);dead+=s.wounded.cmdtank||0}
 assert(dead<5,'победа с перевесом '+dead);
 s.army={};s.wounded={cmdtank:1};s.hurt=[{id:'cmdtank',n:1,end:CONFIG.commander.until}];
 settle(s,t+40*86400000);assert.equal(s.wounded.cmdtank,1,'ждёт выкупа без срока');
 s.tokens=CONFIG.commander.heal;act(s,{op:'heal',k:'hospital',id:'cmdtank',n:1},t+40*86400000);assert.equal(s.army.cmdtank,1);assert.equal(s.tokens,0);
 s.army={cmdtank:900};act(s,{op:'reserve',choice:{res:{fuel:0,energy:0,food:0},army:{cmdtank:900}}},s.t);assert.equal(s.safe.army.cmdtank,900,'бункер без предела');act(s,{op:'release'},s.t);assert.equal(s.army.cmdtank,900);
 // Разведчик не гибнет и усиливает отряд, но не больше чем на четверть.
 const enemy={sites:{intel:{k:'intel',l:30}},res:{},army:{}},x={army:{cmdstealth:20,drone1:1},reports:[]};
 assert.equal(scout(x,enemy,{cmdstealth:20},t).power,75000);
 const weak={army:{cmdstealth:1,drone1:5},reports:[]};scout(weak,enemy,{cmdstealth:1,drone1:5},t);assert.equal(weak.army.cmdstealth,1);
 // В рулетке есть каждый боец игры, шансы внутри рода войск в сумме дают шанс сектора.
 const P=view(s).wheel.prizes,inside=P.filter(p=>p.list);
 assert.deepEqual(inside.flatMap(p=>p.list.map(q=>q.key.slice(6))).sort(),view(s).roster.filter(u=>!u.commander).map(u=>u.id).sort());
 for(const p of inside){assert(Math.abs(p.list.reduce((a,q)=>a+q.chance,0)-p.chance)<1e-9);assert(p.list.every((q,i,l)=>!i||q.chance<l[i-1].chance))}
 assert.equal(P.find(p=>p.key==='pool:air').list.at(-1).key,'squad:10764');assert.equal(P.find(p=>p.key==='pool:vehicles').list.at(-1).key,'squad:10474');
 // Вход: прокруты дают только при включённой рулетке.
 assert(!view(s).dailyGifts[6].spin);s.sites.hq.l=1;assert.equal(view(s).wheel.open,false,'выключена владельцем');s.wheelOn=true;assert.equal(view(s).wheel.open,true);{const n=s.bag.spin||0;settle(s,s.t);settle(s,s.t);assert.equal(s.bag.spin,n+3,'три прокрута один раз')}assert.equal(view(s).dailyGifts[6].spin,10);
 console.log('OK: commanders and wheel');
}
{ // Приглашения: жетоны только за новых друзей, войска по ступеням, больше ста не платим.
 const {inviteClaim}=await import('../domain/engine.mjs');
 const t=Date.now(),s=migrate(null,t,false);settle(s,t);s.tokens=0;
 assert.throws(()=>inviteClaim(s,0),/locked/);
 inviteClaim(s,3);assert.equal(s.tokens,30);assert.throws(()=>inviteClaim(s,3),/locked/);
 inviteClaim(s,60);assert.equal(s.tokens,600);assert.equal(s.army.night,100,'казарма есть — сразу в строй');assert.equal(s.bag['squad:10743'],10,'ангара нет — в рюкзак');assert(s.inviteLast.squads[1].kept);
 inviteClaim(s,250);assert.equal(s.tokens,1000);assert.equal(s.bag['squad:10474'],10);assert.equal(s.bag['squad:10764'],5);assert.equal(s.army.night,100);
 assert.throws(()=>inviteClaim(s,900),/locked/);assert.equal(view(s).invite.got,100);
 for(const [,id] of CONFIG.invite.steps)assert(view(s).roster.some(u=>u.id===id));
 console.log('OK: invites');
}
{ // Новогодний подарок: со штаба пятого уровня, не раньше 1 января, один раз; отряд без места уходит в рюкзак.
 const X=CONFIG.xmas,t=X.at-86400000,s=migrate(null,t,false);settle(s,t);const open=t=>act(s,{op:'xmas'},t);
 assert.equal(view(s).xmas,null);assert.throws(()=>open(X.at),/locked/);
 s.sites.hq.l=5;assert.throws(()=>open(X.at-1),/early/);assert.equal(view(s).xmas.taken,false);
 const tokens=s.tokens,steel=s.res.steel;open(X.at);
 assert.equal(s.tokens,tokens+100);assert(s.res.steel>=steel+500);assert.equal((s.army.night||0)+(s.bag['squad:night']||0),25);
 assert.equal(view(s).xmas.taken,true);assert.throws(()=>open(X.at+5),/claimed/);assert.throws(()=>open(X.at+9e9),/claimed/);
 console.log('OK: xmas gift '+JSON.stringify(s.bag));
}
{ // Ёлка на карте: раз в день тысяча одного из трёх ресурсов; нет места на складе — в рюкзак.
 const t=Date.UTC(2026,11,28,9),s=migrate(null,t,false);settle(s,t);const all=()=>['fuel','energy','food'].reduce((n,r)=>n+s.res[r]+(s.bag[r]||0),0),was=all();
 act(s,{op:'xtree'},t);assert.equal(Math.round(all()-was),1000);assert.equal(view(s).xtree.taken,true);assert.throws(()=>act(s,{op:'xtree'},t+1000),/claimed/);
 settle(s,t+86400000);assert(!view(s).xtree.taken);act(s,{op:'xtree'},t+86400000);
 console.log('OK: xtree');
}
{ // Показанное игроку помнит сервер: новые видят один раз, у старых колесо и статуэтки уже отмечены.
 const t=Date.now(),s=migrate(null,t,false);settle(s,t);assert.deepEqual(view(s).told,[]);
 const say=(...keys)=>act(s,{op:'told',keys},t);
 say('wheel','news:abc','l:invite');say('news:xyz','lucky:1');say('lucky:2','wheel');
 assert.deepEqual([...s.told].sort(),['l:invite','lucky:2','news:xyz','wheel']);
 for(const bad of [[],['<b>'],[1],'wheel',Array(121).fill('wheel')])assert.throws(()=>act(s,{op:'told',keys:bad},t));
 say(...Array.from({length:110},(_,i)=>'l:a'+i));say(...Array.from({length:110},(_,i)=>'l:b'+i));assert(s.told.length<=160);
 const old=structuredClone(s);delete old.told;assert(migrate(old,t,false).told.includes('wheel'));
 console.log('OK: told once');
}
