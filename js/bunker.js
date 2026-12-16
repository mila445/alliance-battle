// Военный бункер: массивный красный свод в форме полукруга (полуцилиндр со скруглёнными
// торцами) на тёмно-красном цоколе, графитовые рёбра, выступающий портал с бронированными
// раздвижными воротами, площадка перед входом, технические секции по бокам, вентиляция и
// антенны на крыше, прожекторы. В будущем — укрытие для войск и хранилище ресурсов.
//
// Раскладка: группа стоит в точке (36, -36), arrange.js ставит её в клетку (0, -4)
// фасадом (+z) к штабу и сам вписывает по размеру. Своей бетонной плиты НЕТ —
// подставку даёт arrange.js (иначе будет двойная).
//
// Лёгкость: всё неподвижное склеено по одной детали на материал (списки L.*).
// Настоящих ламп нет: свет — светящимся цветом. Двигаются только створки ворот,
// вентилятор на крыше и сигнальные огни.
import { THREE, scene, shadowed, updaters } from './core.js';

export const bunker = new THREE.Group();
bunker.position.set(36, 0, -36);
scene.add(bunker);

// ---------- материалы ----------
const std = (color, rough = 0.75, metal = 0.25, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const mVault = std(0xffffff, 0.72, 0.25, { vertexColors: true, flatShading: true }); // свод: оттенки красного
const mRed = std(0xa3201b, 0.72, 0.25);       // военный красный
const mBordo = std(0x6b1512, 0.8, 0.2);       // бордовый цоколь
const mGraph = std(0x3f4348, 0.7, 0.35);      // графит
const mBlack = std(0x202226, 0.8, 0.3);       // решётки, швы
const mMetal = std(0xa7acb1, 0.4, 0.6);       // трубы, баки
const mConc = std(0x96918a, 0.95, 0.05);      // бетон площадки и блоков
const mYellow = std(0xe0b42a, 0.6, 0.2);      // перила, разметка
const mDoor = std(0x4a4e54, 0.6, 0.45);       // створки ворот
const mDoorP = std(0x5d6268, 0.55, 0.5);      // накладки на створках
const mGlowA = std(0xffd890, 0.4, 0.1, { emissive: 0xffa630, emissiveIntensity: 0.9 }); // янтарный свет
const mGlowW = std(0xfff4d6, 0.4, 0.1, { emissive: 0xffe6b0, emissiveIntensity: 1.0 }); // прожекторы
const mInside = new THREE.MeshBasicMaterial({ color: 0x15161a });                        // темнота внутри
const mRedOn = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
const mRedOff = new THREE.MeshBasicMaterial({ color: 0x4a1410 });

// ---------- помощники ----------
function merge(list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
  const withColor = parts.every(g => g.attributes.color);
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const col = withColor ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (col) col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  for (const g of list) g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rod(list, a, b, r, seg = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, dir.length(), seg, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(dir, 0.5), q, V(1, 1, 1)));
  list.push(g);
}
function box(list, w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  list.push(g);
  return g;
}
function cyl(list, r, h, x, y, z, seg = 12) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.translate(x, y + h / 2, z);
  list.push(g);
}

const L = {
  red: [], bordo: [], graph: [], black: [], metal: [], conc: [], yellow: [],
  glowA: [], glowW: [], inside: [], vault: []
};

// ---------- размеры ----------
const R = 3.5;        // радиус свода
const HALF = 2;       // половина длины прямой части свода (вдоль x)
const HB = 0.7;       // высота цоколя
const SY = 0.9;       // свод чуть приплюснут — массивнее
const TOP = HB + R * SY;

