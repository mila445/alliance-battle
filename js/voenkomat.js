// Военкомат: строгое административное здание. Трёхэтажный центральный корпус с витражом
// и световым фонарём на крыше, двухэтажные крылья (слева боковой вход, справа гараж),
// широкая лестница со стеклянным козырьком, площадка с дорожками, клумбами и фонарями.
//
// ПО ТЗ ЗАПРЕЩЕНО: флаги, звёзды, гербы, эмблемы, надписи, щиты, плакаты и люди.
// Название показывается только подписью при нажатии (labels.js).
//
// Раскладка: группа стоит в точке (-30, 30), arrange.js ставит её в свободную клетку
// (-3, 4) фасадом (+z) к штабу. Всё содержимое держать в квадрате ±6.2 (в arrange.js размер 12.4).
//
// ВАЖНО про лёгкость: всё СКЛЕЕНО — по одной детали на материал (списки L.*).
// Настоящих ламп нет, стекло козырька непрозрачное.
import { THREE, scene, M, shadowed, updaters } from './core.js';

export const voenkomat = new THREE.Group();
voenkomat.position.set(-30, 0, 30);
scene.add(voenkomat);

// ---------- материалы ----------
const mWhite = new THREE.MeshStandardMaterial({ color: 0xdcdbd4, roughness: 0.75, metalness: 0.05 });
const mGray = new THREE.MeshStandardMaterial({ color: 0xa9adae, roughness: 0.7, metalness: 0.2 });
const mDark = new THREE.MeshStandardMaterial({ color: 0x45494e, roughness: 0.7, metalness: 0.3 });
const mOlive = new THREE.MeshStandardMaterial({ color: 0x66763f, roughness: 0.8, metalness: 0.1 });
const mSand = new THREE.MeshStandardMaterial({ color: 0xc2b48e, roughness: 0.9 });
const mPave = new THREE.MeshStandardMaterial({ color: 0xa7a39a, roughness: 0.95 });
const mCurb = new THREE.MeshStandardMaterial({ color: 0xc9c7c0, roughness: 0.9 });
const mMetal = new THREE.MeshStandardMaterial({ color: 0xa9aeb3, roughness: 0.4, metalness: 0.6 });
const mWin = new THREE.MeshStandardMaterial({     // умеренный тёплый свет в окнах
  color: 0xf3dca6, emissive: 0xe0a040, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.1
});
const mGlow = new THREE.MeshStandardMaterial({
  color: 0xffe0a0, emissive: 0xffa830, emissiveIntensity: 0.9, roughness: 0.4
});
const mGlass = new THREE.MeshStandardMaterial({ color: 0x8fa9b5, roughness: 0.2, metalness: 0.5 });
const mBush = new THREE.MeshStandardMaterial({ color: 0x5f7d3f, roughness: 0.9, flatShading: true });
const flatMat = c => new THREE.MeshStandardMaterial({
  color: c, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
});
const mPath = flatMat(0x8d8a83), mAsph = flatMat(0x55585a), mLineY = flatMat(0xd9b23a);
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

const L = {
  pave: [], curb: [], path: [], asph: [], lineY: [], white: [], gray: [], dark: [], olive: [],
  sand: [], metal: [], win: [], glow: [], glass: [], bush: []
};

// ==========================================================
// ПЛИТА УЧАСТКА
// ==========================================================
const Y0 = 0.3;               // верх плиты
const FL = Y0 + 0.45;         // уровень первого этажа (на цоколе)
box(L.pave, 12.0, Y0, 12.0, 0, Y0 / 2, 0);
box(L.dark, 12.3, 0.12, 12.3, 0, 0.06, 0);

// ==========================================================
// ЦЕНТРАЛЬНЫЙ КОРПУС — три этажа
// ==========================================================
const CW = 4.4, CD = 4.4, CH = 3.6;
const CZ = -0.2;              // фасад центра
const CZc = CZ - CD / 2;      // -2.4
const CTOP = FL + CH + 0.22;  // верх крыши центра

box(L.sand, 11.6, 0.45, 4.0, 0, Y0 + 0.225, -2.7);                  // цоколь крыльев
box(L.sand, CW + 0.3, 0.45, CD + 0.2, 0, Y0 + 0.225, CZc);          // цоколь центра
box(L.white, CW, CH, CD, 0, FL + CH / 2, CZc);
for (const y of [FL + 1.2, FL + 2.4]) box(L.dark, CW + 0.1, 0.12, CD + 0.1, 0, y, CZc);   // межэтажные пояса
box(L.olive, CW + 0.16, 0.5, CD + 0.16, 0, FL + CH - 0.15, CZc);
box(L.dark, CW + 0.3, 0.12, CD + 0.3, 0, FL + CH + 0.16, CZc);
for (const s of [-1, 1]) box(L.gray, 0.45, CH + 0.1, 0.25, s * 1.95, FL + CH / 2, CZ + 0.12); // пилястры

