// Госпиталь: белый корпус в два уровня, боковые медицинские крылья,
// красные кресты, тёплые окна и вертолётная площадка с санитарным вертолётом.
//
// Фасад с входом смотрит в сторону +z — js/arrange.js разворачивает здание этой стороной к штабу.
// ВАЖНО: накладки (кресты, полосы, окна) выступают из стены, а не лежат в одной
// плоскости с ней — иначе при повороте камеры они начнут мелькать.
import { THREE, scene, shadowed, updaters } from './core.js';
import { loadGLB } from './models.js';

const white = new THREE.MeshStandardMaterial({ color: 0xeceae4, roughness: 0.85, metalness: 0.05 });
const whiteD = new THREE.MeshStandardMaterial({ color: 0xcecbc4, roughness: 0.88, metalness: 0.05 });
const grey = new THREE.MeshStandardMaterial({ color: 0x8d9096, roughness: 0.75, metalness: 0.25 });
const greyD = new THREE.MeshStandardMaterial({ color: 0x4f545a, roughness: 0.7, metalness: 0.4 });
const dark = new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.7, metalness: 0.35 });
const red = new THREE.MeshStandardMaterial({ color: 0xcb2a25, roughness: 0.7, metalness: 0.1 });
const conc = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95, metalness: 0.05 });
const concD = new THREE.MeshStandardMaterial({ color: 0x807b72, roughness: 0.95, metalness: 0.05 });
const warn = new THREE.MeshStandardMaterial({ color: 0xe6b724, roughness: 0.6, metalness: 0.2 });
const win = new THREE.MeshStandardMaterial({
  color: 0xffdc9a, emissive: 0xffb43c, emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.1
});
const beacon = new THREE.MeshStandardMaterial({
  color: 0xff5a4a, emissive: 0xff2a18, emissiveIntensity: 1.1, roughness: 0.4
});

export const hospital = new THREE.Group();
hospital.position.set(-22, 0, -20);
scene.add(hospital);

const B = (w, h, d, x, y, z, m, p = hospital) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const C = (rt, rb, h, x, y, z, m, seg = 12, p = hospital) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m));
  o.position.set(x, y, z); p.add(o); return o;
};

// ---------- размеры ----------
const SLAB = 0.36;
const W1 = 10.4, D1 = 7.6, H1 = 3.3;
const TOP1 = SLAB + H1;
const R2 = 3.95, H2 = 2.9;
const TOP2 = TOP1 + 0.22 + H2;
const PAD_Y = TOP2 + 0.3;

// ---------- основание ----------
B(13.4, 0.16, 11.6, 0, 0.08, 0, concD);
B(12.6, SLAB, 10.8, 0, SLAB / 2, 0, conc);

// ---------- нижний корпус ----------
B(W1, H1, D1, 0, SLAB + H1 / 2, 0, white);
B(W1 + 0.4, 0.3, D1 + 0.4, 0, TOP1 + 0.07, 0, whiteD);
B(W1 - 0.5, 0.2, D1 - 0.5, 0, TOP1 + 0.3, 0, grey);

for (const sz of [-1, 1]) B(W1 - 1.2, 0.26, 0.12, 0, TOP1 - 0.42, sz * (D1 / 2 + 0.05), red);
for (const sx of [-1, 1]) B(0.12, 0.26, D1 - 1.2, sx * (W1 / 2 + 0.05), TOP1 - 0.42, 0, red);

for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  B(0.7, H1 + 0.1, 0.7, sx * (W1 / 2 - 0.3), SLAB + H1 / 2, sz * (D1 / 2 - 0.3), grey);
}

function windowRow(sz) {
  const z = sz * (D1 / 2 + 0.07);
  for (const bx of [-3.6, 3.6]) {
    B(2.9, 1.25, 0.16, bx, SLAB + 1.9, z, dark);
    for (let i = 0; i < 3; i++) B(0.78, 0.95, 0.1, bx - 0.95 + i * 0.95, SLAB + 1.9, z + sz * 0.06, win);
  }
}
windowRow(1); windowRow(-1);
for (const sx of [-1, 1]) {
  const x = sx * (W1 / 2 + 0.07);
  B(0.16, 1.25, 3.4, x, SLAB + 1.9, 0, dark);
  for (let i = 0; i < 3; i++) B(0.1, 0.95, 0.95, x + sx * 0.06, SLAB + 1.9, -1.1 + i * 1.1, win);
}

