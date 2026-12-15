// Ресурсы базы: топливные качалки с резервуарами и полевые кухни (еда).
import { THREE, scene, M, shadowed, updaters } from './core.js';

// ========== ТОПЛИВНЫЕ КАЧАЛКИ ==========
// Чёрный станок-качалка: А-образная стойка, балансир с круглой головкой,
// канаты на шток, вращающиеся кривошипы с грузами и резервуары со стеклом.
const blk = new THREE.MeshStandardMaterial({ color: 0x191c20, metalness: 0.55, roughness: 0.45 });
const blk2 = new THREE.MeshStandardMaterial({ color: 0x272b30, metalness: 0.5, roughness: 0.5 });
const steelG = new THREE.MeshStandardMaterial({ color: 0x5a6066, metalness: 0.6, roughness: 0.4 });
const warn = new THREE.MeshStandardMaterial({ color: 0xd4a01c, metalness: 0.3, roughness: 0.6 });
const padMat = new THREE.MeshStandardMaterial({ color: 0x5a554e, roughness: 1 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1 });
const fuelMat = new THREE.MeshStandardMaterial({ color: 0x8a5513, roughness: 0.25, metalness: 0.25 });

// точка крепления шатуна на балансире и геометрия привода
const PIV_Y = 4.25;          // высота опоры балансира
const REAR_X = -2.9, REAR_Y = -0.25;
const CRANK_X = -2.9, CRANK_Y = 1.25;
const CRANK_R = 0.64;        // радиус пальца кривошипа
const AMP = 0.22;            // размах балансира
const HEAD_X = 2.3, HEAD_R = 0.8;
const ROD_X = 2.98;          // устье скважины
const ARM_L0 = 2.75;

const pumpjacks = [];

