// Командный центр: небольшой военный дворец.
// Каменный фасад с колоннадой и фронтоном, золотая звезда, зелёный купол, две башни, флаги,
// радар и антенны с мигающими огнями на крыше. Всё помещается в 4 клетки (10 на 10).
import { THREE, scene, camera, M, shadowed, updaters } from './core.js';

export const hq = new THREE.Group();
scene.add(hq);

// Контейнер здания: сдвинут назад, чтобы лестница не выходила за пределы 10 на 10.
const build = new THREE.Group();
build.position.z = -1.1;
hq.add(build);

// ---------- материалы ----------
const stone = new THREE.MeshStandardMaterial({ color: 0xcfc3a0, roughness: 0.85 });
const stoneDark = new THREE.MeshStandardMaterial({ color: 0xa89c7a, roughness: 0.9 });
const gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.7, roughness: 0.35 });
const green = new THREE.MeshStandardMaterial({ color: 0x3f5a46, metalness: 0.3, roughness: 0.5 });

// ---------- помощники ----------
function box(w, h, d, x, y, z, mat) {
  const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  m.position.set(x, y, z);
  build.add(m);
  return m;
}
function cyl(rTop, rBot, h, x, y, z, mat, seg = 20) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat));
  m.position.set(x, y, z);
  build.add(m);
  return m;
}
// окно на передней стене: золотая рамка и стекло
function win(x, y, z) {
  box(0.7, 1.1, 0.06, x, y, z, gold);
  box(0.55, 0.95, 0.1, x, y, z + 0.03, M.glass);
}

// ---------- основание и лестница ----------
box(9.8, 0.4, 7.6, 0, 0.2, 0.4, M.concrete);
for (let i = 0; i < 3; i++) {
  const h = (3 - i) * 0.13;
  box(3.8, h, 0.45, 0, h / 2, 4.2 + 0.225 + i * 0.45, stoneDark);
}

// ---------- главный корпус ----------
box(5.4, 0.3, 5.2, 0, 0.55, -0.4, stoneDark);           // цоколь
box(5.2, 3.6, 5.0, 0, 2.2, -0.4, stone);                // стены, верх на высоте 4.0
box(5.5, 0.2, 5.3, 0, 4.1, -0.4, M.darkSteel);          // карниз и плоская крыша

// окна на двух этажах между колоннами
for (const x of [-1.84, -0.92, 0.92, 1.84]) {
  win(x, 1.5, 2.15);
  win(x, 3.0, 2.15);
}
win(0, 3.0, 2.15);

// парадная дверь
box(1.0, 1.9, 0.08, 0, 1.35, 2.13, gold);
box(0.8, 1.7, 0.1, 0, 1.25, 2.16, M.darkSteel);

// ---------- портик с колоннадой и фронтоном ----------
box(5.6, 0.1, 1.5, 0, 0.45, 2.85, stoneDark);           // площадка портика
for (const x of [-2.3, -1.38, -0.46, 0.46, 1.38, 2.3]) {
  cyl(0.2, 0.22, 2.9, x, 1.95, 3.1, stone, 16);          // колонна
  box(0.5, 0.12, 0.5, x, 3.46, 3.1, gold);               // золотой капитель
}
box(5.8, 0.35, 1.6, 0, 3.6, 2.9, stone);                 // антаблемент

const gableShape = new THREE.Shape();
gableShape.moveTo(-2.9, 0);
gableShape.lineTo(2.9, 0);
gableShape.lineTo(0, 1.1);
gableShape.lineTo(-2.9, 0);

// тёмная двускатная крыша портика
const gableRoof = shadowed(new THREE.Mesh(
  new THREE.ExtrudeGeometry(gableShape, { depth: 1.45, bevelEnabled: false }),
  M.darkSteel
));
gableRoof.position.set(0, 3.775, 2.1);
build.add(gableRoof);

// каменный фронтон спереди и золотая звезда
const gableFront = shadowed(new THREE.Mesh(
  new THREE.ExtrudeGeometry(gableShape, { depth: 0.15, bevelEnabled: false }),
  stone
));
gableFront.position.set(0, 3.775, 3.55);
build.add(gableFront);

const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 5), gold);
emblem.rotation.x = Math.PI / 2;
emblem.position.set(0, 4.2, 3.73);
build.add(emblem);

