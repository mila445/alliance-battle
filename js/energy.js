// Энергия базы: три установки, в каждой — ОДИН белый ветряк и внешняя система накопления
// энергии (аккумуляторные шкафы, ёмкости, трансформатор, распределительный блок, кабели).
// Зданий нет — так по ТЗ.
//
// РАЗМЕР ВЕТРЯКА НЕ МЕНЯТЬ: ось ротора на высоте 12, концы лопастей на радиусе ~4.8,
// в arrange.js размер 7. Площадка 7.6 вписана в ту же клетку.
//
// Фасад (сторона оборудования и лицо ротора) — +z. Ветряк сдвинут назад (z = -1.6).
// ВАЖНО про лёгкость: геометрии строятся ОДИН раз и делятся между тремя установками,
// неподвижное склеено. Настоящих ламп нет.
// Камера игры смотрит сверху: верхние грани шкафов делать светлыми, иначе они кажутся чёрными.
import { THREE, scene, M, shadowed, updaters } from './core.js';

// ---------- материалы ----------
// белый с лёгким самосвечением: под тёплым пустынным светом иначе выходит бежевым
const mWhite = new THREE.MeshStandardMaterial({
  color: 0xf6f6f2, emissive: 0x2e2e2c, roughness: 0.5, metalness: 0.05
});
const mLight = new THREE.MeshStandardMaterial({ color: 0xcdd1d4, roughness: 0.6, metalness: 0.2 });
const mSilver = new THREE.MeshStandardMaterial({ color: 0xc4cad0, roughness: 0.35, metalness: 0.6 });
const mGraph = new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.7, metalness: 0.3 });
const mPad = new THREE.MeshStandardMaterial({ color: 0xa9a8a2, roughness: 0.95 });
const mTip = new THREE.MeshStandardMaterial({ color: 0xd8432e, roughness: 0.6 });
const mBlue = new THREE.MeshStandardMaterial({
  color: 0x9fe4ff, emissive: 0x1e9fe6, emissiveIntensity: 1.0, roughness: 0.3
});
const mCharge = new THREE.MeshBasicMaterial({ color: 0x6fd8ff });
const mGlow = new THREE.MeshStandardMaterial({
  color: 0xffe0a0, emissive: 0xffa830, emissiveIntensity: 0.9, roughness: 0.4
});
const mLineY = new THREE.MeshStandardMaterial({
  color: 0xd9b23a, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});
const mRed = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
const mRedOff = new THREE.MeshBasicMaterial({ color: 0x4a1410 });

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
function cyl(list, rt, rb, h, seg, x, y, z) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  list.push(g);
}
function ball(list, r, x, y, z) {
  const g = new THREE.SphereGeometry(r, 8, 6);
  g.translate(x, y, z);
  list.push(g);
}

const Y0 = 0.25;           // верх площадки
const TZ = -1.6;           // ветряк сдвинут назад, оборудование — спереди
const HUB_Y = 12;          // высота оси ротора (как было)

// ==========================================================
// НЕПОДВИЖНАЯ ЧАСТЬ — строится один раз
// ==========================================================
const L = { pad: [], white: [], light: [], silver: [], graph: [], blue: [], glow: [], lineY: [] };

// площадка, бордюр, разметка
box(L.pad, 7.6, Y0, 7.6, 0, Y0 / 2, 0);
box(L.graph, 7.8, 0.1, 7.8, 0, 0.05, 0);
{
  const g = new THREE.RingGeometry(1.95, 2.08, 8);                    // жёлтый восьмиугольник вокруг основания
  g.rotateX(-Math.PI / 2);
  g.translate(0, Y0 + 0.01, TZ);
  L.lineY.push(g);
}
box(L.lineY, 6.8, 0.01, 0.1, 0, Y0 + 0.01, 3.55);

// основание башни: восьмигранная плита, кольцо, четыре белых опорных ребра
cyl(L.light, 1.55, 1.7, 0.45, 8, 0, Y0 + 0.225, TZ);
cyl(L.graph, 1.25, 1.3, 0.2, 8, 0, Y0 + 0.55, TZ);
cyl(L.white, 0.95, 1.05, 0.35, 12, 0, Y0 + 0.82, TZ);
cyl(L.blue, 0.82, 0.82, 0.1, 16, 0, Y0 + 1.03, TZ);
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4;
  const g = new THREE.BoxGeometry(0.18, 0.9, 0.75);
  g.translate(0, 0, 0.75);
  g.rotateY(a);
  g.translate(0, Y0 + 0.9, TZ);
  L.white.push(g);
}

