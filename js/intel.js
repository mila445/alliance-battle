// Разведка: решётчатая радарная вышка с вращающейся тарелкой (сзади слева)
// и здание управления (спереди справа, входом в +z). Толстая труба связывает их.
//
// ВАЖНО про лёгкость: неподвижные детали СКЛЕЕНЫ — по одной детали на каждый
// материал (функция merge). Раньше вышка была из ~100 отдельных палочек.
// Новые неподвижные мелочи добавлять в списки (L.dark, L.sand и т.д.), а не отдельными Mesh.
// Настоящих ламп (PointLight) нет — всё свечение сделано светящим цветом.
// Тёмные детали здания — МАТОВЫЙ графит (mTrim): металлический M.darkSteel без отражений
// выходит почти чёрным, и здание становилось мрачным.
//
// Точка группы (24, -4) нужна arrange.js — не двигать. Всё содержимое держать
// в квадрате ±5.5 вокруг неё: в arrange.js стоит размер 11.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const IX = 24, IZ = -4; // положение разведки на площадке

// ---------- материалы ----------
const mLattice = new THREE.MeshStandardMaterial({ color: 0x41463f, metalness: 0.55, roughness: 0.6 });
const mDish = new THREE.MeshStandardMaterial({
  color: 0x6b7a45, metalness: 0.3, roughness: 0.7, side: THREE.DoubleSide, flatShading: true
});
const mGlow = new THREE.MeshStandardMaterial({
  color: 0xffd98a, emissive: 0xffa828, emissiveIntensity: 1.1, roughness: 0.4, metalness: 0.1
});
const mWin = new THREE.MeshStandardMaterial({
  color: 0xffe2a0, emissive: 0xffb840, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.1
});
const mSand = new THREE.MeshStandardMaterial({ color: 0xc8b993, roughness: 0.9, metalness: 0.05 });
const mTrim = new THREE.MeshStandardMaterial({ color: 0x5b6066, roughness: 0.75, metalness: 0.25 });
const mRadome = new THREE.MeshStandardMaterial({ color: 0xd3d6d8, roughness: 0.45, metalness: 0.3 });
const mRed = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
const mRedOff = new THREE.MeshBasicMaterial({ color: 0x4a1410 });
const mFeed = new THREE.MeshBasicMaterial({ color: 0xffe07a });

const intel = new THREE.Group();
intel.position.set(IX, 0, IZ);
scene.add(intel);

// ---------- склейка геометрий в одну деталь ----------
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
function ball(list, r, x, y, z) {
  const g = new THREE.SphereGeometry(r, 8, 6);
  g.translate(x, y, z);
  list.push(g);
}

// списки деталей по материалам (склеиваются в конце)
const L = { conc: [], sand: [], olive: [], dark: [], win: [], glow: [], yellow: [] };

// ---------- плита ----------
const Y0 = 0.5;   // верх плиты
box(L.conc, 11.0, Y0, 11.0, 0, Y0 / 2, 0);
const trim = shadowed(new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.14, 11.3), M.darkSteel));
trim.position.y = 0.07;
intel.add(trim);

// ==========================================================
// РЕШЁТЧАТАЯ ВЫШКА (сзади слева)
// ==========================================================
const TX = -2.4, TZ = -2.2;
const tower = new THREE.Group();
tower.position.set(TX, 0, TZ);
intel.add(tower);

const H = 9;            // высота решётки
const baseW = 4.0;      // ширина у основания
const topW = 2.0;       // ширина наверху
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

function pt(level, c, out = 0) {
  const w = baseW + (topW - baseW) * (level / H) + out;
  return V(c[0] * w / 2, Y0 + level, c[1] * w / 2);
}

const lattice = [], tGlow = [], footings = [];

for (const c of corners) {
  rod(lattice, pt(0, c), pt(H, c), 0.24);                       // ноги
  const f = pt(0, c);
  box(footings, 1.1, 0.7, 1.1, f.x, Y0 + 0.35, f.z);            // бетонные опоры
}

