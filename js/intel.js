// Разведка: высокая решётчатая радарная вышка с вращающейся тарелкой и здание управления.
//
// ВАЖНО про лёгкость: решётка вышки, перила и мелкие фонари СКЛЕЕНЫ в одну деталь
// каждая (функция merge). Раньше вышка была из ~100 отдельных палочек, и телефон рисовал
// каждую отдельно. Новые неподвижные мелочи добавлять в списки и склеивать так же.
// Настоящих ламп (PointLight) нет — всё свечение сделано светящим цветом.
//
// Точка группы (24, -4) нужна arrange.js — не двигать. Фасад — в сторону +z.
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

// ---------- плита ----------
const slab = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.5, 16), M.concrete));
slab.position.y = 0.25;
intel.add(slab);

// ==========================================================
// РЕШЁТЧАТАЯ ВЫШКА (одна деталь)
// ==========================================================
const H = 9;            // высота решётки
const baseW = 4.0;      // ширина у основания
const topW = 2.0;       // ширина наверху
const Y0 = 0.5;         // верх плиты
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

function pt(level, c, out = 0) {
  const w = baseW + (topW - baseW) * (level / H) + out;
  return new THREE.Vector3(c[0] * w / 2, Y0 + level, c[1] * w / 2);
}

const lattice = [], glow = [], footings = [];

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
  // жёлтые фонари на углах средних поясов
  if (i === 0 || i === 2) {
    for (const c of corners) {
      const p = pt(l1, c, 0.55);
      box(glow, 0.3, 0.4, 0.3, p.x, p.y - 0.35, p.z);
    }
  }
}

const latticeMesh = shadowed(new THREE.Mesh(merge(lattice), mLattice));
intel.add(latticeMesh);
const footMesh = shadowed(new THREE.Mesh(merge(footings), M.concrete));
intel.add(footMesh);

// ==========================================================
// ВЕРХНЯЯ ПЛОЩАДКА
// ==========================================================
const DY = Y0 + H + 0.18;   // центр настила
const DECK_TOP = DY + 0.18;

const deck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 0.36, 8), M.darkSteel));
deck.position.y = DY;
intel.add(deck);

// жёлтое кольцо подсветки под настилом
{
  const g = new THREE.CylinderGeometry(1.86, 1.86, 0.14, 8);
  g.translate(0, DY - 0.27, 0);
  glow.push(g);
}

// перила: стойки + два кольца
const rail = [];
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  const x = Math.sin(a) * 1.95, z = Math.cos(a) * 1.95;
  rod(rail, new THREE.Vector3(x, DECK_TOP, z), new THREE.Vector3(x, DECK_TOP + 0.7, z), 0.06, 4);
}
{
  const g = new THREE.TorusGeometry(1.95, 0.07, 4, 16);
  g.rotateX(Math.PI / 2);
  g.translate(0, DECK_TOP + 0.7, 0);
  rail.push(g);
  const g2 = new THREE.TorusGeometry(1.95, 0.05, 4, 16);
  g2.rotateX(Math.PI / 2);
  g2.translate(0, DECK_TOP + 0.36, 0);
  rail.push(g2);
}

// кронштейн мачты — за краем настила, чтобы тарелка её не задевала
const MX = 1.9, MZ = -1.9;
box(rail, 0.8, 0.24, 0.8, MX - 0.15, DY, MZ + 0.15);
rod(rail, new THREE.Vector3(MX, DY, MZ), new THREE.Vector3(MX, DY + 5.2, MZ), 0.08, 6);

intel.add(shadowed(new THREE.Mesh(merge(rail), M.darkSteel)));

// все жёлтые фонари вышки — одна деталь, без тени
intel.add(new THREE.Mesh(merge(glow), mGlow));

// красный огонь на мачте
const redMast = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mRed);
redMast.position.set(MX, DY + 5.35, MZ);
intel.add(redMast);

// неподвижное основание поворотного круга
const turret = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.45, 10), M.darkSteel));
turret.position.y = DECK_TOP + 0.225;
intel.add(turret);
const turretBand = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.13, 0.12, 10), mGlow);
turretBand.position.y = DECK_TOP + 0.2;
intel.add(turretBand);

// ==========================================================
// ВРАЩАЮЩАЯСЯ ТАРЕЛКА (крутится только spin)
// ==========================================================
const spin = new THREE.Group();
spin.position.y = DECK_TOP + 0.45;
intel.add(spin);

const rotor = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 10), M.olive));
rotor.position.y = 0.15;
spin.add(rotor);
const mount = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.8), M.darkSteel));
mount.position.set(0, 1.25, -0.2);
spin.add(mount);

