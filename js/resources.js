// Ресурсы базы: полевые кухни (еда).
// Качалки живут в js/pumpjack.js, топливный резервуар — в js/tank.js.
import { THREE, scene, M, shadowed, updaters } from './core.js';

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
