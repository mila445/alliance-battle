// Исследовательский центр: центральный барабан со стеклянным куполом и голограммой Земли,
// слева лабораторное крыло с большой белой тарелкой на крыше, справа техническая башня
// и низкая лаборатория, спереди вход со ступенями, баллоны и контейнеры.
//
// ВАЖНО про лёгкость: всё неподвижное СКЛЕЕНО — по одной детали на каждый материал
// (списки L.* и функция merge). Новые мелочи добавлять в списки, а не отдельными Mesh.
// Настоящих ламп нет — свечение сделано светящим цветом. Прозрачно только стекло купола.
//
// Точка группы (22, -22) нужна arrange.js — не двигать. Фасад — в сторону +z.
// Всё содержимое держать в квадрате ±7.4: в arrange.js стоит размер 14.8.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const RX = 22, RZ = -22; // положение центра на площадке

const center = new THREE.Group();
center.position.set(RX, 0, RZ);
scene.add(center);

// ---------- материалы ----------
const mWhite = new THREE.MeshStandardMaterial({ color: 0xe2e3df, roughness: 0.7, metalness: 0.1 });
const mGray = new THREE.MeshStandardMaterial({ color: 0xb3b7b8, roughness: 0.7, metalness: 0.2 });
const mOlive = new THREE.MeshStandardMaterial({ color: 0x66763f, roughness: 0.8, metalness: 0.1 });
const mDark = new THREE.MeshStandardMaterial({ color: 0x4b5056, roughness: 0.7, metalness: 0.3 });
const mMetal = new THREE.MeshStandardMaterial({ color: 0xaeb3b7, roughness: 0.4, metalness: 0.6 });
const mBlue = new THREE.MeshStandardMaterial({
  color: 0x8fdfff, emissive: 0x1e9fe6, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.1
});
const mScreen = new THREE.MeshBasicMaterial({ color: 0xc8f8ff });
const mGlow = new THREE.MeshStandardMaterial({
  color: 0xffd98a, emissive: 0xffa828, emissiveIntensity: 1.0, roughness: 0.4, metalness: 0.1
});
const mGlass = new THREE.MeshStandardMaterial({
  color: 0x8fdcff, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false
});
const mDishW = new THREE.MeshStandardMaterial({
  color: 0xd9dcdd, roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide, flatShading: true
});
const mEarth = new THREE.MeshStandardMaterial({
  color: 0x2a8fd0, emissive: 0x0d5a9a, emissiveIntensity: 1.0, roughness: 0.6, flatShading: true
});
const mHoloWire = new THREE.MeshBasicMaterial({ color: 0xaef6ff, wireframe: true });
const mHoloRing = new THREE.MeshBasicMaterial({ color: 0x6fefff });
const mHoloBase = new THREE.MeshBasicMaterial({ color: 0x5fe0ff });
const mRed = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
const mRedOff = new THREE.MeshBasicMaterial({ color: 0x4a1410 });
const mFeed = new THREE.MeshBasicMaterial({ color: 0x9ff4ff });

// ---------- помощники: склейка и простые формы ----------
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
function ringH(list, r, tube, x, y, z, seg = 24) {     // горизонтальное кольцо
  const g = new THREE.TorusGeometry(r, tube, 4, seg);
  g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  list.push(g);
}

const L = {
  conc: [], white: [], gray: [], olive: [], dark: [], metal: [],
  blue: [], screen: [], glow: [], yellow: []
};
const reds = [];
function redLight(x, y, z, r = 0.2) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mRed);
  b.position.set(x, y, z);
  center.add(b);
  reds.push(b);
}

// ==========================================================
// ПЛИТА
// ==========================================================
const Y0 = 0.4;
box(L.conc, 14.6, Y0, 13.6, 0, Y0 / 2, -0.3);
box(L.dark, 14.9, 0.12, 13.9, 0, 0.06, -0.3);

