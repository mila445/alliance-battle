// Главный командный штаб: восьмигранное здание в три яруса со скошенной бронёй.
// Олива, светлый бетон, тёмный металл и жёлтая подсветка. На крыше вертолётная
// площадка, спутниковая тарелка и антенны. Без эмблем, флагов и надписей.
import { THREE, scene, camera, shadowed, updaters } from './core.js';

export const hq = new THREE.Group();
scene.add(hq);

// ---------- материалы ----------
const concL = new THREE.MeshStandardMaterial({ color: 0xcdcbc4, roughness: 0.9 });
const conc = new THREE.MeshStandardMaterial({ color: 0xa9a7a0, roughness: 0.95 });
const olive = new THREE.MeshStandardMaterial({ color: 0x6d8c35, roughness: 0.78, metalness: 0.15 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x536c27, roughness: 0.82, metalness: 0.15 });
const metal = new THREE.MeshStandardMaterial({ color: 0x4b525a, roughness: 0.55, metalness: 0.5 });
const metalD = new THREE.MeshStandardMaterial({ color: 0x2e3338, roughness: 0.6, metalness: 0.45 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x272b2f, roughness: 0.5, metalness: 0.6 });
const glassD = new THREE.MeshStandardMaterial({ color: 0x1b2328, roughness: 0.15, metalness: 0.7 });
const sand = new THREE.MeshStandardMaterial({ color: 0xc3b38a, roughness: 1 });
const glow = new THREE.MeshBasicMaterial({ color: 0xffc62e });
const redLamp = new THREE.MeshBasicMaterial({ color: 0xff3418 });

// ---------- помощники ----------
const AP = Math.cos(Math.PI / 8);          // апофема восьмигранника
const FA = k => k * Math.PI / 4;           // угол грани от +Z

const B = (w, h, d, x, y, z, m, p = hq) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const C = (r, h, x, y, z, m, s = 12, p = hq) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m));
  o.position.set(x, y, z); p.add(o); return o;
};
// восьмигранный ярус: низ rBot, верх rTop, основание в y
function oct(rBot, rTop, h, y, m) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, 8);
  g.rotateY(Math.PI / 8);
  g.translate(0, h / 2, 0);
  const o = shadowed(new THREE.Mesh(g, m));
  o.position.y = y;
  hq.add(o);
  return o;
}
// панель на грани k на радиусе r
function onFace(k, r, w, h, d, y, m, lift = 0) {
  const a = FA(k);
  const o = B(w, h, d, Math.sin(a) * r * AP, y, Math.cos(a) * r * AP, m);
  o.rotation.y = a;
  o.position.y += lift;
  return o;
}
// пояс подсветки вокруг яруса
function glowRing(r, y, m = glow, hh = 0.1, skip = []) {
  const s = 2 * r * Math.sin(Math.PI / 8) * 0.88;
  for (let k = 0; k < 8; k++) {
    if (skip.includes(k)) continue;
    onFace(k, r + 0.03, s, hh, 0.1, y, m);
  }
}
// перила по восьмиграннику
function octRailing(r, y, skip = []) {
  const s = 2 * r * Math.sin(Math.PI / 8) * 0.96;
  for (let k = 0; k < 8; k++) {
    if (skip.includes(k)) continue;
    const a = FA(k);
    const px = Math.sin(a) * r * AP, pz = Math.cos(a) * r * AP;
    for (const hy of [0.3, 0.56]) {
      const bar = B(s, 0.055, 0.055, px, y + hy, pz, railMat);
      bar.rotation.y = a;
    }
    for (let i = -1; i <= 1; i++) {
      const ox = Math.cos(a) * i * s * 0.34, oz = -Math.sin(a) * i * s * 0.34;
      B(0.07, 0.6, 0.07, px + ox, y + 0.3, pz + oz, railMat);
    }
  }
}
// фонарь на столбике
function lantern(x, y, z, h = 0.9) {
  C(0.07, h, x, y + h / 2, z, railMat, 6);
  B(0.34, 0.42, 0.34, x, y + h + 0.2, z, railMat);
  B(0.26, 0.3, 0.26, x, y + h + 0.2, z, glow);
  B(0.4, 0.08, 0.4, x, y + h + 0.44, z, railMat);
}
function louver(w, h, k, r, y) {
  const a = FA(k);
  const g = new THREE.Group();
  g.position.set(Math.sin(a) * r * AP, y, Math.cos(a) * r * AP);
  g.rotation.y = a;
  B(w, h, 0.1, 0, 0, 0, metalD, g);
  const n = Math.max(2, Math.round(h / 0.13));
  for (let i = 0; i < n; i++) B(w - 0.12, 0.05, 0.07, 0, -h / 2 + 0.08 + i * 0.13, 0.06, metal, g);
  hq.add(g);
}