// контур «стадиона»: прямая часть ±HALF и полукруглые торцы
function stadium(r) {
  const s = new THREE.Shape();
  s.moveTo(-HALF, -r);
  s.lineTo(HALF, -r);
  s.absarc(HALF, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-HALF, r);
  s.absarc(-HALF, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}
function ring(list, r, h, y) {
  const g = new THREE.ExtrudeGeometry(stadium(r), { depth: h, bevelEnabled: false, curveSegments: 12 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  list.push(g);
}

// ==========================================================
// КОРПУС: цоколь, свод, рёбра
// ==========================================================
ring(L.graph, R + 0.16, 0.24, 0);          // нижний графитовый пояс
ring(L.bordo, R + 0.04, HB, 0);            // цоколь
ring(L.graph, R + 0.1, 0.1, HB - 0.08);    // кромка над цоколем

// свод: панели разных оттенков красного
const SHADES = [0xa3201b, 0x8f1b17, 0xb02722, 0x7d1714, 0x9a1e19].map(c => new THREE.Color(c));
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function paint(g) {
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 6) {           // по одной панели (два треугольника)
    const c = SHADES[Math.floor(rnd() * SHADES.length)];
    for (let k = i; k < Math.min(n, i + 6); k++) col.set([c.r, c.g, c.b], k * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  ng.scale(1, SY, 1);
  ng.translate(0, HB, 0);
  return ng;
}
{
  const c = new THREE.CylinderGeometry(R, R, HALF * 2, 12, 3, true, 0, Math.PI);
  c.rotateZ(Math.PI / 2);
  L.vault.push(paint(c));
  const e1 = new THREE.SphereGeometry(R, 12, 6, Math.PI / 2, Math.PI, 0, Math.PI / 2);
  e1.translate(HALF, 0, 0);
  L.vault.push(paint(e1));
  const e2 = new THREE.SphereGeometry(R, 12, 6, -Math.PI / 2, Math.PI, 0, Math.PI / 2);
  e2.translate(-HALF, 0, 0);
  L.vault.push(paint(e2));
}

// графитовые рёбра поперёк свода
function rib(r, arc, setup) {
  const g = new THREE.TorusGeometry(r, 0.15, 4, 14, arc);
  setup(g);
  g.scale(1, SY, 1);
  g.translate(0, HB, 0);
  L.graph.push(g);
}
for (const x of [-HALF, -0.68, 0.68, HALF]) {
  rib(R + 0.05, Math.PI, g => { g.rotateY(Math.PI / 2); g.translate(x, 0, 0); });
}
// рёбра на торцах — от низа к макушке
for (const side of [1, -1]) {
  for (const a of [-Math.PI / 4, 0, Math.PI / 4]) {
    rib(R + 0.05, Math.PI / 2, g => {
      if (side < 0) g.rotateY(Math.PI);
      g.rotateY(a);
      g.translate(side * HALF, 0, 0);
    });
  }
}
// продольный хребет по макушке
box(L.graph, HALF * 2 + 0.6, 0.16, 0.5, 0, TOP + 0.02, 0);

// ---------- детали на своде ----------
// точка на поверхности прямой части свода: угол a от макушки (+ к фасаду)
function onVault(list, w, h, d, x, a, lift = 0) {
  const beta = Math.atan2(Math.sin(a), Math.cos(a) / SY);
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2 - 0.05 + lift, 0);
  g.rotateX(beta);
  g.translate(x, HB + R * SY * Math.cos(a), R * Math.sin(a));
  list.push(g);
}
// вентиляционные блоки на скатах
for (const x of [-1.34, 1.34]) {
  for (const a of [0.78, -0.78]) {
    onVault(L.graph, 1.0, 0.22, 0.9, x, a);
    for (let k = -2; k <= 2; k++) onVault(L.black, 0.8, 0.05, 0.07, x, a + k * 0.04, 0.2);
  }
}
// технический люк на переднем скате
onVault(L.graph, 0.9, 0.1, 0.7, 0, 0.42);
onVault(L.red, 0.7, 0.06, 0.5, 0, 0.42, 0.08);

// блок кондиционера на макушке с вентилятором
box(L.graph, 1.7, 0.5, 1.2, 0, TOP + 0.3, -0.2);
box(L.black, 1.5, 0.06, 1.0, 0, TOP + 0.58, -0.2);
cyl(L.graph, 0.42, 0.08, 0, TOP + 0.6, -0.2, 16);
for (let k = 0; k < 4; k++) box(L.black, 1.4, 0.04, 0.03, 0, TOP + 0.16 + k * 0.09, 0.41);   // решётка спереди

const fan = new THREE.Group();
fan.position.set(0, TOP + 0.7, -0.2);
{
  const bl = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BoxGeometry(0.7, 0.03, 0.12);
    g.rotateY((i * Math.PI) / 2);
    bl.push(g);
  }
  fan.add(new THREE.Mesh(merge(bl), mMetal));
}
bunker.add(fan);

// антенны с красными огнями
const redLights = [];
for (const [x, z] of [[-1.9, -1.0], [1.9, -1.0]]) {
  const yb = HB + SY * Math.sqrt(R * R - z * z);
  box(L.graph, 0.55, 0.35, 0.55, x, yb + 0.1, z);
  rod(L.black, V(x - 0.1, yb + 0.25, z), V(x - 0.1, yb + 2.0, z), 0.06);
  rod(L.black, V(x + 0.14, yb + 0.25, z + 0.05), V(x + 0.14, yb + 1.4, z + 0.05), 0.04);
  box(L.graph, 0.18, 0.3, 0.18, x - 0.1, yb + 1.85, z);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mRedOn);
  l.position.set(x - 0.1, yb + 2.1, z);
  bunker.add(l);
  redLights.push(l);
}

// ==========================================================
// ПОРТАЛ И ВОРОТА (фасад +z)
// ==========================================================
const ZB = 2.0, ZF = 4.5;          // задняя и передняя грань портала
const PD = ZF - ZB, PZ = (ZB + ZF) / 2;
const OW = 2.5, OH = 2.4;          // проём
const PW = 4.7, PH = 3.35;         // портал целиком
const JW = (PW - OW) / 2;          // ширина боковой стойки
for (const s of [-1, 1]) {
  box(L.red, JW, PH, PD, s * (OW / 2 + JW / 2), PH / 2, PZ);           // стойки
  box(L.graph, JW + 0.12, 0.5, PD + 0.12, s * (OW / 2 + JW / 2), 0.25, PZ); // графитовое основание стоек
  // защитные накладки на стойках
  box(L.bordo, JW - 0.3, 1.0, 0.08, s * (OW / 2 + JW / 2), 1.6, ZF + 0.04);
  box(L.graph, JW - 0.5, 0.5, 0.06, s * (OW / 2 + JW / 2), 2.55, ZF + 0.04);
  // жёлто-чёрные полосы внизу стоек
  for (let k = 0; k < 3; k++) {
    const g = new THREE.BoxGeometry(0.42, 0.14, 0.04);
    g.rotateZ(s * 0.6);
    g.translate(s * (OW / 2 + 0.38), 0.68 + k * 0.32, ZF + 0.06);
    L.yellow.push(g);
  }
  box(L.black, 0.7, 1.0, 0.03, s * (OW / 2 + 0.38), 1.0, ZF + 0.035);
  // янтарные огни по сторонам проёма
  box(L.glowA, 0.14, 1.1, 0.06, s * (OW / 2 + 0.85), 1.55, ZF + 0.05);
}
box(L.red, OW + 0.02, PH - OH, PD, 0, OH + (PH - OH) / 2, PZ);    // перемычка
box(L.graph, PW - 1.2, 0.42, 0.3, 0, PH + 0.12, PZ + 0.6);          // козырёк
box(L.glowA, 1.5, 0.2, 0.06, 0, OH + 0.5, ZF + 0.04);               // световая полоса над воротами
box(L.graph, 1.9, 0.4, 0.04, 0, OH + 0.5, ZF + 0.02);
// графитовая рама проёма
box(L.graph, 0.22, OH, 0.2, -OW / 2 - 0.06, OH / 2, ZF - 0.05);
box(L.graph, 0.22, OH, 0.2, OW / 2 + 0.06, OH / 2, ZF - 0.05);
box(L.graph, OW + 0.34, 0.22, 0.2, 0, OH + 0.05, ZF - 0.05);
// темнота за воротами и свет под потолком
// (задняя стенка стоит ПЕРЕД стеной свода, иначе в открытых воротах виден красный свод)
const ZI = ZF - 0.9, ZD = ZF - 0.45;   // глубина тёмной ниши
box(L.inside, OW, OH, 0.05, 0, OH / 2, ZI);
box(L.inside, 0.05, OH, ZD - ZI, -OW / 2 + 0.03, OH / 2, (ZI + ZD) / 2);
box(L.inside, 0.05, OH, ZD - ZI, OW / 2 - 0.03, OH / 2, (ZI + ZD) / 2);
box(L.inside, OW, 0.05, ZD - ZI, 0, OH - 0.02, (ZI + ZD) / 2);
box(L.glowA, OW - 0.6, 0.05, 0.2, 0, OH - 0.06, (ZI + ZD) / 2);
box(L.glowA, 0.08, 0.05, ZD - ZI, -0.5, 0.08, (ZI + ZD) / 2);
box(L.glowA, 0.08, 0.05, ZD - ZI, 0.5, 0.08, (ZI + ZD) / 2);
box(L.conc, OW, 0.06, ZF - ZI, 0, 0.03, (ZI + ZF) / 2);

// створки: раздвигаются в стороны внутрь стоек
const DZ = ZF - 0.35;
const leafGeo = (() => {
  const a = [];
  box(a, OW / 2, OH - 0.05, 0.16, 0, (OH - 0.05) / 2, 0);
  return merge(a);
})();
const leafPlate = (() => {
  const a = [];
  box(a, OW / 2 - 0.36, 0.7, 0.05, 0, 0.6, 0.1);
  box(a, OW / 2 - 0.36, 0.7, 0.05, 0, 1.55, 0.1);
  box(a, 0.1, OH - 0.4, 0.05, 0, OH / 2, 0.11);
  return merge(a);
})();
const leaves = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group();
  const m1 = shadowed(new THREE.Mesh(leafGeo, mDoor));
  const m2 = new THREE.Mesh(leafPlate, mDoorP);
  g.add(m1, m2);
  g.userData.x0 = s * (OW / 4);
  g.userData.s = s;
  g.position.set(g.userData.x0, 0, DZ);
  bunker.add(g);
  leaves.push(g);
}