// башня: белая, с плавным сужением (высота и толщина как у старой)
cyl(L.white, 0.35, 0.62, 10.8, 16, 0, 0.8 + 10.8 / 2 + 0.2, TZ);
for (const y of [4.2, 7.8]) cyl(L.light, 0.56 - y * 0.019, 0.57 - y * 0.019, 0.08, 16, 0, y, TZ);   // швы секций
box(L.graph, 0.3, 0.55, 0.06, 0, 1.6, TZ + 0.6);                          // дверь в башне
cyl(L.graph, 0.42, 0.42, 0.3, 16, 0, 11.6, TZ);                            // поворотный узел
cyl(L.blue, 0.43, 0.43, 0.06, 16, 0, 11.48, TZ);

// гондола: белая, скруглённая сзади
box(L.white, 0.95, 0.85, 1.9, 0, HUB_Y, TZ - 0.05);
{
  const back = new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  back.scale(1, 0.9, 0.7);
  back.rotateX(-Math.PI / 2);
  back.translate(0, HUB_Y, TZ - 1.0);
  L.white.push(back);
}
box(L.graph, 0.97, 0.1, 1.92, 0, HUB_Y - 0.3, TZ - 0.05);
box(L.light, 0.5, 0.18, 0.6, 0, HUB_Y + 0.5, TZ - 0.5);                   // блок на крыше гондолы
rod(L.graph, V(0.2, HUB_Y + 0.42, TZ - 0.85), V(0.2, HUB_Y + 0.95, TZ - 0.85), 0.03, 4); // датчик ветра

// ---------- аккумуляторные шкафы: 2 ряда по 3 ----------
const CAB_W = 0.85, CAB_H = 1.4, CAB_D = 0.9;
const CAB_X = [1.0, 1.95, 2.9], CAB_Z = [0.55, 1.8];
const chargeParts = [];
const BAR_Y = Y0 + 0.3, BAR_H = 0.85;          // полосы заряда растут снизу вверх
for (const z of CAB_Z) {
  box(L.graph, CAB_X.length * 0.95 + 0.1, 0.15, CAB_D + 0.1, 1.95, Y0 + 0.075, z);   // общий цоколь ряда
  for (const x of CAB_X) {
    const y0 = Y0 + 0.15, f = z + CAB_D / 2;
    box(L.white, CAB_W, CAB_H, CAB_D, x, y0 + CAB_H / 2, z);
    box(L.light, CAB_W + 0.04, 0.08, CAB_D + 0.04, x, y0 + CAB_H + 0.04, z);           // светлая крышка
    box(L.graph, 0.5, 0.06, 0.3, x, y0 + CAB_H + 0.11, z - 0.15);                      // тёмная решётка на крышке
    box(L.graph, 0.42, 1.1, 0.04, x - 0.12, y0 + 0.62, f + 0.02);                      // тёмная панель
    box(L.blue, 0.05, 0.9, 0.03, x + 0.2, y0 + 0.62, f + 0.02);                        // голубая полоса
    box(L.light, 0.22, 0.14, 0.03, x + 0.2, y0 + 1.22, f + 0.02);                      // табличка
    for (let i = 0; i < 4; i++) box(L.graph, 0.04, 0.5, 0.05, x + CAB_W / 2 + 0.02, y0 + 0.75, z - 0.27 + i * 0.13); // вентрешётка сбоку
    // полоса заряда внутри тёмной панели (анимируется высотой)
    const g = new THREE.BoxGeometry(0.28, BAR_H, 0.03);
    g.translate(x - 0.12, BAR_H / 2, f + 0.05);
    chargeParts.push(g);
  }
}
const chargeGeo = merge(chargeParts);

// ---------- цилиндрические ёмкости (модульные накопители) ----------
for (const [x, z, r, h] of [[-2.55, 0.55, 0.58, 1.6], [-1.4, 0.35, 0.45, 1.25]]) {
  cyl(L.graph, r + 0.08, r + 0.08, 0.15, 14, x, Y0 + 0.075, z);
  cyl(L.silver, r, r, h, 14, x, Y0 + 0.15 + h / 2, z);
  {
    const d = new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    d.scale(1, 0.45, 1);
    d.translate(x, Y0 + 0.15 + h, z);
    L.silver.push(d);
  }
  cyl(L.blue, r + 0.02, r + 0.02, 0.09, 14, x, Y0 + 0.15 + h * 0.62, z);
  cyl(L.graph, r + 0.03, r + 0.03, 0.06, 14, x, Y0 + 0.15 + h * 0.25, z);
  cyl(L.graph, 0.12, 0.12, 0.12, 8, x, Y0 + 0.15 + h + r * 0.45 + 0.04, z);
}

