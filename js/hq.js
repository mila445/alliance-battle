// Командный центр: многоярусный военный бункер со скошенной бронёй в оливково-бежевом камуфляже.
// Широкий низ с входом-воротами, второй ярус с остеклённым поясом, на крыше тарелка, радар,
// купол и мачта с красными огнями. Мешки с песком, ящики (из моделей), лестница. Всё в 4 клетках (10 на 10).
import { THREE, scene, camera, M, shadowed, updaters } from './core.js';
import { loadModel } from './models.js';

export const hq = new THREE.Group();
scene.add(hq);

const build = new THREE.Group();
build.position.z = 0.1;
hq.add(build);

// ---------- материалы ----------
const beige = new THREE.MeshStandardMaterial({ color: 0xd8ccaa, roughness: 0.9, flatShading: true });
const olive = new THREE.MeshStandardMaterial({ color: 0x6b7a3e, roughness: 0.75, flatShading: true });
const oliveDark = new THREE.MeshStandardMaterial({ color: 0x4d5a31, roughness: 0.8, flatShading: true });
const dark = new THREE.MeshStandardMaterial({ color: 0x4a4d53, roughness: 0.7, metalness: 0.25 });
const grey = new THREE.MeshStandardMaterial({ color: 0x8a8e90, roughness: 0.6, metalness: 0.4 });
const yellow = new THREE.MeshStandardMaterial({ color: 0xe8b81e, roughness: 0.6 });
const sand = new THREE.MeshStandardMaterial({ color: 0xc9aa72, roughness: 1 });
const white = new THREE.MeshStandardMaterial({ color: 0xeeece4, roughness: 0.5 });
const lampMat = new THREE.MeshBasicMaterial({ color: 0xffc040 });

// ---------- помощники ----------
function box(w, h, d, x, y, z, mat, parent = build) {
  const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// коробка со скошенными краями (броня); размеры те же, что у обычной коробки
function bbox(w, h, d, x, y, z, mat, b = 0.16) {
  const W = w - 2 * b, H = h - 2 * b, D = d - 2 * b;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -H / 2);
  shape.lineTo(W / 2, -H / 2);
  shape.lineTo(W / 2, H / 2);
  shape.lineTo(-W / 2, H / 2);
  shape.lineTo(-W / 2, -H / 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: D, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1
  });
  geo.translate(0, 0, -D / 2);
  const m = shadowed(new THREE.Mesh(geo, mat));
  m.position.set(x, y, z);
  build.add(m);
  return m;
}
function cyl(rTop, rBot, h, x, y, z, mat, seg = 16, parent = build) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
// модель из репозитория, подгонка под размер (самая длинная сторона = size), низ в y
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
// перила вдоль отрезка: стойки и верхняя перекладина
function rail(x1, z1, x2, z2, y) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(2, Math.round(len / 1.3));
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
    box(0.07, 0.55, 0.07, x, y + 0.275, z, grey);
  }
  const bar = box(0.07, 0.07, len, (x1 + x2) / 2, y + 0.55, (z1 + z2) / 2, yellow);
  bar.rotation.y = Math.atan2(x2 - x1, z2 - z1);
}

// ---------- нижний ярус: широкий бункер ----------
// занимает x -4.7..4.7, z -4.5..3.9, высота 1.9
bbox(9.4, 1.9, 8.4, 0, 0.95, -0.3, beige, 0.22);
bbox(9.5, 0.5, 8.5, 0, 1.45, -0.3, olive, 0.12);         // оливковый пояс под крышей
box(9.6, 0.12, 8.6, 0, 1.96, -0.3, dark);                // крыша-платформа
box(9.7, 0.2, 8.7, 0, 0.1, -0.3, M.concrete);            // фундамент
// оливковые «камуфляжные» пятна на боковых крыльях
for (const sx of [-1, 1]) {
  bbox(1.8, 1.0, 0.3, sx * 3.5, 0.75, 3.95, olive, 0.1);
  bbox(0.3, 1.0, 2.2, sx * 4.72, 0.75, -1.0, olive, 0.1);
}

