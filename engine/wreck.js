// Ludo — "wreck" prefab: broken cabinets and pieces of buildings (windows, slats, doors), piled up in a tower that can come apart
// and stay in the air, every piece drifting on its own.
import * as THREE from 'three';
import { matter } from './matter.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x || 0)), soft = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

/** One cabinet, 1 × 1 × 1 around its centre, as plain triangles: some walls bitten off, the inside dark. */
function cabinet(kind, rnd, ca, cb) {
  const P = [], N = [], C = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), dark = cb.clone().multiplyScalar(0.35);
  const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0, tone = 1, inner = 0) => {   // inner: the side (along the piece's own z) that looks into the cabinet: −1 back, 1 front, 0 none
    const g = geo.index ? geo.toNonIndexed() : geo, own = g.attributes.normal.clone(); m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m);
    const k = 0.86 + rnd() * 0.28; for (let i = 0; i < g.attributes.position.count; i++) { P.push(...g.attributes.position.array.slice(i * 3, i * 3 + 3)); N.push(...g.attributes.normal.array.slice(i * 3, i * 3 + 3)); c.copy(cb).lerp(ca, tone).multiplyScalar(k); if (inner && own.getZ(i) * inner > 0.5) c.copy(dark); C.push(c.r, c.g, c.b); }
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // a wall with a bite out of one corner and ragged edges there
  const wall = (w, h, bite, th = 0.035) => {
    const s = new THREE.Shape(), a = w / 2, b = h / 2, k = Math.floor(rnd() * 4), pts = [[-a, -b], [a, -b], [a, b], [-a, b]], out = [];
    pts.forEach(([x, y], i) => { if (i !== k || bite <= 0) { out.push([x, y]); return; } const p = pts[(i + 3) % 4], n = pts[(i + 1) % 4], u = bite * (0.7 + rnd() * 0.5), v = bite * (0.7 + rnd() * 0.5), A = [x + (p[0] - x) * u, y + (p[1] - y) * u], B = [x + (n[0] - x) * v, y + (n[1] - y) * v];
      out.push(A); for (let j = 1; j < 4; j++) { const f = j / 4, r = (rnd() - 0.35) * 0.35; out.push([A[0] + (B[0] - A[0]) * f + (x - A[0]) * r * bite, A[1] + (B[1] - A[1]) * f + (y - B[1]) * r * bite]); } out.push(B); });
    s.moveTo(...out[0]); for (const o of out.slice(1)) s.lineTo(...o); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); return g;
  };
  const H = Math.PI / 2, bite = () => (rnd() < 0.85 ? 0.25 + rnd() * 0.45 : 0), t = 0.5 - 0.02;
  if (kind === 3) {   // only a corner is left: three walls, bent
    add(wall(1, 1, 0.5), 0, 0, -t, 0, 0.06, 0, 1, 1); add(wall(1, 1, 0.6), -t, 0, 0, 0, H, 0.05, 0.8, 1); add(wall(1, 1, 0.45), 0, -t, 0, -H, 0, 0, 0.6, 1);
    for (let i = 0; i < 3; i++) add(box(0.7, 0.03, 0.3), -0.1, -0.2 + i * 0.25, -0.33, 0, 0, (rnd() - 0.5) * 0.3, 0.5);
  } else {
    add(wall(1, 1, bite()), 0, 0, -t, 0, 0, 0, 1, 1); add(wall(1, 1, bite()), -t, 0, 0, 0, H, 0, 0.85, 1); add(wall(1, 1, bite()), t, 0, 0, 0, H, 0, 0.85, -1);
    add(wall(1.1, 1.08, 0), 0, t, 0.02, -H, 0, 0, 1, -1); add(wall(1.04, 1.04, 0), 0, -t, 0.01, -H, 0, 0, 0.6, 1);
    if (kind === 0) {   // two windows with slats
      add(box(1, 0.2, 0.05), 0, -0.4, t, 0, 0, 0, 1); add(box(1, 0.14, 0.05), 0, 0.43, t); for (const x of [-0.46, 0, 0.46]) add(box(0.08, 0.7, 0.06), x, 0.03, t);
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) if (rnd() > 0.16) add(box(0.022, 0.62, 0.03), s * 0.23 + (i - 3) * 0.052, 0.04, t - 0.03, 0, 0, rnd() < 0.12 ? (rnd() - 0.5) * 0.5 : 0, 0.75);
      add(box(1.06, 0.05, 0.16), 0, -0.31, t + 0.04, 0, 0, 0, 0.9);
    } else if (kind === 1) {   // a ledge with a row of keys under a sloping lid
      add(box(1, 0.42, 0.05), 0, -0.28, t); add(box(1.02, 0.07, 0.34), 0, -0.05, t + 0.06, 0, 0, 0, 0.7); for (let i = 0; i < 15; i++) if (rnd() > 0.1) add(box(0.045, 0.05, 0.27), -0.45 + i * 0.0643, 0.01 + (rnd() < 0.2 ? 0.03 : 0), t + 0.07, rnd() < 0.15 ? -0.25 : 0, 0, 0, 1.25);
      add(wall(0.98, 0.52, 0.25), 0, 0.23, t - 0.09, -0.35, 0, 0, 0.8, -1);
    } else {   // two doors with louvres, one of them hanging open
      const open = 0.7 + rnd() * 0.9; for (const s of [-1, 1]) { const a = s > 0 ? open : 0, hx = s * 0.48; const at = (dx, y, w, h, d, rx = 0) => add(box(w, h, d), hx - s * dx * Math.cos(a), y, t + dx * Math.sin(a), rx, s * a, 0, 0.95);
        at(0.24, 0.44, 0.47, 0.07, 0.04); at(0.24, -0.44, 0.47, 0.07, 0.04); at(0.03, 0, 0.05, 0.9, 0.04); at(0.45, 0, 0.05, 0.9, 0.04); for (let i = 0; i < 9; i++) if (rnd() > 0.12) at(0.24, -0.35 + i * 0.0875, 0.38, 0.055, 0.015, 0.6); }
      add(box(0.94, 0.03, 0.8), 0, 0.12, 0, 0, 0, 0.04, 0.5);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}

