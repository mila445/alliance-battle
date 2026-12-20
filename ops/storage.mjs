import fs from 'node:fs';
const account=fs.readFileSync('wrangler.toml','utf8').match(/^account_id = "(\w+)"/m)[1];
export async function api(path,options={}){
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/'+path,{
  ...options,headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},redirect:'error'});
 const body=await r.json();
 if(!r.ok||!body.success)throw Error('HTTP '+r.status+' Cloudflare '+body.errors?.map(e=>Number(e.code)).join(','));
 return body;
}
export async function pages(path){
 const rows=[];
 for(let page=1;;page++){
  const {result,result_info}=await api(path+'?page='+page);
  rows.push(...result);if(page>=(result_info?.total_pages||1))return rows;
 }
}
export async function objects(){
 const ns=(await pages('workers/durable_objects/namespaces')).filter(n=>n.script==='alliance-battle'&&n.class==='Player');
 if(ns.length!==1)throw Error('Expected one Player namespace');
 let cursor='';const ids=new Set();
 do{
  const {result,result_info}=await api('workers/durable_objects/namespaces/'+ns[0].id+'/objects?limit=1000&cursor='+encodeURIComponent(cursor));
  for(const item of result)ids.add(item.id);
  const after=result_info?.cursor||result_info?.cursors?.after;
  if(after&&cursor===after)throw Error('Repeated cursor');
  cursor=after;
 }while(cursor);
 if(!ids.size)throw Error('Empty inventory');
 return [...ids];
}
const storage='storage/kv/namespaces';
export async function vault(){
 const title='alliance-battle-private-backups';
 const existing=(await pages(storage)).find(n=>n.title===title);
 const id=existing?.id||(await api(storage,{method:'POST',body:JSON.stringify({title})})).result.id;
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid backup namespace');
 return id;
}
export async function readBack(path){
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/'+path,{headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN},redirect:'error'});
 if(!r.ok)return null;
 return r.text();
}