const SECT = 4;
for (let i = 0; i < SECT; i++) {
  const l0 = (i / SECT) * H, l1 = ((i + 1) / SECT) * H;
  for (let j = 0; j < 4; j++) {
    const a = corners[j], b = corners[(j + 1) % 4];
    rod(lattice, pt(l1, a), pt(l1, b), 0.13);                    // пояс
    rod(lattice, pt(l0, a), pt(l1, b), 0.08, 4);                 // раскосы крестом
    rod(lattice, pt(l0, b), pt(l1, a), 0.08, 4);
  }
  if (i === 0 || i === 2) {                                      // жёлтые фонари на поясах
    for (const c of corners) {
      const p = pt(l1, c, 0.55);
      box(tGlow, 0.3, 0.4, 0.3, p.x, p.y - 0.35, p.z);
    }
  }
}

tower.add(shadowed(new THREE.Mesh(merge(lattice), mLattice)));
tower.add(shadowed(new THREE.Mesh(merge(footings), M.concrete)));

// ---------- верхняя площадка ----------
const DY = Y0 + H + 0.18;
const DECK_TOP = DY + 0.18;

const deck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 0.36, 8), M.darkSteel));
deck.position.y = DY;
tower.add(deck);
{
  const g = new THREE.CylinderGeometry(1.86, 1.86, 0.14, 8);   // кольцо подсветки под настилом
  g.translate(0, DY - 0.27, 0);
  tGlow.push(g);
}

const rail = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  const x = Math.sin(a) * 1.95, z = Math.cos(a) * 1.95;
  rod(rail, V(x, DECK_TOP, z), V(x, DECK_TOP + 0.7, z), 0.06, 4);
}
for (const [y, r] of [[0.7, 0.07], [0.36, 0.05]]) {
  const g = new THREE.TorusGeometry(1.95, r, 4, 16);
  g.rotateX(Math.PI / 2);
  g.translate(0, DECK_TOP + y, 0);
  rail.push(g);
}
// мачта на кронштейне за краем настила — тарелка её не задевает
const MX = 1.9, MZ = -1.9;
box(rail, 0.8, 0.24, 0.8, MX - 0.15, DY, MZ + 0.15);
rod(rail, V(MX, DY, MZ), V(MX, DY + 5.2, MZ), 0.08, 6);
tower.add(shadowed(new THREE.Mesh(merge(rail), M.darkSteel)));
tower.add(new THREE.Mesh(merge(tGlow), mGlow));

const redMast = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mRed);
redMast.position.set(MX, DY + 5.35, MZ);
tower.add(redMast);

const turret = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.45, 10), M.darkSteel));
turret.position.y = DECK_TOP + 0.225;
tower.add(turret);
const turretBand = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.13, 0.12, 10), mGlow);
turretBand.position.y = DECK_TOP + 0.2;
tower.add(turretBand);

// ---------- вращающаяся тарелка (крутится только spin) ----------
const spin = new THREE.Group();
spin.position.y = DECK_TOP + 0.45;
tower.add(spin);

const rotor = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 10), M.olive));
rotor.position.y = 0.15;
spin.add(rotor);
const mount = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.8), M.darkSteel));
mount.position.set(0, 1.25, -0.2);
spin.add(mount);

const R = 4.0, TH = 0.62, EL = 0.45;
const RIM = R * Math.sin(TH), DEPTH = R * (1 - Math.cos(TH));

const pivot = new THREE.Group();
pivot.position.set(0, 2.2, -0.2);
pivot.rotation.x = -(Math.PI / 2 + EL);   // чаша смотрит вперёд и чуть вверх
spin.add(pivot);
{
  const g = new THREE.SphereGeometry(R, 16, 4, 0, Math.PI * 2, 0, TH);
  g.translate(0, -R, 0);
  pivot.add(shadowed(new THREE.Mesh(g, mDish)));
}
const dishSteel = [];
{
  const g = new THREE.TorusGeometry(RIM, 0.12, 4, 20);           // обод
  g.rotateX(Math.PI / 2);
  g.translate(0, -DEPTH, 0);
  dishSteel.push(g);
  const hub = new THREE.CylinderGeometry(0.4, 0.55, 0.6, 8);     // ступица сзади
  hub.translate(0, 0.25, 0);
  dishSteel.push(hub);
  const feed = new THREE.CylinderGeometry(0.15, 0.24, 0.55, 6);  // облучатель
  feed.translate(0, -2.0, 0);
  dishSteel.push(feed);
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
    rod(dishSteel, V(Math.cos(a) * RIM, -DEPTH, Math.sin(a) * RIM), V(0, -1.85, 0), 0.06, 4);
  }
}
pivot.add(shadowed(new THREE.Mesh(merge(dishSteel), M.darkSteel)));

