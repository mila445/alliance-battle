// One separately addressed SQLite Durable Object per world. No RPC inside a transaction.
import {CONFIG,siteBattle,siteClash} from '../domain/engine.mjs';
import {guardFor,guardLeft} from '../domain/region.mjs';
const c=CONFIG.map;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const random=n=>Math.floor(Math.random()*n);
const uid=()=>crypto.randomUUID();
const tier=l=>c.tiers.findIndex(n=>l<=n)+1;
const schema=`
CREATE TABLE IF NOT EXISTS spacing(id TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS refills(id TEXT PRIMARY KEY,at INTEGER);
CREATE TABLE IF NOT EXISTS land(id INTEGER PRIMARY KEY,size INTEGER);
CREATE TABLE IF NOT EXISTS bases(id TEXT PRIMARY KEY,x INTEGER,y INTEGER,tier INTEGER,name TEXT,l INTEGER,might INTEGER,shield INTEGER,moved INTEGER,info TEXT);
CREATE TABLE IF NOT EXISTS north(id INTEGER PRIMARY KEY,x INTEGER,y INTEGER,r INTEGER);
CREATE INDEX IF NOT EXISTS location ON bases(x,y);
CREATE INDEX IF NOT EXISTS by_tier ON bases(tier);
CREATE TABLE IF NOT EXISTS sites(id TEXT PRIMARY KEY,x INTEGER,y INTEGER,tier INTEGER,type TEXT,rev INTEGER,data TEXT,owner TEXT,due INTEGER,after TEXT,respawn INTEGER);
CREATE INDEX IF NOT EXISTS resources ON sites(tier,x,y);
CREATE INDEX IF NOT EXISTS site_place ON sites(x,y);
CREATE INDEX IF NOT EXISTS site_kind ON sites(tier,type);
CREATE INDEX IF NOT EXISTS site_owner ON sites(owner);
CREATE INDEX IF NOT EXISTS releases ON sites(due);
CREATE INDEX IF NOT EXISTS renewal ON sites(respawn);
CREATE TABLE IF NOT EXISTS trips(owner TEXT,uid INTEGER,site TEXT,arrival INTEGER,departure INTEGER,home INTEGER,data TEXT,PRIMARY KEY(owner,uid));
CREATE INDEX IF NOT EXISTS homecoming ON trips(home);
CREATE TABLE IF NOT EXISTS challenges(site TEXT PRIMARY KEY,owner TEXT,uid INTEGER,arrival INTEGER);
CREATE INDEX IF NOT EXISTS challenge_due ON challenges(arrival);
CREATE TABLE IF NOT EXISTS arrivals(owner TEXT,uid INTEGER,site TEXT,arrival INTEGER,PRIMARY KEY(owner,uid));
CREATE INDEX IF NOT EXISTS arrival_due ON arrivals(arrival);
CREATE INDEX IF NOT EXISTS arrival_site ON arrivals(site,arrival);
CREATE INDEX IF NOT EXISTS trip_site ON trips(site);
CREATE TABLE IF NOT EXISTS outcomes(seq INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,data TEXT);
CREATE INDEX IF NOT EXISTS by_player ON outcomes(owner,seq);
CREATE TABLE IF NOT EXISTS receipts(pid TEXT PRIMARY KEY,ticket TEXT,result TEXT);
CREATE TABLE IF NOT EXISTS doors(pid TEXT PRIMARY KEY,door TEXT);
CREATE TABLE IF NOT EXISTS raids(attacker TEXT,uid INTEGER,target TEXT,arrival INTEGER,name TEXT,data TEXT,PRIMARY KEY(attacker,uid));
CREATE INDEX IF NOT EXISTS raid_target ON raids(target);
CREATE INDEX IF NOT EXISTS raid_due ON raids(arrival);
CREATE INDEX IF NOT EXISTS refill_due ON refills(at);`;
const ready=new WeakSet();
export function regional(storage,d,t){
 const sql=storage.sql;
 if(!ready.has(storage)){sql.exec(schema.trim());ready.add(storage)}
 const rows=(q,...args)=>sql.exec(q,...args).toArray();
 const first=(...args)=>rows(...args)[0];
 return storage.transactionSync(()=>{
  const pid=d.pid;
  // Атаки баз: адрес Player DO цели и входящие марши для тревоги защитника.
  if(d.op==='grace'){
   sql.exec("UPDATE bases SET info=json_set(coalesce(info,'{}'),'$.graceUntil',?,'$.dryUntil',?) WHERE id=?",d.until,d.dry||0,pid);
   return {ok:true};
  }
  if(d.op==='rekey'){sql.exec('INSERT OR REPLACE INTO doors VALUES(?,?)',d.pid,d.door);return {ok:true}}
  if(d.op==='door'){
   const base=first('SELECT id,x,y,name,shield,might,json_extract(info,\'$.graceUntil\') AS graceUntil,json_extract(info,\'$.flagPhoto\') AS photo FROM bases WHERE id=?',d.target);
   return {door:first('SELECT door FROM doors WHERE pid=?',d.target)?.door||null,base:base||null};
  }
  // Удаление аккаунта: база уходит с карты, занятые точки свободны, отряды противников повернут домой.
  if(d.op==='erase'){
   sql.exec('DELETE FROM arrivals WHERE owner=?',pid);
   sql.exec('UPDATE sites SET owner=NULL,due=NULL,after=NULL,rev=rev+1 WHERE owner=?',pid);
   sql.exec('DELETE FROM trips WHERE owner=?',pid);sql.exec('DELETE FROM raids WHERE attacker=? OR target=?',pid,pid);
   sql.exec('DELETE FROM outcomes WHERE owner=?',pid);
   for(const table of ['receipts','doors'])sql.exec('DELETE FROM '+table+' WHERE pid=?',pid);
   sql.exec('DELETE FROM bases WHERE id=?',pid);
   return {ok:true};
  }
  if(d.op==='raid'){
   sql.exec('INSERT OR REPLACE INTO raids VALUES(?,?,?,?,?,?)',pid,d.uid,d.target,d.arrival,d.name,JSON.stringify(d.data||{}));
   return {ok:true};
  }
  // Для владельца: что мир помнит об отрядах игрока. Только чтение.
  if(d.op==='trips')return {trips:rows('SELECT t.uid,t.arrival,t.departure,t.home,t.data,s.tier,s.type,s.owner,s.respawn FROM trips t LEFT JOIN sites s ON s.id=t.site WHERE t.owner=?',pid)
   .map(r=>{const m=JSON.parse(r.data);return {uid:r.uid,arrival:r.arrival,departure:r.departure,home:r.home,army:m.garrison||m.army,tier:r.tier,type:r.type,mine:r.owner===pid,gone:!r.type||!!r.respawn}}),waiting:first('SELECT count(*) n FROM arrivals WHERE owner=?',pid).n,unread:rows('SELECT data FROM outcomes WHERE owner=?',pid).length};
  if(d.op==='raidDone'){sql.exec('DELETE FROM raids WHERE attacker=? AND uid=?',pid,d.uid);return {ok:true}}
  if(d.ticket){
   const old=first('SELECT result FROM receipts WHERE pid=? AND ticket=?',pid,d.ticket);
   if(old)return JSON.parse(old.result);
  }
  // Бои на точках. К одной точке может ехать сколько угодно отрядов, мир разбирает их по времени прибытия.
  // Отряды в пути, отправленные до этого правила, стояли в таблице challenges.
  if(!first("SELECT id FROM spacing WHERE id='a1'")){
   sql.exec('INSERT OR IGNORE INTO arrivals(owner,uid,site,arrival) SELECT owner,uid,site,arrival FROM challenges');sql.exec('DELETE FROM challenges');
   sql.exec("INSERT INTO spacing VALUES('a1')");
  }
  const siteOf=id=>first('SELECT * FROM sites WHERE id=?',id);
  const card=id=>first("SELECT name,json_extract(info,'$.flagPhoto') AS photo,json_extract(info,'$.clan') AS clan,json_extract(info,'$.pals') AS pals FROM bases WHERE id=?",id);
  function allied(a,b){
   const A=card(a),B=card(b);if(!A||!B)return false;
   return !!A.clan&&A.clan===B.clan||JSON.parse(A.pals||'[]').includes(b)||JSON.parse(B.pals||'[]').includes(a);
  }
  // Отряд загрузился и ушёл: точка свободна, остаток записан заранее.
  function release(p){
   const final=JSON.parse(p.after);
   sql.exec('UPDATE sites SET data=?,rev=rev+1,owner=NULL,due=NULL,after=NULL,respawn=? WHERE id=?',p.after,final.left<=final.total*c.depleted?p.due+c.respawn*1000:null,p.id);
   // Ходить можно, пока точка не опустеет. Никто не трогал 12 часов — она снова полная и с охраной.
   if(final.left>final.total*c.depleted&&final.left<final.total)sql.exec('INSERT OR REPLACE INTO refills VALUES(?,?)',p.id,p.due+c.refill.ms);
   else sql.exec('DELETE FROM refills WHERE id=?',p.id);
  }
  function outcome(q,m,at,r,extra){
   const event={uid:q.uid,site:q.site,end:at,...r,...extra};delete event.army;
   sql.exec('INSERT INTO outcomes(owner,data) VALUES(?,?)',q.owner,JSON.stringify(event));
   if(event.kind==='clash')return;
   const start=r.win?r.finish:at,home=r.win?r.finish+m.eta*1000:r.army&&!Object.values(r.army).some(n=>n>0)?at:r.finish;
   sql.exec('UPDATE trips SET arrival=?,departure=?,home=?,data=? WHERE owner=? AND uid=?',r.win?Math.min(q.arrival,at):q.arrival,start,home,JSON.stringify({...m,garrison:r.win?r.army:null}),q.owner,q.uid);
   sql.exec('DELETE FROM arrivals WHERE owner=? AND uid=?',q.owner,q.uid);
  }
  const turn=(q,m,at,quiet,who)=>outcome(q,m,at,{kind:'duel',win:false,losses:{},loot:0,start:at,finish:at+m.eta*1000,left:0},{quiet,...(who?{opponent:who.name,photo:who.photo}:{})});
  // Точку берёт победитель: он стоит, пока не загрузится.
  function occupy(p,q,info,r,left,remaining){
   const now={total:info.total,left,guard:null,owner:null};
   sql.exec('UPDATE sites SET owner=?,rev=rev+1,data=?,due=?,after=?,respawn=NULL WHERE id=?',q.owner,JSON.stringify(now),r.finish,JSON.stringify({...now,left:remaining}),p.id);
  }
  const solved=new Set(),key=q=>q.owner+':'+q.uid;
  for(const q of rows('SELECT * FROM arrivals WHERE arrival<=? ORDER BY arrival,rowid',t)){
   if(solved.has(key(q)))continue;
   const trip=q=>{const r=first('SELECT data FROM trips WHERE owner=? AND uid=?',q.owner,q.uid);return r&&JSON.parse(r.data)};
   const m=trip(q);if(!m){sql.exec('DELETE FROM arrivals WHERE owner=? AND uid=?',q.owner,q.uid);continue}
   let p=siteOf(q.site),at=q.arrival;
   if(p?.owner&&p.due<=at){release(p);p=siteOf(q.site)}
   if(!p||p.respawn){turn(q,m,at,'empty');continue}
   const info={...JSON.parse(p.data),type:p.type,tier:p.tier};
   const b=p.owner&&first('SELECT * FROM trips WHERE owner=? AND site=? AND arrival<=? AND departure>? AND uid NOT IN (SELECT uid FROM arrivals WHERE owner=?)',p.owner,q.site,at,at,p.owner);
   if(p.owner&&!b){turn(q,m,at,'empty');continue}
   if(b){
    if(allied(q.owner,p.owner)){turn(q,m,at,'ally',card(p.owner));continue}
    const post=JSON.parse(b.data),def={...post,army:post.garrison,start:b.arrival,duration:post.duration||b.departure-b.arrival};
    const {attack,defense,left,remaining}=siteBattle(info,m,def,at),A=card(q.owner),D=card(p.owner);
    outcome(q,m,at,{kind:'duel',...attack},{left,opponent:D?.name,photo:D?.photo,killed:defense.losses,rival:p.owner});
    outcome(b,post,at,{kind:'duel',...defense},{left,opponent:A?.name,photo:A?.photo,killed:attack.losses,held:true});
    occupy(p,attack.win?q:{owner:p.owner},info,attack.win?attack:defense,left,remaining);
    continue;
   }
   // Свободная точка с охраной: кто подъехал в пределах минуты, сначала выясняют отношения между собой.
   const group=info.guard?rows('SELECT * FROM arrivals WHERE site=? AND arrival>=? AND arrival<=? ORDER BY arrival,rowid',q.site,at,at+c.meet).filter(x=>!solved.has(key(x))):[q];
   if(group.at(-1).arrival>t){for(const x of group)solved.add(key(x));continue}
   at=group.at(-1).arrival;
   let best={q,m};
   for(const x of group.slice(1)){
    const n=trip(x);solved.add(key(x));
    if(!n){sql.exec('DELETE FROM arrivals WHERE owner=? AND uid=?',x.owner,x.uid);continue}
    if(allied(best.q.owner,x.owner)){turn(x,n,at,'ally',card(best.q.owner));continue}
    const [r1,r2]=siteClash(best.m,n),one=card(best.q.owner),two=card(x.owner);
    const [win,lose,rw,rl,cw,cl]=r1.win?[best,{q:x,m:n},r1,r2,one,two]:[{q:x,m:n},best,r2,r1,two,one];
    outcome(win.q,win.m,at,{kind:'clash',...rw},{opponent:cl?.name,photo:cl?.photo,killed:rl.losses});
    outcome(lose.q,lose.m,at,{kind:'duel',...rl,loot:0,start:at,finish:at+lose.m.eta*1000,left:0},{opponent:cw?.name,photo:cw?.photo,killed:rw.losses});
    best={q:win.q,m:{...win.m,army:rw.army}};
   }
   const watch=guardFor(c,info.tier,info.guard,best.m.l),def=info.guard&&{army:watch,tech:{},start:at,duration:best.m.duration,eta:0};
   const {attack,defense,left,remaining}=siteBattle(info,best.m,def,at);
   if(attack.win){
    outcome(best.q,best.m,at,{kind:'duel',...attack},{left,...(def?{opponent:info.owner||'Рубеж',guard:true,killed:watch}:{})});
    occupy(p,best.q,info,attack,left,remaining);
   }else{
    // Охрана понесла потери по-настоящему: следующему отряду будет легче.
    const guard=Object.fromEntries(Object.entries(defense.army).filter(([,n])=>n>0));
    sql.exec('UPDATE sites SET data=?,rev=rev+1 WHERE id=?',JSON.stringify({total:info.total,left:info.left,guard:guardLeft(info.guard,watch,guard),owner:info.owner}),p.id);
    const D=siteBattle(info,best.m,{...def,army:guard},at).attack.power.split(' / ')[1];
    outcome(best.q,best.m,at,{kind:'duel',...attack},{left:0,opponent:info.owner||'Рубеж',guard:true,killed:defense.losses,scouted:{army:guard,rev:p.rev+1,defense:+D}});
   }
  }
  if(d.op==='outcomes'){
   if(d.ack)sql.exec('DELETE FROM outcomes WHERE owner=? AND seq<=?',pid,d.ack);
   return {events:rows('SELECT * FROM outcomes WHERE owner=? ORDER BY seq',pid).map(r=>({...JSON.parse(r.data),seq:r.seq}))};
  }
  sql.exec('INSERT OR IGNORE INTO land VALUES(1,?)',c.size);
  let size=first('SELECT size FROM land').size;
  // Город Санты: круг, где никто не живёт. Есть большое пустое место внутри карты — берём ближайшее к центру,
  // нет — город встаёт за восточным краем. Границы карты, чужие базы и точки при этом не меняются. Место выбирается один раз.
  let north=first('SELECT x,y,r FROM north WHERE id=2');
  if(!north){
   const all=[...rows('SELECT x,y FROM bases'),...rows('SELECT x,y FROM sites')],R=c.north.r,near=R+c.north.margin,mid=size/2;let best=1e9;
   for(let x=R+3;x<=size-R-3;x+=3)for(let y=R+3;y<=size-R-3;y+=3){
    const far=distance({x,y},{x:mid,y:mid});if(far>=best||all.some(q=>Math.abs(q.x-x)<near&&Math.abs(q.y-y)<near&&distance(q,{x,y})<near))continue;
    best=far;north={x,y,r:R};
   }
   north||={x:size+R+8,y:Math.round(mid),r:R};
   sql.exec('INSERT INTO north VALUES(2,?,?,?)',north.x,north.y,north.r);
  }
  // apart — отступ до точек другого яруса: игроки разных штабов не должны принимать соседние точки за одну.
  function free(p,base,ignore,gap=c.siteGap,level=0,apart=gap){
   const {x,y}=p;
   if(distance(p,north)<north.r+c.north.margin)return false;
   if(!Number.isInteger(x)||!Number.isInteger(y)||Math.min(x,y)<0||Math.max(x,y)>size)return false;
   const n=c.near,r=Math.max(n,c.siteGap,apart),box=[x-r,x+r,y-r,y+r];
   const around=rows('SELECT x,y FROM bases WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?',...box);
   if(around.some(q=>distance(q,p)<(base?c.baseGap:c.siteBase)))return false;
   if(base){
    const close=around.filter(q=>distance(q,p)<n);
    if(close.length>2||close.some(q=>first('SELECT count(*) n FROM bases WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ? AND (x-?)*(x-?)+(y-?)*(y-?) < ?',q.x-n,q.x+n,q.y-n,q.y+n,q.x,q.x,q.y,q.y,n*n).n>=3))return false;
   }
   return !rows('SELECT id,x,y,tier FROM sites WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?',...box).some(q=>q.id!==ignore&&distance(q,p)<(base?c.siteBase:level&&q.tier!==level?apart:gap));
  }
  function locate(level,base,previous){
   const [x,y]=c.centers[level-1];
   // Точки старших ярусов ставим там, где у игроков их меньше всего вокруг: смотрим дюжину случайных баз.
   const lean=!base&&c.few?.[level-1]&&rows('SELECT x,y FROM bases WHERE tier=? ORDER BY random() LIMIT 12',level)
    .map(b=>({...b,n:first('SELECT count(*) n FROM sites WHERE tier=? AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?',level,b.x-30,b.x+30,b.y-30,b.y+30).n})).sort((a,b)=>a.n-b.n);
   // Вплотную, потом шире, потом у следующей базы: только если всюду тесно — общий поиск ниже.
   for(const b of (lean||[]).slice(0,4))for(let i=0;i<240;i++){
    const r=i<80?24:i<120?34:i<180?46:56,p={x:b.x+random(2*r+1)-r,y:b.y+random(2*r+1)-r};
    if(distance(b,p)<=r&&!(previous&&distance(previous,p)<c.gap)&&free(p,false,undefined,i<80?c.siteGap:12,level,i<200?c.tierGap:c.siteGap))return p;
   }
   const neighbor=lean?.[0]||first('SELECT x,y FROM bases WHERE tier=? ORDER BY rowid DESC LIMIT 1',level)||{x,y};
   for(let i=0;i<256;i++){
    const radius=base?c.baseRadius[1]:i<30?24:i<45?Math.min(c.window/2,c.pointRadius[1]):c.pointRadius[1];
    const a=i<60?neighbor:i<120?{x,y}:null;
    const p=a?{x:a.x+random(2*radius+1)-radius,y:a.y+random(2*radius+1)-radius}:{x:random(size+1),y:random(size+1)};
    if(a&&distance(a,p)>radius||previous&&distance(previous,p)<c.gap)continue;
    if(base?free(p,true):free(p,false,undefined,c.siteGap,level,i<200?c.tierGap:c.siteGap))return p;
   }
   const old=size;size+=c.growth;sql.exec('UPDATE land SET size=? WHERE id=1',size);
   // Новая земля начинается у старого края: город Санты, если он там стоит, обходим.
   let at;for(let i=0;i<60;i++){at={x:old+c.siteGap+random(c.growth-c.siteGap),y:random(size+1)};if(free(at,base,undefined,c.siteGap,base?0:level,c.tierGap))break}
   return at;
  }
  function add(level,type,prior){
   const {x,y}=locate(level,false,prior),total=c.yields[level-1][type];
   const guard=Math.random()<c.guardChance?Object.fromEntries(Object.entries(c.guards[level-1]).map(([k,v])=>[k,Math.round(v*(1+c.variance[level-1]*(2*Math.random()-1)))])):null;
   const data={total,left:total,guard,owner:guard?'Рубеж-'+(10+random(90)):null};
   if(prior)sql.exec('DELETE FROM sites WHERE id=?',prior.id);
   sql.exec('INSERT INTO sites(id,x,y,tier,type,rev,data) VALUES(?,?,?,?,?,1,?)',uid(),x,y,level,type,JSON.stringify(data));
  }
  // Upgrade legacy spacing incrementally. Never move a reserved site or reset its yield.
  if(!first("SELECT id FROM spacing WHERE id='v3'")){
   sql.exec('INSERT OR IGNORE INTO spacing SELECT id FROM sites');
   sql.exec("INSERT INTO spacing VALUES('v3')");
  }
  for(const row of rows("SELECT q.id,s.x,s.y,s.tier,s.data FROM spacing q LEFT JOIN sites s ON s.id=q.id WHERE q.id NOT IN ('v2','v3','r2','a1','g1','b1','b2','b3') AND s.owner IS NULL AND s.id NOT IN (SELECT site FROM arrivals) LIMIT 3")){
   if(row.data){
    const at=free(row,false,row.id,12,row.tier,c.tierGap)?row:locate(row.tier,false,row);
    const info=JSON.parse(row.data);
    if(!info.guard&&info.left===info.total){info.guard=c.guards[row.tier-1];info.owner='Рубеж-'+(10+random(90))}
    sql.exec('UPDATE sites SET x=?,y=?,data=?,rev=rev+1 WHERE id=?',at.x,at.y,JSON.stringify(info),row.id);
   }
   sql.exec('DELETE FROM spacing WHERE id=?',row.id);
  }
  function balance(level){
   const n=first('SELECT count(*) n FROM bases WHERE tier=?',level).n;
   for(const type of Object.keys(c.yields[level-1])){
    const few=c.few?.[level-1],token=type==='tokens';
    const target=n?Math.max(few?few[token?'tokens':'res']:1,Math.round(n/(token?c.perToken:few?.per||c.perResource))):0;
    const count=first('SELECT count(*) n FROM sites WHERE tier=? AND type=?',level,type).n;
    for(let i=count;i<target;i++)add(level,type);
    if(count>target)sql.exec('DELETE FROM sites WHERE id IN (SELECT id FROM sites WHERE tier=? AND type=? AND owner IS NULL AND id NOT IN (SELECT site FROM arrivals) ORDER BY json_extract(data,\'$.guard\') IS NULL,rowid DESC LIMIT ?)',level,type,count-target);
   }
  }
  // A reservation contains the deterministic end state, even when its owner is offline.
  for(const p of rows('SELECT * FROM sites WHERE due<=? ORDER BY due',t)){
   release(p);
  }
  // Новичкам — новая, ровная охрана и на точках, которые уже стоят на карте.
  if(!first("SELECT id FROM spacing WHERE id='g1'")){
   for(const row of rows("SELECT id,data FROM sites WHERE tier=1 AND owner IS NULL AND respawn IS NULL AND json_extract(data,'$.guard') IS NOT NULL"))
    sql.exec('UPDATE sites SET data=?,rev=rev+1 WHERE id=?',JSON.stringify({...JSON.parse(row.data),guard:Object.fromEntries(Object.entries(c.guards[0]).map(([k,v])=>[k,Math.round(v*(1+c.variance[0]*(2*Math.random()-1)))]))}),row.id);
   sql.exec("INSERT INTO spacing VALUES('g1')");
  }
  // Точек старшим ярусам стало больше: добавляем их один раз, не дожидаясь нового игрока.
  if(!first("SELECT id FROM spacing WHERE id='b1'")){sql.exec("INSERT INTO spacing VALUES('b1')");balance(2);balance(3)}
  // Первые из них вставали где попало. Свободные, к которым никто не едет и рядом с которыми никого из яруса нет, переносим к игрокам.
  if(!first("SELECT id FROM spacing WHERE id='b2'")){
   sql.exec("INSERT INTO spacing VALUES('b2')");
   for(const level of [2,3]){
    const homes=rows('SELECT x,y FROM bases WHERE tier=?',level);if(!homes.length)continue;
    for(const p of rows('SELECT id,x,y FROM sites WHERE tier=? AND owner IS NULL AND respawn IS NULL AND id NOT IN (SELECT site FROM arrivals)',level))
     if(!homes.some(b=>distance(b,p)<=46)){sql.exec('DELETE FROM sites WHERE id=?',p.id);sql.exec('DELETE FROM refills WHERE id=?',p.id)}
    balance(level);
   }
  }
  // Точки старших ярусов, вставшие рядом с точками другого яруса, — в очередь на переезд. Занятые переедут, когда освободятся.
  if(!first("SELECT id FROM spacing WHERE id='b3'")){
   sql.exec("INSERT INTO spacing VALUES('b3')");const all=rows('SELECT id,x,y,tier FROM sites');
   for(const p of all)if(p.tier>1&&all.some(q=>q.tier!==p.tier&&(q.tier<p.tier)&&distance(p,q)<c.tierGap))sql.exec('INSERT OR IGNORE INTO spacing VALUES(?)',p.id);
  }
  // Точки, начатые до этого правила, тоже должны наполняться.
  if(!first("SELECT id FROM spacing WHERE id='r2'")){
   sql.exec("INSERT OR IGNORE INTO refills SELECT id,? FROM sites WHERE owner IS NULL AND respawn IS NULL AND json_extract(data,'$.left')<json_extract(data,'$.total')",t+c.refill.ms);
   sql.exec("INSERT INTO spacing VALUES('r2')");
  }
  for(const q of rows('SELECT r.id,s.tier,s.type,s.data FROM refills r LEFT JOIN sites s ON s.id=r.id WHERE r.at<=? AND s.owner IS NULL AND r.id NOT IN (SELECT site FROM arrivals)',t)){
   if(q.data){
    const total=JSON.parse(q.data).total,guard=Object.fromEntries(Object.entries(c.guards[q.tier-1]).map(([k,v])=>[k,Math.round(v*(1+c.variance[q.tier-1]*(2*Math.random()-1)))]));
    sql.exec('UPDATE sites SET data=?,rev=rev+1,respawn=NULL WHERE id=?',JSON.stringify({total,left:total,guard,owner:'Рубеж-'+(10+random(90))}),q.id);
   }
   sql.exec('DELETE FROM refills WHERE id=?',q.id);
  }
  for(const p of rows('SELECT * FROM sites WHERE respawn<=? AND id NOT IN (SELECT site FROM arrivals)',t))add(p.tier,p.type,p);
  sql.exec('DELETE FROM trips WHERE home<=?',t);
  sql.exec('DELETE FROM raids WHERE arrival<?',t-3600000);
  let me=first('SELECT * FROM bases WHERE id=?',pid);
  function receipt(result){
   sql.exec('INSERT OR REPLACE INTO receipts VALUES(?,?,?)',pid,d.ticket,JSON.stringify(result));return result;
  }
  if(d.ticket){
   if(!me)return receipt({error:'invalid'});
   if(d.op==='adjustRaid'){
    if(d.cancel)sql.exec('DELETE FROM raids WHERE attacker=? AND uid=?',pid,d.uid);
    else sql.exec('UPDATE raids SET arrival=? WHERE attacker=? AND uid=?',d.end,pid,d.uid);
    return receipt({ok:true});
   }
   if(d.op==='relocate'){
    if(me.moved&&t<me.moved+c.moveDays*86400000||first('SELECT uid FROM trips WHERE owner=? OR site=? LIMIT 1',pid,pid))return receipt({error:'busy'});
    if(!free(d.at,true))return receipt({error:'occupied'});
    sql.exec('UPDATE bases SET x=?,y=?,moved=? WHERE id=?',d.at.x,d.at.y,t,pid);
    return receipt({ok:true,moved:t});
   }
   const m=d.march,p=first('SELECT * FROM sites WHERE id=?',m.to);
   if(first('SELECT seq FROM outcomes WHERE owner=? AND seq>?',pid,d.ack||0))return receipt({error:'busy'});
   const mine=first('SELECT * FROM arrivals WHERE owner=? AND uid=?',pid,m.uid);
   if(mine&&mine.arrival<=t)return receipt({error:'busy'});
   if(mine&&d.op==='recall'){
    sql.exec('DELETE FROM arrivals WHERE owner=? AND uid=?',pid,m.uid);
    sql.exec('UPDATE trips SET arrival=?,departure=?,home=?,data=? WHERE owner=? AND uid=?',t,t,m.end,JSON.stringify(m),pid,m.uid);
    return receipt({ok:true});
   }
   if(m.kind==='attack'&&(d.op==='march'||mine)){
    if(!p||p.respawn||m.end<=t||d.op==='march'&&(p.tier!==me.tier||p.rev!==d.rev))return receipt({error:'busy'});
    // Старые отряды занимали точку ещё в дороге. Пока такой не доехал, точка закрыта.
    if(d.op==='march'&&p.owner&&!first('SELECT uid FROM trips WHERE owner=? AND site=? AND arrival<=? AND departure>?',p.owner,p.id,t,t))return receipt({error:'busy'});
    sql.exec('INSERT OR REPLACE INTO arrivals VALUES(?,?,?,?)',pid,m.uid,m.to,m.end);
    sql.exec('INSERT OR REPLACE INTO trips VALUES(?,?,?,?,?,?,?)',pid,m.uid,m.to,m.end,m.end,m.end+864000000,JSON.stringify({...m,duration:d.duration}));
    return receipt({ok:true});
   }
   if(d.op==='march')return receipt({error:'busy'});
   if(!first('SELECT uid FROM trips WHERE owner=? AND uid=? AND site=?',pid,m.uid,m.to))return receipt({error:'busy'});
   if(d.update){
    if(!p||p.owner!==pid)return receipt({error:'busy'});
    sql.exec('UPDATE sites SET owner=?,due=?,after=?,rev=rev+1 WHERE id=?',pid,d.departure,JSON.stringify(d.final),m.to);
   }
   sql.exec('INSERT OR REPLACE INTO trips VALUES(?,?,?,?,?,?,?)',pid,m.uid,m.to,d.arrival,d.departure,d.home,JSON.stringify({...m,duration:d.duration,garrison:d.garrison}));
   return receipt({ok:true});
  }
  if(d.door)sql.exec('INSERT OR REPLACE INTO doors VALUES(?,?)',pid,d.door);
  const level=tier(d.l),at=me||locate(level,true);
  sql.exec(`INSERT INTO bases VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
    tier=excluded.tier,name=excluded.name,l=excluded.l,might=excluded.might,shield=excluded.shield,info=excluded.info`,
    pid,at.x,at.y,level,d.name,d.l,d.might,d.shield||0,at.moved||0,JSON.stringify(d.info));
  if(me?.tier!==level){balance(level);if(me)balance(me.tier)}
  const half=c.window/2;
  const axis=(n,f)=>Number.isFinite(n)?Math.max(0,Math.min(size,Math.round(n))):f;
  const x=axis(d.center?.x,at.x),y=axis(d.center?.y,at.y),bounds=[x-half,x+half,y-half,y+half];
  const bases=rows('SELECT id,name,x,y,tier,l,might,shield,json_extract(info,\'$.graceUntil\') AS graceUntil,json_extract(info,\'$.dryUntil\') AS dryUntil,json_extract(info,\'$.flagPhoto\') AS photo,json_extract(info,\'$.vip\') AS vip FROM bases WHERE id<>? AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?',pid,...bounds);
  if(d.scout){
   const b=bases.find(b=>b.id===d.scout);
   if(b){
    b.info=JSON.parse(first('SELECT info FROM bases WHERE id=?',b.id).info);
    if(b.info)delete b.info.flagPhoto;
   }
  }
  const points=rows(`SELECT s.*,b.name AS occupant,json_extract(b.info,'$.flagPhoto') AS occupantPhoto,json_extract(b.info,'$.vip') AS occupantVip,tr.data AS squad FROM sites s LEFT JOIN bases b ON b.id=s.owner LEFT JOIN trips tr ON tr.owner=s.owner AND tr.site=s.id AND tr.arrival<=? AND tr.departure>?
   WHERE s.respawn IS NULL AND ((s.tier=? AND s.x BETWEEN ? AND ? AND s.y BETWEEN ? AND ?) OR s.owner=?)`,t,t,level,...bounds,pid)
   .map(({id,x,y,type,tier,rev,data,occupant,occupantPhoto,occupantVip,owner,due,squad})=>{
    const info=JSON.parse(data),post=squad&&JSON.parse(squad);
    const contestable=!!(post?.garrison&&owner!==pid);
    return {id,x,y,type,tier,rev,...info,guard:guardFor(c,tier,info.guard,d.l),...(post&&owner!==pid?{owner}:{}),garrison:post?.garrison||null,...(post?.garrison&&owner!==pid?{crew:post.tech||{}}:{}),occupant:post?occupant:null,occupantPhoto:post&&occupantPhoto||undefined,occupantVip:post&&occupantVip||undefined,busy:!!owner,contestable,due};
   });
  // Чужие машины на дорогах к точкам: кто, откуда, куда и когда. Состав отряда не показываем.
  const movers=rows(`SELECT tr.owner,tr.uid,tr.arrival,tr.departure,tr.home,json_extract(tr.data,'$.start') AS start,json_extract(tr.data,'$.recalled') AS turned,json_extract(tr.data,'$.at.x') AS ax,json_extract(tr.data,'$.at.y') AS ay,s.x,s.y,b.x AS bx,b.y AS by,b.name
   FROM sites s JOIN trips tr ON tr.site=s.id JOIN bases b ON b.id=tr.owner WHERE s.tier=? AND s.x BETWEEN ? AND ? AND s.y BETWEEN ? AND ? AND tr.owner<>? AND (tr.arrival>? OR tr.departure<=? AND tr.home>? AND tr.home<tr.departure+800000000) LIMIT 80`,level,...bounds,pid,t,t,t)
   .map(m=>{const back=m.arrival<=t;return {pid:m.owner,uid:m.uid,name:m.name,back,at:back&&m.turned&&m.ax!=null?{x:m.ax,y:m.ay}:{x:m.x,y:m.y},home:{x:m.bx,y:m.by},start:back?m.departure:m.start??m.arrival-60000,end:back?m.home:m.arrival}});
  const groups=c.groups.filter(g=>Math.abs(x-g.x)<=half+g.radius&&Math.abs(y-g.y)<=half+g.radius&&/^https:\/\/t\.me\/[\w+_-]+$/.test(g.link));
  const incoming=rows('SELECT attacker,uid,arrival,name,data FROM raids WHERE target=? AND arrival>?',pid,t-120000).map(r=>({...r,data:JSON.parse(r.data)}));
  return {shared:true,size,center:{x,y},window:c.window,groups,me:{x:at.x,y:at.y,tier:level},bases,points,movers,north,pending:[],moved:at.moved||0,incoming};
 });
}
