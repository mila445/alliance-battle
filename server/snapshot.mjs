// Only reachable on a private DO stub. No snapshot payload reaches the public response.
export async function snapshot(db){
 const keys=[...await db.list()];
 const tables={};
 const sql=db.sql;
 const schema=sql.exec("SELECT name,sql FROM sqlite_schema WHERE type IN ('table','index') AND name NOT GLOB '_cf_*' AND name NOT GLOB 'sqlite_*' AND sql IS NOT NULL ORDER BY type DESC,name").toArray();
 for(const {name} of sql.exec("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT GLOB '_cf_*' AND name NOT GLOB 'sqlite_*'").toArray()){
  if(!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name))throw Error('Unsupported table');
  tables[name]=sql.exec('SELECT * FROM "'+name+'"').toArray();
 }
 return {keys,schema,tables,alarm:await db.getAlarm()};
}
export async function savePage(req,env){
 const token=req.headers.get('X-Snapshot');
 if(!env.SNAPSHOTS||req.method!=='POST'||!/^[a-f0-9]{64}$/.test(token||''))return new Response(null,{status:403});
 const job=await env.SNAPSHOTS.get('queue-'+token,'json');
 if(!job||job.until<Date.now()||job.ids.length>25)return new Response(null,{status:403});
 const records=[];
 for(const id of job.ids){
  const stub=env.PLAYER.get(env.PLAYER.idFromString(id));
  const res=await stub.fetch('https://internal/snapshot',{method:'POST'});
  if(!res.ok)throw Error('Snapshot failed');
  records.push({id,data:await res.json()});
 }
 const text=JSON.stringify({format:1,records});
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 await env.SNAPSHOTS.put(job.key,text,job.daily?{expirationTtl:32*86400}:undefined);
 return Response.json({digest:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')});
}
