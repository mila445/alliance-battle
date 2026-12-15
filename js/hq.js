// Командный центр по эталонной картинке: три яруса с наклонной бронёй,
// бетон и оливковые панели, тёмное остекление, на крыше тарелка, радар, купол и мачта.
// Внизу вход с пандусом, мешки с песком, лестница. Всё в 4 клетках (10 на 10).
import { THREE, scene, camera, shadowed, updaters } from './core.js';
import { loadModel } from './models.js';

export const hq = new THREE.Group();
scene.add(hq);

const build = new THREE.Group();
hq.add(build);

// ---------- материалы ----------
const conc = new THREE.MeshStandardMaterial({ color: 0xc3bda8, roughness: 0.95 });
const concD = new THREE.MeshStandardMaterial({ color: 0x9c9686, roughness: 0.95 });
const olive = new THREE.MeshStandardMaterial({ color: 0x5f6c3a, roughness: 0.82 });
const oliveL = new THREE.MeshStandardMaterial({ color: 0x74824a, roughness: 0.82 });
const metal = new THREE.MeshStandardMaterial({ color: 0x74787c, roughness: 0.5, metalness: 0.5 });
const metalD = new THREE.MeshStandardMaterial({ color: 0x44474b, roughness: 0.6, metalness: 0.4 });
const glass = new THREE.MeshStandardMaterial({ color: 0x1f3340, roughness: 0.15, metalness: 0.6 });
const yellow = new THREE.MeshStandardMaterial({ color: 0xd8a51c, roughness: 0.6 });
const sand = new THREE.MeshStandardMaterial({ color: 0xc2ad84, roughness: 1 });
const white = new THREE.MeshStandardMaterial({ color: 0xe6e4da, roughness: 0.45 });
const lampMat = new THREE.MeshBasicMaterial({ color: 0xffc247 });
const redMat = new THREE.MeshBasicMaterial({ color: 0xff2a1e });

// ---------- помощники ----------
function box(w, h, d, x, y, z, mat, parent = build) {
  const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// коробка с наклонными стенами (броня): низ шире верха, основание в y
function slab(wBot, dBot, h, taper, x, y, z, mat, sides = 4, parent = build) {
  const g = new THREE.CylinderGeometry(taper, 1, h, sides, 1);
  g.rotateY(sides === 4 ? Math.PI / 4 : Math.PI / sides);
  const k = sides === 4 ? Math.SQRT2 : 1 / Math.cos(Math.PI / sides);
  g.scale(wBot / 2 * k, 1, dBot / 2 * k);
  g.translate(0, h / 2, 0);
  const m = shadowed(new THREE.Mesh(g, mat));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function cyl(rTop, rBot, h, x, y, z, mat, seg = 16, parent = build) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// перила: тонкие стойки и две перекладины
function rail(x1, z1, x2, z2, y, parent = build) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(2, Math.round(len / 1.1));
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
    box(0.06, 0.5, 0.06, x, y + 0.25, z, metalD, parent);
  }
  for (const hy of [0.26, 0.5]) {
    const bar = box(0.05, 0.05, len, (x1 + x2) / 2, y + hy, (z1 + z2) / 2, metalD, parent);
    bar.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  }
}

// вентиляционная решётка
function louver(w, h, x, y, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  box(w, h, 0.1, 0, 0, 0, metalD, g);
  const n = Math.max(2, Math.round(h / 0.12));
  for (let i = 0; i < n; i++) box(w - 0.12, 0.05, 0.06, 0, -h / 2 + 0.09 + i * 0.12, 0.06, metal, g);
  build.add(g);
  return g;
}

// ряд мешков с песком
function bags(x, z, count, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < count - row; i++) {
      const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.42), sand));
      b.position.set((i - (count - row - 1) / 2) * 0.56, 0.43 + row * 0.25, 0);
      b.rotation.y = (i % 2 ? 0.1 : -0.08);
      g.add(b);
    }
  }
  build.add(g);
  return g;
}

