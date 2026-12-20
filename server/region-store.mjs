// One separately addressed SQLite Durable Object per world. No RPC inside a transaction.
import {CONFIG} from '../domain/engine.mjs';
const c=CONFIG.map;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const random=n=>Math.floor(Math.random()*n);
const uid=()=>crypto.randomUUID();
const tier=l=>c.tiers.findIndex(n=>l<=n)+1;
const schema=`
CREATE TABLE IF NOT EXISTS land(id INTEGER PRIMARY KEY,size INTEGER);
CREATE TABLE IF NOT EXISTS bases(id TEXT PRIMARY KEY,x INTEGER,y INTEGER,tier INTEGER,name TEXT,l INTEGER,might INTEGER,shield INTEGER,moved INTEGER,info TEXT);
CREATE INDEX IF NOT EXISTS location ON bases(x,y);
CREATE INDEX IF NOT EXISTS by_tier ON bases(tier);
CREATE TABLE IF NOT EXISTS sites(id TEXT PRIMARY KEY,x INTEGER,y INTEGER,tier INTEGER,type TEXT,rev INTEGER,data TEXT,owner TEXT,due INTEGER,after TEXT,respawn INTEGER);
CREATE INDEX IF NOT EXISTS resources ON sites(tier,x,y);
CREATE INDEX IF NOT EXISTS site_owner ON sites(owner);
CREATE INDEX IF NOT EXISTS releases ON sites(due);
CREATE INDEX IF NOT EXISTS renewal ON sites(respawn);
CREATE TABLE IF NOT EXISTS trips(owner TEXT,uid INTEGER,site TEXT,arrival INTEGER,departure INTEGER,home INTEGER,data TEXT,PRIMARY KEY(owner,uid));
CREATE INDEX IF NOT EXISTS homecoming ON trips(home);
CREATE TABLE IF NOT EXISTS receipts(pid TEXT PRIMARY KEY,ticket TEXT,result TEXT);
CREATE TABLE IF NOT EXISTS doors(pid TEXT PRIMARY KEY,door TEXT);
CREATE TABLE IF NOT EXISTS raids(attacker TEXT,uid INTEGER,target TEXT,arrival INTEGER,name TEXT,data TEXT,PRIMARY KEY(attacker,uid));
CREATE INDEX IF NOT EXISTS raid_target ON raids(target);`;
export function regional(storage,d,t){
 const sql=storage.sql;
 sql.exec(schema.trim());
 const rows=(q,...args)=>sql.exec(q,...args).toArray();
 const first=(...args)=>rows(...args)[0];
 return storage.transactionSync(()=>{
  const pid=d.pid;
  // Атаки баз: адрес Player DO цели и входящие марши для тревоги защитника.
  if(d.op==='door'){
   const base=first('SELECT id,x,y,name,shield,might FROM bases WHERE id=?',d.target);
   return {door:first('SELECT door FROM doors WHERE pid=?',d.target)?.door||null,base:base||null};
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
  sql.exec('INSERT OR IGNORE INTO land VALUES(1,?)',c.size);
  let size=first('SELECT size FROM land').size;
  function free(p,base){
   const {x,y}=p;
   if(!Number.isInteger(x)||!Number.isInteger(y)||Math.min(x,y)<0||Math.max(x,y)>size)return false;
   const n=c.near,box=[x-n,x+n,y-n,y+n];
   const around=rows('SELECT x,y FROM bases WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?',...box);
   if(around.some(q=>distance(q,p)<(base?c.baseGap:c.gap)))return false;
   if(base){
    const close=around.filter(q=>distance(q,p)<n);
    if(close.length>2||close.some(q=>first('SELECT count(*) n FROM bases WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ? AND (x-?)*(x-?)+(y-?)*(y-?) < ?',q.x-n,q.x+n,q.y-n,q.y+n,q.x,q.x,q.y,q.y,n*n).n>=3))return false;
   }
   return !rows('SELECT x,y FROM sites WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?',...box).some(q=>distance(q,p)<c.gap);
  }
  function locate(level,base,previous){
   const [x,y]=c.centers[level-1];
   const neighbor=first('SELECT x,y FROM bases WHERE tier=? ORDER BY rowid DESC LIMIT 1',level)||{x,y};
   for(let i=0;i<256;i++){
    const radius=base?c.baseRadius[1]:i<30?Math.min(c.window/2,c.pointRadius[1]):c.pointRadius[1];
    const a=i<60?neighbor:i<120?{x,y}:null;
    const p=a?{x:a.x+random(2*radius+1)-radius,y:a.y+random(2*radius+1)-radius}:{x:random(size+1),y:random(size+1)};
    if(a&&distance(a,p)>radius||previous&&distance(previous,p)<c.gap)continue;
    if(free(p,base))return p;
   }
   const old=size;size+=c.growth;sql.exec('UPDATE land SET size=? WHERE id=1',size);
   return {x:old+c.near,y:random(size+1)};
  }
  function add(level,type,prior){
   const {x,y}=locate(level,false,prior),total=c.yields[level-1][type];
   const guard=Math.random()<c.guardChance?Object.fromEntries(Object.entries(c.guards[level-1]).map(([k,v])=>[k,Math.round(v*(1+c.variance*(2*Math.random()-1)))])):null;
   const data={total,left:total,guard,owner:guard?'Рубеж-'+(10+random(90)):null};
   if(prior)sql.exec('DELETE FROM sites WHERE id=?',prior.id);
   sql.exec('INSERT INTO sites(id,x,y,tier,type,rev,data) VALUES(?,?,?,?,?,1,?)',uid(),x,y,level,type,JSON.stringify(data));
  }
  function balance(level){
   const n=first('SELECT count(*) n FROM bases WHERE tier=?',level).n;
   for(const type of Object.keys(c.yields[level-1])){
    const target=n?Math.max(1,Math.round(n/(type==='tokens'?c.perToken:c.perResource))):0;
    const count=first('SELECT count(*) n FROM sites WHERE tier=? AND type=?',level,type).n;
    for(let i=count;i<target;i++)add(level,type);
    if(count>target)sql.exec('DELETE FROM sites WHERE id IN (SELECT id FROM sites WHERE tier=? AND type=? AND owner IS NULL ORDER BY rowid DESC LIMIT ?)',level,type,count-target);
   }
  }
  // A reservation contains the deterministic end state, even when its owner is offline.
  for(const p of rows('SELECT * FROM sites WHERE due<=? ORDER BY due',t)){
   const final=JSON.parse(p.after);
   sql.exec('UPDATE sites SET data=?,rev=rev+1,owner=NULL,due=NULL,after=NULL,respawn=? WHERE id=?',p.after,final.left<=final.total*c.depleted?p.due+c.respawn*1000:null,p.id);
  }
  for(const p of rows('SELECT * FROM sites WHERE respawn<=?',t))add(p.tier,p.type,p);
  sql.exec('DELETE FROM trips WHERE home<=?',t);
  sql.exec('DELETE FROM raids WHERE arrival<?',t-3600000);
  let me=first('SELECT * FROM bases WHERE id=?',pid);
  function receipt(result){
   sql.exec('INSERT OR REPLACE INTO receipts VALUES(?,?,?)',pid,d.ticket,JSON.stringify(result));return result;
  }
  if(d.ticket){
   if(!me)return receipt({error:'invalid'});
   if(d.op==='relocate'){
    if(me.moved&&t<me.moved+c.moveDays*86400000||first('SELECT uid FROM trips WHERE owner=? OR site=? LIMIT 1',pid,pid))return receipt({error:'busy'});
    if(!free(d.at,true))return receipt({error:'occupied'});
    sql.exec('UPDATE bases SET x=?,y=?,moved=? WHERE id=?',d.at.x,d.at.y,t,pid);
    return receipt({ok:true,moved:t});
   }
   const m=d.march,p=first('SELECT * FROM sites WHERE id=?',m.to);
   if(d.op==='march'){
    if(!p||p.tier!==me.tier||p.rev!==d.rev||p.owner||p.respawn||m.end<=t)return receipt({error:'busy'});
   }else if(!first('SELECT uid FROM trips WHERE owner=? AND uid=? AND site=?',pid,m.uid,m.to))return receipt({error:'busy'});
   if(d.update){
    if(!p||(d.op!=='march'&&p.owner!==pid))return receipt({error:'busy'});
    sql.exec('UPDATE sites SET owner=?,due=?,after=?,rev=rev+1 WHERE id=?',pid,d.departure,JSON.stringify(d.final),m.to);
   }
   sql.exec('INSERT OR REPLACE INTO trips VALUES(?,?,?,?,?,?,?)',pid,m.uid,m.to,d.arrival,d.departure,d.home,JSON.stringify(m));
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
  const bases=rows('SELECT id,name,x,y,tier,l,might,shield FROM bases WHERE id<>? AND x BETWEEN ? AND ? AND y BETWEEN ? AND ?',pid,...bounds);
  if(d.scout){
   const b=bases.find(b=>b.id===d.scout);
   if(b)b.info=JSON.parse(first('SELECT info FROM bases WHERE id=?',b.id).info);
  }
  const points=rows(`SELECT s.*,b.name AS occupant FROM sites s LEFT JOIN bases b ON b.id=s.owner
   WHERE s.respawn IS NULL AND ((s.tier=? AND s.x BETWEEN ? AND ? AND s.y BETWEEN ? AND ?) OR s.owner=?)`,level,...bounds,pid)
   .map(({id,x,y,type,tier,rev,data,occupant,owner,due})=>({id,x,y,type,tier,rev,...JSON.parse(data),occupant,busy:!!owner,due}));
  const groups=c.groups.filter(g=>Math.abs(x-g.x)<=half+g.radius&&Math.abs(y-g.y)<=half+g.radius&&/^https:\/\/t\.me\/[\w+_-]+$/.test(g.link));
  const incoming=rows('SELECT attacker,uid,arrival,name,data FROM raids WHERE target=? AND arrival>?',pid,t-120000).map(r=>({...r,data:JSON.parse(r.data)}));
  return {shared:true,size,center:{x,y},window:c.window,groups,me:{x:at.x,y:at.y,tier:level},bases,points,pending:[],moved:at.moved||0,incoming};
 });
}
