// Нефтяная качалка (станок-качалка): отдельный объект на бетонном основании.
// Оливково-зелёная с тёмно-серыми механизмами, жёлто-чёрными предупреждающими
// полосами, решётчатой вышкой, перилами, лестницей и устьем скважины.
import { THREE, scene, shadowed, updaters } from './core.js';

// ---------- материалы ----------
const olive = new THREE.MeshStandardMaterial({ color: 0x5e6a42, roughness: 0.75, metalness: 0.25 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x454e2e, roughness: 0.8, metalness: 0.2 });
const steelD = new THREE.MeshStandardMaterial({ color: 0x44484b, roughness: 0.55, metalness: 0.55 });
const steel = new THREE.MeshStandardMaterial({ color: 0x6d7378, roughness: 0.45, metalness: 0.6 });
const warn = new THREE.MeshStandardMaterial({ color: 0xd9a81c, roughness: 0.6, metalness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d2f, roughness: 0.7, metalness: 0.3 });
const conc = new THREE.MeshStandardMaterial({ color: 0xa9a192, roughness: 1 });
const grate = new THREE.MeshStandardMaterial({ color: 0x54585a, roughness: 0.8, metalness: 0.4 });
const rust = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.8, metalness: 0.3 });
const redMat = new THREE.MeshBasicMaterial({ color: 0xff3020 });
const greenMat = new THREE.MeshBasicMaterial({ color: 0x40e060 });

// ---------- геометрия привода ----------
const PIV_Y = 4.25;                 // ось балансира
const DECK_Y = 0.58;                // верх настила
const REAR_X = -2.4, REAR_Y = -0.25;
const CRANK_X = -2.4, CRANK_Y = 1.55, CRANK_R = 0.53;
const ARM_L0 = 2.45;
const HEAD_CX = 1.9, HEAD_CY = 0.3, HEAD_R = 1.25;
const A0 = 0.35, A1 = -1.35;        // дуга головки
const ROD_X = 2.575, ROD_ATTACH_Y = -0.752;
const ROD_RADIUS = Math.hypot(ROD_X, ROD_ATTACH_Y);
const AMP = 0.22;

const pumpjacks = [];

function makePumpjack() {
  const g = new THREE.Group();

  const B = (w, h, d, x, y, z, m, p = g) => {
    const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
    o.position.set(x, y, z); p.add(o); return o;
  };
  const C = (r, h, x, y, z, m, s = 12, p = g) => {
    const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m));
    o.position.set(x, y, z); p.add(o); return o;
  };
  // раскос между двумя точками
  const up = new THREE.Vector3(0, 1, 0);
  const strut = (a, b, r, m) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7), m));
    o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    o.quaternion.setFromUnitVectors(up, d.normalize());
    g.add(o);
    return o;
  };
  const railing = (x1, z1, x2, z2, y = DECK_Y) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(2, Math.round(len / 0.85));
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
      B(0.07, 0.56, 0.07, x, y + 0.28, z, warn);
    }
    for (const hy of [0.28, 0.54]) {
      const bar = B(0.05, 0.05, len, (x1 + x2) / 2, y + hy, (z1 + z2) / 2, warn);
      bar.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    }
  };

  // ---------- основание ----------
  B(4.9, 0.5, 3.2, -0.45, 0.25, 0, conc);
  B(4.96, 0.1, 3.26, -0.45, 0.53, 0, grate);
  // жёлто-чёрная полоса по краю бетона
  for (const z of [-1.63, 1.63]) {
    for (let i = -3; i <= 3; i++) B(0.6, 0.26, 0.05, -0.45 + i * 0.68, 0.14, z, i % 2 ? warn : dark);
  }
  for (const x of [-2.93, 2.03]) {
    for (let i = -2; i <= 2; i++) B(0.05, 0.26, 0.6, x, 0.14, i * 0.68, i % 2 ? warn : dark);
  }
  // перила вокруг настила
  railing(-2.85, -1.55, 1.95, -1.55);
  railing(-2.85, 1.55, 0.6, 1.55);
  railing(-2.85, -1.55, -2.85, 1.55);
  railing(1.95, -1.55, 1.95, 0.5);

  // лестница с площадки
  for (let i = 0; i < 4; i++) {
    B(0.9, 0.07, 0.32, 1.35, 0.5 - i * 0.14, 1.75 + i * 0.3, grate);
  }
  for (const sx of [-1, 1]) {
    const hr = B(0.06, 0.06, 1.5, 1.35 + sx * 0.45, 0.72, 2.2, warn);
    hr.rotation.x = -0.42;
    B(0.06, 0.5, 0.06, 1.35 + sx * 0.45, 0.4, 2.75, warn);
    B(0.06, 0.6, 0.06, 1.35 + sx * 0.45, 0.6, 1.8, warn);
  }

  // ---------- решётчатая вышка ----------
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => ({
    b: [0.78 * sx, DECK_Y, 0.98 * sz],
    t: [0.18 * sx, 4.18, 0.32 * sz]
  }));
  const pt = (l, u) => [
    l.b[0] + (l.t[0] - l.b[0]) * u,
    l.b[1] + (l.t[1] - l.b[1]) * u,
    l.b[2] + (l.t[2] - l.b[2]) * u
  ];
  for (const l of legs) strut(l.b, l.t, 0.08, olive);
  const levels = [[0.04, 0.36], [0.36, 0.68], [0.68, 0.97]];
  for (let i = 0; i < 4; i++) {
    const a = legs[i], b = legs[(i + 1) % 4];
    for (const [u0, u1] of levels) {
      strut(pt(a, u0), pt(b, u1), 0.035, oliveD);
      strut(pt(a, u1), pt(b, u0), 0.035, oliveD);
    }
    for (const u of [0.36, 0.68]) strut(pt(a, u), pt(b, u), 0.04, oliveD);
  }
  // лестница на вышку
  for (const dz of [-0.2, 0.2]) {
    const r = B(0.05, 3.1, 0.05, -0.95, DECK_Y + 1.55, dz, warn);
    r.rotation.z = -0.11;
  }
  for (let i = 0; i < 9; i++) B(0.06, 0.04, 0.44, -0.95 + i * 0.038, DECK_Y + 0.3 + i * 0.33, 0, warn);

  // верхняя площадка
  B(1.7, 0.07, 1.5, 0, 3.42, 0, grate);
  railing(-0.82, -0.72, 0.82, -0.72, 3.42);
  railing(-0.82, 0.72, 0.82, 0.72, 3.42);
  railing(-0.82, -0.72, -0.82, 0.72, 3.42);
  railing(0.82, -0.72, 0.82, 0.72, 3.42);
  B(0.9, 0.5, 1.1, 0, 4.0, 0, steelD);            // седло опоры
  C(0.19, 1.5, 0, PIV_Y, 0, steel, 12).rotation.x = Math.PI / 2;
  for (const z of [-0.6, 0.6]) C(0.3, 0.26, 0, PIV_Y, z, steelD, 14).rotation.x = Math.PI / 2;

  // ---------- балансир ----------
  const beam = new THREE.Group();
  beam.position.set(0, PIV_Y, 0);
  g.add(beam);
  B(5.2, 0.44, 0.52, -0.25, 0, 0, olive, beam);
  B(5.24, 0.1, 0.58, -0.25, 0.25, 0, oliveD, beam);
  B(5.24, 0.1, 0.58, -0.25, -0.25, 0, oliveD, beam);
  for (const x of [-1.6, -0.6, 0.9]) B(0.12, 0.5, 0.56, x, 0, 0, oliveD, beam);

  // головка: дуга из жёлто-тёмных полос