// ---------- красные кресты ----------
function cross(x, y, z, s, t, m) {
  B(s * 2, s * 0.66, t, x, y, z, m);
  B(s * 0.66, s * 2, t, x, y, z, m);
}
function crossSide(x, y, z, s, sx) {
  B(0.14, s * 0.66, s * 2, x + sx * 0.05, y, z, red);
  B(0.14, s * 2, s * 0.66, x + sx * 0.05, y, z, red);
}

// ---------- ограждение ----------
function rail(x, y, z, len, horiz, h = 0.78) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const n = Math.max(2, Math.round(len / 1.15));
  for (let i = 0; i <= n; i++) {
    const u = -len / 2 + (len * i) / n;
    const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, h, 6), greyD));
    p.position.set(horiz ? u : 0, h / 2, horiz ? 0 : u);
    g.add(p);
  }
  for (const ry of [h * 0.52, h]) {
    const r = shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(horiz ? len : 0.07, 0.07, horiz ? 0.07 : len), greyD));
    r.position.set(0, ry, 0);
    g.add(r);
  }
  return g;
}

// ---------- боковые крылья ----------
function wing(sx) {
  const X = sx * 7.1;
  const WH = 2.5;
  B(4.2, WH, 5.0, X, SLAB + WH / 2, 0.6, white);
  B(4.5, 0.26, 5.3, X, SLAB + WH + 0.08, 0.6, whiteD);
  B(4.0, 0.16, 4.8, X, SLAB + WH + 0.28, 0.6, grey);
  B(3.2, 0.22, 0.12, X, SLAB + WH - 0.42, 3.16, red);

  B(2.4, 1.9, 0.16, X, SLAB + 0.95, 3.14, whiteD);
  for (let i = 0; i < 5; i++) B(2.3, 0.08, 0.08, X, SLAB + 0.35 + i * 0.36, 3.24, grey);
  cross(X, SLAB + 1.0, 3.3, 0.5, 0.14, red);

  crossSide(sx * 9.25, SLAB + 1.45, 0.3, 0.7, sx);

  B(0.16, 1.0, 2.4, sx * 9.18, SLAB + 1.5, -1.3, dark);
  for (let i = 0; i < 2; i++) B(0.1, 0.76, 0.9, sx * 9.24, SLAB + 1.5, -1.9 + i * 1.2, win);

  const vy = SLAB + WH + 0.36;
  B(1.9, 0.95, 1.6, X, vy + 0.48, 1.2, whiteD);
  B(2.0, 0.12, 1.7, X, vy + 0.99, 1.2, grey);
  B(1.5, 0.6, 0.1, X, vy + 0.45, 2.02, greyD);
  for (let i = 0; i < 4; i++) B(1.4, 0.07, 0.12, X, vy + 0.25 + i * 0.14, 2.07, dark);
  const fan = C(0.52, 0.52, 0.12, X - 0.1, vy + 1.08, 0.5, greyD, 14);
  for (let i = 0; i < 4; i++) {
    const bl = B(0.9, 0.05, 0.2, 0, 0.06, 0, grey, fan);
    bl.rotation.y = i * Math.PI / 4;
  }
  updaters.push(t => { fan.rotation.y = t * 1.4 * sx; });

  hospital.add(rail(X, SLAB + WH + 0.36, -1.75, 3.9, true));
  hospital.add(rail(sx * 8.95, SLAB + WH + 0.36, 0.6, 4.7, false));
}
wing(-1); wing(1);

// ---------- главный вход ----------
{
  const Z = D1 / 2;
  B(4.4, H1 + 0.2, 1.1, 0, SLAB + (H1 + 0.2) / 2, Z + 0.4, white);
  B(4.8, 0.34, 1.4, 0, SLAB + H1 + 0.25, Z + 0.4, grey);

  // ВАЖНО: стекло дверей должно торчать ПЕРЕД нишей, иначе вход чёрный.
  B(3.2, 2.1, 0.26, 0, SLAB + 1.05, Z + 0.98, dark);
  for (const sx of [-1, 1]) B(1.28, 1.8, 0.12, sx * 0.72, SLAB + 0.95, Z + 1.16, win);
  B(0.14, 1.92, 0.16, 0, SLAB + 0.95, Z + 1.19, greyD);
  B(3.0, 0.14, 0.18, 0, SLAB + 1.93, Z + 1.19, greyD);
  for (const sx of [-1, 1]) B(0.07, 0.5, 0.1, sx * 0.3, SLAB + 0.85, Z + 1.25, grey);

  for (const sx of [-1, 1]) B(0.34, 2.2, 0.34, sx * 1.75, SLAB + 1.1, Z + 1.0, grey);
  for (const sx of [-1, 1]) B(0.18, 0.5, 0.1, sx * 1.75, SLAB + 1.9, Z + 1.2, win);
  cross(0, SLAB + 2.5, Z + 1.0, 0.62, 0.16, red);

  for (let i = 0; i < 4; i++) {
    const w = 4.2 + i * 0.3;
    B(w, 0.17, 0.5, 0, SLAB - 0.08 - i * 0.09, Z + 1.3 + i * 0.5, conc);
    B(w, 0.06, 0.12, 0, SLAB + 0.02 - i * 0.09, Z + 1.52 + i * 0.5, warn);
  }
  for (const sx of [-1, 1]) B(0.3, 0.9, 2.3, sx * 2.5, SLAB - 0.25, Z + 2.0, grey);
}

