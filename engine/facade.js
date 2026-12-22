// Ludo — Volume for old façades: what a painted texture cannot do. Window frames, sills, little roofs and iron bars right where
// oldFacade() painted its windows, battens on planks, tiled eaves, shop posts, shutter housings, awning valances, cables and meters.
//
// Every function takes `b` (street.js's builder), `mk(x, y, z)` → the matrix of a local frame (origin in the middle of the façade's
// foot, x along it, +z towards the street) and `s` (the texture square of a solid face). Boxes leave out the faces nobody can see.

import * as THREE from 'three';

const NEAR = (s) => (k) => (k === 'back' ? null : s);
const col = (h) => new THREE.Color(h);

/** One storey: w wide, `story` tall from y, its front at z. uq (0..1): where its texture starts, bays: how many it shows, mat: its row; windows: oldFacade's list. */
export function storeyVolume(b, mk, s, { w, y, z, uq, bays, mat, story, wall, windows, r, k = 1 }) {
  const cell = w / bays, first = Math.round(uq * 4), frame = mat === 0 ? wall.clone().multiplyScalar(0.62) : col('#5a554e'), open = [];
  for (let i = 0; i < bays; i++) {
    const q = windows?.find((v) => v.row === mat && v.bay === (first + i) % 4); if (!q) continue;
    const cx = -w / 2 + (i + q.x + q.w / 2) * cell, ww = q.w * cell, y1 = y + (1 - q.y) * story, wh = q.h * story, y0 = y1 - wh; open.push([cx - ww / 2 - 0.1, cx + ww / 2 + 0.1]);
    for (const sx of [-1, 1]) b.box(mk(cx + sx * (ww / 2 + 0.03), y0 - 0.05, z + 0.05), 0.08, wh + 0.1, 0.1, frame, NEAR(s));
    b.box(mk(cx, y1, z + 0.05), ww + 0.14, 0.08, 0.1, frame, NEAR(s)); b.box(mk(cx, y0 - 0.08, z + 0.09), ww + 0.24, 0.07, 0.18, frame.clone().multiplyScalar(1.25), NEAR(s));
    b.box(mk(cx, y0, z + 0.03), 0.05, wh, 0.05, frame, NEAR(s));
    if (r() < 0.55 * k) b.box(mk(cx, y1 + 0.12, z + 0.2).multiply(new THREE.Matrix4().makeRotationX(0.42)), ww + 0.36, 0.045, 0.46, frame.clone().lerp(col('#6d6a66'), 0.4), () => s);   // a little roof
    if (q.bars || r() < 0.25 * k) {   // iron bars, out from the wall, in front of the lower half
      const iron = col(r() < 0.5 ? '#3a3a38' : '#8a8f8e'), n = Math.max(3, Math.round(ww / 0.14)), bh = wh * 0.5, bz = z + 0.24;
      for (let j = 0; j <= n; j++) b.box(mk(cx - ww / 2 + (ww * j) / n, y0 - 0.06, bz), 0.022, bh, 0.022, iron, NEAR(s));
      for (const h of [0, bh]) { b.box(mk(cx, y0 - 0.08 + h, bz), ww + 0.06, 0.035, 0.035, iron, NEAR(s)); for (const sx of [-1, 1]) b.box(mk(cx + (sx * ww) / 2, y0 - 0.08 + h, z + 0.12), 0.03, 0.03, 0.26, iron, NEAR(s)); }
    }
  }
  if (mat === 0) {   // planks: a batten over every other joint, none across a window
    const n = Math.round(w / 0.42), wood = wall.clone().multiplyScalar(0.8);
    for (let i = 0; i <= n; i++) { const x = -w / 2 + (w * i) / n; if (open.some(([a, c]) => x > a && x < c)) continue; b.box(mk(x, y, z + 0.02), 0.055, story, 0.045, wood.clone().multiplyScalar(0.85 + r() * 0.3), NEAR(s)); }
  }
  for (const sx of [-1, 1]) b.box(mk(sx * (w / 2 - 0.05), y, z + 0.03), 0.13, story, 0.09, wall.clone().multiplyScalar(0.7), NEAR(s));   // corner posts
  b.box(mk(0, y - 0.07, z + 0.05), w + 0.06, 0.15, 0.12, wall.clone().multiplyScalar(0.62), NEAR(s));                                    // the band between storeys
}

