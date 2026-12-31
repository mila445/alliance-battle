import {CONFIG} from '../domain/engine.mjs';
import {stats,statsSchema,track} from './stats.mjs';
import {boxes,boxSchema} from './boxes.mjs';
import {gates,gateSchema,arrived,sweeps} from './gate.mjs';
import {wheel} from './wheel.mjs';
import {statues,statueSchema} from './statues.mjs';
import {invites,inviteSchema} from './invites.mjs';
import {social,socialSchema} from './social.mjs';
// Память объекта: таблицы создаются один раз, рейтинг пересчитывается не чаще раза в минуту.
const ready=new WeakSet(),boards=new WeakMap();
// Only the Worker can address this object. Never return player storage keys to clients.
export function registry(storage,d,t){
 const sql=storage.sql;
 const rows=(q,...args)=>sql.exec(q,...args).toArray();
 const first=(...a)=>rows(...a)[0];
 if(!ready.has(storage))sql.exec(`CREATE TABLE IF NOT EXISTS badges(id TEXT PRIMARY KEY,emblem INTEGER);
 CREATE TABLE IF NOT EXISTS faces(pid TEXT PRIMARY KEY,photo TEXT);
 CREATE TABLE IF NOT EXISTS alliances(id TEXT PRIMARY KEY,name TEXT,slug TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS users(pid TEXT PRIMARY KEY,account TEXT UNIQUE,name TEXT,might INTEGER DEFAULT 0,clan TEXT,builds TEXT DEFAULT '[]',chat TEXT);
 CREATE TABLE IF NOT EXISTS channels(chat TEXT PRIMARY KEY,title TEXT,photo TEXT);
 CREATE TABLE IF NOT EXISTS subscribers(account TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS langs(account TEXT PRIMARY KEY,lang TEXT);
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
 CREATE TABLE IF NOT EXISTS tickets(n INTEGER PRIMARY KEY AUTOINCREMENT,account TEXT,lang TEXT,at INTEGER);
 CREATE INDEX IF NOT EXISTS rating ON users(might DESC,pid);
 CREATE INDEX IF NOT EXISTS members ON users(clan);
 `+statueSchema+boxSchema+statsSchema+socialSchema+inviteSchema+gateSchema);
 // Колонки, появившиеся позже самой таблицы.
 if(!ready.has(storage))for(const [table,columns] of [['boxes',['owner TEXT','free INTEGER']],['gates',['at INTEGER','lost INTEGER']]]){
  const have=first("SELECT sql FROM sqlite_schema WHERE type='table' AND name=?",table).sql;for(const c of columns)if(!have.includes(c))rows('ALTER TABLE '+table+' ADD COLUMN '+c);
 }
 ready.add(storage);
 const S=social(sql,t);
 const I=invites(rows,(...a)=>sql.exec(...a),t);
 if(d.op==='invite')return d.act==='mark'?I.mark(d):I.circle(d.pid);
 if(['relation','friend','squad','admin','erase'].includes(d.op)){
  if(d.op==='relation')return {relation:S.relation(d.pid,d.target)};
  if(d.op==='erase'){I.erase(d);boards.delete(storage);for(const table of ['tickets','langs','boxers','gatewait','owed'])sql.exec('DELETE FROM '+table+' WHERE account IN (?,?)',d.id||'','own:'+d.id);sql.exec('DELETE FROM levels WHERE pid=?',d.pid||'');if(d.pid)sql.exec('UPDATE statues SET pid=NULL WHERE pid=?',d.pid)}
  return storage.transactionSync(()=>S[d.op](d));
 }
 if(d.op==='stats')return stats(storage,rows,(...a)=>sql.exec(...a),d,t);
 if(d.op==='wheel')return wheel(rows,(...a)=>sql.exec(...a),d,t);
 if(d.op==='statue')return storage.transactionSync(()=>statues(rows,(...a)=>sql.exec(...a),d,t));
 if(d.op==='sweep')return sweeps(rows,(...a)=>sql.exec(...a),d,t);
 if(d.op==='gate')return gates(rows,(...a)=>sql.exec(...a),d,t);
 if(d.op==='boxes')return boxes(rows,(...a)=>sql.exec(...a),d,t);
 if(d.op==='lang'){
  if(d.set)sql.exec('INSERT OR REPLACE INTO langs VALUES(?,?)',d.account,d.set);
  return {lang:first('SELECT lang FROM langs WHERE account=?',d.account)?.lang||null};
 }
 // Группа для сообщений о багах и номера обращений: в группе виден номер, а не ID игрока.
 if(d.op==='bugs'){
  const group=()=>first("SELECT value FROM settings WHERE key='bugs'")?.value||null;
  if(d.act==='set')sql.exec("INSERT OR REPLACE INTO settings VALUES('bugs',?)",String(d.chat));
  if(d.act==='move'&&group()===String(d.from))sql.exec("INSERT OR REPLACE INTO settings VALUES('bugs',?)",String(d.chat));
  if(d.act==='get')return first('SELECT account,lang FROM tickets WHERE n=?',d.n)||{};
  if(d.act==='add'){
   sql.exec('DELETE FROM tickets WHERE at<?',t-180*86400000);
   sql.exec('INSERT INTO tickets(account,lang,at) VALUES(?,?,?)',d.account,d.lang,t);
   return {n:first('SELECT max(n) AS n FROM tickets').n,chat:group()};
  }
  return {chat:group()};
 }
 // Перенос на новый аккаунт: база, друзья, альянс и статуи привязаны к pid и не меняются, меняется только вход.
 if(d.op==='transfer')return storage.transactionSync(()=>{
  const now=first('SELECT pid FROM users WHERE account=?',d.to);
  if(now&&now.pid!==d.pid)sql.exec('DELETE FROM users WHERE account=?',d.to);
  sql.exec('UPDATE users SET account=? WHERE pid=?',d.to,d.pid);
  for(const table of ['subscribers','langs','boxers','bans','owed','invites'])sql.exec('UPDATE OR IGNORE '+table+' SET account=? WHERE account=?',d.to,d.from);
  for(const table of ['subscribers','langs','boxers','bans','gatewait'])sql.exec('DELETE FROM '+table+' WHERE account=?',d.from);
  boards.delete(storage);
  return {ok:first('SELECT account FROM users WHERE pid=?',d.pid)?.account===d.to};
 });
 if(d.op==='banned')return {banned:S.banned(d.id)};
 if(d.op==='mates'){
  if(!d.clan)return {list:[]};
  return {list:rows('SELECT pid,account,builds FROM users WHERE clan=? AND pid<>?',d.clan,d.pid).map(u=>({...u,builds:JSON.parse(u.builds).filter(j=>j.end>t)})).filter(u=>u.builds.length)};
 }
 if(d.op==='recipients')return rows('SELECT s.account,l.lang FROM subscribers s LEFT JOIN langs l ON l.account=s.account WHERE s.account>? ORDER BY s.account LIMIT 20',d.cursor);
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
   if(first('SELECT at FROM leavers WHERE pid=? AND at>?',d.pid,t))return {error:'rejoin'};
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
   if(d.op==='create')sql.exec('INSERT OR REPLACE INTO leaders VALUES(?,?)',clan.id,d.pid);
   return {clan,...(d.op==='create'?{fresh:true}:{})};
 });
 const fresh=!first('SELECT pid FROM users WHERE account=? AND name IS NOT NULL',d.id);
 sql.exec(`INSERT INTO users(pid,account,name,might,builds,chat) VALUES(?,?,?,?,?,?)
 ON CONFLICT(account) DO UPDATE SET name=excluded.name,might=excluded.might,builds=excluded.builds,chat=coalesce(users.chat,excluded.chat)`,
 d.pid,d.id,d.name,d.might,JSON.stringify(d.builds),d.chat||null);
 if(d.photo&&first('SELECT photo FROM faces WHERE pid=?',d.pid)?.photo!==d.photo)sql.exec('INSERT OR REPLACE INTO faces VALUES(?,?)',d.pid,d.photo);
 S.visit(d.pid);track(storage,rows,(...a)=>sql.exec(...a),d,t);
 const invited=I.reach(d),guest=fresh?arrived(rows,(...a)=>sql.exec(...a),d.id):null;
 const mine=first('SELECT clan FROM users WHERE pid=?',d.pid)?.clan||null;
 const signals={...S.circle(d.pid),invites:I.circle(d.pid),...(invited?{invited}:{}),...(guest?{guest}:{}),banned:S.banned(d.id),gone:!!d.clan&&mine!==d.clan,
  allianceRevision:d.clan?first('SELECT count(*) AS n FROM users WHERE clan=?',d.clan).n:first('SELECT coalesce(max(rowid),0) AS n FROM alliances').n,
  wheel:wheel(rows,()=>{},{act:'get'},t),
  leader:mine?S.leader(mine):null,chatSeq:mine?first('SELECT max(seq) AS n FROM chat WHERE clan=?',mine).n||0:0
 };
 if(d.list==='rank'){
  let board=boards.get(storage);
  if(!board||board.t<t-CONFIG.sync.rank*(board.all.length>2000?10:1)||board.t>t){
   board={t,all:rows('SELECT pid,might FROM users WHERE name IS NOT NULL ORDER BY might DESC,pid'),
   top:rows('SELECT pid,name,might,clan,coalesce((SELECT emblem FROM badges WHERE id=users.clan),0) AS emblem,(SELECT photo FROM faces WHERE pid=users.pid) AS photo FROM users WHERE name IS NOT NULL ORDER BY might DESC,pid LIMIT 100'),
   chats:rows('SELECT count(*) AS players,substr(u.chat,-5) AS tag,c.title,c.photo FROM users u LEFT JOIN channels c ON c.chat=u.chat WHERE u.chat IS NOT NULL GROUP BY u.chat ORDER BY players DESC LIMIT 100')
   };
   boards.set(storage,board);
  }
  const at=board.all.findIndex(u=>u.pid===d.pid);
  return {...signals,top:board.top,chats:board.chats,rank:1+(at>=0?at:board.all.filter(u=>u.might>d.might).length)};
 }
 if(d.list==='alliances'){
   if(!d.clan)return {...signals,alliances:rows('SELECT a.name,a.id,coalesce((SELECT emblem FROM badges WHERE id=a.id),0) AS emblem,count(*) AS n FROM alliances a JOIN users u ON u.clan=a.id GROUP BY a.id ORDER BY n DESC,a.name LIMIT 100')};
   return {...signals,members:rows('SELECT pid,name,might,builds,(SELECT photo FROM faces WHERE pid=users.pid) AS photo FROM users WHERE clan=? ORDER BY might DESC',d.clan)
   .map(u=>({...u,builds:JSON.parse(u.builds).filter(j=>j.end>t)}))};
 }
 return signals;
}
