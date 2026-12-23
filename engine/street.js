// Ludo — "street" prefab: a Japanese back street generated from a seed.
// Low buildings with shopfronts, vertical signs, balconies and AC units, utility poles with sagging wires,
// stairs where the ground climbs steeply, and obstacles on the road that a logic sheet can hit.
//
// Everything follows the same centre line as the road prefab:  x = amplitude · calm(z) · sin(2π · z / wavelength)
// and the height profile (param "profile", "z:y" pairs, linear in between). Obstacle i sits at
//   z = obstacleStart + i · obstacleGap,   x = centre(z) + side(i) · obstacleOffset,
//   side(i) = fract(sin((i + 1) · 12.9898) · 43758.5453) < 0.5 ? -1 : 1
// so a sheet can use the same formulas to know where the street and the obstacles are.

import * as THREE from 'three';
import { storeyVolume, eaveVolume, shopVolume, awningVolume, railingVolume, wiringVolume } from './facade.js';
import { oldFacade, oldShops, oldGround, bushGeometry, obstacleGeometry, OLD_BAYS } from './streetage.js';

const rng = (seed) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const obstacleSide = (i) => { const s = Math.sin((i + 1) * 12.9898) * 43758.5453; return s - Math.floor(s) < 0.5 ? -1 : 1; };

const FINE = 70;   // m: how near the small volume of a façade is drawn

/** Triangles with colour + uv, built face by face (one draw per material). */
function builder() {
  const pos = [], col = [], uv = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
  const api = {
    quad(a, b, c, d, color, t = [0, 0, 1, 1]) {   // a b c d counter-clockwise seen from outside · t = [u0, v0, u1, v1, rotated]
      const U = t[4] ? [[t[0], t[1]], [t[0], t[3]], [t[2], t[3]], [t[2], t[1]]] : [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]];
      for (const k of [0, 1, 2, 0, 2, 3]) { const v = [a, b, c, d][k]; pos.push(v.x, v.y, v.z); col.push(color.r, color.g, color.b); uv.push(U[k][0], U[k][1]); }
    },
    /** A box w × h × d in a local frame m (origin at the bottom centre; +z = the front). uvs(face, w, h, d) → [u0, v0, u1, v1, rot]. */
    box(m, w, h, d, color, uvs = () => [0, 0, 1, 1]) {
      const x = w / 2, z = d / 2, P = (px, py, pz) => new THREE.Vector3(px, py, pz).applyMatrix4(m);
      const F = {
        front: [P(-x, 0, z), P(x, 0, z), P(x, h, z), P(-x, h, z)], back: [P(x, 0, -z), P(-x, 0, -z), P(-x, h, -z), P(x, h, -z)],
        right: [P(x, 0, z), P(x, 0, -z), P(x, h, -z), P(x, h, z)], left: [P(-x, 0, -z), P(-x, 0, z), P(-x, h, z), P(-x, h, -z)],
        top: [P(-x, h, z), P(x, h, z), P(x, h, -z), P(-x, h, -z)],
      };
      for (const [k, q] of Object.entries(F)) { const t = uvs(k, w, h, d); if (t) api.quad(...q, color, t); }
    },
    /** A beam of square section s between two points. */
    beam(p0, p1, s, color, t) {
      const dir = new THREE.Vector3().subVectors(p1, p0), len = dir.length(); if (len < 1e-4) return;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      api.box(new THREE.Matrix4().compose(p0, q, new THREE.Vector3(1, 1, 1)), s, len, s, color, t ? () => t : undefined);
    },
    /** A round tube between two points (6 sides, open ends). */
    tube(p0, p1, rad, color, t = [0, 0, 1, 1], n = 6) {
      const d = new THREE.Vector3().subVectors(p1, p0); if (d.length() < 1e-4) return; d.normalize();
      const a = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), c = new THREE.Vector3().crossVectors(d, a);
      const P = (o, i) => o.clone().addScaledVector(a, Math.cos(i / n * Math.PI * 2) * rad).addScaledVector(c, Math.sin(i / n * Math.PI * 2) * rad);
      for (let i = 0; i < n; i++) api.quad(P(p0, i), P(p0, i + 1), P(p1, i + 1), P(p1, i), color, t);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals(); return g;
    },
    /** The same triangles in pieces `len` m long (z), so the camera and the shadows only draw the stretch they see. */
    pieces(len) {
      const by = new Map(), full = api.geometry(), n = full.attributes.normal.array;
      for (let i = 0; i < pos.length; i += 9) { const k = Math.floor((pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3 / len); (by.get(k) || by.set(k, []).get(k)).push(i / 9); }
      return [...by.values()].map((list) => { const g = new THREE.BufferGeometry();
        for (const [name, src, w] of [['position', pos, 3], ['normal', n, 3], ['color', col, 3], ['uv', uv, 2]]) { const a = new Float32Array(list.length * 3 * w); list.forEach((t, j) => { for (let q = 0; q < 3 * w; q++) a[j * 3 * w + q] = src[t * 3 * w + q]; }); g.setAttribute(name, new THREE.BufferAttribute(a, w)); }
        return g; });
    },
    get empty() { return pos.length === 0; },
  };
  void A; void B; void C; void D;
  return api;
}

/* ---------- painted textures (canvas, generated once per seed) ---------- */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/** Street textures shared by every street with the same key (seed, lit share, sign ink): built once, freed with the last user. */
const TEXTURES = new Map();
function sharedTextures(key, make) {
  let e = TEXTURES.get(key);
  if (!e) { e = { list: make(), users: 0 }; TEXTURES.set(key, e); }
  e.users++;
  return { list: e.list, release() { if (--e.users <= 0) { e.list.forEach((t) => t.dispose()); TEXTURES.delete(key); } } };
}

