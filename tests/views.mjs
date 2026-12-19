import assert from 'node:assert/strict';
import fs from 'node:fs';
import {migrate,view,settle} from '../domain/engine.mjs';
// Rendering only, no WebGL or connection. Worker and real browser have separate tests.
let source=fs.readFileSync(new URL('../js/command.js',import.meta.url),'utf8');
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
const run=new Function('s','page','tab','picture',
 section('const names=', 'let guest=')+
 section('const group=', 'const channel=')+
 section('function details(', 'function render(')+
 'return content();');
for(const demo of [true,false]){
 const state=migrate(null,Date.now(),demo);
 settle(state,state.t);
 const s={...view(state),pid:'test',name:'test'};
 function test(page,tab=''){
  const html=run(s,page,tab,u=>u.id);
  assert(html.length>0&&!/NaN|undefined|\[object Object\]/.test(html),page+' '+tab);
  return html;
 }
 for(const k of Object.keys(s.sites))test(k);
 for(const k of ['menu','sites','login','tasks','bag','profile','news','shop','army','rank','alliances'])test(k);
 for(const k of Object.keys(s.catalog))test(k,'hire');
 if(demo){
  assert.match(test('research','research'),/economy:fuel:0/);
  assert.match(test('hospital','wounded'),/Пусто/);
  assert.match(test('bunker','reserve'),/type="range"/);
  assert.match(test('voenkomat','hire'),/hire shield/);
 }
}
console.log('OK: panels for normal and showcase bases');
