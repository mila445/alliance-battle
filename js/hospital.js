// Госпиталь: белый корпус в два уровня, боковые медицинские крылья,
// красные кресты, тёплые окна и вертолётная площадка с санитарным вертолётом.
//
// Фасад с входом смотрит в сторону +z — js/arrange.js разворачивает здание этой стороной к штабу.
// ВАЖНО: накладки (кресты, полосы, окна) выступают из стены, а не лежат в одной
// плоскости с ней — иначе при повороте камеры они начнут мелькать.
import { THREE, scene, shadowed, updaters } from './core.js';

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
const SLAB = 0.36;            // верх бетонного основания
const W1 = 10.4, D1 = 7.6, H1 = 3.3;       // нижний корпус
const TOP1 = SLAB + H1;                     // 3.66 — крыша нижнего этажа
const R2 = 3.95, H2 = 2.9;                  // восьмигранный верхний ярус
const TOP2 = TOP1 + 0.22 + H2;              // крыша верхнего яруса
const PAD_Y = TOP2 + 0.3;                   // вертолётная площадка

// ---------- основание ----------
B(13.4, 0.16, 11.6, 0, 0.08, 0, concD);
B(12.6, SLAB, 10.8, 0, SLAB / 2, 0, conc);

// ---------- нижний корпус ----------
B(W1, H1, D1, 0, SLAB + H1 / 2, 0, white);
B(W1 + 0.4, 0.3, D1 + 0.4, 0, TOP1 + 0.07, 0, whiteD);   // карниз
B(W1 - 0.5, 0.2, D1 - 0.5, 0, TOP1 + 0.3, 0, grey);      // пол террасы (выше карниза)

// красная полоса под карнизом
for (const sz of [-1, 1]) B(W1 - 1.2, 0.26, 0.12, 0, TOP1 - 0.42, sz * (D1 / 2 + 0.05), red);
for (const sx of [-1, 1]) B(0.12, 0.26, D1 - 1.2, sx * (W1 / 2 + 0.05), TOP1 - 0.42, 0, red);

// угловые серые пилоны
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  B(0.7, H1 + 0.1, 0.7, sx * (W1 / 2 - 0.3), SLAB + H1 / 2, sz * (D1 / 2 - 0.3), grey);
}

// окна нижнего этажа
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

// ---------- боковые крылья ----------
function wing(sx) {
  const X = sx * 7.1;
  const WH = 2.5;
  B(4.2, WH, 5.0, X, SLAB + WH / 2, 0.6, white);
  B(4.5, 0.26, 5.3, X, SLAB + WH + 0.08, 0.6, whiteD);
  B(4.0, 0.16, 4.8, X, SLAB + WH + 0.28, 0.6, grey);
  B(3.2, 0.22, 0.12, X, SLAB + WH - 0.42, 3.16, red);

  // ворота с крестом
  B(2.4, 1.9, 0.16, X, SLAB + 0.95, 3.14, whiteD);
  for (let i = 0; i < 5; i++) B(2.3, 0.08, 0.08, X, SLAB + 0.35 + i * 0.36, 3.24, grey);
  cross(X, SLAB + 1.0, 3.3, 0.5, 0.14, red);

  // боковой крест на торце
  crossSide(sx * 9.25, SLAB + 1.45, 0.3, 0.7, sx);

  // окна
  B(0.16, 1.0, 2.4, sx * 9.18, SLAB + 1.5, -1.3, dark);
  for (let i = 0; i < 2; i++) B(0.1, 0.76, 0.9, sx * 9.24, SLAB + 1.5, -1.9 + i * 1.2, win);

  // вентиляция на крыше крыла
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

  // ограждение крыши крыла
  hospital.add(rail(X, SLAB + WH + 0.36, -1.75, 3.9, true));
  hospital.add(rail(sx * 8.95, SLAB + WH + 0.36, 0.6, 4.7, false));
}

