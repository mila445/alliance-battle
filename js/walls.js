// Стены и пулемётные вышки по периметру базы.
// Полоса периметра делится на 40 мест (по 10 на сторону) в долях стороны: после расширения базы всё едет вместе с краем.
// Вышка: каменное основание, решётчатая башня, лестница, площадка с перилами, прожекторы, спаренный пулемёт и боец.
// Забор: низкая каменная кладка, столбы-«игреки», сетка-рабица (текстура с прозрачностью), спираль колючки, изоляторы, таблички.
import { THREE as T, scene, camera, renderer, updaters } from './core.js';
import { CONFIG as C } from './map-config.js';
import { mergeGeometries } from 'https://unpkg.com/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js';
import { tr } from './i18n.js';
import { sound } from './sound.js';

export const SLOTS = 40;
const root = new T.Group(); root.name = 'perimeter-turrets'; scene.add(root);
const towersGroup = new T.Group(), fenceGroup = new T.Group(), ringGroup = new T.Group();
root.add(towersGroup, fenceGroup, ringGroup);
let edgeNow = 0;

// Место i → точка на полосе, направление стороны и нормаль наружу.
export function slotPose(i, E = edgeNow) {
  const side = Math.floor(i / 10), f = (i % 10) / 10, L = 2 * E;
  const p = [[-E + L * f, -E], [E, -E + L * f], [E - L * f, E], [-E, E - L * f]][side];
  const dir = [[1, 0], [0, 1], [-1, 0], [0, -1]][side], out = [[0, -1], [1, 0], [0, 1], [-1, 0]][side];
  return { x: p[0], z: p[1], dir, out, len: L / 10, side };
}
// ---------- материалы и общие геометрии ----------
const mat = {
  steel: new T.MeshStandardMaterial({ color: 0x59625f, roughness: .55, metalness: .55 }),
  dark: new T.MeshStandardMaterial({ color: 0x23292a, roughness: .5, metalness: .6 }),
  stone: new T.MeshStandardMaterial({ color: 0x8d877a, roughness: .95, metalness: 0, flatShading: true }),
  helmet: new T.MeshStandardMaterial({color:0xa6b54d,roughness:.71}),
  olive: new T.MeshStandardMaterial({ color: 0x55593a, roughness: .8 }),
  skin: new T.MeshStandardMaterial({ color: 0xc89a78, roughness: .8 }),
  cloth: new T.MeshStandardMaterial({ color: 0x6b6a4a, roughness: .9 }),
  boot: new T.MeshStandardMaterial({ color: 0x1e1c19, roughness: .7 }),
  wood: new T.MeshStandardMaterial({ color: 0x6d5236, roughness: .9 }),
  yellow: new T.MeshStandardMaterial({ color: 0xe0b52a, roughness: .6 }),
  white: new T.MeshStandardMaterial({ color: 0xe9ecea, roughness: .4 }),
  lamp: new T.MeshBasicMaterial({ color: 0xfff1b8 }),
};
function stoneTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#8b8577'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#5d584f'; g.lineWidth = 2;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
    const ox = (y % 2) * 13; g.fillStyle = ['#938c7e', '#857f71', '#9a9384', '#7f796c'][(x + y * 3) % 4];
    g.fillRect(x * 26 - ox + 1, y * 16 + 1, 24, 14); g.strokeRect(x * 26 - ox + 1, y * 16 + 1, 24, 14);
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}
mat.stone.map = stoneTexture(); mat.stone.color.set(0xffffff);
function meshTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = '#c9cfcf'; g.lineWidth = 2.2;
  for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
