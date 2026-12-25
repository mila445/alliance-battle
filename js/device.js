// Умный «Авто»: догадка по телефону, потом живой замер на базе. Уровни: 0 — экономная, 1 — средняя, 2 — высокая.
export const levels=['low','medium','high'];
// Видеочип говорит о телефоне больше, чем число ядер. null — незнакомый.
export function gpuLevel(name='',ua=''){
 const g=String(name);let m;
 if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(g))return 0;
 if(m=/adreno.*?(\d{3})/i.exec(g)){const n=+m[1];return n>=800||n>=725?2:n>=700?1:n>=640&&n!==642&&n!==644&&n!==643?2:n>=616?1:n===540?1:0}
 if(/immortalis/i.test(g))return 2;
 if(m=/mali-g(\d+)/i.exec(g)){const n=+m[1];return n>=700?2:n>=600?1:n===77||n===78?2:n===57||n===68||n===72||n===76?1:0}
 if(/mali/i.test(g))return 0;
 if(m=/xclipse\D*(\d+)/i.exec(g))return +m[1]>=900?2:1;
 if(/powervr/i.test(g))return /d-series|dxt/i.test(g)?1:0;
 if(/apple/i.test(g)){
  // iPhone прячет модель. Новая iOS ставится только на быстрые телефоны.
  m=/(?:iPhone )?OS (\d+)[_.]\d/.exec(/iPhone|iPad|iPod/.test(ua)?ua:'');
  return !m?2:+m[1]>=17?2:+m[1]>=16?1:0;
 }
 if(/nvidia|geforce|radeon|amd/i.test(g))return 2;
 if(/intel/i.test(g))return 1;
 return null;
}
// Telegram для Android сам пишет класс телефона в конце строки браузера: …; SDK 34; HIGH).
export const telegramClass=ua=>/Telegram-Android\/[^(]*\([^)]*;\s*(LOW|AVERAGE|HIGH)\s*\)/i.exec(ua||'')?.[1].toUpperCase()||null;
export function guess({ua='',gpu='',memory,cores}={}){
 const known=gpuLevel(gpu,ua),cls=telegramClass(ua),ios=/iPhone|iPad|iPod/.test(ua);
 let level=known??(cls?{LOW:0,AVERAGE:1,HIGH:2}[cls]:ios?1:memory<=3||cores<=4?0:memory>=8&&cores>=8?2:1);
 if(cls==='LOW')level=Math.min(level,known===2?1:0);
 if(memory&&memory<=2)level=0;else if(memory&&memory<=3)level=Math.min(level,1);
 return level;
}
export const RULE={window:3,downFps:27,awful:17,late:.2,upFps:50,upLate:.03,upWindows:3,retryMs:7*864e5,strongRetryMs:864e5,changes:4};
// Судья: получает плавность за каждые три секунды и решает, менять ли уровень.
// Ровные 30 кадров не наказываем: так работает режим энергосбережения iPhone.
// strong — заведомо быстрый телефон: заминка (показ экрана, звонок, нагрев) не опускает его до экономной, и высокую он пробует уже через сутки.
export function judge(start,bad={},now=Date.now(),strong=false){
 const s={level:start,bad:{...bad},slow:0,good:0,left:RULE.changes};
 for(const k in s.bad)if(!(now-s.bad[k]<(strong?RULE.strongRetryMs:RULE.retryMs)))delete s.bad[k];
 return {state:s,window(fps,late,at=Date.now()){
  if(!s.left)return false;
  const poor=fps<RULE.downFps||late>RULE.late;
  s.slow=poor?s.slow+(fps<RULE.awful?2:1):0;s.good=!poor&&fps>=RULE.upFps&&late<=RULE.upLate?s.good+1:0;
  if(s.slow>=2&&s.level>(strong&&fps>=RULE.awful?1:0)){s.bad[s.level]=at;s.level--;s.slow=s.good=0;s.left--;return true}
  if(s.good>=RULE.upWindows&&s.level<2&&!s.bad[s.level+1]){s.level++;s.slow=s.good=0;s.left--;return true}
  return false;
 }};
}
const KEY='ab_auto2';
function readGpu(){
 try{
  const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');if(!gl)return '';
  const e=gl.getExtension('WEBGL_debug_renderer_info'),n=gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();return String(n||'');
 }catch{return ''}
}
export function autopilot(){
 let kept={};try{kept=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
 const nav=navigator,first=guess({ua:nav.userAgent,gpu:readGpu(),memory:nav.deviceMemory,cores:nav.hardwareConcurrency}),strong=first===2;
 const start=[0,1,2].includes(kept.level)?kept.level===1&&strong&&!(Date.now()-kept.bad?.[2]<RULE.strongRetryMs)?2:kept.level:first;
 const j=judge(start,kept.bad,Date.now(),strong);
 return {strong,get level(){return levels[j.state.level]},window(fps,late){
  if(!j.window(fps,late))return false;
  try{localStorage.setItem(KEY,JSON.stringify({level:j.state.level,bad:j.state.bad}))}catch{}
  return true;
 }};
}