// модель из репозитория игрока, подгонка под размер
function fitModel(name, size, x, y, z, rotDeg = 0) {
  loadModel(name).then(m => {
    const g = new THREE.Group();
    g.add(m);
    const b = new THREE.Box3().setFromObject(m);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b.min.y, -c.z);
    g.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z));
    g.position.set(x, y, z);
    g.rotation.y = THREE.MathUtils.degToRad(rotDeg);
    build.add(g);
  }).catch(() => {});
}

// ---------- основание ----------
slab(10.6, 9.8, 0.3, 0.97, 0, 0, 0, concD, 8);
box(10.2, 0.08, 9.4, 0, 0.32, 0, conc);

// ---------- ярус 1: широкий бункер с наклонной бронёй ----------
const T1 = 1.75, Y1 = 0.3;
slab(9.9, 9.1, T1, 0.93, 0, Y1, 0, conc, 8);
// оливковый пояс и плита крыши
slab(9.5, 8.7, 0.34, 0.985, 0, Y1 + T1 - 0.1, 0, olive, 8);
const D1 = Y1 + T1 + 0.24;                 // крыша первого яруса
box(9.6, 0.12, 8.8, 0, D1 - 0.06, 0, metalD);

// оливковые панели-накладки на стенах первого яруса
for (const sx of [-1, 1]) {
  slab(2.6, 0.4, 1.3, 0.9, sx * 3.0, 0.45, 4.35, oliveL);
  slab(0.4, 2.4, 1.3, 0.9, sx * 4.75, 0.45, -1.2, oliveL);
  slab(2.4, 0.4, 1.2, 0.9, sx * 2.8, 0.5, -4.4, olive);
}
// решётки и люки на стенах
for (const sx of [-1, 1]) {
  louver(1.0, 0.7, sx * 3.0, 1.1, 4.42);
  louver(0.7, 0.6, sx * 4.82, 1.1, 1.4, Math.PI / 2);
}
box(1.4, 0.8, 0.12, -1.9, 1.0, 4.45, metalD);
box(1.2, 0.6, 0.06, -1.9, 1.0, 4.52, glass);

// ---------- вход ----------
box(2.5, 1.55, 0.3, 0, 1.05, 4.42, metalD);           // ниша
box(1.25, 1.35, 0.14, 0, 0.98, 4.6, metal);            // дверь
for (let i = 0; i < 5; i++) box(1.25, 0.1, 0.03, 0, 0.45 + i * 0.22, 4.68, i % 2 ? yellow : metalD);
for (const sx of [-1, 1]) {
  box(0.22, 0.22, 0.1, sx * 0.95, 1.5, 4.63, lampMat);  // лампы
  box(0.5, 1.7, 0.45, sx * 1.5, 1.15, 4.5, conc);       // пилоны
}
slab(3.4, 1.0, 0.3, 0.8, 0, 1.95, 4.45, olive);        // козырёк
// пандус с жёлтой разметкой
box(2.8, 0.14, 2.0, 0, 0.3, 5.6, concD);
for (const sx of [-1, 1]) box(0.14, 0.16, 2.0, sx * 1.33, 0.38, 5.6, yellow);
for (let i = 0; i < 3; i++) box(2.5, 0.03, 0.12, 0, 0.38, 5.0 + i * 0.55, yellow);
// мешки с песком и столбики
bags(-2.6, 5.0, 4);
bags(2.6, 5.0, 4);
for (const sx of [-1, 1]) {
  const p = cyl(0.13, 0.13, 0.85, sx * 1.75, 0.72, 5.9, yellow, 10);
  box(0.28, 0.12, 0.28, sx * 1.75, 0.95, 5.9, metalD);
}

