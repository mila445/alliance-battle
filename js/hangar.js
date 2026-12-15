// Авиационный ангар: арочная крыша, металлические панели и балки, окна, вентиляция,
// широкие ворота, которые открываются перед вылетом. Внутри — ровный пол и свет.
// Самолёт собирается внутри, выкатывается через ворота и взлетает.
import { THREE, scene, M, shadowed, updaters } from './core.js';

// ---------- материалы ----------
const olive = new THREE.MeshStandardMaterial({ color: 0x5a6446, roughness: 0.8, metalness: 0.2 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x434c35, roughness: 0.85, metalness: 0.2 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x4d545a, roughness: 0.6, metalness: 0.45, side: THREE.DoubleSide });
const ribMat = new THREE.MeshStandardMaterial({ color: 0x343a3f, roughness: 0.6, metalness: 0.5 });
const steelD = new THREE.MeshStandardMaterial({ color: 0x3d4247, roughness: 0.6, metalness: 0.5 });
const steel = new THREE.MeshStandardMaterial({ color: 0x7b8187, roughness: 0.45, metalness: 0.6 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x8d8c85, roughness: 0.95 });
const warn = new THREE.MeshStandardMaterial({ color: 0xd9a81c, roughness: 0.6, metalness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x24282b, roughness: 0.8 });
const winMat = new THREE.MeshStandardMaterial({ color: 0x9ccde0, emissive: 0x2a5566, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.3 });
const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe6a8 });
const emblemA = new THREE.MeshStandardMaterial({ color: 0xd8d3c2, roughness: 0.8 });
const emblemB = new THREE.MeshStandardMaterial({ color: 0x8e9a5e, roughness: 0.8 });
const planeBody = new THREE.MeshStandardMaterial({ color: 0x6d7566, roughness: 0.55, metalness: 0.45 });
const planeBody2 = new THREE.MeshStandardMaterial({ color: 0x565d52, roughness: 0.6, metalness: 0.4 });
const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.1, metalness: 0.7 });
const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x33373a, roughness: 0.5, metalness: 0.7 });
const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.85 });
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd060 });

function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

// ---------- размеры ----------
const W = 8;            // полуширина ангара
const D = 5.6;          // полуглубина
const WALL_H = 2.5;     // высота боковых стен
const ARCH_K = 0.56;    // сплющенность арки

export const hangar = new THREE.Group();
hangar.position.set(24, 0, 12);
scene.add(hangar);

const B = (w, h, d, x, y, z, m, p = hangar) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const C = (r, h, x, y, z, m, s = 12, p = hangar) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m));
  o.position.set(x, y, z); p.add(o); return o;
};

// ---------- пол и фундамент ----------
B(W * 2 + 0.6, 0.3, D * 2 + 0.6, 0, 0.15, 0, steelD);
const floor = B(W * 2 - 0.4, 0.12, D * 2 - 0.4, 0, 0.32, 0, floorMat);
// разметка на полу
for (const x of [-3.2, 3.2]) B(0.14, 0.03, D * 2 - 1.6, x, 0.39, 0, warn);
B(5.0, 0.03, 0.14, 0, 0.39, -D + 1.2, warn);

// ---------- боковые стены с панелями и окнами ----------
for (const sx of [-1, 1]) {
  B(0.3, WALL_H, D * 2, sx * W, WALL_H / 2 + 0.3, 0, olive);
  for (let i = -3; i <= 3; i++) B(0.36, WALL_H - 0.3, 0.12, sx * W, WALL_H / 2 + 0.3, i * 1.5, oliveD);
  B(0.4, 0.25, D * 2, sx * W, WALL_H + 0.35, 0, oliveD);
  for (const z of [-3.4, -1.1, 1.2, 3.5]) B(0.14, 0.7, 1.3, sx * (W + 0.1), WALL_H - 0.2, z, winMat);
}