/** A tiled eave w wide: its top line at height y, leaning out `out` m over the street and `back` m up the roof; ribs of round tiles run down it. */
export function eaveVolume(b, mk, s, { w, y, out = 0.7, back = 1.3, slope = 0.4, color, rafters = true, r, fine = b }) {
  const len = out + back, m = mk(0, y, out - len / 2).multiply(new THREE.Matrix4().makeRotationX(slope)), T = (x, yy, zz) => m.clone().multiply(new THREE.Matrix4().makeTranslation(x, yy, zz));
  b.box(T(0, 0, 0), w, 0.07, len, color, () => s);
  under(b, m, w, len, color.clone().multiplyScalar(0.45), s);
  const n = Math.max(2, Math.round(w / 0.3)); for (let i = 0; i <= n; i++) fine.box(T(-w / 2 + (w * i) / n, 0.07, 0.01), 0.1, 0.055, len + 0.04, color.clone().multiplyScalar(0.8 + r() * 0.4), NEAR(s));
  b.box(T(0, -0.05, len / 2), w + 0.04, 0.12, 0.06, color.clone().multiplyScalar(0.6), () => s);   // its edge
  if (rafters) { const k = Math.max(2, Math.round(w / 0.7)); for (let i = 0; i <= k; i++) fine.box(T(-w / 2 + 0.05 + ((w - 0.1) * i) / k, -0.09, len / 2 - out / 2), 0.07, 0.09, out, col('#4a3a2e'), () => s); }
}
/** The underside of a slab (the builder's boxes have none): seen from the street. */
function under(b, m, w, d, c, s) { const P = (x, z) => new THREE.Vector3(x, -0.002, z).applyMatrix4(m); b.quad(P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2), c, s); }

/** The ground floor: posts at both ends, the housing of the rolling shutter, a stone plinth on both sides of the door. */
export function shopVolume(b, mk, s, { w, y, h, wall, bays = 1 }) {
  const post = wall.clone().multiplyScalar(0.6);
  for (let i = 0; i <= bays; i++) b.box(mk(-w / 2 + 0.07 + ((w - 0.14) * i) / bays, y - 0.3, 0.05), 0.15, h + 0.3, 0.14, post, NEAR(s));
  b.box(mk(0, y + h - 0.42, 0.1), w, 0.36, 0.24, post.clone().lerp(col('#7c7a74'), 0.4), () => s);
  b.box(mk(0, y - 0.3, 0.09), w, 0.38, 0.2, col('#77736b'), NEAR(s));
}

/** What hangs from an awning: a valance (the same stripes) and two arms. pm: the awning's own frame, aw: its width, stripes: its colours. */
export function awningVolume(b, pm, s, { aw, out = 1.2, stripes }) {
  const T = (x, y, z) => pm.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), n = Math.max(stripes.length > 1 ? 4 : 1, stripes.length > 1 ? Math.round(aw / 0.4) : 1);
  for (let k = 0; k < n; k++) b.box(T(-aw / 2 + ((k + 0.5) * aw) / n, -0.2, out / 2), aw / n, 0.23, 0.025, col(stripes[k % stripes.length]).multiplyScalar(0.92), () => s);
  under(b, pm, aw, out, col(stripes[0]).multiplyScalar(0.55), s);
  for (const sx of [-1, 1]) b.beam(new THREE.Vector3(sx * (aw / 2 - 0.08), -0.02, out / 2 - 0.05).applyMatrix4(pm), new THREE.Vector3(sx * (aw / 2 - 0.08), -0.62, -out / 2 + 0.1).applyMatrix4(pm), 0.04, col('#4c4d4c'), s);
}

/** A balcony's railing: bars and a handrail on three sides. */
export function railingVolume(b, mk, s, { x, y, w, z0, z1, h = 0.95, color }) {
  const c = col(color), n = Math.round(w / 0.16), side = Math.max(2, Math.round((z1 - z0) / 0.16));
  for (let i = 0; i <= n; i++) b.box(mk(x - w / 2 + (w * i) / n, y, z1), 0.025, h, 0.025, c, NEAR(s));
  for (const sx of [-1, 1]) for (let i = 0; i < side; i++) b.box(mk(x + (sx * w) / 2, y, z0 + ((z1 - z0) * i) / side), 0.025, h, 0.025, c, NEAR(s));
  for (const hh of [0.06, h]) { b.box(mk(x, y + hh, z1), w + 0.05, 0.05, 0.055, c, () => s); for (const sx of [-1, 1]) b.box(mk(x + (sx * w) / 2, y + hh, (z0 + z1) / 2), 0.05, 0.05, z1 - z0, c, () => s); }
}

/** Cables stapled along the wall, a meter box and its conduit. */
export function wiringVolume(b, mk, s, { w, y, z = 0.08, top, r }) {
  const P = (x, yy, zz) => new THREE.Vector3(0, 0, 0).applyMatrix4(mk(x, yy, zz)), dark = col('#26282a');
  for (let k = 0, n = 1 + ((r() * 3) | 0); k < n; k++) { const yy = y - 0.12 * k; let p = P(-w / 2, yy, z); for (let i = 1; i <= 5; i++) { const q = P(-w / 2 + (w * i) / 5, yy - (i < 5 ? r() * 0.12 : 0), z); b.beam(p, q, 0.028, dark, s); p = q; } }
  const x = (r() - 0.5) * (w - 1), my = y - 1.5; b.box(mk(x, my, z + 0.04), 0.3, 0.42, 0.18, col('#b9b7ae'), NEAR(s)); b.box(mk(x, my + 0.1, z + 0.14), 0.16, 0.16, 0.03, col('#5b6a6c'), NEAR(s));
  b.beam(P(x, my + 0.4, z), P(x, Math.min(top, my + 1.6), z), 0.045, col('#6f7170'), s);
}
