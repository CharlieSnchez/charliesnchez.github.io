// Ludo — "shopfront" and "stairway" prefabs: single pieces of an old Japanese back street, placed by hand.
// The street prefab grows a whole street from a seed; these build one exact corner (this shop, that sign, stairs between
// two houses), for shots the camera holds on. Same painted textures as the street (shared on the GPU when the texSeed,
// litWindows and signInk are the same).
import * as THREE from 'three';
import { storeyVolume, eaveVolume, shopVolume, awningVolume } from './facade.js';
import { builder, rng, canvas, tex, streetTextures } from './street.js';
import { OLD_BAYS } from './streetage.js';

/** The shops painted by oldShops(), by name (bay order). */
export const SHOPS = ['burst', 'doors', 'graffiti', 'grocer', 'tent', 'mahjong', 'posters', 'shutter'];
const FACADES = ['planks', 'iron', 'plaster', 'brick'];
const STORY = 3, SHOP = 3.4, SOLID = [0.005, 0.995, 0.02, 0.999];
const FONT = '"Yu Gothic","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP",sans-serif', SERIF = 'Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif';

/** A painted sign: real text on a colour, a little worn. small = a second, smaller text before it · vertical = one letter under the other. */
function signCanvas({ text, small = '', w, h, color, ink, serif = false, vertical = false, border = true }) {
  const H = 256, W = Math.max(64, Math.min(2048, Math.round(H * w / h))), [c, g] = canvas(W, H);
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  if (border) { g.strokeStyle = ink; g.globalAlpha = 0.7; g.lineWidth = 5; g.strokeRect(9, 9, W - 18, H - 18); g.globalAlpha = 1; }
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (s, x, y, mw, size, fam) => { g.font = `900 ${size}px ${fam}`; const m = g.measureText(s).width, k = Math.min(1, mw / Math.max(1, m)); g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(s, 0, 0); g.restore(); };
  if (vertical) { const L = [...text], s = Math.min(W * 0.8, (H - 30) / Math.max(1, L.length)); L.forEach((q, i) => put(q, W / 2, H / 2 + (i - (L.length - 1) / 2) * s, W * 0.86, s, FONT)); }
  else { const sw = small ? W * 0.34 : 0; if (small) put(small, 20 + sw / 2, H * 0.56, sw - 16, H * 0.42, FONT); put(text, sw + (W - sw) / 2, H * 0.53, W - sw - 50, H * 0.84, serif ? SERIF : FONT); }
  for (let i = 0; i < 60; i++) { const q = Math.abs(Math.sin(i * 12.9898 + W) * 43758.5453) % 1, q2 = Math.abs(Math.sin(i * 78.233 + H) * 24634.6345) % 1; g.fillStyle = `rgba(30,24,18,${0.05 + 0.13 * q2})`; g.fillRect(q * W, q2 * H * 0.6, 2 + q2 * 9, H * (0.1 + 0.5 * q)); }
  return tex(c);
}