const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mFeed);
feedTip.position.y = -2.35;
pivot.add(feedTip);
const redDish = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mRed);
redDish.position.y = 0.68;
pivot.add(redDish);

// ==========================================================
// ЗДАНИЕ УПРАВЛЕНИЯ (спереди справа, вход в +z)
// ==========================================================
const BX = 2.5, BZ = 2.6, BW = 5.8, BD = 4.0, BH = 2.6;
const FLOOR = Y0 + 0.4;              // верх цоколя
const FZ = BZ + BD / 2;              // 4.6 — плоскость фасада
const EX = BX + BW / 2;              // восточная стена
const WX = BX - BW / 2;              // западная стена (к вышке)
const RT = FLOOR + BH + 0.25;        // верх крыши

box(L.conc, BW + 0.4, 0.4, BD + 0.4, BX, Y0 + 0.2, BZ);                 // цоколь
box(L.sand, BW, BH, BD, BX, FLOOR + BH / 2, BZ);                        // корпус
box(L.dark, BW + 0.12, 0.35, BD + 0.12, BX, FLOOR + 0.175, BZ);         // тёмный низ
box(L.olive, BW + 0.16, 0.55, BD + 0.16, BX, FLOOR + BH - 0.2, BZ);     // оливковый пояс
box(L.dark, BW + 0.36, 0.2, BD + 0.36, BX, FLOOR + BH + 0.15, BZ);      // крыша
for (const sx of [-1, 1]) {                                             // угловые пилоны
  for (const sz of [-1, 1]) {
    box(L.dark, 0.4, BH + 0.1, 0.4, BX + sx * BW / 2, FLOOR + BH / 2, BZ + sz * BD / 2);
  }
}

// окна: тёмная рама + светящееся стекло, стекло выступает из рамы
const WY = FLOOR + 1.4;
function winFront(x, w) {
  box(L.dark, w + 0.18, 0.88, 0.08, x, WY, FZ + 0.04);
  box(L.win, w, 0.7, 0.1, x, WY, FZ + 0.07);
}
function winSide(sideX, s, z, w) {
  box(L.dark, 0.08, 0.88, w + 0.18, sideX + s * 0.04, WY, z);
  box(L.win, 0.1, 0.7, w, sideX + s * 0.07, WY, z);
}
winFront(BX - 2.05, 0.8);
winFront(BX - 1.05, 0.8);
winFront(BX + 2.15, 0.7);
winSide(EX, 1, BZ - 0.8, 1.0);
winSide(EX, 1, BZ + 0.7, 1.0);
winSide(WX, -1, BZ + 0.9, 0.9);

// вход: портал, светящиеся стеклянные двери, козырёк, фонари, ступени
const DX = BX + 0.75;
box(L.dark, 1.5, 2.1, 0.14, DX, FLOOR + 1.05, FZ + 0.07);
box(L.win, 1.0, 1.65, 0.1, DX, FLOOR + 0.85, FZ + 0.15);
box(L.dark, 0.07, 1.65, 0.06, DX, FLOOR + 0.85, FZ + 0.22);
box(L.olive, 2.0, 0.18, 0.9, DX, FLOOR + 2.2, FZ + 0.45);
box(L.glow, 1.4, 0.12, 0.1, DX, FLOOR + 2.2, FZ + 0.92);
for (const s of [-1, 1]) box(L.glow, 0.16, 0.4, 0.12, DX + s * 0.95, FLOOR + 1.2, FZ + 0.1);
for (let i = 0; i < 3; i++) {
  const top = FLOOR - i * 0.133;
  box(L.conc, 1.8, top - Y0 + 0.02, 0.36, DX, (top + Y0) / 2, FZ + 0.18 + i * 0.36);
}
for (const s of [-1, 1]) box(L.yellow, 0.14, 0.32, 1.1, DX + s * 1.0, Y0 + 0.3, FZ + 0.6);