// ---------- лестница сбоку ----------
for (const dz of [-0.22, 0.22]) cyl(0.045, 0.045, T1 + 0.5, -4.98, Y1 + T1 / 2 + 0.2, 1.8 + dz, yellow, 6);
for (let i = 0; i < 7; i++) box(0.06, 0.05, 0.55, -4.98, 0.5 + i * 0.3, 1.8, yellow);

// ---------- крыша первого яруса: техника ----------
box(1.5, 0.55, 1.1, 3.4, D1 + 0.27, 2.6, metal);        // кондиционер
box(1.3, 0.1, 0.9, 3.4, D1 + 0.58, 2.6, metalD);
box(1.2, 0.45, 1.0, -3.5, D1 + 0.22, -2.9, metal);
louver(1.0, 0.35, -3.5, D1 + 0.22, -2.38);
const fans = [];
for (const [fx, fz] of [[-3.3, 2.9], [3.5, -2.6]]) {
  cyl(0.55, 0.6, 0.18, fx, D1 + 0.09, fz, metalD, 18);
  const blades = new THREE.Group();
  blades.position.set(fx, D1 + 0.2, fz);
  box(1.0, 0.04, 0.14, 0, 0, 0, metal, blades);
  box(0.14, 0.04, 1.0, 0, 0, 0, metal, blades);
  build.add(blades);
  fans.push(blades);
}
cyl(0.1, 0.1, 0.9, -4.1, D1 + 0.45, -0.6, metalD, 8);   // труба
fitModel('Props_Crate', 0.75, -4.0, D1, 3.6, 18);
fitModel('Props_Crate', 0.7, 4.1, D1, 4.0, -12);
rail(-4.5, 3.9, -4.5, -3.9, D1);
rail(4.5, 3.9, 4.5, -3.9, D1);
rail(-4.5, -3.9, 4.5, -3.9, D1);

// ---------- ярус 2 ----------
const T2 = 1.25, Y2 = D1;
slab(6.8, 6.1, T2, 0.94, 0, Y2, -0.3, conc, 8);
slab(6.5, 5.8, 0.3, 0.985, 0, Y2 + T2 - 0.08, -0.3, olive, 8);
const D2 = Y2 + T2 + 0.22;
box(6.6, 0.12, 5.9, 0, D2 - 0.06, -0.3, metalD);
for (const sx of [-1, 1]) louver(0.8, 0.45, sx * 2.2, Y2 + 0.6, 2.72);

// ---------- ярус 3: командный пост с остеклением ----------
const T3 = 1.55, Y3 = D2;
slab(5.1, 4.5, T3, 0.95, 0, Y3, -0.3, conc, 8);
// тёмный пояс окон вокруг
slab(5.16, 4.56, 0.62, 1.0, 0, Y3 + 0.52, -0.3, glass, 8);
// стойки между окнами
for (const [px, pz, rw, rd] of [[-2.52, -0.3, 0.14, 0.5], [2.52, -0.3, 0.14, 0.5], [0, 1.92, 0.5, 0.14], [0, -2.52, 0.5, 0.14]]) {
  box(rw, 0.66, rd, px, Y3 + 0.52, pz, conc);
}
for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.5, 0.66, 0.5, sx * 2.1, Y3 + 0.52, -0.3 + sz * 1.8, conc);
slab(5.3, 4.7, 0.34, 0.99, 0, Y3 + T3 - 0.12, -0.3, olive, 8);
const D3 = Y3 + T3 + 0.24;
box(5.4, 0.12, 4.8, 0, D3 - 0.06, -0.3, metalD);
rail(-2.5, 1.9, 2.5, 1.9, D3);
rail(-2.5, 1.9, -2.5, -2.5, D3);
rail(2.5, 1.9, 2.5, -2.5, D3);
rail(-2.5, -2.5, 2.5, -2.5, D3);

