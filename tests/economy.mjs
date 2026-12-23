// Автопроверка экономики. Ломается, если правка цен, склада или наград создаёт тупик или бесполезную вещь.
import assert from 'node:assert/strict';
import {CONFIG as C,migrate,settle,act,view} from '../domain/engine.mjs';
C.SHOWCASE=false;
const T=Date.UTC(2026,0,1),H=3600000,goods=['fuel','energy','food'],problems=[];
const need=(ok,text)=>{if(!ok)problems.push(text)};
const fresh=()=>{const s=migrate(null,T,false);settle(s,T);return s};
// Все здания, которые бывают на базе, на уровне l (не выше штаба).
function at(l){
 const s=fresh();s.sites.hq.l=l;
 for(const o of Object.values(view(s).offers))s.sites[o.k]??={k:o.k,x:0,z:0,r:0,l};
 for(const b of ['voenkomat','factory','hangar','research','hospital','clan','barracks','range','airfield','bunker','intel'])s.sites[b]??={k:b,x:0,z:0,r:0,l};
 for(const p of Object.values(s.sites))p.l=l;
 s.jobs=[];s.queue=[];return s;
}
// 1. Цена следующего уровня помещается в склад и резервуары этого же уровня.
for(let l=1;l<30;l++){
 const v=view(at(l));
 for(const p of Object.values(v.plans))for(const [r,n] of Object.entries(p.price))if(r!=='steel')need(n<=v.caps[r],`цена ${p.k} ${l+1}: ${r} ${n} > ${v.caps[r]}`);
 for(const x of v.tech)if(!x.lock)for(const [r,n] of Object.entries(x.price))if(v.caps[r])need(n<=v.caps[r],`наука ${x.id} на штабе ${l}: ${r} ${n} > ${v.caps[r]}`);
}
// 2. С нуля, без карты, входов и покупок штаб доходит до 30.
{
 const s=fresh();let t=T,steps=0,stuck=0;
 const cell=k=>{for(let x=-24.5;x<25;x+=.5)for(let z=-24.5;z<25;z+=.5)try{const c=structuredClone(s);act(c,{op:'build',k,x,z,r:0},t);return {x,z,r:0}}catch(e){if(!['size','occupied','locked'].includes(e.message))return null}return null};
 while(s.sites.hq.l<30&&steps++<4000&&stuck<400){
  const v=view(s),makers=['pump:0','wind:0','kitchen:0'].map(k=>v.plans[k]||Object.values(v.offers).find(o=>o.k===k)).filter(p=>p&&p.target<=s.sites.hq.l-1);
  const list=[...makers,v.plans.hq,...v.plans.hq.need.flatMap(k=>[v.plans[k]||Object.values(v.offers).find(o=>o.k===k||o.k.startsWith(k+':'))]),v.plans.warehouse,...[...Object.values(v.plans),...Object.values(v.offers)].filter(p=>p.k.startsWith('tank'))].filter(p=>p&&!p.need.length);
  const p=list.find(p=>goods.every(r=>(p.price[r]||0)<=v.caps[r]));
  if(!p){problems.push('тупик на штабе '+s.sites.hq.l);break}
  if(goods.some(r=>s.res[r]<(p.price[r]||0))){t+=6*H;settle(s,t);stuck++;continue}
  const place=s.sites[p.k]?{}:cell(p.k);if(!place){problems.push('нет места '+p.k);break}
  act(s,{op:'build',k:p.k,...place},t);t=Math.max(...s.jobs.map(j=>j.end));settle(s,t);stuck=0;
 }
 need(s.sites.hq.l===30,'без доната дошёл только до штаба '+s.sites.hq.l+' (ожидание '+stuck+')');
}
// 3. Каждый следующий боец чем-то лучше предыдущих: сильнее на место, выгоднее за цену или умеет особое.
{
 const v=view(at(30)),cost=u=>Object.values(u.price).reduce((a,b)=>a+b,0);
 for(const [b,list] of Object.entries(v.catalog)){
  const seen=[];
  for(const u of [...list].sort((x,y)=>x.vk-y.vk)){
   const rivals=seen.filter(x=>!!x.med===!!u.med&&!!x.scout===!!u.scout);
   const better=!rivals.length||u.stats.some((n,i)=>n>0&&(rivals.every(x=>n>x.stats[i])||rivals.every(x=>n/cost(u)>x.stats[i]/cost(x))))||u.scout&&rivals.every(x=>u.scout>x.scout)||u.med&&rivals.every(x=>u.healing>x.healing);
   need(better,`боец ${b}/${u.name} ничем не лучше прежних`);seen.push(u);
  }
 }
}
// 4. Большая пачка выгоднее маленькой за единицу.
const rising=(name,rows)=>rows.slice(1).forEach(([n,p],i)=>need(n/p>rows[i][0]/rows[i][1]*1.001,`${name}: пачка ${n} не выгоднее ${rows[i][0]}`));
rising('жетоны',C.packs.map((n,i)=>[n*(100+C.bonus[i]),n]));
rising('ускорители',C.durations.map((n,i)=>[n,C.fees[i]]));
rising('щиты',C.shield.durations.map((n,i)=>[n,C.shield.fees[i]]));
rising('сталь',C.steel.packs);
for(let l=1;l<=30;l++)for(const [r,list] of Object.entries(view(at(l)).shop.goods))rising(r+' на штабе '+l,list.map(x=>[x.n,x.price]));
// 5. Отмена и перекладывание не создают ресурсы.
{
 const s=at(8);s.sites.warehouse.l=s.sites.tank.l=7;s.t=T;for(const r of goods)s.res[r]=view(s).caps[r];s.res.steel=0;
 const total=()=>goods.map(r=>s.res[r]+s.safe.res[r]+(s.bag[r]||0)),before=total();
 act(s,{op:'build',k:'warehouse'},T);const paid=total();
 act(s,{op:'queue',k:'tank'},T);act(s,{op:'unqueue',uid:s.queue[0].uid},T);assert.deepEqual(total(),paid);
 act(s,{op:'reserve',choice:{res:{fuel:10,energy:10,food:10},army:{}}},T);act(s,{op:'release'},T);
 total().forEach((n,i)=>need(n<=paid[i]&&n<=before[i],'перекладывание создало ресурсы'));
}
// 6. Поход окупает потери: армия в 1,5 раза сильнее охраны, все три ступени.
for(const [tier,l] of [[1,8],[2,18],[3,28]])for(const type of ['fuel','energy','food'])for(let seed=0;seed<4;seed++){
 const s=at(l);s.t=T;s.map=undefined;C.map.demoNeighbors=true;settle(s,T);C.map.demoNeighbors=false;
 const p=s.map.points.find(p=>p.tier===tier&&p.type===type&&p.guard);if(!p)continue;
 const v=view(s),best=v.catalog.voenkomat.filter(u=>u.available&&u.stats[2]).sort((a,b)=>b.stats[0]-a.stats[0])[0],by=Object.fromEntries(v.roster.map(u=>[u.id,u]));
 const guard=Object.entries(p.guard).reduce((a,[id,n])=>a+n*(by[id].stats[1]+C.map.guardAttack*by[id].stats[0]),0);
 const n=Math.ceil(1.5*guard/best.stats[0]);s.army={[best.id]:n};
 for(const r of goods)s.res[r]=0;
 act(s,{op:'march',target:p.id,army:{[best.id]:n}},T);
 for(let t=T;s.marches.length&&t<T+9*24*H;)settle(s,t=Math.min(...s.marches.map(m=>m.end)));
 const lost=n-(s.army[best.id]||0)-(s.wounded[best.id]||0),price=Object.values(best.price).reduce((a,b)=>a+b,0);
 const got=s.reports.reduce((a,r)=>a+(r.delivered||0),0);
 need(got>lost*price,`поход ступень ${tier}, ${type}: привёз ${got}, потери ${lost*price}`);
}
// 7. Награды не сгорают при полном складе.
{
 const s=at(12);s.t=T;for(const r of goods)s.res[r]=view(s).caps[r];
 for(let day=0;day<7;day++){
  settle(s,T+day*24*H);const gift=view(s).dailyGifts[s.streak%7],bag={...s.bag},army={...s.army};
  act(s,{op:'login'},s.t);
  for(const [k,n] of Object.entries(gift))if(k==='squad')need((s.army[n.id]||0)+(s.bag['squad:'+n.id]||0)-(army[n.id]||0)-(bag['squad:'+n.id]||0)===n.n,'отряд входа пропал');
  else need((s.bag[k]||0)-(bag[k]||0)===n,`награда ${k} дня ${day+1} сгорела`);
 }
}
assert.deepEqual([...new Set(problems)].slice(0,40),[]);
console.log('OK: economy — prices fit, no dead end, units, packs, no free goods, marches pay, rewards kept');
