// One separately addressed SQLite Durable Object per world. No RPC inside a transaction.
import {CONFIG,siteBattle} from '../domain/engine.mjs';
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
  if(d.op==='door'){
   const base=first('SELECT id,x,y,name,shield,might,json_extract(info,\'$.graceUntil\') AS graceUntil FROM bases WHERE id=?',d.target);
   return {door:first('SELECT door FROM doors WHERE pid=?',d.target)?.door||null,base:base||null};
  }
  // Удаление аккаунта: база уходит с карты, занятые точки свободны, отряды противников повернут домой.
  if(d.op==='erase'){
   sql.exec('DELETE FROM challenges WHERE owner=?',pid);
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
  if(d.op==='raidDone'){sql.exec('DELETE FROM raids WHERE attacker=? AND uid=?',pid,d.uid);return {ok:true}}
  if(d.ticket){
   const old=first('SELECT result FROM receipts WHERE pid=? AND ticket=?',pid,d.ticket);
   if(old)return JSON.parse(old.result);
  }
  // Resolve in chronological order before expiring any reservation or returning army.
  for(const q of rows('SELECT * FROM challenges WHERE arrival<=? ORDER BY arrival',t)){
   const p=first('SELECT * FROM sites WHERE id=?',q.site);
   const at=q.arrival;
   const a=first('SELECT * FROM trips WHERE owner=? AND uid=?',q.owner,q.uid);
   const b=p.owner&&first('SELECT * FROM trips WHERE owner=? AND site=? AND arrival<=? AND departure>?',p.owner,q.site,at,at);
   const att=JSON.parse(a.data),post=b&&JSON.parse(b.data);
   const def=b&&{...post,army:post.garrison,start:b.arrival,duration:post.duration||b.departure-b.arrival};
   const site={...JSON.parse(p.data),type:p.type};
   const {attack,defense,left,remaining}=siteBattle(site,att,def,at);
   function apply(trip,m,r,opponent){
    const name=opponent&&first('SELECT name FROM bases WHERE id=?',opponent).name;
    const event={kind:'duel',uid:trip.uid,site:q.site,end:at,left,opponent:name,...r};
    delete event.army;
    sql.exec('INSERT INTO outcomes(owner,data) VALUES(?,?)',trip.owner,JSON.stringify(event));
    const home=r.win?r.finish+m.eta*1000:r.finish;
    sql.exec('UPDATE trips SET departure=?,home=?,data=? WHERE owner=? AND uid=?',
     r.win?r.finish:at,home,JSON.stringify({...m,garrison:r.win?r.army:null}),trip.owner,trip.uid);
   }
   apply(a,att,attack,p.owner);
   if(b)apply(b,def,defense,q.owner);
   const info={total:site.total,left,guard:null,owner:null};
   sql.exec('UPDATE sites SET owner=?,rev=rev+1,data=?,due=?,after=?,respawn=NULL WHERE id=?',
    attack.win?q.owner:p.owner,JSON.stringify(info),attack.win?attack.finish:defense.finish,JSON.stringify({...info,left:remaining}),q.site);
   sql.exec('DELETE FROM challenges WHERE site=?',q.site);
  }
  if(d.op==='outcomes'){
   if(d.ack)sql.exec('DELETE FROM outcomes WHERE owner=? AND seq<=?',pid,d.ack);
   return {events:rows('SELECT * FROM outcomes WHERE owner=? ORDER BY seq',pid).map(r=>({...JSON.parse(r.data),seq:r.seq}))};
  }
  sql.exec('INSERT OR IGNORE INTO land VALUES(1,?)',c.size);
  let size=first('SELECT size FROM land').size;
  function free(p,base,ignore){
   const {x,y}=p;
   if(!Number.isInteger(x)||!Number.isInteger(y)||Math.min(x,y)<0||Math.max(x,y)>size)return false;
   const n=c.near,r=Math.max(n,c.siteGap),box=[x-r,x+r,y-r,y+r];
   const around=rows('SELECT x,y FROM bases WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?',...box);
   if(around.some(q=>distance(q,p)<(base?c.baseGap:c.siteBase)))return false;
   if(base){
    const close=around.filter(q=>distance(q,p)<n);
    if(close.length>2||close.some(q=>first('SELECT count(*) n FROM bases WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ? AND (x-?)*(x-?)+(y-?)*(y-?) < ?',q.x-n,q.x+n,q.y-n,q.y+n,q.x,q.x,q.y,q.y,n*n).n>=3))return false;
   }
   return !rows('SELECT id,x,y FROM sites WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?',...box).some(q=>q.id!==ignore&&distance(q,p)<(base?c.siteBase:c.siteGap));
  }
  function locate(level,base,previous){
   const [x,y]=c.centers[level-1];
   const neighbor=first('SELECT x,y FROM bases WHERE tier=? ORDER BY rowid DESC LIMIT 1',level)||{x,y};
   for(let i=0;i<256;i++){
    const radius=base?c.baseRadius[1]:i<30?24:i<45?Math.min(c.window/2,c.pointRadius[1]):c.pointRadius[1];
    const a=i<60?neighbor:i<120?{x,y}:null;
    const p=a?{x:a.x+random(2*radius+1)-radius,y:a.y+random(2*radius+1)-radius}:{x:random(size+1),y:random(size+1)};
    if(a&&distance(a,p)>radius||previous&&distance(previous,p)<c.gap)continue;
    if(free(p,base))return p;
   }
   const old=size;size+=c.growth;sql.exec('UPDATE land SET size=? WHERE id=1',size);
   return {x:old+c.siteGap,y:random(size+1)};
  }
  function add(level,type,prior){
   const {x,y}=locate(level,false,prior),total=c.yields[level-1][type];
   const guard=Math.random()<c.guardChance?Object.fromEntries(Object.entries(c.guards[level-1]).map(([k,v])=>[k,Math.round(v*(1+c.variance*(2*Math.random()-1)))])):null;
   const data={total,left:total,guard,owner:guard?'Рубеж-'+(10+random(90)):null};
   if(prior)sql.exec('DELETE FROM sites WHERE id=?',prior.id);
   sql.exec('INSERT INTO sites(id,x,y,tier,type,rev,data) VALUES(?,?,?,?,?,1,?)',uid(),x,y,level,type,JSON.stringify(data));
  }
  // Upgrade legacy spacing incrementally. Never move a reserved site or reset its yield.
  if(!first("SELECT id FROM spacing WHERE id='v3'")){
   sql.exec('INSERT OR IGNORE INTO spacing SELECT id FROM sites');
   sql.exec("INSERT INTO spacing VALUES('v3')");
  }
  for(const row of rows("SELECT q.id,s.x,s.y,s.tier,s.data FROM spacing q LEFT JOIN sites s ON s.id=q.id WHERE q.id NOT IN ('v2','v3','r2') AND s.owner IS NULL AND s.id NOT IN (SELECT site FROM challenges) LIMIT 8")){
   if(row.data){
    const at=free(row,false,row.id)?row:locate(row.tier,false,row);
    const info=JSON.parse(row.data);
    if(!info.guard&&info.left===info.total){info.guard=c.guards[row.tier-1];info.owner='Рубеж-'+(10+random(90))}
    sql.exec('UPDATE sites SET x=?,y=?,data=?,rev=rev+1 WHERE id=?',at.x,at.y,JSON.stringify(info),row.id);
   }
   sql.exec('DELETE FROM spacing WHERE id=?',row.id);
  }
  function balance(level){
   const n=first('SELECT count(*) n FROM bases WHERE tier=?',level).n;
   for(const type of Object.keys(c.yields[level-1])){
    const target=n?Math.max(1,Math.round(n/(type==='tokens'?c.perToken:c.perResource))):0;
    const count=first('SELECT count(*) n FROM sites WHERE tier=? AND type=?',level,type).n;
    for(let i=count;i<target;i++)add(level,type);
    if(count>target)sql.exec('DELETE FROM sites WHERE id IN (SELECT id FROM sites WHERE tier=? AND type=? AND owner IS NULL AND id NOT IN (SELECT site FROM challenges) ORDER BY json_extract(data,\'$.guard\') IS NULL,rowid DESC LIMIT ?)',level,type,count-target);
   }
  }
  // A reservation contains the deterministic end state, even when its owner is offline.
  for(const p of rows('SELECT * FROM sites WHERE due<=? ORDER BY due',t)){
   const final=JSON.parse(p.after);
   sql.exec('UPDATE sites SET data=?,rev=rev+1,owner=NULL,due=NULL,after=NULL,respawn=? WHERE id=?',p.after,final.left<=final.total*c.depleted?p.due+c.respawn*1000:null,p.id);
   // Ходить можно, пока точка не опустеет. Никто не трогал 12 часов — она снова полная и с охраной.
   if(final.left>final.total*c.depleted&&final.left<final.total)sql.exec('INSERT OR REPLACE INTO refills VALUES(?,?)',p.id,p.due+c.refill.ms);
   else sql.exec('DELETE FROM refills WHERE id=?',p.id);
  }
  // Точки, начатые до этого правила, тоже должны наполняться.
  if(!first("SELECT id FROM spacing WHERE id='r2'")){
   sql.exec("INSERT OR IGNORE INTO refills SELECT id,? FROM sites WHERE owner IS NULL AND respawn IS NULL AND json_extract(data,'$.left')<json_extract(data,'$.total')",t+c.refill.ms);
   sql.exec("INSERT INTO spacing VALUES('r2')");
  }
  for(const q of rows('SELECT r.id,s.tier,s.type,s.data FROM refills r LEFT JOIN sites s ON s.id=r.id WHERE r.at<=? AND s.owner IS NULL AND r.id NOT IN (SELECT site FROM challenges)',t)){
   if(q.data){
    const total=JSON.parse(q.data).total,guard=Object.fromEntries(Object.entries(c.guards[q.tier-1]).map(([k,v])=>[k,Math.round(v*(1+c.variance*(2*Math.random()-1)))]));
    sql.exec('UPDATE sites SET data=?,rev=rev+1,respawn=NULL WHERE id=?',JSON.stringify({total,left:total,guard,owner:'Рубеж-'+(10+random(90))}),q.id);
   }
   sql.exec('DELETE FROM refills WHERE id=?',q.id);
  }
  for(const p of rows('SELECT * FROM sites WHERE respawn<=? AND id NOT IN (SELECT site FROM challenges)',t))add(p.tier,p.type,p);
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
   const pending=first('SELECT * FROM challenges WHERE site=?',m.to);
   const challenge=pending?.owner===pid&&pending.uid===m.uid;
   if(d.op==='march'&&m.challenge){
    if(!p||p.tier!==me.tier||p.rev!==d.rev||pending||!p.owner||p.owner===pid||m.end<=t||m.end>=p.due||
     !first('SELECT uid FROM trips WHERE site=? AND owner=? AND arrival<=? AND departure>?',p.id,p.owner,t,t))return receipt({error:'busy'});
   }else if(challenge&&d.op==='recall'){
    sql.exec('DELETE FROM challenges WHERE site=?',m.to);
    sql.exec('UPDATE trips SET departure=?,home=?,data=? WHERE owner=? AND uid=?',t,m.end,JSON.stringify(m),pid,m.uid);
    return receipt({ok:true});
   }
   if(m.challenge&&m.kind==='attack'&&(d.op==='march'||challenge)){
    sql.exec('INSERT OR REPLACE INTO challenges VALUES(?,?,?,?)',m.to,pid,m.uid,m.end);
    sql.exec('INSERT OR REPLACE INTO trips VALUES(?,?,?,?,?,?,?)',pid,m.uid,m.to,m.end,d.departure,d.home,JSON.stringify({...m,duration:d.duration}));
    return receipt({ok:true});
   }
   if(d.op==='march'){
    if(!p||p.tier!==me.tier||p.rev!==d.rev||pending||p.owner||p.respawn||m.end<=t)return receipt({error:'busy'});
   }else if(!first('SELECT uid FROM trips WHERE owner=? AND uid=? AND site=?',pid,m.uid,m.to))return receipt({error:'busy'});
   if(d.update){
    if(!p||(d.op!=='march'&&p.owner!==pid))return receipt({error:'busy'});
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
  const points=rows(`SELECT s.*,b.name AS occupant,json_extract(b.info,'$.flagPhoto') AS occupantPhoto,tr.data AS squad FROM sites s LEFT JOIN bases b ON b.id=s.owner LEFT JOIN trips tr ON tr.owner=s.owner AND tr.site=s.id AND tr.arrival<=? AND tr.departure>?
   WHERE s.respawn IS NULL AND ((s.tier=? AND s.x BETWEEN ? AND ? AND s.y BETWEEN ? AND ?) OR s.owner=?)`,t,t,level,...bounds,pid)
   .map(({id,x,y,type,tier,rev,data,occupant,occupantPhoto,owner,due,squad})=>{
    const info=JSON.parse(data),post=squad&&JSON.parse(squad);
    const pending=!!first('SELECT site FROM challenges WHERE site=?',id);
    const contestable=!!(post?.garrison&&owner!==pid&&!pending);
    return {id,x,y,type,tier,rev,...info,...(post&&owner!==pid?{owner}:{}),garrison:post?.garrison||null,occupant:post?occupant:null,occupantPhoto:post&&occupantPhoto||undefined,busy:!!owner||pending,contestable,due};
   });
  const groups=c.groups.filter(g=>Math.abs(x-g.x)<=half+g.radius&&Math.abs(y-g.y)<=half+g.radius&&/^https:\/\/t\.me\/[\w+_-]+$/.test(g.link));
  const incoming=rows('SELECT attacker,uid,arrival,name,data FROM raids WHERE target=? AND arrival>?',pid,t-120000).map(r=>({...r,data:JSON.parse(r.data)}));
  return {shared:true,size,center:{x,y},window:c.window,groups,me:{x:at.x,y:at.y,tier:level},bases,points,pending:[],moved:at.moved||0,incoming};
 });
}