function pumpjack() {
  const g = new THREE.Group();
  const B = (w, h, d, x, y, z, m, p = g) => {
    const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
    o.position.set(x, y, z); p.add(o); return o;
  };
  const C = (rt, rb, h, x, y, z, m, s = 12, p = g) => {
    const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m));
    o.position.set(x, y, z); p.add(o); return o;
  };

  // ---------- бетонная площадка ----------
  B(6.5, 0.4, 3.4, 0, 0.2, 0, padMat);
  for (const z of [-1.62, 1.62]) {
    for (let i = -2; i <= 2; i++) B(0.7, 0.05, 0.14, i * 1.15, 0.42, z, i % 2 ? warn : blk);
  }

  // ---------- А-образная стойка ----------
  for (const z of [-0.8, 0.8]) {
    B(0.2, 3.9, 0.2, -0.52, 2.35, z, blk).rotation.z = -0.27;
    B(0.2, 3.9, 0.2, 0.52, 2.35, z, blk).rotation.z = 0.27;
    B(1.25, 0.12, 0.12, 0, 2.5, z, blk2);
    B(0.75, 0.1, 0.1, -0.3, 3.4, z, blk2);
    B(0.75, 0.1, 0.1, 0.3, 3.4, z, blk2);
  }
  for (const s of [-1, 1]) B(0.1, 0.1, 1.75, s * 0.78, 1.6, 0, blk2);
  B(0.9, 0.45, 2.1, 0, 4.05, 0, blk2);   // седло
  C(0.22, 0.22, 2.2, 0, PIV_Y, 0, steelG, 12).rotation.x = Math.PI / 2;

  // ---------- балансир ----------
  const beam = new THREE.Group();
  beam.position.set(0, PIV_Y, 0);
  g.add(beam);
  B(5.9, 0.44, 0.5, -0.1, 0, 0, blk, beam);
  B(5.9, 0.08, 0.56, -0.1, 0.24, 0, blk2, beam);
  for (const s of [-1, 1]) B(0.1, 0.3, 0.6, s * 1.5, -0.05, 0, blk2, beam);

  // круглая головка (полудиск, выпуклостью вперёд)
  const head = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(HEAD_R, HEAD_R, 0.5, 24, 1, false, 0, Math.PI), blk
  ));
  head.rotation.x = Math.PI / 2;
  head.position.set(HEAD_X, -0.1, 0);
  beam.add(head);
  const headRim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(HEAD_R, 0.055, 8, 24, Math.PI), blk2));
  headRim.position.set(HEAD_X, -0.1, 0.26);
  headRim.rotation.z = -Math.PI / 2;
  beam.add(headRim);
  const headRim2 = headRim.clone();
  headRim2.position.z = -0.26;
  beam.add(headRim2);
  B(0.9, 0.5, 0.46, HEAD_X - 0.55, -0.05, 0, blk, beam);   // шея

  // противовес на хвосте
  B(1.0, 0.85, 0.95, -2.25, -0.15, 0, blk2, beam);
  B(1.06, 0.12, 1.0, -2.25, 0.3, 0, warn, beam);
  B(0.4, 0.34, 0.7, REAR_X, REAR_Y, 0, steelG, beam);      // ухо шатуна

  // ---------- кривошипы с грузами ----------
  const crank = new THREE.Group();
  crank.position.set(CRANK_X, CRANK_Y, 0);
  g.add(crank);
  for (const z of [-0.78, 0.78]) {
    const disc = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.16, 20), blk));
    disc.rotation.x = Math.PI / 2;
    disc.position.z = z;
    crank.add(disc);
    const wt = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.5, 0.3), blk2));
    wt.position.set(-0.42, 0, z);
    crank.add(wt);
    const pin = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10), steelG));
    pin.rotation.x = Math.PI / 2;
    pin.position.set(CRANK_R, 0, z);
    crank.add(pin);
  }
  C(0.2, 0.2, 1.9, CRANK_X, CRANK_Y, 0, steelG, 12).rotation.x = Math.PI / 2;

  // шатуны (длина подгоняется каждый кадр)
  const arms = [];
  for (const z of [-0.78, 0.78]) {
    const arm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, ARM_L0, 10), blk2));
    arm.userData = { z, L0: ARM_L0 };
    g.add(arm);
    arms.push(arm);
  }

  // ---------- двигатель ----------
  B(1.3, 0.8, 0.9, -1.75, 0.85, -1.15, blk2);
  B(1.36, 0.1, 0.94, -1.75, 1.3, -1.15, warn);
  C(0.3, 0.3, 0.14, -1.1, 0.95, -1.15, steelG, 14).rotation.z = Math.PI / 2;
  B(0.5, 1.0, 0.1, -0.75, 1.0, -1.15, blk);   // кожух ремня

  // ---------- устье скважины ----------
  C(0.42, 0.5, 0.5, ROD_X, 0.65, 0, blk);
  C(0.3, 0.3, 0.5, ROD_X, 1.1, 0, blk2);
  C(0.36, 0.36, 0.12, ROD_X, 1.38, 0, steelG, 12);
  const valve = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 12), warn));
  valve.position.set(ROD_X - 0.45, 0.95, 0);
  valve.rotation.y = Math.PI / 2;
  g.add(valve);
  C(0.09, 0.09, 0.45, ROD_X - 0.25, 0.95, 0, steelG, 8).rotation.z = Math.PI / 2;

  // ---------- шток и канаты ----------
  const rod = new THREE.Group();
  g.add(rod);
  C(0.07, 0.07, 1.5, ROD_X, 1.9, 0, steelG, 8, rod);       // полированный шток
  B(0.26, 0.18, 0.72, ROD_X, 2.62, 0, blk2, rod);          // траверса
  for (const z of [-0.24, 0.24]) {
    C(0.035, 0.035, 1.3, ROD_X, 3.32, z, blk2, 6, rod);     // канаты
  }

  // ---------- резервуары со смотровым стеклом ----------
  function tankUnit(x, z, r, h) {
    C(r, r, h, x, 0.4 + h / 2, z, blk2, 16);
    C(r * 1.08, r * 1.08, 0.1, x, 0.4 + h, z, blk, 16);
    C(r * 1.08, r * 1.08, 0.09, x, 0.46, z, blk, 16);
    C(r * 1.02, r * 1.02, 0.07, x, 0.4 + h * 0.55, z, blk, 16);
    C(0.075, 0.075, h * 0.8, x + r * 0.97, 0.4 + h * 0.5, z, glassMat, 8);
    C(0.05, 0.05, h * 0.64, x + r * 0.97, 0.4 + h * 0.42, z, fuelMat, 8);
    C(0.07, 0.07, 0.3, x, 0.4 + h + 0.2, z, steelG, 8);
  }
  tankUnit(1.15, 1.2, 0.42, 1.5);
  tankUnit(2.1, 1.2, 0.42, 1.5);
  tankUnit(1.6, -1.2, 0.42, 1.5);
  // трубы от устья к резервуарам
  C(0.08, 0.08, 1.9, 2.05, 0.62, 1.2, steelG, 8).rotation.z = Math.PI / 2;
  C(0.08, 0.08, 1.5, 2.3, 0.62, -1.2, steelG, 8).rotation.z = Math.PI / 2;
  C(0.08, 0.08, 1.25, ROD_X, 0.62, 0.6, steelG, 8).rotation.x = Math.PI / 2;

  // бочки
  for (const [bx, bz] of [[-2.4, 1.3], [-1.75, 1.35]]) {
    C(0.34, 0.34, 0.85, bx, 0.82, bz, blk2, 12);
    C(0.35, 0.35, 0.1, bx, 0.95, bz, warn, 12);
  }

  g.userData.anim = { beam, crank, rod, arms };
  return g;
}

