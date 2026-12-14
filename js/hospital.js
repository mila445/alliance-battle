// Госпиталь: белое здание с красным крестом, вертолётная площадка на крыше, скорая и мигающий синий маячок.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const HX = -22, HZ = -20; // положение госпиталя на площадке

const mWhite = new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.7 });
const mRed = new THREE.MeshStandardMaterial({ color: 0xd22a2a, emissive: 0x5a0a0a, emissiveIntensity: 0.6, roughness: 0.6 });
const mGlassW = new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x2a6a8a, emissiveIntensity: 0.55 });
const mPad = new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.9 });

const hospital = new THREE.Group();
hospital.position.set(HX, 0, HZ);
hospital.rotation.y = Math.PI / 4;
scene.add(hospital);

// ---------- фундамент ----------
const foundation = shadowed(new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 8), M.concrete));
foundation.position.y = 0.25;
hospital.add(foundation);

// ---------- главный корпус — три этажа ----------
const mainBody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(9, 5.6, 5.6), mWhite));
mainBody.position.set(0, 3.3, 0);
hospital.add(mainBody);

// крылья по бокам (ниже)
for (const x of [-5.2, 5.2]) {
  const wing = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 5.0), mWhite));
  wing.position.set(x, 2.2, 0);
  hospital.add(wing);
}

// крыша главного корпуса и крыльев
const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.3, 6.0), M.darkSteel));
roof.position.set(0, 6.25, 0);
hospital.add(roof);
for (const x of [-5.2, 5.2]) {
  const wr = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 5.4), M.darkSteel));
  wr.position.set(x, 4.05, 0);
  hospital.add(wr);
}

// ---------- окна ----------
for (const y of [2.6, 4.2, 5.5]) {
  for (let x = -3.6; x <= 3.6; x += 1.8) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.08), mGlassW);
    w.position.set(x, y + 0.2, 2.84);
    hospital.add(w);
  }
}
for (const x of [-5.2, 5.2]) {
  for (let dx = -0.8; dx <= 0.8; dx += 1.6) {
    for (const y of [1.8, 3.1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.08), mGlassW);
      w.position.set(x + dx, y, 2.54);
      hospital.add(w);
    }
  }
}

// ---------- вход с козырьком ----------
const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 0.12), mGlassW);
door.position.set(0, 1.5, 2.86);
hospital.add(door);
const canopy = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 2.0), mRed));
canopy.position.set(0, 2.8, 3.6);
hospital.add(canopy);
for (const x of [-1.6, 1.6]) {
  const col = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), M.steel));
  col.position.set(x, 1.5, 4.4);
  hospital.add(col);
}

// ---------- большой красный крест на фасаде ----------
const crossGroup = new THREE.Group();
crossGroup.position.set(0, 4.7, 2.9);
hospital.add(crossGroup);
const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 0.18), mRed);
const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.4, 0.18), mRed);
crossGroup.add(crossH);
crossGroup.add(crossV);

// крест на крыше для вида сверху
const roofCrossH = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 1.0), mRed);
const roofCrossV = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 3.0), mRed);
// вертолётная площадка на крыше крыла (левое)
const helipad = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 20), mPad));
helipad.position.set(-5.2, 4.25, 0);
hospital.add(helipad);
const padRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: 0xe0b83a }));
padRing.rotation.x = Math.PI / 2;
padRing.position.set(-5.2, 4.32, 0);
hospital.add(padRing);
// буква H из трёх полос
const hMat = new THREE.MeshBasicMaterial({ color: 0xf0f0f0 });
for (const dx of [-0.4, 0.4]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 1.1), hMat);
  bar.position.set(-5.2 + dx, 4.34, 0);
  hospital.add(bar);
}
const hMid = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.16), hMat);
hMid.position.set(-5.2, 4.34, 0);
hospital.add(hMid);

// ---------- мигающий синий маячок и антенна на главной крыше ----------
const beaconPole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.8, 6), M.darkSteel));
beaconPole.position.set(2.6, 7.2, -1.2);
hospital.add(beaconPole);
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), new THREE.MeshBasicMaterial({ color: 0x3aa0ff }));
beacon.position.set(2.6, 8.2, -1.2);
hospital.add(beacon);
const beaconLight = new THREE.PointLight(0x3aa0ff, 1.2, 10);
beaconLight.position.copy(beacon.position);
hospital.add(beaconLight);

