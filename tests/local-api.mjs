// Старая версия игры (/api) в браузерном тесте работает с настоящим Worker в памяти.
// Рабочий сервер с BOT_TOKEN гостей в /api не пускает, и проверка не должна от него зависеть.
import {register} from 'node:module';
const stub='data:text/javascript,'+encodeURIComponent('export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}');
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(id,context,next){return id==='cloudflare:workers'?{shortCircuit:true,url:${JSON.stringify(stub)}}:next(id,context)}`));
// Браузерный тест проверяет режим показа: все здания открыты, вход гостем.
const {CONFIG}=await import('../domain/engine.mjs');CONFIG.LAUNCH=false;CONFIG.SHOWCASE=process.env.PLAIN!=='1';
const {default:worker,Player}=await import('../server/worker.js');
// LOCAL=1 — проверить и новую версию без сети: нужен Node 22+ с node:sqlite.
const {DatabaseSync}=process.env.LOCAL?await import('node:sqlite'):{};
const players=new Map();
const env={PLAYER:{idFromName:x=>x,get(id){
 if(!players.has(id)){
  const db=new Map();
  const storage={get:async k=>structuredClone(db.get(k)),put:async(k,v)=>{db.set(k,structuredClone(v))},delete:async()=>{},setAlarm(){},deleteAlarm(){},transactionSync:f=>f()};
  if(DatabaseSync){
   const base=new DatabaseSync(':memory:');
   storage.sql={exec(q,...args){if(q.startsWith('CREATE')){base.exec(q);return}const rows=base.prepare(q).all(...args);return {toArray:()=>rows}}};
  }
  players.set(id,new Player({storage,blockConcurrencyWhile:f=>f()},env));
 }
 return {fetch:(url,options)=>players.get(id).fetch(new Request(url,options))};
}}};
export const stores=players;
export async function localApi(page){
 for(const path of process.env.LOCAL?['/api','/v2']:['/api'])await page.route('**'+path,async route=>{
  const request=route.request();
  if(!request.url().includes('workers.dev'))return route.fallback();
  const response=await worker.fetch(new Request('https://game'+path,{method:request.method(),...(request.method()==='POST'?{body:request.postData()}:{})}),env);
  await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
 });
}
// Ответ сервера в памяти для подменённых маршрутов. Рабочий сервер гостей не пускает, проверка его не трогает.
export async function localAnswer(route){
 if(!process.env.LOCAL)return route.fetch();
 const request=route.request(),path=new URL(request.url()).pathname;
 const response=await worker.fetch(new Request('https://game'+path,{method:request.method(),...(request.method()==='POST'?{body:request.postData()}:{})}),env);
 const text=await response.text();
 return {status:response.status,headers:Object.fromEntries(response.headers),json:async()=>JSON.parse(text)};
}
