import {objects,vault,readBack,api} from './storage.mjs';
import {randomBytes,createHash} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
const ids=await objects(),kv=await vault(),daily=process.env.GITHUB_EVENT_NAME==='schedule';
const prefix='storage/kv/namespaces/'+kv+'/values/';
const run='v1-'+process.env.GITHUB_RUN_ID+'-'+process.env.GITHUB_RUN_ATTEMPT;
const manifest={version:1,run,commit:process.env.GITHUB_SHA,started:Date.now(),pages:[]};
async function verify(key,test){
 for(let i=0;i<14;i++){
  const data=await readBack(prefix+key);
  if(data&&test(data))return;
  await wait(5000);
 }
 throw Error('Backup read-back failed');
}
for(let i=0;i<ids.length;i+=25){
 const token=randomBytes(32).toString('hex'),key=run+'-'+i;
 const batch=ids.slice(i,i+25);
 await api(prefix+'queue-'+token+'?expiration_ttl=600',{method:'PUT',body:JSON.stringify({key,ids:batch,until:Date.now()+540000,daily})});
 let digest;
 for(let n=0;n<15;n++){
  const r=await fetch('https://alliance-battle.mi-la.workers.dev/__snapshot',{method:'POST',headers:{'X-Snapshot':token},redirect:'error'});
  if(r.ok){digest=(await r.json()).digest;break}
  if(r.status!==403)throw Error('Backup write failed HTTP '+r.status);
  await wait(5000);
 }
 if(!digest)throw Error('Backup job unavailable');
 await verify(key,text=>{
  if(createHash('sha256').update(text).digest('hex')!==digest)return false;
  const {records}=JSON.parse(text);
  return records.length===batch.length&&records.every(({id,data},i)=>id===batch[i]&&Array.isArray(data.keys)&&data.tables&&Array.isArray(data.schema));
 });
 manifest.pages.push({key,digest});
}
manifest.finished=Date.now();
const text=JSON.stringify(manifest);
await api(prefix+run+'-complete'+(daily?'?expiration_ttl='+31*86400:''),{method:'PUT',body:text});
await verify(run+'-complete',v=>v===text);
console.log('Backup verified '+run+'-complete');
