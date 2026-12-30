// Ludo — "skyline" and "landmark" prefabs: the city seen from a road, generated from a seed.
//
// skyline: rows of buildings along both sides of a corridor (its local +z, from position, `length` metres long; turn rotates
//   it). Row k stands at near + k · (far − near) / rows from the centre line, and further rows grow taller. Each building is a
//   tower or a slab with windows (two facade styles: punched windows, office ribbons), sometimes a setback upper part, a
//   parapet, rooftop clutter (tanks, plant rooms, antenna masts, billboards) and vertical signs facing the road.
//   Everything is merged: one draw call per material.
// landmark: one landmark structure — lattice (radio / TV tower, two-tone like Tokyo Tower), saucer (observation tower with a
//   disc), spire (a tower crowned by a needle and a star), billboard (a big sign with real text on legs), crane (tower crane),
//   control (a column with a stacked control cab).

import * as THREE from 'three';
import { builder, rng, canvas, tex, sharedTextures, facadeTextures, signTexture } from './street.js';

const col = (s) => new THREE.Color(s);
const SOLID = [0.005, 0.995, 0.02, 0.999];   // the plain wall corner of a facade texture (solid faces)
const BAY = 2.4, STORY = 3;

/** Office facade: 4 bays × 4 storeys of ribbon windows (glass bands, thin mullions, light spandrels). Top-left 16 px plain wall. */
function officeTexture(seed) {
  const r = rng(seed + 53), S = 512, [c, g] = canvas(S, S), bh = S / 4;
  g.fillStyle = '#e4e1da'; g.fillRect(0, 0, S, S);
  for (let row = 0; row < 4; row++) {
    const y0 = row * bh, wy = y0 + bh * 0.28, wh = bh * 0.52;
    const grd = g.createLinearGradient(0, wy, 0, wy + wh); grd.addColorStop(0, '#5d7182'); grd.addColorStop(0.55, '#33424e'); grd.addColorStop(1, '#222c34');
    g.fillStyle = grd; g.fillRect(0, wy, S, wh);
    for (let k = 0; k < 6; k++) { if (r() < 0.45) { g.fillStyle = `rgba(225,222,212,${0.5 + r() * 0.3})`; g.fillRect(r() * S, wy, 20 + r() * 70, wh * (0.4 + r() * 0.6)); } }   // blinds
    g.fillStyle = 'rgba(255,255,255,0.16)'; for (let x = (r() * 64) | 0; x < S; x += 150) { g.beginPath(); g.moveTo(x, wy + wh); g.lineTo(x + 40, wy); g.lineTo(x + 70, wy); g.lineTo(x + 30, wy + wh); g.fill(); }   // sky glint
    g.fillStyle = '#8d8a85'; for (let x = 0; x < S; x += S / 8) g.fillRect(x, wy, 3, wh);   // mullions
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, wy + wh, S, 5);
  }
  grime(g, S, r, 14); g.fillStyle = '#e4e1da'; g.fillRect(0, 0, 16, 16);
  return tex(c);
}

/** Weathering: dark rain streaks running down from window sills, and a few patches of stain. */
function grime(g, S, r, n = 26) {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, w = 3 + r() * 10, h = 20 + r() * 90, grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, `rgba(40,38,34,${0.1 + r() * 0.12})`); grd.addColorStop(1, 'rgba(40,38,34,0)'); g.fillStyle = grd; g.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(60,58,50,${0.04 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 50, 10 + r() * 30, 0, 0, 7); g.fill(); }
}