// ---------- крыша: тарелка ----------
const dishBase = new THREE.Group();
dishBase.position.set(-1.45, D3, -1.5);
build.add(dishBase);
slab(1.7, 1.7, 0.3, 0.85, 0, 0, 0, metalD, 8, dishBase);
cyl(0.34, 0.46, 0.5, 0, 0.55, 0, metal, 12, dishBase);
const dishYaw = new THREE.Group();
dishYaw.position.y = 0.95;
dishBase.add(dishYaw);
cyl(0.16, 0.2, 0.3, 0, 0, 0, metalD, 10, dishYaw);
const dishTilt = new THREE.Group();
dishTilt.position.y = 0.35;
dishTilt.rotation.x = 0.75;
dishYaw.add(dishTilt);
const bowl = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(0.95, 22, 10, 0, Math.PI * 2, 0, 1.15),
  new THREE.MeshStandardMaterial({ color: 0xd9d8d2, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide })
));
bowl.rotation.x = Math.PI;
bowl.position.y = 0.8;
dishTilt.add(bowl);
for (let i = 0; i < 4; i++) {
  const s = box(0.05, 0.05, 0.85, 0, 0.45, 0, metal, dishTilt);
  s.rotation.set(0.5, i * Math.PI / 2, 0);
}
cyl(0.05, 0.05, 0.9, 0, 0.45, 0, metalD, 6, dishTilt);
const feed = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), yellow);
feed.position.y = 0.92;
dishTilt.add(feed);

// ---------- крыша: радар ----------
const radarBase = new THREE.Group();
radarBase.position.set(1.75, D3, -1.7);
build.add(radarBase);
slab(1.3, 1.3, 0.28, 0.85, 0, 0, 0, metalD, 8, radarBase);
cyl(0.32, 0.42, 0.55, 0, 0.55, 0, metal, 12, radarBase);
const radarRotor = new THREE.Group();
radarRotor.position.y = 0.85;
radarBase.add(radarRotor);
const panel = box(1.9, 0.95, 0.16, 0, 0.6, 0, olive, radarRotor);
panel.rotation.x = -0.22;
for (let i = -2; i <= 2; i++) box(0.05, 0.9, 0.05, i * 0.42, 0.62, -0.1, oliveL, radarRotor);
box(1.8, 0.1, 0.22, 0, 0.14, 0, metalD, radarRotor);

// ---------- крыша: купол и мачта ----------
const radome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), white));
radome.position.set(0.05, D3, 0.5);
build.add(radome);
cyl(0.55, 0.55, 0.1, 0.05, D3 + 0.05, 0.5, metalD, 18);

const blinkers = [];
const mx = 0.15, mz = -2.0;
box(0.6, 0.26, 0.6, mx, D3 + 0.13, mz, metalD);
for (const [dx, h] of [[0, 2.8], [0.42, 2.1], [-0.4, 1.5]]) {
  cyl(0.05, 0.08, h, mx + dx, D3 + 0.26 + h / 2, mz, metalD, 8);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), redMat);
  bulb.position.set(mx + dx, D3 + 0.26 + h, mz);
  build.add(bulb);
  blinkers.push({ bulb, phase: Math.random() * 6 });
}
for (let i = 0; i < 5; i++) box(0.5, 0.035, 0.035, mx + 0.21, D3 + 0.7 + i * 0.4, mz, metal);

// ---------- нажатие на штаб ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const label = document.getElementById('label');
let bounceT = -1;

export function tryPickHQ(clientX, clientY) {
  pointer.x = (clientX / innerWidth) * 2 - 1;
  pointer.y = -(clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  if (raycaster.intersectObject(hq, true).length) {
    bounceT = 0;
    label.style.opacity = 1;
    setTimeout(() => { label.style.opacity = 0; }, 2200);
  }
}

updaters.push(t => {
  dishYaw.rotation.y = Math.sin(t * 0.45) * 0.9;
  radarRotor.rotation.y = t * 0.9;
  for (const f of fans) f.rotation.y = t * 6;
  for (const b of blinkers) b.bulb.visible = Math.sin(t * 3 + b.phase) > 0.2;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.5 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
