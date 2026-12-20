// Казарма: здание сзади (главный корпус с освещёнными воротами и эмблемой, слева крыло
// с крытым входом, справа полукруглая секция), спереди круглая беговая площадка,
// по которой непрерывно бегают солдаты. Слева спереди — сторожевая башня.
//
// Раскладка: группа стоит в точке (30, 30), arrange.js ищет её именно там и ставит
// в клетку (2, 0) фасадом (+z) к штабу. Всё содержимое держать в квадрате ±7.2.
//
// ВАЖНО про лёгкость: неподвижное СКЛЕЕНО — по одной детали на материал (списки L.*).
// Настоящих ламп нет — свечение сделано светящим цветом.
//
// Солдаты собраны кодом: готовые GLB-солдаты идут одной деталью без скелета,
// руки и ноги у них не шевелятся. Каждый солдат — 5 деталей (туловище со снаряжением,
// две руки, две ноги). Формы общие на всех, цвета зашиты в вершины (один материал).
// Автоматов у бегущих нет — убраны по просьбе.
// Солдаты создаются ОДИН раз и бегают бесконечно.
import { THREE, scene, M, shadowed, updaters } from './core.js';

export const barracks = new THREE.Group();
barracks.position.set(30, 0, 30);
scene.add(barracks);

// ---------- материалы ----------
const mSand = new THREE.MeshStandardMaterial({ color: 0xc8b993, roughness: 0.9, metalness: 0.05 });
const mGray = new THREE.MeshStandardMaterial({ color: 0xb7babb, roughness: 0.75, metalness: 0.15 });
const mOlive = new THREE.MeshStandardMaterial({ color: 0x66763f, roughness: 0.8, metalness: 0.1 });
const mDark = new THREE.MeshStandardMaterial({ color: 0x4b5056, roughness: 0.7, metalness: 0.3 });
const mWood = new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.9 });
const mGold = new THREE.MeshStandardMaterial({
  color: 0xe6bd45, emissive: 0x6a4a00, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.6
});
const mWarm = new THREE.MeshStandardMaterial({     // освещённые проёмы и окна
  color: 0xffe0a0, emissive: 0xffb440, emissiveIntensity: 0.9, roughness: 0.4
});
const mGlow = new THREE.MeshStandardMaterial({
  color: 0xffd98a, emissive: 0xffa828, emissiveIntensity: 1.0, roughness: 0.4, metalness: 0.1
});
const mTrack = new THREE.MeshStandardMaterial({ color: 0x4d5052, roughness: 0.95 });
const mPadIn = new THREE.MeshStandardMaterial({ color: 0x6a6d6e, roughness: 0.95 });
const lineMat = c => new THREE.MeshBasicMaterial({
  color: c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});
const mLineW = lineMat(0xe8e4d6), mLineY = lineMat(0xe0b52e);
const mRed = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
const mRedOff = new THREE.MeshBasicMaterial({ color: 0x4a1410 });
const mFlag = new THREE.MeshStandardMaterial({ color: 0x55653a, roughness: 0.9, side: THREE.DoubleSide });
const mSoldier = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 });

// ---------- помощники ----------
function merge(list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  for (const g of list) g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
// склейка с цветом в вершинах: список [геометрия, цвет]
function mergeColored(list) {
  const geo = merge(list.map(([g]) => g));
  const col = new Float32Array(geo.attributes.position.count * 3);
  let o = 0;
  const c = new THREE.Color();
  for (const [g, hex] of list) {
    const cnt = g.index ? g.index.count : g.attributes.position.count;
    c.setHex(hex);
    for (let i = 0; i < cnt; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
    o += cnt;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rod(list, a, b, r, seg = 6) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, dir.length(), seg, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  const mid = a.clone().addScaledVector(dir, 0.5);
  g.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  list.push(g);
}
function box(list, w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  list.push(g);
}
function starShape(R, r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? r : R;
    if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return s;
}
function star3d(list, R, r, x, y, z, depth = 0.1) {   // объёмная звезда лицом в +z
  const g = new THREE.ExtrudeGeometry(starShape(R, r), { depth, bevelEnabled: false });
  g.translate(x, y, z);
  list.push(g);
}
function ring(list, rIn, rOut, y, cz, seg = 56) {      // плоское кольцо на земле
  const g = new THREE.RingGeometry(rIn, rOut, seg);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, cz);
  list.push(g);
}

const L = {
  conc: [], sand: [], gray: [], olive: [], dark: [], wood: [], gold: [],
  warm: [], glow: [], track: [], padIn: [], lineW: [], lineY: [], yellow: []
};
const reds = [];
function redLight(x, y, z) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mRed);
  b.position.set(x, y, z);
  barracks.add(b);
  reds.push(b);
}

