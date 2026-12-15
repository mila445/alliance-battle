// Ресурсы базы: топливный резервуар и полевые кухни (еда).
// Сами качалки живут в js/pumpjack.js.
import { THREE, scene, M, shadowed, updaters } from './core.js';

// ========== ТОПЛИВНЫЙ РЕЗЕРВУАР ==========
// Горизонтальная цистерна на ножках: стеклянные участки между оливковыми бандажами,
// внутри видно топливо с ровной поверхностью, сверху люк со штурвалом, снизу трубы с вентилями.
const olive = new THREE.MeshStandardMaterial({ color: 0x6a7548, roughness: 0.8, metalness: 0.2 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x545e39, roughness: 0.85, metalness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x41464b, roughness: 0.6, metalness: 0.55 });
const darkD = new THREE.MeshStandardMaterial({ color: 0x2f3337, roughness: 0.65, metalness: 0.5 });
const steelG = new THREE.MeshStandardMaterial({ color: 0x7e858b, roughness: 0.45, metalness: 0.6 });
const warn = new THREE.MeshStandardMaterial({ color: 0xe0b225, roughness: 0.6, metalness: 0.2 });
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xdce9ee, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide
});
const fuelMat = new THREE.MeshStandardMaterial({ color: 0xc8982a, roughness: 0.3, metalness: 0.15 });

const tank = new THREE.Group();
tank.position.set(0, 0, 22);
scene.add(tank);

const TB = (w, h, d, x, y, z, m) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); tank.add(o); return o;
};
// цилиндр с осью вдоль X
const TX = (r, len, x, y, z, m, seg = 24, open = false) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg, 1, open), m));
  o.rotation.z = Math.PI / 2;
  o.position.set(x, y, z); tank.add(o); return o;
};

const R = 1.3, LEN = 4.4, CY = 2.0;

// ---------- топливо: сегмент с ровной поверхностью (уровень около 75%) ----------
{
  const r = R - 0.12;
  const level = 0.5 * r;                       // поверхность выше оси
  const phi = Math.asin(level / r);
  const shape = new THREE.Shape();
  shape.moveTo(-r * Math.cos(phi), level);
  shape.absarc(0, 0, r, Math.PI - phi, 2 * Math.PI + phi, false);
  shape.lineTo(-r * Math.cos(phi), level);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: LEN - 0.3, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-(LEN - 0.3) / 2, 0, 0);
  const fuel = shadowed(new THREE.Mesh(geo, fuelMat));
  fuel.position.set(0, CY, 0);
  tank.add(fuel);
}

// ---------- стеклянный корпус ----------
TX(R, LEN, 0, CY, 0, glassMat, 28, true);

// ---------- бандажи и продольные стяжки ----------
for (const bx of [-1.45, 0, 1.45]) {
  TX(R + 0.06, 0.46, bx, CY, 0, olive, 24);
  TX(R + 0.1, 0.1, bx - 0.26, CY, 0, darkD, 24);
  TX(R + 0.1, 0.1, bx + 0.26, CY, 0, darkD, 24);
}
for (let i = 0; i < 4; i++) {
  const a = Math.PI / 4 + i * Math.PI / 2;
  const s = TB(LEN + 0.1, 0.14, 0.34, 0, CY + Math.sin(a) * (R + 0.04), Math.cos(a) * (R + 0.04), dark);
  s.rotation.x = -a;
}

// жёлто-чёрные предупреждающие пластины на бандажах
function hazard(bx, ang) {
  const g = new THREE.Group();
  g.position.set(bx, CY + Math.sin(ang) * (R + 0.12), Math.cos(ang) * (R + 0.12));
  g.rotation.x = -ang;
  const plate = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.62), darkD));
  g.add(plate);
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.1), i % 2 ? warn : darkD);
    bar.position.set(0, 0.05, i * 0.12);
    bar.rotation.x = 0.5;
    g.add(bar);
  }
  tank.add(g);
}
hazard(-1.45, 0.9);
hazard(0, -0.9);
hazard(1.45, 0.4);

// ---------- торцы с иллюминаторами ----------
for (const sx of [-1, 1]) {
  const ex = sx * (LEN / 2 + 0.02);
  TX(R + 0.16, 0.3, ex, CY, 0, dark, 26);
  TX(R + 0.2, 0.1, ex + sx * 0.14, CY, 0, darkD, 26);
  const win = new THREE.Mesh(new THREE.CircleGeometry(R - 0.06, 26), glassMat);
  win.position.set(ex + sx * 0.2, CY, 0);
  win.rotation.y = sx * Math.PI / 2;
  tank.add(win);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const rv = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 6), steelG));
    rv.rotation.z = Math.PI / 2;
    rv.position.set(ex + sx * 0.2, CY + Math.sin(a) * (R + 0.08), Math.cos(a) * (R + 0.08));
    tank.add(rv);
  }
}