// вход: ворота, пилястры, козырёк, лампы, пандус
box(1.8, 1.5, 0.25, 0, 0.95, 3.95, dark);
box(0.9, 1.3, 0.12, 0, 0.95, 4.1, grey);
for (const sx of [-1, 1]) {
  bbox(0.8, 2.0, 0.7, sx * 1.5, 1.05, 4.0, beige, 0.14);  // пилястры
  box(0.35, 0.25, 0.1, sx * 1.5, 1.4, 4.4, lampMat);
  box(0.5, 0.15, 0.4, sx * 2.1, 0.3, 4.1, grey);
}
bbox(3.6, 0.4, 1.2, 0, 2.1, 4.0, olive, 0.1);            // козырёк
box(2.4, 0.08, 1.0, 0, 0.1, 4.45, dark);
for (const z of [4.1, 4.45, 4.8]) box(2.4, 0.09, 0.1, 0, 0.1, z, yellow);
for (const sx of [-1, 1]) cyl(0.12, 0.12, 0.8, sx * 1.6, 0.4, 4.85, yellow, 10);

// окна на боковых крыльях
for (const sx of [-1, 1]) {
  box(1.3, 0.6, 0.08, sx * 3.3, 1.0, 3.93, M.glass);
  box(0.08, 0.6, 1.4, sx * 4.72, 1.0, 0.5, M.glass);
  box(0.08, 0.6, 1.4, sx * 4.72, 1.0, -2.2, M.glass);
}

// мешки с песком у входа (в 2 ряда)
for (const sx of [-1, 1]) {
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4 - row; i++) {
      const x = sx * (2.3 + i * 0.5 + row * 0.25);
      const bag = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, 0.45), sand));
      bag.position.set(x, 0.14 + row * 0.27, 4.4 + (i % 2) * 0.05);
      bag.rotation.y = (i % 2 ? 0.12 : -0.1);
      build.add(bag);
    }
  }
}

// ящики из моделей у левого угла
fitModel('Props_Crate', 0.9, -4.3, 0.2, 3.3, 15);
fitModel('Props_Crate', 0.8, -4.3, 0.2, 2.3, -10);
fitModel('Props_Crate', 0.7, -4.3, 1.05, 3.1, 30);
fitModel('Props_CrateLong', 1.2, 4.2, 0.2, 3.2, 0);

// лестница на левой стене
for (const dz of [-0.2, 0.2]) cyl(0.04, 0.04, 2.1, -4.82, 1.1, 1.6 + dz, yellow, 6);
for (let i = 0; i < 7; i++) box(0.06, 0.05, 0.5, -4.82, 0.25 + i * 0.3, 1.6, yellow);

// ---------- крыша нижнего яруса: вентиляторы, кондиционер, перила ----------
const fans = [];
for (const [fx, fz] of [[-3.8, 2.2], [3.8, 0.8]]) {
  bbox(1.6, 0.14, 1.6, fx, 2.08, fz, olive, 0.05);
  cyl(0.6, 0.6, 0.05, fx, 2.17, fz, dark, 20);
  const blades = new THREE.Group();
  blades.position.set(fx, 2.22, fz);
  box(1.0, 0.03, 0.12, 0, 0, 0, grey, blades);
  box(0.12, 0.03, 1.0, 0, 0, 0, grey, blades);
  build.add(blades);
  fans.push(blades);
}
box(1.1, 0.8, 0.8, 3.7, 2.4, -2.4, grey);                // кондиционер
box(1.0, 0.1, 0.7, 3.7, 2.85, -2.4, dark);
box(1.1, 0.5, 0.8, -3.7, 2.25, -2.6, grey);
rail(-4.55, -3.6, -4.55, 3.0, 2.02);
rail(4.55, -3.6, 4.55, 3.0, 2.02);