const Y0 = 0.3;           // верх плиты
box(L.conc, 14.4, Y0, 14.4, 0, Y0 / 2, 0);
box(L.dark, 14.7, 0.12, 14.7, 0, 0.06, 0);

// ==========================================================
// ГЛАВНЫЙ КОРПУС С ВОРОТАМИ (центр, сзади)
// ==========================================================
const MF = -3.4;          // фасад главного корпуса
const MH = 3.6;
box(L.sand, 6.4, MH, 3.6, 0, Y0 + MH / 2, -5.2);
box(L.dark, 6.52, 0.35, 3.72, 0, Y0 + 0.175, -5.2);
box(L.olive, 6.56, 0.5, 3.76, 0, Y0 + MH - 0.2, -5.2);
for (const sx of [-1, 1]) box(L.dark, 0.36, MH + 0.1, 0.36, sx * 3.2, Y0 + MH / 2, MF);

// портал ворот: два пилона и перемычка, внутри освещённый проём
for (const s of [-1, 1]) {
  box(L.dark, 1.0, 3.0, 1.0, s * 1.9, Y0 + 1.5, MF + 0.5);
  box(L.glow, 0.16, 0.9, 0.1, s * 1.9, Y0 + 1.4, MF + 1.04);       // фонари на пилонах
  for (let i = 0; i < 3; i++) box(L.yellow, 0.9, 0.16, 0.04, s * 1.9, Y0 + 0.2 + i * 0.3, MF + 1.02);
}
box(L.olive, 4.8, 0.9, 1.1, 0, Y0 + 3.45, MF + 0.5);
box(L.glow, 2.6, 0.12, 0.08, 0, Y0 + 3.08, MF + 1.06);
box(L.warm, 2.8, 2.7, 0.08, 0, Y0 + 1.35, MF + 0.04);               // свет внутри
box(L.conc, 2.8, 0.06, 1.0, 0, Y0 + 0.03, MF + 0.5);
for (const x of [-0.75, 0.75]) box(L.dark, 0.9, 1.1, 0.25, x, Y0 + 0.55, MF + 0.2); // койки внутри

// эмблема: парапет над воротами, золотая звезда с крыльями
box(L.olive, 4.0, 1.5, 0.5, 0, Y0 + MH + 0.65, MF - 0.25);
box(L.dark, 3.4, 1.15, 0.06, 0, Y0 + MH + 0.65, MF + 0.03);
star3d(L.gold, 0.55, 0.23, 0, Y0 + MH + 0.65, MF + 0.05);
for (const s of [-1, 1]) {
  [[0.95, 0.12], [0.78, -0.06], [0.6, -0.24]].forEach(([len, dy]) => {
    box(L.gold, len, 0.11, 0.05, s * (0.55 + len / 2), Y0 + MH + 0.68 + dy, MF + 0.09);
  });
}
// окна по сторонам от ворот
for (const s of [-1, 1]) {
  box(L.dark, 0.6, 1.3, 0.08, s * 2.75, Y0 + 1.8, MF + 0.04);
  box(L.warm, 0.46, 1.14, 0.1, s * 2.75, Y0 + 1.8, MF + 0.07);
}
// крыша: вентиляция, антенна, флагшток
const RT = Y0 + MH + 0.05;
box(L.dark, 1.2, 0.55, 0.9, -1.8, RT + 0.27, -6.1);
box(L.glow, 0.9, 0.08, 0.06, -1.8, RT + 0.3, -5.63);
box(L.gray, 0.9, 0.7, 0.9, 1.7, RT + 0.35, -6.2);
for (let i = 0; i < 3; i++) box(L.dark, 0.8, 0.06, 0.1, 1.7, RT + 0.72, -6.5 + i * 0.3);
rod(L.dark, V(2.7, RT, -6.5), V(2.7, RT + 2.4, -6.5), 0.08);
redLight(2.7, RT + 2.52, -6.5);
rod(L.dark, V(-2.7, RT, -4.2), V(-2.7, RT + 2.8, -4.2), 0.07);