// прожекторы на передних пилонах
for (const sx of [-1, 1]) {
  const x = BX + sx * BW / 2;
  box(L.dark, 0.34, 0.3, 0.3, x, FLOOR + BH - 0.75, FZ + 0.3);
  box(L.glow, 0.26, 0.2, 0.08, x, FLOOR + BH - 0.75, FZ + 0.47);
}

// крыша: вентиляция, блок с радомом, две антенны
box(L.olive, 1.5, 0.6, 1.1, BX - 1.6, RT + 0.3, BZ - 0.6);
box(L.glow, 1.0, 0.1, 0.06, BX - 1.6, RT + 0.32, BZ - 0.02);
for (let i = 0; i < 3; i++) box(L.dark, 1.3, 0.06, 0.12, BX - 1.6, RT + 0.62, BZ - 0.95 + i * 0.35);
box(L.dark, 1.0, 0.45, 1.0, BX + 0.7, RT + 0.225, BZ - 0.5);
const radome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), mRadome));
radome.position.set(BX + 0.7, RT + 0.45 + 0.5, BZ - 0.5);
intel.add(radome);

const ANT = [[BX + 2.3, BZ - 1.3, 2.2], [BX - 2.4, BZ + 1.3, 1.6]];
const redRoof = [];
for (const [ax, az, h] of ANT) {
  box(L.dark, 0.36, 0.2, 0.36, ax, RT + 0.1, az);
  rod(L.dark, V(ax, RT, az), V(ax, RT + h, az), 0.08, 6);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), mRed);
  bulb.position.set(ax, RT + h + 0.12, az);
  intel.add(bulb);
  redRoof.push(bulb);
}

// ---------- труба от здания к шкафу оборудования под вышкой ----------
const PY = FLOOR + 1.9, PZ = BZ - 0.9;
box(L.olive, 1.3, 1.6, 1.1, TX, Y0 + 0.8, TZ + 0.3);                   // шкаф оборудования
box(L.glow, 0.7, 0.12, 0.06, TX, Y0 + 1.25, TZ + 0.88);
rod(L.dark, V(WX - 0.2, PY, PZ), V(TX, PY, PZ), 0.15, 8);
rod(L.dark, V(TX, PY, PZ), V(TX, PY, TZ + 0.6), 0.15, 8);
rod(L.dark, V(TX, PY, TZ + 0.6), V(TX, Y0 + 1.6, TZ + 0.6), 0.15, 8);
ball(L.dark, 0.2, TX, PY, PZ);
ball(L.dark, 0.2, TX, PY, TZ + 0.6);
rod(L.dark, V(WX - 1.0, Y0, PZ), V(WX - 1.0, PY, PZ), 0.08, 6);          // опора трубы

// ---------- склеиваем всё неподвижное ----------
intel.add(shadowed(new THREE.Mesh(merge(L.conc), M.concrete)));
intel.add(shadowed(new THREE.Mesh(merge(L.sand), mSand)));
intel.add(shadowed(new THREE.Mesh(merge(L.olive), M.olive)));
intel.add(shadowed(new THREE.Mesh(merge(L.dark), mTrim)));
intel.add(shadowed(new THREE.Mesh(merge(L.yellow), M.yellow)));
intel.add(new THREE.Mesh(merge(L.win), mWin));
intel.add(new THREE.Mesh(merge(L.glow), mGlow));

// ==========================================================
// АНИМАЦИЯ
// ==========================================================
updaters.push(t => {
  spin.rotation.y = t * 0.6;                                       // ровное бесконечное вращение
  const blink = Math.sin(t * 3.0) > 0;                             // красные огни мигают
  redMast.material = blink ? mRed : mRedOff;
  redDish.material = blink ? mRedOff : mRed;
  redRoof[0].material = Math.sin(t * 2.2 + 1) > 0 ? mRed : mRedOff;
  redRoof[1].material = Math.sin(t * 2.2 + 2.6) > 0 ? mRed : mRedOff;
  feedTip.scale.setScalar(1.05 + 0.25 * Math.sin(t * 4));         // индикатор пульсирует
  mGlow.emissiveIntensity = 0.95 + Math.sin(t * 1.3) * 0.15;      // мягкое дыхание подсветки
});