// ==========================================================
// ЦЕНТРАЛЬНЫЙ БАРАБАН И КУПОЛ
// ==========================================================
const HZ = -0.8, HR = 3.4, HH = 3.0;
const DB = Y0 + HH;        // основание купола
const DR = 3.0;            // радиус купола

cyl(L.white, HR, HR, HH, 12, 0, Y0 + HH / 2, HZ);
cyl(L.dark, HR + 0.08, HR + 0.08, 0.35, 12, 0, Y0 + 0.175, HZ);
cyl(L.blue, HR + 0.04, HR + 0.04, 0.5, 12, 0, Y0 + 1.6, HZ);          // панорамная лента окон
for (let i = 0; i < 12; i++) {                                      // стойки между окнами
  const a = (i / 12) * Math.PI * 2;
  const g = new THREE.BoxGeometry(0.22, 0.6, 0.12);
  g.rotateY(a);
  g.translate(Math.sin(a) * (HR + 0.08), Y0 + 1.6, HZ + Math.cos(a) * (HR + 0.08));
  L.dark.push(g);
}
cyl(L.glow, HR + 0.06, HR + 0.06, 0.16, 12, 0, Y0 + 2.3, HZ);         // жёлтая подсветка
cyl(L.olive, HR + 0.12, HR + 0.12, 0.6, 12, 0, DB - 0.05, HZ);       // оливковый парапет

// стекло купола — единственная прозрачная деталь
const dome = new THREE.Mesh(new THREE.SphereGeometry(DR, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mGlass);
dome.position.set(0, DB, HZ);
dome.renderOrder = 2;
center.add(dome);

// рёбра купола, кольца и верхняя шапка
for (let k = 0; k < 4; k++) {
  const g = new THREE.TorusGeometry(DR + 0.03, 0.11, 4, 14, Math.PI);
  g.rotateY(k * Math.PI / 4);
  g.translate(0, DB, HZ);
  L.gray.push(g);
}
ringH(L.gray, DR * Math.cos(0.55) + 0.03, 0.09, 0, DB + DR * Math.sin(0.55), HZ);
ringH(L.dark, DR + 0.06, 0.2, 0, DB, HZ, 20);
cyl(L.olive, 0.75, 0.85, 0.3, 10, 0, DB + DR - 0.05, HZ);
cyl(L.glow, 0.88, 0.88, 0.08, 10, 0, DB + DR - 0.14, HZ);

// ---------- голограмма Земли внутри купола ----------
cyl(L.dark, 1.0, 1.2, 0.35, 12, 0, DB + 0.175, HZ);                  // постамент
const holoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 16), mHoloBase);
holoBase.position.set(0, DB + 0.38, HZ);
center.add(holoBase);

const earth = new THREE.Group();
earth.position.set(0, DB + 1.55, HZ);
center.add(earth);
earth.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), mEarth));
earth.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.98, 1), mHoloWire));

const orbits = new THREE.Group();
orbits.position.copy(earth.position);
center.add(orbits);
const orbitA = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.035, 4, 32), mHoloRing);
orbitA.rotation.x = 1.2;
orbits.add(orbitA);
const orbitB = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.03, 4, 32), mHoloRing);
orbitB.rotation.set(1.9, 0, 0.5);
orbits.add(orbitB);

// ==========================================================
// ЛЕВОЕ КРЫЛО — лаборатория, на крыше большая тарелка
// ==========================================================
const LWX = -4.9, LWW = 4.2, LWD = 6.8, LWH = 2.4, LWZ = -0.8;
const LF = LWZ + LWD / 2;         // 2.6 — фасад крыла
const LROOF = Y0 + LWH;

box(L.gray, LWW, LWH, LWD, LWX, Y0 + LWH / 2, LWZ);
box(L.dark, LWW + 0.12, 0.35, LWD + 0.12, LWX, Y0 + 0.175, LWZ);
box(L.olive, LWW + 0.16, 0.5, LWD + 0.16, LWX, Y0 + LWH - 0.1, LWZ);
for (const sz of [-1, 1]) box(L.dark, 0.36, LWH + 0.1, 0.36, LWX - LWW / 2, Y0 + LWH / 2, LWZ + sz * LWD / 2);