const flag = new THREE.Group();
flag.position.set(-2.7, RT + 2.75, -4.2);
barracks.add(flag);
{
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.85, 4, 1), mFlag);
  cloth.position.set(0.72, -0.4, 0);
  flag.add(cloth);
  const fs = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.22, 0.09), { depth: 0.02, bevelEnabled: false }), mGold);
  fs.position.set(0.72, -0.4, 0.005);
  flag.add(fs);
}

// ==========================================================
// ЛЕВОЕ КРЫЛО С КРЫТЫМ ВХОДОМ
// ==========================================================
const LF = -3.8;
box(L.sand, 3.8, 2.6, 3.2, -5.1, Y0 + 1.3, -5.4);
box(L.dark, 3.92, 0.35, 3.32, -5.1, Y0 + 0.175, -5.4);
box(L.olive, 3.96, 0.45, 3.36, -5.1, Y0 + 2.45, -5.4);
box(L.dark, 0.36, 2.7, 0.36, -7.0, Y0 + 1.35, LF);
for (const x of [-6.35, -3.85]) {
  box(L.dark, 0.9, 0.85, 0.08, x, Y0 + 1.45, LF + 0.04);
  box(L.warm, 0.76, 0.7, 0.1, x, Y0 + 1.45, LF + 0.07);
}
box(L.dark, 0.95, 1.75, 0.08, -5.1, Y0 + 0.875, LF + 0.04);
box(L.warm, 0.75, 1.6, 0.1, -5.1, Y0 + 0.8, LF + 0.07);
box(L.olive, 1.7, 0.15, 1.1, -5.1, Y0 + 1.95, LF + 0.55);           // навес над входом
box(L.glow, 1.0, 0.08, 0.08, -5.1, Y0 + 1.86, LF + 1.06);
for (const s of [-1, 1]) rod(L.dark, V(-5.1 + s * 0.75, Y0, LF + 1.0), V(-5.1 + s * 0.75, Y0 + 1.9, LF + 1.0), 0.06, 4);

