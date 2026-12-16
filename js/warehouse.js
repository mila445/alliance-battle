// Склад: металлический промышленный ангар, открытая грузовая площадка с контейнерами
// и большая жёлтая роботизированная рука, которая переносит контейнер.
//
// Цикл руки (13 с): поворот к контейнеру → опускание → захват → подъём → поворот →
// опускание на другое место → отпускание → подъём и возврат; поставленный контейнер
// растворяется и снова появляется на месте погрузки. Это ОДИН и тот же объект —
// новые контейнеры не создаются.
//
// Рука считается по суставам (плечо, локоть, кисть всегда вертикальна): точка захвата
// идёт по заданной траектории, углы суставов вычисляются. Контейнер в переносе ставится
// ровно под захват, поэтому не проваливается и не отрывается.
//
// Раскладка: группа стоит в (0, -8), arrange.js ставит её в клетку (-3, 2) фасадом (+z)
// к штабу. Своей плиты нет: площадкой служит общая подставка, на ней только разметка.
// Раньше склад собирался из догружаемых моделей Kenney — теперь всё кодом, ждать нечего,
// но warehouseReady оставлен (сразу готов), его ждёт arrange.js.
//
// Лёгкость: неподвижное склеено по одной детали на материал (списки L.*),
// настоящих ламп нет. Металл без отражений темнеет — поэтому metalness низкий.
import { THREE, scene, shadowed, updaters } from './core.js';

const warehouse = new THREE.Group();
warehouse.position.set(0, 0, -8);
scene.add(warehouse);
export const warehouseReady = Promise.resolve();

// ---------- материалы ----------
const std = (color, rough = 0.6, metal = 0.2, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const mPanel = std(0xffffff, 0.6, 0.2, { vertexColors: true });   // стены: оттенки стали
const mSteel = std(0xa4aab0);              // стальной серый
const mDark = std(0x60656b, 0.65, 0.25);   // тёмно-серый
const mGraph = std(0x464b51, 0.7, 0.3);    // графит
const mSilver = std(0xc9ced3, 0.35, 0.45);  // серебристый: трубы, перила
const mBlack = std(0x1d1f22, 0.8, 0.3);
const mYellow = std(0xe3b02a, 0.55, 0.25);
const mArm = std(0xe0a21c, 0.5, 0.35);     // жёлтая рука
const mConc = std(0x9a958d, 0.95, 0.05);
const flat = c => new THREE.MeshStandardMaterial({
  color: c, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});
const mLine = flat(0xd9ad2c), mLineD = flat(0x2a2c2f);
const mGlowA = std(0xffe0a0, 0.4, 0.1, { emissive: 0xffaa40, emissiveIntensity: 0.9 });
const mGlowW = std(0xfff4d8, 0.4, 0.1, { emissive: 0xffe9b8, emissiveIntensity: 1.0 });
const mInside = new THREE.MeshBasicMaterial({ color: 0x17181b });
const mRedOn = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
const mRedOff = new THREE.MeshBasicMaterial({ color: 0x4a1410 });
const CONT = { red: 0x9c2a22, blue: 0x2d5b8c, olive: 0x5f6d3a, grey: 0x7c8288 };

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
function box(list, w, h, d, x, y, z, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  list.push(g);
  return g;
}
function rod(list, a, b, r, seg = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, dir.length(), seg, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(dir, 0.5), q, V(1, 1, 1)));
  list.push(g);
}
function cyl(list, r, h, x, y, z, seg = 12) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.translate(x, y + h / 2, z);
  list.push(g);
  return g;
}
// панель стены своего оттенка стали
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const SHADES = [0xa2a8ae, 0x979da3, 0xadb3b8, 0x9ea4aa, 0xb5babf].map(c => new THREE.Color(c));
function panel(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const c = SHADES[Math.floor(rnd() * SHADES.length)];
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.translate(x, y, z);
  L.panel.push(g);
}

const L = {
  panel: [], steel: [], dark: [], graph: [], silver: [], black: [], yellow: [], conc: [],
  line: [], lineD: [], glowA: [], glowW: [], inside: []
};

// ==========================================================
// АНГАР (сзади слева): x -6..1, z -6..-1
// ==========================================================
const HX0 = -6, HX1 = 1, HZ0 = -6, HZ1 = -1;
const HW = HX1 - HX0, HD = HZ1 - HZ0, HCX = (HX0 + HX1) / 2, HCZ = (HZ0 + HZ1) / 2;
const WH = 3.0, RISE = 1.0;                       // высота стен и подъём крыши
const DOOR0 = -4.6, DOOR1 = -0.6, DOORH = 2.55;   // проём ворот