// ---------- верхний кожух, люк и штурвал ----------
TB(2.5, 0.52, 1.5, 0, CY + R + 0.12, 0, olive);
TB(2.56, 0.1, 1.56, 0, CY + R + 0.4, 0, oliveD);
for (const sx of [-1, 1]) TB(0.16, 0.5, 1.5, sx * 1.2, CY + R + 0.12, 0, oliveD);
const hatch = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.26, 20), darkD));
hatch.position.set(0, CY + R + 0.56, 0);
tank.add(hatch);
const hatchTop = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 20), dark));
hatchTop.position.set(0, CY + R + 0.73, 0);
tank.add(hatchTop);
for (let i = 0; i < 10; i++) {
  const a = i * Math.PI / 5;
  const rv = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 6), steelG));
  rv.position.set(Math.cos(a) * 0.56, CY + R + 0.7, Math.sin(a) * 0.56);
  tank.add(rv);
}
const wheel = new THREE.Group();
wheel.position.set(0, CY + R + 0.84, 0);
tank.add(wheel);
const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 20), steelG));
rim.rotation.x = Math.PI / 2;
wheel.add(rim);
for (let i = 0; i < 4; i++) {
  const sp = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.09), steelG));
  sp.rotation.y = i * Math.PI / 4;
  wheel.add(sp);
}
const hub = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 10), darkD));
wheel.add(hub);

// патрубки сверху сбоку
for (const [px, pz] of [[1.75, -0.55], [2.0, -0.2]]) {
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.6, 10), dark));
  p.position.set(px, CY + R + 0.1, pz);
  tank.add(p);
  const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10), darkD));
  cap.position.set(px, CY + R + 0.44, pz);
  tank.add(cap);
}

// ---------- ножки ----------
for (const lx of [-1.75, 0.1, 1.8]) {
  TB(0.34, CY - R + 0.1, 0.34, lx, (CY - R) / 2 + 0.05, 0, darkD);
  TB(0.56, 0.16, 0.56, lx, 0.08, 0, dark);
}

// ---------- трубы снизу с вентилями ----------
function pipe(px, pz, len, mat = dark) {
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, len, 10), mat));
  p.position.set(px, CY - R - len / 2 + 0.1, pz);
  tank.add(p);
  const fl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 10), darkD));
  fl.position.set(px, CY - R + 0.05, pz);
  tank.add(fl);
  return p;
}
function elbow(px, py, pz, rotY) {
  const e = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.15, 8, 14, Math.PI / 2), dark));
  e.position.set(px, py, pz);
  e.rotation.set(Math.PI / 2, 0, 0);
  e.rotation.y = rotY;
  tank.add(e);
}
function valve(px, py, pz) {
  const v = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 6, 14), steelG));
  v.position.set(px, py, pz);
  v.rotation.y = Math.PI / 2;
  tank.add(v);
  const st = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), steelG));
  st.rotation.z = Math.PI / 2;
  st.position.set(px - 0.1, py, pz);
  tank.add(st);
  const bd = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10), darkD));
  bd.position.set(px, py, pz);
  tank.add(bd);
}

pipe(-1.1, 0.45, 0.9);
valve(-1.1, CY - R - 0.5, 0.45);
pipe(-0.2, 0.55, 1.2);
pipe(0.75, 0.5, 0.75);
valve(0.75, CY - R - 0.42, 0.5);
pipe(1.6, 0.45, 1.05);
// горизонтальный коллектор внизу
const header = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.1, 10), dark));
header.rotation.z = Math.PI / 2;
header.position.set(0.25, 0.35, 0.5);
tank.add(header);
for (const hx of [-1.1, 1.6]) {
  const fl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10), darkD));
  fl.rotation.z = Math.PI / 2;
  fl.position.set(hx, 0.35, 0.5);
  tank.add(fl);
}
// гибкий рукав сбоку
for (let i = 0; i < 7; i++) {
  const seg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), darkD));
  seg.rotation.z = Math.PI / 2;
  seg.position.set(-1.95 - i * 0.16, 0.35 - i * i * 0.012, 0.5);
  tank.add(seg);
}

// ========== ПОЛЕВЫЕ КУХНИ ==========
const kitchenSmokes = [];
function fieldKitchen() {
  const g = new THREE.Group();

  const bed = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 2.2), M.olive));
  bed.position.y = 1.0; g.add(bed);

  for (const z of [-1.2, 1.2]) {
    const wheel2 = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 14), M.burnt));
    wheel2.rotation.x = Math.PI / 2;
    wheel2.position.set(-0.4, 0.6, z);
    g.add(wheel2);
    const hub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 8), M.steel);
    hub2.rotation.x = Math.PI / 2;
    hub2.position.set(-0.4, 0.6, z);
    g.add(hub2);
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

updaters.push(t => {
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