// ---------- верхний восьмигранный ярус ----------
const oct = (rt, rb, h, y, m) => {
  const o = C(rt, rb, h, 0, y, 0, m, 8);
  o.rotation.y = Math.PI / 8;
  return o;
};
oct(R2 + 0.2, R2 + 0.2, 0.26, TOP1 + 0.33, whiteD);
oct(R2, R2 + 0.12, H2, TOP1 + 0.22 + H2 / 2, white);
oct(R2 + 0.26, R2 + 0.26, 0.3, TOP2 - 0.08, whiteD);

const AP = Math.cos(Math.PI / 8);
for (let k = 0; k < 8; k++) {
  const a = k * Math.PI / 4;
  const nx = Math.sin(a), nz = Math.cos(a);
  const put = (w, h, d, off, y, m) => {
    const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
    o.position.set(nx * (R2 * AP + off), y, nz * (R2 * AP + off));
    o.rotation.y = a;
    hospital.add(o);
  };
  if (k % 2 === 0) {
    put(2.5, 1.3, 0.16, 0.02, TOP1 + 1.75, dark);
    for (let i = 0; i < 3; i++) {
      const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.0, 0.1), win));
      o.position.set(nx * (R2 * AP + 0.09) - Math.cos(a) * (-0.8 + i * 0.8),
        TOP1 + 1.75, nz * (R2 * AP + 0.09) + Math.sin(a) * (-0.8 + i * 0.8));
      o.rotation.y = a;
      hospital.add(o);
    }
    put(2.6, 0.22, 0.12, 0.06, TOP1 + 2.72, red);
  } else {
    put(1.5, 1.9, 0.14, 0.02, TOP1 + 1.9, whiteD);
    put(0.9, 0.34, 0.1, 0.08, TOP1 + 2.72, red);
  }
}

for (const sz of [-1, 1]) hospital.add(rail(0, TOP1 + 0.4, sz * (D1 / 2 - 0.45), W1 - 1.2, true));
for (const sx of [-1, 1]) hospital.add(rail(sx * (W1 / 2 - 0.45), TOP1 + 0.4, 0, D1 - 1.6, false));

// ---------- вертолётная площадка ----------
oct(R2 + 0.18, R2 + 0.18, 0.3, TOP2 + 0.15, grey);
const padTop = PAD_Y + 0.02;
C(R2 - 0.25, R2 - 0.25, 0.14, 0, padTop, 0, dark, 24);
const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(R2 - 0.62, 0.13, 8, 28), warn));
ring.rotation.x = Math.PI / 2;
ring.position.y = padTop + 0.1;
hospital.add(ring);
B(0.4, 0.07, 2.0, -0.62, padTop + 0.09, 0, white);
B(0.4, 0.07, 2.0, 0.62, padTop + 0.09, 0, white);
B(0.9, 0.07, 0.4, 0, padTop + 0.09, 0, white);
for (let k = 0; k < 8; k++) {
  const a = k * Math.PI / 4 + Math.PI / 8;
  const px = Math.sin(a) * (R2 + 0.02), pz = Math.cos(a) * (R2 + 0.02);
  C(0.055, 0.055, 0.8, px, padTop + 0.4, pz, greyD, 6);
  C(0.11, 0.11, 0.16, px, padTop + 0.86, pz, beacon, 8);
  const b = (k + 0.5) * Math.PI / 4 + Math.PI / 8;
  const rl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.07, 0.07), greyD));
  rl.position.set(Math.sin(b) * (R2 + 0.02) * AP, padTop + 0.76, Math.cos(b) * (R2 + 0.02) * AP);
  rl.rotation.y = b;
  hospital.add(rl);
}

