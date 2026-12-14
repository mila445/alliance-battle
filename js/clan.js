// Штаб клана: тёмная укреплённая цитадель с четырьмя угловыми башнями, стеклянным куполом
// и вращающимся голографическим глобусом. Выглядит иначе, чем главный командный центр.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const CX = 4, CZ = -33; // положение на площадке

const mStone = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.85, metalness: 0.25 });
const mStoneLight = new THREE.MeshStandardMaterial({ color: 0x555a63, roughness: 0.8, metalness: 0.3 });
const mGold = new THREE.MeshStandardMaterial({ color: 0xd4a93a, metalness: 0.9, roughness: 0.3, emissive: 0x3a2a08, emissiveIntensity: 0.5 });
const mDome = new THREE.MeshStandardMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide });
const mHolo = new THREE.MeshBasicMaterial({ color: 0x59e0ff, wireframe: true, transparent: true, opacity: 0.7 });
const mFlag = new THREE.MeshBasicMaterial({ color: 0xb02a3a, side: THREE.DoubleSide });

const fort = new THREE.Group();
fort.position.set(CX, 0, CZ);
scene.add(fort);

// ---------- основание со ступенями ----------
const plinth1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 17), mStoneLight));
plinth1.position.y = 0.25;
fort.add(plinth1);
const plinth2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(15, 0.5, 15), mStone));
plinth2.position.y = 0.75;
fort.add(plinth2);

// ---------- центральный корпус ----------
const keep = shadowed(new THREE.Mesh(new THREE.BoxGeometry(9, 4.6, 9), mStone));
keep.position.y = 3.3;
fort.add(keep);

// пояс с зубцами (зубцы крепостной стены)
const crownBase = shadowed(new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.4, 9.8), mStoneLight));
crownBase.position.y = 5.8;
fort.add(crownBase);
for (let i = -4; i <= 4; i += 1.6) {
  for (const side of [-4.7, 4.7]) {
    const m1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.5), mStoneLight));
    m1.position.set(i, 6.3, side);
    fort.add(m1);
    const m2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.9), mStoneLight));
    m2.position.set(side, 6.3, i);
    fort.add(m2);
  }
}

// верхняя платформа
const deck = shadowed(new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 9), mStone));
deck.position.y = 5.65;
fort.add(deck);

// ---------- угловые башни ----------
const towerBeacons = [];
for (const [tx, tz] of [[-6.6, -6.6], [6.6, -6.6], [-6.6, 6.6], [6.6, 6.6]]) {
  const tower = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 8.0, 14), mStone));
  tower.position.set(tx, 4.5, tz);
  fort.add(tower);
  const ring = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.35, 14), mStoneLight));
  ring.position.set(tx, 8.3, tz);
  fort.add(ring);
  const cap = shadowed(new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.6, 14), M.darkSteel));
  cap.position.set(tx, 9.8, tz);
  fort.add(cap);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff5a2a }));
  tip.position.set(tx, 11.3, tz);
  fort.add(tip);
  towerBeacons.push(tip);
  // мезонины-бойницы
  for (let a = 0; a < 4; a++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 0.1), new THREE.MeshBasicMaterial({ color: 0xffb060 }));
    const ang = a * Math.PI / 2 + Math.PI / 4;
    slit.position.set(tx + Math.cos(ang) * 1.75, 5.2, tz + Math.sin(ang) * 1.75);
    slit.rotation.y = -ang;
    fort.add(slit);
  }
}

// ---------- мостовые переходы между башнями ----------
for (const [x1, z1, x2, z2] of [[-6.6, -6.6, 6.6, -6.6], [-6.6, 6.6, 6.6, 6.6], [-6.6, -6.6, -6.6, 6.6], [6.6, -6.6, 6.6, 6.6]]) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const wall = shadowed(new THREE.Mesh(new THREE.BoxGeometry(x1 === x2 ? 1.2 : len - 3.0, 3.0, z1 === z2 ? 1.2 : len - 3.0), mStone));
  wall.position.set((x1 + x2) / 2, 2.2, (z1 + z2) / 2);
  fort.add(wall);
}

// ---------- входные ворота с аркой ----------
const gateFrame = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.8, 0.7), mStoneLight));
gateFrame.position.set(0, 2.7, 7.2);
fort.add(gateFrame);
const gate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.0, 0.8), new THREE.MeshBasicMaterial({ color: 0x08090c }));
gate.position.set(0, 2.4, 7.25);
fort.add(gate);
const gateArch = shadowed(new THREE.Mesh(
  new THREE.CylinderGeometry(1.2, 1.2, 0.8, 16, 1, false, 0, Math.PI),
  new THREE.MeshBasicMaterial({ color: 0x08090c })
));
gateArch.rotation.x = Math.PI / 2;
gateArch.rotation.z = Math.PI / 2;
gateArch.position.set(0, 3.9, 7.25);
fort.add(gateArch);