// ==========================================================
// ПЛОЩАДКА ПЕРЕД ВОРОТАМИ
// ==========================================================
const AZ0 = ZF, AZ1 = ZF + 2.2;
box(L.conc, 3.9, 0.12, AZ1 - AZ0, 0, 0.06, (AZ0 + AZ1) / 2);
box(L.black, 1.7, 0.03, 1.5, 0, 0.13, (AZ0 + AZ1) / 2 - 0.1);                       // решётка
for (let k = 0; k < 6; k++) box(L.graph, 1.6, 0.03, 0.06, 0, 0.15, AZ0 + 0.45 + k * 0.24);
for (const s of [-1, 1]) {
  for (let k = 0; k < 4; k++) {
    const g = new THREE.BoxGeometry(0.22, 0.03, 0.5);
    g.rotateY(s * 0.6);
    g.translate(s * 1.45, 0.135, AZ0 + 0.35 + k * 0.5);
    L.yellow.push(g);
  }
  box(L.glowA, 0.3, 0.04, 0.2, s * 1.55, 0.14, AZ1 - 0.25);                         // огни в покрытии
}
box(L.yellow, 0.12, 0.03, AZ1 - AZ0 - 0.4, 0, 0.135, (AZ0 + AZ1) / 2 + 0.1);        // центральная линия