for (const [x, z, ry] of [[-14, 20, 0], [14, 21, Math.PI], [-21, -2, Math.PI / 2]]) {
  const p = pumpjack();
  p.position.set(x, 0, z);
  p.rotation.y = ry;
  p.userData.phase = Math.random() * 6.28;
  scene.add(p);
  pumpjacks.push(p);
}

// ========== БОЛЬШОЙ РЕЗЕРВУАР ==========
const tank = new THREE.Group();
const tankBody = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.4, 20), blk2));
tankBody.position.y = 1.9; tank.add(tankBody);
const tankTop = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.45, 0.5, 20), blk));
tankTop.position.y = 3.85; tank.add(tankTop);
for (const y of [1.0, 2.8]) {
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.22, 20), blk);
  band.position.y = y; tank.add(band);
}
const tankStripe = new THREE.Mesh(new THREE.CylinderGeometry(2.46, 2.46, 0.3, 20), warn);
tankStripe.position.y = 3.5; tank.add(tankStripe);
// смотровое стекло: резервуар полный
const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.9, 10), glassMat);
gauge.position.set(2.42, 1.85, 0); tank.add(gauge);
const gaugeFuel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.55, 10), fuelMat);
gaugeFuel.position.set(2.42, 1.68, 0); tank.add(gaugeFuel);
for (const y of [0.5, 1.85, 3.2]) {
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), steelG);
  clip.position.set(2.42, y, 0); tank.add(clip);
}
const tankLadder = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 0.1), warn));
tankLadder.position.set(0, 2.0, 2.45); tank.add(tankLadder);
const tankPipe = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5, 8), steelG));
tankPipe.rotation.z = Math.PI / 2; tankPipe.position.set(-3.5, 0.45, 0); tank.add(tankPipe);
tank.position.set(0, 0, 22);
scene.add(tank);

