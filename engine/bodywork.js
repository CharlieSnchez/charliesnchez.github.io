// Ludo — Bodywork: rounds a car built from straight extrusions, as a press would (vehicle.curves).
//
// Every point of the car goes through one smooth function of its place (car axes: x = across, y = up, z = ahead, metres), so panels,
// glass, lights, chrome and doors stay joined: the flanks swell at the waistline and tuck in at the sill, the glasshouse leans inwards,
// the wings flare over the wheels, nose and tail narrow and curve seen from above, and the bonnet, the roof and the boot are crowned.
// Long flat triangles are cut first so there is something to bend; the normals follow the same function, so the paint shades smoothly.
// The wheels are left alone (they have to stay round).

import * as THREE from 'three';

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The press. d: { L, W, belt, top, wz (axles), cp (coupe), k (amount) } */
function press(d) {
  const hw = d.W / 2, h = d.L / 2, { belt, top, wz, k, cp } = d, waist = belt - 0.22;
  return (x, y, z, o) => {
    const u = Math.min(1.1, Math.abs(x) / hw), w = z / h, t = Math.max(0, (Math.abs(w) - 0.55) / 0.45), up = step(waist - 0.05, belt, y);
    const dy = Math.max(-1, Math.min(1, (y - waist) / 0.38));
    let sx = 1 - 0.05 * dy * dy;                                                                     // the flank's belly
    if (y > belt) sx -= (cp ? 0.17 : 0.11) * Math.min(1.15, (y - belt) / (top - belt));              // the glasshouse leans in
    for (const s of [-1, 1]) sx += (cp && s < 0 ? 0.055 : 0.035) * Math.exp(-(((z - s * wz) / 0.46) ** 2)) * step(0.3, 0.62, y) * (1 - step(belt - 0.06, belt + 0.1, y));   // wings over the wheels
    sx -= (w > 0 ? (cp ? 0.13 : 0.07) : (cp ? 0.1 : 0.06)) * t * t;                                   // narrower at both ends
    let ny = y - (cp ? 0.06 : 0.045) * u * u * up - (w > 0 ? (cp ? 0.07 : 0.035) : 0.02) * t * t * up;   // crowned tops, nose and tail falling away
    if (cp) ny += 0.055 * up * Math.exp(-(((w + 0.42) / 0.26) ** 2)) * u * u;                          // the hips over the rear wheels
    const nz = z - Math.sign(z) * (cp ? 0.16 : 0.1) * u * u * t;                                      // the ends curve, seen from above
    o[0] = x + (x * sx - x) * k; o[1] = y + (ny - y) * k; o[2] = z + (nz - z) * k; return o;
  };
}

/** Cuts triangles until no edge is longer than lim = [x, y, z]; a shared edge is always cut alike, so no cracks open. keep: triangles left whole. */
export function cutUp(geo, lim, keep = null, slack = 1.001, deep = 16) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), at = names.map((n) => g.attributes[n]), size = at.map((a) => a.itemSize), S = size.reduce((a, b) => a + b, 0);
  const P = size.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0), [lx, ly, lz] = lim, count = g.attributes.position.count;
  // every corner is S numbers in a row; v: a stack of corners (three for the triangle, one more for each cut on the way down)
  const v = new Float64Array(S * 64); let out = new Float32Array(count * S * 4), n = 0;
  const put = (a) => { if (n + S > out.length) { const o = new Float32Array(out.length * 2); o.set(out); out = o; } for (let i = 0; i < S; i++) out[n++] = v[a + i]; };
  const over = (a, b) => Math.max(Math.abs(v[a + P] - v[b + P]) / lx, Math.abs(v[a + P + 1] - v[b + P + 1]) / ly, Math.abs(v[a + P + 2] - v[b + P + 2]) / lz);
  const cut = (a, b, c, d) => {
    const e0 = over(a, b), e1 = over(b, c), e2 = over(c, a), m = Math.max(e0, e1, e2); if (m <= slack || d > deep) { put(a); put(b); put(c); return; }
    const q = (3 + d) * S, [s, t] = e0 === m ? [a, b] : e1 === m ? [b, c] : [c, a]; for (let i = 0; i < S; i++) v[q + i] = (v[s + i] + v[t + i]) / 2;
    if (e0 === m) { cut(a, q, c, d + 1); cut(q, b, c, d + 1); } else if (e1 === m) { cut(a, b, q, d + 1); cut(a, q, c, d + 1); } else { cut(a, b, q, d + 1); cut(q, b, c, d + 1); }
  };
  const p3 = (a) => [v[a + P], v[a + P + 1], v[a + P + 2]];
  for (let i = 0; i < count; i += 3) {
    for (let k = 0, o = 0; k < 3; k++) for (let j = 0; j < at.length; j++) for (let q = 0; q < size[j]; q++) v[o++] = at[j].array[(i + k) * size[j] + q];
    if (keep && keep(p3(0), p3(S), p3(2 * S))) { put(0); put(S); put(2 * S); } else cut(0, S, 2 * S, 0);
  }
  const r = new THREE.BufferGeometry(), N = n / S; let off = 0;
  names.forEach((name, j) => { const w = size[j], a = new Float32Array(N * w); for (let i = 0; i < N; i++) for (let q = 0; q < w; q++) a[i * w + q] = out[i * S + off + q]; off += w; r.setAttribute(name, new THREE.BufferAttribute(a, w)); });
  return r;
}