export function shopfrontPrefab(P) {
  return {
    label: 'Shopfront (one old building: shops, sign, awning, forecourt)', category: 'Architecture',
    params: {
      position: P.vec3([0, 0, 0]), yaw: P.num(0, -1, 1, 0.005), width: P.num(6, 2, 40, 0.1), floors: P.num(1, 0, 12, 1), depth: P.num(10, 1, 40, 0.5),
      shops: P.text('burst'), wall: P.color('#b3a996'), facade: P.select('plaster', FACADES), upper: P.color('#9a9c98'), roof: P.color('#5b4a42'),
      sign: P.text(''), signSmall: P.text(''), signSerif: P.bool(false), signColor: P.color('#b3261f'), signInk: P.color('#f3e9d2'), signSize: P.vec3([4, 0.9, 0]), signAt: P.num(3.5, 0, 40, 0.05), signBase: P.color(''),
      awning: P.color(''), awningOut: P.num(1.1, 0.2, 5, 0.05),
      box: P.text(''), boxColor: P.color('#efe8d8'), boxInk: P.color('#b3261f'), boxAt: P.vec3([0, 4, 0.5]), boxSize: P.vec3([0.9, 1.1, 0.35]),
      board: P.text(''), boardColor: P.color('#cfc8b6'), boardInk: P.color('#2a2826'), boardAt: P.vec3([0, 5, 0.1]), boardSize: P.vec3([5, 1.5, 0]), boardSide: P.select('front', ['front', 'left', 'right']),
      apron: P.num(0, 0, 60, 0.5), apronWidth: P.num(30, 1, 200, 0.5), asphalt: P.color('#5f6163'), pavement: P.num(1.2, 0, 10, 0.1), pavementColor: P.color('#8f897e'),
      litWindows: P.num(0.16, 0, 1, 0.01), texSeed: P.num(1, 0, 999, 1), texInk: P.color('#262626'), volume: P.bool(false),
    },
    // origin: the middle of the façade at street level · the front looks along +z, turned by yaw (turns)
    // shops: the ground floor from left to right, comma-separated: burst (shutter with a painted star) · doors (sliding doors) · graffiti · grocer · tent (a painted tent) · mahjong (glass door and
    //   brick) · posters · shutter; they share the width · facade / upper: material and colour of the floors above
    // sign: big text over the shops, signSmall before it, signSize [width, height], signAt = its height, signBase = colour of a thin strip under it · box: a box sign sticking out, read downwards
    // board: large lettering painted on a panel (boardSide: on the front, or on the building's left / right wall; boardAt x is then measured along that wall)
    // apron: metres of worn asphalt in front (0 = none), apronWidth wide, with a kerb of `pavement` metres along the house
    // volume: build the posts, window frames, bars and the tiled eave instead of leaving them painted (engine/facade.js)
    // texSeed / litWindows / texInk: the same as a street's texSeed (or seed) / litWindows / signInk → both share their textures
    props: { glow: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const group = new THREE.Group(); scene.add(group); const base = new THREE.Vector3(...p.position), own = [];
      const col = (h) => new THREE.Color(h), at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
      const set = streetTextures(p.texSeed, p.litWindows, p.texInk, true), [fA, fE, sA, sE, , groundT] = set.list;
      const up = builder(), sh = builder(), W = p.width, D = p.depth, wall = col(p.wall), upper = col(p.upper), roof = col(p.roof);
      const names = String(p.shops).split(',').map((s) => s.trim()).filter(Boolean), n = Math.max(1, names.length), bw = W / n;
      up.box(at(0, 0, -D / 2), W, SHOP, D, wall, (k) => k === 'front' ? null : SOLID);
      const white = wall.clone().lerp(col('#ffffff'), 0.6);
      for (let i = 0; i < n; i++) { const b = Math.max(0, SHOPS.indexOf(names[i])), x = -W / 2 + i * bw, q = (a, y) => new THREE.Vector3(a, y, 0); sh.quad(q(x, 0), q(x + bw, 0), q(x + bw, SHOP), q(x, SHOP), white, [b / OLD_BAYS, 0, (b + 1) / OLD_BAYS, 1]); }
      const mat = Math.max(0, FACADES.indexOf(p.facade));
      for (let f = 0; f < p.floors; f++) up.box(at(0, SHOP + f * STORY, -D / 2), W, STORY, D, upper, (k, w, h, d) => k === 'top' ? SOLID : [(f % 4) / 4, 0.752 - mat / 4, (f % 4) / 4 + Math.max(1, Math.round((k === 'front' || k === 'back' ? w : d) / 2.4)) / 4, 0.998 - mat / 4]);
      up.box(at(0, SHOP + p.floors * STORY, -D / 2 + 0.15), W + 0.3, 0.3, D + 0.4, roof, () => SOLID);
      up.box(at(0, SHOP - 0.08, 0.1), W, 0.16, 0.22, wall.clone().multiplyScalar(0.7), () => SOLID);
      if (p.volume) {
        const r = rng(Math.round(p.position[0] * 7 + p.position[2] * 13) + 5); shopVolume(up, at, SOLID, { w: W, y: 0, h: SHOP, wall, bays: n });
        for (let f = 0; f < p.floors; f++) storeyVolume(up, at, SOLID, { w: W, y: SHOP + f * STORY, z: 0, uq: (f % 4) / 4, bays: Math.max(1, Math.round(W / 2.4)), mat, story: STORY, wall: upper, windows: fA.image?.windows, r, k: p.board && p.boardSide === 'front' ? 0 : 1 });
        eaveVolume(up, at, SOLID, { w: W + 0.4, y: SHOP + p.floors * STORY + 0.4, out: 0.7, back: 1.5, color: roof, r });
        if (p.awning) awningVolume(up, at(0, SHOP - 0.62, p.awningOut / 2).multiply(new THREE.Matrix4().makeRotationX(0.3)), SOLID, { aw: W * 0.98, out: p.awningOut, stripes: [p.awning] });
      }
      if (p.awning) { const m = at(0, SHOP - 0.62, p.awningOut / 2).multiply(new THREE.Matrix4().makeRotationX(0.3)), a = col(p.awning); up.box(m, W * 0.98, 0.07, p.awningOut * 1.05, a, () => SOLID); up.box(at(0, SHOP - 1.0, p.awningOut), W * 0.98, 0.28, 0.04, a.clone().multiplyScalar(0.8), () => SOLID); }
      const mesh = (g, m, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; group.add(o); own.push(g, m); return o; };
      const panel = (map, w, h, d, m, back) => {   // a box whose +z face carries the text
        const f = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.08 }), false); f.applyMatrix4(m.clone().multiply(at(0, 0, d / 2 + 0.012))); own.push(map);
        up.box(m.clone().multiply(at(0, -h / 2, 0)), w, h, d, col(back), () => SOLID); return f;
      };
      const lit = [];
      if (p.sign) { const [w, h] = p.signSize, m = at(0, p.signAt + h / 2, 0.16); lit.push(panel(signCanvas({ text: p.sign, small: p.signSmall, w, h, color: p.signColor, ink: p.signInk, serif: p.signSerif }), w, h, 0.24, m, p.signColor)); if (p.signBase) up.box(at(0, p.signAt - 0.2, 0.16), w, 0.2, 0.24, col(p.signBase), () => SOLID); }
      if (p.box) { const [w, h, d] = p.boxSize; lit.push(panel(signCanvas({ text: p.box, w, h, color: p.boxColor, ink: p.boxInk, vertical: true }), w, h, Math.max(0.05, d), at(...p.boxAt), p.boxColor)); }
      if (p.board) { const [w, h] = p.boardSize, [x, y, z] = p.boardAt, m = p.boardSide === 'front' ? at(x, y, z) : (p.boardSide === 'right' ? at(W / 2 + z, y, x) : at(-W / 2 - z, y, x)).multiply(new THREE.Matrix4().makeRotationY(p.boardSide === 'right' ? Math.PI / 2 : -Math.PI / 2)); panel(signCanvas({ text: p.board, w, h, color: p.boardColor, ink: p.boardInk, border: false }), w, h, 0.06, m, p.boardColor); }
      const mUp = new THREE.MeshStandardMaterial({ map: fA, emissiveMap: fE, emissive: '#ffffff', vertexColors: true, roughness: 0.9, userData: { wear: true } }), mSh = new THREE.MeshStandardMaterial({ map: sA, emissiveMap: sE, emissive: '#ffffff', vertexColors: true, roughness: 0.85, userData: { wear: true } });
      mesh(up.geometry(), mUp); mesh(sh.geometry(), mSh);
      if (p.apron > 0) {
        const gr = builder(), a = p.apronWidth / 2, k = p.pavement, quad = (z0, z1, y, c) => { const v = (x, z) => new THREE.Vector3(x, y, z); gr.quad(v(-a, z1), v(a, z1), v(a, z0), v(-a, z0), c, [-a / 16, z1 / 16, a / 16, z0 / 16]); };
        if (k > 0) { quad(-0.6, k, 0.12, col(p.pavementColor)); gr.quad(new THREE.Vector3(-a, 0, k), new THREE.Vector3(a, 0, k), new THREE.Vector3(a, 0.12, k), new THREE.Vector3(-a, 0.12, k), col(p.pavementColor).multiplyScalar(0.75), [0, 0, 1, 0.01]); }
        quad(k, p.apron, 0, col(p.asphalt)); mesh(gr.geometry(), new THREE.MeshStandardMaterial({ map: groundT, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, userData: { wear: true, noRim: true } }), false);
      }
      const inst = {
        object: group,
        update(props) { group.position.set(base.x + props.x, base.y + props.y, base.z + props.z); group.rotation.y = p.yaw * Math.PI * 2; const g = Math.max(0, props.glow); mUp.emissiveIntensity = 0.6 * g; mSh.emissiveIntensity = 0.8 * g; for (const f of lit) f.material.emissiveIntensity = 0.08 * g; },
        anchor: () => group.position.clone(), dispose() { set.release(); own.forEach((o) => o.dispose()); },
      };
      inst.step = inst.update; return inst;
    },
  };
}

