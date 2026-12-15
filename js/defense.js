// Оборона: пушки у штаба, проволока, ёжи, разбитая техника, огонь и дым, дрон над штабом.
//
// ВАЖНО: у пожаров НЕТ настоящих ламп (PointLight). Каждая такая лампа заставляет
// телефон пересчитывать освещение всех зданий. Огонь светится сам — цветом.
import { THREE, scene, M, shadowed, updaters, SIZE, edge } from './core.js';
import { loadGLB } from './models.js';

// ---------- пушки у штаба ----------
const turrets = [];
function turretGun() {
  const g = new THREE.Group();
  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 0.8, 10), M.concrete));
  base.position.y = 0.4; g.add(base);
  const head = new THREE.Group();
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.6), M.darkSteel));
  body.position.y = 1.3; head.add(body);
  for (const z of [-0.35, 0.35]) {
    const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.6, 8), M.steel));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1.7, 1.35, z);
    head.add(barrel);
  }
  g.add(head);
  g.userData.head = head;
  return g;
}
for (const [x, z] of [[-12, 10], [12, 10], [-12, -10], [12, -10]]) {
  const tg = turretGun();
  tg.position.set(x, 0, z);
  tg.userData.head.rotation.y = Math.atan2(-x, -z) + Math.PI / 2;
  tg.userData.baseAngle = tg.userData.head.rotation.y;
  tg.userData.phase = Math.random() * 6;
  scene.add(tg);
  turrets.push(tg);
}

// ---------- проволока ----------
function wireSegment(length) {
  const g = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6);
  const n = Math.max(2, Math.round(length / 2.5));
  for (let i = 0; i <= n; i++) {
    const p = shadowed(new THREE.Mesh(postGeo, M.rust));
    p.position.set(-length / 2 + (length / n) * i, 0.7, 0);
    g.add(p);
  }
  for (const y of [0.4, 0.8, 1.2]) {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, length, 4), M.wire);
    line.rotation.z = Math.PI / 2;
    line.position.y = y;
    g.add(line);
  }
  const spikes = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 10), M.wire);
  for (let i = 0; i < n * 2; i++) {
    const s = spikes.clone();
    s.position.set(-length / 2 + (length / (n * 2)) * i, 0.8, 0);
    s.rotation.y = Math.PI / 2;
    g.add(s);
  }
  return g;
}
for (const [x, z, ry] of [[0, -edge, 0], [0, edge, 0], [-edge, 0, Math.PI / 2], [edge, 0, Math.PI / 2]]) {
  const w = wireSegment(SIZE * 2 - 8);
  w.position.set(x, 0, z);
  w.rotation.y = ry;
  scene.add(w);
}

// ---------- противотанковые ёжи ----------
function hedgehog() {
  const g = new THREE.Group();
  const bar = new THREE.BoxGeometry(0.25, 2.4, 0.25);
  for (const [rx, ry, rz] of [[0.6, 0, 0.3], [0, 0.8, 0.9], [0.9, 0.5, 0]]) {
    const b = shadowed(new THREE.Mesh(bar, M.steel));
    b.rotation.set(rx, ry, rz);
    g.add(b);
  }
  g.position.y = 1.0;
  return g;
}
const hedgePos = [];
for (let i = -24; i <= 24; i += 8) {
  hedgePos.push([i, -edge - 2.5], [i + 4, edge + 2.5], [-edge - 2.5, i + 4], [edge + 2.5, i]);
}
for (const [x, z] of hedgePos) {
  const h = hedgehog();
  h.position.x = x; h.position.z = z;
  h.rotation.y = Math.random() * 3;
  scene.add(h);
}

// ---------- разбитая техника ----------
function wreckCar() {
  const g = new THREE.Group();
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.8), M.rust));
  body.position.y = 0.7; g.add(body);
  const cab = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 1.6), M.burnt));
  cab.position.set(-0.2, 1.5, 0); cab.rotation.z = 0.08; g.add(cab);
  for (const [x, z] of [[-1.2, 0.95], [1.2, 0.95], [-1.2, -0.95], [1.2, -0.95]]) {
    const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), M.burnt));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.4, z); g.add(w);
  }
  g.rotation.z = 0.06;
  return g;
}
function wreckTank() {
  const g = new THREE.Group();
  const hull = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 2.8), M.olive));
  hull.position.y = 1; g.add(hull);
  for (const z of [-1.55, 1.55]) {
    const track = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 0.7), M.burnt));
    track.position.set(0, 0.55, z); g.add(track);
  }
  const turret = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.8, 10), M.olive));
  turret.position.set(0, 1.95, 0); turret.rotation.z = 0.12; g.add(turret);
  const gun = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.2, 8), M.burnt));
  gun.rotation.z = Math.PI / 2 - 0.35; gun.position.set(2.2, 2.2, 0); g.add(gun);
  return g;
}
for (const [x, z, ry] of [[-22, -edge + 4, 0.4], [18, edge - 4, 2.6], [-edge + 4, 16, 1.2], [edge - 4, -18, -0.5]]) {
  const c = wreckCar();
  c.position.set(x, 0, z); c.rotation.y = ry;
  scene.add(c);
}
for (const [x, z, ry] of [[edge - 6, edge - 6, -2.4], [-edge + 6, -edge + 6, 0.8], [8, -edge + 5, 1.9]]) {
  const t = wreckTank();
  t.position.set(x, 0, z); t.rotation.y = ry;
  scene.add(t);
}