// ==========================================================
// ПРАВАЯ ПОЛУКРУГЛАЯ СЕКЦИЯ С ОТКРЫТЫМИ ВОРОТАМИ
// ==========================================================
const HX = 5.1, HZc = -5.1, HD = 3.8, HR = 1.9;
const HF = HZc + HD / 2;   // -3.2
const HY = Y0 + 1.0;       // ось арки
box(L.sand, 3.8, 1.0, HD, HX, Y0 + 0.5, HZc);
{
  const g = new THREE.CylinderGeometry(HR, HR, HD, 14, 1, true, Math.PI / 2, Math.PI);
  g.rotateX(Math.PI / 2);
  g.translate(HX, HY, HZc);
  L.olive.push(g);
  for (const [z, ry] of [[HF, 0], [HZc - HD / 2, Math.PI]]) {        // торцы-полукруги
    const c = new THREE.CircleGeometry(HR, 14, 0, Math.PI);
    c.rotateY(ry);
    c.translate(HX, HY, z);
    L.gray.push(c);
  }
  for (const z of [HZc - 1.5, HZc, HZc + 1.5]) {                       // рёбра арки
    const r = new THREE.TorusGeometry(HR + 0.03, 0.08, 4, 12, Math.PI);
    r.translate(HX, HY, z);
    L.dark.push(r);
  }
}
box(L.dark, 2.1, 2.0, 0.12, HX, Y0 + 1.0, HF + 0.06);
box(L.warm, 1.8, 1.8, 0.08, HX, Y0 + 0.9, HF + 0.14);
box(L.glow, 1.5, 0.12, 0.08, HX, Y0 + 2.25, HF + 0.05);
for (const x of [-0.45, 0.45]) box(L.dark, 0.55, 0.75, 0.06, HX + x, Y0 + 0.375, HF + 0.22);
box(L.dark, 0.08, 0.6, 1.4, HX + 1.94, Y0 + 0.55, HZc);
box(L.warm, 0.1, 0.45, 1.2, HX + 1.96, Y0 + 0.55, HZc);

// ==========================================================
// СТОРОЖЕВАЯ БАШНЯ (слева спереди)
// ==========================================================
const TWX = -5.7, TWZ = -1.0;
box(L.gray, 1.5, 4.0, 1.5, TWX, Y0 + 2.0, TWZ);
box(L.olive, 1.6, 0.6, 1.6, TWX, Y0 + 0.3, TWZ);
box(L.olive, 0.9, 1.6, 0.05, TWX, Y0 + 2.4, TWZ + 0.77);              // знамя
star3d(L.gold, 0.28, 0.12, TWX, Y0 + 2.55, TWZ + 0.79, 0.04);
box(L.dark, 2.2, 0.2, 2.2, TWX, Y0 + 4.1, TWZ);
box(L.sand, 1.8, 1.0, 1.8, TWX, Y0 + 4.7, TWZ);
box(L.warm, 1.84, 0.42, 1.84, TWX, Y0 + 4.8, TWZ);
for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(L.dark, 0.18, 1.0, 0.18, TWX + sx * 0.9, Y0 + 4.7, TWZ + sz * 0.9);
box(L.dark, 2.3, 0.25, 2.3, TWX, Y0 + 5.33, TWZ);
{
  const y = Y0 + 4.65, e = 1.05;
  const c = [[-e, -e], [e, -e], [e, e], [-e, e]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
    rod(L.dark, V(TWX + ax, y, TWZ + az), V(TWX + bx, y, TWZ + bz), 0.05, 4);
    rod(L.dark, V(TWX + ax, Y0 + 4.2, TWZ + az), V(TWX + ax, y, TWZ + az), 0.05, 4);
  }
}
rod(L.dark, V(TWX + 0.7, Y0 + 5.45, TWZ - 0.7), V(TWX + 0.7, Y0 + 6.4, TWZ - 0.7), 0.05);
redLight(TWX + 0.7, Y0 + 6.5, TWZ - 0.7);

const searchlight = new THREE.Group();          // поворачивающийся прожектор на крыше
searchlight.position.set(TWX - 0.2, Y0 + 5.6, TWZ + 0.1);
barracks.add(searchlight);
{
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.55), mDark));
  searchlight.add(body);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.06), mGlow);
  lens.position.z = 0.3;
  searchlight.add(lens);
}

// ==========================================================
// БЕГОВАЯ ПЛОЩАДКА (спереди)
// ==========================================================
const TC = 2.6;                      // центр площадки по z
const R_IN = 2.9, R_OUT = 4.15;      // беговая дорожка
const LANES = [3.22, 3.83];          // две полосы
const FR = 4.55;                     // ограждение

