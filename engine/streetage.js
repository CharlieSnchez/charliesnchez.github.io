// Ludo — An old, lived-in street (street.age): the textures and shapes that weather the "street" prefab.
// Facades of planks, corrugated iron, stained plaster and brick; painted shutters, sliding doors and greengrocers; cracked asphalt; leafy plants.

import * as THREE from 'three';

const between = (r, a, b) => a + r() * (b - a);

/** Vertical streaks and blotches of dirt over a rectangle. */
function grime(g, r, x, y, w, h, n, alpha) {
  for (let i = 0; i < n; i++) { const sx = x + r() * w, sw = between(r, 2, 14), sh = h * between(r, 0.15, 0.9), sy = y + (r() < 0.6 ? 0 : r() * (h - sh)), gr = g.createLinearGradient(0, sy, 0, sy + sh);
    const c = r() < 0.7 ? '26,22,18' : '110,62,30'; gr.addColorStop(0, `rgba(${c},${alpha * between(r, 0.4, 1)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(sx, sy, Math.min(sw, x + w - sx), sh); }
}
/** Abstract glyphs (not real writing) in a column or a row. */
function glyphs(g, r, x, y, size, n, color, row = false) {
  g.fillStyle = color; const s = size * 0.8, t = Math.max(1, size * 0.11);
  for (let k = 0; k < n; k++) { const cx = x + (row ? k * size : 0), cy = y + (row ? 0 : k * size);
    for (let q = 0, m = 3 + ((r() * 3) | 0); q < m; q++) if (r() < 0.5) g.fillRect(cx + r() * s * 0.25, cy + r() * s, s * between(r, 0.5, 0.95), t); else g.fillRect(cx + r() * s, cy + r() * s * 0.25, t, s * between(r, 0.5, 0.95)); }
}

/** Upper floors, 4 bays wide; each row is one material: 0 planks · 1 corrugated iron · 2 stained plaster · 3 brick / tile. Returns [albedo, emissive] canvases. */
export function oldFacade(r, canvas, litShare) {
  const S = 1024, [c, g] = canvas(S, S), [e, ge] = canvas(S, S), B = S / 4; c.windows = [];   // windows: where each one is (0..1 of its bay, from the top left), for facade.js
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  for (let row = 0; row < 4; row++) {
    const y0 = row * B;
    g.save(); g.beginPath(); g.rect(0, y0, S, B); g.clip();
    g.fillStyle = '#d8d2c8'; g.fillRect(0, y0, S, B);
    if (row === 0) for (let x = 0; x < S; x += 21.333) { const v = between(r, 150, 225) | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, y0, 21, B); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y0, 2, B);
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(40,25,15,${between(r, 0.05, 0.2)})`; g.fillRect(x + 3 + r() * 15, y0, 1.5, B); } }
    if (row === 1) for (let x = 0; x < S; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#8d8f8c'); gr.addColorStop(0.4, '#eceae4'); gr.addColorStop(1, '#8d8f8c'); g.fillStyle = gr; g.fillRect(x, y0, 16, B); }
    if (row === 1) for (let k = 0; k < 7; k++) { const x = r() * S, w = between(r, 40, 130); g.fillStyle = `rgba(122,62,30,${between(r, 0.15, 0.4)})`; g.fillRect(x, y0 + r() * B * 0.6, w, B * between(r, 0.2, 0.5)); }
    if (row === 3) for (let y = 0; y < B; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < S; x += 32) { const v = between(r, 165, 230) | 0; g.fillStyle = `rgb(${v},${v - 10},${v - 16})`; g.fillRect(x + 1, y0 + y + 1, 30, 14); }
    grime(g, r, 0, y0, S, B, 46, row === 2 ? 0.34 : 0.26);
    if (row === 2) { g.strokeStyle = 'rgba(40,35,30,.45)'; g.lineWidth = 1.5; for (let k = 0; k < 7; k++) { let x = r() * S, y = y0 + r() * B; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) g.lineTo(x += between(r, -22, 22), y += between(r, 4, 26)); g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y0 + B - 7, S, 7);
    for (let b = 0; b < 4; b++) {
      const k = r(); if ((row === 0 && b === 0) || k < 0.22) continue;
      const ww = B * between(r, 0.46, 0.76), wh = B * (k < 0.4 ? 0.3 : 0.44), wx = b * B + (B - ww) / 2, wy = y0 + B * 0.2, lit = r() < litShare;
      const spot = { row, bay: b, x: (wx - b * B) / B, y: (wy - y0) / B, w: ww / B, h: wh / B, bars: false }; c.windows.push(spot);
      g.fillStyle = '#4e4a45'; g.fillRect(wx - 7, wy - 7, ww + 14, wh + 14);
      if (k > 0.86) { for (let y = 0; y < wh; y += 9) { g.fillStyle = y % 18 ? '#8f877a' : '#6f685d'; g.fillRect(wx, wy + y, ww, 9); } }   // storm shutter
      else { const gr = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gr.addColorStop(0, lit ? '#f6d295' : '#5a6a70'); gr.addColorStop(1, lit ? '#b57a3e' : '#141b1f'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        if (r() < 0.45) { g.fillStyle = lit ? 'rgba(255,236,205,.7)' : 'rgba(190,182,160,.65)'; g.fillRect(wx, wy, ww * between(r, 0.25, 0.6), wh); }
        g.fillStyle = '#4e4a45'; g.fillRect(wx + ww / 2 - 3, wy, 6, wh); if (lit) { ge.fillStyle = '#ffc98a'; ge.fillRect(wx, wy, ww, wh); } }
      if (r() < 0.45) { spot.bars = true; g.strokeStyle = '#2b2a28'; g.lineWidth = 3; for (let x = wx - 6; x <= wx + ww + 6; x += 13) { g.beginPath(); g.moveTo(x, wy + wh * 0.55); g.lineTo(x, wy + wh + 14); g.stroke(); } g.strokeRect(wx - 8, wy + wh * 0.55, ww + 16, wh * 0.45 + 14); }   // window railing
      grime(g, r, wx - 6, wy + wh + 8, ww + 12, B * 0.3, 6, 0.4);
    }
    g.restore();
  }
  g.fillStyle = '#cfc9bf'; g.fillRect(0, 0, 24, 24);   // solid faces
  return [c, e];
}

export const OLD_BAYS = 8;
/** Ground floors, 8 bays: painted and rusty shutters, sliding doors, a greengrocer, a mural, a bar's door, a brick front with posters, a garage. */
export function oldShops(r, canvas) {
  const B = 256, W = B * OLD_BAYS, H = 256, [c, g] = canvas(W, H), [e, ge] = canvas(W, H);
  g.fillStyle = '#a39a8c'; g.fillRect(0, 0, W, H); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const shutter = (x, w, a, b) => { for (let y = 40; y < H; y += 8) { g.fillStyle = a; g.fillRect(x, y, w, 8); g.fillStyle = b; g.fillRect(x, y + 5, w, 3); } };
  for (let i = 0; i < OLD_BAYS; i++) {
    const x = i * B + 10, w = B - 20, cx = x + w / 2; g.fillStyle = '#3a3531'; g.fillRect(x - 5, 34, w + 10, H);
    if (i === 0) { shutter(x, w, '#b9b29f', '#8c8676');   // a star burst painted on the shutter
      g.save(); g.translate(cx, 128); g.fillStyle = 'rgba(236,228,205,.95)'; g.beginPath(); for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2, q = k % 2 ? 26 : between(r, 58, 88); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.fillStyle = '#4a4238'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.fillStyle = '#d8562a'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore(); }
    if (i === 1) { g.fillStyle = '#5b4634'; g.fillRect(x, 40, w, H); for (const k of [0, 1]) { const dx = x + 8 + k * (w / 2); g.fillStyle = '#f0c988'; g.fillRect(dx, 54, w / 2 - 16, 130); ge.fillStyle = '#d99a50'; ge.fillRect(dx, 54, w / 2 - 16, 130); for (const q of [g, ge]) { q.fillStyle = q === g ? '#3b2c20' : '#000'; for (let y = 54; y < 184; y += 26) q.fillRect(dx, y, w / 2 - 16, 4); for (let xx = dx; xx < dx + w / 2 - 16; xx += 24) q.fillRect(xx, 54, 4, 130); } }   // lattice sliding doors
      for (let k = 0; k < 4; k++) { g.fillStyle = '#7e2320'; g.fillRect(x + 6 + k * (w - 12) / 4, 38, (w - 12) / 4 - 4, 48); ge.fillStyle = '#000'; ge.fillRect(x + 6 + k * (w - 12) / 4, 38, (w - 12) / 4 - 4, 48); glyphs(g, r, x + 18 + k * (w - 12) / 4, 46, 30, 1, '#efe4cf'); } }
    if (i === 2) { shutter(x, w, '#8a9088', '#646a64'); g.lineWidth = 7; g.lineCap = 'round'; for (const s of ['#c8402c', '#2d6f86']) { g.strokeStyle = s; g.beginPath(); let px = x + 26; g.moveTo(px, 170); while (px < x + w - 40) { const nx = px + between(r, 18, 34); g.bezierCurveTo(px + 4, between(r, 90, 130), nx - 4, between(r, 160, 210), nx, between(r, 120, 175)); px = nx; } g.stroke(); } }
    if (i === 3) { g.fillStyle = '#2f3430'; g.fillRect(x, 40, w, H); ge.fillStyle = '#5a3a18'; ge.fillRect(x, 40, w, 80);   // greengrocer: crates under a warm lamp
      g.fillStyle = '#d9a050'; g.fillRect(x, 40, w, 74); for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) { const bx = x + 4 + k * (w / 5), by = 112 + row * 46; g.fillStyle = '#7a5a36'; g.fillRect(bx, by + 18, w / 5 - 6, 26); const h = [12, 34, 96, 52, 4][(k + row * 2) % 5]; for (let q = 0; q < 9; q++) { g.fillStyle = `hsl(${h + r() * 12},70%,${between(r, 38, 58)}%)`; g.beginPath(); g.arc(bx + 7 + r() * (w / 5 - 20), by + 8 + r() * 13, 7, 0, 7); g.fill(); } } }
    if (i === 4) { g.fillStyle = '#c9c0ae'; g.fillRect(x, 40, w, H); g.fillStyle = '#d9692a'; g.beginPath(); g.moveTo(x + 40, H); g.quadraticCurveTo(x + 24, 80, cx + 10, 52); g.quadraticCurveTo(x + w - 20, 96, x + w - 46, H); g.fill(); g.fillStyle = '#f2b04a'; g.beginPath(); g.arc(cx - 8, 134, 34, 0, 7); g.fill(); g.fillStyle = '#2a211c'; g.beginPath(); g.ellipse(cx - 20, 130, 8, 13, 0, 0, 7); g.ellipse(cx + 10, 130, 8, 13, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#2a211c'; g.beginPath(); g.arc(cx - 6, 142, 20, 0.4, 2.6); g.stroke(); }   // a flame spirit on the wall
    if (i === 5) { g.fillStyle = '#5f4030'; g.fillRect(x, 40, w, H); g.fillStyle = '#8b9793'; g.fillRect(x + 14, 48, 100, H); g.fillStyle = '#1c2422'; g.fillRect(x + 26, 60, 76, 92); glyphs(g, r, x + 34, 74, 30, 2, '#e8e2d2', true); glyphs(g, r, x + 48, 112, 28, 1, '#e8e2d2'); g.fillStyle = '#d8d2c2'; g.fillRect(x + 134, 56, 88, 110); g.strokeStyle = '#2c2925'; g.lineWidth = 5; for (let y = 64; y < 162; y += 12) { g.beginPath(); g.moveTo(x + 140, y); g.lineTo(x + 216, y); g.stroke(); } g.beginPath(); g.moveTo(x + 140, 62); g.lineTo(x + 216, 160); g.moveTo(x + 216, 62); g.lineTo(x + 140, 160); g.stroke(); }   // a bar's door and barred window
    if (i === 6 || i === 5) for (let y = 184; y < H; y += 12) for (let bx = (y / 12) % 2 ? 0 : -14; bx < w; bx += 28) { if (i === 5 && bx < 118) continue; g.fillStyle = `hsl(14,38%,${between(r, 24, 38)}%)`; g.fillRect(x + Math.max(0, bx) + 1, y + 1, 26, 10); }
    if (i === 6) { g.fillStyle = '#b9ad98'; g.fillRect(x, 40, w, 144); for (let k = 0; k < 7; k++) { const pw = between(r, 34, 54), px = x + 8 + r() * (w - pw - 16), py = between(r, 46, 104), h = r() * 360; g.fillStyle = `hsl(${h},35%,${between(r, 45, 75)}%)`; g.fillRect(px, py, pw, pw * 1.4); g.fillStyle = 'rgba(30,20,20,.6)'; g.beginPath(); g.arc(px + pw / 2, py + pw * 0.55, pw * 0.26, 0, 7); g.fill(); glyphs(g, r, px + 4, py + pw * 1.05, pw * 0.28, 3, '#f4eedd', true); } }   // posters over brick
    if (i === 7) { shutter(x, w, '#5f5a50', '#3f3b34'); g.fillStyle = '#171614'; g.fillRect(x + w * 0.55, 60, w * 0.38, H); }
    grime(g, r, x - 6, 30, w + 12, H - 30, 26, 0.5);
    g.fillStyle = 'rgba(20,16,12,.4)'; g.fillRect(i * B, H - 14, B, 14);
  }
  g.fillStyle = '#7d7466'; g.fillRect(0, 0, W, 32); grime(g, r, 0, 0, W, 60, 80, 0.4);
  return [c, e];
}

/** 16 × 16 m of worn asphalt and paving (multiplies the ground's colours): patches, cracks, stains, a manhole. */
export function oldGround(r, canvas) {
  const S = 1024, [c, g] = canvas(S, S); g.fillStyle = '#d6d2ca'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 9; k++) { const v = between(r, 120, 215) | 0; g.fillStyle = `rgba(${v},${v},${v},.55)`; g.fillRect(r() * S, r() * S, between(r, 60, 190), between(r, 80, 300)); }
  for (let k = 0; k < 40; k++) { const x = r() * S, y = r() * S, q = between(r, 20, 110), gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(30,28,26,${between(r, 0.12, 0.4)})`); gr.addColorStop(1, 'rgba(30,28,26,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let k = 0; k < 9000; k++) { const v = r() < 0.5 ? 40 : 250; g.fillStyle = `rgba(${v},${v},${v},.13)`; g.fillRect(r() * S, r() * S, 2, 2); }
  g.strokeStyle = 'rgba(25,23,22,.6)'; for (let k = 0; k < 26; k++) { let x = r() * S, y = r() * S, a = r() * 7; g.lineWidth = between(r, 1, 2.6); g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 12; q++) { a += between(r, -0.7, 0.7); g.lineTo(x += Math.cos(a) * 16, y += Math.sin(a) * 16); } g.stroke(); }
  for (const [mx, my] of [[70, 300], [954, 790]]) { g.fillStyle = '#5b5752'; g.beginPath(); g.arc(mx, my, 25, 0, 7); g.fill(); g.strokeStyle = '#26231f'; g.lineWidth = 3; for (const q of [25, 19, 12, 6]) { g.beginPath(); g.arc(mx, my, q, 0, 7); g.stroke(); } }
  return c;
}

/** A leafy bush of radius ~1: a dark core and leaves all over it (vertex colours, soft outward normals). */
export function bushGeometry(r, leaves = 76, bare = false) {   // bare: only the leaves, bigger (ivy: a wall is behind)
  const pos = [], nor = [], col = [], put = (v, n, k) => { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(k, k, k * 0.95); };
  const core = new THREE.IcosahedronGeometry(0.78, 0).attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  if (!bare) for (let i = 0; i < core.count; i++) { v.fromBufferAttribute(core, i); n.copy(v).normalize(); put(v, n, 0.55); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < leaves; i++) {
    const y = 1 - 2 * (i + 0.5) / leaves, f = i * 2.39996, q = Math.sqrt(1 - y * y); n.set(Math.cos(f) * q, y, Math.sin(f) * q);
    up.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); a.crossVectors(n, up).normalize().addScaledVector(n, between(r, 0.1, 0.7)).normalize(); b.crossVectors(n, a).normalize();
    const o = n.clone().multiplyScalar(between(r, 0.68, 0.98)), len = between(r, 0.24, 0.42) * (bare ? 1.7 : 1), wd = len * 0.34, k = between(r, 0.5, 1.05);
    const P = [o, o.clone().addScaledVector(a, len * 0.5).addScaledVector(b, wd), o.clone().addScaledVector(a, len), o.clone().addScaledVector(a, len * 0.5).addScaledVector(b, -wd)];
    for (const j of [0, 1, 2, 0, 2, 3]) put(P[j], n, k * (j === 2 ? 1.15 : 1));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

/** Things left on the road, unit-sized (base at 0, within ±0.5): crate · bin · barrier · cone. */
export function obstacleGeometry(kind, builder) {
  const b = builder(), T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), C = (h) => new THREE.Color(h);
  const turn = (prof, n, color) => prof.slice(0, -1).forEach(([q0, y0], i) => { const [q1, y1] = prof[i + 1]; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, c = (k + 1) / n * Math.PI * 2, P = (q, y, t) => new THREE.Vector3(Math.cos(t) * q, y, -Math.sin(t) * q); b.quad(P(q0, y0, a), P(q0, y0, c), P(q1, y1, c), P(q1, y1, a), color(i, k)); } });
  if (kind === 0) {   // two bottle crates
    for (const [y, h] of [[0, '#d9a21c'], [0.5, '#c23a24']]) { b.box(T(0, y, 0), 0.92, 0.48, 0.92, C(h).multiplyScalar(0.55)); for (const q of [0.02, 0.2, 0.38]) b.box(T(0, y + q, 0), 1, 0.1, 1, C(h)); for (const sx of [-0.45, 0.45]) for (const sz of [-0.45, 0.45]) b.box(T(sx, y, sz), 0.1, 0.48, 0.1, C(h)); }
  } else if (kind === 1) turn([[0.36, 0], [0.45, 0.8], [0.5, 0.8], [0.5, 0.86], [0.42, 0.93], [0.1, 0.98], [0, 1]], 14, (i, k) => C(i === 0 ? (k % 2 ? '#8b959a' : '#a9b3b7') : '#bcc5c8'));   // a ribbed metal bin
  else if (kind === 2) { for (const sx of [-0.44, 0.44]) { b.box(T(sx, 0, 0), 0.04, 1, 0.18, C('#d9d6d0')); b.box(T(sx, 0, 0), 0.06, 0.06, 1, C('#8c8a86')); } for (const y of [0.42, 0.74]) for (let k = 0; k < 8; k++) b.box(T(-0.5 + (k + 0.5) / 8, y, 0), 1 / 8, 0.17, 0.12, C(k % 2 ? '#1c1c1c' : '#f2c01e')); }
  else { b.box(T(0, 0, 0), 1, 0.06, 1, C('#e4571a')); turn([[0.36, 0.05], [0.26, 0.38], [0.18, 0.62], [0.07, 1], [0, 1]], 12, (i) => C(i === 1 ? '#f4efe6' : '#f0621c')); }
  return b.geometry();
}