// ---------- красные кресты ----------
function cross(x, y, z, s, t, m) {        // на фасаде, плоскость XY
  B(s * 2, s * 0.66, t, x, y, z, m);
  B(s * 0.66, s * 2, t, x, y, z, m);
}
function crossSide(x, y, z, s, sx) {      // на боковой стене, плоскость ZY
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

wing(-1); wing(1);

// ---------- главный вход ----------
{
  const Z = D1 / 2;
  B(4.4, H1 + 0.2, 1.1, 0, SLAB + (H1 + 0.2) / 2, Z + 0.4, white);      // ризалит
  B(4.8, 0.34, 1.4, 0, SLAB + H1 + 0.25, Z + 0.4, grey);                 // козырёк
  B(3.0, 2.0, 0.3, 0, SLAB + 1.05, Z + 1.0, dark);                       // ниша входа
  for (const sx of [-1, 1]) B(1.25, 1.75, 0.12, sx * 0.7, SLAB + 0.95, Z + 1.06, win);
  for (const sx of [-1, 1]) B(0.1, 1.75, 0.16, sx * 0.04, SLAB + 0.95, Z + 1.12, greyD);
  for (const sx of [-1, 1]) B(0.34, 2.2, 0.34, sx * 1.75, SLAB + 1.1, Z + 1.0, grey);
  for (const sx of [-1, 1]) B(0.18, 0.5, 0.1, sx * 1.75, SLAB + 1.9, Z + 1.2, win);
  cross(0, SLAB + 2.5, Z + 1.0, 0.62, 0.16, red);                        // крест над входом

  // лестница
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
oct(R2 + 0.2, R2 + 0.2, 0.26, TOP1 + 0.33, whiteD);        // подошва яруса
oct(R2, R2 + 0.12, H2, TOP1 + 0.22 + H2 / 2, white);
oct(R2 + 0.26, R2 + 0.26, 0.3, TOP2 - 0.08, whiteD);        // карниз верха

// окна и красные вставки по восьми граням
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

// ограждение террасы вокруг верхнего яруса
for (const sz of [-1, 1]) hospital.add(rail(0, TOP1 + 0.4, sz * (D1 / 2 - 0.45), W1 - 1.2, true));
for (const sx of [-1, 1]) hospital.add(rail(sx * (W1 / 2 - 0.45), TOP1 + 0.4, 0, D1 - 1.6, false));

// ---------- вертолётная площадка ----------
oct(R2 + 0.18, R2 + 0.18, 0.3, TOP2 + 0.15, grey);
const padTop = PAD_Y + 0.02;
const disc = C(R2 - 0.25, R2 - 0.25, 0.14, 0, padTop, 0, dark, 24);
const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(R2 - 0.62, 0.13, 8, 28), warn));
ring.rotation.x = Math.PI / 2;
ring.position.y = padTop + 0.1;
hospital.add(ring);
// буква H
B(0.4, 0.07, 2.0, -0.62, padTop + 0.09, 0, white);
B(0.4, 0.07, 2.0, 0.62, padTop + 0.09, 0, white);
B(0.9, 0.07, 0.4, 0, padTop + 0.09, 0, white);
// ограждение и огни по краю
for (let k = 0; k < 8; k++) {
  const a = k * Math.PI / 4 + Math.PI / 8;
  const px = Math.sin(a) * (R2 + 0.02), pz = Math.cos(a) * (R2 + 0.02);
  const post = C(0.055, 0.055, 0.8, px, padTop + 0.4, pz, greyD, 6);
  const lamp = C(0.11, 0.11, 0.16, px, padTop + 0.86, pz, beacon, 8);
  const rl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.07, 0.07), greyD));
  const b = (k + 0.5) * Math.PI / 4 + Math.PI / 8;
  rl.position.set(Math.sin(b) * (R2 + 0.02) * AP, padTop + 0.76, Math.cos(b) * (R2 + 0.02) * AP);
  rl.rotation.y = b;
  hospital.add(rl);
  void post; void lamp;
}

// ---------- санитарный вертолёт ----------
{
  const heli = new THREE.Group();
  heli.position.set(0.1, padTop + 0.52, 0.1);
  heli.rotation.y = -0.5;
  hospital.add(heli);

  const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), white));
  body.scale.set(1.05, 0.82, 1.5);
  body.position.set(0, 0.2, 0);
  heli.add(body);
  B(1.5, 0.42, 1.2, 0, -0.18, 0.1, grey, heli);
  // кабина
  const cab = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), dark));
  cab.scale.set(1.0, 0.8, 1.0);
  cab.position.set(0, 0.22, 1.05);
  heli.add(cab);
  // хвостовая балка
  const boom = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 2.1, 10), white));
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.3, -1.6);
  heli.add(boom);
  B(0.1, 0.78, 0.6, 0, 0.62, -2.5, white, heli);
  B(0.9, 0.09, 0.4, 0, 0.18, -2.35, grey, heli);
  // кресты
  for (const sx of [-1, 1]) {
    B(0.06, 0.16, 0.46, sx * 0.88, 0.26, -0.1, red, heli);
    B(0.06, 0.46, 0.16, sx * 0.88, 0.26, -0.1, red, heli);
  }
  B(0.34, 0.05, 0.12, 0, 0.9, -0.2, red, heli);
  B(0.12, 0.05, 0.34, 0, 0.9, -0.2, red, heli);
  // полозья
  for (const sx of [-1, 1]) {
    const sk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.1, 6), greyD));
    sk.rotation.x = Math.PI / 2;
    sk.position.set(sx * 0.62, -0.5, 0.1);
    heli.add(sk);
    for (const sz of [-0.6, 0.8]) {
      const st = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6), greyD));
      st.position.set(sx * 0.5, -0.32, sz);
      st.rotation.z = -sx * 0.3;
      heli.add(st);
    }
  }
  // винты
  const mast = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 8), greyD));
  mast.position.set(0, 0.86, 0.1);
  heli.add(mast);
  const rotor = new THREE.Group();
  rotor.position.set(0, 1.04, 0.1);
  heli.add(rotor);
  for (let i = 0; i < 2; i++) {
    const bl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.05, 0.22), greyD));
    bl.rotation.y = i * Math.PI / 2;
    rotor.add(bl);
  }
  rotor.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 8), grey)));
  const tail = new THREE.Group();
  tail.position.set(0.14, 0.62, -2.5);
  heli.add(tail);
  for (let i = 0; i < 2; i++) {
    const bl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.12), greyD));
    bl.rotation.x = i * Math.PI / 2;
    tail.add(bl);
  }
  updaters.push(t => {
    rotor.rotation.y = t * 1.8;
    tail.rotation.x = t * 4.0;
  });
}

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