// ---------- арочная крыша ----------
const shell = shadowed(new THREE.Mesh(
  new THREE.CylinderGeometry(W, W, D * 2, 36, 1, true, Math.PI / 2, Math.PI), roofMat
));
shell.rotation.x = Math.PI / 2;
shell.scale.y = ARCH_K;
shell.position.y = WALL_H + 0.3;
hangar.add(shell);
// рёбра жёсткости
for (let i = -3; i <= 3; i++) {
  const rib = shadowed(new THREE.Mesh(new THREE.TorusGeometry(W + 0.06, 0.1, 6, 28, Math.PI), ribMat));
  rib.position.set(0, WALL_H + 0.3, i * (D * 2 / 7));
  rib.scale.y = ARCH_K;
  hangar.add(rib);
}
// световой фонарь по гребню
B(1.1, 0.12, D * 2 - 1.2, 0, WALL_H + 0.3 + W * ARCH_K - 0.05, 0, winMat);
// вентиляция на крыше
const fans = [];
for (const z of [-3.2, 0, 3.2]) {
  const y = WALL_H + 0.3 + W * ARCH_K;
  B(1.5, 0.5, 1.5, 0.9, y - 0.1, z, steelD);
  C(0.62, 0.12, 0.9, y + 0.2, z, ribMat, 14);
  const blades = new THREE.Group();
  blades.position.set(0.9, y + 0.3, z);
  B(1.05, 0.05, 0.16, 0, 0, 0, steel, blades);
  B(0.16, 0.05, 1.05, 0, 0, 0, steel, blades);
  hangar.add(blades);
  fans.push(blades);
}

// ---------- задняя стена ----------
const backArch = shadowed(new THREE.Mesh(new THREE.CircleGeometry(W, 36, 0, Math.PI), olive));
backArch.scale.y = ARCH_K;
backArch.position.set(0, WALL_H + 0.3, -D);
hangar.add(backArch);
B(W * 2, WALL_H + 0.3, 0.25, 0, (WALL_H + 0.3) / 2, -D, olive);
for (let i = -4; i <= 4; i++) B(0.14, WALL_H, 0.3, i * 1.7, WALL_H / 2 + 0.3, -D - 0.05, oliveD);
B(1.6, 2.0, 0.2, -5.6, 1.3, -D - 0.08, oliveD);     // служебная дверь
B(1.1, 1.7, 0.1, -5.6, 1.15, -D - 0.16, dark);

// внутренние балки и свет
for (const z of [-3.2, 0, 3.2]) {
  B(W * 2 - 1.2, 0.18, 0.18, 0, WALL_H + 1.5, z, ribMat);
  for (const x of [-3.6, 0, 3.6]) B(1.5, 0.12, 0.35, x, WALL_H + 1.35, z, lampMat);
}

// ---------- ворота ----------
const gateFrame = new THREE.Group();
hangar.add(gateFrame);
const frameRing = shadowed(new THREE.Mesh(new THREE.TorusGeometry(W + 0.12, 0.22, 8, 30, Math.PI), warn));
frameRing.position.set(0, WALL_H + 0.3, D);
frameRing.scale.y = ARCH_K;
gateFrame.add(frameRing);
for (const sx of [-1, 1]) B(0.3, WALL_H + 0.3, 0.3, sx * W, (WALL_H + 0.3) / 2, D, warn, gateFrame);
B(W * 2, 0.22, 0.4, 0, 0.42, D, warn, gateFrame);

const gates = [];
for (const side of [-1, 1]) {
  const pivot = new THREE.Group();
  pivot.position.set(side * (W - 0.1), 0.35, D - 0.15);
  hangar.add(pivot);
  const leafGeo = new THREE.CircleGeometry(W - 0.15, 24,
    side < 0 ? Math.PI / 2 : 0, Math.PI / 2);
  const leaf = shadowed(new THREE.Mesh(leafGeo, oliveD));
  leaf.scale.y = ARCH_K;
  leaf.position.x = -side * (W - 0.1);
  leaf.position.y = WALL_H - 0.05;
  pivot.add(leaf);
  // рёбра на створке
  for (let i = 1; i <= 4; i++) {
    const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, WALL_H * 1.6, 0.12), olive));
    r.position.set(-side * (W - 0.1) + side * i * 1.5, WALL_H * 0.75, 0.12);
    pivot.add(r);
  }
  const edge = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.24, WALL_H * 1.5, 0.24), warn));
  edge.position.set(0, WALL_H * 0.7, 0.12);
  pivot.add(edge);
  gates.push({ pivot, side });
}

