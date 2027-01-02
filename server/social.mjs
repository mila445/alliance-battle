// Дружба, состав и чат альянса. Живёт в общем реестре, вызывается только сервером.
import {CONFIG as C} from '../domain/engine.mjs';
const day=86400000,S=C.social;
const pair=(a,b)=>a<b?[a,b]:[b,a];
export const socialSchema=`CREATE TABLE IF NOT EXISTS friends(a TEXT,b TEXT,state TEXT,who TEXT,at INTEGER,PRIMARY KEY(a,b));
 CREATE INDEX IF NOT EXISTS friend_b ON friends(b);
 CREATE TABLE IF NOT EXISTS leaders(clan TEXT PRIMARY KEY,pid TEXT);
 CREATE TABLE IF NOT EXISTS leavers(pid TEXT PRIMARY KEY,at INTEGER);
 CREATE TABLE IF NOT EXISTS visits(pid TEXT PRIMARY KEY,at INTEGER,first INTEGER);
 CREATE TABLE IF NOT EXISTS bans(account TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS chat(seq INTEGER PRIMARY KEY AUTOINCREMENT,clan TEXT,pid TEXT,text TEXT,at INTEGER);
 CREATE INDEX IF NOT EXISTS chat_clan ON chat(clan,seq);`;
export function social(sql,t){
 const rows=(q,...a)=>sql.exec(q,...a).toArray(),first=(...a)=>rows(...a)[0],run=(q,...a)=>sql.exec(q,...a);
 const bond=(a,b)=>first('SELECT * FROM friends WHERE a=? AND b=?',...pair(a,b));
 // Разорванная дружба защищает ещё сутки.
 const active=f=>!!f&&(f.state==='yes'||f.state==='break'&&f.at>t);
 const clanOf=pid=>first('SELECT clan FROM users WHERE pid=?',pid)?.clan||null;
 function relation(a,b){
  if(active(bond(a,b)))return 'friend';
  const clan=clanOf(a);return clan&&clan===clanOf(b)?'clan':null;
 }
 const count=pid=>first("SELECT (SELECT count(*) FROM friends WHERE a=? AND state='yes')+(SELECT count(*) FROM friends WHERE b=? AND state='yes') AS n",pid,pid).n;
 const face='(SELECT photo FROM faces WHERE pid=u.pid) AS photo';
 function circle(pid){
  const list=rows(`SELECT f.state,f.who,f.at,u.pid,u.name,u.might,${face} FROM friends f JOIN users u ON u.pid=CASE WHEN f.a=? THEN f.b ELSE f.a END WHERE f.a=? OR f.b=?`,pid,pid,pid);
  const clan=clanOf(pid);
  return {
   friends:list.filter(active).map(({pid,name,might,photo,state,at})=>({pid,name,might,photo,...(state==='break'?{until:at}:{})})),
   asks:list.filter(f=>f.state==='ask'&&f.who!==pid).map(({pid,name,might,photo})=>({pid,name,might,photo})),
   sent:list.filter(f=>f.state==='ask'&&f.who===pid).map(f=>f.pid),
   mates:clan?rows('SELECT pid FROM users WHERE clan=? AND pid<>? LIMIT 60',clan,pid).map(r=>r.pid):[]
  };
 }
 const account=pid=>first('SELECT account FROM users WHERE pid=?',pid)?.account||null;
 function friend({pid,target,answer}){
  if(!target||target===pid||!account(target))return {error:'unavailable'};
  const [a,b]=pair(pid,target),old=bond(pid,target);
  const save=(state,who,at)=>run('INSERT OR REPLACE INTO friends VALUES(?,?,?,?,?)',a,b,state,who,at);
  if(answer==='ask'){
   if(old?.state==='yes'||old?.state==='ask'&&old.who===pid)return {error:'busy'};
   if(old?.state==='no'&&old.at>t)return {error:'wait'};
   if(count(pid)>=S.friends||count(target)>=S.friends)return {error:'limit'};
   if(old?.state==='ask'||active(old)&&old.who!==pid){save('yes',pid,t);return {ok:true,notify:account(target)}}
   save('ask',pid,t);return {ok:true,notify:account(target),kind:'friend'};
  }
  if(answer==='yes'){
   if(old?.state!=='ask'||old.who===pid)return {error:'unavailable'};
   if(count(pid)>=S.friends||count(target)>=S.friends)return {error:'limit'};
   save('yes',pid,t);return {ok:true,notify:account(target)};
  }
  if(answer==='no'){
   if(old?.state!=='ask')return {error:'unavailable'};
   save('no',pid,t+S.askAgain);return {ok:true};
  }
  if(answer==='break'){
   if(old?.state!=='yes')return {error:'unavailable'};
   save('break',pid,t+S.breakDelay);return {ok:true,notify:account(target)};
  }
  return {error:'invalid'};
 }
 function leader(clan){
  const row=first('SELECT pid FROM leaders WHERE clan=?',clan);
  const seen=row&&first('SELECT u.clan,coalesce(v.at,?) AS at FROM users u LEFT JOIN visits v ON v.pid=u.pid WHERE u.pid=?',t,row.pid);
  if(seen&&seen.clan===clan&&seen.at>t-S.leaderIdle)return row.pid;
  const next=first('SELECT u.pid FROM users u LEFT JOIN visits v ON v.pid=u.pid WHERE u.clan=? ORDER BY coalesce(v.at,?)>? DESC,u.might DESC,u.pid LIMIT 1',clan,t,t-S.leaderIdle);
  if(!next)return null;
  if(next.pid!==row?.pid)run('INSERT OR REPLACE INTO leaders VALUES(?,?)',clan,next.pid);
  return next.pid;
 }
 function drop(pid,clan){
  run('UPDATE users SET clan=NULL WHERE pid=?',pid);
  run('INSERT OR REPLACE INTO leavers VALUES(?,?)',pid,t+S.rejoin);
  if(!first('SELECT pid FROM users WHERE clan=? LIMIT 1',clan)){
   run('DELETE FROM alliances WHERE id=?',clan);run('DELETE FROM badges WHERE id=?',clan);run('DELETE FROM leaders WHERE clan=?',clan);run('DELETE FROM chat WHERE clan=?',clan);
  }else leader(clan);
 }
 function squad({pid,act,target,text,after,seq}){
  const clan=clanOf(pid);if(!clan)return {error:'unavailable'};
  if(act==='leave'){drop(pid,clan);return {ok:true,left:true}}
  if(act==='say'){
   const line=String(text||'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,S.chatLength);
   if(!line)return {error:'invalid'};
   if((first('SELECT max(at) AS at FROM chat WHERE clan=? AND pid=?',clan,pid)?.at||0)>t-S.chatPause)return {error:'rate'};
   run('INSERT INTO chat(clan,pid,text,at) VALUES(?,?,?,?)',clan,pid,line,t);
   run('DELETE FROM chat WHERE clan=? AND seq<=(SELECT seq FROM chat WHERE clan=? ORDER BY seq DESC LIMIT 1 OFFSET ?)',clan,clan,S.chatKeep);
  }
  if(act==='say'||act==='chat'){
   const list=rows(`SELECT c.seq,c.pid,c.text,c.at,u.name,${face} FROM chat c LEFT JOIN users u ON u.pid=c.pid WHERE c.clan=? AND c.seq>? ORDER BY c.seq DESC LIMIT ?`,clan,Number(after)||0,S.chatKeep).reverse();
   return {ok:true,chat:list,low:first('SELECT min(seq) AS n FROM chat WHERE clan=?',clan)?.n||0,ids:rows('SELECT seq FROM chat WHERE clan=?',clan).map(r=>r.seq)};
  }
  if(leader(clan)!==pid)return {error:'leader'};
  if(act==='erase'){run('DELETE FROM chat WHERE clan=? AND seq=?',clan,Number(seq)||0);return {ok:true}}
  if(target===pid||clanOf(target)!==clan)return {error:'unavailable'};
  if(act==='kick'){const door=account(target);drop(target,clan);return {ok:true,notify:door}}
  if(act==='lead'){run('INSERT OR REPLACE INTO leaders VALUES(?,?)',clan,target);return {ok:true}}
  return {error:'invalid'};
 }
 function visit(pid){
  const old=first('SELECT at,first FROM visits WHERE pid=?',pid);
  if(!old)run('INSERT INTO visits VALUES(?,?,?)',pid,t,t);
  else if(old.at<t-S.visitEvery)run('UPDATE visits SET at=? WHERE pid=?',t,pid);
 }
 // Игрок удалил аккаунт: стираем всё, что о нём знает общий реестр. Блокировка остаётся.
 function erase({pid,id}){
  const clan=clanOf(pid);if(clan)drop(pid,clan);
  run('DELETE FROM tutor WHERE pid=?',pid);run('DELETE FROM chat WHERE pid=?',pid);run('DELETE FROM friends WHERE a=? OR b=?',pid,pid);
  for(const table of ['faces','visits','leavers','users'])run('DELETE FROM '+table+' WHERE pid=?',pid);
  run('DELETE FROM users WHERE account=?',id);run('DELETE FROM subscribers WHERE account=?',id);
  return {ok:true};
 }
 function admin({act,name,target}){
  // Поиск для владельца: номер Telegram, @ник или кусочек имени. База сама не различает регистр только у латиницы, поэтому сравниваем здесь.
  if(act==='search'){
   const flat=x=>String(x||'').toLowerCase().replace(/^@/,'').replace(/ё/g,'е').trim(),q=flat(name),id=q.replace(/^(tg|id)[:\s]*/,'');
   if(!q)return {list:[]};
   const all=rows('SELECT account,name,might FROM users'),exact=all.filter(u=>u.account==='tg:'+id||u.account===name||flat(u.name)===q);
   return {list:(exact.length?exact:q.length>1?all.filter(u=>flat(u.name).includes(q)):[]).sort((a,b)=>b.might-a.might).slice(0,10)};
  }
  const find=q=>first('SELECT u.pid,u.account,u.name,u.might,u.clan,v.at,v.first FROM users u LEFT JOIN visits v ON v.pid=u.pid WHERE u.pid=? OR u.account=? OR lower(u.name)=lower(?) ORDER BY u.might DESC LIMIT 1',q,q,q);
  if(act==='stats'){
   const n=(q,...a)=>first(q,...a).n;
   return {total:n('SELECT count(*) AS n FROM users'),fresh:n('SELECT count(*) AS n FROM visits WHERE first>?',t-day),today:n('SELECT count(*) AS n FROM visits WHERE at>?',t-day),
    back:n('SELECT count(*) AS n FROM visits WHERE first BETWEEN ? AND ? AND at>first+?',t-3*day,t-day,day*.75),cohort:n('SELECT count(*) AS n FROM visits WHERE first BETWEEN ? AND ?',t-3*day,t-day),
    alliances:n('SELECT count(*) AS n FROM alliances')};
  }
  if(act==='renameClan'){const row=first('SELECT id FROM alliances WHERE lower(name)=lower(?)',name);if(!row)return {};run('UPDATE alliances SET name=?,slug=? WHERE id=?',target,target.toLowerCase(),row.id);return {ok:true}}
  const user=find(name);if(!user)return {};
  if(act==='ban')run('INSERT OR REPLACE INTO bans VALUES(?)',user.account);
  if(act==='unban')run('DELETE FROM bans WHERE account=?',user.account);
  return {user,banned:!!first('SELECT account FROM bans WHERE account=?',user.account)};
 }
 return {relation,circle,friend,leader,squad,visit,admin,erase,account,banned:id=>!!first('SELECT account FROM bans WHERE account=?',id)};
}