// цоколь
box(L.graph, HW + 0.2, 0.3, HD + 0.2, HCX, 0.15, HCZ);
// стены панелями разных оттенков
for (let x = HX0; x < HX1 - 0.01; x += 1) {
  panel(1, WH - 0.3, 0.16, x + 0.5, 0.3 + (WH - 0.3) / 2, HZ0);              // задняя
}
for (let z = HZ0; z < HZ1 - 0.01; z += 1) {
  panel(0.16, WH - 0.3, 1, HX0, 0.3 + (WH - 0.3) / 2, z + 0.5);              // левая
  panel(0.16, WH - 0.3, 1, HX1, 0.3 + (WH - 0.3) / 2, z + 0.5);              // правая
}
// передняя стена вокруг проёма
panel(DOOR0 - HX0, WH - 0.3, 0.16, (HX0 + DOOR0) / 2, 0.3 + (WH - 0.3) / 2, HZ1);
panel(HX1 - DOOR1, WH - 0.3, 0.16, (HX1 + DOOR1) / 2, 0.3 + (WH - 0.3) / 2, HZ1);
panel(DOOR1 - DOOR0, WH - DOORH, 0.16, (DOOR0 + DOOR1) / 2, DOORH + (WH - DOORH) / 2, HZ1);
// рёбра на стенах (ребристый металл)
for (let x = HX0 + 0.25; x < HX1; x += 0.5) box(L.dark, 0.07, WH - 0.4, 0.06, x, 0.3 + (WH - 0.4) / 2 + 0.05, HZ0 - 0.1);
for (let z = HZ0 + 0.25; z < HZ1; z += 0.5) {
  box(L.dark, 0.06, WH - 0.4, 0.07, HX0 - 0.1, 0.3 + (WH - 0.4) / 2 + 0.05, z);
  box(L.dark, 0.06, WH - 0.4, 0.07, HX1 + 0.1, 0.3 + (WH - 0.4) / 2 + 0.05, z);
}
for (let x = HX0 + 0.25; x < HX1; x += 0.5) {
  if (x > DOOR0 - 0.1 && x < DOOR1 + 0.1) continue;
  box(L.dark, 0.07, WH - 0.4, 0.06, x, 0.3 + (WH - 0.4) / 2 + 0.05, HZ1 + 0.1);
}
// угловые стойки и пояс поверху
for (const x of [HX0, HX1]) for (const z of [HZ0, HZ1]) box(L.graph, 0.35, WH + 0.1, 0.35, x, (WH + 0.1) / 2, z);
for (const z of [HZ0, HZ1]) box(L.graph, HW + 0.3, 0.2, 0.26, HCX, WH - 0.05, z);
for (const x of [HX0, HX1]) box(L.graph, 0.26, 0.2, HD + 0.3, x, WH - 0.05, HCZ);

// крыша: пологий свод вдоль z
{
  const R = (HW * HW / 4 + RISE * RISE) / (2 * RISE);
  const half = Math.asin(HW / 2 / R);
  const g = new THREE.CylinderGeometry(R, R, HD + 0.5, 14, 1, true, Math.PI - half, half * 2);
  g.rotateX(Math.PI / 2);
  g.translate(HCX, WH + RISE - R, HCZ);
  L.steel.push(g);
  // торцы крыши (фронтоны)
  const s = new THREE.Shape();
  s.moveTo(-HW / 2, 0);
  for (let i = 0; i <= 14; i++) {
    const t = -half + (2 * half * i) / 14;
    s.lineTo(R * Math.sin(t), R * Math.cos(t) - (R - RISE));
  }
  s.lineTo(HW / 2, 0);
  for (const z of [HZ0, HZ1]) {
    const f = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false });
    f.translate(HCX, WH, z - 0.08);
    L.dark.push(f);
  }
  // рёбра крыши
  for (let z = HZ0 - 0.2; z <= HZ1 + 0.21; z += 1.05) {
    const t = new THREE.TorusGeometry(R + 0.04, 0.07, 4, 14, half * 2);
    t.rotateZ(Math.PI / 2 - half);
    t.translate(HCX, WH + RISE - R, z);
    L.graph.push(t);
  }
  // вентблоки на крыше
  for (const [x, z] of [[HCX - 1.6, HCZ - 1], [HCX + 1.6, HCZ + 0.6]]) {
    const y = WH + RISE - R + Math.sqrt(R * R - (x - HCX) ** 2);
    box(L.dark, 1.1, 0.5, 0.9, x, y + 0.15, z);
    for (let k = 0; k < 4; k++) box(L.black, 0.9, 0.04, 0.05, x, y + 0.05 + k * 0.1, z + 0.46);
  }
  const yt = WH + RISE;
  box(L.graph, 1.3, 0.45, 1.1, HCX, yt + 0.18, HCZ - 0.4);
  cyl(L.dark, 0.4, 0.08, HCX, yt + 0.4, HCZ - 0.4, 16);
}
// вентилятор на крыше
const fan = new THREE.Group();
fan.position.set(HCX, WH + RISE + 0.5, HCZ - 0.4);
{
  const a = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(0.66, 0.03, 0.11); g.rotateY(i * Math.PI / 2); a.push(g); }
  fan.add(new THREE.Mesh(merge(a), mSilver));
}
warehouse.add(fan);
// маячок на крыше
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mRedOn);
beacon.position.set(HCX + 1.6, WH + RISE + 0.35, HCZ + 0.6);
warehouse.add(beacon);