// ---------- эмблема и освещение снаружи ----------
function emblem(x, y, z, r, parent) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const c1 = new THREE.Mesh(new THREE.CircleGeometry(r, 20), emblemA);
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.66, 20), emblemB);
  c2.position.z = 0.02; g.add(c2);
  const c3 = new THREE.Mesh(new THREE.CircleGeometry(r * 0.3, 20), emblemA);
  c3.position.z = 0.04; g.add(c3);
  for (let i = 0; i < 2; i++) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 0.16, 0.02), emblemA);
    wing.position.set((i ? 1 : -1) * r * 1.05, 0, 0.03);
    wing.rotation.z = (i ? -1 : 1) * 0.16;
    g.add(wing);
  }
  return g;
}
emblem(0, WALL_H + 2.1, -D - 0.2, 1.1, hangar).rotation.y = Math.PI;
for (const sx of [-1, 1]) {
  const e = emblem(sx * (W + 0.17), WALL_H - 0.1, -2.4, 0.8, hangar);
  e.rotation.y = sx * Math.PI / 2;
}
// прожекторы по углам
for (const sx of [-1, 1]) {
  for (const sz of [-1, 1]) {
    C(0.12, 3.2, sx * (W + 0.6), 1.9, sz * (D - 0.4), steelD, 8);
    B(0.6, 0.4, 0.4, sx * (W + 0.6), 3.6, sz * (D - 0.4), steelD);
    B(0.1, 0.3, 0.3, sx * (W + 0.3), 3.6, sz * (D - 0.4), lampMat);
  }
}
// сигнальные огни по краю ворот
const beacons = [];
for (const sx of [-1, 1]) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b20 }));
  b.position.set(sx * W, WALL_H + 0.6, D + 0.1);
  hangar.add(b);
  beacons.push(b);
}

// ---------- взлётная полоса ----------
const runway = shadowed(new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0x2f3337, roughness: 0.95 })));
runway.position.set(0, 0.06, D + 10);
hangar.add(runway);
for (let z = D + 1.5; z < D + 19; z += 2.2) {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 1.0), new THREE.MeshBasicMaterial({ color: 0xe8e4d0 }));
  dash.position.set(0, 0.13, z);
  hangar.add(dash);
}
for (const sx of [-1, 1]) {
  for (let z = D + 2; z < D + 19; z += 4) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), lampMat);
    l.position.set(sx * 3.7, 0.18, z);
    hangar.add(l);
  }
}

// ---------- внутри: стапель и мелочи ----------
for (const z of [-2.6, 0.4, 2.8]) B(2.2, 0.75, 0.4, 0, 0.72, z, warn);
for (const [cx, cz] of [[-6.2, -3.6], [-6.2, -2.7], [6.2, 2.8]]) {
  B(0.9, 0.9, 0.9, cx, 0.85, cz, oliveD);
}
B(1.2, 1.5, 0.6, 6.3, 1.15, -3.4, steel);

// ==========================================================
// САМОЛЁТ
// ==========================================================
const plane = new THREE.Group();
hangar.add(plane);
const planeParts = [];
function part(mesh, from, to) {
  mesh.userData.from = new THREE.Vector3(...from);
  mesh.userData.to = new THREE.Vector3(...to);
  mesh.position.copy(mesh.userData.from);
  plane.add(mesh);
  planeParts.push(mesh);
  return mesh;
}
const P = (geo, mat) => shadowed(new THREE.Mesh(geo, mat));

// фюзеляж
const fus = P(new THREE.CylinderGeometry(0.44, 0.52, 5.4, 14), planeBody);
fus.rotation.x = Math.PI / 2;
part(fus, [0, 5.5, 0], [0, 1.65, 0]);
// нос
const nose = P(new THREE.ConeGeometry(0.44, 1.9, 14), planeBody);
nose.rotation.x = Math.PI / 2;
part(nose, [0, 1.65, 9], [0, 1.65, 3.6]);
// фонарь кабины
const canopy = P(new THREE.SphereGeometry(0.42, 14, 10), canopyMat);
canopy.scale.set(1, 0.75, 2.3);
part(canopy, [0, 6.5, 1.4], [0, 2.02, 1.5]);
// крылья (стреловидные)
const wingShape = new THREE.Shape();
wingShape.moveTo(0, 1.25);
wingShape.lineTo(4.4, -0.55);
wingShape.lineTo(4.4, -1.15);
wingShape.lineTo(0, -1.5);
wingShape.lineTo(0, 1.25);
const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.13, bevelEnabled: false });
wingGeo.rotateX(-Math.PI / 2);
for (const sx of [-1, 1]) {
  const w = P(wingGeo, planeBody2);
  w.scale.x = sx;
  part(w, [sx * 8, 1.6, -0.4], [sx * 0.45, 1.6, -0.4]);
}
// двигатели с соплами
const nozzles = [];
for (const sx of [-1, 1]) {
  const e = P(new THREE.CylinderGeometry(0.3, 0.26, 1.6, 12), nozzleMat);
  e.rotation.x = Math.PI / 2;
  part(e, [sx * 5, 5, -1.2], [sx * 0.42, 1.55, -2.4]);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.3, 10), flameMat);
  fl.rotation.x = -Math.PI / 2;
  fl.position.set(sx * 0.42, 1.55, -3.9);
  fl.visible = false;
  plane.add(fl);
  nozzles.push(fl);
}
// два киля
const finShape = new THREE.Shape();
finShape.moveTo(0, 0);
finShape.lineTo(1.0, 0);
finShape.lineTo(1.35, -1.2);
finShape.lineTo(0.55, -1.2);
finShape.lineTo(0, 0);
const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.1, bevelEnabled: false });
for (const sx of [-1, 1]) {
  const f = P(finGeo, planeBody2);
  f.rotation.y = Math.PI / 2;
  f.rotation.z = sx * 0.28;
  part(f, [sx * 3, 6.5, -2.4], [sx * 0.55, 2.9, -1.4]);
}
// стабилизаторы
for (const sx of [-1, 1]) {
  const s = P(new THREE.BoxGeometry(1.5, 0.09, 0.8), planeBody2);
  s.rotation.y = sx * 0.18;
  part(s, [sx * 6, 3.6, -3.6], [sx * 1.0, 1.72, -2.3]);
}
// эмблемы на крыльях
for (const sx of [-1, 1]) {
  const e = emblem(sx * 2.0, 1.69, -0.5, 0.34, plane);
  e.rotation.x = -Math.PI / 2;
}