const chain = new T.MeshStandardMaterial({ map: meshTexture(), transparent: false, alphaTest: .45, side: T.DoubleSide, metalness: .6, roughness: .4, color: 0xd8dddd });
chain.map.repeat.set(6, 4);
// Табличка «Опасно» — на языке игрока.
function signMaterial() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#f2c230'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#111'; g.fillRect(0, 0, 128, 10); g.fillRect(0, 86, 128, 10);
  g.beginPath(); g.moveTo(64, 16); g.lineTo(86, 52); g.lineTo(42, 52); g.closePath(); g.lineWidth = 5; g.strokeStyle = '#111'; g.stroke();
  g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('!', 64, 49);
  g.font = 'bold 20px sans-serif'; g.fillText(tr('ОПАСНО'), 64, 78);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: .6 });
}
let sign = null;

// Палка между двумя точками (для раскосов и ног башни).
function bar(a, b, r = .07, seg = 5) {
  const d = new T.Vector3().subVectors(b, a), g = new T.CylinderGeometry(r, r, d.length(), seg);
  g.translate(0, d.length() / 2, 0);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z); return g;
}
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const V = (x, y, z) => new T.Vector3(x, y, z);

// ---------- вышка (статичная часть собирается в 3 геометрии один раз) ----------
let towerParts = null;
function buildTower() {
  const frame = [], stone = [], dark = [], wood = [];
  stone.push(box(3.6, 1.3, 3.6, 0, .65, 0), box(3.1, .25, 3.1, 0, 1.42, 0));
  const top = 9.2, base = 1.5, legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const at = (s, y) => { const k = 1.35 - (y - base) / (top - base) * .4; return [s[0] * k, s[1] * k]; };
  for (const s of legs) { const [x0, z0] = at(s, base), [x1, z1] = at(s, top); frame.push(bar(V(x0, base, z0), V(x1, top, z1), .12, 6)); }
  const levels = [base, 4.1, 6.7, top];
  for (let f = 0; f < 4; f++) {
    const a = legs[f], b = legs[(f + 1) % 4];
    for (let k = 0; k < 3; k++) {
      const y0 = levels[k], y1 = levels[k + 1], [ax0, az0] = at(a, y0), [bx0, bz0] = at(b, y0), [ax1, az1] = at(a, y1), [bx1, bz1] = at(b, y1);
      frame.push(bar(V(ax0, y0, az0), V(bx1, y1, bz1), .05, 4), bar(V(bx0, y0, bz0), V(ax1, y1, az1), .05, 4), bar(V(ax1, y1, az1), V(bx1, y1, bz1), .06, 4));
    }
  }
  // Лестница на внутренней стороне.
  for (const x of [-.35, .35]) frame.push(bar(V(x, base, 1.5), V(x, top, 1.06), .04, 4));
  for (let y = base + .4; y < top; y += .45) { const z = 1.5 - (y - base) / (top - base) * .44; frame.push(box(.7, .05, .05, 0, y, z)); }
  // Площадка, перила, крыша-навес.
  wood.push(box(3.4, .22, 3.4, 0, top + .11, 0));
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) frame.push(bar(V(x, top, z), V(x, top + 1.1, z), .05, 4));
  for (const y of [top + .55, top + 1.1]) for (const [a, b] of [[[-1.6, -1.6], [1.6, -1.6]], [[1.6, -1.6], [1.6, 1.6]], [[1.6, 1.6], [-1.6, 1.6]], [[-1.6, 1.6], [-1.6, -1.6]]]) frame.push(bar(V(a[0], y, a[1]), V(b[0], y, b[1]), .035, 4));
  // Колючка по низу ограждения площадки — тонкие петли.
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; dark.push(new T.TorusGeometry(.18, .02, 3, 8).rotateY(a).translate(Math.cos(a) * 1.75, top + .2, Math.sin(a) * 1.75)); }
  // Прожекторы на двух углах.
  for (const x of [-1.6, 1.6]) { dark.push(new T.CylinderGeometry(.22, .18, .36, 10).rotateX(Math.PI / 2 - .3).translate(x, top + 1.35, -1.6)); dark.push(box(.08, .3, .08, x, top + 1.15, -1.6)); }
  return {
    frame: mergeGeometries(frame), stone: mergeGeometries(stone), dark: mergeGeometries(dark), wood: mergeGeometries(wood),
    lamp: mergeGeometries([-1.6, 1.6].map(x => new T.CircleGeometry(.16, 10).translate(0, 0, .19).rotateX(-.3).translate(x, top + 1.35, -1.6))),
    top,
  };
}
// Спаренный пулемёт и боец — подвижная группа. Детали сливаются по материалам: ~9 вызовов отрисовки на вышку.
let gunnerParts = null;
function buildGunner() {
  const by = new Map(), put = (m, geo, x, y, z, rx = 0) => { geo.rotateX(rx).translate(x, y, z); if (!by.has(m)) by.set(m, []); by.get(m).push(geo); };
  const gun = new Map(), gput = (m, geo, x, y, z) => { geo.translate(x, y, z); if (!gun.has(m)) gun.set(m, []); gun.get(m).push(geo); };
  gput(mat.dark, new T.BoxGeometry(.5, .28, .9), 0, 0, -.1);
  gput(mat.steel, new T.BoxGeometry(.6, .5, .06), 0, .1, -.62);
  for (const x of [-.13, .13]) {
    gput(mat.dark, new T.CylinderGeometry(.05, .05, 1.3, 8).rotateX(Math.PI / 2), x, .05, -.95);
    gput(mat.dark, new T.CylinderGeometry(.07, .07, .14, 8).rotateX(Math.PI / 2), x, .05, -1.6);
  }
  gput(mat.olive, new T.BoxGeometry(.24, .2, .3), .33, -.05, 0);
  gput(mat.dark, new T.BoxGeometry(.06, .2, .06), 0, -.18, .33);
  // Боец: ботинки, ноги, торс с бронежилетом и подсумками, рюкзак, руки на рукоятках, перчатки, голова, каска с полями и очками.
  const z = .75;
  for (const x of [-.14, .14]) {
    put(mat.boot, new T.BoxGeometry(.16, .12, .3), x, .06, z - .04);
    put(mat.cloth, new T.CapsuleGeometry(.085, .42, 3, 8), x, .38, z, -.08);
    put(mat.cloth, new T.CapsuleGeometry(.09, .36, 3, 8), x, .82, z - .02, .18);
  }
  put(mat.cloth, new T.CapsuleGeometry(.2, .38, 4, 10), 0, 1.3, z, .18);
  put(mat.olive, new T.BoxGeometry(.46, .5, .32), 0, 1.33, z - .03, .18);
  for (const x of [-.14, 0, .14]) put(mat.olive, new T.BoxGeometry(.1, .14, .08), x, 1.17, z - .21, .18);
  put(mat.olive, new T.BoxGeometry(.34, .4, .18), 0, 1.35, z + .25, .18);
  for (const x of [-.27, .27]) { put(mat.cloth, new T.CapsuleGeometry(.065, .45, 3, 8), x, 1.38, z - .33, Math.PI / 2 - .35); put(mat.boot, new T.SphereGeometry(.07, 8, 6), x * .7, 1.2, z - .62); }
  put(mat.skin, new T.CylinderGeometry(.07, .08, .12, 8), 0, 1.66, z - .04);
  put(mat.skin, new T.SphereGeometry(.15, 14, 10), 0, 1.83, z - .03);
  put(mat.helmet, new T.SphereGeometry(.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 1.86, z - .02);
  put(mat.helmet, new T.CylinderGeometry(.21, .21, .03, 16), 0, 1.86, z - .02);
  put(mat.dark, new T.BoxGeometry(.2, .035, .04), 0, 1.83, z - .17);
  const merge = m => [...m].map(([k, list]) => [k, mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g))]);
  return { man: merge(by), gun: merge(gun), post: new T.CylinderGeometry(.1, .14, .9, 8).translate(0, .45, 0) };
}
function gunner() {
  gunnerParts ??= buildGunner();
  const g = new T.Group(), turn = new T.Group(), gun = new T.Group(), man = new T.Group();
  const post = new T.Mesh(gunnerParts.post, mat.dark); g.add(post, turn); turn.add(gun, man); gun.position.set(0, 1.16, 0); gun.scale.setScalar(.81); man.scale.setScalar(1.18); man.position.z=-.13;
  for (const [m, geo] of gunnerParts.gun) { const o = new T.Mesh(geo, m); o.castShadow = true; gun.add(o); }
  for (const [m, geo] of gunnerParts.man) { const o = new T.Mesh(geo, m); o.castShadow = true; man.add(o); }
  const flash = new T.Mesh(new T.PlaneGeometry(.75, .75), flashMaterial ??= new T.MeshBasicMaterial({ map: flashTexture(), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  flash.position.set(0, .05, -1.71); flash.visible = false; gun.add(flash);
  const flash2 = flash.clone(); flash2.rotation.y = Math.PI / 2; gun.add(flash2);
  g.userData = { turn, gun, flash, flash2, man };
  return g;
}
let flashMaterial = null;
function flashTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, '#fffbe0'); r.addColorStop(.3, '#ffcf55'); r.addColorStop(1, '#ff7a0000');
  g.fillStyle = r; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, k = i % 2 ? 12 : 30; g.lineTo(32 + Math.cos(a) * k, 32 + Math.sin(a) * k); } g.fill();
  return new T.CanvasTexture(c);
}

