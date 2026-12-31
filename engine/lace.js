// Ludo — lace: floral lace painted on a cloth, for seat covers, doilies and tablecloths.
//
// The flowers are painted over the colour of what lies under them, so the cloth is opaque: only its scalloped outer edge is cut out.
// (Real holes would alias, and every one of them would get a black line from the outline pass.)
//   laceTexture(ink, ground, shape)   shape: drape (scallops on both sides and the bottom) · band (bottom only, tiles sideways) · round
//   drapeGeometry(w, h, d, …)         a cloth hung over the top of a seat back: down the front, round the top, down the back

import * as THREE from 'three';

const TAU = Math.PI * 2, cache = new Map();

export function laceTexture(ink = '#efe9dc', ground = '#5a1024', shape = 'drape') {
  const key = ink + ground + shape; if (cache.has(key)) return cache.get(key);
  const W = 1024, H = shape === 'round' ? 1024 : shape === 'band' ? 256 : 720, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const disc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const ring = (x, y, r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  const petal = (x, y, a, l, w, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, l * 0.52, w, a, 0, TAU); c.fill(); };
  const vein = (x, y, a, r0, r1, w) => { c.strokeStyle = ground; c.lineWidth = w; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.stroke(); };
  const rose = (x, y, r, a0) => {   // two rows of petals parted by the ground, a ringed heart
    const n = 7; disc(x, y, r * 0.8, ink);
    for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; petal(x, y, a, r, r * 0.3, ink); }
    for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; vein(x, y, a, r * 0.6, r * 0.88, 2); vein(x, y, a + Math.PI / n, r * 0.46, r * 0.95, 3.5); }
    ring(x, y, r * 0.44, 3, ground); for (let i = 0; i < 6; i++) vein(x, y, a0 + i / 6 * TAU, r * 0.2, r * 0.4, 2.5);
    ring(x, y, r * 0.18, 2.5, ground);
  };
  const sprig = (x, y, a, l) => {   // a curled stem with leaves on both sides
    c.strokeStyle = ink; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y);
    const bend = rnd() < 0.5 ? 1 : -1; let px = x, py = y, d = a;
    for (let i = 1; i <= 6; i++) { d += bend * 0.24; px += Math.cos(d) * l / 6; py += Math.sin(d) * l / 6; c.lineTo(px, py); }
    c.stroke(); px = x; py = y; d = a;
    for (let i = 1; i <= 6; i++) { d += bend * 0.24; px += Math.cos(d) * l / 6; py += Math.sin(d) * l / 6; for (const s of [-1, 1]) petal(px, py, d + s * 0.95, l * 0.2, l * 0.055, ink); }
    disc(px, py, l * 0.07, ink);
  };
  c.fillStyle = ground; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.3; c.strokeStyle = ink; c.lineWidth = 1.5;   // the net
  for (let i = -H; i < W + H; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + H, H); c.moveTo(i, 0); c.lineTo(i - H, H); c.stroke(); }
  c.globalAlpha = 1;
  // flowers in staggered rows, sprigs in between; drawn again a width away so that a band tiles
  const S = 1024 / 11, rows = Math.ceil(H / S) + 1, wraps = shape === 'band' ? [0, W, -W] : [0], items = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < 11; i++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * S + (rnd() - 0.5) * 18, y = j * S * 0.9 + (rnd() - 0.5) * 18;
    items.push({ x, y, r: 27 + rnd() * 15, a: rnd() * TAU, s: [0, 1, 2, 3].map((k) => k / 4 * TAU + rnd() * 0.8) });
  }
  for (const q of items) for (const o of wraps) { const keep = seed; for (const a of q.s) sprig(q.x + o + Math.cos(a) * q.r * 0.9, q.y + Math.sin(a) * q.r * 0.9, a, 48); seed = keep; }
  for (const q of items) for (const o of wraps) { disc(q.x + o, q.y, q.r * 1.1, ground); rose(q.x + o, q.y, q.r, q.a); }
  // the edge: a row of scallops (a fan with eyelets each), and outside them the cloth is cut away
  const R = 25, edge = [];   // scallop centres and the direction they face
  if (shape === 'round') { const n = 58, q = W / 2 - R - 2; for (let i = 0; i < n; i++) { const a = i / n * TAU; edge.push([W / 2 + Math.cos(a) * q, H / 2 + Math.sin(a) * q, a]); } }
  else {
    const n = 22, d = W / n; for (let i = 0; i < n; i++) edge.push([(i + 0.5) * d, H - R - 2, Math.PI / 2]);
    if (shape === 'drape') for (let y = H - R - 2 - d; y > -R; y -= d) edge.push([R + 2, y, Math.PI], [W - R - 2, y, 0]);
  }
  const body = (inset) => {
    c.beginPath();
    if (shape === 'round') c.arc(W / 2, H / 2, W / 2 - R - inset, 0, TAU); else if (shape === 'band') c.rect(0, 0, W, H - R - inset); else c.rect(R + inset, 0, W - 2 * (R + inset), H - R - inset);
  };
  c.strokeStyle = ground; c.lineWidth = 18; body(32); c.stroke(); c.strokeStyle = ink; c.lineWidth = 4; body(25); c.stroke(); body(39); c.stroke();   // a ribbon inside the scallops
  for (const [x, y, a] of edge) {
    disc(x, y, R, ink); ring(x, y, R * 0.7, 3, ground); disc(x, y, R * 0.3, ground); disc(x, y, R * 0.16, ink);
    for (let k = -2; k <= 2; k++) disc(x + Math.cos(a + k * 0.5) * R * 0.85, y + Math.sin(a + k * 0.5) * R * 0.85, 2.6, ground);
  }
  c.globalCompositeOperation = 'destination-in'; c.fillStyle = '#fff'; body(2);
  for (const [x, y] of edge) { c.moveTo(x + R, y); c.arc(x, y, R, 0, TAU); } c.fill();
  c.globalCompositeOperation = 'destination-over'; c.globalAlpha = 0.004; c.fillStyle = ink; c.fillRect(0, 0, W, H);   // the cut-away part keeps the ink's colour: no dark fringe when it is minified
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (shape === 'band') t.wrapS = THREE.RepeatWrapping;
  cache.set(key, t); return t;
}