// ---------- санитарный вертолёт (готовая модель) ----------
// Самый лёгкий из трёх имеющихся вертолётов, перекрашен в бело-серый.
loadGLB('low_poly_military_helicopter').then(o => {
  const holder = new THREE.Group();
  holder.position.set(0, padTop + 0.1, 0);
  holder.rotation.y = -0.55;
  hospital.add(holder);

  let box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const k = 4.7 / Math.max(size.x, size.y, size.z);
  o.scale.setScalar(k);

  box = new THREE.Box3().setFromObject(o);
  const c = box.getCenter(new THREE.Vector3());
  o.position.set(-c.x, -box.min.y, -c.z);
  holder.add(o);

  // перекраска; заодно ищем винт и самую крупную деталь — это фюзеляж
  let rotor = null, body = null, bestN = 0;
  o.traverse(m => {
    if (!rotor && /rotor|blade|propell|\bprop\b/i.test(m.name || '')) rotor = m;
    if (!m.isMesh) return;
    const n = (m.geometry && m.geometry.attributes && m.geometry.attributes.position)
      ? m.geometry.attributes.position.count : 0;
    if (n > bestN) { bestN = n; body = m; }
    m.castShadow = true; m.receiveShadow = true;
    m.material = m.material.clone();
    m.material.map = null;
    m.material.color = new THREE.Color(0xe4e2dc);
    m.material.metalness = 0.22;
    m.material.roughness = 0.72;
    m.material.needsUpdate = true;
  });

  const whole = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
  const H = whole.y;
  const long = Math.max(whole.x, whole.z);

  // ВАЖНО: кресты ставим по габаритам ФЮЗЕЛЯЖА, а не всей модели:
  // в габариты всей модели входит размах винта, и кресты висли в воздухе.
  if (body) {
    o.updateMatrixWorld(true);
    if (!body.geometry.boundingBox) body.geometry.computeBoundingBox();
    const rel = new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(body.matrixWorld);
    const bb = body.geometry.boundingBox.clone().applyMatrix4(rel);
    const bc = bb.getCenter(new THREE.Vector3());
    const bs = bb.getSize(new THREE.Vector3());
    const cx = o.position.x + bc.x * k, cy = o.position.y + bc.y * k, cz = o.position.z + bc.z * k;
    const hx = bs.x * k / 2, hz = bs.z * k / 2;
    const narrowX = hx < hz;
    const halfN = narrowX ? hx : hz;
    const CS = Math.max(0.3, Math.min(0.62, (narrowX ? hz : hx) * 0.5));
    // Пластина толстая и утоплена в борт: так крест лежит на обшивке даже там,
    // где корпус у́же своего габарита, а не парит рядом с ним.
    const TH = 0.34, off = Math.max(0.05, halfN - 0.14);
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      if (narrowX) g.position.set(cx + s * off, cy, cz);
      else { g.position.set(cx, cy, cz + s * off); g.rotation.y = Math.PI / 2; }
      g.add(new THREE.Mesh(new THREE.BoxGeometry(TH, CS * 0.34, CS), red));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(TH, CS, CS * 0.34), red));
      holder.add(g);
    }
  }

  if (rotor) {
    updaters.push(t => { rotor.rotation.y = t * 6.5; });
  } else {
    const rg = new THREE.Group();
    rg.position.set(0, H + 0.04, 0);
    holder.add(rg);
    for (let i = 0; i < 2; i++) {
      const bl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(long * 1.02, 0.05, 0.2), greyD));
      bl.rotation.y = i * Math.PI / 2;
      rg.add(bl);
    }
    rg.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.16, 8), grey)));
    updaters.push(t => { rg.rotation.y = t * 6.5; });
  }
}).catch(e => console.warn('вертолёт не загрузился', e));

// ---------- двор: ящики и кашпо ----------
for (const [bx, bz, s] of [[-4.6, 4.6, 1], [-3.5, 4.9, 0.85], [4.3, 4.7, 1], [5.4, 4.4, 0.8]]) {
  B(0.9 * s, 0.6 * s, 0.7 * s, bx, SLAB + 0.3 * s, bz, grey);
  B(0.94 * s, 0.09, 0.74 * s, bx, SLAB + 0.62 * s, bz, greyD);
  B(0.3 * s, 0.05, 0.1, bx, SLAB + 0.34 * s, bz + 0.37 * s, red);
}
for (const [bx, bz] of [[-2.6, 4.9], [2.6, 4.9]]) {
  B(0.8, 0.44, 0.8, bx, SLAB + 0.22, bz, concD);
  B(0.68, 0.3, 0.68, bx, SLAB + 0.55, bz, new THREE.MeshStandardMaterial({ color: 0x5e7a3c, roughness: 0.9 }));
}