// ---------- второй ярус: командный пост ----------
// x -2.8..2.8, z -3.4..1.8, y 2.0..4.0
bbox(5.6, 2.0, 5.2, 0, 3.0, -0.8, beige, 0.2);
bbox(5.7, 0.55, 5.3, 0, 3.65, -0.8, olive, 0.12);       // верхний оливковый пояс
bbox(5.7, 0.6, 5.3, 0, 2.3, -0.8, oliveDark, 0.12);     // нижний пояс
box(4.8, 0.6, 0.1, 0, 2.95, 1.83, M.glass);
for (const sx of [-1, 1]) {
  box(0.1, 0.6, 3.8, sx * 2.83, 2.95, -0.8, M.glass);
}
box(4.8, 0.6, 0.1, 0, 2.95, -3.43, M.glass);
for (const sx of [-1, 1]) bbox(0.5, 2.0, 0.5, sx * 2.8, 3.0, 1.8, beige, 0.1);
bbox(6.0, 0.25, 5.6, 0, 4.1, -0.8, olive, 0.08);
box(5.7, 0.06, 5.3, 0, 4.25, -0.8, dark);
const y0 = 4.25;
rail(-2.8, 2.0, 2.8, 2.0, y0);
rail(-2.8, 2.0, -2.8, -3.6, y0);
rail(2.8, 2.0, 2.8, -3.6, y0);
rail(-2.8, -3.6, 2.8, -3.6, y0);

// ---------- на крыше: тарелка, радар, купол, мачта ----------
const dishBase = new THREE.Group();
dishBase.position.set(-1.5, y0, -1.9);
build.add(dishBase);
box(1.5, 0.35, 1.5, 0, 0.18, 0, dark, dishBase);
cyl(0.45, 0.6, 0.6, 0, 0.6, 0, grey, 16, dishBase);
const dishYaw = new THREE.Group();
dishYaw.position.y = 1.2;
dishBase.add(dishYaw);
cyl(0.18, 0.22, 0.4, 0, 0, 0, dark, 12, dishYaw);
const dishTilt = new THREE.Group();
dishTilt.position.y = 0.45;
dishTilt.rotation.x = 0.8;
dishYaw.add(dishTilt);
const bowl = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(1.0, 20, 10, 0, Math.PI * 2, 0, 1.2),
  new THREE.MeshStandardMaterial({ color: 0xdfe2e4, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide })
));
bowl.rotation.x = Math.PI;
bowl.position.y = 0.86;
dishTilt.add(bowl);
cyl(0.04, 0.04, 0.9, 0, 0.45, 0, dark, 6, dishTilt);
const feed = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), dark);
feed.position.y = 0.95;
dishTilt.add(feed);

// радар-панель
const radarBase = new THREE.Group();
radarBase.position.set(1.7, y0, -2.0);
build.add(radarBase);
box(1.2, 0.4, 1.2, 0, 0.2, 0, dark, radarBase);
cyl(0.4, 0.5, 0.6, 0, 0.7, 0, grey, 12, radarBase);
const radarRotor = new THREE.Group();
radarRotor.position.y = 1.0;
radarBase.add(radarRotor);
box(2.0, 1.1, 0.15, 0, 0.75, 0, olive, radarRotor).rotation.x = -0.12;
box(1.9, 0.08, 0.2, 0, 0.2, 0, dark, radarRotor);

// белый купол
const radome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), white));
radome.position.set(0.2, y0, 0.1);
build.add(radome);
cyl(0.6, 0.6, 0.1, 0.2, y0 + 0.05, 0.1, dark, 18);

// мачта с тремя красными огнями
const blinkers = [];
const mastX = 0.1, mastZ = -3.0;
box(0.5, 0.3, 0.5, mastX, y0 + 0.15, mastZ, dark);
for (const [dx, h] of [[0, 3.3], [0.5, 2.5], [-0.45, 1.9]]) {
  cyl(0.05, 0.08, h, mastX + dx, y0 + 0.3 + h / 2, mastZ, dark, 8);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
  bulb.position.set(mastX + dx, y0 + 0.3 + h, mastZ);
  build.add(bulb);
  blinkers.push({ bulb, phase: Math.random() * 6 });
}
for (let i = 0; i < 6; i++) {
  box(0.55, 0.04, 0.04, mastX + 0.25, y0 + 0.8 + i * 0.4, mastZ, grey);
}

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
  dishYaw.rotation.y = Math.sin(t * 0.5) * 0.9;
  radarRotor.rotation.y = t * 0.9;
  for (const f of fans) f.rotation.y = t * 6;
  for (const b of blinkers) b.bulb.visible = Math.sin(t * 3 + b.phase) > 0.2;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.5 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