// ---------- основание ----------
oct(5.0, 4.95, 0.34, 0, concL);
// бетонные упоры по краю
for (let k = 0; k < 8; k++) {
  if (k === 0) continue;
  const a = FA(k);
  for (const o of [-0.42, 0.42]) {
    const bx = Math.sin(a) * 4.72 * AP + Math.cos(a) * o * 1.6;
    const bz = Math.cos(a) * 4.72 * AP - Math.sin(a) * o * 1.6;
    const b = B(0.95, 0.62, 0.7, bx, 0.31, bz, concL);
    b.rotation.y = a;
  }
}

// ---------- ярус 1 ----------
const T1 = 2.05, Y1 = 0.34;
oct(4.7, 4.3, T1, Y1, olive);
for (let k = 1; k < 8; k += 2) onFace(k, 4.52, 1.5, T1 - 0.1, 0.22, Y1 + T1 / 2, concL);
for (let k = 0; k < 8; k += 2) {
  if (k === 0) continue;
  onFace(k, 4.5, 2.5, T1 - 0.6, 0.18, Y1 + T1 / 2 - 0.05, oliveD);
}
glowRing(4.35, Y1 + T1 - 0.26, glow, 0.13, [0]);
oct(4.78, 4.78, 0.26, Y1 + T1, metalD);        // карниз террасы
const DECK1 = Y1 + T1 + 0.26;
oct(4.72, 4.72, 0.1, DECK1 - 0.1, metal);
louver(0.9, 0.75, 6, 4.4, Y1 + 1.1);
louver(0.9, 0.75, 4, 4.4, Y1 + 1.1);

// вход с массивными воротами
const FR = 4.5 * AP;
B(2.9, 2.0, 0.3, 0, Y1 + 1.0, FR, metalD);
B(2.1, 1.7, 0.16, 0, Y1 + 0.85, FR + 0.12, metal);
for (let i = 0; i < 4; i++) B(2.1, 0.1, 0.05, 0, Y1 + 0.35 + i * 0.4, FR + 0.21, glow);
for (const sx of [-1, 1]) {
  B(0.42, 2.2, 0.42, sx * 1.75, Y1 + 1.1, FR + 0.05, concL);
  B(0.3, 0.42, 0.14, sx * 1.75, Y1 + 1.5, FR + 0.26, glow);
}
B(3.6, 0.3, 0.7, 0, Y1 + 2.15, FR + 0.1, metalD);
// пандус с жёлто-чёрной разметкой
B(2.9, 0.16, 2.2, 0, 0.12, FR + 1.25, conc);
for (const sx of [-1, 1]) B(0.3, 0.2, 2.2, sx * 1.3, 0.16, FR + 1.25, glow);
for (let i = 0; i < 4; i++) B(2.2, 0.03, 0.18, 0, 0.21, FR + 0.6 + i * 0.5, i % 2 ? glow : metalD);
for (const sx of [-1, 1]) lantern(sx * 1.75, 0.2, FR + 2.3, 0.7);

// ---------- терраса 1 ----------
octRailing(4.62, DECK1, [0]);
for (let k = 1; k < 8; k += 2) {
  const a = FA(k);
  lantern(Math.sin(a) * 4.3 * AP, DECK1, Math.cos(a) * 4.3 * AP);
}
// ящики на террасе
for (const [cx, cz, s] of [[-3.2, 1.4, 0.55], [-3.2, 2.0, 0.55], [-3.3, 1.7, 0.5]]) {
  const c = B(s, s, s, cx, DECK1 + s / 2, cz, oliveD);
  B(s + 0.03, 0.05, s + 0.03, cx, DECK1 + s - 0.02, cz, metalD);
  c.rotation.y = 0.3;
}

// наружная лестница слева
for (let i = 0; i < 7; i++) {
  B(1.3, 0.1, 0.42, -4.4, 0.45 + i * 0.3, 2.6 - i * 0.42, metal);
}
for (const dz of [-0.6, 0.6]) {
  const r = B(0.08, 2.5, 0.08, -4.4 + dz * 0.0, 1.5, 1.5 + dz, railMat);
  r.rotation.x = 0.62;
}
B(1.4, 0.12, 0.9, -4.4, DECK1 - 0.06, -0.2, metal);

// ---------- ярус 2 ----------
const T2 = 1.8, Y2 = DECK1;
oct(3.5, 3.2, T2, Y2, concL);
for (let k = 0; k < 8; k++) onFace(k, 3.36, 1.5, 0.62, 0.12, Y2 + 1.1, glassD);
for (let k = 1; k < 8; k += 2) onFace(k, 3.42, 1.0, T2 - 0.2, 0.16, Y2 + T2 / 2, olive);
glowRing(3.26, Y2 + T2 - 0.2, glow, 0.12);
oct(3.72, 3.72, 0.24, Y2 + T2, oliveD);
const DECK2 = Y2 + T2 + 0.24;
oct(3.66, 3.66, 0.1, DECK2 - 0.1, metal);
octRailing(3.56, DECK2);
for (let k = 0; k < 8; k += 2) {
  const a = FA(k);
  lantern(Math.sin(a) * 3.3 * AP, DECK2, Math.cos(a) * 3.3 * AP, 0.75);
}