// проём: тёмное нутро, свет, контейнер внутри
box(L.inside, DOOR1 - DOOR0, DOORH, 0.05, (DOOR0 + DOOR1) / 2, DOORH / 2, HZ0 + 0.3);
box(L.inside, 0.05, DOORH, HD - 0.4, DOOR0 + 0.03, DOORH / 2, HCZ);
box(L.inside, 0.05, DOORH, HD - 0.4, DOOR1 - 0.03, DOORH / 2, HCZ);
box(L.inside, DOOR1 - DOOR0, 0.05, HD - 0.4, (DOOR0 + DOOR1) / 2, DOORH, HCZ);
box(L.dark, DOOR1 - DOOR0, 0.04, HD - 0.3, (DOOR0 + DOOR1) / 2, 0.02, HCZ);
for (const z of [HZ0 + 1.2, HZ0 + 2.6, HZ0 + 4.0]) box(L.glowA, 2.2, 0.05, 0.18, (DOOR0 + DOOR1) / 2, DOORH - 0.06, z);
// рама проёма с жёлто-чёрными полосами
box(L.graph, 0.22, DOORH, 0.24, DOOR0 - 0.1, DOORH / 2, HZ1 + 0.05);
box(L.graph, 0.22, DOORH, 0.24, DOOR1 + 0.1, DOORH / 2, HZ1 + 0.05);
box(L.graph, DOOR1 - DOOR0 + 0.4, 0.22, 0.24, (DOOR0 + DOOR1) / 2, DOORH + 0.05, HZ1 + 0.05);
for (let k = 0; k < 5; k++) {
  for (const x of [DOOR0 - 0.1, DOOR1 + 0.1]) {
    const g = new THREE.BoxGeometry(0.24, 0.16, 0.02);
    g.rotateZ(0.6);
    g.translate(x, 0.25 + k * 0.45, HZ1 + 0.18);
    L.yellow.push(g);
  }
}
box(L.glowW, 1.6, 0.14, 0.05, (DOOR0 + DOOR1) / 2, DOORH + 0.3, HZ1 + 0.12);       // свет над воротами
// раздвижные ворота: две створки сдвинуты к краям (открыты), направляющая сверху
box(L.graph, DOOR1 - DOOR0 + 3.2, 0.14, 0.14, (DOOR0 + DOOR1) / 2, DOORH + 0.2, HZ1 + 0.3);
for (const [x0, x1] of [[HX0 + 0.1, DOOR0 + 0.5], [DOOR1 - 0.5, HX1 - 0.1]]) {
  box(L.steel, x1 - x0, DOORH - 0.1, 0.1, (x0 + x1) / 2, (DOORH - 0.1) / 2 + 0.05, HZ1 + 0.28);
  for (let x = x0 + 0.2; x < x1; x += 0.35) box(L.dark, 0.05, DOORH - 0.3, 0.04, x, DOORH / 2, HZ1 + 0.34);
  box(L.yellow, x1 - x0, 0.12, 0.04, (x0 + x1) / 2, 0.35, HZ1 + 0.35);
}
// окно и дверь на правой стене, лестница на крышу, техпанели
box(L.dark, 0.06, 1.9, 0.9, HX1 + 0.12, 0.95 + 0.3, HZ0 + 1.1);                   // дверь
box(L.glowA, 0.05, 0.08, 0.6, HX1 + 0.14, 2.3, HZ0 + 1.1);
for (const z of [HZ0 + 2.6, HZ0 + 3.6]) {
  box(L.graph, 0.08, 0.7, 0.8, HX1 + 0.12, 1.8, z);
  box(L.glowA, 0.04, 0.5, 0.6, HX1 + 0.17, 1.8, z);
}
// лестница на крышу по левой стене
for (const dz of [-0.25, 0.25]) rod(L.silver, V(HX0 - 0.25, 0, HZ0 + 1.5 + dz), V(HX0 - 0.25, WH + 0.6, HZ0 + 1.5 + dz), 0.04, 6);
for (let y = 0.3; y < WH + 0.5; y += 0.3) rod(L.silver, V(HX0 - 0.25, y, HZ0 + 1.25), V(HX0 - 0.25, y, HZ0 + 1.75), 0.025, 5);
// трубы вдоль левой стены
for (const [y, r] of [[1.0, 0.12], [1.35, 0.09]]) {
  rod(L.silver, V(HX0 - 0.3, y, HZ0 + 2.2), V(HX0 - 0.3, y, HZ1 - 0.3), r);
  rod(L.silver, V(HX0 - 0.3, y, HZ1 - 0.3), V(HX0 - 0.3, 0.1, HZ1 - 0.3), r);
}
for (let z = HZ0 + 2.6; z < HZ1; z += 0.9) box(L.graph, 0.2, 0.55, 0.08, HX0 - 0.22, 1.15, z);
// трубы по задней стене
rod(L.silver, V(HX0 + 0.5, 2.2, HZ0 - 0.3), V(HX1 - 0.5, 2.2, HZ0 - 0.3), 0.11);
for (let x = HX0 + 1; x < HX1; x += 1.2) box(L.graph, 0.08, 0.35, 0.2, x, 2.2, HZ0 - 0.2);
// светильники по периметру
for (const [x, z, dx, dz] of [[HX0 + 1, HZ1, 0, 1], [HX1 - 0.8, HZ1, 0, 1], [HX1, HZ0 + 2, 1, 0], [HX0, HZ0 + 3.5, -1, 0], [HCX, HZ0, 0, -1]]) {
  box(L.graph, 0.4 + Math.abs(dz) * 0, 0.18, 0.4, x + dx * 0.2, WH - 0.35, z + dz * 0.2);
  box(L.glowW, 0.3, 0.06, 0.3, x + dx * 0.2, WH - 0.45, z + dz * 0.2);
}
// бочки и техшкафы у ангара
for (const [x, z] of [[1.45, -1.55], [1.9, -1.3], [1.5, -1.05]]) {
  cyl(L.dark, 0.2, 0.55, x, 0, z, 10);
  cyl(L.yellow, 0.205, 0.05, x, 0.42, z, 10);
}
box(L.steel, 0.8, 1.2, 0.5, HX0 + 0.8, 0.6, HZ1 + 0.7);
box(L.glowA, 0.4, 0.25, 0.03, HX0 + 0.8, 0.85, HZ1 + 0.96);
box(L.dark, 0.6, 0.06, 0.04, HX0 + 0.8, 0.45, HZ1 + 0.96);

