// Ludo — things worn on a head or a neck, in the head's own frame (skull radius r, +y up, +z ahead): short curled locs, wraparound shades, a bead necklace.
// Each is one mesh (the shades two).

import * as THREE from 'three';
import { painted } from './splash.js';

const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const tube = (pts, rad, steps = 10, sides = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), steps, rad, sides, closed);

/** Short locs: a cropped cap (root) and curled cords standing off the top of the head, dark at the scalp and `color` further out. */
export function locsHair(r, color, root = '#1c1214') {
  const list = [], up = new THREE.Vector3(0, 1, 0), C = new THREE.Color(color), R = new THREE.Color(root);
  list.push([new THREE.SphereGeometry(r * 1.045, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.45).rotateX(-0.42).translate(0, r * 0.05, -r * 0.07), root]);
  const N = 58; for (let i = 0; i < N; i++) {
    const k = (i + 0.5) / N, a = i * 2.39996, y = 1 - k * 0.72, h = Math.sqrt(Math.max(0, 1 - y * y)), n = new THREE.Vector3(Math.sin(a) * h, y, Math.cos(a) * h - 0.22).normalize();
    if (n.z > 0.62 && n.y < 0.74) continue;   // the forehead stays clear
    const len = r * (0.62 + 0.4 * rnd(i)), side = new THREE.Vector3().crossVectors(n, up).normalize().multiplyScalar(rnd(i + 50) < 0.5 ? -1 : 1), out = new THREE.Vector3(n.x, 0, n.z).normalize();
    const p0 = n.clone().multiplyScalar(r * 0.98), pts = [p0]; let p = p0.clone(), d = n.clone().addScaledVector(up, 0.35).normalize();
    for (let s = 1; s <= 4; s++) { p = p.clone().addScaledVector(d, len / 4); pts.push(p); d = d.clone().addScaledVector(out, 0.3).addScaledVector(up, -0.38 - 0.2 * rnd(i + s)).addScaledVector(side, 0.45 * (rnd(i * 3 + s) - 0.2)).normalize(); }
    const g = tube(pts, r * (0.062 + 0.018 * rnd(i + 9)), 9, 6), v = g.attributes.position, uv = g.attributes.uv, q = new THREE.Vector3(), c = new THREE.Vector3(), curve = new THREE.CatmullRomCurve3(pts);
    for (let j = 0; j < v.count; j++) { const u = uv.getX(j); curve.getPoint(u, c); q.fromBufferAttribute(v, j).sub(c).multiplyScalar((0.85 + 0.25 * Math.cos(u * 40)) * (u > 0.97 ? 0.2 : 1)).add(c); v.setXYZ(j, q.x, q.y, q.z); }   // twisted, closed at the tip
    g.computeVertexNormals(); g.userData.u = uv; list.push([g, color]);
  }
  const G = painted(list), col = G.attributes.color, c = new THREE.Color(); let at = 0;
  for (const [g] of list) { const n = g.index.count, u = g.userData.u; if (u) for (let i = 0; i < n; i++) { const k = THREE.MathUtils.smoothstep(u.getX(g.index.getX(i)), 0.12, 0.5); c.copy(R).lerp(C, k); col.setXYZ(at + i, c.r, c.g, c.b); } at += n; g.dispose(); }
  return new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
}

/** Wraparound shades: two dark lenses swept up at the outside, in one thick polished frame, with arms back to the ears. */
export function wrapShades(r, { frame = '#cfd6dc', lens = '#14171f', rim: thick = 1, slant = 1 } = {}) {   // rim: how thick the frame is · slant: how much the outer ends rise
  const g = new THREE.Group(), R = r * 1.12, on = (x, y, out = 0) => { const a = x / R; return new THREE.Vector3(Math.sin(a) * (R + out), y, Math.cos(a) * (R + out)); };
  const rim = [], glass = [];
  for (const s of [-1, 1]) {
    const edge = (t, k, out) => {   // an almond: fuller below, pointed and raised at the outer end
      const ex = Math.cos(t), ey = Math.sin(t), x = ex * 0.45 * k, y = ey * (ey > 0 ? 0.17 : 0.21) * k * (1 - 0.32 * Math.max(0, ex)); return on(s * r * (0.56 + x), r * (y + 0.24 * slant * x + 0.03), out);
    };
    rim.push([tube(Array.from({ length: 22 }, (_, i) => edge(i / 22 * Math.PI * 2, 1, r * 0.03)), r * 0.042 * thick, 44, 8, true), frame]);
    const pos = [], idx = [], rings = 5, seg = 26, mid = edge(0, 0, r * 0.1); pos.push(mid.x, mid.y, mid.z);
    for (let q = 1; q <= rings; q++) for (let i = 0; i < seg; i++) { const k = q / rings, e = edge(i / seg * Math.PI * 2, k, r * (0.03 + 0.07 * (1 - k * k))); pos.push(e.x, e.y, e.z); }
    for (let i = 0; i < seg; i++) { const n = (i + 1) % seg, f = (...t) => idx.push(...(s > 0 ? t : [t[0], t[2], t[1]])); f(0, 1 + i, 1 + n); for (let q = 0; q < rings - 1; q++) { const a = 1 + q * seg; f(a + i, a + seg + i, a + n); f(a + n, a + seg + i, a + seg + n); } }
    const L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); L.setIndex(idx); L.computeVertexNormals(); glass.push([L, lens]);
    const o = edge(0, 1, r * 0.03); rim.push([tube([o, new THREE.Vector3(s * r * 1.05, o.y + r * 0.02, r * 0.3), new THREE.Vector3(s * r * 1.03, o.y - r * 0.02, -r * 0.2)], r * 0.045 * thick, 10, 6), frame]);
  }
  rim.push([tube([on(-r * 0.13, r * 0.0, r * 0.03), on(0, r * 0.06, r * 0.07), on(r * 0.13, r * 0.0, r * 0.03)], r * 0.05 * thick, 8, 8), frame]);
  g.add(new THREE.Mesh(painted(rim), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.82 })), new THREE.Mesh(painted(glass), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 0.84 })));
  for (const [x] of [...rim, ...glass]) x.dispose(); return g;
}

/** A necklace of round beads, metal and dark ones mixed, hanging lower in front. */
export function beadNecklace(r, color = '#b8bcc4') {
  const list = [], N = 30; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, f = Math.max(0, Math.cos(a)), k = 0.062 + 0.022 * f + 0.012 * rnd(i); list.push([new THREE.SphereGeometry(r * k, 10, 8).translate(Math.sin(a) * r * 0.62, -f * f * r * 0.42, Math.cos(a) * r * 0.6), i % 3 === 1 ? '#17151c' : color]); }
  const m = new THREE.Mesh(painted(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.5 })); list.forEach(([g]) => g.dispose()); return m;
}