// ---------- ярус 3 ----------
const T3 = 1.55, Y3 = DECK2;
oct(2.6, 2.4, T3, Y3, olive);
for (let k = 0; k < 8; k++) onFace(k, 2.5, 1.2, 0.6, 0.12, Y3 + 0.95, glassD);
for (let k = 1; k < 8; k += 2) onFace(k, 2.56, 0.8, T3 - 0.15, 0.14, Y3 + T3 / 2, concL);
glowRing(2.44, Y3 + T3 - 0.18, glow, 0.11);
oct(2.95, 2.95, 0.26, Y3 + T3, oliveD);
const ROOF = Y3 + T3 + 0.26;
oct(2.88, 2.88, 0.1, ROOF - 0.1, metalD);

// ---------- крыша: вертолётная площадка ----------
const pad = C(2.0, 0.06, 0, ROOF + 0.03, 0.2, metalD, 24);
const padRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.07, 6, 28), glow));
padRing.rotation.x = Math.PI / 2;
padRing.position.set(0, ROOF + 0.08, 0.2);
hq.add(padRing);
octRailing(2.8, ROOF, []);
for (let k = 1; k < 8; k += 2) {
  const a = FA(k);
  lantern(Math.sin(a) * 2.6 * AP, ROOF, Math.cos(a) * 2.6 * AP, 0.6);
}

// спутниковая тарелка
const dishBase = new THREE.Group();
dishBase.position.set(-1.35, ROOF, -1.0);
hq.add(dishBase);
B(1.1, 0.3, 1.1, 0, 0.15, 0, metalD, dishBase);
C(0.3, 0.5, 0, 0.5, 0, metal, 10, dishBase);
const dishYaw = new THREE.Group();
dishYaw.position.y = 0.78;
dishBase.add(dishYaw);
C(0.16, 0.3, 0, 0, 0, metalD, 10, dishYaw);
const dishTilt = new THREE.Group();
dishTilt.position.y = 0.3;
dishTilt.rotation.x = 0.72;
dishYaw.add(dishTilt);
const bowl = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(0.82, 20, 10, 0, Math.PI * 2, 0, 1.15),
  new THREE.MeshStandardMaterial({ color: 0xd4d2cb, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide })
));
bowl.rotation.x = Math.PI;
bowl.position.y = 0.7;
dishTilt.add(bowl);
C(0.045, 0.8, 0, 0.4, 0, metalD, 6, dishTilt);
const feed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), metalD);
feed.position.y = 0.82;
dishTilt.add(feed);
for (let i = 0; i < 3; i++) {
  const s = B(0.04, 0.04, 0.72, 0, 0.38, 0, metal, dishTilt);
  s.rotation.set(0.5, i * 2.1, 0);
}

// антенны с красными огнями
const beacons = [];
B(1.3, 0.3, 1.0, 0.8, ROOF + 0.15, -1.3, metalD);
for (const [mx, mz, mh, r] of [[0.45, -1.35, 2.5, 0.09], [1.05, -1.5, 1.9, 0.08], [1.25, -1.0, 1.4, 0.07]]) {
  C(r, mh, mx, ROOF + 0.3 + mh / 2, mz, metalD, 8);
  for (let i = 1; i <= 2; i++) C(r * 2, 0.07, mx, ROOF + 0.3 + mh * i / 3, mz, metal, 8);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), redLamp);
  b.position.set(mx, ROOF + 0.3 + mh + 0.08, mz);
  hq.add(b);
  beacons.push(b);
}

// малая восьмигранная надстройка
const hut = new THREE.CylinderGeometry(0.62, 0.68, 0.9, 8);
hut.rotateY(Math.PI / 8);
const hutMesh = shadowed(new THREE.Mesh(hut, olive));
hutMesh.position.set(1.75, ROOF + 0.45, 0.5);
hq.add(hutMesh);
C(0.74, 0.14, 1.75, ROOF + 0.95, 0.5, metalD, 8);
C(0.5, 0.1, 1.75, ROOF + 1.06, 0.5, metal, 8);
B(0.2, 0.3, 0.1, 1.75, ROOF + 0.5, 1.12, glow);

// малые мачты на террасе 2
for (const [mx, mz] of [[-3.0, -1.2]]) {
  B(0.8, 0.26, 0.8, mx, DECK2 + 0.13, mz, metalD);
  C(0.08, 2.0, mx, DECK2 + 1.26, mz, metalD, 8);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), redLamp);
  b.position.set(mx, DECK2 + 2.34, mz);
  hq.add(b);
  beacons.push(b);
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
  dishYaw.rotation.y = Math.sin(t * 0.4) * 0.9;
  for (let i = 0; i < beacons.length; i++) beacons[i].visible = Math.sin(t * 2.8 + i * 1.2) > 0.1;
  if (bounceT >= 0) {
    bounceT += 0.045;
    hq.position.y = Math.abs(Math.sin(bounceT * 7)) * 0.5 * Math.max(0, 1 - bounceT);
    if (bounceT >= 1) { bounceT = -1; hq.position.y = 0; }
  }
});
