// Bevels share the palette, each inline badge owns its paint server.
const shapes={
 wheel:'M24 2A22 22 0 1 1 24 46A22 22 0 1 1 24 2M22 7Q15 8 11 12L20 21L22 19ZM26 7V19L28 21L37 12Q33 8 26 7M8 15Q6 19 6 22H19V20ZM40 15L29 20V22H42Q42 19 40 15M6 26Q7 32 10 35L19 27V26ZM42 26H29V27L38 35Q41 32 42 26M13 38Q17 41 22 42V30L20 29ZM35 38L28 29L26 30V42Q31 41 35 38',
 spin:'M24 2A22 22 0 1 1 24 46A22 22 0 1 1 24 2M22 7Q15 8 11 12L20 21L22 19ZM26 7V19L28 21L37 12Q33 8 26 7M8 15Q6 19 6 22H19V20ZM40 15L29 20V22H42Q42 19 40 15M6 26Q7 32 10 35L19 27V26ZM42 26H29V27L38 35Q41 32 42 26M13 38Q17 41 22 42V30L20 29ZM35 38L28 29L26 30V42Q31 41 35 38',
 tiles:'M5 5H21V21H5ZM27 5H43V21H27ZM5 27H21V43H5ZM27 27H43V43H27Z',
 boxes:'M24 2L34 8V18L24 24L14 18V8ZM12 21L22 27V37L12 43L2 37V27ZM36 21L46 27V37L36 43L26 37V27Z',
 tasks:'M9 8H16V4H32V8H39V44H9ZM19 7V12H29V7ZM12 23L21 33L36 17L32 14L21 26L16 20Z',
 relocate:'M24 2A16 16 0 0 1 40 18Q40 27 24 46Q8 27 8 18A16 16 0 0 1 24 2ZM13 18L24 9L35 18H32V26H26V20H22V26H16V18Z',
 hq:'M4 42V21L21 12V3H37L33 7L37 11H25V13L44 21V42H29V29H19V42ZM9 23V29H15V23ZM33 23V29H39V23Z',
 voenkomat:'M4 17L24 5L44 17V20H4ZM8 23H14V36H8ZM21 23H27V36H21ZM34 23H40V36H34ZM4 39H44V44H4Z',
 pump:'M4 39H44V44H4ZM12 36L21 14H26L36 36H29L24 22L19 36ZM4 6L44 14L42 20L10 13V34H6V13H3Z',
 kitchen:'M4 23H44L39 40H9ZM4 20Q7 9 21 9V5H27V9Q41 9 44 20Z',
 warehouse:'M3 17L24 5L45 17V42H38V21H10V42H3ZM14 25H23V33H14ZM25 35H34V43H25ZM14 35H23V43H14Z',
 clan:'M5 7L24 3L43 7V23Q43 36 24 45Q5 36 5 23ZM24 10L20 19L10 20L18 26L16 35L24 30L32 35L30 26L38 20L28 19Z',
 bag:'M14 19Q14 8 22 8H26Q34 8 34 19L40 23V42H8V23ZM18 13V20H30V13ZM14 28V37H34V28Z',
 shop:'M5 22L10 8H38L43 22Q39 29 34 23Q29 29 24 23Q19 29 14 23Q9 29 5 22M9 27H15V36H24V27H39V42H9Z',
 army:'M4 39V32L14 27Q6 12 15 10Q22 10 20 20H28Q26 10 33 10Q42 12 34 27L44 32V39ZM10 43V36L20 30Q10 14 24 13Q38 14 28 30L38 36V43Z',
 comrades:'M18 21A8 8 0 1 1 18 5A8 8 0 1 1 18 21M2 42Q2 25 18 25Q34 25 34 42ZM34 6H40V13H47V19H40V26H34V19H27V13H34Z',
 rank:'M14 6H34V10H43Q43 24 32 24L27 30V35L36 38V42H12V38L21 35V30L16 24Q5 24 5 10H14ZM14 14H10L14 20ZM34 14V20L38 14Z',
 alliances:'M6 6L14 9L39 36L43 35L41 43L33 41L35 38L8 14ZM42 6L34 9L9 36L5 35L7 43L15 41L13 38L40 14ZM12 13H36V26L24 37L12 26Z',
 allies:'M15 21A7 7 0 1 1 15 7A7 7 0 1 1 15 21M33 21A7 7 0 1 1 33 7A7 7 0 1 1 33 21M2 41Q2 25 15 25Q21 25 24 29Q27 25 33 25Q46 25 46 41Z',
 news:'M6 19H15L37 7V36L15 26L20 41H12L9 28H6ZM40 16Q49 22 40 28Z',
 profile:'M19 4H29L30 11L36 8L42 15L38 20L45 22V29L38 30L41 36L34 41L29 37L27 44H20L18 37L12 41L6 34L10 29L3 27V20L10 18L7 12L14 7L19 11ZM16 24A8 8 0 1 0 32 24A8 8 0 1 0 16 24',
 sites:'M5 23L24 7L43 23V41H30V29H18V41H5ZM20 19H28V24H20Z',
 login:'M6 22H21V42H6ZM27 22H42V42H27ZM3 12H45V20H3ZM24 12Q11 -4 10 9ZM24 12Q37 -4 38 9Z',
 avatar:'M4 43L6 35L18 29V26Q12 23 13 14H10Q10 7 24 5L39 8L35 14Q36 23 30 26V29L42 35L44 43Z',
 troops:'M5 25Q6 7 24 7Q42 7 43 25L46 30H5ZM15 31L34 32L28 41H19Z',
 build:'M5 39L26 17L19 10L25 4L44 23L37 29L31 22L11 44Z',
 research:'M16 5H32V10H29V20L43 39L40 43H8L5 39L19 20V10H16ZM23 10V21L19 27H29L25 21V10Z',
 vehicles:'M6 28H42L45 33L40 41H8L3 33ZM12 22L17 12H29L33 18H46V22H32V26H12Z',
 air:'M22 6L26 6L29 20L45 30V34L28 29L27 37L33 42L24 40L15 42L21 37L20 29L3 34V30L19 20Z',
 heal:'M18 5H30V18H43V30H30V43H18V30H5V18H18Z',
 any:'M5 10L22 24L5 38V29L12 24L5 19ZM22 10L41 24L22 38V29L30 24L22 19Z',
 fuel:'M24 3Q-5 39 24 44Q53 39 24 3ZM12 28Q18 38 22 37Q13 42 12 28',
 energy:'M27 2L6 28H21L16 46L42 17H28Z',
 food:'M6 5H10V19H13V5H17V19H20V5H24V20Q24 25 18 26V44H12V26Q6 25 6 20ZM32 25C22 20 28 4 35 4S48 20 38 25V44H32Z'
};
let serial=0;
// Соты купола: к краю и к вершине ячейки сжимаются, как на настоящей полусфере.
const honeycomb=(()=>{
 const at=(u,v)=>{const r=Math.hypot(u,v)||1e-6,k=Math.sin(Math.min(1.5,r))/r;return [(24+20*u*k).toFixed(1),(36-28*Math.max(0,v*k)).toFixed(1)]};
 let d='';const R=.235;
 for(let row=0;row<6;row++)for(let col=-5;col<=5;col++){
  const x=(col+(row%2)/2)*R*1.732,y=.12+row*R*1.5;
  if(Math.hypot(x,y)>1.34)continue;
  d+='M'+Array.from({length:6},(_,i)=>at(x+R*Math.sin(i*Math.PI/3),y+R*Math.cos(i*Math.PI/3)).join(' ')).join('L')+'Z';
 }
 return d;
})();
// Щиты: бронза (10 мин, 1 ч), серебро (10 ч, 1 день), золото (3 дня, неделя).
function shieldArt(sec,id){
 const [light,mid,low]=sec<=3600?['#ffd2a1','#c07a3c','#5c3414']:sec<=86400?['#ffffff','#b9c6d2','#4d5a66']:['#fff8c2','#f8c159','#945116'];
 return '<svg aria-hidden="true" class="crest shield" viewBox="0 0 48 48"><defs><linearGradient id="'+id+'" x2="35%" y2="100%"><stop stop-color="'+mid+'"/><stop offset=".35" stop-color="'+light+'"/><stop offset=".6" stop-color="'+mid+'"/><stop offset="1" stop-color="'+low+'"/></linearGradient></defs>'+
  // Наш купол с карты: соты на полусфере, цвет ободка — по сроку, внутри едва заметный щит.
  '<ellipse cx="24" cy="37" rx="21" ry="6.5" fill="#10242e" stroke="url(#'+id+')" stroke-width="3"/>'+
  '<path d="M24 15L32 18V25Q31.500 32 24 36Q16.500 32 16 25V18Z" fill="url(#'+id+')" opacity=".34"/>'+
  '<path d="M4 36Q4 8 24 8Q44 8 44 36Q36 42 24 42Q12 42 4 36Z" fill="#8fdcff" fill-opacity=".27" stroke="#c9f3ff" stroke-width="1.3"/>'+
  '<path d="'+honeycomb+'" fill="none" stroke="#a5ecff" stroke-width=".8" stroke-opacity=".8"/>'+
  '<path d="M9 27Q11 13 23 11" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/></svg>';
}
export function art(key,line=''){
 const [k,t]=key.split(':'),id='metal'+serial++,metal='url(#'+id+')';
 if(k==='shield'&&t)return shieldArt(+t,id);
 const gold=['tokens','rank','comrades','login','energy','wheel','spin'].includes(k)||!!t;
 const [light,mid,low]=gold?['#fff8c2','#f8c159','#945116']:['#f4ffff',({fuel:'#f88951',food:'#a0ce79',heal:'#ff7772',research:'#64ceff'})[k]||'#a9c4d3','#465665'];
 const paint='<linearGradient id="'+id+'" x2="30%" y2="100%"><stop stop-color="'+mid+'"/><stop offset=".32" stop-color="'+light+'"/><stop offset=".53" stop-color="'+mid+'"/><stop offset=".55" stop-color="'+low+'"/><stop offset="1" stop-color="'+mid+'"/></linearGradient>';
 const face='<path fill-rule="evenodd" stroke="#182029" stroke-width="1.3" d="'+(shapes[k]||shapes.any)+'"/>';
 const body=k==='orders'?'<path d="M10 6H38V43H10Z" fill="#222d31" stroke="#dbb76c" stroke-width="2"/><path fill="#f3c067" d="M15 5H20Q24 -2 28 5H33V11H15Z"/><path d="M15 26L21 32L34 18M8 38Q1 34 2 28L8 33M8 30Q0 25 3 19L8 25M40 38Q47 34 46 28L40 33M40 30Q48 25 45 19L40 25" fill="none" stroke="#ffc655" stroke-width="3"/>':
 k==='pack'?'<path d="M17 11Q24 -3 31 11" fill="none" stroke="#e3ba6b" stroke-width="4"/><rect x="3" y="22" width="42" height="20" rx="4" fill="#44502d" stroke="#b79854"/><rect x="8" y="9" width="32" height="36" rx="7" fill="#667143" stroke="#272c18" stroke-width="2"/><path d="M9 14Q23 10 39 14V25Q24 31 9 25Z" fill="#849152" stroke="#bdad65"/><path fill="#29331c" d="M13 11H17V44H13ZM31 11H35V44H31Z"/><path fill="#ffce70" d="M24 13L26 18H31L27 21L28 26L24 23L20 26L21 21L17 18H22ZM12 28H18V32H12ZM30 28H36V32H30Z"/>':
 k==='tokens'?'<path d="M23 16C-6 -2 44 0 26 15" fill="none" stroke="#fed57e" stroke-width="3.3" stroke-dasharray=".6 3.4" stroke-linecap="round"/><g transform="rotate(21 23 26)"><rect x="11" y="10" width="25" height="34" rx="8" stroke="#fcda78" stroke-width="1.6"/><rect x="14" y="13" width="19" height="28" rx="6" fill="none" stroke="#9c5d1e"/><circle cx="23" cy="16" r="2" fill="#362917"/><path fill="#7e400d" stroke="#ffea90" d="M23 20L26 26L33 27L28 31L29 38L23 34L17 38L18 31L13 27L20 26Z"/></g>':
 k==='steel'?'<path d="M2 30L8 16L32 8L43 11L47 26L19 40Z" stroke="#c6d1da"/><path fill="#fff" d="M8 16L32 8L43 11L18 21Z"/><path fill="#344351" d="M2 30L8 16L18 21L19 40Z"/><path fill="#879ead" d="M5 29L9 19L16 22L17 35Z"/><path fill="#fff9" d="M23 20L29 18L27 35L21 38Z"/>':
 k==='map'?'<circle cx="24" cy="24" r="21" fill="#1f5d7c" stroke="#e6cf93" stroke-width="2.4"/><circle cx="24" cy="24" r="21" fill="url(#'+id+'g)" opacity=".45"/><path d="M8 15L19 6L27 11L23 18L13 19L18 24L26 26L16 41L13 29L6 24ZM31 9L42 17L39 29L30 28L27 18Z" fill="#9cc488" stroke="#2b4a36" stroke-width=".8"/><path d="M3 24H45M24 3V45M24 3Q8 24 24 45Q40 24 24 3M7 13H41M7 35H41" fill="none" stroke="#fff6" stroke-width=".9"/><path d="M33 31L38 33L33 35Z" fill="#ff5a4a"/><path d="M33 31V41" stroke="#f3e6c4" stroke-width="1.4"/><radialGradient id="'+id+'g" cx="35%" cy="30%"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>':
 t?'<circle cx="19" cy="20" r="16" fill="#142934" stroke="'+metal+'" stroke-width="4"/><path d="M19 9V20L12 25M13 3H25" fill="none" stroke="white" stroke-width="3"/><g transform="translate(15 16) scale(.73)">'+face+'</g>':
 line?'<g transform="scale(2)" stroke="'+metal+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="'+line+'"/></g>':face;
 return '<svg aria-hidden="true" class="crest '+k+'" viewBox="0 0 48 48"><defs>'+paint+'</defs><g fill="'+metal+'">'+body+'</g></svg>';
}