export function wreckPrefab(P) {
  return {
    label: 'Wreckage (broken cabinets piled up, that come apart and float)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), count: P.num(16, 1, 120, 1), piece: P.vec3([6, 3, 5]), sizeJitter: P.num(0.35, 0, 0.9, 0.05), turnJitter: P.num(0.15, 0, 1, 0.01), offsetJitter: P.num(1, 0, 20, 0.1), taper: P.num(0.35, 0, 0.9, 0.05),
      center: P.vec3([0, 10, 0]), clear: P.num(14, 0, 400, 0.5), spread: P.num(45, 1, 800, 1), rise: P.num(18, 0, 200, 0.5), arcs: P.text(''), color: P.color('#a89a8c'), colorB: P.color('#4a3a34'), roughness: P.num(0.75, 0, 1), wear: P.num(0, 0, 1, 0.01), seed: P.num(1, 0, 999, 1), shadows: P.bool(true) },   // wear: stains, streaks and pores
    // piece: size of one (m) · taper: how much smaller they are towards the top
    // center / clear / spread / rise: where they hang once loose — around that place, never nearer than clear, up to spread away, rise up and down
    // arcs: only in these directions round it (deg, 0 = +z, 90 = +x): "50 140; 215 320" keeps the sides the camera looks from free (empty = all round)
    // loose 0..1: the tower comes apart from the top down and its pieces go to their places in the air · drift: how much they wander and turn once there · fall 0..1: everything drops
    props: { loose: 0, drift: 1, fall: 0, x: 0, y: 0, z: 0, scale: 1, glow: 0 },
    create({ scene }, p) {
      let s = (p.seed * 9301 + 49297) % 233280; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280), n = p.count | 0, [w, h, d] = p.piece, ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), c = new THREE.Color();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p.roughness, side: THREE.DoubleSide, emissive: ca, emissiveIntensity: 0 }), g = new THREE.Group(), items = []; let y = 0;
      const arcs = String(p.arcs || '').split(';').map((o) => o.trim().split(/[\s,]+/).map(Number)).filter((o) => o.length >= 2 && o.every(Number.isFinite)), about = arcs.reduce((o, [a, b]) => o + b - a, 0);
      const way = (u) => { if (!(about > 0)) return u * Math.PI * 2; let k = u * about; for (const [a, b] of arcs) { if (k <= b - a) return (a + k) * Math.PI / 180; k -= b - a; } return arcs[0][0] * Math.PI / 180; };
      for (let i = 0; i < n; i++) {
        const k = (1 - p.taper * (i / Math.max(1, n - 1))) * (1 + (rnd() - 0.5) * p.sizeJitter), hh = h * k * (0.8 + rnd() * 0.5), a = way(rnd()), r = p.clear + (p.spread - p.clear) * rnd() ** 1.6;
        items.push({ kind: i % 4 === 3 ? 3 : Math.floor(rnd() * 3), size: new THREE.Vector3(w * k * (0.85 + rnd() * 0.3), hh, d * k), home: new THREE.Vector3((rnd() - 0.5) * p.offsetJitter, y + hh / 2, (rnd() - 0.5) * p.offsetJitter), yaw: (rnd() - 0.5) * p.turnJitter * Math.PI * 2, tilt: (rnd() - 0.5) * 0.16,
          air: new THREE.Vector3(p.center[0] + Math.sin(a) * r, p.center[1] + (rnd() - 0.5) * 2 * p.rise, p.center[2] + Math.cos(a) * r), late: (1 - i / n) * 0.55 + rnd() * 0.1, turn: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(5), spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.35), ph: rnd() * 6.28, tint: 0.75 + rnd() * 0.45 });
        y += hh;
      }
      matter(mat, { wear: p.wear });
      const sets = [0, 1, 2, 3].map((kind) => { const own = items.filter((o) => o.kind === kind); if (!own.length) return null; const mesh = new THREE.InstancedMesh(cabinet(kind, rnd, ca, cb), mat, own.length); mesh.castShadow = p.shadows; mesh.receiveShadow = true; mesh.frustumCulled = false; own.forEach((o, i) => mesh.setColorAt(i, c.setScalar(o.tint))); g.add(mesh); return { own, mesh }; }).filter(Boolean);
      scene.add(g); const base = new THREE.Vector3(...p.position), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), to = new THREE.Vector3(); let last = '';
      return { object: g, update(props, dt, t = 0) {
        g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); g.scale.setScalar(Math.max(0.001, props.scale)); mat.emissiveIntensity = Math.max(0, props.glow);
        const lo = clamp01(props.loose), fa = clamp01(props.fall), key = `${lo}|${fa}`; if (lo <= 0 && key === last) return; last = key;   // standing still costs nothing
        for (const { own, mesh } of sets) { own.forEach((o, i) => {
          const k = soft((lo - o.late * 0.7) / 0.45), a = k * props.drift; to.copy(o.air).sub(base); v.copy(o.home).lerp(to, k); v.y += Math.sin(k * Math.PI) * h * 1.5 + a * Math.sin(t * 0.5 + o.ph) * 0.5; v.x += a * Math.sin(t * 0.33 + o.ph * 2) * 0.6;
          v.y -= fa * fa * (v.y + base.y); e.set(o.tilt + o.turn.x * k + a * o.spin.x * t, o.yaw + o.turn.y * k + a * o.spin.y * t, o.turn.z * k + a * o.spin.z * t); mesh.setMatrixAt(i, m4.compose(v, q.setFromEuler(e), o.size)); }); mesh.instanceMatrix.needsUpdate = true; }
      }, anchor: () => g.position.clone().add(new THREE.Vector3(0, y * g.scale.y / 2, 0)) };
    },
  };
}
