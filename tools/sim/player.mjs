import {parentPort,workerData} from 'node:worker_threads'
import {writeFileSync} from 'node:fs'
import {CONFIG as C,migrate,act,settle,view,fits,assisted,help,defend,resistance,basePower} from '../../domain/engine.mjs'
import {createRegion} from '../../domain/region.mjs'

// Each worker has its own engine module instance.
C.SHOWCASE=false
const H=3600000,D=24*H,T=Date.UTC(2026,0,1), {days,seed,dir,limit}=workerData
const sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0)
function rng(x){
 return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}
}
const cells=new Map()
function locate(s,k,radius){
 const key=Object.keys(s.sites).join()+'|'+k+radius
 if(cells.has(key)&&fits(s,cells.get(key)))return cells.get(key)
 for(let x=-radius+.5;x<radius;x++)for(let z=-radius+.5;z<radius;z++){
  const p={k,x,z,r:0}
  if(fits(s,p)){cells.set(key,p);return p}
 }
 throw Error('grid '+k)
}
function player(id){
 const type=id%8,active=[2,4,5,6,7].includes(type),pay=type===4,strict=type===5?2:1
 const key=Math.imul(seed,2654435761)+Math.imul(id>>3,2246822519)
 const random=rng(key),social=rng(key+11),attack=rng(key+12)
 Math.random=rng(key+21)
 const s=migrate(null,T,false)
 s.map=createRegion(C.map,1,(key>>>0)||1)
 settle(s,T)
 let v=view(s),day=1,changed=false,wall='',since=0,lastVisit=0,lastHit=-100,missed=0
 let armyBudget=500,scienceBudget=0,debt=0,reason='offline',hireReason='offline',lastEvent=T,nextRaid=4,labSince=0
 const readyArmy=()=>sum(s.army)+s.marches.reduce((n,m)=>n+sum(m.army),0)
 const recovering=[],recovery=[]
 const dailyHQ=[],a={},journal=[],snap={},times={},add=(k,n=1)=>a[k]=(a[k]||0)+n
 const baseTime=Object.fromEntries(v.catalog.voenkomat.map(u=>[u.id,u.seconds]))
 const hq=()=>s.sites.hq.l,job=k=>s.jobs.find(j=>j.k===k||j.next?.k===k)
 const bag=()=>{for(const k in s.bag)if(s.bag[k]!==old[k]){
  const d=s.bag[k]-(old[k]||0);add((d>0?'got.':'used.')+k,Math.abs(d));old[k]=s.bag[k]
 }}
 const old={};bag()
 const refresh=()=>{v=view(s);changed=false}
 const fault=k=>{if(!today.has(k)){today.add(k);journal.push([day,k])}}
 let today=new Set()
 function finish(j){
  if(j.op==='build'||j.op==='study'){
   changed=true;lastEvent=s.t
   if(j.k==='hq')times[hq()]=(s.t-T)/D
  }else if(j.op==='hire'){add('hired',j.n);lastEvent=s.t}
  else if(j.op==='heal')add('healed',j.n)
 }
 function loss(r){
  const n=sum(r.losses),dead=n-(r.saved||0)
  add('dead',dead);add('wounds',r.saved||0);debt+=dead
 }
 function advance(t){
  while(s.t<t){
   if(changed)refresh()
   const u=s.t,end=Math.min(t,s.builderUntil>u?s.builderUntil:Infinity,...s.jobs.map(j=>j.end))
   const dt=(end-u)/H,building=s.jobs.filter(j=>j.op==='build').length
   const free=Math.max(0,v.builders-building)
   add('slots',dt*Math.max(v.builders,building));add('idle',dt*free)
   if(free)add('builder.'+reason,dt*free)
   if(s.claims.clan){add('postSlots',dt*Math.max(v.builders,building));add('postIdle',dt*free)}
   const q=job('voenkomat')
   if(!q||q.op!=='hire'){add('hireIdle',dt);add('hire.'+(q?'upgrade':hireReason),dt)}
   if(s.sites.research?.l){
    add('labTime',dt)
    const j=job('research')
    if(j?.op!=='study'){
     add('labIdle',dt)
     const lock=j?'upgrade':v.tech.some(x=>!x.lock)?'budget':'lock'
     add('lab.'+lock,dt)
    }
   }
   armyBudget=Math.min(30000,armyBudget+v.income.food*dt*.13)
   scienceBudget=Math.min(100000,scienceBudget+v.income.energy*dt*.06)
   const before={...s.res},tokens=s.tokens,prev=s.reports.at(-1),done=s.jobs.filter(j=>j.end===end)
   settle(s,end)
   const delivery={}
   if(prev!==s.reports.at(-1))for(let i=s.reports.length-1;i>=0&&s.reports[i]!==prev;i--){
    const r=s.reports[i];lastEvent=end
    if(r.losses)loss(r)
    if(r.win)add('wins')
    if(r.delivered)delivery[r.type]=(delivery[r.type]||0)+r.delivered
   }
   add('earn.tokens',s.tokens-tokens)
   for(const r of [...C.goods,'steel']){
    const potential=(v.income[r]||0)*dt,gain=s.res[r]-before[r],lost=Math.max(0,potential-gain+(delivery[r]||0))
    add('earn.'+r,gain);add('potential',potential);add('lost',lost);add('lost.'+r,lost)
    if(lost>1e-5)add('caps.'+r)
   }
   for(const j of done)finish(j)
   if(recovering.length&&done.some(j=>['hire','heal'].includes(j.op))){
    for(let i=recovering.length-1;i>=0;i--)if(readyArmy()>=recovering[i].size){
     const [r]=recovering.splice(i,1)
     recovery.push((end-r.t)/H)
    }
   }
   if(done.length){bag();if(done.some(j=>j.op==='build'))reason='offline';if(done.some(j=>j.k==='voenkomat'))hireReason='offline'}
   if(end===s.builderUntil)changed=true
   if(changed)refresh()
  }
 }
 function doIt(op,p={}){
  const before={...s.res},tokens=s.tokens,j=op==='boost'&&s.jobs.find(x=>x.uid===p.uid)
  act(s,{op,...p},s.t)
  for(const r of [...C.goods,'steel','tokens']){
   const delta=r==='tokens'?s.tokens-tokens:s.res[r]-before[r]
   if(delta>0)add('earn.'+r,delta)
   if(delta<0){
    add('spent.'+r,-delta);add((op==='buy'?'shop.'+p.id:op)+'.'+r,-delta)
    if(op==='heal'||op==='hire'&&debt)add('restore.'+r,-delta*(op==='heal'?1:Math.min(debt,p.n)/p.n))
   }
  }
  if(op==='hire')debt=Math.max(0,debt-p.n)
  if(j&&!s.jobs.includes(j))finish(j)
  bag()
  if(op==='buy'&&C.vip.some(n=>n>s.spent-(tokens-s.tokens)&&n<=s.spent)||p.id==='builder'||changed)refresh()
  if(v.vip===10&&!times.vip10)times.vip10=(s.t-T)/D
 }
 function rewards(){
  if(s.lastDay!==s.day)doIt('login')
  if(!s.claims.clan&&s.progress.pump2){
   for(;;){
    const x=view(s).steps.find(x=>x.i!=null&&x.done)
    if(!x)break
    doIt('claim',{id:x.id})
   }
  }
  while((s.goal||1)<hq())doIt('claim',{id:'hq'+((s.goal||1)+1)})
  for(const k of s.daily.tasks)if(s.daily.count[k]>=C.daily[k]&&!s.daily.claimed.includes(k))doIt('claim',{id:'daily:'+k})
  for(const id of ['tokens','steel','builder'])if(s.bag[id]&&(id!=='builder'||v.builders===1))doIt('open',{id,n:s.bag[id]})
 }
 const funds=(p,n=1)=>Object.entries(p).every(([r,c])=>s.res[r]>=n*c)
 function supply(price){
  const delay=([id,c])=>(c-s.res[id]-(s.bag[id]||0))/(v.income[id]||1)
  const needs=Object.entries(price)
  if(pay)needs.sort((a,b)=>delay(b)-delay(a))
  for(const [id,c] of needs){
   if(s.res[id]>=c)continue
   if(pay&&c<=v.caps[id]){
    const deficit=c-s.res[id]-(s.bag[id]||0)
    const packs=v.shop.goods[id].filter(p=>p.price<=s.tokens)
    const size=packs.findIndex(p=>p.n>=deficit)
    if(deficit>0&&packs.length)doIt('buy',{id,size:size<0?packs.length-1:size})
   }
   const n=Math.min(s.bag[id]||0,Math.ceil(c-s.res[id]),(v.caps[id]||Infinity)-Math.ceil(s.res[id]))
   if(n>0)doIt('open',{id,n})
  }
  return funds(price)
 }
 function choice(){
  const plans=v.plans,offer=k=>plans[k]||Object.values(v.offers).find(o=>o.k===k)
  const ready=x=>x&&!x.need.length&&!job(x.k)
  const candidates=[]
  const addPlan=(k,l=hq())=>{const x=offer(k);if(ready(x)&&x.target<=l)candidates.push(x)}
  for(const k of ['pump:1','wind:1','kitchen:1','pump:2','wind:2','kitchen:2'])addPlan(k,1)
  addPlan('kitchen:0',2)
  addPlan('clan',1)
  addPlan('hospital',1)
  for(const k of ['pump:0','wind:0','kitchen:0'])addPlan(k,Math.min(15,Math.max(2,hq()-2)))
  if(hq()<30){
   addPlan('hq',30)
   for(const k of plans.hq.need)addPlan(k)
  }
  for(const k of C.hqNeeds[hq()+1]||[])addPlan(k)
  for(const k of ['pump:0','wind:0','kitchen:0'])addPlan(k,Math.min(15,hq()))
  for(const k of ['barracks','voenkomat','hospital'])addPlan(k,Math.min(10,hq()))
  if(hq()===30)for(const k of ['warehouse','hospital','barracks','voenkomat','research','clan','factory','hangar','bunker','intel'].sort((a,b)=>(s.sites[a]?.l||0)-(s.sites[b]?.l||0)))addPlan(k,30)
  for(const x of candidates){
   if(x.price.fuel>v.caps.fuel){
    const tank=[...Object.values(plans),v.offers.tank].filter(y=>ready(y)&&y.k.startsWith('tank')&&y.price.fuel<=v.caps.fuel).sort((a,b)=>a.seconds/(a.after[0]-(a.effect[0]||0))-b.seconds/(b.after[0]-(b.effect[0]||0)))[0]
    if(tank)return tank
    continue
   }
   if(x.price.food>v.caps.food||x.price.energy>v.caps.energy){
    if(ready(plans.warehouse))return plans.warehouse
    continue
   }
   return x
  }
 }
 function accelerate(j,gap){
  for(let i=0;i<12&&j&&s.jobs.includes(j);i++){
   const sec=(j.end-s.t)/1000
   let id=Object.keys(s.bag).filter(k=>s.bag[k]&&/^(any|build):/.test(k)&&+k.split(':')[1]<=Math.max(60,sec*1.2)).sort((a,b)=>+b.split(':')[1]-a.split(':')[1])[0]
   if(!id&&(active||type===3)&&sec>45){
    const idx=C.durations.findLastIndex((d,i)=>d<=sec*1.13&&C.fees[i]<=s.tokens&&(d>=sec*.07||sec>gap))
    if(idx>=0){id='build:'+C.durations[idx];doIt('buy',{id})}
   }
   if(!id)break
   doIt('boost',{id,uid:j.uid})
  }
 }
 function build(gap){
  for(let i=0;i<20;i++){
   const live=s.jobs.filter(j=>j.op==='build').sort((a,b)=>a.end-b.end)
   const parent=live.length>=v.builders?live.find(j=>!j.next):null
   if(live.length>=v.builders&&!parent)break
   const x=choice()
   if(!x){reason='requirements';break}
   if(!supply(x.price)){
    if(wall!==x.k){wall=x.k;since=s.t}
    if(s.t-since>=24*H/strict)fault('wall')
    reason='funds';add('short.'+x.k);break
   }
   wall=''
   doIt('build',{...(s.sites[x.k]?{k:x.k}:locate(s,x.k,v.radius)),after:parent?.uid})
   if(x.target===1)refresh()
   if(parent){add('queued');continue}
   const j=job(x.k)
   if(s.clan){
    doIt('requestHelp',{uid:j.uid});const n=2+Math.floor(social()*7)
    for(let i=0;i<n&&s.jobs.includes(j);i++){
     help(s,j.uid,'peer'+i,s.t)
     if(!s.jobs.includes(j)){finish(j);bag();refresh()}
    }
   }
   accelerate(pay?s.jobs.filter(q=>q.op==='build').sort((a,b)=>b.end-a.end)[0]:j,gap)
  }
 }
 function support(){
  const room=v.space.troops.max-sum(s.army)-sum(s.wounded)-s.marches.reduce((n,m)=>n+sum(m.army),0)-s.jobs.reduce((n,j)=>n+(j.op==='hire'?j.n:0),0)
  const low=armyBudget<400
  if(!job('voenkomat')){
   hireReason=room<=0?'full':low?'budget':'target'
   if(room>0&&(!low||!s.progress.rifles)){
    const units=v.catalog.voenkomat.filter(x=>x.available)
    const u=!s.progress.rifles?units[0]:units.find(x=>x.med&&s.sites.hospital?.l&&(s.army[x.id]||0)<10)||units.filter(x=>!x.med).at(-1)
    const n=Math.min(Math.floor(armyBudget/u.price.food),room,u.batch,u.med?5:20,...Object.entries(u.price).filter(([,c])=>c).map(([k,c])=>Math.floor(s.res[k]/(c* (s.progress.rifles?5:1)))))
    if(n>0){armyBudget-=n*u.price.food;doIt('hire',{k:'voenkomat',id:u.id,n});if(v.vip>=Math.ceil(2/strict)&&Math.ceil(u.baseSeconds*u.batch*100/u.percent)===baseTime[u.id]*u.batch)fault('bonus')}
    else hireReason='budget'
   }
  }
  if(!job('hospital')&&s.sites.hospital?.l){
   const id=Object.keys(s.wounded).find(k=>s.wounded[k])
   if(id){
    const n=Math.min(s.wounded[id],Math.floor(s.res.food/v.healing[id].price.food))
    if(n)doIt('heal',{k:'hospital',id,n})
   }
  }
  if(s.sites.research?.l&&!job('research')){
   const x=v.tech.find(x=>!x.lock&&funds(x.price))
   if(x&&x.price.energy<=scienceBudget){scienceBudget-=x.price.energy;doIt('study',{k:'research',id:x.id});labSince=0}
   else if(!v.tech.some(x=>!x.lock)&&v.tech.some(x=>x.lock==='previous'&&funds(x.price))){
    labSince||=s.t
    if(s.t-labSince>=12*H/strict)fault('lab')
   }else labSince=0
  }else labSince=0
 }
 function raid(){
  const stock=sum(s.res),army=sum(s.army),size=readyArmy()
  const r=defend(s,{from:'npc',name:'NPC',uid:day,tech:{},army:{rifle:Math.max(100,Math.ceil(1.5*resistance(s)/v.estimate.units.rifle[0]))},might:basePower(s)*1.3},s.t)
  if(!r.win)return
  if(day<=days&&sum(r.defenderLosses))recovering.push({size,t:s.t})
  lastEvent=s.t;add('raids');loss({losses:r.defenderLosses,saved:r.saved})
  for(const [k,n] of Object.entries(r.loot))add('loot.'+k,n)
  if(Math.max(sum(r.loot)/(stock||1),sum(r.defenderLosses)/(army||1))>=.2/strict){
   fault(day-lastHit<=3?'again':'raid');lastHit=day
  }
 }
 function trip(){
  const army=Object.fromEntries(Object.entries(s.army).filter(([,n])=>n>0))
  const fighter=Object.keys(army).filter(k=>k!=='10446').sort((a,b)=>army[b]-army[a])[0]
  if(!fighter)return
  // Use a patrol until the main force is ready.
  if(sum(army)<[0,95,220,480][s.map.me.tier]){
   const n=Math.min(6,army[fighter])
   for(const k of Object.keys(army))delete army[k]
   army[fighter]=n
   add('patrols')
  }
  const pts=s.map.points.filter(p=>p.tier===s.map.me.tier&&!s.marches.some(m=>m.to===p.id))
  const dist=p=>Math.hypot(p.x-s.map.me.x,p.y-s.map.me.y)
  const p=pts.sort((a,b)=>dist(a)-dist(b))[0]
  if(p){doIt('march',{army,target:p.id});add('trips')}
 }
 function snapshot(){
  if(changed)refresh()
  const pct=(x,y)=>100*(a[x]||0)/(a[y]||1)
  const out={...a,hq:hq(),vip:v.vip,tech:sum(s.tech),idlePct:pct('idle','slots'),postPct:pct('postIdle','postSlots'),hirePct:100*a.hireIdle/(24*day),labPct:pct('labIdle','labTime'),lostPct:pct('lost','potential'),tokens:s.tokens,army:sum(s.army),builderCount:v.builders}
  for(const [k,n] of Object.entries(s.bag))out['bag.'+k]=n
  for(const [k,n] of Object.entries(s.res)){
   out['stock.'+k]=n
   if(Math.abs(C.initial*(k!=='steel')+a['earn.'+k]-(a['spent.'+k]||0)-(a['loot.'+k]||0)-n)>.001)throw Error('balance '+k)
  }
  if(s.tokens!==a['earn.tokens']+(a.paid||0)-s.spent)throw Error('tokens')
  for(const x of v.tech)if(x.lock)out['locked.'+x.lock]=(out['locked.'+x.lock]||0)+1
  if(!Object.values(out).every(Number.isFinite))throw Error('not finite')
  snap[day]=out
 }
 for(;day<=limit;day++){
  const start=T+(day-1)*D
  today=new Set()
  const skip=type===6&&day>3&&day!==14&&(day>=7||random()<(day-3)*.25)
  const visits=skip?0:type===0?2:active?6+Math.floor(random()*3):4
  const lost=a.lost||0,possible=a.potential||0
  if(type===7&&day===nextRaid){
   advance(start+4*H);raid();nextRaid+=1+Math.floor(attack()*2)
  }
  const credit=pay&&(day<=29?(day-1)%7===0:(day-29)%14===0)?3000:type===3&&day===1?500:0
  s.tokens+=credit;add('paid',credit)
  const schedule=Array.from({length:visits},(_,i)=>start+Math.round((5+14*i/(visits-1)+random()*.5)*H))
  let trips=type===0?0:active?2:1
  for(const [index,t] of schedule.entries()){
   advance(t);add('visits')
   if(type===6&&day===14&&!index){a.returnHQ=hq();a.returnLost=a.lost-(a.lastLost||0);a.returnGap=(t-lastVisit)/H}
   lastVisit=t
   if(active&&s.sites.clan?.l){s.clan={id:'sim'};assisted(s)}
   doIt('collect')
   const gap=((schedule[index+1]||start+29*H)-t)/1000
   const end=t+6*60000
   for(;;){
    rewards()
    if(pay&&s.tokens>=70)accelerate(s.jobs.filter(j=>j.op==='build').sort((a,b)=>b.end-a.end)[0],gap)
    build(gap)
    support()
    const next=Math.min(...s.jobs.map(j=>j.end))
    if(next>end)break
    advance(next)
   }
   if(!s.marches.length&&s.shield<=s.t&&index===visits-1&&type!==7){
    const id=Object.keys(s.bag).find(k=>k.startsWith('shield:')&&s.bag[k])
    if(id)doIt('shield',{id})
   }

   if(pay&&day%14===1&&!s.marches.length&&s.shield<s.t&&s.tokens>=60){
    if(!s.bag['shield:3600'])doIt('buy',{id:'shield:3600'})
    doIt('shield',{id:'shield:3600'})
   }
   if(trips&&(trips===2||!active||index>=Math.floor(visits/2))){
    const before=a.trips||0
    trip()
    if(a.trips>before)trips--
   }
   if(hq()<10&&s.jobs.some(j=>['hire','build'].includes(j.op)&&(j.end-s.t)/1000>gap/strict))fault('long')
   if(job('voenkomat')?.op==='hire'&&s.jobs.filter(j=>j.op==='build').length>=v.builders&&s.tokens<2&&Math.min(...s.jobs.map(j=>j.end))-s.t>H/strict)fault('nothing')
   if(index===visits-1){
    rewards()
    if(s.daily.tasks.includes('assist')&&!s.clan||s.daily.tasks.includes('study')&&!(s.sites.research?.l>=C.tech.labs[0]))fault('task')
    if(Object.entries(s.bag).some(([k,n])=>k.startsWith('shield:')&&n>=4/strict)&&s.marches.length)fault('bag')
    if(s.t-lastEvent>=D/strict)fault('bored')
   }
  }
  advance(start+D)
  if(day<=days)dailyHQ.push(hq())
  if(visits&&type===6)a.lastLost=a.lost
  if(visits)add('planned',type===0?0:active?2:1)
  if(a.lost-lost>0.001)add("overflowDays")
  if(visits&&a.lost-lost>Math.max(1,(a.potential-possible)*.25/strict))fault('cap')
  if([1,3,7,14,30,60,90,120,150,180,days].includes(day)&&day<=days)snapshot()
  if(day===days){a.recoveryPending=recovering.length;recovering.length=0}
  if(day>=days&&(hq()===30||type===6&&day>=14&&!s.jobs.length))break
 }
 return {id,times,snap,journal,dailyHQ,recovery,pending:a.recoveryPending,stop:Math.min(day,limit),final:hq(),next:choice()?.k}
}
parentPort.on('message',id=>{
 const data=player(id)
 writeFileSync(dir+'/'+id+'.json',JSON.stringify(data))
 parentPort.postMessage([id,data.final,data.times[30],data.next])
})
