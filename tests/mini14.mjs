import {chromium} from 'playwright'
import {connectMiniApp} from '../js/mini-app.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--no-sandbox']})
try{
 const p=await browser.newPage({viewport:{width:360,height:740}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.setContent('<main id="ops"><header>AB</header></main>')
 await p.addStyleTag({path:'command.css'})
 const result=await p.evaluate(source=>{
  let clicks=0,back,on=true,visible=false,layer=true,disabled=false
  const events={}
  window.Telegram={WebApp:{safeAreaInset:{top:28},contentSafeAreaInset:{top:46},onEvent:(k,f)=>events[k]=f,
   disableVerticalSwipes(){disabled=true},BackButton:{show(){visible=true},hide(){visible=false},onClick(f){back=f}},
   HapticFeedback:{impactOccurred(){clicks++}}}}
  const pulse=eval('('+source+')')(document.querySelector('main'),()=>layer=false,()=>layer,()=>on)
  const top=()=>document.querySelector('header').getBoundingClientRect().top
  const first=top()
  Telegram.WebApp.contentSafeAreaInset.top=58;events.contentSafeAreaChanged()
  pulse('light');on=false;pulse('light')
  back()
  return {first,next:top(),clicks,layer,visible,disabled}
 },String(connectMiniApp))
 assert(result.first>=74&&result.next>=86&&result.disabled&&result.clicks===1&&!result.layer&&result.visible,JSON.stringify(result))
 assert.deepEqual(errors,[])
 console.log('QA14',result)
}finally{await browser.close()}