// искры сварки
const sparks = [];
for (let i = 0; i < 20; i++) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), sparkMat);
  s.visible = false;
  hangar.add(s);
  sparks.push({ mesh: s, life: 0, vx: 0, vy: 0, vz: 0 });
}
function burst(x, y, z) {
  for (const sp of sparks) {
    if (sp.life > 0) continue;
    sp.life = 0.5 + Math.random() * 0.4;
    sp.mesh.position.set(x, y, z);
    sp.vx = (Math.random() - 0.5) * 3;
    sp.vy = 1.5 + Math.random() * 2.5;
    sp.vz = (Math.random() - 0.5) * 3;
    sp.mesh.visible = true;
    return;
  }
}

// ---------- анимация ----------
const ASSEMBLE = 10, TAKEOFF = 7, TOTAL = ASSEMBLE + TAKEOFF;
let phase = 0, lastT = 0;

updaters.push(t => {
  const dt = Math.min(0.05, t - lastT || 0.016);
  lastT = t;
  phase = (phase + dt) % TOTAL;

  for (const f of fans) f.rotation.y = t * 4;
  for (const b of beacons) b.visible = Math.sin(t * 3) > 0.1;

  for (const sp of sparks) {
    if (sp.life <= 0) { sp.mesh.visible = false; continue; }
    sp.life -= dt;
    sp.vy -= 6 * dt;
    sp.mesh.position.x += sp.vx * dt;
    sp.mesh.position.y += sp.vy * dt;
    sp.mesh.position.z += sp.vz * dt;
    if (sp.mesh.position.y < 0.4) sp.life = 0;
  }

  // ворота: открываются перед вылетом, закрываются после
  let open;
  if (phase < ASSEMBLE - 2) open = 0;
  else if (phase < ASSEMBLE) open = (phase - (ASSEMBLE - 2)) / 2;
  else if (phase < TOTAL - 1.5) open = 1;
  else open = Math.max(0, 1 - (phase - (TOTAL - 1.5)) / 1.5);
  const oa = ease(Math.min(1, Math.max(0, open))) * 1.85;
  for (const g of gates) g.pivot.rotation.y = -g.side * oa;

  if (phase < ASSEMBLE) {
    const k = phase / ASSEMBLE;
    plane.position.set(0, 0, 0);
    plane.rotation.set(0, 0, 0);
    for (const fl of nozzles) fl.visible = false;
    planeParts.forEach((m, i) => {
      const start = i * 0.085, end = start + 0.2;
      const p = ease(Math.max(0, Math.min(1, (k - start) / (end - start))));
      m.visible = k >= start;
      m.position.lerpVectors(m.userData.from, m.userData.to, p);
      if (p > 0.92 && p < 1 && Math.random() < 0.4) {
        burst(m.userData.to.x, m.userData.to.y, m.userData.to.z);
      }
    });
  } else {
    const k = (phase - ASSEMBLE) / TAKEOFF;
    planeParts.forEach(m => { m.visible = true; m.position.copy(m.userData.to); });
    const roll = ease(Math.min(1, k * 1.5));
    plane.position.z = roll * 24;
    const lift = Math.max(0, k - 0.5) / 0.5;
    plane.position.y = ease(lift) * 9;
    plane.rotation.x = -ease(lift) * 0.38;
    const sc = 0.6 + Math.random() * 0.8;
    for (const fl of nozzles) {
      fl.visible = k > 0.05;
      fl.scale.set(1, sc, 1);
      fl.material.opacity = 0.5 + Math.random() * 0.4;
    }
  }
});
