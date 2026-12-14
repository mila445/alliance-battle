// Ресурсы базы: топливные качалки с резервуаром и полевые кухни (еда).
import { THREE, scene, M, shadowed, updaters } from './core.js';

// ========== ТОПЛИВНЫЕ КАЧАЛКИ ==========
const pumpjacks = [];
function pumpjack() {
  const g = new THREE.Group();

  const slab = shadowed(new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.4, 3.4), M.concrete));
  slab.position.y = 0.2; g.add(slab);

  const well = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.0, 10), M.darkSteel));
  well.position.set(2.2, 0.9, 0); g.add(well);

  for (const z of [-0.7, 0.7]) {
    const leg1 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), M.yellow));
    leg1.position.set(-0.35, 2.1, z);
    leg1.rotation.z = 0.2;
    g.add(leg1);
    const leg2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), M.yellow));
    leg2.position.set(0.35, 2.1, z);
    leg2.rotation.z = -0.2;
    g.add(leg2);
  }
  const crossbar = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 1.8), M.darkSteel));
  crossbar.position.set(0, 3.9, 0); g.add(crossbar);

  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 4.0, 0);
  beamPivot.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 0.5), M.orange)));

  const head = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 0.45, 12, 1, false, 0, Math.PI), M.orange
  ));
  head.rotation.x = Math.PI / 2;
  head.rotation.z = -Math.PI / 2;
  head.position.set(2.6, -0.1, 0);
  beamPivot.add(head);

  const counter = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.9), M.darkSteel));
  counter.position.set(-2.7, -0.2, 0);
  beamPivot.add(counter);
  g.add(beamPivot);

  const wheel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 14), M.yellow));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(-2.3, 1.2, 0.9);
  g.add(wheel);

  const motor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.0), M.darkSteel));
  motor.position.set(-2.3, 0.85, -0.3);
  g.add(motor);

  for (const [bx, bz] of [[1.2, 2.2], [2.0, 2.4], [1.6, -2.3]]) {
    const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 12), M.rust));
    barrel.position.set(bx, 0.55, bz); g.add(barrel);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.14, 12), M.yellow);
    stripe.position.set(bx, 0.7, bz); g.add(stripe);
  }

  g.userData.beam = beamPivot;
  return g;
}

for (const [x, z, ry] of [[-14, 20, 0], [14, 21, Math.PI], [-21, -2, Math.PI / 2]]) {
  const p = pumpjack();
  p.position.set(x, 0, z);
  p.rotation.y = ry;
  p.userData.phase = Math.random() * 3;
  scene.add(p);
  pumpjacks.push(p);
}

// резервуар
const tank = new THREE.Group();
const tankBody = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.4, 18), M.steel));
tankBody.position.y = 1.9; tank.add(tankBody);
const tankTop = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.5, 18), M.darkSteel));
tankTop.position.y = 3.85; tank.add(tankTop);
const tankBand = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.4, 18), M.orange);
tankBand.position.y = 1.9; tank.add(tankBand);
const tankLadder = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 0.1), M.yellow));
tankLadder.position.set(2.45, 2.0, 0); tank.add(tankLadder);
const tankPipe = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5, 8), M.darkSteel));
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

updaters.push(t => {
  for (const p of pumpjacks) {
    p.userData.beam.rotation.z = Math.sin(t * 1.6 + p.userData.phase) * 0.22;
  }
  for (const ks of kitchenSmokes) {
    for (const s of ks.puffs) {
      s.userData.t = (s.userData.t + 0.005) % 1;
      const k = s.userData.t;
      s.position.set(-1.4 + Math.sin(k * 7 + s.id) * 0.25 + k * 0.8, 3.8 + k * 3.2, 0.4 + Math.cos(k * 6 + s.id) * 0.2);
      const sc = 0.5 + k * 1.6;
      s.scale.set(sc, sc, sc);
      s.material.opacity = 0.45 * (1 - k);
    }
    ks.group.userData.glow.material.color.setHex(Math.sin(t * 9 + ks.group.id) > 0 ? 0xff7a20 : 0xffa040);
  }
});
