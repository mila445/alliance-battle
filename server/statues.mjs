// Лимитированные статуэтки: по 150 каждого металла, номер выпадает случайно и не повторяется. Игрок берёт по одной каждого металла.
// Номера раздаёт общий реестр, саму статуэтку хранит база игрока: s.statues={gold:{no,run,paid,x,z}}; нет x — лежит в рюкзаке.
import {spend,vacant} from '../domain/engine.mjs';
// stage меняем только по слову Куна: 'test' — видит и покупает один владелец, номера пробные; 'sale' — продажа для всех;
// 'over' — продажа закончена, купить нельзя, но купленные статуэтки остаются у игроков навсегда. Из 'sale' назад в 'test' не возвращаться.
// until — конец продажи: 10 января 2027 включительно, полночь по Киеву. Дальше сервер сам считает её законченной.
// lent — что выдано владельцу на время бесплатно. Убрать отсюда — статуэтка исчезнет, её номер вернётся в продажу.
export const STATUES={stage:'sale',lent:['bronze'],until:Date.UTC(2027,0,10,22),size:150,price:{gold:300,silver:150,bronze:50}};
const kinds=Object.keys(STATUES.price),stage=()=>STATUES.stage==='sale'&&Date.now()>=STATUES.until?'over':STATUES.stage,run=()=>stage()==='test'?'test':'sale';
// Кому приходит раздел статуэток. От зимнего режима он не зависит.
export const statueSeen=(s,boss)=>boss||stage()==='sale'||stage()==='over'&&Object.keys(s.statues||{}).length>0;
export const statueSchema=`
 CREATE TABLE IF NOT EXISTS statues(run TEXT,kind TEXT,no INTEGER,pid TEXT,at INTEGER,PRIMARY KEY(run,kind,no),UNIQUE(run,kind,pid));`;
const dice=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
// Реестр. Повтор запроса от того же игрока возвращает его прежний номер: оборвалась связь — второй номер не уйдёт.
export function statues(rows,exec,d,t){
 const count=()=>Object.fromEntries(kinds.map(k=>[k,STATUES.size-rows('SELECT count(*) AS n FROM statues WHERE run=? AND kind=?',d.run,k)[0].n]));
 if(d.act==='take'){
  const had=rows('SELECT no FROM statues WHERE run=? AND kind=? AND pid=?',d.run,d.kind,d.pid)[0];
  if(had)return {no:had.no,left:count()};
  const used=new Set(rows('SELECT no FROM statues WHERE run=? AND kind=?',d.run,d.kind).map(r=>r.no)),free=[];
  for(let n=1;n<=STATUES.size;n++)if(!used.has(n))free.push(n);
  if(!free.length)return {error:'soldout',left:count()};
  const no=free[dice(free.length)];exec('INSERT INTO statues VALUES(?,?,?,?,?)',d.run,d.kind,no,d.pid,t);
  return {no,left:count()};
 }
 // Вернуть номер в продажу (только выданный на время).
 if(d.act==='drop')exec('DELETE FROM statues WHERE run=? AND kind=? AND pid=?',d.run,d.kind,d.pid);
 return {left:count()};
}
// Действие игрока. ask — запрос в реестр. Возвращает остатки или бросает короткий код ошибки.
export async function statueAct(s,a,boss,ask,now){
 if(!statueSeen(s,boss))throw Error('locked');
 const {act,id:kind}=a;
 if(act==='look')return (await ask({act:'left',run:run()})).left;
 if(!Object.hasOwn(STATUES.price,kind))throw Error('invalid');
 const own=s.statues?.[kind],price=STATUES.price[kind];
 if(act==='buy'){
  if(own)throw Error('owned');
  if(stage()==='over')throw Error('ended');
  if(s.tokens<price)throw Error('tokens');
  const r=await ask({act:'take',run:run(),kind,pid:s.pid});
  if(r.error)throw Error(r.error);
  spend(s,price);(s.statues??={})[kind]={no:r.no,run:run(),paid:price,t:now};
  return r.left;
 }
 if(!own)throw Error('locked');
 if(act==='stow'){delete own.x;delete own.z;return}
 if(act==='put'){
  const {x,z}=a;
  if(!vacant(s,x,z)||kinds.some(k=>k!==kind&&s.statues[k]?.x===x&&s.statues[k].z===z))throw Error('occupied');
  own.x=x;own.z=z;return;
 }
 throw Error('invalid');
}
// После любого действия: на клетке выросло здание — статуэтка уходит в рюкзак. Открылась продажа — пробные снимаются, жетоны назад.
export function statueTidy(s){
 for(const [k,p] of Object.entries(s.statues||{})){
  if(stage()!=='test'&&p.run==='test'){s.tokens+=p.paid;s.spent=Math.max(0,s.spent-p.paid);delete s.statues[k];continue}
  if(p.x!=null&&!vacant(s,p.x,p.z)){delete p.x;delete p.z}
 }
}
// Статуэтка на время для владельца: номер настоящий, жетоны не берём. Реестр не ответил — попробуем при следующем входе.
export async function statueLend(s,boss,ask,now){
 if(!boss||stage()==='test')return;
 for(const k of kinds){
  const p=s.statues?.[k],give=STATUES.lent.includes(k);
  try{
   if(give&&!p){
    const r=await ask({act:'take',run:'sale',kind:k,pid:s.pid});if(r.error)continue;
    const list=[];for(let x=-4.5;x<5;x++)for(let z=-4.5;z<5;z++)if(vacant(s,x,z)&&!kinds.some(q=>s.statues?.[q]?.x===x&&s.statues[q].z===z))list.push([x,z]);
    const hq=s.sites.hq,far=([x,z])=>Math.abs(Math.hypot(x-hq.x,z-hq.z)-2.2),at=list.sort((a,b)=>far(a)-far(b))[0];
    (s.statues??={})[k]={no:r.no,run:'sale',lent:true,paid:0,t:now,...(at?{x:at[0],z:at[1]}:{})};
   }else if(!give&&p?.lent){await ask({act:'drop',run:'sale',kind:k,pid:s.pid});delete s.statues[k]}
  }catch{/* повторим */}
 }
}
export const statueView=(s,left)=>({price:STATUES.price,size:STATUES.size,until:STATUES.until,...(stage()==='test'?{test:true}:stage()==='over'?{over:true}:{}),...(left?{left}:{}),mine:Object.fromEntries(Object.entries(s.statues||{}).map(([k,{no,x,z}])=>[k,x==null?{no}:{no,x,z}]))});
// Что видят гости базы. До начала продажи — ничего.
export const statueGuest=s=>stage()!=='test'?Object.entries(s.statues||{}).filter(([,p])=>p.x!=null).map(([kind,{no,x,z}])=>({kind,no,x,z})):null;
