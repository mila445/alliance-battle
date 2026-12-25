import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {gpuLevel,guess,judge,telegramClass,RULE} from '../js/device.js';
import {sharp,wants} from '../js/hd.js';
import {CONFIG} from '../domain/engine.mjs';
import {picture} from '../js/vehicles.js';
const tg=c=>'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36 Telegram-Android/11.3.3 (Samsung SM-A155F; Android 14; SDK 34; '+c+')';
const phone=v=>'Mozilla/5.0 (iPhone; CPU iPhone OS '+v+' like Mac OS X) AppleWebKit/605.1.15';
assert.equal(telegramClass(tg('AVERAGE')),'AVERAGE');assert.equal(telegramClass(phone('17_1')),null);
for(const [name,level] of [['ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)',2],['Adreno (TM) 830',2],['Adreno (TM) 660',2],['Adreno (TM) 710',1],['Adreno (TM) 619',1],['Adreno (TM) 610',0],['Adreno (TM) 506',0],['ANGLE (ARM, Mali-G78, OpenGL ES 3.2)',2],['Mali-G715-Immortalis MC11',2],['Mali-G57 MC2',1],['Mali-G52 MC2',0],['Mali-T830',0],['Samsung Xclipse 940',2],['Samsung Xclipse 540',1],['PowerVR Rogue GE8320',0],['Google SwiftShader',0],['ANGLE (NVIDIA, GeForce RTX 3060)',2],['что-то новое',null]])assert.equal(gpuLevel(name),level,name);
assert.equal(guess({ua:phone('18_6'),gpu:'Apple GPU',cores:4}),2,'новый iPhone с «четырьмя ядрами» — не слабый');
assert.equal(guess({ua:phone('15_8'),gpu:'Apple GPU'}),0);
assert.equal(guess({ua:tg('LOW'),gpu:'Mali-G57 MC2',memory:4,cores:8}),0);
assert.equal(guess({ua:tg('HIGH'),gpu:'',memory:8,cores:8}),2);assert.equal(guess({ua:tg('AVERAGE'),gpu:''}),1);
assert.equal(guess({gpu:'Adreno (TM) 740',memory:2,cores:8}),0);
// Замер. Ровные 30 кадров — режим энергосбережения, уровень остаётся.
const T=1e12;let j=judge(2,{},T);for(let i=0;i<20;i++)assert(!j.window(30,.02,T));assert.equal(j.state.level,2);
// Одна заминка ничего не меняет, две подряд — уровень вниз, и обратно он сам не прыгает.
assert(!j.window(22,.4,T));assert(!j.window(58,0,T));assert(!j.window(22,.4,T));assert(j.window(22,.4,T));assert.equal(j.state.level,1);
for(let i=0;i<30;i++)j.window(60,0,T);assert.equal(j.state.level,1);
// Через неделю попробует снова.
j=judge(1,j.state.bad,T+RULE.retryMs+1);for(let i=0;i<3;i++)j.window(60,0,T);assert.equal(j.state.level,2);
// Догадка занизила — плавный телефон сам поднимется до высокой.
j=judge(0,{},T);for(let i=0;i<6;i++)j.window(60,0,T);assert.equal(j.state.level,2);
// Совсем плохо — сразу вниз, без второго замера.
j=judge(2,{},T);assert(j.window(9,.9,T));assert.equal(j.state.level,1);
// Быстрый телефон из-за показа экрана опускается только до средней, а через сутки снова пробует высокую.
j=judge(2,{},T,true);for(let i=0;i<12;i++)j.window(20,.4,T);assert.equal(j.state.level,1);for(let i=0;i<4;i++)j.window(9,.9,T);assert.equal(j.state.level,0,'совсем плохо — экономная');
j=judge(1,{2:T},T+RULE.strongRetryMs+1,true);for(let i=0;i<3;i++)j.window(60,0,T);assert.equal(j.state.level,2);
// Для каждой карточки бойца есть большая.
for(const u of Object.values(CONFIG.sources).flat()){const src=picture(u),id=src.split('/').pop().split('.')[0];assert(existsSync('img/hd/'+id+'.webp'),'нет большой карточки '+id)}
assert(existsSync('img/hd/all.webp'));
assert.equal(sharp('img/units/night.jpg'),'img/units/night.jpg');assert(wants('img/units/night.jpg',165,2));assert(!wants('img/commanders/cmdtank.webp',60,3));assert(!wants('img/wheel/body.webp',900,3));
console.log('OK: graphics autopilot, HD cards');