// ========== ПОЛЕВЫЕ КУХНИ ==========
const kitchenSmokes = [];
function fieldKitchen() {
  const g = new THREE.Group();

  const bed = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 2.2), M.olive));
  bed.position.y = 1.0; g.add(bed);

  for (const z of [-1.2, 1.2]) {
    const wheel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 14), M.burnt));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-0.4, 0.6, z);
    g.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 8), M.steel);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(-0.4, 0.6, z);
    g.add(hub);
  }

  const hitch = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), M.darkSteel));
  hitch.position.set(2.9, 0.95, 0); g.add(hitch);
  const jack = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), M.darkSteel));
  jack.position.set(3.6, 0.55, 0); g.add(jack);

  const kettle = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 1.5, 16), M.pot));
  kettle.position.set(0.4, 1.95, 0); g.add(kettle);
  const lid = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.95, 0.15, 16), M.darkSteel));
  lid.position.set(0.4, 2.77, 0); g.add(lid);
  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), M.darkSteel);
  lidKnob.position.set(0.4, 2.92, 0); g.add(lidKnob);

  const chimney = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.4, 8), M.darkSteel));
  chimney.position.set(-1.4, 2.4, 0.4); g.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.2, 8), M.darkSteel);
  chimneyCap.position.set(-1.4, 3.65, 0.4); g.add(chimneyCap);

  const firebox = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.4), M.darkSteel));
  firebox.position.set(-1.3, 1.7, 0); g.add(firebox);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.7), new THREE.MeshBasicMaterial({ color: 0xff7a20 }));
  glow.position.set(-1.88, 1.55, 0); g.add(glow);
  g.userData.glow = glow;

  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xbbbbbb, transparent: true, opacity: 0.45 })
    );
    s.userData.t = i / 6;
    g.add(s);
    puffs.push(s);
  }
  kitchenSmokes.push({ group: g, puffs });

  for (const [px, pz] of [[-2.2, -1.3], [2.0, -1.3], [-2.2, 1.3], [2.0, 1.3]]) {
    const post = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 6), M.wood));
    post.position.set(px, 1.65, pz);
    g.add(post);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 3.2), M.canvas);
  awning.position.set(-0.1, 3.35, 0);
  awning.rotation.z = 0.05;
  awning.castShadow = true;
  g.add(awning);

  const table = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.9), M.wood));
  table.position.set(0.2, 0.95, 3.0); g.add(table);
  for (const tx of [-0.9, 1.3]) {
    for (const tz of [2.7, 3.3]) {
      const leg = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), M.wood));
      leg.position.set(tx, 0.5, tz);
      g.add(leg);
    }
  }
  for (const bz of [2.2, 3.8]) {
    const bench = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.35), M.wood));
    bench.position.set(0.2, 0.55, bz);
    g.add(bench);
  }
  for (const bx of [-0.6, 0.2, 1.0]) {
    const bowl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.1, 10), M.pot));
    bowl.position.set(bx, 1.05, 3.0);
    g.add(bowl);
  }

  const crateMat = new THREE.MeshStandardMaterial({ color: 0x8a6a3c, roughness: 0.9 });
  for (const [cx, cy, cz, cs] of [[3.4, 0.4, -1.4, 0.8], [3.4, 0.4, -0.5, 0.8], [3.4, 1.2, -1.0, 0.7]]) {
    const c = shadowed(new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), crateMat));
    c.position.set(cx, cy, cz);
    g.add(c);
  }
  const sack = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), new THREE.MeshStandardMaterial({ color: 0xbfae86, roughness: 1 })));
  sack.scale.set(1, 0.8, 1);
  sack.position.set(-2.7, 0.35, 2.4);
  g.add(sack);

  return g;
}

for (const [x, z, ry] of [[20, 4, -Math.PI / 2], [20, -8, -Math.PI / 2], [-21, 10, Math.PI / 2]]) {
  const k = fieldKitchen();
  k.position.set(x, 0, z);
  k.rotation.y = ry;
  scene.add(k);
}

// ========== АНИМАЦИЯ ==========
// Ставит шатун между двумя точками в плоскости XY.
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

    // хвост балансира и палец кривошипа
    const c = Math.cos(ang), s = Math.sin(ang);
    const rx = REAR_X * c - REAR_Y * s;
    const ry = REAR_X * s + REAR_Y * c + PIV_Y;
    const px = CRANK_X + CRANK_R * Math.cos(phi + Math.PI);
    const py = CRANK_Y + CRANK_R * Math.sin(phi + Math.PI);
    for (const arm of a.arms) setLink(arm, px, py, rx, ry);

    // шток ходит вслед за головкой
    a.rod.position.y = (HEAD_X + HEAD_R * 0.85) * s;
  }

  for (const ks of kitchenSmokes) {
    for (const sp of ks.puffs) {
      sp.userData.t = (sp.userData.t + 0.005) % 1;
      const k = sp.userData.t;
      sp.position.set(-1.4 + Math.sin(k * 7 + sp.id) * 0.25 + k * 0.8, 3.8 + k * 3.2, 0.4 + Math.cos(k * 6 + sp.id) * 0.2);
      const sc = 0.5 + k * 1.6;
      sp.scale.set(sc, sc, sc);
      sp.material.opacity = 0.45 * (1 - k);
    }
    ks.group.userData.glow.material.color.setHex(Math.sin(t * 9 + ks.group.id) > 0 ? 0xff7a20 : 0xffa040);
  }
});
