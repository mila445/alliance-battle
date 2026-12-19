const assert=require('node:assert/strict');
(async()=>{
const {Player}=await import('data:text/javascript;base64,'+Buffer.from(require('fs').readFileSync('server/worker.js','utf8').replace("import { DurableObject } from 'cloudflare:workers';","class DurableObject {}")).toString('base64'));
const p=new Player(),db=new Map();db.put=db.set;p.ctx={storage:db};
const act=async(op,args={})=>(await p.fetch({json:async()=>({op,...args})})).json();
let s=(await act('state')).state;
assert.equal(s.fleet.length,11);assert.equal(s.perHour.food,300);
assert(!(await act('build',{unit:'10474',n:1})).ok);
assert((await act('build',{unit:'10459',n:1})).ok);
assert((await act('hire',{unit:'rifle',n:10})).ok);
assert((await act('upgrade',{b:'factory'})).ok);
assert(!(await act('upgrade',{b:'unknown'})).ok);
assert((await act('state')).state.mitigation>0);
let raw=db.get('s');
const store=async()=>{
 const v=(await act('state')).state;
 return act('reserve',{choice:{res:v.quota.res,army:{...Object.fromEntries(v.units.map(u=>[u.id,0])),10446:0,rifle:Math.min(100,v.quota.army)}}});
};
raw.army.rifle=100;raw.res.food=1000;
for(let i=1;i<=30;i++){
 raw.lv.bunker=i;s=(await store()).state;
 assert.equal(s.safe.army.rifle,Math.min(100,s.limits.army));
 assert.equal(s.safe.res.food,Math.min(1000,s.limits.res));
 assert.equal(s.army.rifle+s.safe.army.rifle,100);
 await act('release');
}
raw.lv.bunker=1;
s=(await store()).state;
assert.deepEqual(s.limits,{res:300,army:5});
assert(!(await act('reserve',{choice:{res:s.safe.res,army:{...s.safe.army,rifle:6}}})).ok);
assert(!(await act('reserve',{choice:{res:{...s.safe.res,food:301},army:s.safe.army}})).ok);
assert.equal(raw.safe.army.rifle,5);
await act('release');
raw.lv.warehouse=30;
for(const r of ['fuel','food','energy'])raw.res[r]=400000;
assert(!(await act('hire',{unit:'rifle',n:1})).ok);
assert((await act('build',{unit:'10459',n:4})).ok);
assert(!(await act('build',{unit:'10459',n:1})).ok);
raw.lv.warehouse=1;raw.lv.bunker=1;
for(const b of Object.keys(raw.lv)){
 for(let i=0;i<(Array.isArray(raw.lv[b])?3:1);i++){
 const before=(await act('state')).state;
 const result=await act('upgrade',{b,i});
 assert(result.ok,b);assert.equal(result.state.lv[b][i]??result.state.lv[b],(before.lv[b][i]??before.lv[b])+1);
 if(before.after[b])assert.equal(result.state.cap,before.after[b]);
 }}
assert((await act('build',{unit:'10459',n:1})).ok);
assert((await act('createClan',{name:'Север'})).ok);
assert(!(await act('createClan',{name:'Второй'})).ok);
assert.equal((await act('state')).state.clan.name,'Север');
db.clear();
await act('state');
assert(!(await act('hire',{unit:'shield',n:1})).ok);
for(let i=0;i<2;i++)assert((await act('upgrade',{b:'voenkomat'})).ok);
assert((await act('hire',{unit:'shield',n:1})).ok);
db.clear();
s=(await act('state')).state;
raw=db.get('s');
for(const [op,list,b] of [['hire',s.units,'voenkomat'],['build',s.fleet,'factory'],['medical',s.medical,'hospital']]){
 for(const u of list){
  for(const r in raw.res)raw.res[r]=400000;
  if(u.vk>1){
    raw.lv[b]=u.vk-1;assert(!(await act(op,{unit:u.id,n:1})).ok);
    assert((await act('upgrade',{b})).ok);
  }
  assert((await act(op,{unit:u.id,n:1})).ok,u.name);
  assert.equal(raw.army[u.id],1);
  raw.army[u.id]=0;
 }
}
db.clear();
await act('state');
raw=db.get('s');
let transitions=0;
for(let level=1;level<30;level++)for(const b in raw.lv){
 const multiple=Array.isArray(raw.lv[b]);
 for(let i=0;i<(multiple?3:1);i++){
  const {state:t}=await act('state');
  for(const k in raw.res)raw.res[k]=t.cap;
  const price=multiple?t.costs[b][i]:t.costs[b];
  const result=await act('upgrade',{b,i});
  assert(result.ok,b+' '+level);
  assert.equal(multiple?raw.lv[b][i]:raw.lv[b],level+1);
  assert.equal(result.state.res[b==='pump'?'food':'fuel'],t.cap-price);
  transitions++;
  if(level===29)assert(!(await act('upgrade',{b,i})).ok);
 }
}
assert.equal(transitions,609);
console.log('OK 609 upgrades, 30 quotas, capacity and clan');
})()