/** Apartment facade: 4 bays × 4 storeys of balconies (solid or barred railings, dark sliding doors, laundry, AC units). Top-left 16 px plain. */
function apartmentTexture(seed) {
  const r = rng(seed + 71), S = 512, [c, g] = canvas(S, S), bw = S / 4, bh = S / 4;
  g.fillStyle = '#e2ded4'; g.fillRect(0, 0, S, S);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) {
    const x0 = k * bw, y0 = row * bh;
    const grd = g.createLinearGradient(0, y0 + 14, 0, y0 + bh * 0.62); grd.addColorStop(0, '#46525c'); grd.addColorStop(1, '#262d33');
    g.fillStyle = grd; g.fillRect(x0 + 10, y0 + 14, bw - 20, bh * 0.62);                                         // sliding doors
    g.fillStyle = 'rgba(230,226,215,0.75)'; if (r() < 0.6) g.fillRect(x0 + 10 + r() * (bw - 50), y0 + 14, 30 + r() * 30, bh * 0.62);   // curtains
    g.fillStyle = '#8e8a84'; g.fillRect(x0 + bw / 2 - 1, y0 + 14, 3, bh * 0.62);
    if (r() < 0.35) { g.fillStyle = ['#e8e2d0', '#9fb6cf', '#d9a7a0', '#f0f0f0'][(r() * 4) | 0]; g.fillRect(x0 + 18 + r() * 40, y0 + 24, 14 + r() * 30, 26 + r() * 16); }   // laundry, futon
    const ry = y0 + bh * 0.58, solid = r() < 0.6;
    if (solid) { g.fillStyle = '#d4cfc4'; g.fillRect(x0, ry, bw, bh * 0.42); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x0, ry, bw, 4); }
    else { g.fillStyle = '#5b5e62'; g.fillRect(x0, ry, bw, 4); for (let x = x0 + 4; x < x0 + bw; x += 9) g.fillRect(x, ry, 2, bh * 0.42); g.fillStyle = '#d4cfc4'; g.fillRect(x0, ry + bh * 0.34, bw, bh * 0.08); }
    if (r() < 0.3) { g.fillStyle = '#ecebe6'; g.fillRect(x0 + bw - 40, ry - 22, 28, 20); g.fillStyle = '#909090'; g.fillRect(x0 + bw - 34, ry - 17, 14, 10); }   // AC unit
    g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x0, y0, 4, bh);                                                // dividing wall
  }
  grime(g, S, r, 18); g.fillStyle = '#e2ded4'; g.fillRect(0, 0, 16, 16);
  return tex(c);
}