export function stairwayPrefab(P) {
  return {
    label: 'Stairway (outdoor steps with handrails and a landing)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), yaw: P.num(0, -1, 1, 0.005), width: P.num(4, 0.8, 40, 0.1), height: P.num(4.8, 0.2, 60, 0.1), length: P.num(8, 0.5, 100, 0.1), landing: P.num(6, 0, 60, 0.5), color: P.color('#8f897e'), rails: P.select('both', ['none', 'left', 'right', 'both']), bars: P.num(3, 1, 5, 1), railColor: P.color('#8b8f8c') },
    // origin: the middle of the first step at street level · it climbs along −z (away from its front), turned by yaw (turns): height metres over length metres, then a flat landing
    props: { x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const group = new THREE.Group(); scene.add(group); const base = new THREE.Vector3(...p.position), b = builder(), c = new THREE.Color(p.color), rc = new THREE.Color(p.railColor);
      const n = Math.max(1, Math.round(p.height / 0.17)), dz = p.length / n, dy = p.height / n, w = p.width / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
      for (let i = 0; i < n; i++) { const z = -i * dz, y = i * dy; b.quad(V(-w, y, z), V(w, y, z), V(w, y + dy, z), V(-w, y + dy, z), c.clone().multiplyScalar(0.62)); b.quad(V(-w, y + dy, z), V(w, y + dy, z), V(w, y + dy, z - dz), V(-w, y + dy, z - dz), c.clone().multiplyScalar(0.94 + 0.12 * ((i * 7) % 5) / 5)); }
      if (p.landing > 0) b.quad(V(-w, p.height, -p.length), V(w, p.height, -p.length), V(w, p.height, -p.length - p.landing), V(-w, p.height, -p.length - p.landing), c);
      for (const [s, on] of [[-1, 'left'], [1, 'right']]) if (p.rails === 'both' || p.rails === on) {
        const x = s * (w - 0.12), posts = Math.max(2, Math.round(p.length / 1.6));
        for (let k = 0; k < p.bars; k++) { const h = 0.95 * (k + 1) / p.bars; b.tube(V(x, h, 0), V(x, p.height + h, -p.length), 0.03, rc); }
        for (let k = 0; k <= posts; k++) { const q = k / posts; b.tube(V(x, p.height * q, -p.length * q), V(x, p.height * q + 0.99, -p.length * q), 0.035, rc); }
      }
      const g = b.geometry(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, userData: { wear: true } }), o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o);
      const inst = { object: group, update(props) { group.position.set(base.x + props.x, base.y + props.y, base.z + props.z); group.rotation.y = p.yaw * Math.PI * 2; }, anchor: () => group.position.clone(), dispose() { g.dispose(); m.dispose(); } };
      inst.step = inst.update; return inst;
    },
  };
}
