// Командный центр: штаб, радар, антенны, флаг. Подпрыгивает при нажатии.
import { THREE, scene, camera, M, shadowed, updaters } from './core.js';

export const hq = new THREE.Group();
scene.add(hq);

const base = shadowed(new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 14), M.concrete));
base.position.y = 0.4; hq.add(base);

const tier1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(11, 3.2, 11), M.olive));
tier1.position.y = 2.4; hq.add(tier1);

const belt = shadowed(new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.5, 11.6), M.darkSteel));
belt.position.y = 4.2; hq.add(belt);

const tier2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.6, 7.5), M.olive));
tier2.position.y = 5.7; hq.add(tier2);

for (const [rx, rz, w, d] of [[0, 3.8, 5.5, 0.1], [0, -3.8, 5.5, 0.1], [3.8, 0, 0.1, 5.5], [-3.8, 0, 0.1, 5.5]]) {
  const win = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, d), M.glass);
  win.position.set(rx, 5.9, rz);
  hq.add(win);
}

const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 8), M.darkSteel));
roof.position.y = 7.2; hq.add(roof);

const doorFrame = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.3), M.darkSteel));
doorFrame.position.set(0, 1.9, 5.5); hq.add(doorFrame);
const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 0.2), M.glass);
door.position.set(0, 1.9, 5.7); hq.add(door);

// радар
const radar = new THREE.Group();
const dish = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(1.8, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), M.steel
));
dish.rotation.x = Math.PI / 2.6;
dish.position.y = 0.6;
radar.add(dish);
const dishPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8), M.darkSteel));
dishPole.position.y = 0.2; radar.add(dishPole);
radar.position.set(-1.8, 7.4, -1.5);
hq.add(radar);

// антенны с мигающими огнями
const blinkers = [];
for (const [ax, az, h] of [[2.4, 2.4, 5], [-2.8, 2.6, 3.4], [2.8, -2.6, 4.2]]) {
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, h, 6), M.darkSteel));
  pole.position.set(ax, 7.4 + h / 2, az); hq.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
  bulb.position.set(ax, 7.4 + h, az); hq.add(bulb);
  const bl = new THREE.PointLight(0xff2020, 1.2, 8);
  bl.position.copy(bulb.position); hq.add(bl);
  blinkers.push({ bulb, light: bl, phase: Math.random() * 6 });
}

// флаг
const flagPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), M.wire));
flagPole.position.set(3, 8.9, 3); hq.add(flagPole);
const flag = new THREE.Mesh(
  new THREE.PlaneGeometry(1.6, 1),
  new THREE.MeshBasicMaterial({ color: 0xc9a24a, side: THREE.DoubleSide })
);
flag.position.set(3.8, 9.9, 3); hq.add(flag);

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
    b.light.intensity = on ? 1.4 : 0;
  }
  flag.rotation.y = Math.sin(t * 3) * 0.35;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.9 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