/** Two cars with the same panels share the work: what came out, by what went in. */
const DONE = new Map();
function keyOf(g, tag) {
  let h1 = 2166136261, h2 = 5381; const eat = (n) => { h1 = Math.imul(h1 ^ n, 16777619); h2 = (Math.imul(h2, 33) + n) | 0; };
  for (const name of Object.keys(g.attributes)) { const a = g.attributes[name].array; if (a instanceof Float32Array) { const u = new Int32Array(a.buffer, a.byteOffset, a.length); for (let i = 0; i < u.length; i++) eat(u[i]); } else for (let i = 0; i < a.length; i++) eat(a[i]); }
  if (g.index) for (let i = 0; i < g.index.count; i++) eat(g.index.array[i]);
  return `${tag}|${Object.keys(g.attributes)}|${g.attributes.position.count}|${h1}|${h2}`;
}

/** Shapes every mesh under `body` (before it is scaled). Meshes with a texture are bent but not cut. */
export function shapeBody(body, d) {
  const f = press(d), wx = d.W * 0.43, R = d.R, o = [0, 0, 0], q = [0, 0, 0], E = 0.004, J = new THREE.Matrix3(), c = new Array(9), n = new THREE.Vector3(), M = new THREE.Matrix4(), inv = new THREE.Matrix4();
  const wheelAt = (x, y, z) => { const a = Math.abs(x), b = Math.abs(z) - d.wz; return a > wx - 0.15 && a < wx + 0.128 && (y - R) ** 2 + b * b < (R + 0.02) ** 2; };
  body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
  body.traverse((m) => {
    if (!m.isMesh) return;
    M.multiplyMatrices(inv, m.matrixWorld); const back = M.clone().invert(), own = m.parent === body;
    let g = m.geometry.clone().applyMatrix4(M); const paint = !!m.material.userData.paint, key = keyOf(g, `${JSON.stringify(d)}|${own}|${paint}|${!!m.material.map}`), had = DONE.get(key);
    if (had) { m.geometry = had.clone().applyMatrix4(back); return; }
    const isWheel = (a, b, c) => own && wheelAt(...a) && wheelAt(...b) && wheelAt(...c);
    g = m.material.map ? (g.index ? g.toNonIndexed() : g) : cutUp(g, paint ? [0.26, 0.11, 0.2] : [0.3, 0.2, 0.35], isWheel);
    const p = g.attributes.position, no = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      if (isWheel(...[0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]))) continue;
      for (let j = i; j < i + 3; j++) {
        const x = p.getX(j), y = p.getY(j), z = p.getZ(j); f(x, y, z, o);
        if (no) { for (let a = 0; a < 3; a++) { f(x + (a === 0 ? E : 0), y + (a === 1 ? E : 0), z + (a === 2 ? E : 0), q); for (let b = 0; b < 3; b++) c[a * 3 + b] = (q[b] - o[b]) / E; }
          J.fromArray(c).invert().transpose(); n.fromBufferAttribute(no, j).applyMatrix3(J).normalize(); no.setXYZ(j, n.x, n.y, n.z); }
        p.setXYZ(j, o[0], o[1], o[2]);
      }
    }
    DONE.set(key, g); m.geometry = g.clone().applyMatrix4(back);
  });
}