/** Upper floors: 4 bays × 4 storeys. Returns [albedo, emissive]. The top-left 16 px stay plain wall (solid faces use them). */
function facadeTextures(seed, litShare) {
  const r = rng(seed + 11), S = 512, [c, g] = canvas(S, S), [e, ge] = canvas(S, S);
  g.fillStyle = '#e6e2da'; g.fillRect(0, 0, S, S); ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const bw = S / 4, bh = S / 4;
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const x0 = col * bw, y0 = row * bh;
    g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(x0, y0 + bh - 10, bw, 10);            // floor band
    g.fillStyle = 'rgba(0,0,0,0.04)'; g.fillRect(x0, y0, 3, bh);
    const kind = r(), ww = bw * (0.55 + r() * 0.25), wh = bh * (kind < 0.2 ? 0.38 : 0.5), wx = x0 + (bw - ww) / 2, wy = y0 + bh * 0.2;
    if (row === 0 && col === 0) continue;   // plain corner for solid faces
    g.fillStyle = '#9a9690'; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);                 // frame
    const lit = r() < litShare, curtain = r() < 0.4;
    const grd = g.createLinearGradient(wx, wy, wx + ww, wy + wh); grd.addColorStop(0, lit ? '#f7d7a0' : '#3b4a57'); grd.addColorStop(1, lit ? '#b98450' : '#1a2229');
    g.fillStyle = grd; g.fillRect(wx, wy, ww, wh);
    if (curtain) { g.fillStyle = lit ? 'rgba(255,240,215,0.75)' : 'rgba(210,205,190,0.8)'; g.fillRect(wx, wy, ww * (0.3 + r() * 0.4), wh); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx + ww * 0.35, wy); g.lineTo(wx + ww * 0.5, wy); g.lineTo(wx + ww * 0.15, wy + wh); g.fill();   // sky glint
    g.fillStyle = '#7f7b75'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh);                       // mullion
    g.fillStyle = '#b8b3aa'; g.fillRect(wx - 8, wy + wh + 4, ww + 16, 6);                  // sill
    if (lit) { ge.fillStyle = curtain ? '#ffe7c4' : '#ffc98a'; ge.fillRect(wx, wy, ww, wh); }
    if (r() < 0.25) { g.fillStyle = '#d8d6d0'; g.fillRect(wx + ww * 0.1, wy + wh + 14, bw * 0.32, bh * 0.16); g.fillStyle = '#8c8a86'; g.fillRect(wx + ww * 0.12, wy + wh + 18, bw * 0.12, bh * 0.1); }   // AC unit
  }
  g.fillStyle = '#e6e2da'; g.fillRect(0, 0, 16, 16);
  return [tex(c), tex(e)];
}

/** Ground floors: 4 bays × 1 storey (3.4 m). Shutters, lit shop windows, glass doors, garages. */
function shopTextures(seed, litShare) {
  const r = rng(seed + 23), W = 512, H = 128, [c, g] = canvas(W, H), [e, ge] = canvas(W, H);
  g.fillStyle = '#cfc9bf'; g.fillRect(0, 0, W, H); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const bw = W / 4;
  for (let i = 0; i < 4; i++) {
    const x0 = i * bw + 4, w = bw - 8, top = 22, k = r();
    g.fillStyle = '#5e5a55'; g.fillRect(x0 - 3, top - 3, w + 6, H - top + 3);
    if (k < 0.35) {   // corrugated shutter
      for (let y = top; y < H; y += 4) { g.fillStyle = y % 8 ? '#a9a8a4' : '#8f8e8a'; g.fillRect(x0, y, w, 4); }
      if (r() < 0.5) { g.fillStyle = 'rgba(30,30,30,0.5)'; g.font = 'bold 14px sans-serif'; g.fillRect(x0 + w * 0.2, top + 30, w * 0.6, 3); }
    } else if (k < 0.8) {   // lit shop window with shelves
      const lit = r() < litShare + 0.3;
      g.fillStyle = lit ? '#f4d9a6' : '#4b5560'; g.fillRect(x0, top, w, H - top);
      for (let s = 0; s < 4; s++) { g.fillStyle = `hsl(${(r() * 360) | 0},55%,${lit ? 55 : 30}%)`; for (let q = 0; q < 7; q++) g.fillRect(x0 + 4 + q * (w - 8) / 7, top + 10 + s * 22, (w - 8) / 7 - 3, 12); }
      g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x0 + w * 0.6, top, w * 0.12, H - top);
      if (lit) { ge.fillStyle = '#ffd59a'; ge.fillRect(x0, top, w, H - top); }
    } else {   // dark garage / doorway
      g.fillStyle = '#26282b'; g.fillRect(x0, top, w, H - top); g.fillStyle = '#3c3f43'; g.fillRect(x0 + w * 0.35, top + 8, w * 0.3, H - top - 8);
    }
  }
  return [tex(c), tex(e)];
}

/** Signs: left half = light glyphs on a mid panel, right half = dark glyphs on white. Top 8 px = pure white (solid lit faces). */
function signTexture(seed, ink = '#262626') {
  const r = rng(seed + 37), W = 256, H = 512, [c, g] = canvas(W, H);
  for (const half of [0, 1]) {
    const x0 = half * 128; g.fillStyle = half ? '#ffffff' : '#7a7a7a'; g.fillRect(x0, 0, 128, H);
    g.strokeStyle = half ? ink : '#fff'; g.lineWidth = 5; g.strokeRect(x0 + 6, 14, 116, H - 22);
    const fg = half ? ink : '#ffffff';
    for (let k = 0; k < 5; k++) {   // abstract glyphs: a few strokes in a cell (not real writing)
      const cx = x0 + 20, cy = 28 + k * 94, cw = 88, ch = 80; g.fillStyle = fg;
      const n = 3 + ((r() * 4) | 0);
      for (let s = 0; s < n; s++) {
        if (r() < 0.5) g.fillRect(cx + r() * cw * 0.3, cy + r() * ch, cw * (0.4 + r() * 0.6), 9);
        else g.fillRect(cx + r() * cw, cy + r() * ch * 0.3, 9, ch * (0.4 + r() * 0.6));
      }
    }
  }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 8);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/** The textures of a street (or of a single building: shopfront.js): [facade, its glow, shops, their glow, signs, worn ground (old only)]. */
export function streetTextures(ts, lit, ink, old) {
  return sharedTextures(`${ts}|${lit}|${ink}|${old ? 'old' : ''}`, () => {
    const ro = rng(ts + 71);
    return old ? [...oldFacade(ro, canvas, lit).map((c) => tex(c)), ...oldShops(ro, canvas).map((c) => tex(c)), signTexture(ts, ink), tex(oldGround(ro, canvas))]
      : [...facadeTextures(ts, lit), ...shopTextures(ts, lit), signTexture(ts, ink)];
  });
}

let CLOSED = null;
/** The Japanese "road closed" sign (white, red ring and cross, 通行止). Drawn once, shared. */
function closedSign() {
  if (CLOSED) return CLOSED;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c4242c'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#f3f0ea'; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.fill(); x.strokeStyle = '#c4242c'; x.lineWidth = 20; x.beginPath(); x.moveTo(56, 56); x.lineTo(200, 200); x.moveTo(200, 56); x.lineTo(56, 200); x.stroke();
  x.fillStyle = '#f3f0ea'; x.fillRect(66, 108, 124, 42); x.fillStyle = '#26408c'; x.font = '700 38px "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('通行止', 128, 131);
  CLOSED = new THREE.CanvasTexture(c); CLOSED.colorSpace = THREE.SRGBColorSpace; CLOSED.anisotropy = 4; return CLOSED;
}