// тарелка смотрит вперёд и чуть вверх (угол EL)
const R = 4.0, TH = 0.62, EL = 0.45;
const RIM = R * Math.sin(TH), DEPTH = R * (1 - Math.cos(TH));

const pivot = new THREE.Group();
pivot.position.set(0, 2.2, -0.2);
pivot.rotation.x = -(Math.PI / 2 + EL);   // чаша открыта в сторону -y своей группы
spin.add(pivot);

{
  const g = new THREE.SphereGeometry(R, 16, 4, 0, Math.PI * 2, 0, TH);
  g.translate(0, -R, 0);                  // дно чаши — в точке поворота
  pivot.add(shadowed(new THREE.Mesh(g, mDish)));
}
const dishSteel = [];
{
  const g = new THREE.TorusGeometry(RIM, 0.12, 4, 20);   // обод
  g.rotateX(Math.PI / 2);
  g.translate(0, -DEPTH, 0);
  dishSteel.push(g);
  const hub = new THREE.CylinderGeometry(0.4, 0.55, 0.6, 8);   // ступица сзади
  hub.translate(0, 0.25, 0);
  dishSteel.push(hub);
  const feed = new THREE.CylinderGeometry(0.15, 0.24, 0.55, 6); // облучатель
  feed.translate(0, -2.0, 0);
  dishSteel.push(feed);
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {  // три растяжки
    rod(dishSteel,
      new THREE.Vector3(Math.cos(a) * RIM, -DEPTH, Math.sin(a) * RIM),
      new THREE.Vector3(0, -1.85, 0), 0.06, 4);
  }
}
pivot.add(shadowed(new THREE.Mesh(merge(dishSteel), M.darkSteel)));

// светящийся индикатор на облучателе
const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mFeed);
feedTip.position.y = -2.35;
pivot.add(feedTip);

// красный огонь на ступице тарелки
const redDish = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mRed);
redDish.position.y = 0.68;
pivot.add(redDish);

// ==========================================================
// БУДКА РАЗВЕДКИ У ПОДНОЖИЯ (будет переделана на шаге 2)
// ==========================================================
const hut = new THREE.Group();
hut.position.set(4.2, 0, 2.4);
intel.add(hut);

const hutBody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.6), M.olive));
hutBody.position.y = 1.4;
hut.add(hutBody);
const hutRoof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 3.0), M.darkSteel));
hutRoof.position.y = 2.65;
hut.add(hutRoof);
const hutWindow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.1), M.glass);
hutWindow.position.set(-0.4, 1.7, 1.33);
hut.add(hutWindow);
const hutDoor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.1), M.darkSteel));
hutDoor.position.set(1.1, 1.1, 1.33);
hut.add(hutDoor);

for (const [ax, h] of [[-1.2, 2.2], [0, 3.2], [1.2, 1.7]]) {
  const a = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, h, 6), M.darkSteel));
  a.position.set(ax, 2.8 + h / 2, 0);
  hut.add(a);
}

const miniDishPost = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6), M.darkSteel));
miniDishPost.position.set(-2.4, 0.9, 0.8);
intel.add(miniDishPost);
const miniDish = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(0.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 3),
  new THREE.MeshStandardMaterial({ color: 0xc4c9cc, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })
));
miniDish.rotation.x = Math.PI / 2.3;
miniDish.position.set(-2.4, 1.9, 0.8);
intel.add(miniDish);

const sandMat = new THREE.MeshStandardMaterial({ color: 0xb8a67a, roughness: 1 });
for (let i = 0; i < 9; i++) {
  const s = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), sandMat));
  s.scale.set(1.3, 0.7, 0.9);
  s.position.set(2.4 + (i % 5) * 0.75, 0.3 + Math.floor(i / 5) * 0.45, 4.1);
  hut.add(s);
}

// ==========================================================
// АНИМАЦИЯ
// ==========================================================
updaters.push(t => {
  spin.rotation.y = t * 0.6;                                       // ровное бесконечное вращение
  redMast.material = Math.sin(t * 3.0) > 0 ? mRed : mRedOff;       // красные огни мигают
  redDish.material = Math.sin(t * 3.0 + Math.PI) > 0 ? mRed : mRedOff;
  const k = 0.5 + 0.5 * Math.sin(t * 4);                           // индикатор пульсирует
  feedTip.scale.setScalar(0.8 + k * 0.5);
  mGlow.emissiveIntensity = 0.95 + Math.sin(t * 1.3) * 0.15;      // мягкое дыхание подсветки
  miniDish.rotation.z = Math.sin(t * 0.5) * 0.4;
});