// панорамное окно: рама, голубое стекло, столы и экраны
box(L.dark, 3.4, 1.3, 0.08, LWX, Y0 + 1.2, LF + 0.04);
box(L.blue, 3.2, 1.1, 0.1, LWX, Y0 + 1.2, LF + 0.07);
box(L.dark, 3.0, 0.22, 0.06, LWX, Y0 + 0.8, LF + 0.15);
for (const x of [-1.0, 0, 1.0]) box(L.screen, 0.55, 0.32, 0.05, LWX + x, Y0 + 1.22, LF + 0.145);
box(L.glow, 3.0, 0.12, 0.08, LWX, Y0 + 1.95, LF + 0.04);
// боковое окно
box(L.dark, 0.08, 1.1, 2.2, LWX - LWW / 2 - 0.04, Y0 + 1.25, LWZ - 0.4);
box(L.blue, 0.1, 0.9, 2.0, LWX - LWW / 2 - 0.07, Y0 + 1.25, LWZ - 0.4);

// перила на крыше крыла
{
  const z = LF - 0.15, xl = -6.85;
  for (let i = 0; i < 5; i++) {
    const x = -6.8 + i * 0.95;
    rod(L.dark, V(x, LROOF, z), V(x, LROOF + 0.65, z), 0.07, 4);
  }
  rod(L.dark, V(-6.8, LROOF + 0.65, z), V(-3.0, LROOF + 0.65, z), 0.07, 4);
  for (let i = 0; i < 4; i++) {
    const zz = -4.0 + i * 2.1;
    rod(L.dark, V(xl, LROOF, zz), V(xl, LROOF + 0.65, zz), 0.07, 4);
  }
  rod(L.dark, V(xl, LROOF + 0.65, -4.0), V(xl, LROOF + 0.65, z), 0.07, 4);
  redLight(-6.8, LROOF + 0.85, z, 0.17);
}

// платформа и опора тарелки
const DXX = -5.2, DZZ = -2.0;
box(L.dark, 2.2, 0.6, 2.2, DXX, LROOF + 0.3, DZZ);
box(L.glow, 2.24, 0.12, 2.24, DXX, LROOF + 0.42, DZZ);
cyl(L.gray, 0.6, 0.8, 1.0, 10, DXX, LROOF + 1.1, DZZ);
rod(L.dark, V(DXX + 0.75, LROOF + 0.6, DZZ + 0.75), V(DXX + 0.4, LROOF + 1.5, DZZ + 0.3), 0.05, 4); // кабели
rod(L.dark, V(DXX - 0.75, LROOF + 0.6, DZZ + 0.75), V(DXX - 0.4, LROOF + 1.5, DZZ + 0.3), 0.05, 4);

// ---------- большая тарелка: turn поворачивает, tilt наклоняет ----------
const turn = new THREE.Group();
turn.position.set(DXX, LROOF + 1.6, DZZ);
center.add(turn);
{
  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 12), mDark));
  base.position.y = 0.15;
  turn.add(base);
  for (const s of [-1, 1]) {
    const arm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, 0.5), mGray));
    arm.position.set(s * 0.6, 0.95, 0);
    turn.add(arm);
  }
}
const tilt = new THREE.Group();
tilt.position.y = 1.45;
turn.add(tilt);