// ==========================================================
// КОНТЕЙНЕРЫ (одна общая геометрия на все)
// ==========================================================
const CL = 3.0, CH = 1.3, CW = 1.3;   // длина вдоль x, высота, ширина
const RAIL = 0.12;                    // высота опор под контейнером
const contGeo = (() => {
  const a = [];
  box(a, CL, CH, CW, 0, CH / 2, 0);
  for (let x = -CL / 2 + 0.2; x < CL / 2 - 0.1; x += 0.22) {          // гофра по бокам
    box(a, 0.08, CH - 0.2, 0.04, x, CH / 2, CW / 2 + 0.02);
    box(a, 0.08, CH - 0.2, 0.04, x, CH / 2, -CW / 2 - 0.02);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(a, 0.12, CH + 0.02, 0.12, sx * (CL / 2 - 0.05), CH / 2, sz * (CW / 2 - 0.05));
  for (const sz of [-1, 1]) {                                          // верхние и нижние брусья
    box(a, CL, 0.1, 0.1, 0, CH - 0.05, sz * (CW / 2 - 0.03));
    box(a, CL, 0.1, 0.1, 0, 0.05, sz * (CW / 2 - 0.03));
  }
  for (const z of [-0.3, 0.3]) box(a, 0.04, CH - 0.2, 0.05, CL / 2 + 0.02, CH / 2, z);   // запоры дверей
  box(a, 0.03, CH - 0.15, 0.02, CL / 2 + 0.02, CH / 2, 0);
  return merge(a);
})();
const contMat = {};
for (const [k, c] of Object.entries(CONT)) contMat[k] = std(c, 0.65, 0.2);
function container(color, x, y, z, ry = 0, parent = warehouse, mat = null) {
  const m = shadowed(new THREE.Mesh(contGeo, mat || contMat[color]));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  parent.add(m);
  return m;
}
function rails(x, z, ry) {                                             // металлические опоры
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const off of [-1.1, 1.1]) {
    box(L.graph, 0.3, RAIL, CW + 0.2, x + c * off, RAIL / 2, z - s * off, ry);
  }
}
function outline(x, z, ry, w, d) {                                     // жёлтый прямоугольник на земле
  for (const [lx, lz, lw, ld] of [[0, d / 2, w, 0.1], [0, -d / 2, w, 0.1], [w / 2, 0, 0.1, d], [-w / 2, 0, 0.1, d]]) {
    const c = Math.cos(ry), s = Math.sin(ry);
    box(L.line, lw, 0.02, ld, x + lx * c + lz * s, 0.01, z - lx * s + lz * c, ry);
  }
}
// внутри ангара и на площадке — неподвижные
container('grey', -2.6, 0.06, HZ0 + 1.6, 0);
container('red', -2.2, 0.06, HZ0 + 3.3, 0);
rails(-4.2, 4.3, 0); container('red', -4.2, RAIL, 4.3, 0); container('blue', -4.2, RAIL + CH, 4.3, 0);
outline(-4.2, 4.3, 0, CL + 0.4, CW + 0.4);
rails(-4.2, 2.45, 0); container('olive', -4.2, RAIL, 2.45, 0);
outline(-4.2, 2.45, 0, CL + 0.4, CW + 0.4);