const SEG = 16;
  for (let i = 0; i < SEG; i++) {
    const th = A0 + (A1 - A0) * (i + 0.5) / SEG;
    const s = B(0.16, (A0 - A1) * HEAD_R / SEG + 0.03, 0.64,
      HEAD_CX + HEAD_R * Math.cos(th), HEAD_CY + HEAD_R * Math.sin(th), 0,
      (i % 4 < 2) ? warn : oliveD, beam);
    s.rotation.z = th;
  }
  for (const z of [-0.35, 0.35]) {
    const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(HEAD_R, 0.05, 6, 22, A0 - A1), dark));
    rim.position.set(HEAD_CX, HEAD_CY, z);
    rim.rotation.z = A1;
    beam.add(rim);
  }
  B(1.1, 0.46, 0.5, 1.45, 0.2, 0, olive, beam);    // шея головки

  // противовес на хвосте и ухо шатуна
  B(0.85, 0.7, 0.9, -1.95, -0.1, 0, steelD, beam);
  B(0.42, 0.34, 0.74, REAR_X, REAR_Y, 0, steel, beam);

  // ---------- кривошипы с полосатыми грузами ----------
  B(1.2, 1.0, 1.5, CRANK_X + 0.1, 1.05, 0, steelD);   // редуктор
  const crank = new THREE.Group();
  crank.position.set(CRANK_X, CRANK_Y, 0);
  g.add(crank);
  for (const z of [-0.85, 0.85]) {
    const disc = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16), steelD));
    disc.rotation.x = Math.PI / 2;
    disc.position.z = z;
    crank.add(disc);
    const drum = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.42, 18), dark));
    drum.rotation.x = Math.PI / 2;
    drum.position.set(-0.52, 0, z);
    crank.add(drum);
    for (const dz of [-0.14, 0.14]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.535, 0.1, 18), warn);
      band.rotation.x = Math.PI / 2;
      band.position.set(-0.52, 0, z + dz);
      crank.add(band);
    }
    const arm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.26, 0.18), steelD));
    arm.position.set(0.05, 0, z);
    crank.add(arm);
    const pin = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 10), steel));
    pin.rotation.x = Math.PI / 2;
    pin.position.set(CRANK_R, 0, z);
    crank.add(pin);
  }
  C(0.17, 2.0, CRANK_X, CRANK_Y, 0, steel, 12).rotation.x = Math.PI / 2;

  // шатуны (длина подгоняется каждый кадр)
  const arms = [];
  for (const z of [-0.85, 0.85]) {
    const a = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, ARM_L0, 9), steelD));
    a.userData = { z, L0: ARM_L0 };
    g.add(a);
    arms.push(a);
  }

  // ---------- двигатель и электрошкаф ----------
  B(0.95, 0.6, 0.62, -1.45, 0.9, -1.0, steelD);
  C(0.26, 0.12, -0.92, 0.95, -1.0, steel, 14).rotation.z = Math.PI / 2;
  B(0.1, 0.9, 0.5, -0.75, 1.05, -1.0, dark);        // кожух ремня
  B(0.55, 0.9, 0.34, 0.75, 1.05, -1.25, steel);     // шкаф
  B(0.4, 0.3, 0.03, 0.75, 1.25, -1.08, warn);
  B(0.12, 0.12, 0.02, 0.62, 1.25, -1.07, dark);
  const lamp1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), redMat);
  lamp1.position.set(0.88, 0.78, -1.07); g.add(lamp1);
  const lamp2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), greenMat);
  lamp2.position.set(0.68, 0.78, -1.07); g.add(lamp2);

  // ---------- устье скважины ----------
  B(1.15, 0.3, 1.15, ROD_X, 0.15, 0, conc);
  C(0.26, 0.45, ROD_X, 0.52, 0, steelD, 12);
  C(0.34, 0.09, ROD_X, 0.76, 0, steel, 12);
  C(0.2, 0.5, ROD_X, 1.03, 0, steelD, 12);
  C(0.3, 0.08, ROD_X, 1.3, 0, steel, 12);
  C(0.15, 0.3, ROD_X, 1.48, 0, steelD, 10);
  for (const [wx, wz, ry] of [[-0.42, 0, 0], [0, -0.42, Math.PI / 2]]) {
    const wheel = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14), rust));
    wheel.position.set(ROD_X + wx, 0.9, wz);
    wheel.rotation.y = ry;
    g.add(wheel);
    const sp = C(0.06, 0.3, ROD_X + wx * 0.5, 0.9, wz * 0.5, steel, 8);
    sp.rotation.z = Math.PI / 2;
    sp.rotation.y = ry;
  }
  // трубы от устья
  const p1 = C(0.1, 1.6, ROD_X, 0.42, -0.85, steel, 8); p1.rotation.x = Math.PI / 2;
  const p2 = C(0.1, 1.3, ROD_X - 0.6, 0.42, -1.6, steel, 8); p2.rotation.z = Math.PI / 2;
  for (const [fx, fz] of [[0, -0.4], [0, -1.3], [-1.1, -1.6]]) {
    C(0.14, 0.1, ROD_X + fx, 0.42, fz, steelD, 10).rotation.x = fz === -1.6 ? 0 : Math.PI / 2;
  }

  // ---------- шток и канаты ----------
  const rod = new THREE.Group();
  g.add(rod);
  C(0.065, 1.4, ROD_X, 2.0, 0, steel, 8, rod);
  B(0.26, 0.17, 0.66, ROD_X, 2.68, 0, steelD, rod);
  B(0.3, 0.1, 0.2, ROD_X, 2.5, 0, dark, rod);
  for (const z of [-0.26, 0.26]) C(0.035, 0.82, ROD_X, 3.17, z, dark, 6, rod);

  g.userData.anim = { beam, crank, rod, arms };
  return g;
}