/** Concrete facade: deep vertical fins with narrow window strips between them, board-marked concrete. Top-left 16 px plain. */
function concreteTexture(seed) {
  const r = rng(seed + 89), S = 512, [c, g] = canvas(S, S), bh = S / 4;
  g.fillStyle = '#c9c5bc'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 8) { g.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.025})`; g.fillRect(0, y, S, 1); }   // board marks
  for (let row = 0; row < 4; row++) {
    const y0 = row * bh;
    for (let x = 0; x < S; x += S / 8) {
      const grd = g.createLinearGradient(x, 0, x + 40, 0); grd.addColorStop(0, '#2c3238'); grd.addColorStop(1, '#4a5761');
      g.fillStyle = grd; g.fillRect(x + 12, y0 + 12, 36, bh - 30);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 30, y0 + 12, 6, bh - 30);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 48, y0, 6, bh);                                          // fin shadow
    }
    g.fillStyle = '#b5b1a8'; g.fillRect(0, y0 + bh - 18, S, 8);                                                  // slab edge
  }
  grime(g, S, r, 34); g.fillStyle = '#c9c5bc'; g.fillRect(0, 0, 16, 16);
  return tex(c);
}

/** A sign with real text (vertical or horizontal), as an sRGB texture. */
function wordTexture(text, bg, ink, vertical) {
  const chars = [...String(text || '')], n = Math.max(1, chars.length), W = vertical ? 256 : 256 * n, H = vertical ? 256 * n : 256;
  const [c, g] = canvas(Math.min(W, 2048), Math.min(H, 2048)), s = Math.min(1, 2048 / Math.max(W, H)); g.scale(s, s);
  g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = ink; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
  g.fillStyle = ink; g.font = '900 190px "Yu Gothic", "Hiragino Sans", "Noto Sans JP", "Meiryo", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  chars.forEach((ch, i) => g.fillText(ch, vertical ? 128 : 128 + i * 256, vertical ? 128 + i * 256 + 8 : 136));
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function skylinePrefab(P) {
  return {
    label: 'Skyline (rows of city buildings along a road: windows, setbacks, rooftop clutter, signs)', category: 'Architecture',
    params: {
      position: P.vec3([0, 0, 0]), turn: P.num(0, -180, 180, 1), length: P.num(600, 20, 5000, 1), side: P.select('both', ['both', 'left', 'right']),
      near: P.num(40, 0, 1000, 1), far: P.num(160, 1, 3000, 1), rows: P.num(3, 1, 8, 1), gap: P.num(5, 0, 100, 0.5),
      widthMin: P.num(12, 2, 200, 0.5), widthMax: P.num(28, 2, 200, 0.5), heightMin: P.num(14, 2, 600, 1), heightMax: P.num(60, 2, 600, 1), growth: P.num(0.5, 0, 3, 0.05),
      office: P.num(0.45, 0, 1, 0.01), apartments: P.num(0.2, 0, 1, 0.01), concrete: P.num(0.15, 0, 1, 0.01), wings: P.num(0.3, 0, 1, 0.01), crowns: P.num(0.3, 0, 1, 0.01), setbacks: P.num(0.35, 0, 1, 0.01), clutter: P.num(0.7, 0, 1, 0.01), masts: P.num(0.25, 0, 1, 0.01), signs: P.num(0.3, 0, 1, 0.01),
      colors: P.text('#dcd6ca,#c4c7c6,#aab0b2,#cfc2ab,#e6e2d8'), signColors: P.text('#d8322a,#f2f0ea,#1f5fa8,#e8b23a'), litWindows: P.num(0, 0, 1, 0.01), glow: P.color('#ffc98a'),
      seed: P.num(1, 0, 9999, 1), texSeed: P.num(0, 0, 9999, 1), keepClear: P.text(''),
    },
    // keepClear: open ground around landmarks, "x:z:radius" circles in the skyline's own axes (x = across, + = left; z = along), separated by ';'
    // near / far: distance of the first / last row from the centre line (m) · gap: space between neighbours · growth: how much taller each further row gets
    // apartments / concrete: shares with balconies / concrete fins (the rest: punched windows) · wings: a lower wing beside the main block · crowns: a stepped top
    // office: share of buildings with ribbon windows · setbacks: share with a narrower upper part · clutter: rooftop tanks and plant rooms · masts: antenna masts
    // signs: share with a vertical sign facing the road (signColors) · litWindows: share of lit windows (glow colour)
    props: {},
    create({ scene }, p) {
      const group = new THREE.Group(); scene.add(group);
      group.position.set(...p.position); group.rotation.y = (p.turn || 0) * Math.PI / 180;
      const ts = p.texSeed || p.seed, texSet = sharedTextures(`skyline|${ts}|${p.litWindows}`, () => [...facadeTextures(ts, p.litWindows), officeTexture(ts), signTexture(ts), apartmentTexture(ts), concreteTexture(ts)]);
      const [fA, fE, oA, signT, aA, cA] = texSet.list;
      const res = builder(), off = builder(), apt = builder(), conc = builder(), signs = builder(), r = rng(p.seed + 7);
      const walls = String(p.colors).split(',').map((s) => col(s.trim() || '#d0d0d0')), signCols = String(p.signColors).split(',').map((s) => col(s.trim() || '#ffffff'));
      const pick = (a) => a[(r() * a.length) | 0];
      const facade = (uo, vo) => (k, bw, bh, bd) => (k === 'top' ? SOLID : [uo, vo, uo + (k === 'front' || k === 'back' ? bw : bd) / (4 * BAY), vo + bh / (4 * STORY)]);
      const at = (x, y, z, yaw) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
      const clear = String(p.keepClear || '').split(';').map((c) => c.split(':').map(Number)).filter((c) => c.length === 3 && c.every(Number.isFinite));
      const sides = p.side === 'left' ? [1] : p.side === 'right' ? [-1] : [1, -1];   // +x = the corridor's left (looking down +z)

      for (const sd of sides) for (let row = 0; row < p.rows; row++) {
        const dist = p.near + (p.rows > 1 ? row * (p.far - p.near) / (p.rows - 1) : 0), grow = 1 + p.growth * row / Math.max(1, p.rows - 1);
        let z = r() * p.widthMax;
        while (z < p.length) {
          const w = p.widthMin + r() * (p.widthMax - p.widthMin), d = p.widthMin + r() * (p.widthMax - p.widthMin), cz = z + w / 2;
          const wing = r() < p.wings ? w * (0.4 + r() * 0.4) : 0;
          z += w + wing + p.gap * (0.4 + r() * 1.2);
          if (cz > p.length) break;
          if (clear.some(([qx, qz, qr]) => Math.hypot(sd * (dist + d / 2) - qx, cz - qz) < qr + Math.max(w, d) / 2)) continue;
          const h = (p.heightMin + Math.pow(r(), 1.6) * (p.heightMax - p.heightMin)) * grow, x = sd * (dist + d / 2 + r() * p.gap);
          const yaw = sd > 0 ? -Math.PI / 2 : Math.PI / 2;   // the front (+z of the box) faces the road
          const sr = r(), B = sr < p.office ? off : sr < p.office + p.apartments ? apt : sr < p.office + p.apartments + p.concrete ? conc : res, wall = pick(walls).clone().multiplyScalar(0.92 + r() * 0.12);
          const uo = ((r() * 4) | 0) / 4, vo = ((r() * 4) | 0) / 4;
          let top = h, tw = w, td = d;
          if (r() < p.setbacks && h > 24) {   // a podium and a narrower tower on it, with a band at the step
            const h1 = h * (0.35 + r() * 0.3); B.box(at(x, 0, cz, yaw), w, h1, d, wall, facade(uo, vo));
            res.box(at(x, h1, cz, yaw), w + 0.4, 0.7, d + 0.4, wall.clone().multiplyScalar(0.8), () => SOLID);
            tw = w * (0.55 + r() * 0.25); td = d * (0.55 + r() * 0.25);
            B.box(at(x, h1 + 0.7, cz, yaw), tw, h - h1 - 0.7, td, wall.clone().multiplyScalar(1.04), facade(uo, vo));
          } else B.box(at(x, 0, cz, yaw), w, h, d, wall, facade(uo, vo));
          res.box(at(x, top, cz, yaw), tw + 0.3, 0.9, td + 0.3, wall.clone().multiplyScalar(0.78), () => SOLID);   // parapet
          top += 0.9;
          if (wing) {   // a lower wing beside the main block, along the road, set back a little
            const wh = Math.max(8, h * (0.3 + r() * 0.35)), wd = d * (0.6 + r() * 0.3), wx = x + sd * (d - wd) / 2, wz = cz + w / 2 + wing / 2 - 0.2, wc = pick(walls);
            const WB = r() < 0.5 ? B : res; WB.box(at(wx, 0, wz, yaw), wing, wh, wd, wc, facade(((r() * 4) | 0) / 4, vo));
            res.box(at(wx, wh, wz, yaw), wing + 0.3, 0.8, wd + 0.3, wc.clone().multiplyScalar(0.78), () => SOLID);
            if (r() < 0.6) res.box(at(wx, wh + 0.8, wz, yaw), 2 + r() * 3, 2 + r() * 2, 2 + r() * 3, col('#a9a69f'), () => SOLID);
          }
          if (r() < p.crowns && h > 20) {   // a stepped crown: one or two narrower tiers on the roof
            const c1 = wall.clone().multiplyScalar(0.96), h1 = 3 + r() * 5;
            B.box(at(x, top, cz, yaw), tw * 0.72, h1, td * 0.72, c1, facade(uo, vo)); top += h1;
            res.box(at(x, top, cz, yaw), tw * 0.74, 0.6, td * 0.74, c1.clone().multiplyScalar(0.8), () => SOLID); top += 0.6;
            if (r() < 0.5) { const h2 = 2 + r() * 4; res.box(at(x, top, cz, yaw), tw * 0.4, h2, td * 0.4, c1.clone().multiplyScalar(0.9), () => SOLID); top += h2; }
          }
          if (r() < p.clutter) {   // plant rooms, tanks, a lift overrun
            const n = 1 + ((r() * 3) | 0);
            for (let i = 0; i < n; i++) {
              const bw = 2 + r() * tw * 0.3, bd = 2 + r() * td * 0.3, bh = 1.5 + r() * 4;
              res.box(at(x + (r() - 0.5) * (td - bd) * 0.8, top, cz + (r() - 0.5) * (tw - bw) * 0.8, yaw), bw, bh, bd, col(r() < 0.5 ? '#b9b6b0' : '#8f949a'), () => SOLID);
            }
            if (r() < 0.5) {   // a water tank on legs
              const tx = x + (r() - 0.5) * td * 0.5, tz = cz + (r() - 0.5) * tw * 0.5, th = 2.5 + r() * 2;
              for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) res.box(at(tx + a * 1.1, top, tz + b * 1.1, 0), 0.25, th, 0.25, col('#6d7176'), () => SOLID);
              res.box(at(tx, top + th, tz, 0), 3, 2.6, 3, col('#c8c3b8'), () => SOLID);
            }
          }
          if (r() < p.masts) {   // an antenna mast with cross bars
            const mh = 6 + r() * 18, mx = x + (r() - 0.5) * td * 0.4, mz = cz + (r() - 0.5) * tw * 0.4, mc = col(r() < 0.3 ? '#c8402e' : '#9ba1a7');
            res.box(at(mx, top, mz, 0), 0.35, mh, 0.35, mc, () => SOLID);
            for (let k = 1; k < 4; k++) res.box(at(mx, top + mh * k / 4, mz, r() * 3), 2.4 - k * 0.5, 0.18, 0.18, mc, () => SOLID);
          }
          if (r() < p.signs) {   // a vertical sign on the facade facing the road, or a billboard on the roof
            const sc = pick(signCols), half = r() < 0.5 ? 0 : 0.5;
            const t = [half + 0.04, 0.02, half + 0.46, 0.96];
            if (r() < 0.7) {   // a blade sticking out of the facade towards the road, its faces seen along the road
              const sh = Math.min(h * 0.7, 6 + r() * 16), sw = Math.max(1.6, sh / 5), y0 = Math.max(4, h - sh - 2 - r() * 6);
              signs.box(at(x - sd * (d / 2 + sw / 2 + 0.3), y0, cz + (r() - 0.5) * w * 0.6, yaw), 0.4, sh, sw, sc, (k) => (k === 'left' || k === 'right' ? t : SOLID));
            } else {   // a billboard on legs at the front edge of the roof
              const bw = Math.min(tw, 6 + r() * 10), bh = bw * 0.45, bx = x - sd * (td / 2 - 1.5);
              for (const s of [-1, 1]) res.box(at(bx, top, cz + s * bw * 0.35, yaw), 0.3, 3, 0.3, col('#55595e'), () => SOLID);
              signs.box(at(bx, top + 3, cz, yaw), bw, bh, 0.4, sc, (k) => (k === 'front' ? [half + 0.04, 0.3, half + 0.46, 0.7, 1] : SOLID));
            }
          }
        }
      }
      const glowC = col(p.glow);
      const mRes = new THREE.MeshStandardMaterial({ map: fA, emissiveMap: fE, emissive: glowC, emissiveIntensity: p.litWindows > 0 ? 0.6 : 0, vertexColors: true, roughness: 0.85, userData: { wear: true } });
      const mOff = new THREE.MeshStandardMaterial({ map: oA, vertexColors: true, roughness: 0.55, metalness: 0.15 });
      const mApt = new THREE.MeshStandardMaterial({ map: aA, vertexColors: true, roughness: 0.85, userData: { wear: true } }), mConc = new THREE.MeshStandardMaterial({ map: cA, vertexColors: true, roughness: 0.9, userData: { wear: true } });
      const mSign = new THREE.MeshStandardMaterial({ map: signT, vertexColors: true, roughness: 0.7 });
      for (const [b, m] of [[res, mRes], [off, mOff], [apt, mApt], [conc, mConc], [signs, mSign]]) if (!b.empty) { const me = new THREE.Mesh(b.geometry(), m); me.receiveShadow = true; group.add(me); }
      return { object: group, update() {}, dispose() { texSet.release(); } };
    },
  };
}

export function landmarkPrefab(P) {
  return {
    label: 'Landmark (lattice tower, saucer tower, spire, billboard, crane, control tower)', category: 'Architecture',
    params: {
      kind: P.select('lattice', ['lattice', 'saucer', 'spire', 'billboard', 'crane', 'control']), position: P.vec3([0, 0, 0]), turn: P.num(0, -180, 180, 1),
      height: P.num(80, 2, 800, 0.5), width: P.num(14, 0.5, 300, 0.1), color: P.color('#d8d4cc'), colorB: P.color(''), text: P.text(''), ink: P.color('#c8201c'),
      vertical: P.bool(true), lights: P.bool(false), crown: P.num(0, 0, 0.7, 0.01),
    },
    // crown (saucer): how much of its height stands on the disc, as a cone of lattice with a ball on its tip; the disc is then a deep bowl with railings (0 = a thin mast)
    // height / width: overall size (m) · color: the structure · colorB: second colour (a lattice's alternating bands, a saucer's disc, a billboard's panel)
    // text / ink / vertical: a billboard's (or a spire's) sign, in real characters · lights: red aviation lights on the top
    props: {},
    create({ scene }, p) {
      const group = new THREE.Group(); scene.add(group);
      group.position.set(...p.position); group.rotation.y = (p.turn || 0) * Math.PI / 180;
      const H = p.height, W = p.width, cA = col(p.color), cB = col(p.colorB || p.color), b = builder(), extra = [], texs = [];
      const at = (x, y, z, yaw = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const mPlain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.1 });
      const add = (geo, color, mat) => { const m = new THREE.Mesh(geo, mat || new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.15 })); extra.push(m); return m; };
      /** A tapering four-legged lattice from y0 to y1, half-width a → b, in n sections (legs, rings, X braces). */
      const lattice = (y0, y1, a, bb, n, s, band) => {
        const hw = (y) => a + (bb - a) * (y - y0) / (y1 - y0);
        for (let i = 0; i < n; i++) {
          const ya = y0 + (y1 - y0) * i / n, yb = y0 + (y1 - y0) * (i + 1) / n, ha = hw(ya), hb = hw(yb), c = band && Math.floor(i / 2) % 2 ? cB : cA;
          const ca = [[-ha, -ha], [ha, -ha], [ha, ha], [-ha, ha]], cb2 = [[-hb, -hb], [hb, -hb], [hb, hb], [-hb, hb]];
          for (let k = 0; k < 4; k++) {
            const k2 = (k + 1) % 4;
            b.beam(V(ca[k][0], ya, ca[k][1]), V(cb2[k][0], yb, cb2[k][1]), s * 1.6, c);                                   // leg
            b.beam(V(cb2[k][0], yb, cb2[k][1]), V(cb2[k2][0], yb, cb2[k2][1]), s, c);                                     // ring
            b.beam(V(ca[k][0], ya, ca[k][1]), V(cb2[k2][0], yb, cb2[k2][1]), s * 0.7, c);                                 // braces
            b.beam(V(ca[k2][0], ya, ca[k2][1]), V(cb2[k][0], yb, cb2[k][1]), s * 0.7, c);
          }
        }
      };
      const sign = (w, h, x, y, z, yaw = 0) => {
        const t = wordTexture(p.text, '#' + cB.getHexString(), p.ink, p.vertical); texs.push(t);
        const m = add(new THREE.PlaneGeometry(w, h), null, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }));
        m.position.set(x, y, z); m.rotation.y = yaw; return m;
      };
      if (p.kind === 'lattice') {
        const s = Math.max(0.18, H / 260);
        lattice(0, H * 0.55, W / 2, W * 0.16, 8, s, !!p.colorB);
        b.box(at(0, H * 0.55, 0), W * 0.45, H * 0.04, W * 0.45, cA, () => [0, 0, 1, 1]);                                 // deck
        lattice(H * 0.59, H * 0.85, W * 0.13, W * 0.05, 5, s * 0.8, !!p.colorB);
        b.box(at(0, H * 0.85, 0), W * 0.07, H * 0.15, W * 0.07, cB, () => [0, 0, 1, 1]);                                  // mast
      } else if (p.kind === 'crane') {
        const s = Math.max(0.15, H / 300), m = W * 0.06;
        lattice(0, H, m, m, Math.max(4, Math.round(H / (m * 4))), s, false);
        b.box(at(0, H, 0), m * 2.6, m * 2.2, m * 2.6, cB, () => [0, 0, 1, 1]);                                           // cab
        b.beam(V(-W * 0.25, H + m * 2.2, 0), V(W * 0.75, H + m * 2.2, 0), m * 1.4, cA);                                    // jib
        b.beam(V(0, H + m * 2.2, 0), V(0, H + m * 6, 0), s * 2, cA);
        b.beam(V(0, H + m * 6, 0), V(W * 0.7, H + m * 2.4, 0), s, cA); b.beam(V(0, H + m * 6, 0), V(-W * 0.24, H + m * 2.4, 0), s, cA);
        b.box(at(-W * 0.22, H + m * 0.6, 0), m * 3, m * 1.6, m * 2, col('#6f7378'), () => [0, 0, 1, 1]);                  // counterweight
        b.beam(V(W * 0.55, H + m * 2.2, 0), V(W * 0.55, H * 0.55, 0), 0.08, col('#333'));                                   // hook line
      } else if (p.kind === 'saucer' && p.crown > 0) {
        const y = H * (1 - p.crown), top = y + W * 0.08, tip = H - W * 0.09, s = Math.max(0.12, H / 260);
        add(new THREE.CylinderGeometry(W * 0.1, W * 0.13, y, 20).translate(0, y / 2, 0), cA);
        const bowl = [[0.1, -0.42], [0.2, -0.34], [0.27, -0.22], [0.4, -0.13], [0.5, -0.07], [0.5, 0], [0.47, 0], [0.47, 0.035], [0.42, 0.035], [0.42, 0.075], [0, 0.08]].map(([x, h]) => new THREE.Vector2(x * W, h * W));
        add(new THREE.LatheGeometry(bowl, 48).translate(0, y, 0), cB);
        for (const [r, h] of [[0.478, -0.045], [0.3, -0.2]]) add(new THREE.CylinderGeometry(W * (r + 0.02), W * (r - 0.012), W * 0.028, 48, 1, true).translate(0, y + W * h, 0), '#2b3640');   // window bands
        for (const [r, h] of [[0.49, 0.045], [0.41, 0.12]]) { add(new THREE.TorusGeometry(W * r, W * 0.006, 5, 48).rotateX(Math.PI / 2).translate(0, y + W * h, 0), cA);   // railings
          for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; b.beam(V(Math.cos(a) * W * r, y + W * (h - 0.045), Math.sin(a) * W * r), V(Math.cos(a) * W * r, y + W * h, Math.sin(a) * W * r), W * 0.008, cA); } }
        lattice(top, tip, W * 0.2, W * 0.045, 6, s, false);
        add(new THREE.CylinderGeometry(W * 0.05, W * 0.12, tip - top, 12).translate(0, (top + tip) / 2, 0), cA);           // the core inside it
        for (const k of [0.36, 0.68]) add(new THREE.CylinderGeometry(W * (0.2 - 0.13 * k), W * (0.2 - 0.13 * k), W * 0.03, 16).translate(0, top + (tip - top) * k, 0), cB);   // its landings
        add(new THREE.SphereGeometry(W * 0.06, 16, 12).translate(0, H - W * 0.05, 0), cB);
      } else if (p.kind === 'saucer') {
        add(new THREE.CylinderGeometry(W * 0.09, W * 0.13, H * 0.8, 20).translate(0, H * 0.4, 0), cA);
        const prof = [[0, -0.12], [0.45, -0.1], [0.92, -0.03], [1, 0], [0.9, 0.06], [0.5, 0.12], [0.2, 0.16], [0, 0.17]].map(([x, y]) => new THREE.Vector2(x * W / 2, y * W / 2));
        add(new THREE.LatheGeometry(prof, 48).translate(0, H * 0.8, 0), cB);                                               // disc
        add(new THREE.CylinderGeometry(W * 0.47, W * 0.47, W * 0.035, 48, 1, true).translate(0, H * 0.8 + W * 0.005, 0), '#2b3640');   // window band
        add(new THREE.CylinderGeometry(W * 0.2, W * 0.24, W * 0.12, 24).translate(0, H * 0.8 - W * 0.14, 0), cA);           // underside cab
        b.box(at(0, H * 0.8 + W * 0.08, 0), W * 0.03, H * 0.2, W * 0.03, cA, () => [0, 0, 1, 1]);                          // mast
      } else if (p.kind === 'spire') {
        b.box(at(0, 0, 0), W, H * 0.62, W, cA, () => [0, 0, 1, 1]);
        b.box(at(0, H * 0.62, 0), W * 0.7, H * 0.08, W * 0.7, cA.clone().multiplyScalar(0.9), () => [0, 0, 1, 1]);
        add(new THREE.ConeGeometry(W * 0.32, H * 0.22, 4).rotateY(Math.PI / 4).translate(0, H * 0.81, 0), cB);
        const star = new THREE.OctahedronGeometry(1, 0);   // a four-pointed star: two crossed, stretched octahedra
        for (const [sx, sy] of [[1, 0.18], [0.18, 1]]) add(star.clone().scale(W * 0.45 * sx, W * 0.45 * sy, W * 0.06).translate(0, H * 0.95, 0), cB);
        if (p.text) sign(W * 0.3, H * 0.3, 0, H * 0.35, W / 2 + 0.05);
      } else if (p.kind === 'billboard') {
        const bw = W, bh = p.vertical ? H * 0.75 : H * 0.45, y0 = H - bh;
        for (const s of [-1, 1]) b.box(at(s * bw * 0.35, 0, -0.4), 0.5, y0 + bh * 0.3, 0.5, cA, () => [0, 0, 1, 1]);
        b.box(at(0, y0 - 0.3, -0.3), bw + 0.6, bh + 0.6, 0.4, cA, () => [0, 0, 1, 1]);                                     // frame
        sign(bw, bh, 0, y0 + bh / 2, -0.08);
        if (!p.vertical) for (let i = 0; i < 4; i++) b.box(at((i / 3 - 0.5) * bw * 0.9, y0 - 0.6, 0.3), 0.15, 0.15, 1.2, col('#444'), () => [0, 0, 1, 1]);   // lamp arms
      } else {   // control: a column with a stacked, flared cab
        add(new THREE.CylinderGeometry(W * 0.2, W * 0.24, H * 0.72, 20).translate(0, H * 0.36, 0), cA);
        add(new THREE.CylinderGeometry(W * 0.5, W * 0.38, H * 0.1, 8).translate(0, H * 0.77, 0), cB);
        add(new THREE.CylinderGeometry(W * 0.52, W * 0.52, H * 0.03, 8, 1, true).translate(0, H * 0.8, 0), '#2b3640');
        add(new THREE.CylinderGeometry(W * 0.36, W * 0.5, H * 0.06, 8).translate(0, H * 0.84, 0), cA);
        add(new THREE.CylinderGeometry(W * 0.06, W * 0.06, H * 0.13, 8).translate(0, H * 0.93, 0), cA);
      }
      if (p.lights) add(new THREE.SphereGeometry(Math.max(0.3, W * 0.03), 8, 6).translate(0, H * 1.0, 0), null, new THREE.MeshBasicMaterial({ color: '#ff3020' }));
      if (!b.empty) group.add(new THREE.Mesh(b.geometry(), mPlain));
      extra.forEach((m) => group.add(m));
      return { object: group, update() {}, dispose() { texs.forEach((t) => t.dispose()); } };
    },
  };
}