// ==========================================================
// РОБОТИЗИРОВАННАЯ РУКА
// ==========================================================
const BX = 4.0, BZ = -2.0;            // центр основания
const BASE_H = 0.55;                  // высота постамента
const SX = 0.25, SH = 2.5;            // плечо относительно поворотной части
const L1 = 3.6, L2 = 3.4;             // плечо и предплечье
const LINK = 0.62, SPR = 0.18;        // подвес захвата и толщина рамы
const RR = 5.8;                       // радиус, на котором стоят оба места
const PHI_A = 145 * Math.PI / 180, PHI_B = 95 * Math.PI / 180, PHI_H = 120 * Math.PI / 180;
const spot = phi => [BX + RR * Math.cos(phi), BZ + RR * Math.sin(phi)];
const [AX, AZ] = spot(PHI_A), [BXs, BZs] = spot(PHI_B);
const yawOf = phi => -phi;            // контейнер длинной стороной вдоль руки
const WRIST_DOWN = RAIL + CH + LINK + SPR + 0.02;   // высота кисти при захвате
const WRIST_UP = 4.9;                 // высота кисти при переносе

// опоры и разметка мест A и B
for (const [x, z, phi] of [[AX, AZ, PHI_A], [BXs, BZs, PHI_B]]) {
  rails(x, z, yawOf(phi));
  outline(x, z, yawOf(phi), CL + 0.5, CW + 0.5);
}
// постамент: восьмигранник, жёлто-чёрная кайма, ступени, перила
{
  const g = new THREE.CylinderGeometry(1.7, 1.85, BASE_H, 8);
  g.translate(BX, BASE_H / 2, BZ);
  L.dark.push(g);
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    const seg = new THREE.BoxGeometry(0.7, 0.14, 0.06);
    seg.rotateY(-t + Math.PI / 2);
    seg.translate(BX + Math.cos(t) * 1.8, 0.2, BZ + Math.sin(t) * 1.8);
    (i % 2 ? L.black : L.yellow).push(seg);
  }
  cyl(L.graph, 1.25, 0.12, BX, BASE_H, BZ, 24);
  // ступени к постаменту
  for (let k = 0; k < 2; k++) box(L.steel, 0.9, 0.18 * (k + 1), 0.35, BX + 0.9, 0.09 * (k + 1), BZ + 1.95 - k * 0.3);
  // перила по задней половине
  for (let i = 0; i <= 6; i++) {
    const t = -Math.PI * 0.1 - (i / 6) * Math.PI * 0.8;
    rod(L.yellow, V(BX + Math.cos(t) * 1.55, BASE_H, BZ + Math.sin(t) * 1.55), V(BX + Math.cos(t) * 1.55, BASE_H + 0.7, BZ + Math.sin(t) * 1.55), 0.035, 6);
    if (i < 6) {
      const t2 = -Math.PI * 0.1 - ((i + 1) / 6) * Math.PI * 0.8;
      rod(L.yellow, V(BX + Math.cos(t) * 1.55, BASE_H + 0.7, BZ + Math.sin(t) * 1.55), V(BX + Math.cos(t2) * 1.55, BASE_H + 0.7, BZ + Math.sin(t2) * 1.55), 0.035, 6);
    }
  }
  // шкафы управления и кабель к постаменту
  box(L.steel, 0.9, 1.3, 0.55, BX + 1.6, 0.65, BZ - 2.4);
  box(L.glowA, 0.5, 0.3, 0.03, BX + 1.6, 0.95, BZ - 2.1);
  box(L.dark, 0.7, 0.06, 0.04, BX + 1.6, 0.6, BZ - 2.11);
  box(L.steel, 0.6, 1.0, 0.5, BX + 0.6, 0.5, BZ - 2.45);
  box(L.yellow, 0.6, 0.1, 0.52, BX + 0.6, 0.95, BZ - 2.45);
  rod(L.black, V(BX + 1.2, 0.08, BZ - 2.1), V(BX + 0.5, 0.08, BZ - 1.3), 0.06, 6);
  // кабельный канал от ангара
  box(L.graph, 1.3, 0.1, 0.25, 1.65, 0.05, BZ - 0.2);
}

