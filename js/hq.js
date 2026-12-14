// Командный центр: собран из моделей конструктора (пол, стены, окна, дверь, крыша), радар и антенны.
import { THREE, scene, camera, M, shadowed, updaters } from './core.js';
import { place } from './models.js';

export const hq = new THREE.Group();
scene.add(hq);

// Плитка в моделях 2 на 2, масштаб делает здание компактным.
const S = 1.6;          // масштаб одной модели
const T = 2 * S;        // сторона плитки в мире
const N = 3;            // здание 3 на 3 плитки
const H = 2.4 * S;      // высота стены

// Контейнер, чтобы масштабировать всё здание целиком и сдвигать к центру
const build = new THREE.Group();
hq.add(build);

const half = (N * T) / 2;

// пол и крыша
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const x = -half + T / 2 + i * T;
    const z = -half + T / 2 + j * T;
    place(build, 'FloorTile_Basic', x, 0, z, 0, S);
    const roofName = (i + j) % 3 === 0 ? 'RoofTile_Vents' : (i + j) % 3 === 1 ? 'RoofTile_Pipes1' : 'RoofTile_Plate';
    place(build, roofName, x, H, z, 0, S);
  }
}

// стены по периметру: на каждой стороне середина с окном, а на фасаде дверь
const wallNames = ['Wall_1', 'Window_Wall_SideA', 'Wall_2'];
for (let k = 0; k < N; k++) {
  const off = -half + T / 2 + k * T;
  const pick = (side) => (side === 'front' && k === 1) ? 'DoorSingle_Wall_SideA' : wallNames[k];
  place(build, pick('front'), off, 0, half, 0, S);
  place(build, wallNames[(k + 1) % 3], off, 0, -half, 180, S);
  place(build, wallNames[(k + 2) % 3], half, 0, off, 90, S);
  place(build, wallNames[k], -half, 0, off, -90, S);
}

// колонны по углам
for (const [cx, cz] of [[half, half], [-half, half], [half, -half], [-half, -half]]) {
  place(build, 'Column_1', cx, 0, cz, 0, S);
}

// радар на крыше
const radar = new THREE.Group();
const dish = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(1.0, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), M.steel
));
dish.rotation.x = Math.PI / 2.6;
dish.position.y = 0.4;
radar.add(dish);
const dishPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), M.darkSteel));
dishPole.position.y = 0.1; radar.add(dishPole);
radar.position.set(-1.2, H + 0.4, -1);
hq.add(radar);

// антенны с мигающими огнями
const blinkers = [];
for (const [ax, az, h] of [[1.6, 1.6, 3], [-1.8, 1.7, 2.2], [1.8, -1.7, 2.6]]) {
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, h, 6), M.darkSteel));
  pole.position.set(ax, H + h / 2, az); hq.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
  bulb.position.set(ax, H + h, az); hq.add(bulb);
  const bl = new THREE.PointLight(0xff2020, 1.0, 6);
  bl.position.copy(bulb.position); hq.add(bl);
  blinkers.push({ bulb, light: bl, phase: Math.random() * 6 });
}

// флаг
const flagPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), M.wire));
flagPole.position.set(2.0, H + 1.1, 2.0); hq.add(flagPole);
const flag = new THREE.Mesh(
  new THREE.PlaneGeometry(1.1, 0.7),
  new THREE.MeshBasicMaterial({ color: 0xc9a24a, side: THREE.DoubleSide })
);
flag.position.set(2.55, H + 1.8, 2.0); hq.add(flag);

// нажатие на штаб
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
  flag.rotation.y = Math.sin(t * 3) * 0.35;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.5 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