// ---------- трансформатор ----------
const TRX = -2.3, TRZ = 2.35;
box(L.graph, 1.3, 0.12, 1.0, TRX, Y0 + 0.06, TRZ);
box(L.light, 1.1, 0.9, 0.8, TRX, Y0 + 0.57, TRZ);
for (let i = 0; i < 5; i++) box(L.graph, 0.05, 0.75, 0.95, TRX - 0.44 + i * 0.22, Y0 + 0.55, TRZ);  // рёбра охлаждения
for (const dx of [-0.3, 0, 0.3]) {                                                                 // изоляторы
  cyl(L.white, 0.07, 0.09, 0.4, 8, TRX + dx, Y0 + 1.22, TRZ);
  for (let k = 0; k < 3; k++) cyl(L.white, 0.13, 0.13, 0.03, 8, TRX + dx, Y0 + 1.1 + k * 0.11, TRZ);
}
box(L.glow, 0.24, 0.12, 0.03, TRX + 0.35, Y0 + 0.85, TRZ + 0.42);

// ---------- распределительный блок (общий узел) с панелью управления ----------
const DBX = -0.55, DBZ = 2.75;
box(L.white, 0.95, 0.85, 0.6, DBX, Y0 + 0.425, DBZ);
box(L.light, 0.99, 0.07, 0.64, DBX, Y0 + 0.885, DBZ);
box(L.graph, 0.6, 0.36, 0.03, DBX, Y0 + 0.5, DBZ + 0.31);
box(L.blue, 0.48, 0.24, 0.03, DBX, Y0 + 0.5, DBZ + 0.33);

// ---------- кабельные каналы и трубы ----------
box(L.graph, 0.34, 0.06, 2.6, -0.15, Y0 + 0.03, 1.15);              // от основания к узлу
box(L.graph, 4.9, 0.06, 0.3, 0.3, Y0 + 0.03, 3.25);                 // от узла к трансформатору и шкафам
box(L.graph, 0.3, 0.06, 1.0, 2.75, Y0 + 0.03, 2.7);
for (let i = 0; i < 7; i++) box(L.light, 0.36, 0.03, 0.05, -0.15, Y0 + 0.065, 0.05 + i * 0.36);   // крышки канала
const PY = Y0 + 0.55;
rod(L.silver, V(-0.45, PY, TZ + 1.35), V(-1.4, PY, 0.35), 0.08, 8);        // основание → ёмкость
rod(L.silver, V(-1.85, PY + 0.25, 0.4), V(-2.0, PY + 0.25, 0.5), 0.08, 8);  // ёмкость → ёмкость
rod(L.silver, V(-0.95, PY + 0.25, 0.35), V(0.5, PY + 0.25, 0.35), 0.08, 8); // ёмкости → шкафы
rod(L.graph, V(0.45, PY - 0.1, TZ + 1.4), V(0.5, PY - 0.1, 0.1), 0.07, 6);  // кабель основание → шкафы
rod(L.graph, V(0.5, PY - 0.1, 0.1), V(0.5, Y0 + 0.15, 0.1), 0.07, 6);
for (const [x, y, z] of [[-1.4, PY, 0.35], [0.5, PY + 0.25, 0.35], [0.5, PY - 0.1, 0.1]]) ball(L.silver, 0.12, x, y, z);
rod(L.graph, V(TRX + 0.55, Y0 + 0.5, TRZ), V(DBX - 0.48, Y0 + 0.5, DBZ - 0.1), 0.06, 6);  // трансформатор → узел

// ---------- ограждение и фонари по углам ----------
{
  const e = 3.65;
  const sides = [[[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [0.7, e]], [[-0.7, e], [-e, e]], [[-e, e], [-e, -e]]];
  for (const [[x0, z0], [x1, z1]] of sides) {
    for (const y of [0.35, 0.65]) rod(L.graph, V(x0, Y0 + y, z0), V(x1, Y0 + y, z1), 0.035, 4);
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.2));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
      box(L.light, 0.14, 0.75, 0.14, x, Y0 + 0.375, z);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * e, z = sz * e;
    box(L.graph, 0.24, 1.5, 0.24, x, Y0 + 0.75, z);
    box(L.glow, 0.26, 0.26, 0.26, x, Y0 + 1.63, z);
    box(L.graph, 0.32, 0.07, 0.32, x, Y0 + 1.8, z);
  }
}

