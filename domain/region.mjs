// Регион изолирован от хранилища игрока. seed постоянен, rng продолжается после перезапуска.
const calls=['Беркут','Гроза','Ястреб','Север','Вихрь','Рубеж','Кедр','Факел','Туман','Алмаз','Кобра','Гранит','Вектор'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const xy=({x,y})=>({x,y});
function rand(r){
 r.rng=(Math.imul(1664525,r.rng)+1013904223)>>>0;
 return r.rng/4294967296;
}
const pick=(r,a,b)=>a+Math.floor(rand(r)*(b-a+1));
const call=r=>calls[pick(r,0,calls.length-1)]+'-'+pick(r,10,99);
function position(r,c,tier,base,previous){
 const [x,y]=c.centers[tier-1],[min,max]=base?c.baseRadius:c.pointRadius;
 const occupied=[...r.bases,...r.points,r.me,previous].filter(Boolean);
 for(let i=0;i<2000;i++){
  const p={x:x+pick(r,-max,max),y:y+pick(r,-max,max)},d=distance(p,{x,y});
  if(d>=min&&d<=max&&p.x>=0&&p.y>=0&&p.x<=c.size&&p.y<=c.size&&occupied.every(q=>distance(p,q)>=(base?c.gap:q.type?c.siteGap:c.siteBase)))return p;
 }
 throw Error('regionfull');
}
function spawn(r,c,tier,type,previous){
 const total=c.yields[tier-1][type],guard=rand(r)<c.guardChance?
  Object.fromEntries(Object.entries(c.guards[tier-1]).map(([id,n])=>[id,Math.round(n*(1+c.variance[tier-1]*(2*rand(r)-1)))])):null;
 r.points.push({id:'p'+ ++r.seq,type,tier,...position(r,c,tier,false,previous),total,left:total,guard,owner:guard?call(r):null});
}
export function createRegion(c,tier,seed){
 const r={seed,rng:seed,seq:0,bases:[],points:[],pending:[]};
 r.me={tier,...position(r,c,tier,true)};
 for(let i=0;i<c.npc;i++){
  const j=i%c.tiers.length,l=pick(r,(c.tiers[j-1]||0)+1,c.tiers[j]);
  let name=call(r);while(r.bases.some(b=>b.name===name))name=call(r);
  r.bases.push({id:'b'+i,name,l,tier:j+1,might:l*l*c.npcPower,...position(r,c,j+1,true)});
 }
 c.tiers.forEach((_,j)=>{
  const n=r.bases.filter(b=>b.tier===j+1).length+Number(tier===j+1);
  for(const type of Object.keys(c.yields[j])){
   const count=Math.max(1,Math.round(n/(type==='tokens'?c.perToken:c.perResource)));
   for(let i=0;i<count;i++)spawn(r,c,j+1,type);
  }
 });
 return r;
}
// Охрана точки под уровень штаба того, кто пришёл: внутри яруса она растёт плавно, а не прыжком.
// В хранилище лежит полная сила. Отряды, вышедшие до этого правила, уровня не несут и бьются с полной.
export function guardFor(c,tier,guard,l){
 const start=c.guardStart?.[tier-1];if(!guard||!start||!Number.isFinite(l))return guard;
 const lo=(c.tiers[tier-2]||0)+1,k=Math.max(0,Math.min(1,(l-lo)/(c.tiers[tier-1]-lo)));
 return Object.fromEntries(Object.entries(guard).map(([id,n])=>[id,n>0?Math.max(1,Math.round(n*(start[id]??1)**(1-k))):0]));
}
// Потери такой охраны переносим на полную той же долей.
export const guardLeft=(full,shown,left)=>Object.fromEntries(Object.entries(full).map(([id,n])=>[id,left[id]>0?Math.max(1,Math.round(n*left[id]/shown[id])):0]).filter(([,n])=>n>0));
export function region(c,{byId,bonus,metrics,battleLosses,check,scout,fallen,toll,strictAt=()=>false}){
 const tier=s=>1+c.tiers.findIndex(l=>l>=s.sites.hq.l);
 function ensure(s){
  const level=tier(s);
  s.map??=c.demoNeighbors?createRegion(c,level,Math.floor(Math.random()*4294967296)):
   {shared:true,me:{x:0,y:0,tier:level},points:[],bases:[],pending:[]};
  if(s.map.shared){s.map.me.tier=level;return s.map}
  if(s.map.me.tier!==level)s.map.me={tier:level,...position(s.map,c,level,true)};
  return s.map;
 }
 const point=(s,m)=>s.map.points.find(p=>p.id===m.to);
 // На точке отряд грузит сырьё ходками, поэтому увозит больше, чем при налёте на базу.
 // Сталь и жетоны тяжёлые, чем выше ярус, тем тяжелее. Отряды, ушедшие до этого правила, довозят по-старому.
 const haul=(p,m)=>c.weight[p.type]?m.heavy?1/c.weight[p.type][p.tier-1]:p.type==='steel'?1:Infinity:c.haul[p.tier-1];
 const room=(cargo,p,m)=>{const k=haul(p,m);return k===Infinity?k:Math.floor(cargo*k+1e-6)};
 const hold=(s,p)=>s.demo?c.demoHold:c.hold[p.type==='tokens'?'tokens':'res'];
 function eta(s,p,speed=metrics(s).stats[3]){
  return Math.min(s.demo?c.demoMarch:c.longest,Math.max(1,Math.ceil(distance(s.map.me,p)*c.secPerCoord*(1-speed/100))));
 }
 const stat=(s,army,i)=>Object.entries(army).reduce((a,[id,n])=>{
  const u=byId[id];return a+n*u.stats[i]*(1+bonus(s,u.kind,['damage','armor','cargo'][i]));
 },0);
 // Отряд стоит на точке, пока не загрузится или точка не опустеет, и сразу идёт домой: место свободно для других.
 // full — за сколько вывозят полную точку, от него считается скорость сбора.
 const loading=(full,total,n)=>Math.min(full,Math.max(Math.min(full,1000*c.loadMin),Math.ceil(full*n/total)+1));
 function amount(s,m,t){
  const p=point(s,m),max=Math.min(p.left,room(stat(m.tech?{tech:m.tech}:s,m.army,2),p,m));
  return {max,gathered:Math.min(max,Math.floor(p.total*Math.max(0,t-m.start)/(m.full||m.end-m.start)))};
 }
 function report(s,t,m,title,text,extra={}){
  s.reports=[...s.reports.slice(-19),{t,title,text,at:m.at,type:m.type,...extra}];
 }
 function back(s,m,t){
  if(m.kind==='camp'){
   const p=point(s,m);
   const {max,gathered}=amount(s,m,t),had=p.left;m.loot=gathered;p.left-=gathered;
   // Почему столько: игрок должен видеть причину, а не гадать, куда делась добыча.
   m.why=gathered<max?'Отозван раньше, чем загрузился':gathered>=had?'Забрали всё, что оставалось на точке':'Отряд загружен полностью';
   if(p.left<=p.total*c.depleted){
    s.map.points.splice(s.map.points.indexOf(p),1);
    if(!s.map.shared)s.map.pending.push({tier:p.tier,type:p.type,...xy(p),end:t+c.respawn*1000});
   }
  }
  Object.assign(m,{kind:'return',start:t,end:t+m.eta*1000});
 }
 function arrive(s,m,t){
  const p=point(s,m);
  if(p.guard){
   const attack=stat(m.tech?{tech:m.tech}:s,m.army,0);
   let defense=0;
   for(const [id,n] of Object.entries(p.guard)){
    const [a,d]=byId[id].stats;defense+=n*(d+c.guardAttack*a);
   }
   const win=attack>defense,rate=c.loss*(win?defense/attack:1);m.sent={...m.army};
   const losses=Object.fromEntries(Object.entries(m.army).map(([id,n])=>[id,fallen(id,n,rate,m.luck)]).filter(([,n])=>n));
   const saved=battleLosses(s,losses,m.army,m.strict);
   report(s,t,m,win?'Победа':'Поражение',p.owner+' · '+Math.round(attack)+' / '+Math.round(defense),{win,losses,saved,killed:win?{...p.guard}:{},sent:{...m.sent||m.army},foe:{name:p.owner,guard:true}});
   if(!win)return back(s,m,t);
   p.guard=p.owner=null;
  }
  const full=1000*hold(s,p);
  Object.assign(m,{kind:'camp',start:t,full});m.end=t+loading(full,p.total,amount(s,m,t).max);
 }
 // Что не поместилось на склад, пропадает. Отряды, вышедшие до новых правил, ещё кладут лишнее в рюкзак.
 function store(s,k,n,strict){
  const add=k==='steel'?n:Math.min(n,Math.max(0,Math.floor(metrics(s).caps[k]-s.res[k])));
  s.res[k]+=add;
  if(n>add&&!strict)s.bag[k]=(s.bag[k]||0)+n-add;
  return strict?add:n;
 }
 function deliver(s,m,t){
  for(const [id,n] of Object.entries(m.army))s.army[id]=(s.army[id]||0)+n;
  if(m.scout||m.recalled){
   s.marches.splice(s.marches.indexOf(m),1);return;
  }
  if(m.raidLoot){
   // Возврат после атаки базы: добыча нескольких ресурсов.
   const got={},over={};
   for(const [k,n] of Object.entries(m.raidLoot)){
    got[k]=store(s,k,n,m.strict);if(got[k]<n)over[k]=n-got[k];
   }
   s.marches.splice(s.marches.indexOf(m),1);
   report(s,t,m,'Добыча доставлена',Object.entries(got).map(([k,n])=>k+' · '+n).join(' · ')||'—',{goods:got,...(Object.keys(over).length?{over}:{})});
   return;
  }
  const k=m.type;let delivered=m.loot||0,over=0;
  if(k==='tokens'){
   const day=s.day;
   if(s.mapTokens?.day!==day)s.mapTokens={day,amount:0};
   delivered=Math.min(delivered,Math.max(0,c.dailyTokens-s.mapTokens.amount));
   s.mapTokens.amount+=delivered;s.tokens+=delivered;
  }
  else{
   const kept=store(s,k,delivered,m.strict);over=delivered-kept;delivered=kept;
  }
  s.marches.splice(s.marches.indexOf(m),1);
  report(s,t,m,m.loot!=null?'Добыча доставлена':'Возвращение',k+' · '+delivered,{delivered,...(over?{over:{[k]:over}}:{}),...(!over&&m.loot>delivered?{note:'Дневной лимит жетонов с карты'}:m.why?{note:m.why}:{})});
 }
 // Бой на общей точке считает мир: доехавший отряд ждёт его ответа. Ответа нет 10 минут — возвращается сам.
 const waits=(s,m)=>m.kind==='attack'&&m.challenge&&!!s.map?.shared;
 function next(s){
  let first=s.siteEvents?.[0]||null;
  for(const m of s.marches)if(!m.enemy&&waits(s,m)){if(!first||m.end+600000<first.end)first={kind:'lost',uid:m.uid,end:m.end+600000}}
  else if(!m.enemy&&['attack','camp','return','recon'].includes(m.kind)&&(!first||m.end<first.end))first=m;
  for(const p of s.map.pending)if(!first||p.end<first.end)first=p;
  return first;
 }
 function advance(s,m){
  if(m.kind==='lost'){
   const trip=s.marches.find(q=>q.uid===m.uid);if(trip)Object.assign(trip,{kind:'return',recalled:true,start:m.end,end:m.end+trip.eta*1000});
  }
  else if(m.kind==='duel'||m.kind==='clash'){
   s.siteEvents.shift();
   const trip=s.marches.find(q=>q.uid===m.uid&&q.to===m.site);
   if(!trip||!['attack','camp'].includes(trip.kind))return;
   const sent={...trip.army},saved=battleLosses(s,m.losses,trip.army,trip.strict);
   if(m.quiet)report(s,m.end,trip,'Отряд вернулся',m.quiet,{foe:m.opponent?{name:m.opponent,photo:m.photo}:null});
   else if(m.opponent)report(s,m.end,trip,m.win?'Победа':'Поражение',m.opponent+' · '+m.power,
    {win:m.win,losses:m.losses,saved,killed:m.killed||{},sent,foe:{name:m.opponent,...(m.photo?{photo:m.photo}:{}),...(m.guard?{guard:true}:{})},...(m.kind==='clash'?{clash:true}:{}),...(trip.kind==='camp'?{held:true}:{})});
   // Разбитый отряд видел охрану своими глазами: разведывать заново не нужно.
   if(m.scouted){s.seen??={};s.seen[m.site]={name:m.opponent,l:s.map.me.tier,text:'⚔ '+Object.values(m.scouted.army).reduce((n,k)=>n+k,0),...m.scouted,t:m.end}}
   if(m.kind==='clash')return;
   const p=point(s,trip);
   if(m.win&&p)Object.assign(p,{guard:null,owner:null,left:m.left,garrison:null});
   Object.assign(trip,{kind:m.win?'camp':'return',challenge:false,start:m.start,end:m.finish,...(m.full?{full:m.full}:{}),...(m.quiet?{recalled:true}:{})});
   if(!m.win){trip.loot=m.loot;trip.why=m.loot>0?'Точку отбили, увезли сколько успели':m.quiet?null:'Бой проигран'}
   // Никто не выжил: домой ехать некому.
   if(!m.win&&!Object.values(trip.army).some(n=>n>0))s.marches.splice(s.marches.indexOf(trip),1);
  }
  else if(m.kind==='recon'){
   const {report,army,seen}=m.brief;
   const t=m.end;
   s.reports=[...s.reports.slice(-19),{...report,t}];
   if(seen){
    s.seen??={};s.seen[m.target]={...seen,t};
    const keys=Object.keys(s.seen);
    if(keys.length>50)delete s.seen[keys[0]];
   }
   delete m.brief;m.army=army;back(s,m,t);
  }
  else if(m.kind==='attack')arrive(s,m,m.end);
  else if(m.kind==='camp')back(s,m,m.end);
  else if(m.kind==='return')deliver(s,m,m.end);
  else{
   s.map.pending.splice(s.map.pending.indexOf(m),1);
   spawn(s.map,c,m.tier,m.type,m);
  }
 }
 function act(s,a,t){
  const r=ensure(s);
  if(a.op==='recall'){
   const m=s.marches.find(m=>!m.enemy&&m.uid===a.uid&&['camp','attack','recon','raid'].includes(m.kind));
   check(m);
   if(m.kind!=='camp'){
    const f=Math.max(0,Math.min(1,(t-m.start)/Math.max(1,m.end-m.start)));
    m.at={x:r.me.x+f*(m.at.x-r.me.x),y:r.me.y+f*(m.at.y-r.me.y)};
    m.eta=Math.max(1,Math.ceil(m.eta*f));m.recalled=true;delete m.brief;
   }
   return back(s,m,t);
  }
  check(a.army&&typeof a.army==='object'&&!Array.isArray(a.army));
  const rows=Object.entries(a.army);
  check(rows.length&&rows.every(([id,n])=>Object.hasOwn(byId,id)&&Number.isSafeInteger(n)&&n>0&&n<=s.army[id]),'limit');
  if(a.op==='scout'){
   const site=r.points.find(p=>p.id===a.base&&p.tier===tier(s));
   const b=r.bases.find(b=>b.id===a.base)||site;check(b);
   check(!b.shield||b.shield<=t,'shield');
   check(!s.marches.some(m=>m.scout&&m.target===a.base),'busy');
   const l=b.l||b.tier,g=c.neighbor;
   if(!site&&r.shared)check(b.info);
   const target=site?{army:b.garrison||b.guard||{},sites:{intel:{k:'intel',l}},res:{}}:b.info||{
    sites:{intel:{k:'intel',l}},res:{food:l*g.res,energy:l*g.res,fuel:l*g.res},
    army:{rifle:l*g.rifle,shield:l*g.shield,...(l>=g.factory?{'10459':l*g.vehicle}:{})}};
   const seconds=eta(s,b),copy={army:{...a.army},reports:[]};
   const result=scout(copy,target,a.army,t);
   result.base=b.name||b.occupant||b.owner||('X '+b.x+' Y '+b.y);result.title+=' · '+result.base;
   const success=result.lost==null;
   if(site&&success){
    delete result.resources;result.army=target.army;result.site=true;result.type=site.type;
    result.total=Object.values(target.army).reduce((n,k)=>n+k,0);result.text='⚔ '+result.total;
   }
   const defense=site?Object.entries(target.army).reduce((n,[id,k])=>n+k*(byId[id].stats[1]+c.guardAttack*byId[id].stats[0]),0):target.defense;
   const seen=success?{name:result.base,l,ratio:result.ratio,text:result.text,army:result.army||null,rev:b.rev,
    defense:result.army?defense:null}:null;
   if(!site||b.busy){s.shield=0;s.newbie=false}
   for(const [id,n] of rows)s.army[id]-=n;
   s.marches.push({uid:++s.seq,kind:'recon',scout:true,target:b.id,at:xy(b),army:{...a.army},
    brief:{report:result,army:copy.army,seen},eta:seconds,start:t,end:t+seconds*1000});
   return;
  }
  const p=r.points.find(p=>p.id===a.target&&p.tier===tier(s));
  check(p&&(!p.busy||p.contestable)&&!s.marches.some(m=>!m.enemy&&m.to===p.id&&m.kind!=='return'),'busy');
  check(rows.every(([id])=>!byId[id].scout)&&rows.some(([id])=>!byId[id].med));
  const seconds=eta(s,p);
  // Щит сгорает, только если точка занята уже при отправке. Встретились в пути — щит цел.
  if(p.busy){s.shield=0;s.newbie=false}
  for(const [id,n] of rows)s.army[id]-=n;
  s.marches.push({uid:++s.seq,kind:'attack',heavy:true,...(strictAt(t)?{strict:true}:{}),sent:{...a.army},luck:Math.random(),challenge:!!r.shared||!!p.busy,l:s.sites.hq.l,tech:{...s.tech},to:p.id,type:p.type,at:xy(p),army:{...a.army},eta:seconds,start:t,end:t+seconds*1000});
 }
 function view(s){
  const r=ensure(s),me={...r.me,name:s.name||'AB-'+(s.pid||'').slice(0,5),l:s.sites.hq.l};
  const speed=metrics(s).stats[3];
  const travel=p=>({distance:Math.round(distance(me,p)*10)/10,eta:eta(s,p,speed)});
  const points=[];
  for(const p of r.points){
   const march=s.marches.find(m=>!m.enemy&&m.to===p.id&&m.kind!=='return');
   if(p.tier!==me.tier&&!march)continue;
   const {guard,garrison,crew,...visible}=p,owned=march?.kind==='camp';
   const troops=owned?march.army:garrison||guard,known=owned||!!(s.seen?.[p.id]&&s.seen[p.id].rev===p.rev);
   const count=Object.values(troops||{}).reduce((n,v)=>n+v,0);
   points.push({...visible,guard:known?troops:null,kinds:Object.keys(troops||{}).filter(id=>troops[id]>0),guarded:!!count,known,
    strength:known||!count?count:Math.max(c.approx,Math.round(count/c.approx)*c.approx),
    ...travel(p),hold:hold(s,p),normalHold:c.hold[p.type==='tokens'?'tokens':'res'],occupied:owned,...(march?.kind==='attack'?{going:true}:{}),
    // Точная защита после разведки: по ней окно атаки советует отряд.
    ...(known&&!owned?{defense:Math.round(!count?0:garrison?stat({tech:crew||{}},garrison,1)+c.guardAttack*stat({tech:crew||{}},garrison,0):Object.entries(guard).reduce((n,[id,k])=>n+k*(byId[id].stats[1]+c.guardAttack*byId[id].stats[0]),0))}:{})});
  }
  return {moveAfter:s.moved?s.moved+c.moveDays*86400000:0,size:r.size||c.size,tier:me.tier,me,window:r.window,center:r.center,groups:r.groups||[],movers:r.movers||[],...(r.north?{north:r.north}:{}),
   bases:r.bases.map(({info,...b})=>({...b,...travel(b)})),points,yields:c.yields};
 }
 // Predict the release of a reserved site using the same combat and cargo code.
 // The player settles casualties, beds and delivery at the true event times.
 function project(s,m){
  if(m.challenge&&m.kind==='attack')return {duration:1000*hold(s,point(s,m)||m)};
  const clone=structuredClone(s),trip=clone.marches.find(x=>x.uid===m.uid);
  const p=point(clone,trip),arrival=m.kind==='camp'?m.start:m.end;
  if(trip.kind==='attack')arrive(clone,trip,trip.end);
  const garrison=trip.kind==='camp'?trip.army:null;
  if(trip.kind==='camp')back(clone,trip,trip.end);
  const {guard,owner,total,left}=p;
  return {duration:1000*hold(s,p),garrison,arrival,departure:trip.start,home:trip.end,final:{guard,owner,total,left}};
 }
 // Region owns combat and yield. Each player applies hospital limits once on replay.
 function battle(site,att,def,t){
  const power=(m,i)=>stat({tech:m.tech||{}},m.army,i);
  const A=power(att,0),D=def?power(def,1)+c.guardAttack*power(def,0):0;
  const win=!def||A>D;
  const cargo=m=>!Object.values(m.army).some(n=>n>0)?0:room(power(m,2),site,m);
  const result=(m,victory,rate)=>{
   const army={},losses={};
   for(const [k,n] of Object.entries(m.army)){
    const lost=fallen(k,n,rate);
    if(lost)losses[k]=lost;
   }
   if(!victory)toll(m.army,losses);
   for(const [k,n] of Object.entries(m.army))army[k]=n-(losses[k]||0);
   const start=victory&&m===def?m.start:t;
   return {army,losses,win:victory,start,full:m.duration,finish:victory?start+m.duration:t+m.eta*1000,
    power:Math.round(A)+' / '+Math.round(D),loot:0};
  };
  const attack=result(att,win,win?c.loss*D/(A||1):c.loss);
  const defense=def&&result(def,!win,win?c.loss:c.loss*A/(D||1));
  let left=site.left;
  if(def&&win){
   defense.loot=Math.min(left,cargo({...def,army:defense.army}),Math.floor(site.total*(t-def.start)/def.duration));
   left-=defense.loot;
  }
  const winner=win?attack:defense,owner=win?att:def;
  winner.finish=Math.max(t+1000,winner.start+loading(owner.duration,site.total,Math.min(left,cargo({...owner,army:winner.army}))));
  return {attack,defense,left,remaining:Math.max(0,left-cargo({...owner,army:winner.army}))};
 }
 // Встреча двух отрядов у точки: силы равны в правах, у каждого считаются и урон, и защита.
 function clash(a,b){
  const power=m=>[0,1].reduce((n,i)=>n+stat({tech:m.tech||{}},m.army,i),0);
  const A=power(a),B=power(b),first=A>=B;
  const side=(m,win,mine,other)=>{
   const army={},losses={};
   for(const [k,n] of Object.entries(m.army)){const lost=fallen(k,n,win?c.loss*other/(mine||1):c.loss);if(lost)losses[k]=lost}
   if(!win)toll(m.army,losses);
   for(const [k,n] of Object.entries(m.army))army[k]=n-(losses[k]||0);
   return {army,losses,win,power:Math.round(mine)+' / '+Math.round(other)};
  };
  return [side(a,first,A,B),side(b,!first,B,A)];
 }
 return {battle,clash,ensure,act,view,next,advance,project,summary:(s,m)=>m.kind==='camp'?{...m,...amount(s,m,s.t)}:m};
}