export function streetPrefab(P) {
  return {
    label: 'Street (Japanese back street: buildings, shops, signs, poles, stairs, obstacles)', category: 'Architecture',
    params: {
      position: P.vec3([0, 0, 0]), length: P.num(400, 20, 3000, 1), width: P.num(6, 2, 30, 0.1), sidewalk: P.num(1.2, 0, 6, 0.05),
      amplitude: P.num(0, 0, 200, 0.1), wavelength: P.num(120, 1, 2000, 1), calmFrom: P.num(0, 0, 3000, 1), calmLength: P.num(0, 0, 3000, 1),
      profile: P.text(''), stairSlope: P.num(0.22, 0.02, 2, 0.01),
      floors: P.vec3([1, 4, 0]), depth: P.num(10, 3, 40, 0.5), alleys: P.num(0.18, 0, 1, 0.01),
      asphalt: P.color('#55575b'), line: P.color('#e9e4d6'), pavement: P.color('#a39d93'),
      wallA: P.color('#e2d8c8'), wallB: P.color('#9c9892'), wallC: P.color('#c08a6a'),
      signs: P.num(0.55, 0, 1, 0.01), signColors: P.text('#ff4a3a,#ffcf3a,#3ac8ff,#ff6ad0,#ffffff,#7dff9a'), signInk: P.color('#262626'), whiteSigns: P.num(0.5, 0, 1, 0.01),
      roof: P.color(''), plants: P.num(0, 0, 1, 0.01), greenery: P.color('#4f7a3a'),
      age: P.num(0, 0, 1, 0.01), ivy: P.num(0, 0, 1, 0.01), volume: P.num(0, 0, 1, 0.01),
      windowGlow: P.color('#ffc98a'), litWindows: P.num(0.25, 0, 1, 0.01), shadows: P.bool(true),   // shadows: it throws shadows (off for a city far below: nothing would show them, and they cost time)
      neon: P.text(''), neonHeight: P.num(0.3, 0.02, 2, 0.01), neonEvery: P.num(60, 1, 1000, 1), neonTail: P.num(0.5, 0.05, 1, 0.01),
      poles: P.num(16, 0, 200, 0.5), wires: P.color('#1d1f22'),
      obstacles: P.num(0, 0, 60, 1), obstacleKind: P.select('mixed', ['mixed', 'crate', 'bin', 'barrier', 'cone', 'roadblock']), obstacleStart: P.num(60, 0, 3000, 0.5), obstacleGap: P.num(30, 1, 500, 0.5), obstacleOffset: P.num(1.4, 0, 20, 0.05), obstacleWidth: P.num(2.4, 0.5, 30, 0.1),
      seed: P.num(1, 0, 999, 1), texSeed: P.num(0, 0, 999, 1),   // texSeed: take the facade / shop / sign textures from another seed (0 = own) — streets with the same textures share them on the GPU
    },
    // profile: ground height as "z:y" pairs ("0:0, 120:0, 150:8"); steeper than stairSlope (rise per metre) it is drawn as stairs with handrails
    // floors x/y: fewest / most storeys above the shop (y = 0 → the ground floor only) · depth: building depth · alleys: share of gaps between buildings
    // signs: share of buildings with a vertical sign (and shop signboards) · signColors: comma-separated · poles: distance between utility poles (0 = none)
    // signInk: letter colour of the white signs · whiteSigns: share of signs that are white with signInk letters (the rest: light letters on signColors)
    // roof: colour of eaves, parapets and awnings' roofs (empty = a darker wall) · plants: potted plants and bushes by the shops and along the stairs (0..1) · greenery: their green
    // age: an old, lived-in street (0 = as new): share of buildings of planks, corrugated iron and brick, with painted shutters, sliding doors, posters, drainpipes, striped awnings,
    //   worn asphalt and three-bar handrails on the stairs · ivy: share of buildings (and stair walls) with ivy
    // volume: how much of the old façades is built instead of painted (0 = none, 1 = all; needs age): window frames, sills, bars and little roofs, battens, tiled eaves,
    //   shop posts, awning valances, barred balconies, cables and meters, round handrails and poles (engine/facade.js). The layout stays the same with or without it
    // obstacleKind: mixed (crates, bins, barriers, cones) or one kind · roadblock = a Japanese road-closed barrier (striped bar on posts + round red sign) across obstacleWidth
    // obstacles: how many (crates, bins, barriers) on the road; see the formulas at the top of engine/street.js · props.knocked: bit i set = obstacle i is gone
    // glow: windows, shops and signs brightness · x/y/z offset
    // neon (comma-separated colours, empty = none): a tube of light round every storey of every building, neonHeight tall. Waves of light run along the street:
    //   one every neonEvery metres, neonTail of that distance lit · props neonGlow: their brightness (0 = off, no cost) · neonAt: where the waves are (m, e.g. t * 40) · neonAll 0..1: all lit at once
    props: { glow: 1, knocked: 0, neonGlow: 0, neonAt: 0, neonAll: 0, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const L = p.length, hw = p.width / 2, sw = p.sidewalk, base = new THREE.Vector3(...p.position);
      const calm = (z) => { if (!(p.calmLength > 0)) return 1; const u = Math.min(1, Math.max(0, (z - p.calmFrom) / p.calmLength)); return u * u * (3 - 2 * u); };
      const cx = (z) => p.amplitude * calm(z) * Math.sin((2 * Math.PI * z) / p.wavelength);
      const pts = String(p.profile || '').split(/[,;\s]+/).map((s) => s.split(':').map(Number)).filter((q) => q.length === 2 && q.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
      const hy = (z) => { if (!pts.length) return 0; if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [z0, y0] = pts[i - 1], [z1, y1] = pts[i]; return y0 + (y1 - y0) * (z - z0) / Math.max(1e-6, z1 - z0); } return pts[pts.length - 1][1]; };
      const frame = (z) => { const dx = (cx(z + 0.05) - cx(z - 0.05)) / 0.1, k = 1 / Math.hypot(1, dx); return { x: cx(z), nx: k, nz: -dx * k, yaw: Math.atan2(dx, 1) }; };
      const at = (z, o, dy = 0) => { const f = frame(z); return new THREE.Vector3(f.x + f.nx * o, hy(z) + dy, z + f.nz * o); };
      const r = rng(p.seed + 1);
      const group = new THREE.Group(); scene.add(group);
      const col = (hex) => new THREE.Color(hex);
      const cAsph = col(p.asphalt), cLine = col(p.line), cPave = col(p.pavement), cCurb = cPave.clone().multiplyScalar(0.8);

      /* ground: rows along z (stairs = treads + risers), bands across */
      const rows = [];
      const stairSegs = [];
      { let z = 0; const knots = [0, ...pts.map((q) => q[0]).filter((v) => v > 0 && v < L), L];
        for (let i = 0; i < knots.length - 1; i++) {
          const z0 = knots[i], z1 = knots[i + 1], y0 = hy(z0), y1 = hy(z1), steep = Math.abs(y1 - y0) / Math.max(1e-6, z1 - z0) > p.stairSlope;
          if (steep) {
            stairSegs.push([z0, z1]);
            const n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.18)), dz = (z1 - z0) / n, dyS = (y1 - y0) / n;
            for (let k = 0; k < n; k++) { const za = z0 + k * dz, ya = y0 + k * dyS, yb = ya + dyS;
              if (dyS > 0) { rows.push({ z: za, y: ya, s: 1 }, { z: za, y: yb, s: 1 }); } else rows.push({ z: za, y: ya, s: 1 }, { z: za + dz, y: ya, s: 1 }, { z: za + dz, y: yb, s: 1 }); }
            if (dyS > 0) rows.push({ z: z1, y: y1, s: 1 });
          } else for (z = z0; z < z1 - 1e-6; z += Math.min(2, z1 - z)) rows.push({ z, y: hy(z), s: 0 });
        }
        rows.push({ z: L, y: hy(L), s: 0 }); }
      const ground = builder(), old = p.age > 0, r2 = rng(p.seed + 501), r3 = rng(p.seed + 902), vol = old ? p.volume || 0 : 0;   // r2: what age and ivy add, so the street's layout never changes with them
      const bands = [[-hw - sw, -hw, 0.15, cPave], [-hw, -hw + 0.14, 0, cLine], [-hw + 0.14, hw - 0.14, 0, cAsph], [hw - 0.14, hw, 0, cLine], [hw, hw + sw, 0.15, cPave]];
      const rowPt = (rw, o) => { const f = frame(rw.z); return new THREE.Vector3(f.x + f.nx * o, rw.y, rw.z + f.nz * o); };
      for (let i = 0; i < rows.length - 1; i++) {
        const a = rows[i], b = rows[i + 1]; if (Math.abs(a.z - b.z) < 1e-6 && Math.abs(a.y - b.y) < 1e-6) continue;
        const stair = a.s && b.s;
        const bs = stair ? [[-hw - sw, hw + sw, 0, Math.abs(a.z - b.z) < 1e-6 ? cCurb : cPave]] : bands;
        for (const [o0, o1, dy, c] of bs) {
          const A = rowPt(a, o0), B = rowPt(a, o1), C = rowPt(b, o1), D = rowPt(b, o0); [A, B, C, D].forEach((v) => { v.y += dy; });
          ground.quad(D, C, B, A, c, [o0 / 16, (b.z + (stair ? b.y : 0)) / 16, o1 / 16, (a.z + (stair ? a.y : 0)) / 16]);   // facing up (z grows away from the viewer)
        }
        if (!stair) for (const s of [-1, 1]) {   // curbs
          const A = rowPt(a, s * hw), B = rowPt(b, s * hw), A2 = A.clone(), B2 = B.clone(); A2.y += 0.15; B2.y += 0.15;
          if (s < 0) ground.quad(B, A, A2, B2, cCurb); else ground.quad(A, B, B2, A2, cCurb);
        }
      }
      const groundMesh = new THREE.Mesh(ground.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, userData: { wear: true, noRim: true } }));
      groundMesh.receiveShadow = true; group.add(groundMesh);

      /* buildings */
      const texSet = streetTextures(p.texSeed || p.seed, p.litWindows, p.signInk, old);
      const [fA, fE, sA, sE, signT, groundT] = texSet.list, BAYS = old ? OLD_BAYS : 4;
      if (groundT) groundMesh.material.map = groundT;
      const neonC = String(p.neon || '').split(',').map((s) => s.trim()).filter(Boolean).map(col), nPos = [], nCol = [], nAt = []; let nB = 0;
      const upper = builder(), shops = builder(), signs = builder(), fine = builder();   // fine: small volume, drawn only from near and without a shadow of its own
      const SOLID = [0.005, 0.995, 0.02, 0.999], SIGN_SOLID = [0.1, 0.992, 0.4, 0.999];
      const roofC = p.roof ? col(p.roof) : null, walls = [col(p.wallA), col(p.wallB), col(p.wallC)], signCols = String(p.signColors || '#ffffff').split(',').map((s) => col(s.trim() || '#ffffff'));
      const [fMin, fMax] = [Math.max(0, p.floors[0] | 0), Math.max(0, p.floors[1] | 0)];
      const BAY = 2.4, STORY = 3, SHOP = 3.4;
      const frameAtZ = (z, o, y) => { const f = frame(z); return new THREE.Matrix4().compose(new THREE.Vector3(f.x + f.nx * o, y, z + f.nz * o), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw, 0)), new THREE.Vector3(1, 1, 1)); };
      const blobs = [], ivy = [], cGreen = col(p.greenery);
      const plantAt = (mm, size, pot = true) => {   // a pot (box) and a low-poly bush (instanced icosahedron) on top
        const ph = pot ? size * 0.7 : 0;
        if (pot) upper.box(mm, size * 0.75, ph, size * 0.75, col(r() < 0.6 ? '#a8573a' : '#8d8a84'), () => SOLID);
        const q = new THREE.Vector3(0, ph + size * 0.75, 0).applyMatrix4(mm);
        blobs.push([q, size * (0.9 + r() * 0.5), cGreen.clone().multiplyScalar(0.7 + r() * 0.6).lerp(col('#7a8a3a'), r() * 0.4)]);
      };
      const WINS = fA.image?.windows;
      for (const side of [-1, 1]) {
        let z = -6 - r() * 4;
        while (z < L + 6) {
          if (r() < p.alleys) { z += 1.2 + r() * 2; continue; }
          const w = 4 + r() * 5.5, zc = z + w / 2, floors = fMin + Math.floor(r() * (fMax - fMin + 1)), d = p.depth * (0.8 + r() * 0.4);
          const yc = hy(zc), ylo = Math.min(hy(z), hy(z + w), yc) - 1.5;
          let wall = walls[(r() * walls.length) | 0].clone().lerp(walls[(r() * walls.length) | 0], r() * 0.6).multiplyScalar(0.85 + r() * 0.2);
          let mat = 2;   // the row of the old facades: planks, corrugated iron, plaster, brick
          if (old) { const k = r2(); if (k < p.age) { mat = [0, 0, 1, 3, 0, 1][(r2() * 6) | 0]; wall = col([['#7a5238', '#5d4233', '#8a6a48'], ['#7f8a86', '#a08a6c', '#5f7678'], [], ['#96604a', '#a88a74', '#7d5546']][mat][(r2() * 3) | 0]).multiplyScalar(0.85 + r2() * 0.35); } else wall.multiplyScalar(1 - 0.25 * p.age); }
          const set = hw + sw + r() * 0.35, f = frame(zc);
          // local frame: origin on the façade line at ground, +z towards the street, x along the street
          const m = new THREE.Matrix4().compose(new THREE.Vector3(f.x + f.nx * side * set, 0, zc + f.nz * side * set), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, f.yaw + (side < 0 ? Math.PI / 2 : -Math.PI / 2), 0)), new THREE.Vector3(1, 1, 1));
          const local = (x, y, zz) => m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, zz));
          const uo = Math.floor(r() * 4) / 4, vo = Math.floor(r() * 4) / 4;
          // shop floor (extends below the ground on slopes)
          const shopH = yc + SHOP - ylo, uS = r(), uShop = Math.floor((old ? r2() : uS) * BAYS) / BAYS;
          shops.box(local(0, ylo, -d / 2), w, shopH, d, old ? wall.clone().lerp(col('#ffffff'), 0.6) : wall, (k, bw, bh) => (k === 'front' || k === 'back') ? [uShop, 1 - shopH / SHOP, uShop + (old ? Math.max(1, Math.round(bw / 3.2)) : bw / BAY) / BAYS, 1] : null);
          upper.box(local(0, ylo, -d / 2), w - 0.02, shopH - 0.02, d - 0.02, wall, (k) => (k === 'front' || k === 'back') ? null : SOLID);
          const fh = floors * STORY, built = vol > 0 && r3() < vol;
          if (built) shopVolume(upper, local, SOLID, { w, y: yc, h: SHOP, wall, bays: Math.max(1, Math.round(w / 3.2)) });
          if (floors > 0) {
            const inset = r() < 0.3 ? -0.35 : 0;
            if (old) for (let fl = 0; fl < floors; fl++) { const uq = Math.floor(r2() * 4) / 4;   // storey by storey: each stays in its material's row
              upper.box(local(0, yc + SHOP + fl * STORY, -d / 2 + inset / 2), w, STORY, d + inset, wall, (k, bw, bh, bd) => k === 'top' ? SOLID : [uq, 0.752 - mat / 4, uq + Math.max(1, Math.round((k === 'front' || k === 'back' ? bw : bd) / BAY)) / 4, 0.998 - mat / 4]);
              if (built) storeyVolume(fine, local, SOLID, { w, y: yc + SHOP + fl * STORY, z: inset, uq, bays: Math.max(1, Math.round(w / BAY)), mat, story: STORY, wall, windows: WINS, r: r3 }); }
            else upper.box(local(0, yc + SHOP, -d / 2 + inset / 2), w, fh, d + inset, wall, (k, bw, bh, bd) => k === 'top' ? SOLID : [uo, vo, uo + (k === 'front' || k === 'back' ? bw : bd) / (4 * BAY), vo + bh / (4 * STORY)]);
            for (let fl = 0; fl < floors; fl++) {
              const y = yc + SHOP + fl * STORY;
              if (r() < 0.22) {   // balcony: slab + railing
                const bw2 = w * (0.4 + r() * 0.5), bx = (r() - 0.5) * (w - bw2);
                upper.box(local(bx, y, 0.45), bw2, 0.12, 0.9, wall.clone().multiplyScalar(0.9), () => SOLID);
                if (built) railingVolume(fine, local, SOLID, { x: bx, y: y + 0.12, w: bw2, z0: 0.05, z1: 0.86, color: r3() < 0.5 ? '#7d8786' : '#4c4a46' });
                else upper.box(local(bx, y + 0.12, 0.88), bw2, 0.95, 0.05, col('#c9c6c0'), () => SOLID);
              }
              if (r() < 0.3) upper.box(local((r() - 0.5) * (w - 1), y + 0.4, 0.2), 0.8, 0.6, 0.35, col('#d9d7d2'), () => SOLID);   // AC unit
            }
          }
          if (neonC.length) {   // three sides of each storey (its own hash: the street's layout stays the same with or without neon)
            nB++;
            for (let fl = 0; fl <= floors; fl++) {
              const h = Math.abs(Math.sin(nB * 12.9898 + side * 3.1)) * 43758.5453 % 1, c = neonC[Math.floor((h * neonC.length + (fl % 3 === 2 ? 1 : 0))) % neonC.length], y = yc + SHOP + fl * STORY - 0.2, e = 0.3, hh = p.neonHeight / 2;
              for (const [xa, za, xb, zb] of [[-w / 2 - e, -d, -w / 2 - e, e], [-w / 2 - e, e, w / 2 + e, e], [w / 2 + e, e, w / 2 + e, -d]]) {
                const q = [[xa, -hh, za], [xb, -hh, zb], [xb, hh, zb], [xa, hh, za]].map(([x, dy, zz]) => new THREE.Vector3(x, y + dy, zz).applyMatrix4(m));
                for (const i of [0, 1, 2, 0, 2, 3]) { nPos.push(q[i].x, q[i].y, q[i].z); nCol.push(c.r, c.g, c.b); nAt.push(q[i].z + fl * 2.2 + h * 9); }
              }
            }
          }
          const top = yc + SHOP + fh;
          upper.box(local(0, top, -d / 2), w + 0.1, 0.35, d + 0.1, roofC ? roofC.clone().multiplyScalar(0.85 + r() * 0.3) : wall.clone().multiplyScalar(0.8), () => SOLID);   // parapet / eave
          if (built) {
            const rc = (roofC && r3() < 0.45 ? roofC.clone() : col(['#4c5054', '#5b5148', '#6d6f6c'][(r3() * 3) | 0])).multiplyScalar(0.8 + r3() * 0.35);
            eaveVolume(upper, local, SOLID, { w: w + 0.3, y: top + 0.42, out: 0.6 + r3() * 0.25, back: 1.5, color: rc, r: r3, fine });
            if (r3() < 0.75) wiringVolume(fine, local, SOLID, { w, y: yc + SHOP + (floors ? 0.55 : -0.5), top, r: r3 });
          }
          if (roofC && r() < 0.5) { const em = local(0, yc + SHOP - 0.15, 0.35); em.multiply(new THREE.Matrix4().makeRotationX(0.25)); upper.box(em, w, 0.1, 0.9, roofC, () => SOLID); }   // tiled eave over the shop
          if (r() < 0.35) upper.box(local((r() - 0.5) * w * 0.5, top + 0.35, -d * (0.3 + r() * 0.4)), 1.2 + r(), 1 + r() * 1.2, 1.2 + r(), col('#b9b6b0'), () => SOLID);   // rooftop tank
          // awning over the shop
          if (r() < 0.45) {
            const ac = signCols[(r() * signCols.length) | 0].clone().lerp(col('#ffffff'), 0.35), aw = w * (0.6 + r() * 0.35);
            const pm = local((r() - 0.5) * (w - aw), yc + SHOP - 0.55, 0.55); pm.multiply(new THREE.Matrix4().makeRotationX(0.35));
            if (old && r2() < 0.6) { const n = Math.round(aw / 0.4), cs = r2() < 0.5 ? ['#efe9dc', '#b83226', '#efe9dc', '#2c4f86'] : ['#efe9dc', '#a8382c']; for (let k = 0; k < n; k++) upper.box(pm.clone().multiply(new THREE.Matrix4().makeTranslation(-aw / 2 + (k + 0.5) * aw / n, 0, 0)), aw / n, 0.06, 1.2, col(cs[k % cs.length]), () => SOLID); if (built) awningVolume(upper, pm, SOLID, { aw, stripes: cs }); }
            else { const c1 = old ? ac.lerp(col('#6a4a3c'), 0.35) : ac; upper.box(pm, aw, 0.06, 1.2, c1, () => SOLID); if (built) awningVolume(upper, pm, SOLID, { aw, stripes: ['#' + c1.getHexString()] }); }
          }
          // signs: a vertical sign sticking out (seen along the street) + a signboard over the shop
          if (r() < p.signs) {
            const wsg = r() < p.whiteSigns, sc = wsg ? col('#ffffff') : signCols[(r() * signCols.length) | 0], u0 = wsg ? 0.5 : 0, sh = 1.8 + r() * 2.2, sy = yc + SHOP + 0.3 + r() * Math.max(0, fh - sh - 0.5);
            const sx = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.4);
            signs.box(local(sx, Math.min(sy, Math.max(yc + SHOP, top - sh)), 0.55), 0.16, sh, 0.8, sc, (k) => (k === 'left' || k === 'right') ? [u0 + 0.03, 0.02, u0 + 0.47, 0.97] : SIGN_SOLID);
          }
          if (r() < p.signs + 0.2) {
            const wsg = r() < p.whiteSigns, sc = wsg ? col('#ffffff') : signCols[(r() * signCols.length) | 0], u0 = wsg ? 0.5 : 0;
            signs.box(local(0, yc + SHOP - 0.05, 0.06), w * (0.55 + r() * 0.35), 0.6, 0.12, sc, (k) => k === 'front' ? [u0 + 0.03, 0.02, u0 + 0.47, 0.97, true] : SIGN_SOLID);
          }
          if (r() < 0.12) signs.box(local((r() - 0.5) * (w - 1.2), yc, 0.45), 1, 1.8, 0.75, col(r() < 0.5 ? '#e8f4ff' : '#ff5a4a'), (k) => SIGN_SOLID);   // vending machine
          if (r() < p.plants) for (let k = 0, n = 1 + ((r() * 3) | 0); k < n; k++) plantAt(m.clone().multiply(new THREE.Matrix4().makeTranslation((r() - 0.5) * (w - 0.8), yc, 0.45 + r() * 0.3)), 0.35 + r() * 0.35);
          if (r() < p.plants * 0.4) plantAt(m.clone().multiply(new THREE.Matrix4().makeTranslation((r() - 0.5) * w * 0.6, top + 0.35, -0.8)), 0.8 + r() * 0.8, false);   // rooftop bush
          if (old && r2() < p.age) {   // what gathers on a wall over the years
            const px = (r2() < 0.5 ? -1 : 1) * (w / 2 - 0.12), pip = col(['#6f6a62', '#8a4f38', '#4f5a5a'][(r2() * 3) | 0]);
            upper.beam(new THREE.Vector3(px, ylo + 1.5, 0.1).applyMatrix4(m), new THREE.Vector3(px, top, 0.1).applyMatrix4(m), 0.1, pip, SOLID);   // drainpipe
            if (r2() < 0.7) { const ax = (r2() - 0.5) * (w - 1.4), ay = yc + (floors ? SHOP + 0.2 : 2.5); upper.box(local(ax, ay, 0.28), 0.9, 0.62, 0.36, col('#cfcabd'), () => SOLID);   // AC unit with its fan
              for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2, a1 = (k + 1) / 10 * Math.PI * 2, P = (q, a) => new THREE.Vector3(ax - 0.12 + Math.cos(a) * q, ay + 0.31 + Math.sin(a) * q, 0.468).applyMatrix4(m); upper.quad(P(0, 0), P(0.24, a0), P(0.24, a1), P(0, 0), col(k % 2 ? '#2a2a28' : '#45443f'), SOLID); } }
            if (r2() < 0.45) { const cxr = (r2() - 0.5) * (w - 1), n = 1 + ((r2() * 3) | 0); for (let k = 0; k < n; k++) { const h = ['#d9a21c', '#b8342a', '#2f5f8c'][(r2() * 3) | 0]; upper.box(local(cxr + (r2() - 0.5) * 0.08, yc + 0.15 + k * 0.32, 0.32), 0.46, 0.3, 0.38, col(h), () => SOLID); } }   // bottle crates
          }
          if (p.ivy > 0 && r2() < p.ivy) {   // ivy hanging from the roof, thinning out downwards
            const ix = (r2() - 0.5) * w * 0.7, iw = 0.8 + r2() * w * 0.3, drop = Math.min(top - yc - 0.6, 2 + r2() * 4.5), n = Math.round(6 + drop * 3.2);
            for (let k = 0; k < n; k++) { const v = Math.sqrt(r2()) * (r2() < 0.3 ? 0.4 : 1), sz = 0.3 + r2() * 0.35; ivy.push([new THREE.Vector3(ix + (r2() - 0.5) * 2 * iw * (1 - v * 0.7), top + 0.15 - v * drop, 0.05 + r2() * 0.12).applyMatrix4(m), sz, f.yaw]); }
          }
          z += w + (r() < 0.5 ? 0 : 0.3 + r() * 0.8);
        }
      }
      // stairs: handrails and posts
      if (old) for (const [z0, z1] of stairSegs) for (const s of [-1, 1]) {   // old stairs: three-bar rails on both sides, none in the middle, on low concrete walls
        const o = s * (hw + 0.12), steel = col('#8f9ba0'), n = Math.ceil((z1 - z0) / 2.6);
        for (let k = 0; k < n; k++) { const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n; if (vol > 0) { for (const h of [0.45, 0.75, 1.05]) upper.tube(at(a, o, h), at(b, o, h), 0.035, steel, SOLID); upper.tube(at(a, o, -0.1), at(a, o, 1.12), 0.045, steel, SOLID); continue; } for (const h of [0.45, 0.75, 1.05]) upper.beam(at(a, o, h), at(b, o, h), 0.07, steel, SOLID); upper.beam(at(a, o, -0.1), at(a, o, 1.1), 0.09, steel, SOLID); }
        upper.beam(at(z1, o, -0.1), at(z1, o, 1.1), 0.09, steel, SOLID);
        if (p.ivy > 0) for (let z = z0; z < z1; z += 0.5) if (r2() < p.ivy) ivy.push([at(z, s * (hw + sw - 0.1), 0.15 + r2() * 0.5), 0.25 + r2() * 0.3, 0]);
      }
      else for (const [z0, z1] of stairSegs) for (const o of [-hw + 0.25, 0, hw - 0.25]) {
        if (o === 0 && p.width < 5) continue;
        upper.beam(at(z0, o, 0.95), at(z1, o, 0.95), 0.06, col('#d8d4cc'), SOLID);
        for (let z = z0; z <= z1 + 1e-6; z += Math.max(1.5, (z1 - z0) / Math.ceil((z1 - z0) / 2.5))) upper.beam(at(z, o, 0), at(z, o, 0.95), 0.06, col('#d8d4cc'), SOLID);
      }
      for (const [z0, z1] of stairSegs) if (p.plants > 0) for (let z = z0 + 0.6; z < z1; z += 1.2 + r() * 1.6) for (const sd of [-1, 1])   // plants climbing the stairs
        if (r() < p.plants) plantAt(new THREE.Matrix4().compose(at(z, sd * (hw + sw * 0.55)), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)), 0.3 + r() * 0.35);
      // utility poles and wires
      const wirePts = [];
      if (p.poles > 0) {
        let prev = null;
        for (let z = 4 + r() * 4; z < L; z += p.poles * (0.85 + r() * 0.3)) {
          const o = (hw + 0.35), b0 = at(z, o, 0.15), b1 = at(z, o, 9.2);
          if (vol > 0) { upper.tube(b0, b1, 0.15, col('#a8a49b'), SOLID, 8); for (const q of [0.28, 0.45, 0.62]) upper.tube(b0.clone().lerp(b1, q), b0.clone().lerp(b1, q + 0.008), 0.17, col('#6b6d6c'), SOLID, 8); } else upper.beam(b0, b1, 0.3, col('#b4b0a8'), SOLID);
          const f = frame(z), across = new THREE.Vector3(f.nx, 0, f.nz);
          upper.beam(b1.clone().addScaledVector(across, -1.1).setY(b1.y - 0.4), b1.clone().addScaledVector(across, 0.6).setY(b1.y - 0.4), 0.12, col('#8a8680'), SOLID);
          if (r() < 0.4) upper.box(new THREE.Matrix4().makeTranslation(b1.x - across.x * 0.3, b1.y - 2.2, b1.z - across.z * 0.3), 0.5, 0.8, 0.5, col('#9a978f'), () => SOLID);   // transformer
          const tops = [-1, -0.4, 0.3].map((k) => b1.clone().addScaledVector(across, k).setY(b1.y - 0.45));
          if (prev) tops.forEach((q, i) => wirePts.push([prev[i], q]));
          if (r() < 0.45) wirePts.push([tops[0], at(z + (r() - 0.5) * 6, -(hw + sw + 0.3), hy(z) + 6 + r() * 2).setY(hy(z) + 6 + r() * 2)]);   // across the street
          prev = tops;
        }
      }
      const wv = [];
      for (const [a, b] of wirePts) { const n = 10, sag = 0.02 * a.distanceTo(b) + 0.15; let q0 = a;
        for (let i = 1; i <= n; i++) { const t = i / n, q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); wv.push(q0.x, q0.y, q0.z, q.x, q.y, q.z); q0 = q; } }
      const wireGeo = new THREE.BufferGeometry(); wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3));
      const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: p.wires })); group.add(wires);

      const glowC = new THREE.Color(p.windowGlow);
      const mUpper = new THREE.MeshStandardMaterial({ map: fA, emissiveMap: fE, emissive: glowC, emissiveIntensity: 0.6, vertexColors: true, roughness: 0.85, userData: { wear: true } });
      const mShop = new THREE.MeshStandardMaterial({ map: sA, emissiveMap: sE, emissive: glowC, emissiveIntensity: 0.8, vertexColors: true, roughness: 0.8, userData: { wear: true } });
      const mSign = new THREE.MeshBasicMaterial({ map: signT, vertexColors: true });
      const meshes = [[upper, mUpper], [shops, mShop], [signs, mSign]].filter(([b]) => !b.empty).flatMap(([b, m]) => (vol > 0 && b !== signs ? b.pieces(35) : [b.geometry()]).map((g) => [g, m])).map(([g, m]) => { const me = new THREE.Mesh(g, m); me.castShadow = m !== mSign; me.receiveShadow = true; group.add(me); return me; });
      if (!fine.empty) for (const g of fine.pieces(25)) {   // each stretch appears within FINE metres of whichever camera draws it
        g.computeBoundingSphere(); const c = g.boundingSphere.center.clone(); g.translate(-c.x, -c.y, -c.z);
        const me = new THREE.Mesh(g, mUpper), lod = new THREE.LOD(); me.receiveShadow = true; lod.position.copy(c); lod.addLevel(me, 0); lod.addLevel(new THREE.Object3D(), FINE); group.add(lod);
      }
      void meshes; void frameAtZ;

      let neon = null;
      if (nPos.length) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(nPos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(nCol, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(nAt, 1));
        neon = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true,
          uniforms: { uGlow: { value: 0 }, uAt: { value: 0 }, uEvery: { value: p.neonEvery }, uTail: { value: p.neonTail }, uAll: { value: 0 } },
          vertexShader: 'attribute float along; varying vec3 vC; varying float vA; void main() { vC = color; vA = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform float uGlow, uAt, uEvery, uTail, uAll; varying vec3 vC; varying float vA;
            void main() { float u = fract((uAt - vA) / uEvery), k = u < uTail ? smoothstep(0.0, 0.03, u) * pow(1.0 - u / uTail, 1.3) : 0.0; k = max(k, uAll); if (k * uGlow < 0.01) discard;
              gl_FragColor = vec4(mix(vC, vec3(1.0), 0.45 * k * k) * uGlow * (0.6 + k), min(1.0, k * 2.5)); }` }));
        neon.visible = false; neon.renderOrder = 2; group.add(neon);
      }
      if (blobs.length || ivy.length) {
        const mLeaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, vertexColors: true, side: THREE.DoubleSide }); mLeaf.userData.noRim = true;
        const qq = new THREE.Quaternion(), e3 = new THREE.Euler(), M = new THREE.Matrix4(), S = new THREE.Vector3();
        const leafy = (list, geo, put) => { if (!list.length) return; const me = new THREE.InstancedMesh(geo, mLeaf, list.length); list.forEach((it, i) => put(me, it, i)); me.castShadow = true; me.receiveShadow = true; group.add(me); };
        leafy(blobs, bushGeometry(rng(p.seed + 77)), (me, [q, sz, c], i) => { qq.setFromEuler(e3.set(r() * 3, r() * 3, r() * 3)); me.setMatrixAt(i, M.compose(q, qq, S.set(sz, sz * 0.8, sz))); me.setColorAt(i, c); });
        leafy(ivy, bushGeometry(rng(p.seed + 78), 22, true), (me, [q, sz, yaw], i) => { qq.setFromEuler(e3.set(0, yaw, 0)); me.setMatrixAt(i, M.compose(q, qq, S.set(sz * 0.4, sz, sz))); me.setColorAt(i, cGreen.clone().multiplyScalar(0.55 + r2() * 0.6).lerp(col('#8a8a3a'), r2() * 0.35)); });
      }
      /* obstacles (instanced, so each can disappear when knocked) */
      const N = Math.max(0, p.obstacles | 0), KINDS = [[0.8, 0.9, 0.8], [0.8, 1.1, 0.8], [1.8, 0.95, 0.5], [0.6, 0.8, 0.6]];
      let obst = null, lastMask = -1;   // obst: [{ mesh, at: [obstacle index…], mats }]
      if (N) {
        const ONE = { crate: 0, bin: 1, barrier: 2, cone: 3 }, block = p.obstacleKind === 'roadblock';
        let geo = null, disc = null;
        if (block) {   // unit width (x 1 = obstacleWidth): two trestles, two bars striped yellow / black, a round "road closed" sign on both faces
          const b = builder(), OW = p.obstacleWidth, yel = col('#e8a51c'), blk = col('#2e2c2a'), T = (x, y, z, rx = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(rx));
          for (const sx of [-0.47, 0.47]) { for (const s of [-1, 1]) b.box(T(sx, 0, s * 0.36, -s * 0.27), 0.11 / OW, 1.32, 0.07, yel); b.box(T(sx, 0.4, 0), 0.07 / OW, 0.07, 0.44, yel); }
          for (const y of [0.56, 1.1]) for (let k = 0; k < 8; k++) b.box(T(-0.5 + (k + 0.5) / 8, y, 0), 1 / 8, 0.13, 0.13, k % 2 ? blk : yel);
          const f = new THREE.CircleGeometry(0.5, 28).scale(1 / OW, 1, 1); disc = [f.clone().translate(0, 1.2, 0.1), f.clone().rotateY(Math.PI).translate(0, 1.2, -0.1)];
          geo = b.geometry();
        }
        const kindOf = (i) => p.obstacleKind in ONE ? ONE[p.obstacleKind] : Math.floor(Math.abs(Math.sin(i * 7.31 + p.seed)) * 4) % 4, all = Array.from({ length: N }, (_, i) => i);
        const matO = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, vertexColors: true, side: THREE.DoubleSide });
        const matD = disc && new THREE.MeshStandardMaterial({ map: closedSign(), roughness: 0.5 });
        obst = (block ? [[geo, all], ...disc.map((g) => [g, all, matD])] : [0, 1, 2, 3].map((k) => [k, all.filter((i) => kindOf(i) === k)]).filter(([, l]) => l.length).map(([k, l]) => [obstacleGeometry(k, builder), l])).map(([g, list, m = matO]) => {
          const mesh = new THREE.InstancedMesh(g, m, list.length); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
          return { mesh, list, mats: list.map((i) => { const z = p.obstacleStart + i * p.obstacleGap, k = KINDS[kindOf(i)];
            return new THREE.Matrix4().compose(at(z, obstacleSide(i) * p.obstacleOffset, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, frame(z).yaw + (block ? 0 : Math.sin(i * 3.7) * 0.25), 0)), block ? new THREE.Vector3(p.obstacleWidth, 1, 1) : new THREE.Vector3(k[0], k[1], k[2])); }) };
        });
      }
      if (!p.shadows) group.traverse((o) => { o.castShadow = false; });
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      const inst = {
        object: group,
        update(props) {
          group.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
          const g = Math.max(0, props.glow); mUpper.emissiveIntensity = 0.6 * g; mShop.emissiveIntensity = 0.8 * g; mSign.color.setScalar(g);
          if (neon) { const u = neon.material.uniforms, k = Math.max(0, props.neonGlow || 0); neon.visible = k > 0.001; u.uGlow.value = k; u.uAt.value = props.neonAt || 0; u.uAll.value = Math.max(0, Math.min(1, props.neonAll || 0)); }
          if (obst) { const mask = Math.max(0, Math.floor(props.knocked || 0)); if (mask !== lastMask) { lastMask = mask;
            for (const o of obst) { o.mats.forEach((mm, j) => o.mesh.setMatrixAt(j, Math.floor(mask / 2 ** o.list[j]) % 2 ? zero : mm)); o.mesh.instanceMatrix.needsUpdate = true; } } }
        },
        /** Ground height (world y) at world x/z, or NaN beyond the ends. */
        heightAt(x, z) { const lz = z - group.position.z; if (lz < 0 || lz > L) return NaN; return group.position.y + hy(lz); },
        anchor: () => group.position.clone(),
        dispose() { texSet.release(); },
      };
      inst.step = inst.update;
      return inst;
    },
  };
}
export { builder, rng, canvas, tex, sharedTextures, facadeTextures, signTexture };   // shared with skyline.js
