import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {CONFIG,migrate,settle,view,act} from '../domain/engine.mjs'
const src=readFileSync('js/command.js','utf8')
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']})
try{
 const p=await browser.newPage()
 for(const spent of [0,15000]){
  const s=migrate(null,Date.now(),false);settle(s,s.t);s.spent=spent
  if(spent)s.tech['troops:speed:0']=10
  const state=view(s)
  await p.setContent('<div data-id="rifle"><input type="range" min="1" max="30" value="1"></div>')
  await p.evaluate(({code,s})=>{
   const tab='hire',page='voenkomat',tr=x=>x,entries=()=>'',duration=String
   const total=eval('('+code+')')
   const row=document.querySelector('div')
   row.oninput=()=>total(row)
   total(row)
  },{code:src.slice(src.indexOf('function total(row)'),src.indexOf('function bunkerLimits(')),s:state})
  assert((await p.locator('.sum').innerText()).endsWith(spent?'20':'25'))
  await p.locator('input').press('End')
  act(s,{op:'hire',k:'voenkomat',id:'rifle',n:30},s.t)
  assert((await p.locator('.sum').innerText()).endsWith(String((s.jobs[0].end-s.t)/1000)))
 }
 const late=migrate(null,Date.now(),true)
 late.demo=false
 for(const site of Object.values(late.sites))site.l=29
 settle(late,late.t)
 const sec=view(late).plans.hq.seconds
 const expected=Math.ceil(CONFIG.hqTime[29]*(CONFIG.pace?.late??1))
 assert.equal(sec,expected)
 const stamp=await p.evaluate(({sec,code})=>{
  const tr=x=>x
  const duration=eval('('+code+')')
  document.body.textContent=duration(sec)
  return document.body.innerText
 },{sec,code:src.slice(src.indexOf('const duration=')+15,src.indexOf('const item=id')).trim().replace(/;$/,'')})
 const hours=Math.floor(expected%86400/3600)
 assert.equal(stamp,Math.floor(expected/86400)+' д'+(hours?' '+hours+' ч':''))
 console.log('OK Chromium recruitment and HQ 30',stamp)
}finally{await browser.close()}
