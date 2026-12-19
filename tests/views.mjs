import {tr,lang,languages,selectLanguage,choose,dictionary} from '../js/i18n.js';
assert.equal(choose(null,'uk-UA'),'uk');
assert.equal(choose('en','uk-UA'),'en');
assert.equal(choose(null,'it'),'ru');
for(const pair of Object.values(dictionary))assert(pair.length===2&&pair.every(Boolean));
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {migrate,view,settle} from '../domain/engine.mjs';
// Rendering only, no WebGL or connection. Worker and real browser have separate tests.
let source=fs.readFileSync(new URL('../js/command.js',import.meta.url),'utf8');
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
const run=new Function('quality','audible','tr','lang','languages','s','page','tab','picture',
 section('const plain=', 'let guest=')+
 section('const group=', 'const channel=')+
 section('function details(', 'function render(')+
 'return content();');
for(const code of Object.keys(languages))for(const demo of [true,false]){
 selectLanguage(code);
 const state=migrate(null,Date.now(),demo);
 settle(state,state.t);
 const s={...view(state),pid:'test',name:'test'};
 function test(page,tab=''){
  const html=run("auto",true,tr,lang,languages,s,page,tab,u=>u.id);
  if(lang==='en')assert.doesNotMatch(html.replace(/Русский|Українська/g,''),/[а-яё]/i,page+' '+tab);
  assert(html.length>0&&!/NaN|undefined|\[object Object\]/.test(html),page+' '+tab);
  return html;
 }
 for(const k of Object.keys(s.sites))test(k);
 if(!demo){
  assert.match(test('barracks'),/data-c="go hq"/);
  s.plans.hq.need=['warehouse'];assert.match(test('hq'),/data-c="go warehouse"/);
  s.plans.hq.need=['max'];assert(test('hq').includes(tr('Максимальный уровень')));
 }
 for(const k of ['menu','sites','login','tasks','bag','profile','news','shop','army','rank','alliances'])test(k);
 for(const k of Object.keys(s.catalog))test(k,'hire');
 if(demo){
  assert(test('intel','marches').includes(tr('Маршей нет')));
  s.marches=[{enemy:true,end:state.t+10000,army:{rifle:null},name:'<tag>'}];
  s.reports=[{t:state.t,title:'<tag>',army:{shield:3}}];
  const radar=test('intel','marches');
  assert(radar.includes('× ?')&&radar.includes('× 3')&&!radar.includes('<tag>'));
  assert.match(test('research','research'),/economy:fuel:0/);
  assert(test('hospital','wounded').includes(tr('Пусто')));
  assert.match(test('bunker','reserve'),/type="range"/);
  assert.match(test('voenkomat','hire'),/hire shield/);
  assert.match(test('bunker','reserve'),/capacity/);
  assert.match(test('research','research'),/data-c="branch vehicles"/);
 }
}
console.log('OK: panels for normal and showcase bases');

