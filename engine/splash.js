// Ludo — "splash": a liquid thrown through the air and caught in slow motion: a lumpy stream with fingers and drops,
// and bits of food (a burger coming apart, ice cubes, a paper cup) tumbling along it.

import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wave = (a, b, s) => Math.sin(a * 2.1 + s) * Math.cos(b * 2 + s * 2.3) + 0.5 * Math.sin(a * 3.9 + b * 3 + s * 1.3) + 0.14 * Math.sin(a * 6.3 - b * 4 + s * 3.7);

/** Several geometries in one, each painted with its own colour. */
export function painted(list) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [g0, hex] of list) { const g = g0.index ? g0.toNonIndexed() : g0; c.set(hex); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const cyl = (a, b, h, y = 0, n = 24, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open).translate(0, y, 0);
/** A thin round slice with a wavy edge (lettuce). */
function leaf(r, amp) { const g = new THREE.CircleGeometry(r, 36, 0, Math.PI * 2).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, Math.sin(a * 7) * amp + Math.sin(a * 13) * amp * 0.5); } g.computeVertexNormals(); return g; }

/** The solid bits, real size (metres), each centred on itself. Also the paper cup an avatar can hold. */
export const BITS = {
  bun: () => painted([[new THREE.SphereGeometry(0.058, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), '#c9803a'], [cyl(0.058, 0.055, 0.012, -0.006), '#ecd2a0'], ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.012 + 0.032 * Math.sqrt(i / 16); return [new THREE.SphereGeometry(0.0032, 5, 4).translate(r * Math.cos(a), 0.0425 * Math.sqrt(1 - (r / 0.058) ** 2), r * Math.sin(a)), '#f6e8c2']; })]),
  heel: () => painted([[cyl(0.056, 0.05, 0.02), '#c98a48']]),
  patty: () => painted([[cyl(0.058, 0.058, 0.018), '#4a2416']]),
  cheese: () => painted([[new THREE.BoxGeometry(0.1, 0.004, 0.1), '#f2b21e']]),
  tomato: () => painted([[cyl(0.036, 0.036, 0.008), '#d8301c'], [cyl(0.027, 0.027, 0.0086), '#f0684a']]),
  lettuce: () => painted([[leaf(0.066, 0.009), '#6fae2c'], [leaf(0.05, 0.007).translate(0, 0.004, 0), '#a4d454']]),
  ice: () => painted([[new THREE.BoxGeometry(0.034, 0.034, 0.034), '#e6f1f4']]),
  fry: () => painted([[new THREE.BoxGeometry(0.009, 0.075, 0.009), '#eebc4a']]),
  cup: () => painted([[cyl(0.042, 0.03, 0.115, 0, 24, true), '#efe9dc'], [cyl(0.0395, 0.0355, 0.05, 0.004, 24, true).scale(1.03, 1, 1.03), '#a8683a'], [cyl(0.03, 0.03, 0.003, -0.0565), '#e6dfd0']]),
  lid: () => painted([[cyl(0.044, 0.045, 0.01), '#18181b'], [cyl(0.036, 0.038, 0.008, 0.009), '#222226']]),
};
const bitMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });

/** A paper cup with its lid on, for a character's hand. */
export function cupMesh() { const m = bitMaterial(), g = new THREE.Group(); g.add(new THREE.Mesh(BITS.cup(), m), new THREE.Mesh(BITS.lid().translate(0, 0.061, 0), m)); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.userData.inHand = true; return g; }

