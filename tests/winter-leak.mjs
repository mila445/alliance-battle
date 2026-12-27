// Зиму видят только при включённом режиме: ни один зимний файл, который что-то ставит в сцену, не должен
// подключаться обычным import из общего кода. Разрешён только import() под условием winter.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const dir=new URL('../js/',import.meta.url).pathname,read=f=>fs.readFileSync(dir+f,'utf8'),files=fs.readdirSync(dir).filter(f=>f.endsWith('.js'));
const direct=f=>[...read(f).matchAll(/^\s*(?:import|export)\s[^;]*?from\s*'\.\/([\w-]+\.js)'|^\s*import\s*'\.\/([\w-]+\.js)'/gm)].map(m=>m[1]||m[2]);
const festive=f=>/^(winter-|elf|map-winter|fireworks)/.test(f)&&f!=='winter-night.js',seen=new Map();
const walk=(f,from)=>{if(seen.has(f))return;seen.set(f,from);for(const g of direct(f))if(files.includes(g))walk(g,f)};
// Точки входа и всё, что подгружается по ходу игры, кроме самих зимних файлов.
for(const f of files)if(!festive(f))walk(f,'');
for(const f of seen.keys())assert(!festive(f),'зимний файл '+f+' подключён из '+seen.get(f)+' — его увидят все игроки');
for(const f of files)for(const line of read(f).split('\n'))if(!festive(f)&&/import\('\.\/(winter-|elf|map-winter|fireworks)/.test(line))assert(/if\(winter\)/.test(line),f+': зимний import() без проверки winter');
// Статуэтки: файлы не подключаются обычным import, грузит их только statue() по признаку сервера, а слов о них нет в общем словаре.
for(const f of files)if(!/^statue/.test(f)){assert(!direct(f).some(g=>/^statue/.test(g)),f+' подключает статуэтки для всех');
 for(const line of read(f).split('\n'))if(/import\('\.\/statue/.test(line))assert(f==='command.js',f+': лишняя загрузка статуэток')}
assert(/if\(!s\.statue&&!guest2\?\.statues\|\|statueOn\)return/.test(read('command.js')));assert(!/статуэтк|Золотой Грач|Ограниченная серия/i.test(read('i18n.js')));
assert(/if\(statueSeen\(s,boss\)\)state\.statue=/.test(fs.readFileSync(dir+'../server/worker.js','utf8')));assert(/stage:'test'/.test(fs.readFileSync(dir+'../server/statues.mjs','utf8')),'продажу статуэток открывает только Кун');
console.log('OK: зима не протекает, проверено файлов '+seen.size);
