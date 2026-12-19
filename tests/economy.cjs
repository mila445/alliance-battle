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
assert(!(await act('upgrade',{b:'intel'})).ok);
assert((await act('state')).state.mitigation>0);
let raw=db.get('s');raw.army.rifle=100;raw.res.food=1000;
for(let i=1;i<=30;i++){
 raw.lv.bunker=i; s=(await act('store')).state;
 assert.equal(s.safe.army.rifle,Math.floor(s.limits.army));
 assert.equal(s.safe.res.food,Math.floor(1000*s.limits.res/100));
 assert.equal(s.army.rifle+s.safe.army.rifle,100);
 await act('release');assert.equal(raw.army.rifle,100);
}
raw.t-=24*3600000;
s=(await act('state')).state;
assert.equal(s.res.food,s.cap);
s=(await act('store')).state;
raw.t-=24*3600000;
s=(await act('state')).state;
assert.equal(s.res.food+s.safe.res.food,s.cap);
assert.deepEqual(s.limits,{res:45,army:35});console.log('OK',s.power);
})()