export function splashPrefab(P) {
  return {
    label: 'Splash (thrown liquid with drops and food, slow motion)', category: 'Effects',
    params: { position: P.vec3([0, 1, 0]), path: P.text('0 0 0, 0.3 0.25 0, 0.8 0.45 0, 1.3 0.4 0'), width: P.num(0.09, 0.005, 5, 0.005), color: P.color('#8a2c14'), colorB: P.color('#e0702a'), shine: P.num(0.85, 0, 1, 0.01), glow: P.num(0.12, 0, 3, 0.01),
      fingers: P.num(7, 0, 24, 1), drops: P.num(46, 0, 400, 1), bits: P.text(''), bitSize: P.num(1, 0.1, 10, 0.05), bitsFrom: P.num(0.45, 0, 1, 0.01), scatter: P.num(0.14, 0, 5, 0.01), seed: P.num(1, 0, 999, 1) },
    // path: the points it flies through, "x y z, x y z, …" (m, from position): thin at the first (what it was poured from), thick at the last
    // width: radius of the thickest part (m) · color / colorB: the liquid and its thin, lit edges · shine: how glossy · glow: light coming through it
    // fingers: jets breaking off the head · drops: how many
    // bits: solid pieces along the stream, comma-separated: bun, heel, patty, cheese, tomato, lettuce, ice, fry, cup, lid · bitSize: × their real size · bitsFrom: where along the stream they start (0..1) · scatter: how far off it (m)
    // flow 0..1: how much of the stream has been thrown · age (s): how long it has been flying: it swells, breaks up and its bits turn (bind it slowly for slow motion)
    // grow: × size about its position · turn: round the vertical (turns) · x / y / z: offset (m)
    props: { flow: 1, age: 0, grow: 1, turn: 0, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const root = new THREE.Group(); scene.add(root);
      const pts = String(p.path).split(',').map((s) => s.trim().split(/\s+/).map(Number)).filter((a) => a.length === 3 && a.every(Number.isFinite)).map((a) => V(...a)); while (pts.length < 2) pts.push(V(pts.length, 0, 0));
      const main = new THREE.CatmullRomCurve3(pts), S = p.seed * 7.31;
      // every vertex keeps where along the stream it belongs (u) and the way it drifts, so flow and age move it without new geometry
      const pos = [], nor = [], col = [], idx = [], us = [], from = [], drift = [], cA = new THREE.Color(p.color), cB = new THREE.Color(p.colorB), c = new THREE.Color();
      const tube = (curve, n, m, radius, u0, u1, s) => {
        const fr = curve.computeFrenetFrames(n, false), base = pos.length / 3;
        for (let i = 0; i <= n; i++) {
          const k = i / n, o = curve.getPointAt(k), r = radius(k);
          for (let j = 0; j < m; j++) {
            const a = (j / m) * Math.PI * 2, d = V(0, 0, 0).addScaledVector(fr.normals[i], Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)), w = wave(k * 9, a, s), q = o.clone().addScaledVector(d, r * (1 + 0.42 * w));
            pos.push(q.x, q.y, q.z); nor.push(d.x, d.y, d.z); us.push(u0 + (u1 - u0) * k); from.push(o.x, o.y, o.z); const h = r * (0.55 * w + 0.35); drift.push(d.x * h, d.y * h, d.z * h);
            c.copy(cA).lerp(cB, Math.min(1, Math.max(0, w * 0.55 + 0.12 + 0.3 * (1 - r / p.width)))); col.push(c.r, c.g, c.b);
          }
        }
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = base + i * m + j, b = base + i * m + (j + 1) % m, e = a + m, f = b + m; idx.push(a, b, e, b, f, e); }
      };
      const thick = (k) => p.width * (0.1 + 0.9 * Math.pow(k, 1.4)) * (0.8 + 0.3 * Math.sin(k * 17 + S)) * Math.sqrt(Math.max(0, 1 - Math.pow(k, 14)));
      tube(main, 120, 24, thick, 0, 1, S);
      for (let i = 0; i < p.fingers; i++) {
        const k = 0.45 + 0.54 * rnd(S + i), o = main.getPointAt(k), t = main.getTangentAt(k), L = p.width * (2.2 + 4.5 * rnd(S + i * 3.1)), d = V(rnd(S + i * 1.7) - 0.5, rnd(S + i * 2.3) - 0.3, rnd(S + i * 2.9) - 0.5).normalize().addScaledVector(t, 0.9).normalize(), side = V(rnd(i + S * 2) - 0.5, rnd(i + S * 3) - 0.5, rnd(i + S * 4) - 0.5).multiplyScalar(L * 0.5), R = p.width * (0.16 + 0.2 * rnd(S + i * 5.3));
        tube(new THREE.CatmullRomCurve3([o, o.clone().addScaledVector(d, L * 0.5).add(side), o.clone().addScaledVector(d, L).add(side)]), 30, 14, (q) => R * ((1 - q) * 1.1 + 0.32 + 0.9 * Math.exp(-((q - 0.88) ** 2) / 0.008)) * Math.sqrt(Math.max(0, 1 - Math.pow(q, 16))), k, Math.min(1, k + 0.12), S + i * 4.4);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 - p.shine * 0.92, metalness: 0.05, emissive: p.colorB, emissiveIntensity: p.glow, side: THREE.DoubleSide, userData: { noRim: true } });
      const body = new THREE.Mesh(geo, mat); body.castShadow = true; body.frustumCulled = false; root.add(body);
      // drops: round and stretched beads, thrown off along the way
      const nD = p.drops | 0, dm = new THREE.MeshStandardMaterial({ color: p.color, roughness: mat.roughness, emissive: p.colorB, emissiveIntensity: p.glow }), beads = nD ? new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), dm, nD) : null, bead = [];
      for (let i = 0; i < nD; i++) { const u = Math.pow(rnd(S + i * 9.1), 0.6), t = main.getTangentAt(Math.min(1, u)), out = V(rnd(S + i * 1.3) - 0.5, rnd(S + i * 2.7) - 0.4, rnd(S + i * 3.3) - 0.5).normalize(); bead.push({ u, o: main.getPointAt(u).addScaledVector(out, p.width * (0.9 + 2.6 * rnd(i + S * 5))), v: out.multiplyScalar(p.width * 3).addScaledVector(t, p.width * 2.5), r: p.width * (0.03 + 0.15 * Math.pow(rnd(i * 4.7 + S), 3)), q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t), s: 1 + 1.2 * rnd(i * 6.1 + S) }); }
      if (beads) { beads.frustumCulled = false; beads.castShadow = true; root.add(beads); }
      const bm = bitMaterial(), names = String(p.bits).split(',').map((s) => s.trim()).filter((s) => BITS[s]);
      const bits = names.map((n, i) => { const m = new THREE.Mesh(BITS[n](), bm), u = p.bitsFrom + (1 - p.bitsFrom) * ((i + 0.5) / names.length); m.castShadow = true; m.scale.setScalar(p.bitSize); root.add(m); const out = V(rnd(S + i * 11.3) - 0.5, rnd(S + i * 7.7) - 0.15, rnd(S + i * 5.9) - 0.5).normalize(); return { m, u, o: main.getPointAt(u).addScaledVector(out, p.scatter * (0.5 + rnd(i + S))), v: out.multiplyScalar(0.5), e: V(rnd(i * 3 + S) * 6, rnd(i * 5 + S) * 6, rnd(i * 7 + S) * 6), w: V(rnd(i * 2 + S) - 0.5, rnd(i * 4 + S) - 0.5, rnd(i * 6 + S) - 0.5).multiplyScalar(9) }; });
      const P0 = Float32Array.from(pos), at = geo.attributes.position, m4 = new THREE.Matrix4(), sc = V(0, 0, 0), q3 = V(0, 0, 0); let key = '';
      const place = (props) => { root.position.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z); root.rotation.y = props.turn * Math.PI * 2; root.scale.setScalar(Math.max(1e-4, props.grow)); };
      return {
        object: root, step: place, anchor: () => root.getWorldPosition(V(0, 0, 0)),
        update(props) {
          place(props); if (!root.visible) return; const f = Math.max(0, Math.min(1, props.flow)) * 1.15, a = Math.max(0, props.age), k = `${f.toFixed(4)}|${a.toFixed(4)}`; if (k === key) return; key = k;
          const on = (u) => { const x = Math.min(1, Math.max(0, (f - u) / 0.15)); return x * x * (3 - 2 * x); }, arr = at.array, g = Math.min(a, 2);
          for (let i = 0; i < us.length; i++) { const w = on(us[i]), s = Math.sin(a * 3 + us[i] * 14 + i % 7) * 0.1 * g; for (let j = 0; j < 3; j++) { const n = i * 3 + j; arr[n] = from[n] + (P0[n] - from[n]) * w + drift[n] * (g + s) * w; } }
          at.needsUpdate = true;
          if (beads) { bead.forEach((b, i) => { const w = on(b.u) * b.r; beads.setMatrixAt(i, m4.compose(q3.copy(b.o).addScaledVector(b.v, g), b.q, sc.set(w, w * b.s, w))); }); beads.instanceMatrix.needsUpdate = true; }
          for (const b of bits) { const w = on(b.u); b.m.visible = w > 0.01; b.m.position.copy(b.o).addScaledVector(b.v, g); b.m.scale.setScalar(p.bitSize * w); b.m.rotation.set(b.e.x + b.w.x * a, b.e.y + b.w.y * a, b.e.z + b.w.z * a); }
        },
        dispose() { geo.dispose(); mat.dispose(); bm.dispose(); bits.forEach((b) => b.m.geometry.dispose()); if (beads) { beads.geometry.dispose(); dm.dispose(); beads.dispose(); } },
      };
    },
  };
}