// бетонные блоки с жёлтыми перилами по сторонам площадки
for (const s of [-1, 1]) {
  for (let k = 0; k < 3; k++) {
    const x = s * (2.5 + k * 0.85);
    box(L.conc, 0.78, 0.5, 0.5, x, 0.25, AZ1 - 0.4);
    box(L.graph, 0.78, 0.06, 0.52, x, 0.06, AZ1 - 0.4);
  }
  for (const k of [0, 1, 2, 3]) rod(L.yellow, V(s * (2.12 + k * 0.85), 0.5, AZ1 - 0.4), V(s * (2.12 + k * 0.85), 0.95, AZ1 - 0.4), 0.04, 6);
  rod(L.yellow, V(s * 2.12, 0.95, AZ1 - 0.4), V(s * 4.67, 0.95, AZ1 - 0.4), 0.04, 6);
  rod(L.yellow, V(s * 2.12, 0.75, AZ1 - 0.4), V(s * 4.67, 0.75, AZ1 - 0.4), 0.035, 6);
}

// ==========================================================
// ТЕХНИЧЕСКИЕ СЕКЦИИ ПО БОКАМ И СЗАДИ
// ==========================================================
function techUnit(x, z, face) {         // face: +1 решётка смотрит в +x, -1 в -x
  box(L.red, 1.5, 1.25, 1.5, x, 0.63 + 0.05, z);
  box(L.graph, 1.62, 0.12, 1.62, x, 0.06, z);
  box(L.bordo, 1.6, 0.14, 1.6, x, 1.36, z);
  box(L.black, 0.05, 0.75, 1.0, x + face * 0.76, 0.75, z);
  for (let k = 0; k < 5; k++) box(L.graph, 0.07, 0.05, 1.0, x + face * 0.78, 0.45 + k * 0.15, z);
}
techUnit(-5.4, 1.9, -1);
techUnit(5.4, 1.9, 1);