// витраж второго-третьего этажа
box(L.dark, 3.2, 2.25, 0.08, 0, FL + 2.45, CZ + 0.04);
box(L.win, 3.0, 2.05, 0.1, 0, FL + 2.45, CZ + 0.07);
for (const x of [-1.125, -0.375, 0.375, 1.125]) box(L.dark, 0.06, 2.05, 0.05, x, FL + 2.45, CZ + 0.145);
box(L.dark, 3.0, 0.06, 0.05, 0, FL + 2.4, CZ + 0.145);

// главный вход: стеклянные двери, фонари, стеклянный козырёк на тягах
box(L.dark, 2.4, 1.15, 0.08, 0, FL + 0.575, CZ + 0.04);
box(L.win, 2.1, 1.0, 0.1, 0, FL + 0.5, CZ + 0.07);
for (const x of [-0.525, 0, 0.525]) box(L.dark, 0.05, 1.0, 0.05, x, FL + 0.5, CZ + 0.145);
for (const s of [-1, 1]) box(L.glow, 0.12, 0.4, 0.1, s * 1.45, FL + 0.65, CZ + 0.06);
box(L.glass, 3.4, 0.08, 1.5, 0, FL + 1.32, CZ + 0.75);
box(L.dark, 3.5, 0.12, 0.08, 0, FL + 1.32, CZ + 1.5);
for (const s of [-1, 1]) {
  box(L.dark, 0.08, 0.12, 1.5, s * 1.72, FL + 1.32, CZ + 0.75);
  rod(L.metal, V(s * 1.4, FL + 2.0, CZ + 0.02), V(s * 1.4, FL + 1.36, CZ + 1.45), 0.03, 4);
}

// окна третьего этажа на боках центра (выше крыльев)
for (const s of [-1, 1]) {
  for (const z of [-1.3, -3.5]) {
    box(L.dark, 0.08, 0.6, 0.9, s * (CW / 2 + 0.04), FL + 2.9, z);
    box(L.win, 0.1, 0.46, 0.76, s * (CW / 2 + 0.07), FL + 2.9, z);
  }
}

// крыша центра: световой фонарь атриума, кондиционер, перила, антенна
box(L.gray, 2.6, 0.5, 2.2, 0, CTOP + 0.25, -2.6);
box(L.glass, 2.4, 0.1, 2.0, 0, CTOP + 0.55, -2.6);
for (const x of [-0.6, 0, 0.6]) box(L.dark, 0.05, 0.04, 2.0, x, CTOP + 0.61, -2.6);
box(L.gray, 0.9, 0.5, 0.7, 1.4, CTOP + 0.25, -4.1);
for (let i = 0; i < 3; i++) box(L.dark, 0.7, 0.05, 0.06, 1.4, CTOP + 0.12 + i * 0.13, -3.73);
{
  const e = CW / 2 + 0.05, y0 = CTOP, y1 = CTOP + 0.45;
  const c = [[-e, CZ + 0.05], [e, CZ + 0.05], [e, CZc - CD / 2 - 0.05], [-e, CZc - CD / 2 - 0.05]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
    rod(L.dark, V(ax, y1, az), V(bx, y1, bz), 0.04, 4);
    rod(L.dark, V(ax, y0, az), V(ax, y1, az), 0.04, 4);
  }
}
rod(L.dark, V(-1.6, CTOP, -4.2), V(-1.6, CTOP + 1.5, -4.2), 0.05);
const antennaLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mRed);
antennaLight.position.set(-1.6, CTOP + 1.58, -4.2);
voenkomat.add(antennaLight);