for (const [x, z, ry] of [[-14, 20, 0], [14, 21, Math.PI], [-21, -2, Math.PI / 2]]) {
  const p = makePumpjack();
  p.position.set(x, 0, z);
  p.rotation.y = ry;
  p.userData.phase = Math.random() * 6.28;
  scene.add(p);
  pumpjacks.push(p);
}

// ---------- анимация ----------
function setLink(arm, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  arm.position.set((ax + bx) / 2, (ay + by) / 2, arm.userData.z);
  arm.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
  arm.scale.y = len / arm.userData.L0;
}

updaters.push(t => {
  for (const p of pumpjacks) {
    const a = p.userData.anim;
    const phi = t * 1.25 + p.userData.phase;
    const ang = Math.sin(phi) * AMP;

    a.beam.rotation.z = ang;
    a.crank.rotation.z = phi + Math.PI;

    const c = Math.cos(ang), s = Math.sin(ang);
    const rx = REAR_X * c - REAR_Y * s;
    const ry = REAR_X * s + REAR_Y * c + PIV_Y;
    const px = CRANK_X + CRANK_R * Math.cos(phi + Math.PI);
    const py = CRANK_Y + CRANK_R * Math.sin(phi + Math.PI);
    for (const arm of a.arms) setLink(arm, px, py, rx, ry);

    a.rod.position.y = ROD_RADIUS * s;
  }
});