ring(L.track, R_IN, R_OUT, Y0 + 0.02, TC);
ring(L.padIn, 0, R_IN, Y0 + 0.02, TC, 40);
ring(L.lineY, R_IN - 0.05, R_IN + 0.05, Y0 + 0.04, TC);
ring(L.lineY, R_OUT - 0.05, R_OUT + 0.05, Y0 + 0.04, TC);
ring(L.lineW, 3.5, 3.56, Y0 + 0.04, TC);
ring(L.lineW, 1.75, 1.85, Y0 + 0.04, TC, 40);
{
  const g = new THREE.ShapeGeometry(starShape(1.25, 0.5));
  g.rotateX(-Math.PI / 2);
  g.translate(0, Y0 + 0.04, TC);
  L.lineW.push(g);
}
box(L.lineW, 1.2, 0.01, 0.14, 0, Y0 + 0.04, TC + 3.52);              // стартовая черта

// ограждение по кругу с проходами к воротам и к штабу
{
  const N = 32;
  const P = i => {
    const a = (i / N) * Math.PI * 2;
    return [Math.cos(a) * FR, TC + Math.sin(a) * FR, a];
  };
  const gap = a => {
    const d = x => Math.abs(Math.atan2(Math.sin(a - x), Math.cos(a - x)));
    return d(-Math.PI / 2) < 0.32 || d(Math.PI / 2) < 0.22;
  };
  for (let i = 0; i < N; i++) {
    const [x0, z0] = P(i), [x1, z1, a1] = P(i + 1);
    const mid = (((i + 0.5) / N) * Math.PI * 2);
    if (gap(mid)) continue;
    for (const y of [0.45, 0.85]) rod(L.dark, V(x0, Y0 + y, z0), V(x1, Y0 + y, z1), 0.05, 4);
    rod(L.dark, V(x0, Y0, z0), V(x0, Y0 + 0.9, z0), 0.06, 4);
    if (gap(a1 + Math.PI / N)) rod(L.dark, V(x1, Y0, z1), V(x1, Y0 + 0.9, z1), 0.06, 4);
  }
}

// фонарные столбы у площадки
for (const [x, z] of [[-4.7, 6.7], [4.7, 6.7], [5.4, -1.4]]) {
  box(L.dark, 0.4, 0.3, 0.4, x, Y0 + 0.15, z);
  rod(L.dark, V(x, Y0, z), V(x, Y0 + 2.2, z), 0.08);
  box(L.dark, 0.44, 0.12, 0.44, x, Y0 + 2.25, z);
  box(L.glow, 0.34, 0.4, 0.34, x, Y0 + 2.5, z);
  box(L.dark, 0.46, 0.1, 0.46, x, Y0 + 2.75, z);
}

// ==========================================================
// ДЕТАЛИ: ящики, скамьи, барьеры
// ==========================================================
function crate(x, z, w = 1.1, h = 0.7, d = 0.8, y = Y0) {
  box(L.olive, w, h, d, x, y + h / 2, z);
  box(L.dark, w + 0.06, 0.08, d + 0.06, x, y + h, z);
  box(L.yellow, w * 0.35, 0.1, 0.03, x, y + h * 0.55, z + d / 2 + 0.01);
}
crate(6.1, 5.6); crate(6.1, 5.6, 0.9, 0.55, 0.7, Y0 + 0.74);
crate(6.3, 4.4, 0.9, 0.6, 0.8);
crate(-6.3, 6.2); crate(-2.6, -2.2, 0.9, 0.6, 0.7);

for (const z of [0.8, 2.6]) {                                          // скамьи
  box(L.wood, 0.5, 0.1, 1.5, 6.2, Y0 + 0.45, z);
  for (const dz of [-0.6, 0.6]) box(L.dark, 0.4, 0.4, 0.08, 6.2, Y0 + 0.2, z + dz);
}
for (const [x, z] of [[-6.1, 3.6], [-5.4, 4.9]]) {                      // тренировочные барьеры
  for (const dx of [-0.45, 0.45]) rod(L.dark, V(x + dx, Y0, z), V(x + dx, Y0 + 0.7, z), 0.05, 4);
  box(L.yellow, 1.0, 0.12, 0.1, x, Y0 + 0.65, z);
}