// поворотная часть
const turret = new THREE.Group();
turret.position.set(BX, BASE_H + 0.12, BZ);
warehouse.add(turret);
{
  const a = { arm: [], graph: [], dark: [], black: [], yellow: [] };
  cyl(a.graph, 1.1, 0.5, 0, 0, 0, 20);
  cyl(a.yellow, 1.12, 0.1, 0, 0.35, 0, 20);
  box(a.arm, 1.6, 0.8, 1.5, -0.1, 0.9, 0);                               // корпус
  box(a.graph, 0.9, 0.5, 1.1, -0.85, 0.9, 0);                            // противовес
  for (const z of [-0.42, 0.42]) {                                        // щёки плечевого шарнира
    box(a.arm, 0.9, SH - 0.9, 0.16, SX, 0.9 + (SH - 0.9) / 2, z);
  }
  const j = new THREE.CylinderGeometry(0.42, 0.42, 1.1, 16);
  j.rotateX(Math.PI / 2); j.translate(SX, SH, 0); a.graph.push(j);
  const j2 = new THREE.CylinderGeometry(0.2, 0.2, 1.2, 12);
  j2.rotateX(Math.PI / 2); j2.translate(SX, SH, 0); a.black.push(j2);
  // крепление гидроцилиндра
  box(a.graph, 0.4, 0.3, 0.6, SX + 0.55, 1.3, 0);
  turret.add(shadowed(new THREE.Mesh(merge(a.arm), mArm)));
  turret.add(shadowed(new THREE.Mesh(merge(a.graph), mGraph)));
  turret.add(new THREE.Mesh(merge(a.black), mBlack));
  turret.add(new THREE.Mesh(merge(a.yellow), mYellow));
}
const shoulder = new THREE.Group();
shoulder.position.set(SX, SH, 0);
turret.add(shoulder);
{
  const a = { arm: [], graph: [] };
  box(a.arm, L1, 0.6, 0.6, L1 / 2, 0, 0);
  box(a.graph, L1 - 0.8, 0.08, 0.62, L1 / 2, 0.22, 0);
  const j = new THREE.CylinderGeometry(0.36, 0.36, 0.8, 16);
  j.rotateX(Math.PI / 2); j.translate(L1, 0, 0); a.graph.push(j);
  box(a.graph, 0.3, 0.2, 0.5, 1.6, -0.38, 0);                              // ухо гидроцилиндра
  shoulder.add(shadowed(new THREE.Mesh(merge(a.arm), mArm)));
  shoulder.add(shadowed(new THREE.Mesh(merge(a.graph), mGraph)));
}
const elbow = new THREE.Group();
elbow.position.set(L1, 0, 0);
shoulder.add(elbow);
{
  const a = { arm: [], graph: [], silver: [] };
  box(a.arm, L2, 0.45, 0.46, L2 / 2, 0, 0);
  box(a.graph, L2 - 0.6, 0.06, 0.48, L2 / 2, -0.16, 0);
  rod(a.silver, V(0.5, 0.3, 0.18), V(L2 - 0.4, 0.3, 0.18), 0.05, 6);       // шланги
  rod(a.silver, V(0.5, 0.3, -0.18), V(L2 - 0.4, 0.3, -0.18), 0.05, 6);
  const j = new THREE.CylinderGeometry(0.26, 0.26, 0.62, 14);
  j.rotateX(Math.PI / 2); j.translate(L2, 0, 0); a.graph.push(j);
  elbow.add(shadowed(new THREE.Mesh(merge(a.arm), mArm)));
  elbow.add(shadowed(new THREE.Mesh(merge(a.graph), mGraph)));
  elbow.add(new THREE.Mesh(merge(a.silver), mSilver));
}
// кисть: всегда держит захват вертикально
const wrist = new THREE.Group();
wrist.position.set(L2, 0, 0);
elbow.add(wrist);
const claws = [];
{
  const a = { graph: [], yellow: [], dark: [] };
  box(a.graph, 0.3, LINK, 0.3, 0, -LINK / 2, 0);
  box(a.yellow, CL - 0.1, SPR, CW - 0.2, 0, -LINK - SPR / 2, 0);            // рама-спредер
  box(a.dark, CL - 0.5, 0.06, CW - 0.4, 0, -LINK - 0.02, 0);
  rod(a.graph, V(0, -0.1, 0), V(-1.2, -LINK, 0), 0.04, 6);                 // растяжки
  rod(a.graph, V(0, -0.1, 0), V(1.2, -LINK, 0), 0.04, 6);
  wrist.add(shadowed(new THREE.Mesh(merge(a.graph), mGraph)));
  wrist.add(shadowed(new THREE.Mesh(merge(a.yellow), mYellow)));
  wrist.add(new THREE.Mesh(merge(a.dark), mDark));
  const clawGeo = new THREE.BoxGeometry(0.16, 0.6, 0.1);
  clawGeo.translate(0, -0.3, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const c = new THREE.Mesh(clawGeo, mGraph);
    c.userData.sz = sz;
    c.position.set(sx * (CL / 2 - 0.35), -LINK - SPR, 0);
    wrist.add(c);
    claws.push(c);
  }
}
// гидроцилиндр: корпус на поворотной части, шток к плечу (обновляется каждый кадр)
const hyd = new THREE.Group();
turret.add(hyd);
const hydBody = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 10), mSilver));
const hydRod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 8), mSilver);
hyd.add(hydBody, hydRod);
const H0 = new THREE.Vector2(SX + 0.55, 1.3);   // нижняя точка (в плоскости руки)