// ---------- боковые крылья ----------
for (const sx of [-1, 1]) {
  box(2.3, 0.25, 4.3, sx * 3.7, 0.525, -0.4, stoneDark);        // цоколь крыла
  box(2.2, 2.4, 4.2, sx * 3.7, 1.6, -0.4, stone);                // стены
  box(2.5, 0.15, 4.5, sx * 3.7, 2.875, -0.4, M.darkSteel);       // плоская крыша
  win(sx * 3.1, 1.7, 1.75);                                      // окно на фасаде
  for (const z of [-0.9, -2.0]) {                                // окна на боковой стороне
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.55), M.glass);
    w.position.set(sx * 4.82, 1.7, z);
    build.add(w);
  }
}

// ---------- башни по краям фасада ----------
for (const sx of [-1, 1]) {
  cyl(0.55, 0.6, 3.2, sx * 4.3, 2.0, 1.4, stone);
  cyl(0.62, 0.62, 0.12, sx * 4.3, 3.64, 1.4, gold);              // золотой поясок
  const cone = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.1, 20), green));
  cone.position.set(sx * 4.3, 4.15, 1.4);
  build.add(cone);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), gold);
  ball.position.set(sx * 4.3, 4.78, 1.4);
  build.add(ball);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.08), M.glass);
  slit.position.set(sx * 4.3, 2.3, 1.97);
  build.add(slit);
}

// ---------- купол ----------
cyl(1.5, 1.5, 0.8, 0, 4.6, -0.4, stone, 28);                     // барабан
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.1), M.glass);
  w.position.set(Math.sin(a) * 1.52, 4.6, -0.4 + Math.cos(a) * 1.52);
  w.rotation.y = a;
  build.add(w);
}
const dome = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(1.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), green
));
dome.scale.y = 0.9;
dome.position.set(0, 5.0, -0.4);
build.add(dome);
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 36), gold);
ring.rotation.x = Math.PI / 2;
ring.position.set(0, 5.0, -0.4);
build.add(ring);
cyl(0.05, 0.08, 1.0, 0, 6.85, -0.4, gold, 8);                    // шпиль
const domeStar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 5), gold);
domeStar.rotation.x = Math.PI / 2;
domeStar.position.set(0, 7.45, -0.4);
build.add(domeStar);

// ---------- радар на правом крыле ----------
const radar = new THREE.Group();
const dish = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), M.steel
));
dish.rotation.x = Math.PI / 2.6;
dish.position.y = 0.4;
radar.add(dish);
const dishPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), M.darkSteel));
dishPole.position.y = 0.1;
radar.add(dishPole);
radar.scale.setScalar(0.8);
radar.position.set(3.4, 3.35, -0.6);
build.add(radar);

// ---------- антенны с мигающими огнями ----------
const blinkers = [];
for (const [ax, ay, az, h] of [[-3.5, 2.95, -2.0, 2.2], [3.9, 2.95, -2.3, 2.6], [0, 4.2, -2.5, 2.4]]) {
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, h, 6), M.darkSteel));
  pole.position.set(ax, ay + h / 2, az);
  build.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
  bulb.position.set(ax, ay + h, az);
  build.add(bulb);
  const bl = new THREE.PointLight(0xff2020, 1.0, 6);
  bl.position.copy(bulb.position);
  build.add(bl);
  blinkers.push({ bulb, light: bl, phase: Math.random() * 6 });
}

// ---------- флаги перед лестницей ----------
const flags = [];
for (const sx of [-1, 1]) {
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), M.wire));
  pole.position.set(sx * 3.6, 2.0, 3.7);
  build.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.65),
    new THREE.MeshBasicMaterial({ color: 0xc9a24a, side: THREE.DoubleSide })
  );
  flag.position.set(sx * 3.6 + 0.55, 3.2, 3.7);
  build.add(flag);
  flags.push(flag);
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
  radar.rotation.y = t * 0.9;
  for (const b of blinkers) {
    const on = Math.sin(t * 3 + b.phase) > 0.2;
    b.bulb.visible = on;
    b.light.intensity = on ? 1.2 : 0;
  }
  for (const f of flags) f.rotation.y = Math.sin(t * 3) * 0.35;
  domeStar.rotation.z = t * 0.8;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.5 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
