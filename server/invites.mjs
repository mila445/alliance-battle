// Приглашения. Ссылка бота несёт pid пригласившего; друг засчитывается, когда его штаб дорос до нужного уровня.
// Награды выдаёт база пригласившего (domain/engine.mjs), здесь только кто кого позвал.
import {CONFIG as C} from '../domain/engine.mjs';
export const inviteSchema=`CREATE TABLE IF NOT EXISTS invites(account TEXT PRIMARY KEY,host TEXT,at INTEGER,done INTEGER);
 CREATE INDEX IF NOT EXISTS invite_host ON invites(host);
 `;
export const refOf=text=>/^r_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.exec(text||'')?.[1]||null;
export function invites(rows,exec,t){
 const one=(q,...a)=>rows(q,...a)[0];
 return {
  // Засчитываем только новичка: уже играет или пришёл по другой ссылке — ничего не меняем.
  mark({account,host}){
   const from=one('SELECT account FROM users WHERE pid=? AND name IS NOT NULL',host||'');
   if(!from||from.account===account)return {no:'host'};
   if(one('SELECT pid FROM users WHERE account=?',account))return {no:'player'};
   if(one('SELECT host FROM invites WHERE account=?',account))return {no:'again'};
   exec('INSERT INTO invites VALUES(?,?,?,NULL)',account,host,t);return {ok:true};
  },
  // Друг дорос: вернуть адрес пригласившего, чтобы сервер сообщил ему. Второй раз не срабатывает.
  reach({id,hq}){
   if(!(hq>=C.invite.hq))return null;
   const row=one('SELECT host FROM invites WHERE account=? AND done IS NULL',id);if(!row)return null;
   exec('UPDATE invites SET done=? WHERE account=?',t,id);
   return one('SELECT account FROM users WHERE pid=?',row.host)?.account||null;
  },
  circle(pid){
   const n=one('SELECT count(*) AS total,count(done) AS done FROM invites WHERE host=?',pid);
   return {total:n.total,done:n.done,list:n.total?rows(`SELECT u.name,i.done IS NOT NULL AS ok,(SELECT max(l) FROM levels WHERE pid=u.pid) AS hq,(SELECT photo FROM faces WHERE pid=u.pid) AS photo
    FROM invites i JOIN users u ON u.account=i.account WHERE i.host=? AND u.name IS NOT NULL ORDER BY i.done IS NOT NULL,i.at DESC LIMIT 20`,pid).map(f=>({...f,ok:!!f.ok})):[]};
  },
  // Аккаунт удалён: засчитанный друг остаётся у пригласившего только числом, без номера.
  erase({pid,id}){
   exec('DELETE FROM invites WHERE host=? OR account=? AND done IS NULL',pid||'',id||'');
   exec("UPDATE invites SET account='x:'||hex(randomblob(12)) WHERE account=?",id||'');
  },
  sum(){
   const n=one('SELECT count(*) AS total,count(done) AS done FROM invites');
   return {...n,top:rows('SELECT u.name,count(*) AS total,count(i.done) AS done FROM invites i JOIN users u ON u.pid=i.host GROUP BY i.host ORDER BY done DESC,total DESC LIMIT 5')};
  }
 };
}
