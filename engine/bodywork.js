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

/** Cuts triangles until no edge is longer than lim = [x, y, z]; a shared edge is always cut alike, so no cracks open. */
function cutUp(geo, lim, keep) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), at = names.map((n) => g.attributes[n]), size = at.map((a) => a.itemSize), P = names.indexOf('position'), out = names.map(() => []);
  const over = (a, b) => Math.max(Math.abs(a[P][0] - b[P][0]) / lim[0], Math.abs(a[P][1] - b[P][1]) / lim[1], Math.abs(a[P][2] - b[P][2]) / lim[2]);
  const mid = (a, b) => a.map((v, i) => v.map((q, j) => (q + b[i][j]) / 2)), put = (v) => v.forEach((q, i) => out[i].push(...q));
  const cut = (a, b, c, n) => {
    const e = [over(a, b), over(b, c), over(c, a)], m = Math.max(...e); if (m <= 1.001 || n > 16) { put(a); put(b); put(c); return; }
    if (e[0] === m) { const q = mid(a, b); cut(a, q, c, n + 1); cut(q, b, c, n + 1); } else if (e[1] === m) { const q = mid(b, c); cut(a, b, q, n + 1); cut(a, q, c, n + 1); } else { const q = mid(c, a); cut(a, b, q, n + 1); cut(q, b, c, n + 1); }
  };
  const read = (i) => at.map((a, j) => Array.from(a.array.slice(i * size[j], (i + 1) * size[j])));
  for (let i = 0; i < g.attributes.position.count; i += 3) { const v = [read(i), read(i + 1), read(i + 2)]; if (keep(v[0][P], v[1][P], v[2][P])) v.forEach(put); else cut(...v, 0); }
  const r = new THREE.BufferGeometry(); names.forEach((n, i) => r.setAttribute(n, new THREE.BufferAttribute(new Float32Array(out[i]), size[i]))); return r;
}

/** Shapes every mesh under `body` (before it is scaled). Meshes with a texture are bent but not cut. */
export function shapeBody(body, d) {
  const f = press(d), wx = d.W * 0.43, R = d.R, o = [0, 0, 0], q = [0, 0, 0], E = 0.004, J = new THREE.Matrix3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), inv = new THREE.Matrix4();
  const wheelAt = (x, y, z) => { const a = Math.abs(x), b = Math.abs(z) - d.wz; return a > wx - 0.15 && a < wx + 0.128 && (y - R) ** 2 + b * b < (R + 0.02) ** 2; };
  body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert();
  body.traverse((m) => {
    if (!m.isMesh) return;
    M.multiplyMatrices(inv, m.matrixWorld); const back = M.clone().invert(), own = m.parent === body;
    let g = m.geometry.clone().applyMatrix4(M); const isWheel = (a, b, c) => own && wheelAt(...a) && wheelAt(...b) && wheelAt(...c);
    g = m.material.map ? (g.index ? g.toNonIndexed() : g) : cutUp(g, m.material.userData.paint ? [0.26, 0.11, 0.2] : [0.3, 0.2, 0.35], isWheel);
    const p = g.attributes.position, no = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      if (isWheel(...[0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]))) continue;
      for (let j = i; j < i + 3; j++) {
        const x = p.getX(j), y = p.getY(j), z = p.getZ(j); f(x, y, z, o);
        if (no) { const c = []; for (let a = 0; a < 3; a++) { f(x + (a === 0 ? E : 0), y + (a === 1 ? E : 0), z + (a === 2 ? E : 0), q); c.push((q[0] - o[0]) / E, (q[1] - o[1]) / E, (q[2] - o[2]) / E); }
          J.fromArray(c).invert().transpose(); n.fromBufferAttribute(no, j).applyMatrix3(J).normalize(); no.setXYZ(j, n.x, n.y, n.z); }
        p.setXYZ(j, o[0], o[1], o[2]);
      }
    }
    m.geometry = g.applyMatrix4(back);
  });
}