// ==========================================================
// СКЛЕИВАЕМ НЕПОДВИЖНОЕ
// ==========================================================
const add = (list, mat, shadow = true) => {
  const m = new THREE.Mesh(merge(list), mat);
  if (shadow) shadowed(m); else m.receiveShadow = true;
  barracks.add(m);
};
add(L.conc, M.concrete);
add(L.sand, mSand);
add(L.gray, mGray);
add(L.olive, mOlive);
add(L.dark, mDark);
add(L.wood, mWood);
add(L.gold, mGold);
add(L.yellow, M.yellow);
add(L.track, mTrack, false);
add(L.padIn, mPadIn, false);
barracks.add(new THREE.Mesh(merge(L.lineW), mLineW));
barracks.add(new THREE.Mesh(merge(L.lineY), mLineY));
barracks.add(new THREE.Mesh(merge(L.warm), mWarm));
barracks.add(new THREE.Mesh(merge(L.glow), mGlow));

// ==========================================================
// БЕГУЩИЕ СОЛДАТЫ
// ==========================================================
// цвета солдата: светлая олива, чтобы не сливались с тёмной дорожкой
const C = {
  uniform: 0x8a9a52, pants: 0x75844a, vest: 0x56632f, helmet: 0x5f7033,
  pack: 0x7a6c44, roll: 0x9c8b5c, belt: 0x3c3526, skin: 0xd8ad80, boots: 0x2a2520
};
const G = (g, x, y, z) => { g.translate(x, y, z); return g; };

// туловище со снаряжением — одна общая геометрия на всех
const bodyGeo = (() => {
  const helmet = new THREE.SphereGeometry(0.255, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const roll = new THREE.CylinderGeometry(0.09, 0.09, 0.46, 8);
  roll.rotateZ(Math.PI / 2);
  return mergeColored([
    [G(new THREE.BoxGeometry(0.56, 0.78, 0.34), 0, 1.36, 0), C.uniform],
    [G(new THREE.BoxGeometry(0.6, 0.48, 0.4), 0, 1.44, 0), C.vest],
    [G(new THREE.BoxGeometry(0.6, 0.1, 0.38), 0, 1.0, 0), C.belt],
    [G(new THREE.BoxGeometry(0.44, 0.52, 0.26), 0, 1.42, -0.32), C.pack],
    [G(roll, 0, 1.74, -0.32), C.roll],
    [G(new THREE.BoxGeometry(0.14, 0.12, 0.14), 0, 1.79, 0), C.skin],       // шея
    [G(new THREE.SphereGeometry(0.2, 10, 8), 0, 1.97, 0.01), C.skin],
    [G(helmet, 0, 2.0, 0), C.helmet],
    [G(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12), 0, 2.0, 0), C.helmet]
  ]);
})();
const armGeo = mergeColored([
  [G(new THREE.BoxGeometry(0.18, 0.62, 0.18), 0, -0.31, 0), C.uniform],
  [G(new THREE.BoxGeometry(0.15, 0.15, 0.15), 0, -0.66, 0.02), C.skin]
]);
const legGeo = mergeColored([
  [G(new THREE.BoxGeometry(0.21, 0.8, 0.22), 0, -0.4, 0), C.pants],
  [G(new THREE.BoxGeometry(0.24, 0.17, 0.36), 0, -0.87, 0.06), C.boots]
]);