// переносимый контейнер — один на все циклы, с плавным растворением
const moverMat = std(CONT.red, 0.65, 0.2, { transparent: true });
const mover = container('red', AX, RAIL, AZ, yawOf(PHI_A), warehouse, moverMat);

// ==========================================================
// СКЛЕИВАЕМ НЕПОДВИЖНОЕ
// ==========================================================
const add = (list, mat, shadow = true) => {
  if (!list.length) return;
  const m = new THREE.Mesh(merge(list), mat);
  if (shadow) shadowed(m); else m.receiveShadow = true;
  warehouse.add(m);
};

// ---------- площадка: разметка, ограждения, освещение ----------
// полоса проезда и разметка у руки
for (let k = 0; k < 4; k++) box(L.line, 0.12, 0.02, 0.45, -0.7, 0.012, 3.5 + k * 0.75);   // въезд
for (let i = 0; i < 8; i++) {                                           // косая штриховка у постамента
  const g = new THREE.BoxGeometry(0.12, 0.02, 0.9);
  g.rotateY(0.7);
  g.translate(BX - 1.5 + i * 0.45, 0.012, BZ + 2.4);
  L.line.push(g);
}
// ограждение: бетонные столбики и графитовые секции по правому и переднему краю
function fence(x0, z0, x1, z1) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3));
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
    box(L.conc, 0.3, 0.7, 0.3, x, 0.35, z);
    box(L.graph, 0.34, 0.06, 0.34, x, 0.72, z);
    if (i < n) {
      const xn = x0 + (x1 - x0) * (i + 1) / n, zn = z0 + (z1 - z0) * (i + 1) / n;
      rod(L.graph, V(x, 0.6, z), V(xn, 0.6, zn), 0.035, 5);
      rod(L.graph, V(x, 0.3, z), V(xn, 0.3, zn), 0.035, 5);
      const g = new THREE.BoxGeometry(Math.hypot(xn - x, zn - z), 0.1, 0.06);
      g.rotateY(-Math.atan2(zn - z, xn - x));
      g.translate((x + xn) / 2, 0.06, (z + zn) / 2);
      L.yellow.push(g);
    }
  }
}
fence(6.2, -0.8, 6.2, 6.3);
fence(-6.2, 6.3, -2.6, 6.3);
fence(1.2, 6.3, 6.2, 6.3);
fence(-6.2, -0.5, -6.2, 6.3);
// фонари
for (const [x, z] of [[-5.85, 5.95], [5.85, 5.95], [5.85, -0.5]]) {
  box(L.graph, 0.22, 2.8, 0.22, x, 1.4, z);
  box(L.graph, 0.7, 0.12, 0.18, x, 2.85, z);
  for (const dx of [-0.18, 0.18]) {
    box(L.graph, 0.32, 0.28, 0.26, x + dx, 3.05, z);
    box(L.glowW, 0.26, 0.2, 0.03, x + dx, 3.05, z + 0.14);
  }
}

add(L.panel, mPanel);
add(L.steel, mSteel);
add(L.dark, mDark);
add(L.graph, mGraph);
add(L.silver, mSilver);
add(L.black, mBlack);
add(L.yellow, mYellow);
add(L.conc, mConc, false);
add(L.line, mLine, false);
add(L.lineD, mLineD, false);
warehouse.add(new THREE.Mesh(merge(L.inside), mInside));
warehouse.add(new THREE.Mesh(merge(L.glowA), mGlowA));
warehouse.add(new THREE.Mesh(merge(L.glowW), mGlowW));