// ==========================================================
// БОКОВЫЕ КРЫЛЬЯ — два этажа
// ==========================================================
const WX = 3.9, WW = 3.4, WD = 3.8, WZc = -2.7, WH = 2.4;
const WF = WZc + WD / 2;      // -0.8 — фасад крыла
const WTOP = FL + WH + 0.22;
function winF(x, y) {         // окно фасада крыла с рамой и переплётом
  box(L.dark, 0.86, 0.7, 0.08, x, y, WF + 0.04);
  box(L.win, 0.72, 0.56, 0.1, x, y, WF + 0.07);
  box(L.dark, 0.04, 0.56, 0.05, x, y, WF + 0.145);
  box(L.dark, 0.72, 0.04, 0.05, x, y + 0.06, WF + 0.145);
}
for (const s of [-1, 1]) {
  const cx = s * WX;
  box(L.white, WW, WH, WD, cx, FL + WH / 2, WZc);
  box(L.dark, WW + 0.1, 0.12, WD + 0.1, cx, FL + 1.2, WZc);
  box(L.olive, WW + 0.16, 0.45, WD + 0.16, cx, FL + WH - 0.12, WZc);
  box(L.dark, WW + 0.3, 0.12, WD + 0.3, cx, FL + WH + 0.16, WZc);
  box(L.gray, 0.38, WH + 0.1, 0.38, s * 5.6, FL + WH / 2, WF);

  for (const dx of [-1.05, 0, 1.05]) {
    winF(cx + dx, FL + 1.7);                                          // второй этаж
    if (Math.sign(dx) !== s) winF(cx + dx, FL + 0.6);                 // первый этаж, кроме крайнего
  }
  for (const z of [-1.8, -3.6]) {                                     // окна боковых торцов
    for (const y of [FL + 0.6, FL + 1.7]) {
      box(L.dark, 0.08, 0.7, 0.86, s * (5.6 + 0.04), y, z);
      box(L.win, 0.1, 0.56, 0.72, s * (5.6 + 0.07), y, z);
    }
  }
  // крыша крыла: кондиционер и перила по фасаду
  box(L.gray, 1.1, 0.45, 0.9, cx + s * 0.6, WTOP + 0.225, WZc - 0.6);
  for (let i = 0; i < 3; i++) box(L.dark, 0.9, 0.05, 0.06, cx + s * 0.6, WTOP + 0.1 + i * 0.12, WZc - 0.13);
  rod(L.dark, V(s * 2.3, WTOP + 0.4, WF + 0.05), V(s * 5.7, WTOP + 0.4, WF + 0.05), 0.04, 4);
  for (let i = 0; i < 4; i++) {
    const x = s * (2.3 + i * 1.13);
    rod(L.dark, V(x, WTOP, WF + 0.05), V(x, WTOP + 0.4, WF + 0.05), 0.04, 4);
  }
}

// справа на первом этаже — гараж с пандусом
const GX = WX + 1.05;
box(L.dark, 1.0, 1.05, 0.08, GX, FL + 0.525, WF + 0.04);
box(L.gray, 0.86, 0.95, 0.1, GX, FL + 0.475, WF + 0.07);
for (let i = 0; i < 5; i++) box(L.dark, 0.86, 0.03, 0.05, GX, FL + 0.12 + i * 0.18, WF + 0.13);
box(L.glow, 0.3, 0.08, 0.08, GX, FL + 1.08, WF + 0.06);
{
  const g = new THREE.BoxGeometry(1.1, 0.08, 1.15);
  g.rotateX(0.38);
  g.translate(GX, Y0 + 0.2, WF + 0.6);
  L.asph.push(g);
}

// слева на первом этаже — боковой вход под навесом
const SX = -WX - 1.05;
box(L.dark, 0.78, 1.0, 0.08, SX, FL + 0.5, WF + 0.04);
box(L.win, 0.6, 0.9, 0.1, SX, FL + 0.45, WF + 0.07);
box(L.dark, 1.1, 0.08, 0.72, SX, FL + 1.08, WF + 0.36);
box(L.glow, 0.4, 0.06, 0.06, SX, FL + 1.02, WF + 0.7);
for (const t of [-1, 1]) rod(L.dark, V(SX + t * 0.48, Y0, WF + 0.66), V(SX + t * 0.48, FL + 1.04, WF + 0.66), 0.03, 4);
box(L.curb, 0.9, 0.3, 0.3, SX, Y0 + 0.15, WF + 0.25);
box(L.curb, 0.9, 0.15, 0.3, SX, Y0 + 0.075, WF + 0.55);

// ==========================================================
// КРЫЛЬЦО И ШИРОКАЯ ЛЕСТНИЦА
// ==========================================================
const LAND_D = 1.4, LAND_Z = CZ + LAND_D / 2;       // площадка перед дверями
const STEP0 = CZ + LAND_D;                          // начало ступеней
box(L.curb, 3.6, FL - Y0, LAND_D, 0, Y0 + (FL - Y0) / 2, LAND_Z);
[0.34, 0.23, 0.11].forEach((h, i) => box(L.curb, 3.2, h, 0.35, 0, Y0 + h / 2, STEP0 + 0.175 + i * 0.35));
const STAIR_END = STEP0 + 3 * 0.35;
for (const s of [-1, 1]) {
  box(L.gray, 0.25, 0.55, STAIR_END - CZ, s * 1.75, Y0 + 0.275, (STAIR_END + CZ) / 2);   // борта лестницы
  box(L.glow, 0.2, 0.14, 0.12, s * 1.75, Y0 + 0.38, STAIR_END + 0.03);
  rod(L.metal, V(s * 1.5, FL + 0.45, STEP0), V(s * 1.5, Y0 + 0.5, STAIR_END), 0.035, 4); // поручнии
  rod(L.metal, V(s * 1.5, FL, STEP0), V(s * 1.5, FL + 0.45, STEP0), 0.035, 4);
  rod(L.metal, V(s * 1.5, Y0, STAIR_END), V(s * 1.5, Y0 + 0.5, STAIR_END), 0.035, 4);
}