// ---------- забор: геометрия одной секции длиной 1 (масштабируется по длине) ----------
let fenceParts = null;
function buildFence(low) {
  const stone = [box(1, .8, .55, 0, .4, 0)], post = [], dark = [], yellow = [], white = [];
  // Столб-«игрек» в узле между двумя пролётами.
  post.push(box(.12, 4.4, .12, -.5, 2.6, 0), bar(V(-.5, 4.7, 0), V(-.5, 5.5, -.45), .05, 4), bar(V(-.5, 4.7, 0), V(-.5, 5.5, .45), .05, 4));
  for (const y of [1.3, 2.6, 3.9]) white.push(new T.CylinderGeometry(.05, .07, .12, 8).rotateZ(Math.PI / 2).translate(-.43, y, 0));
  yellow.push(box(.24, .32, .18, -.5, 1.6, .16));
  // Натяжные проволоки сверху и снизу сетки.
  for (const y of [.85, 4.6]) dark.push(box(1, .025, .025, 0, y, 0));
  // Спираль колючки между «рогами» столбов.
  if (!low) {
    const pts = []; for (let k = 0; k <= 72; k++) { const a = k / 72 * Math.PI * 2 * 9; pts.push(V(-.5 + k / 72, 5.25 + Math.sin(a) * .28, Math.cos(a) * .28)); }
    dark.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 140, .018, 3, false));
  }
  for(const part of [...post,...white,...yellow]) part.translate(.5,0,0);
  return {
    stone: mergeGeometries(stone), post: mergeGeometries(post), dark: mergeGeometries(dark), yellow: mergeGeometries(yellow), white: mergeGeometries(white),
    net: new T.PlaneGeometry(1, 3.75).translate(0, 2.72, 0),
    sign: new T.PlaneGeometry(.7, .52).translate(0, 2.1, .03),
  };
}