const R = 3.6, TH = 0.6;
const RIM = R * Math.sin(TH), DEPTH = R * (1 - Math.cos(TH));
{
  const g = new THREE.SphereGeometry(R, 16, 4, 0, Math.PI * 2, 0, TH);
  g.translate(0, -R, 0);
  g.rotateX(-Math.PI / 2);                  // чаша открыта в сторону +z
  tilt.add(shadowed(new THREE.Mesh(g, mDishW)));

  const steel = [];
  const rim = new THREE.TorusGeometry(RIM, 0.1, 4, 20);
  rim.translate(0, 0, DEPTH);
  steel.push(rim);
  const hub = new THREE.CylinderGeometry(0.42, 0.55, 0.6, 8);
  hub.rotateX(Math.PI / 2);
  hub.translate(0, 0, -0.22);
  steel.push(hub);
  const axle = new THREE.CylinderGeometry(0.16, 0.16, 1.2, 8);
  axle.rotateZ(Math.PI / 2);
  steel.push(axle);
  const feed = new THREE.CylinderGeometry(0.14, 0.24, 0.55, 8);
  feed.rotateX(Math.PI / 2);
  feed.translate(0, 0, 1.9);
  steel.push(feed);
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
    rod(steel, V(Math.cos(a) * RIM, Math.sin(a) * RIM, DEPTH), V(0, 0, 1.75), 0.05, 4);
  }
  tilt.add(shadowed(new THREE.Mesh(merge(steel), mDark)));
}
const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mFeed);
feedTip.position.z = 2.25;
tilt.add(feedTip);

// ==========================================================
// ПРАВАЯ ТЕХНИЧЕСКАЯ БАШНЯ
// ==========================================================
const TWX = 4.6, TWZ = -2.2, TWH = 5.2;
const TWF = TWZ + 1.3;            // фасад башни
box(L.white, 2.6, TWH, 2.6, TWX, Y0 + TWH / 2, TWZ);
box(L.olive, 2.8, 0.8, 2.8, TWX, Y0 + 4.5, TWZ);
box(L.glow, 2.84, 0.16, 2.84, TWX, Y0 + 3.95, TWZ);
box(L.dark, 2.9, 0.25, 2.9, TWX, Y0 + TWH + 0.1, TWZ);
box(L.glow, 0.3, 1.3, 0.08, TWX + 0.8, Y0 + 3.2, TWF + 0.04);
// табло с атомом
box(L.dark, 1.0, 1.0, 0.06, TWX - 0.6, Y0 + 3.2, TWF + 0.03);
for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) {
  const g = new THREE.TorusGeometry(0.36, 0.035, 4, 20);
  g.scale(1, 0.38, 1);
  g.rotateZ(a);
  g.translate(TWX - 0.6, Y0 + 3.2, TWF + 0.08);
  L.screen.push(g);
}
ball(L.screen, 0.07, TWX - 0.6, Y0 + 3.2, TWF + 0.08);
// трубы-мачты на крыше башни
const TT = Y0 + TWH + 0.22;
cyl(L.dark, 0.22, 0.26, 2.0, 8, TWX - 0.5, TT + 1.0, TWZ - 0.4);
cyl(L.glow, 0.27, 0.27, 0.3, 8, TWX - 0.5, TT + 0.8, TWZ - 0.4);
cyl(L.dark, 0.18, 0.22, 1.4, 8, TWX + 0.5, TT + 0.7, TWZ + 0.4);
redLight(TWX - 0.5, TT + 2.15, TWZ - 0.4);
redLight(TWX + 0.5, TT + 1.55, TWZ + 0.4);
// труба сбоку башни
rod(L.metal, V(TWX + 1.45, Y0 + 4.0, TWZ - 0.4), V(TWX + 1.45, Y0 + 0.2, TWZ - 0.4), 0.15, 8);
rod(L.metal, V(TWX + 1.3, Y0 + 4.0, TWZ - 0.4), V(TWX + 1.45, Y0 + 4.0, TWZ - 0.4), 0.15, 8);
ball(L.metal, 0.2, TWX + 1.45, Y0 + 4.0, TWZ - 0.4);