/** A painted sky for a window: clear above, soft heaped clouds along the bottom, lit from the right. */
export function cloudTexture(sky = '#86b3c4', lit = '#ffffff') {
  const key = 'clouds' + sky + lit; if (cache.has(key)) return cache.get(key);
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const A = new THREE.Color(sky), B = new THREE.Color(lit), mix = (k, d = 1) => '#' + A.clone().lerp(B, k).multiplyScalar(d).getHexString(), rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(0, 0.92)); g.addColorStop(0.55, mix(0.06)); g.addColorStop(1, mix(0.4)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const puff = (x, y, r, col, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(col, a)); q.addColorStop(0.55, rgba(col, a * 0.7)); q.addColorStop(1, rgba(col, 0)); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = H * (0.3 + rnd() * 0.5); c.save(); c.translate(x, y); c.rotate(-0.35); c.scale(3.5, 0.5); puff(0, 0, 26 + rnd() * 30, mix(0.6), 0.16); c.restore(); }   // wisps
  for (let k = 0; k < 9; k++) { const cx = (k + rnd() * 0.8) * W / 8.5, top = H * (0.62 + rnd() * 0.16), n = 34; for (let i = 0; i < n; i++) { const u = i / n, x = cx + (rnd() - 0.5) * 190 * (0.35 + u), y = top + u * H * 0.42, r = 20 + rnd() * 34; puff(x, y + 9, r, mix(0.35, 0.86), 0.5); puff(x + r * 0.22, y - r * 0.2, r * 0.8, mix(0.75 + rnd() * 0.25), 0.55 * (1 - u * 0.5)); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; cache.set(key, t); return t;
}

/** The cloth over a seat back: w wide, hanging h down from the top of a back d thick (origin: the middle of the top). u runs across, v from the hem (0) to the top (1). */
export function drapeGeometry(w, h, d, sag = 0.004) {
  const r = d / 2, path = [], N = 12, M = 15;   // [y, z] down the front, over the top (nearly square: the back under it has square corners), down the back
  for (let i = 0; i <= 4; i++) path.push([-h + (h - r) * i / 4, r]);
  for (let i = 1; i < N; i++) { const a = i / N * Math.PI, k = Math.cos(a); path.push([-r + Math.sin(a) ** (1 / 3) * r, Math.sign(k) * Math.abs(k) ** (1 / 3) * r]); }
  for (let i = 4; i >= 0; i--) path.push([-h + (h - r) * i / 4, -r]);
  const run = [0]; path.forEach(([y, z], j) => { if (j) run.push(run[j - 1] + Math.hypot(y - path[j - 1][0], z - path[j - 1][1])); });
  const half = run[run.length - 1] / 2, pos = [], uv = [], idx = [];
  path.forEach(([y, z], j) => {
    const v = 1 - Math.abs(run[j] / half - 1);
    for (let i = 0; i <= M; i++) {   // the sides sag a little and the hem ripples
      const u = i / M; pos.push((u - 0.5) * w, y - sag * Math.abs(u * 2 - 1) ** 4, z + Math.sign(z) * 0.004 * Math.sin(u * Math.PI * 5) * (1 - v)); uv.push(u, v);
      if (j && i) { const b = j * (M + 1) + i, a = b - M - 1; idx.push(a - 1, a, b - 1, a, b, b - 1); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