// ---------- синхронизация с состоянием ----------
let signature = '', gunners = [];
// Кольцо под забор и вышки: стальные плиты вплотную к базе, по внешнему краю бортик, по углам гнёзда.
function plateTexture(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  g.fillStyle='#4d555c';g.fillRect(0,0,256,256);
  const poly=(pts,fill)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.lineWidth=5;g.strokeStyle='#14181b';g.stroke();g.lineWidth=1.5;g.strokeStyle='#8b949a';g.stroke()};
  const a=78,b=178;
  poly([[a+24,a],[b-24,a],[b,a+24],[b,b-24],[b-24,b],[a+24,b],[a,b-24],[a,a+24]],'#474f56');
  for(const [x,y] of [[128,38],[128,218],[38,128],[218,128]])poly([[x-20,y-20],[x+20,y-20],[x+20,y+20],[x-20,y+20]],'#3e464d');
  for(const s of [0,1])for(const t of [0,1]){const X=v=>s?256-v:v,Y=v=>t?256-v:v;poly([[X(4),Y(4)],[X(104),Y(4)],[X(104),Y(58)],[X(a+20),Y(a-4)],[X(a-4),Y(a+20)],[X(58),Y(104)],[X(4),Y(104)]],'#606970')}
  g.fillStyle='#aab3b8';for(const x of [14,96,112,144,160,242])for(const y of [14,96,160,242]){g.beginPath();g.arc(x,y,3,0,7);g.fill()}
  for(let i=0;i<260;i++){g.fillStyle=i%3?'#ffffff0d':'#00000018';g.fillRect(Math.random()*256,Math.random()*256,2+Math.random()*26,1)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function painted(parts){
  const list=parts.map(([geo,color])=>{const g=geo.index?geo.toNonIndexed():geo,n=g.attributes.position.count,c=new T.Color(color),a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g});
  return mergeGeometries(list);
}
const RING=64,TOP=.12;
const plates=new T.InstancedMesh(new T.PlaneGeometry(5,5).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:plateTexture(),roughness:.62,metalness:.25}),RING);
const rim=new T.InstancedMesh(painted([
  [box(5,.55,.55,0,.2,2.25),0x4a5157],[box(1.1,.75,.72,-1.95,.3,2.25),0x69727a],[box(1.1,.75,.72,1.95,.3,2.25),0x69727a],
  [box(2.6,.1,.2,0,.5,2.25),0x1a1f22],...[-1,-.6,-.2,.2,.6,1].map(x=>[box(.12,.14,.5,x,.5,2.25),0x7b858b]),
  [box(2.7,.34,.04,0,.22,2.55),0x15191b],...[-1.05,-.5,.05,.6].map(x=>[box(.26,.32,.05,x+.2,.22,2.56).applyMatrix4(new T.Matrix4().makeShear(0,0,.5,0,0,0)),0xd99c1f]),
  [box(.55,.12,.05,-1.95,.35,2.62),0xe8a93a],[box(.55,.12,.05,1.95,.35,2.62),0xe8a93a],
]),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.2}),RING);
const socket=new T.InstancedMesh(painted([
  [new T.CylinderGeometry(1.5,1.7,.6,8).rotateY(Math.PI/8).translate(1.1,.3,1.1),0x4a5157],[new T.CylinderGeometry(1.15,1.35,.35,8).rotateY(Math.PI/8).translate(1.1,.75,1.1),0x69727a],[new T.CylinderGeometry(.95,.95,.04,8).rotateY(Math.PI/8).translate(1.1,.94,1.1),0x343a40],
  ...[0,1,2,3].map(i=>[new T.BoxGeometry(.7,.16,.08).translate(0,.34,1.6).rotateY(i*Math.PI/2).translate(1.1,0,1.1),0xe8a93a]),
]),rim.material,4);
for(const m of [plates,rim,socket]){m.receiveShadow=true;m.frustumCulled=false;ringGroup.add(m)}
export function syncTurrets(s) {
  const E = s.radius * 5 + 2.5;
  edgeNow = E;
  const low = !!scene.userData.lowPower;
  const active=(s.turrets||[]).filter(t=>t.l>0).map(t=>({...t,at:t.slot*10}));
  const fence=Array.from({length:s.fence?.at?.length||0},(_,i)=>(25+i)%SLOTS);
  const key = [E, low, ...active.map(t => t.slot + '/' + t.l + '@' + t.at), '|', ...fence].join(',');
  if (key === signature) return;
  signature = key;
  for(let j=0;j<4;j++){
    const p=slotPose(j*10),o=new T.Object3D(),count=Math.round(2*E/5);
    for(let i=0;i<count;i++){
      const at=j*count+i;
      o.position.set(p.x+p.dir[0]*5*i,TOP,p.z+p.dir[1]*5*i);o.rotation.y=Math.atan2(p.out[0],p.out[1]);o.updateMatrix();
      plates.setMatrixAt(at,o.matrix);rim.setMatrixAt(at,o.matrix);
    }
    // Угол: гнездо смотрит наружу, вторая сторона бортика приходит от соседней стороны.
    socket.setMatrixAt(j,o.matrix.makeRotationY(o.rotation.y).setPosition(p.x,TOP,p.z));
    plates.count=rim.count=4*count;
  }
  for(const m of [plates,rim,socket])m.instanceMatrix.needsUpdate=true;
  for (const g of [towersGroup, fenceGroup]) for (const o of [...g.children]) { g.remove(o); if (o.isInstancedMesh) o.dispose(); }
  gunners = [];
  root.userData.count = active.length;
  if (active.length) {
    towerParts ??= buildTower();
    const pieces = [['frame', mat.steel], ['stone', mat.stone], ['dark', mat.dark], ['wood', mat.wood], ['lamp', mat.lamp]];
    for (const [k, m] of pieces) {
      const mesh = new T.InstancedMesh(towerParts[k], m, active.length);
      active.forEach((t, i) => { const p = slotPose(t.at); const o = new T.Object3D(); o.position.set(p.x, 0, p.z); o.rotation.y = Math.atan2(-p.out[0], -p.out[1]); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
      mesh.castShadow = k !== 'lamp'; mesh.receiveShadow = true; towersGroup.add(mesh);
    }
    active.forEach((t, i) => {
      const p = slotPose(t.at), g = gunner();
      g.position.set(p.x, towerParts.top + .22, p.z); g.rotation.y = Math.atan2(-p.out[0], -p.out[1]);
      g.userData.phase = t.slot * 5; g.userData.slot = t.slot; g.userData.twin = t.l >= C.twinLevel;
      towersGroup.add(g); gunners.push(g);
    });
  }
  if (fence.length) {
    fenceParts ??= buildFence(low);
    sign ??= signMaterial();
    const list = [['stone', mat.stone], ['post', mat.steel], ['dark', mat.dark], ['yellow', mat.yellow], ['white', mat.white], ['net', chain]];
    const spans=[],posts=[],signs=[],filled=new Set(fence),towers=new Set(active.map(t=>t.at));
    for(const at of fence){
      const p=slotPose(at),next=(at+1)%SLOTS;
      const start=towers.has(at)?1.8:0,end=p.len-(towers.has(next)?1.8:0);
      const center=(start+end)/2;
      spans.push(segment(p,center,end-start));
      if(!start)posts.push(segment(p,0,1));
      if(!filled.has(next)&&!towers.has(next))posts.push(segment(p,end,1));
      if(at%3===1)signs.push(segment(p,center,1,.08));
    }
    for (const [k, m] of [...list,['sign',sign]]) {
      const parts=k==='sign'?signs:['post','yellow','white'].includes(k)?posts:spans;
      if(!parts.length)continue;
      const mesh = new T.InstancedMesh(fenceParts[k],m,parts.length);
      parts.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.castShadow = k !== 'net' && k !== 'sign'; mesh.receiveShadow = true; fenceGroup.add(mesh);
    }
  }
}
function segment(p,d,width,out=0){
  const o=new T.Object3D();
  o.position.set(p.x+d*p.dir[0]+out*p.out[0],0,p.z+d*p.dir[1]+out*p.out[1]);
  o.rotation.y=-Math.atan2(p.dir[1],p.dir[0]); o.scale.x=width;
  o.updateMatrix();return o.matrix;
}

// Огонь: каждая вышка раз в 20 с стреляет ~3 с, вышки со сдвигом; в остальное время пулемёт медленно осматривает сектор.
updaters.push(t => {
  for (const g of gunners) {
    const { turn, gun, flash, flash2, man } = g.userData, c = (t + g.userData.phase) % 20, firing = c < 3;
    turn.rotation.y = Math.sin(t * .25 + g.userData.phase) * .55;
    const pulse = firing && (Math.floor(t * 18) % 2 === 0);
    flash.visible = flash2.visible = pulse; flash.rotation.z = t * 40;
    gun.position.z = pulse ? .05 : 0; man.position.y = pulse ? -.015 : 0;
    if (firing && !g.userData.loud && g === gunners[0] && !document.hidden) { g.userData.loud = true; sound('gun'); }
    if (!firing) g.userData.loud = false;
  }
});

// Миниатюры для ленты: один кадр модели вышки или секций забора.
const thumbs = new Map();
export function wallThumb(kind) {
  if (thumbs.has(kind)) return thumbs.get(kind);
  const scene2 = new T.Scene(), g = new T.Group();
  if (kind === 'tower') {
    towerParts ??= buildTower();
    for (const [k, m] of [['frame', mat.steel], ['stone', mat.stone], ['dark', mat.dark], ['wood', mat.wood], ['lamp', mat.lamp]]) g.add(new T.Mesh(towerParts[k], m));
    const man = gunner(); man.position.y = towerParts.top + .22; g.add(man);
  } else {
    fenceParts ??= buildFence(false); sign ??= signMaterial();
    for (let i = 0; i < 3; i++) for (const [k, m] of [['stone', mat.stone], ['post', mat.steel], ['dark', mat.dark], ['yellow', mat.yellow], ['white', mat.white], ['net', chain]]) {
      const o = new T.Mesh(fenceParts[k], m); o.scale.x = ['post','yellow','white'].includes(k)?1:3; o.position.x = (i - 1) * 3; g.add(o);
    }
    const plate = new T.Mesh(fenceParts.sign, sign); plate.position.z = .3; g.add(plate);
  }
  scene2.add(g, new T.HemisphereLight(0xfff9ed, 0xb4bcc5, 1.9));
  const sun = new T.DirectionalLight(0xffe1ac, 2.2); sun.position.set(4, 8, 5); scene2.add(sun);
  const box3 = new T.Box3().setFromObject(g), c = box3.getCenter(new T.Vector3()), e = box3.getSize(new T.Vector3());
  g.position.sub(c);
  const W = 384, H = 288, r = Math.max(e.x, e.y, e.z) * .6, cam = new T.OrthographicCamera(-r * W / H, r * W / H, r, -r, .1, 200);
  cam.position.set(18, 12, 24); cam.lookAt(0, 0, 0);
  const target = new T.WebGLRenderTarget(W, H, { colorSpace: T.SRGBColorSpace, samples: 4 }), px = new Uint8Array(W * H * 4);
  const old = renderer.getRenderTarget(), color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
  try { renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.render(scene2, cam); renderer.readRenderTargetPixels(target, 0, 0, W, H, px); }
  finally { renderer.setRenderTarget(old); renderer.setClearColor(color, alpha); target.dispose(); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
  for (let i = 0; i < H; i++) img.data.set(px.subarray(i * W * 4, (i + 1) * W * 4), (H - 1 - i) * W * 4);
  ctx.putImageData(img, 0, 0); const url = cv.toDataURL('image/webp', .85); thumbs.set(kind, url); return url;
}

// Где стоит последняя секция забора или вышка: туда смотрит камера после постройки.
export function lastPose({ fence, slot }) {
  return slotPose(slot == null ? (24 + fence) % SLOTS : slot * 10);
}
