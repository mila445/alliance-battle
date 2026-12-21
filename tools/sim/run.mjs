import {Worker} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {parseArgs} from 'node:util'
const {values}=parseArgs({options:Object.fromEntries(Object.entries({players:1000,days:180,seed:1,workers:Math.min(8,availableParallelism()),limit:720}).map(([k,v])=>[k,{type:'string',default:String(v)}]))})
const config=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,Number(v)]))
const {players,days,workers,limit}=config
if(!Object.values(config).every(Number.isSafeInteger)||Math.min(players,days,workers)<1||days>limit||workers>32)throw Error('Invalid arguments')
mkdirSync('sim-results',{recursive:true})
const dir=mkdtempSync('sim-results/.run-')
console.log(dir,config)
let next=0,done=0
await Promise.all(Array.from({length:Math.min(players,workers)},()=>new Promise((resolve,reject)=>{
 const w=new Worker(new URL('./player.mjs',import.meta.url),{workerData:{...config,dir}})
 w.on('error',reject)
 function send(){
  if(next<players)w.postMessage(next++)
  else w.terminate().then(resolve)
 }
 w.on('message',msg=>{if(++done%50===0||players<=24)console.log(done,msg);send()})
 send()
})))
if(!process.env.RAW_ONLY){
 const {report}=await import('./report.mjs')
 report(dir,config)
 if(!process.env.KEEP_LOGS)rmSync(dir,{recursive:true})
}
