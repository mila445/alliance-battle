// Локальная игра: статика + настоящий Worker в памяти. PORT=8080 SHOW=1|0 ROOT=путь
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';import {registerHooks} from 'node:module';
const ROOT=process.env.ROOT||'/home/claude/ab',PORT=+process.env.PORT||8080;
registerHooks({resolve(id,ctx,next){if(id==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}'};return next(id,ctx)}});
const E=await import(ROOT+'/domain/engine.mjs');E.CONFIG.LAUNCH=false;E.CONFIG.SHOWCASE=process.env.SHOW!=='0';E.CONFIG.rps=50;E.CONFIG.perMinute=1e9;
if(process.env.STAT!=='0')(await import(ROOT+'/server/statues.mjs')).STATUES.stage='sale';
const {default:worker,Player}=await import(ROOT+'/server/worker.js');
const objects=new Map();
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!objects.has(id)){const db=new Map(),sq=new DatabaseSync(':memory:');
  const storage={setAlarm(){},deleteAlarm(){},getAlarm(){},deleteAll(){db.clear()},list:async()=>db,delete:k=>[].concat(k).forEach(x=>db.delete(x)),get:k=>structuredClone(db.get(k)),put:(k,v)=>{db.set(k,structuredClone(v))},transactionSync:f=>f(),
   sql:{exec(q,...a){if(q.startsWith('CREATE')){sq.exec(q);return}const r=sq.prepare(q).all(...a);return{toArray:()=>r}}}};
  let chain=Promise.resolve();
  objects.set(id,new Player({storage,blockConcurrencyWhile:f=>{const r=chain.then(f);chain=r.catch(()=>{});return r}},env))}
 const p=objects.get(id);return {fetch:(u,o)=>p.fetch(new Request(u,o))}}}};
const M={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.ogg':'audio/ogg','.json':'application/json'};
http.createServer(async(q,r)=>{
 const u=new URL(q.url,'http://x');
 if(['/v2','/api','/telegram'].includes(u.pathname)){let b='';for await(const c of q)b+=c;
  const res=await worker.fetch(new Request('https://game'+u.pathname,{method:q.method,headers:{'content-type':'application/json'},...(q.method==='POST'?{body:b}:{})}),env).catch(e=>{console.error(e);return new Response('{}',{status:500})});
  r.writeHead(res.status,Object.fromEntries(res.headers));r.end(await res.text());return}
 // правка сохранения для снимков: POST /dev {guest,code}
 if(u.pathname==='/dev'){let b='';for await(const c of q)b+=c;const {guest,code}=JSON.parse(b);const o=objects.get('g:'+guest);const st=o.ctx.storage;const k=['live1','show2','base2'].find(k=>st.get(k));const s=st.get(k);let out=await new Function('s','objects','E','return (async()=>{'+code+'})()')(s,objects,E);st.put(k,s);r.end(JSON.stringify(out??null));return}
 let f=path.join(ROOT,u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname));
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
 r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream','cache-control':'max-age=600','last-modified':new Date(fs.statSync(ROOT+'/index.html').mtimeMs).toUTCString()});fs.createReadStream(f).pipe(r)
}).listen(PORT,()=>console.log('up',PORT));