// ==========================================================
// ПРАВАЯ НИЗКАЯ ЛАБОРАТОРИЯ
// ==========================================================
const RLX = 4.9, RLZ = 1.1, RLW = 4.2, RLD = 3.8, RLH = 2.0;
const RLF = RLZ + RLD / 2;        // 3.0
box(L.gray, RLW, RLH, RLD, RLX, Y0 + RLH / 2, RLZ);
box(L.dark, RLW + 0.12, 0.35, RLD + 0.12, RLX, Y0 + 0.175, RLZ);
box(L.olive, RLW + 0.16, 0.45, RLD + 0.16, RLX, Y0 + RLH - 0.1, RLZ);
box(L.dark, 0.36, RLH + 0.1, 0.36, RLX + RLW / 2, Y0 + RLH / 2, RLF);
for (const x of [RLX - 0.95, RLX + 0.95]) {
  box(L.dark, 1.56, 1.0, 0.08, x, Y0 + 1.05, RLF + 0.04);
  box(L.blue, 1.4, 0.85, 0.1, x, Y0 + 1.05, RLF + 0.07);
  box(L.screen, 0.5, 0.3, 0.05, x, Y0 + 1.0, RLF + 0.145);
}
box(L.dark, 0.08, 1.0, 1.8, RLX + RLW / 2 + 0.04, Y0 + 1.05, RLZ);
box(L.blue, 0.1, 0.85, 1.6, RLX + RLW / 2 + 0.07, Y0 + 1.05, RLZ);
// кондиционер на крыше и прожектор на углу
box(L.dark, 1.1, 0.5, 0.9, RLX + 0.5, Y0 + RLH + 0.37, RLZ - 0.4);
box(L.glow, 0.8, 0.08, 0.06, RLX + 0.5, Y0 + RLH + 0.4, RLZ + 0.08);
box(L.dark, 0.3, 0.26, 0.3, RLX + RLW / 2, Y0 + 1.6, RLF + 0.3);
box(L.glow, 0.24, 0.18, 0.08, RLX + RLW / 2, Y0 + 1.6, RLF + 0.47);

// ==========================================================
// ГЛАВНЫЙ ВХОД (впереди, +z)
// ==========================================================
const VF = 4.2;                   // фасад тамбура
const LAND = 0.45;                // высота крыльца
box(L.dark, 3.6, 2.9, 2.2, 0, Y0 + 1.45, VF - 1.1);
box(L.white, 2.6, 2.1, 0.08, 0, Y0 + LAND + 1.05, VF + 0.04);
box(L.blue, 2.0, 1.75, 0.1, 0, Y0 + LAND + 0.875, VF + 0.1);
box(L.dark, 0.07, 1.75, 0.06, 0, Y0 + LAND + 0.875, VF + 0.17);
box(L.olive, 4.2, 0.25, 1.4, 0, Y0 + 2.9, VF + 0.4);
box(L.blue, 2.6, 0.06, 0.9, 0, Y0 + 3.04, VF + 0.4);
box(L.glow, 3.0, 0.14, 0.1, 0, Y0 + 2.9, VF + 1.15);
for (const s of [-1, 1]) box(L.glow, 0.2, 0.7, 0.12, s * 1.55, Y0 + 1.5, VF + 0.06);
// крыльцо и ступени
box(L.conc, 3.8, LAND, 1.0, 0, Y0 + LAND / 2, VF + 0.5);
box(L.conc, 3.0, 0.3, 0.6, 0, Y0 + 0.15, VF + 1.3);
box(L.conc, 3.0, 0.15, 0.6, 0, Y0 + 0.075, VF + 1.9);
box(L.yellow, 3.0, 0.03, 0.14, 0, Y0 + LAND + 0.01, VF + 0.9);
for (const s of [-1, 1]) box(L.yellow, 0.16, 0.35, 2.2, s * 1.65, Y0 + 0.3, VF + 1.1);