// ==========================================================
// ПЛОЩАДКА: дорожки, проезд, бордюры, ограда, клумбы, фонари
// ==========================================================
const PY = Y0 + 0.01;
box(L.path, 2.6, 0.02, 5.95 - STAIR_END, 0, PY, (5.95 + STAIR_END) / 2);         // главная дорожка
box(L.path, 1.0, 0.02, 3.8, SX, PY, 1.8);                                       // к боковому входу
box(L.path, 3.8, 0.02, 1.0, (SX - 1.3) / 2, PY, 3.2);
box(L.asph, 1.4, 0.02, 5.3, GX, PY + 0.002, 3.25);                             // проезд к гаражу
for (const s of [-1, 1]) box(L.lineY, 0.06, 0.02, 5.3, GX + s * 0.68, PY + 0.004, 3.25);

// бордюры по краям и низкая ограда по бокам
for (const [x0, x1] of [[-6.0, -1.3], [1.3, GX - 0.75], [GX + 0.75, 6.0]]) {
  box(L.curb, x1 - x0, 0.18, 0.2, (x0 + x1) / 2, Y0 + 0.09, 5.9);
}
for (const s of [-1, 1]) {
  box(L.curb, 0.2, 0.18, 6.0, s * 5.9, Y0 + 0.09, 2.95);
  for (let i = 0; i < 6; i++) {
    const z = 0.2 + i * 1.12;
    rod(L.dark, V(s * 5.9, Y0 + 0.18, z), V(s * 5.9, Y0 + 0.8, z), 0.04, 4);
  }
  rod(L.dark, V(s * 5.9, Y0 + 0.8, 0.2), V(s * 5.9, Y0 + 0.8, 5.8), 0.035, 4);
  rod(L.dark, V(s * 5.9, Y0 + 0.5, 0.2), V(s * 5.9, Y0 + 0.5, 5.8), 0.03, 4);
}

// клумбы с низкими кустами (подходят к пустыне)
function planter(x, z, w, d) {
  box(L.curb, w, 0.4, d, x, Y0 + 0.2, z);
  const n = Math.max(1, Math.round(w / 0.55));
  for (let i = 0; i < n; i++) {
    const g = new THREE.SphereGeometry(0.3, 7, 5);
    g.scale(1, 0.75, 1);
    g.translate(x - w / 2 + (w / n) * (i + 0.5), Y0 + 0.55, z);
    L.bush.push(g);
  }
}
planter(-2.7, 1.0, 0.9, 0.9);
planter(2.7, 1.0, 0.9, 0.9);
planter(-3.3, WF + 0.35, 1.2, 0.5);
planter(3.2, WF + 0.35, 1.2, 0.5);
planter(-3.4, 4.6, 1.6, 0.8);
planter(2.4, 4.8, 1.2, 0.8);

for (const [x, z] of [[-1.95, 2.7], [1.95, 2.7], [-5.3, 5.3], [3.6, 5.4]]) {    // фонари
  box(L.dark, 0.26, 0.2, 0.26, x, Y0 + 0.1, z);
  rod(L.dark, V(x, Y0, z), V(x, Y0 + 1.7, z), 0.06);
  box(L.dark, 0.3, 0.08, 0.3, x, Y0 + 1.72, z);
  box(L.glow, 0.22, 0.3, 0.22, x, Y0 + 1.9, z);
  box(L.dark, 0.32, 0.07, 0.32, x, Y0 + 2.08, z);
}

// ==========================================================
// СКЛЕИВАЕМ ВСЁ
// ==========================================================
const add = (list, mat, shadow = true) => {
  if (!list.length) return;
  const m = new THREE.Mesh(merge(list), mat);
  if (shadow) shadowed(m); else m.receiveShadow = true;
  voenkomat.add(m);
};
add(L.pave, mPave, false);
add(L.curb, mCurb);
add(L.path, mPath, false);
add(L.asph, mAsph, false);
add(L.lineY, mLineY, false);
add(L.sand, mSand);
add(L.white, mWhite);
add(L.gray, mGray);
add(L.dark, mDark);
add(L.olive, mOlive);
add(L.metal, mMetal);
add(L.glass, mGlass);
add(L.bush, mBush);
voenkomat.add(new THREE.Mesh(merge(L.win), mWin));
voenkomat.add(new THREE.Mesh(merge(L.glow), mGlow));

// ==========================================================
// АНИМАЦИЯ: только мягкий свет и мигание антенны
// ==========================================================
updaters.push(t => {
  mGlow.emissiveIntensity = 0.85 + Math.sin(t * 1.1) * 0.08;
  antennaLight.material = Math.sin(t * 2.2) > 0 ? mRed : mRedOff;
});