const STATIC = [
  [merge(L.pad), mPad, false],
  [merge(L.white), mWhite, true],
  [merge(L.light), mLight, true],
  [merge(L.silver), mSilver, true],
  [merge(L.graph), mGraph, true],
  [merge(L.lineY), mLineY, false],
  [merge(L.blue), mBlue, false],
  [merge(L.glow), mGlow, false]
];

// ---------- ротор: обтекатель и три лопасти (длина как у старых: концы на радиусе 4.8) ----------
const ROT_Z = TZ + 1.25;
const rotorWhite = [], rotorTip = [], rotorGraph = [];
{
  const spinner = new THREE.ConeGeometry(0.42, 0.75, 14);
  spinner.rotateX(Math.PI / 2);
  spinner.translate(0, 0, 0.3);
  rotorWhite.push(spinner);
  const ring = new THREE.CylinderGeometry(0.44, 0.44, 0.16, 14);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 0, -0.12);
  rotorGraph.push(ring);
  // лопасть в плане: шире у корня, узкая к концу
  const shape = new THREE.Shape();
  shape.moveTo(-0.12, 0.3);
  shape.lineTo(0.26, 0.9);
  shape.lineTo(0.12, 4.8);
  shape.lineTo(-0.06, 4.8);
  shape.lineTo(-0.16, 0.9);
  shape.lineTo(-0.12, 0.3);
  const tipShape = new THREE.Shape();
  tipShape.moveTo(0.135, 4.35);
  tipShape.lineTo(0.12, 4.8);
  tipShape.lineTo(-0.06, 4.8);
  tipShape.lineTo(-0.075, 4.35);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const b = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
    b.translate(0, 0, -0.04);
    b.rotateY(0.25);                // угол установки лопасти
    b.rotateZ(a);
    rotorWhite.push(b);
    const t = new THREE.ExtrudeGeometry(tipShape, { depth: 0.1, bevelEnabled: false });
    t.translate(0, 0, -0.05);
    t.rotateY(0.25);
    t.rotateZ(a);
    rotorTip.push(t);
    const root = new THREE.CylinderGeometry(0.11, 0.13, 0.45, 8);  // крепление лопасти
    root.translate(0, 0.42, 0);
    root.rotateZ(a);
    rotorGraph.push(root);
  }
}
const ROTOR = [[merge(rotorWhite), mWhite], [merge(rotorTip), mTip], [merge(rotorGraph), mGraph]];

// ==========================================================
// ТРИ УСТАНОВКИ (исходные точки нужны arrange.js — не двигать)
// ==========================================================
export const turbines = [];
const blinkers = [];

function makeInstallation() {
  const g = new THREE.Group();
  for (const [geo, mat, sh] of STATIC) {
    const m = new THREE.Mesh(geo, mat);
    if (sh) shadowed(m); else m.receiveShadow = true;
    g.add(m);
  }
  const rotor = new THREE.Group();
  rotor.position.set(0, HUB_Y, ROT_Z);
  for (const [geo, mat] of ROTOR) rotor.add(shadowed(new THREE.Mesh(geo, mat)));
  g.add(rotor);
  g.userData.rotor = rotor;

  const charge = new THREE.Mesh(chargeGeo, mCharge);
  charge.position.y = BAR_Y;
  g.add(charge);
  g.userData.charge = charge;

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mRed);
  bulb.position.set(0, HUB_Y + 0.5, TZ - 0.85);
  g.add(bulb);
  blinkers.push({ bulb, phase: Math.random() * 6 });
  return g;
}

for (const [x, z] of [[-22, 22], [24, 18], [-24, -14]]) {
  const t = makeInstallation();
  t.position.set(x, 0, z);
  t.userData.speed = 0.8 + Math.random() * 0.3;
  t.userData.phase = Math.random() * 6;
  scene.add(t);
  turbines.push(t);
}

updaters.push(time => {
  for (const t of turbines) {
    t.userData.rotor.rotation.z = time * t.userData.speed;              // ровное вращение ротора
    const lvl = 0.5 + 0.5 * Math.sin(time * 0.15 + t.userData.phase);   // плавный уровень заряда
    t.userData.charge.scale.y = 0.2 + 0.8 * lvl;
  }
  mBlue.emissiveIntensity = 0.9 + Math.sin(time * 1.6) * 0.15;
  for (const b of blinkers) b.bulb.material = Math.sin(time * 2.6 + b.phase) > 0.1 ? mRed : mRedOff;
});