// золотой знак клана над воротами: корона над щитом
const crest = new THREE.Group();
crest.position.set(0, 5.2, 7.7);
fort.add(crest);
const shield = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 0.25), mGold));
crest.add(shield);
for (let i = 0; i < 5; i++) {
  const spike = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 6), mGold));
  spike.position.set(-0.56 + i * 0.28, 1.15 + (i % 2 === 0 ? 0 : -0.12), 0);
  crest.add(spike);
}

// каменные ступени к воротам
for (let i = 0; i < 4; i++) {
  const st = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.4 + i * 0.4, 0.25, 0.8), mStoneLight));
  st.position.set(0, 0.55 + i * 0.0, 8.8 + i * 0.5);
  st.position.y = 0.62 - i * 0.12;
  fort.add(st);
}

// флаги клана на башнях
const flags = [];
for (const [fx, fz] of [[-6.6, 6.6], [6.6, 6.6]]) {
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), M.wire));
  pole.position.set(fx, 13.1, fz);
  fort.add(pole);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), mFlag);
  f.position.set(fx + 1.2, 14.2, fz);
  fort.add(f);
  flags.push(f);
}

// ---------- княжеский купол и голограмма на крыше ----------
const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mDome);
dome.position.y = 5.8;
fort.add(dome);

const domeRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.12, 8, 40), mGold));
domeRing.rotation.x = Math.PI / 2;
domeRing.position.y = 5.85;
fort.add(domeRing);

// круглый стол союзников под куполом
const table = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.18, 20), mGold));
table.position.y = 6.5;
fort.add(table);
const tableLeg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 0.7, 10), mStone));
tableLeg.position.y = 6.1;
fort.add(tableLeg);

// вокруг стола — восемь кресел
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const chair = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.45), mFlag));
  chair.position.set(Math.cos(a) * 2.4, 6.2, Math.sin(a) * 2.4);
  chair.rotation.y = -a;
  fort.add(chair);
}

// голографический глобус, вращается над столом
const globe = new THREE.Group();
globe.position.y = 8.0;
fort.add(globe);
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), mHolo);
globe.add(sphere);
const equator = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: 0x59e0ff }));
equator.rotation.x = Math.PI / 2;
globe.add(equator);
const tilt = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.025, 6, 40), new THREE.MeshBasicMaterial({ color: 0xa6f0ff }));
tilt.rotation.x = Math.PI / 2.8;
globe.add(tilt);

// проектор под глобусом и свет
const projector = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.25, 12), M.darkSteel));
projector.position.y = 6.7;
fort.add(projector);
const holoLight = new THREE.PointLight(0x59e0ff, 1.4, 14);
holoLight.position.y = 8.0;
fort.add(holoLight);

// круговые светящиеся кольца вокруг купола — «связь с союзниками»
const rings = [];
for (let i = 0; i < 3; i++) {
  const r = new THREE.Mesh(
    new THREE.TorusGeometry(4.2 + i * 0.7, 0.04, 6, 60),
    new THREE.MeshBasicMaterial({ color: 0x59e0ff, transparent: true, opacity: 0.55 })
  );
  r.rotation.x = Math.PI / 2;
  r.position.y = 0.95 + i * 0.01;
  fort.add(r);
  rings.push(r);
}

// ---------- анимация ----------
updaters.push(t => {
  globe.rotation.y = t * 0.7;
  globe.rotation.x = Math.sin(t * 0.4) * 0.15;
  tilt.rotation.z = t * 0.9;
  holoLight.intensity = 1.2 + Math.sin(t * 3) * 0.25;

  for (let i = 0; i < towerBeacons.length; i++) {
    towerBeacons[i].visible = Math.sin(t * 2.6 + i * 1.3) > -0.1;
  }
  for (let i = 0; i < flags.length; i++) {
    flags[i].rotation.y = Math.sin(t * 2.4 + i) * 0.4;
  }
  for (let i = 0; i < rings.length; i++) {
    rings[i].material.opacity = 0.25 + (Math.sin(t * 2.2 - i * 0.9) * 0.5 + 0.5) * 0.45;
  }
  crest.position.y = 5.2 + Math.sin(t * 1.6) * 0.06;
});