// баки и трубы
for (const s of [-1, 1]) {
  const x = s * 5.55, z = -0.9;
  cyl(L.metal, 0.5, 1.5, x, 0, z, 14);
  const cap = new THREE.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.translate(x, 1.5, z);
  L.metal.push(cap);
  box(L.graph, 1.2, 0.12, 1.2, x, 0.06, z);
  rod(L.metal, V(x, 1.7, z), V(x, 2.35, z), 0.13);
  const elbow = new THREE.SphereGeometry(0.15, 10, 8);
  elbow.translate(x, 2.35, z);
  L.metal.push(elbow);
  rod(L.metal, V(x, 2.35, z), V(s * 4.6, 2.35, z), 0.13);
  for (const xx of [x - s * 0.35, s * 4.85]) {        // хомуты
    rod(L.graph, V(xx - 0.05, 2.35, z), V(xx + 0.05, 2.35, z), 0.17, 10);
  }
  // кабель от бака вдоль цоколя
  rod(L.black, V(x - s * 0.45, 0.35, z + 0.2), V(s * 4.0, 0.35, z + 2.2), 0.05, 6);
}

// сзади: два вентблока и ящики
for (const s of [-1, 1]) {
  box(L.red, 1.3, 0.95, 0.9, s * 1.7, 0.48 + 0.04, -3.75);
  box(L.graph, 1.4, 0.1, 1.0, s * 1.7, 0.05, -3.75);
  box(L.black, 1.0, 0.55, 0.05, s * 1.7, 0.55, -4.22);
  for (let k = 0; k < 4; k++) box(L.graph, 1.0, 0.05, 0.07, s * 1.7, 0.33 + k * 0.15, -4.24);
  box(L.graph, 0.8, 0.6, 0.7, s * 3.6, 0.3, -3.3);
  box(L.black, 0.82, 0.08, 0.72, s * 3.6, 0.45, -3.3);
}
// технические люки на цоколе
for (const x of [-3.0, 3.0]) box(L.graph, 0.7, 0.45, 0.06, x, 0.38, Math.sqrt(R * R - (Math.abs(x) - HALF) ** 2) + 0.06);

// ==========================================================
// ПРОЖЕКТОРЫ
// ==========================================================
for (const s of [-1, 1]) {
  const x = s * 5.6, z = 4.3;
  box(L.graph, 0.6, 0.2, 0.6, x, 0.1, z);
  box(L.graph, 0.28, 2.6, 0.28, x, 1.4, z);
  box(L.black, 0.34, 0.5, 0.34, x, 0.8, z);
  box(L.graph, 0.95, 0.12, 0.2, x, 2.75, z);
  for (const dx of [-0.24, 0.24]) {
    box(L.graph, 0.42, 0.36, 0.3, x + dx, 2.98, z);
    box(L.glowW, 0.34, 0.27, 0.04, x + dx, 2.98, z + 0.16);
  }
}

// ==========================================================
// СКЛЕИВАЕМ ВСЁ
// ==========================================================
const add = (list, mat, shadow = true) => {
  if (!list.length) return;
  const m = new THREE.Mesh(merge(list), mat);
  if (shadow) shadowed(m); else m.receiveShadow = true;
  bunker.add(m);
};
add(L.vault, mVault);
add(L.red, mRed);
add(L.bordo, mBordo);
add(L.graph, mGraph);
add(L.black, mBlack);
add(L.metal, mMetal);
add(L.conc, mConc, false);
add(L.yellow, mYellow);
bunker.add(new THREE.Mesh(merge(L.inside), mInside));
bunker.add(new THREE.Mesh(merge(L.glowA), mGlowA));
bunker.add(new THREE.Mesh(merge(L.glowW), mGlowW));

// ==========================================================
// АНИМАЦИЯ: ворота, вентилятор, сигнальные огни
// ==========================================================
const CYCLE = 14;   // 0–2 открываются, 2–7 открыты, 7–9 закрываются, дальше закрыты
const ease = k => k * k * (3 - 2 * k);
updaters.push(t => {
  const c = t % CYCLE;
  let open = 0;
  if (c < 2) open = ease(c / 2);
  else if (c < 7) open = 1;
  else if (c < 9) open = 1 - ease((c - 7) / 2);
  for (const l of leaves) l.position.x = l.userData.x0 + l.userData.s * open * (OW / 2 - 0.2);
  fan.rotation.y = t * 3;
  mGlowA.emissiveIntensity = 0.8 + Math.sin(t * 1.6) * 0.12;
  const on = Math.sin(t * 2.4) > 0;
  redLights[0].material = on ? mRedOn : mRedOff;
  redLights[1].material = on ? mRedOff : mRedOn;
});