// ---------- памятный крест перед зданием на площадке ----------
const groundCrossH = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.8), mRed);
const groundCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 2.4), mRed);
groundCrossH.position.set(0, 0.55, 6.6);
groundCrossV.position.set(0, 0.55, 6.6);
hospital.add(groundCrossH);
hospital.add(groundCrossV);

// ---------- скорая помощь ----------
const ambulance = new THREE.Group();
ambulance.position.set(5.6, 0, 6.8);
hospital.add(ambulance);

const ambBody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 1.8), mWhite));
ambBody.position.set(0, 1.2, 0);
ambulance.add(ambBody);
const ambCab = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.7), mWhite));
ambCab.position.set(2.2, 1.0, 0);
ambulance.add(ambCab);
const ambWindow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 1.4), mGlassW);
ambWindow.position.set(2.88, 1.25, 0);
ambulance.add(ambWindow);

for (const [x, z] of [[-1.1, 0.95], [1.1, 0.95], [-1.1, -0.95], [1.1, -0.95], [2.3, 0.95], [2.3, -0.95]]) {
  if (x === 1.1) continue;
  const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12), M.burnt));
  w.rotation.x = Math.PI / 2;
  w.position.set(x, 0.4, z);
  ambulance.add(w);
}

// красная полоса и крест на боку
for (const z of [0.91, -0.91]) {
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.04), mRed);
  stripe.position.set(0, 1.0, z);
  ambulance.add(stripe);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.04), mRed);
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.04), mRed);
  ch.position.set(-0.4, 1.7, z);
  cv.position.set(-0.4, 1.7, z);
  ambulance.add(ch);
  ambulance.add(cv);
}

// мигалка на крыше скорой
const sirenL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.5), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
sirenL.position.set(2.0, 1.85, -0.35);
ambulance.add(sirenL);
const sirenR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.5), new THREE.MeshBasicMaterial({ color: 0x3aa0ff }));
sirenR.position.set(2.0, 1.85, 0.35);
ambulance.add(sirenR);

// ---------- маленький полевой палатка-лазарет сбоку ----------
const tent = new THREE.Group();
tent.position.set(-6.8, 0, 6.4);
hospital.add(tent);
const tentShape = new THREE.Shape();
tentShape.moveTo(-1.7, 0);
tentShape.lineTo(0, 1.7);
tentShape.lineTo(1.7, 0);
tentShape.lineTo(-1.7, 0);
const tentMesh = shadowed(new THREE.Mesh(
  new THREE.ExtrudeGeometry(tentShape, { depth: 3.4, bevelEnabled: false }),
  new THREE.MeshStandardMaterial({ color: 0xcdd3c0, roughness: 1, side: THREE.DoubleSide })
));
tentMesh.position.z = -1.7;
tentMesh.position.y = 0.5;
tent.add(tentMesh);
const tentCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.05), mRed);
const tentCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, 0.05), mRed);
tentCrossH.position.set(0, 1.35, 1.72);
tentCrossV.position.set(0, 1.35, 1.72);
tent.add(tentCrossH);
tent.add(tentCrossV);

// ---------- анимация ----------
let prev = 0;
updaters.push(t => {
  // синий маячок на крыше горит равномерно мигая
  const bOn = Math.sin(t * 3.4) > 0;
  beacon.visible = bOn;
  beaconLight.intensity = bOn ? 1.4 : 0;

  // мигалка скорой: поочередно красный и синий
  const flip = Math.sin(t * 8) > 0;
  sirenL.visible = flip;
  sirenR.visible = !flip;

  // крест на фасаде легко пульсирует (масштаб)
  const s = 1 + Math.sin(t * 2.4) * 0.04;
  crossGroup.scale.set(s, s, 1);

  // кольцо на вертолётной площадке мигает
  padRing.visible = Math.sin(t * 2.0) > -0.3;
});
