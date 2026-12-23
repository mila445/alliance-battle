import {CONFIG} from '../domain/engine.mjs';
// Only the Worker can address this object. Never return player storage keys to clients.
export function registry(storage,d,t){
 const sql=storage.sql;
 const rows=(q,...args)=>sql.exec(q,...args).toArray();
 const first=(...a)=>rows(...a)[0];
 sql.exec(`CREATE TABLE IF NOT EXISTS badges(id TEXT PRIMARY KEY,emblem INTEGER);
 CREATE TABLE IF NOT EXISTS faces(pid TEXT PRIMARY KEY,photo TEXT);
 CREATE TABLE IF NOT EXISTS alliances(id TEXT PRIMARY KEY,name TEXT,slug TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS users(pid TEXT PRIMARY KEY,account TEXT UNIQUE,name TEXT,might INTEGER DEFAULT 0,clan TEXT,builds TEXT DEFAULT '[]',chat TEXT);
 CREATE TABLE IF NOT EXISTS channels(chat TEXT PRIMARY KEY,title TEXT,photo TEXT);
 CREATE TABLE IF NOT EXISTS subscribers(account TEXT PRIMARY KEY);
 CREATE INDEX IF NOT EXISTS rating ON users(might DESC,pid);
 CREATE INDEX IF NOT EXISTS members ON users(clan);`);
 if(d.op==='recipients')return rows('SELECT account FROM subscribers WHERE account>? ORDER BY account LIMIT 10',d.cursor);
 if(d.op==='sync'){
   if(d.id.startsWith('tg:')){
     if(d.notify)sql.exec('INSERT OR IGNORE INTO subscribers VALUES(?)',d.id);
     else sql.exec('DELETE FROM subscribers WHERE account=?',d.id);
   }
   if(d.meta&&d.chat)sql.exec('INSERT OR REPLACE INTO channels VALUES(?,?,?)',d.chat,d.meta.title,d.meta.photo);
 }
 if(d.op==='help'){
   if(!d.target)return {};
   return first('SELECT account AS id FROM users WHERE pid=? AND clan=?',d.target,d.clan)||{};
 }
 if(d.op==='create'||d.op==='join')return storage.transactionSync(()=>{
   const old=first('SELECT a.id,a.name,coalesce((SELECT emblem FROM badges WHERE id=a.id),0) AS emblem FROM users u JOIN alliances a ON a.id=u.clan WHERE account=?',d.id);
   if(old)return {clan:old};
   let clan;
   if(d.op==='create'){
     const slug=d.name.normalize('NFKC').toLowerCase();
     if(first('SELECT id FROM alliances WHERE slug=?',slug))return {error:'taken'};
     clan={id:crypto.randomUUID(),name:d.name,emblem:Number.isInteger(d.emblem)&&d.emblem>=0&&d.emblem<CONFIG.emblems?d.emblem:0};
     sql.exec('INSERT INTO badges VALUES (?,?)',clan.id,clan.emblem);
     sql.exec('INSERT INTO alliances VALUES (?,?,?)',clan.id,clan.name,slug);
   }else{
     clan=first('SELECT id,name,coalesce((SELECT emblem FROM badges WHERE id=alliances.id),0) AS emblem FROM alliances WHERE id=?',d.key||'');
     if(!clan)return {error:'missing'};
     if(first('SELECT count(*) AS n FROM users WHERE clan=?',clan.id).n>=CONFIG.clanLimit)return {error:'limit'};
   }
   sql.exec('INSERT INTO users(pid,account,clan) VALUES(?,?,?) ON CONFLICT(account) DO UPDATE SET clan=excluded.clan,pid=excluded.pid',d.pid,d.id,clan.id);
   return {clan};
 });
 sql.exec(`INSERT INTO users(pid,account,name,might,builds,chat) VALUES(?,?,?,?,?,?)
 ON CONFLICT(account) DO UPDATE SET name=excluded.name,might=excluded.might,builds=excluded.builds,chat=coalesce(users.chat,excluded.chat)`,
 d.pid,d.id,d.name,d.might,JSON.stringify(d.builds),d.chat||null);
 if(d.photo&&first('SELECT photo FROM faces WHERE pid=?',d.pid)?.photo!==d.photo)sql.exec('INSERT OR REPLACE INTO faces VALUES(?,?)',d.pid,d.photo);
 const signals={
  rankRevision:first('SELECT count(*) AS n FROM users WHERE might>? OR (might=? AND pid<?)',d.might,d.might,d.pid).n,
  allianceRevision:d.clan?first('SELECT count(*) AS n FROM users WHERE clan=?',d.clan).n:first('SELECT count(*) AS n FROM alliances').n
 };
 if(d.list==='rank')return {...signals,
   top:rows('SELECT pid,name,might,clan,coalesce((SELECT emblem FROM badges WHERE id=users.clan),0) AS emblem,(SELECT photo FROM faces WHERE pid=users.pid) AS photo FROM users WHERE name IS NOT NULL ORDER BY might DESC,pid LIMIT 100'),
   rank:first('SELECT 1+count(*) AS n FROM users WHERE name IS NOT NULL AND (might>? OR (might=? AND pid<?))',d.might,d.might,d.pid).n,
   chats:rows('SELECT count(*) AS players,substr(u.chat,-5) AS tag,c.title,c.photo FROM users u LEFT JOIN channels c ON c.chat=u.chat WHERE u.chat IS NOT NULL GROUP BY u.chat ORDER BY players DESC LIMIT 100')
 };
 if(d.list==='alliances'){
   if(!d.clan)return {...signals,alliances:rows('SELECT a.name,a.id,coalesce((SELECT emblem FROM badges WHERE id=a.id),0) AS emblem,count(*) AS n FROM alliances a JOIN users u ON u.clan=a.id GROUP BY a.id ORDER BY n DESC,a.name LIMIT 100')};
   return {...signals,members:rows('SELECT pid,name,might,builds,(SELECT photo FROM faces WHERE pid=users.pid) AS photo FROM users WHERE clan=? ORDER BY might DESC',d.clan)
   .map(u=>({...u,builds:JSON.parse(u.builds).filter(j=>j.end>t)}))};
 }
 return signals;
}
