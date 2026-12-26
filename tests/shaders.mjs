// Модели не должны тянуться ни на одном видеочипе. Две причины, которые уже были, ловим здесь.
import {readdirSync,readFileSync} from 'node:fs';
const bad=[];
for(const f of readdirSync('js').filter(f=>f.endsWith('.js')&&f!=='steady.js')){
 const s=readFileSync('js/'+f,'utf8');
 // 1. Угол в шейдере считается от времени — только через steady().
 const glsl=[...s.matchAll(/`[^`]*`|'(?:[^'\\]|\\.)*'/g)].map(m=>m[0]).filter(t=>/\b(vec[234]|float)\b/.test(t)&&/\b(sin|cos)\(/.test(t));
 if(glsl.length&&!/\bsteady\(/.test(s))bad.push(f+': синус в шейдере без steady()');
 // 2. На вершину — число байт, кратное четырём.
 const small=new Set([...s.matchAll(/(\w+)\s*=\s*new (?:Ui|I)nt8Array/g)].map(m=>m[1]));
 for(const m of s.matchAll(/BufferAttribute\((\w+),([123])\b/g))if(small.has(m[1]))bad.push(f+': '+m[1]+' по '+m[2]+' байта');
}
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
console.log('OK: шейдеры и вершины ровные');