// ==========================================================
// АНИМАЦИЯ
// ==========================================================
const ease = k => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;
// этапы: [длительность, угол от, угол до, кисть от, кисть до, захват от, до]
// захват: 0 — открыт, 1 — закрыт
const STAGES = [
  [1.5, PHI_H, PHI_A, WRIST_UP, WRIST_UP, 0, 0],       // поворот к контейнеру
  [1.5, PHI_A, PHI_A, WRIST_UP, WRIST_DOWN, 0, 0],     // опускание
  [0.5, PHI_A, PHI_A, WRIST_DOWN, WRIST_DOWN, 0, 1],   // захват
  [1.5, PHI_A, PHI_A, WRIST_DOWN, WRIST_UP, 1, 1],     // подъём
  [2.0, PHI_A, PHI_B, WRIST_UP, WRIST_UP, 1, 1],       // перенос
  [1.5, PHI_B, PHI_B, WRIST_UP, WRIST_DOWN, 1, 1],     // опускание
  [0.5, PHI_B, PHI_B, WRIST_DOWN, WRIST_DOWN, 1, 0],   // отпускание
  [1.5, PHI_B, PHI_B, WRIST_DOWN, WRIST_UP, 0, 0],     // подъём
  [1.5, PHI_B, PHI_H, WRIST_UP, WRIST_UP, 0, 0]        // возврат; контейнер растворяется
];
const CYCLE = STAGES.reduce((s, a) => s + a[0], 0) + 1.0;   // +1 с: контейнер появляется снова

function pose(t) {
  let c = t % CYCLE, i = 0;
  while (i < STAGES.length && c > STAGES[i][0]) { c -= STAGES[i][0]; i++; }
  if (i >= STAGES.length) return { phi: PHI_H, wy: WRIST_UP, grip: 0, stage: i, k: c };
  const s = STAGES[i], k = ease(Math.min(1, c / s[0]));
  return { phi: lerp(s[1], s[2], k), wy: lerp(s[3], s[4], k), grip: lerp(s[5], s[6], k), stage: i, k: c / s[0] };
}

function update(t) {
  const p = pose(t);
  turret.rotation.y = yawOf(p.phi);
  // обратная задача для двух звеньев в вертикальной плоскости руки
  const tx = RR - SX, ty = p.wy - (BASE_H + 0.12) - SH;
  const d = Math.min(L1 + L2 - 0.01, Math.hypot(tx, ty));
  const c2 = (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const q2 = Math.acos(Math.max(-1, Math.min(1, c2)));
  const q1 = Math.atan2(ty, tx) + Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
  shoulder.rotation.z = q1;
  elbow.rotation.z = -q2;
  wrist.rotation.z = -(q1 - q2);
  // захват
  for (const cl of claws) cl.position.z = cl.userData.sz * (CW / 2 + 0.06 + (1 - p.grip) * 0.25);
  // гидроцилиндр между корпусом и плечом
  const top = new THREE.Vector2(SX + 1.6 * Math.cos(q1) + 0.45 * Math.sin(q1), SH + 1.6 * Math.sin(q1) - 0.45 * Math.cos(q1));
  const dir = top.clone().sub(H0), len = dir.length(), ang = Math.atan2(dir.y, dir.x) - Math.PI / 2;
  hydBody.scale.set(1, len * 0.55, 1);
  hydBody.position.set(H0.x + dir.x * 0.275, H0.y + dir.y * 0.275, 0);
  hydBody.rotation.z = ang;
  hydRod.scale.set(1, len * 0.6, 1);
  hydRod.position.set(H0.x + dir.x * 0.7, H0.y + dir.y * 0.7, 0);
  hydRod.rotation.z = ang;
  // контейнер
  const s = p.stage;
  if (s >= 3 && s <= 5) {                      // висит в захвате
    const yaw = yawOf(p.phi);
    mover.position.set(BX + RR * Math.cos(p.phi), p.wy - LINK - SPR - 0.02 - CH, BZ + RR * Math.sin(p.phi));
    mover.rotation.y = yaw;
    moverMat.opacity = 1;
  } else if (s === 6 || s === 7 || s === 8) {  // стоит на месте B
    mover.position.set(BXs, RAIL, BZs);
    mover.rotation.y = yawOf(PHI_B);
    moverMat.opacity = s === 8 ? 1 - Math.min(1, p.k) : 1;
  } else {                                     // на месте A (в начале цикла проявляется)
    mover.position.set(AX, RAIL, AZ);
    mover.rotation.y = yawOf(PHI_A);
    moverMat.opacity = s >= STAGES.length ? Math.min(1, p.k) : 1;
  }
  mover.visible = moverMat.opacity > 0.02;
  moverMat.depthWrite = moverMat.opacity > 0.98;
  // мелочи
  fan.rotation.y = t * 3;
  beacon.material = Math.sin(t * 2.6) > 0 ? mRedOn : mRedOff;
}
update(0);
updaters.push(update);