// ---------- огонь и дым (без настоящих ламп) ----------
const fires = [];
function makeFire(x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const flames = [];
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 1.1, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffb030 : 0xff5a10, transparent: true, opacity: 0.85 })
    );
    f.position.set((Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8);
    f.userData.phase = Math.random() * 6.28;
    group.add(f);
    flames.push(f);
  }
  const smoke = [];
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.5 })
    );
    s.userData.t = i / 8;
    group.add(s);
    smoke.push(s);
  }
  scene.add(group);
  fires.push({ flames, smoke });
}
makeFire(edge - 6, 2.6, edge - 6);
makeFire(-edge + 6, 2.6, -edge + 6);
makeFire(-22, 1.8, -edge + 4);
makeFire(18, 1.8, edge - 4);
makeFire(edge - 4, 1.8, -18);

// ---------- дрон: кружит только над крышей штаба ----------
// Центр базы (0, 0) — там стоит штаб. Мачта штаба выше ~7.7, поэтому летим на 9.5.
const DRONE_R = 5.0, DRONE_Y = 9.5;
const DRONE_YAW = 0;   // если модель летит боком — сменить на Math.PI / 2, Math.PI или -Math.PI / 2
const drone = new THREE.Group();
scene.add(drone);

// запасной простой вариант (пока не загрузилась модель)
const simple = new THREE.Group();
simple.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), M.darkSteel)));
const rotors = [];
for (const [x, z] of [[0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]]) {
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), M.steel);
  arm.position.set(x / 2, 0, z / 2);
  arm.rotation.y = Math.atan2(-z, x);
  simple.add(arm);
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.04, 12),
    new THREE.MeshBasicMaterial({ color: 0xcccccc, transparent: true, opacity: 0.45 })
  );
  rotor.position.set(x, 0.18, z);
  simple.add(rotor);
  rotors.push(rotor);
}
drone.add(simple);

// новый внешний вид: военный дрон-разведчик из моделей Mint
loadGLB('military_surveillance_drone').then(m => {
  const g = new THREE.Group();
  g.add(m);
  const b = new THREE.Box3().setFromObject(m);
  const sz = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  m.position.set(-c.x, -c.y, -c.z);
  g.scale.setScalar(3.0 / Math.max(sz.x, sz.y, sz.z));
  g.rotation.y = DRONE_YAW;
  drone.remove(simple);
  rotors.length = 0;
  drone.add(g);
}).catch(err => console.warn('дрон: модель не загрузилась, остаётся простой', err));

updaters.push(t => {
  for (const tg of turrets) {
    tg.userData.head.rotation.y = tg.userData.baseAngle + Math.sin(t * 0.6 + tg.userData.phase) * 0.5;
  }
  const da = t * 0.6;
  drone.position.set(Math.cos(da) * DRONE_R, DRONE_Y + Math.sin(t * 1.3) * 0.4, Math.sin(da) * DRONE_R);
  drone.rotation.y = -da;          // нос в сторону движения по кругу
  drone.rotation.z = -0.18;        // крен в вираже
  for (const r of rotors) r.rotation.y += 1.4;
  for (const f of fires) {
    for (const fl of f.flames) {
      const s = 0.8 + Math.sin(t * 9 + fl.userData.phase) * 0.3;
      fl.scale.set(s, 0.8 + s * 0.5, s);
    }
    for (const s of f.smoke) {
      s.userData.t = (s.userData.t + 0.004) % 1;
      const k = s.userData.t;
      s.position.set(Math.sin(k * 6 + s.id) * 0.5 + k * 1.2, 1.2 + k * 5, Math.cos(k * 5 + s.id) * 0.5);
      const sc = 0.6 + k * 2;
      s.scale.set(sc, sc, sc);
      s.material.opacity = 0.5 * (1 - k);
    }
  }
});