// ==========================================================
// ДВОР: баллоны, контейнеры, терминал
// ==========================================================
// три баллона за ограждением
box(L.dark, 3.4, 0.15, 1.5, -4.7, Y0 + 0.075, 4.7);
for (const x of [-5.8, -4.7, -3.6]) {
  cyl(L.metal, 0.45, 0.45, 1.6, 10, x, Y0 + 0.95, 4.7);
  cyl(L.metal, 0.3, 0.42, 0.25, 10, x, Y0 + 1.87, 4.7);
  cyl(L.yellow, 0.47, 0.47, 0.14, 10, x, Y0 + 1.1, 4.7);
}
for (let i = 0; i < 5; i++) {
  const x = -6.3 + i * 0.8;
  rod(L.dark, V(x, Y0, 5.55), V(x, Y0 + 0.8, 5.55), 0.07, 4);
}
rod(L.dark, V(-6.3, Y0 + 0.8, 5.55), V(-3.1, Y0 + 0.8, 5.55), 0.07, 4);
rod(L.dark, V(-6.3, Y0 + 0.45, 5.55), V(-3.1, Y0 + 0.45, 5.55), 0.06, 4);

// контейнеры и терминал справа от входа
for (const [x, z] of [[5.0, 4.6], [6.5, 4.7]]) {
  box(L.olive, 1.4, 0.9, 1.0, x, Y0 + 0.45, z);
  box(L.dark, 1.46, 0.1, 1.06, x, Y0 + 0.95, z);
  box(L.yellow, 0.4, 0.12, 0.04, x, Y0 + 0.6, z + 0.52);
}
box(L.white, 0.6, 1.1, 0.5, 3.2, Y0 + 0.55, 4.7);
box(L.screen, 0.4, 0.3, 0.05, 3.2, Y0 + 0.8, 4.97);

// контейнеры за барабаном
box(L.gray, 2.2, 1.0, 1.1, -1.0, Y0 + 0.5, -5.6);
box(L.olive, 1.4, 0.9, 1.0, 1.2, Y0 + 0.45, -5.8);

// ==========================================================
// СКЛЕИВАЕМ ВСЁ НЕПОДВИЖНОЕ
// ==========================================================
center.add(shadowed(new THREE.Mesh(merge(L.conc), M.concrete)));
center.add(shadowed(new THREE.Mesh(merge(L.white), mWhite)));
center.add(shadowed(new THREE.Mesh(merge(L.gray), mGray)));
center.add(shadowed(new THREE.Mesh(merge(L.olive), mOlive)));
center.add(shadowed(new THREE.Mesh(merge(L.dark), mDark)));
center.add(shadowed(new THREE.Mesh(merge(L.metal), mMetal)));
center.add(shadowed(new THREE.Mesh(merge(L.yellow), M.yellow)));
center.add(new THREE.Mesh(merge(L.blue), mBlue));
center.add(new THREE.Mesh(merge(L.screen), mScreen));
center.add(new THREE.Mesh(merge(L.glow), mGlow));

// ==========================================================
// АНИМАЦИЯ
// ==========================================================
updaters.push(t => {
  earth.rotation.y = t * 0.5;                                   // Земля крутится
  orbits.rotation.y = -t * 0.35;                                // орбиты — в другую сторону
  orbitA.rotation.z = t * 0.6;
  holoBase.scale.setScalar(1 + 0.06 * Math.sin(t * 3));         // пульсация платформы
  mBlue.emissiveIntensity = 0.85 + 0.12 * Math.sin(t * 1.7);     // мягкое мерцание научного света
  mGlow.emissiveIntensity = 0.95 + 0.12 * Math.sin(t * 1.1);

  turn.rotation.y = Math.sin(t * 0.2) * 1.2 + t * 0.08;         // тарелка «ищет сигнал»
  tilt.rotation.x = -(0.5 + Math.sin(t * 0.4) * 0.35);
  feedTip.scale.setScalar(1 + 0.3 * Math.sin(t * 4));

  for (let i = 0; i < reds.length; i++) {                       // красные огни мигают вразнабой
    reds[i].material = Math.sin(t * 2.6 + i * 2.1) > 0 ? mRed : mRedOff;
  }
});
