// Разведка: высокая решётчатая радарная вышка с вращающимся лучом, будка с антеннами.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const IX = 24, IZ = -4; // положение разведки на площадке

const mLattice = new THREE.MeshStandardMaterial({ color: 0x6c7258, metalness: 0.6, roughness: 0.6 });
const mBeam = new THREE.MeshBasicMaterial({ color: 0x40ff80, transparent: true, opacity: 0.22, side: THREE.DoubleSide });

const intel = new THREE.Group();
intel.position.set(IX, 0, IZ);
scene.add(intel);

// ---------- плита ----------
const slab = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.5, 16), M.concrete));
slab.position.y = 0.25;
intel.add(slab);

// ---------- решётчатая вышка ----------
const H = 16;           // высота вышки
const baseW = 3.0;      // ширина у основания
const topW = 1.0;       // ширина наверху
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

function pt(level, c) {
  const k = level / H;
  const w = baseW + (topW - baseW) * k;
  return new THREE.Vector3(c[0] * w / 2, 0.5 + level, c[1] * w / 2);
}

function strut(a, b, thickness) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(thickness, thickness, len, 6), mLattice));
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  intel.add(m);
}

// четыре ноги
for (const c of corners) strut(pt(0, c), pt(H, c), 0.14);

// ярусы: горизонтальные пояса и крестообразные раскосы
const levels = 8;
for (let i = 0; i < levels; i++) {
  const l0 = (i / levels) * H, l1 = ((i + 1) / levels) * H;
  for (let j = 0; j < 4; j++) {
    const a = corners[j], b = corners[(j + 1) % 4];
    // горизонталь
    strut(pt(l1, a), pt(l1, b), 0.07);
    // диагонали крестом
    strut(pt(l0, a), pt(l1, b), 0.05);
    strut(pt(l0, b), pt(l1, a), 0.05);
  }
}

// платформы-балконы на высоте
for (const l of [6, 11]) {
  const p = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 2.0), M.darkSteel));
  p.position.y = 0.5 + l;
  intel.add(p);
}

// ---------- верхушка: вращающийся радар ----------
const top = new THREE.Group();
top.position.y = H + 0.7;
intel.add(top);

const deck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 12), M.darkSteel));
top.add(deck);

const spin = new THREE.Group();     // вращается
spin.position.y = 0.2;
top.add(spin);

const hub = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.8, 10), M.steel));
hub.position.y = 0.4;
spin.add(hub);

// широкая антенна-решётка (рамка + сеть)
const frame = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.4, 0.18), M.darkSteel));
frame.position.set(0, 1.0, 0);
spin.add(frame);
for (let i = -2.2; i <= 2.2; i += 0.55) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.08), M.steel);
  bar.position.set(i, 1.0, 0.1);
  spin.add(bar);
}
for (const y of [0.55, 1.0, 1.45]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.06, 0.08), M.steel);
  bar.position.set(0, y, 0.1);
  spin.add(bar);
}

// ведущая «полоса луча» перед антенной
const fan = new THREE.Mesh(
  new THREE.CylinderGeometry(0.1, 9, 18, 4, 1, true, -0.4, 0.8),
  mBeam
);
fan.rotation.z = Math.PI / 2;
fan.rotation.y = Math.PI / 2;
fan.position.set(0, 1.0, 9.2);
fan.rotation.set(Math.PI / 2, 0, 0);
spin.add(fan);

// мачта с мигающим красным огнём
const mast = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.6, 6), M.darkSteel));
mast.position.set(0, 1.5, 0);
top.add(mast);
const topBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
topBulb.position.set(0, 2.9, 0);
top.add(topBulb);

// ---------- будка разведки у подножия ----------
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

// антенны на крыше будки
for (const [ax, h] of [[-1.2, 2.2], [0, 3.2], [1.2, 1.7]]) {
  const a = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, h, 6), M.darkSteel));
  a.position.set(ax, 2.8 + h / 2, 0);
  hut.add(a);
}

// маленькая тарелка на стойке рядом с будкой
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

// мешки с песком вокруг будки (бруствер)
const sandMat = new THREE.MeshStandardMaterial({ color: 0xb8a67a, roughness: 1 });
for (let i = 0; i < 9; i++) {
  const s = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), sandMat));
  s.scale.set(1.3, 0.7, 0.9);
  s.position.set(2.4 + (i % 5) * 0.75, 0.3 + Math.floor(i / 5) * 0.45, 4.1);
  hut.add(s);
}

// сигнальная лампа у подножия вышки
const baseLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffa020 }));
baseLamp.position.set(-1.6, 0.9, -1.6);
intel.add(baseLamp);

// ---------- анимация ----------
updaters.push(t => {
  spin.rotation.y = t * 0.8;                       // основной радар крутится
  topBulb.visible = Math.sin(t * 3.2) > 0;         // красный огонь на верхушке
  baseLamp.visible = Math.sin(t * 2.0 + 1) > -0.2; // оранжевая лампа у основания
  fan.material.opacity = 0.16 + (Math.sin(t * 6) * 0.5 + 0.5) * 0.14;   // луч «пульсирует»
  miniDish.rotation.z = Math.sin(t * 0.5) * 0.4;   // малая тарелка получает «сигнал»
});