function soldier() {
  const s = new THREE.Group();
  const rig = new THREE.Group();          // наклон корпуса вперёд на бегу
  rig.rotation.x = 0.14;
  s.add(rig);
  const body = new THREE.Mesh(bodyGeo, mSoldier);
  body.castShadow = true;
  rig.add(body);
  const limbs = {};
  for (const [name, geo, x, y] of [
    ['armL', armGeo, -0.37, 1.68], ['armR', armGeo, 0.37, 1.68],
    ['legL', legGeo, -0.15, 0.97], ['legR', legGeo, 0.15, 0.97]
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    pivot.add(new THREE.Mesh(geo, mSoldier));
    rig.add(pivot);
    limbs[name] = pivot;
  }
  s.userData.limbs = limbs;
  s.scale.setScalar(1.15);
  return s;
}

const runners = [];
const RUNNERS = 8;
for (let i = 0; i < RUNNERS; i++) {
  const s = soldier();
  s.userData.offset = (i / RUNNERS) * Math.PI * 2;
  s.userData.r = LANES[i % 2];
  barracks.add(s);
  runners.push(s);
}

// ==========================================================
// АНИМАЦИЯ
// ==========================================================
updaters.push(t => {
  if(scene.userData.sectorV2)return;
  // все бегут с одной угловой скоростью, поэтому никогда не сталкиваются
  const speed = 0.4;
  for (const s of runners) {
    const a = s.userData.offset + t * speed;
    const r = s.userData.r;
    s.position.set(Math.cos(a) * r, Y0, TC + Math.sin(a) * r);
    s.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));         // лицом по ходу движения

    const ph = t * 9 + s.userData.offset * 3;
    const swing = Math.sin(ph) * 0.85;
    const Lm = s.userData.limbs;
    Lm.legL.rotation.x = swing;
    Lm.legR.rotation.x = -swing;
    Lm.armL.rotation.x = -swing * 0.8;
    Lm.armR.rotation.x = swing * 0.8;
    s.position.y = Y0 + Math.abs(Math.cos(ph)) * 0.07;
  }

  flag.rotation.y = Math.sin(t * 1.4) * 0.25;
  searchlight.rotation.y = Math.sin(t * 0.5) * 1.3;
  mGlow.emissiveIntensity = 0.95 + Math.sin(t * 1.2) * 0.12;
  for (let i = 0; i < reds.length; i++) {
    reds[i].material = Math.sin(t * 2.6 + i * 2.3) > 0 ? mRed : mRedOff;
  }
});

// Reuse the existing body and pivot geometry, three draws per squad.
export function drill(group,offset){
 const batches=[bodyGeo,armGeo,legGeo].map((geometry,i)=>{
  const batch=new THREE.InstancedMesh(geometry,mSoldier,RUNNERS*(i?2:1));
  batch.name=['patrol','arms','legs'][i];
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.45,TC),5.6);
  group.add(batch);
  return batch;
 });
 const root=new THREE.Object3D(),limb=new THREE.Object3D();
 root.scale.setScalar(1.15);
 return time=>{
  for(let i=0;i<RUNNERS;i++){
   const lane=LANES[i%2],angle=offset+i*2*Math.PI/RUNNERS+time*.4;
   const stride=time*4.6+i*2.3,swing=.38*Math.sin(stride);
   root.position.set(Math.cos(angle)*lane,Y0+.04*Math.abs(Math.cos(stride)),TC+Math.sin(angle)*lane);
   root.rotation.set(.04,-angle,0,'YXZ');root.updateMatrix();
   batches[0].setMatrixAt(i,root.matrix);
   for(let j=0;j<2;j++){
    const side=j?1:-1;
    for(let part=1;part<=2;part++){
     limb.position.set(side*(part===1 ? .37 : .15),part===1?1.68:.97,0);
     limb.rotation.x=side*swing*(part===1?-.8:1);
     limb.updateMatrix();
     batches[part].setMatrixAt(2*i+j,limb.matrix.premultiply(root.matrix));
    }
   }
  }
  for(const batch of batches)batch.instanceMatrix.needsUpdate=true;
 };
}
export function paradeGround(){
 const group=new THREE.Group();
 for(const node of barracks.children){
  if(node.userData.limbs)continue;
  const part=node.clone();
  if(node===flag)part.name='flag';
  if(node===searchlight)part.name='lamp';
  group.add(part);
 }
 return group;
}
