// Ludo — "bigHand": a gloved hand (or a bare one) for close-ups, its fingers open or clench · "microbot": a palm-sized metal robot with a glowing chest and claws.
// Both can ride on a character's head or stand anywhere. One and two draw calls.

import * as THREE from 'three';
import { painted } from './splash.js';

/** A rounded tube through points [x, y, z, radius]. */
function limb(points, sides = 14, steps = 26) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const at = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), n = points.length - 1;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, k = Math.min(n - 1, Math.floor(u * n)), f = u * n - k, r = points[k][3] + (points[k + 1][3] - points[k][3]) * f, cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.9) / 0.1) ** 2));
    curve.getPoint(u, c); for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; v.fromBufferAttribute(at, q).sub(c).multiplyScalar(r * cap).add(c); at.setXYZ(q, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}

/** Knitted wool on a standard material: rows of little V stitches (amount: how marked · rows: stitches per unit). They follow the geometry's “yarn” attribute, or its uv times `uv` ([across, along]). */
export function knitted(mat, amount, rows, uv = null) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uKnit = { value: amount }; sh.uniforms.uStitch = { value: rows };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${uv ? '' : 'attribute vec2 yarn; '}varying vec2 vYarn;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvYarn = ${uv ? `uv * vec2(${uv.map((v) => v.toFixed(3))})` : 'yarn'};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vYarn; uniform float uKnit, uStitch;
float stitchH(vec2 q) { float x = fract(q.x) - .5, y = q.y - abs(x) * 1.1; return (.5 + .5 * cos(6.2832 * y)) * smoothstep(.5, .32, abs(x)) * smoothstep(0., .1, abs(x)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat kH = stitchH(vYarn * uStitch), kF = 1. - smoothstep(.35, .9, max(fwidth(vYarn.x), fwidth(vYarn.y)) * uStitch); diffuseColor.rgb *= mix(1., .62 + .55 * kH, clamp(uKnit, 0., 1.) * kF);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 kP = dFdx(-vViewPosition), kQ = dFdy(-vViewPosition), kR = cross(kQ, normal), kS = cross(normal, kP); float kD = dot(kP, kR); normal = normalize(abs(kD) * normal - sign(kD) * (dFdx(kH) * kR + dFdy(kH) * kS) * .014 * uKnit * kF);');
  }; mat.customProgramCacheKey = () => 'knit' + (uv || ''); return mat;
}

/** Follow an avatar's head (its place, turn and size), or stay put. */
function holder(p, entities, root) {
  const q = new THREE.Quaternion(), s = new THREE.Vector3();
  return (props) => {
    if (!p.on) { root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); return true; }
    const bone = entities.get(p.on)?.inst?.part?.('head'); if (!bone) return false;
    bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(root.position, q, s); root.quaternion.copy(q); root.scale.copy(s); return true;
  };
}
const PLACE = (P) => ({ on: P.entity('', 'avatar'), position: P.vec3([0, 0, 0]), rotation: P.vec3([0, 0, 0]), size: P.num(0.1, 0.001, 100, 0.005) });
const deg = Math.PI / 180;

/** A soft round light. */
function haloMap() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

/** The jewel: an eye between metal lids, in a ring hung with a chain. Two draw calls (three while it shines). Faces +z, about 0.9 across. */
function eyeCharm(color) {
  const group = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.5 }), flat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const C = new THREE.Color(color), hex = (k) => '#' + C.clone().multiplyScalar(k).getHexString(), disc = (r, z) => new THREE.CircleGeometry(r, 32).translate(0, 0, z);
  const links = Array.from({ length: 11 }, (_, i) => { const a = -1.9 + i * 0.27; return [new THREE.TorusGeometry(0.07, 0.02, 8, 14).scale(1, 0.65, 1).rotateX(i % 2 ? 1.2 : 0.2).rotateZ(a + Math.PI / 2).translate(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.04), '#9a8f98']; });
  const lid = (s) => { const g = new THREE.SphereGeometry(0.36, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.36).scale(1.06, 1.06, 0.8); if (s < 0) g.rotateX(Math.PI); return g.rotateX(s * 0.2); };
  group.add(new THREE.Mesh(painted([[new THREE.SphereGeometry(0.42, 28, 18).scale(1, 1, 0.45).translate(0, 0, -0.1), '#241a22'], [new THREE.TorusGeometry(0.42, 0.05, 12, 40), '#b8a8b0'], [lid(1), '#d8b8bc'], [lid(-1), '#d8b8bc'], ...links]), metal));
  group.add(new THREE.Mesh(painted([[new THREE.SphereGeometry(0.33, 28, 18).scale(1, 1, 0.75), '#f0c8c8'], [disc(0.18, 0.252), hex(0.35)], [disc(0.155, 0.256), hex(1)], [new THREE.RingGeometry(0.085, 0.105, 28).translate(0, 0, 0.26), '#ffd0d8'], [disc(0.06, 0.262), '#14040a'], [disc(0.025, 0.268).translate(0.05, 0.06, 0), '#ffffff']]), flat));
  const halo = new THREE.SpriteMaterial({ map: haloMap(), color: '#ffe6e0', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), aura = new THREE.Sprite(halo); aura.position.z = 0.4; aura.visible = false; group.add(aura);
  return { group, glow(k) { aura.visible = k > 0.01; aura.scale.setScalar(0.8 + 0.9 * k); halo.opacity = Math.min(1, k * 0.8); }, dispose() { halo.map.dispose(); halo.dispose(); metal.dispose(); flat.dispose(); group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); } };
}

export function bigHandPrefab(P) {
  return {
    label: 'Hand (close-up: knitted glove or bare)', category: 'Props',
    // on: the avatar whose head it follows (position is then measured from that head bone; empty = from the world's origin) · rotation: degrees · size: the palm's width (m)
    // side: which hand · knit: how marked the stitches are (0 = bare skin) · stitch: rows of stitches across the palm · tips: the colour of the worn finger ends
    params: { ...PLACE(P), side: P.select('right', ['right', 'left']), color: P.color('#d9c39a'), tips: P.color('#c79a72'), knit: P.num(1, 0, 2, 0.05), stitch: P.num(20, 4, 80, 1), roughness: P.num(0.95, 0, 1, 0.01), sleeve: P.color('#3a1016'), charm: P.select('none', ['none', 'eye']), charmColor: P.color('#c01030') },
    // charm eye: a jewel held in the palm, an eye (iris charmColor) in a metal ring with a chain; it stays level however the hand turns
    // grip: 0 = open and spread … 1 = clenched · point: the index finger stays this straight whatever the grip (0..1) · splay: how wide the open fingers fan out (1 = natural) · twist: turns the wrist (turns)
    // charmGlow: light bursting out of the jewel (0..)
    props: { x: 0, y: 0, z: 0, grip: 0.3, twist: 0, point: 0, splay: 1, charmGlow: 0 },
    create({ scene, entities }, p) {
      const root = new THREE.Group(), hand = new THREE.Group(), geo = new Map(); root.add(hand); scene.add(root);
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p.roughness }); if (p.knit > 0) knitted(mat, p.knit, p.stitch);
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; hand.add(mesh);
      const M = p.side === 'left' ? -1 : 1, F = [[-0.38, 0.92, 0.17], [-0.13, 1.06, 0.185], [0.13, 1.0, 0.18], [0.36, 0.78, 0.155]];   // index … little finger: where on the palm, length, radius
      /** The whole hand for a grip (kept: the same few grips come back). Fingers up (+y), palm towards +z. */
      const build = (k, point = 0, splay = 1) => {
        const kg = Math.round(k * 24), kp = Math.round(point * 12), ks = Math.round(splay * 10), key = kg + kp * 100 + ks * 10000; if (geo.has(key)) return geo.get(key);
        const g = kg / 24, parts = [], yarn = [];
        const put = (ge, color, su, sv, tip = 0) => { const uv = ge.attributes.uv, n = ge.index ? ge.index.count : uv.count; for (let i = 0; i < n; i++) { const j = ge.index ? ge.index.getX(i) : i; yarn.push(uv.getX(j) * su, uv.getY(j) * sv); } parts.push([ge, color, tip]); };
        const palm = new THREE.SphereGeometry(0.5, 32, 24), a = palm.attributes.position;
        for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, x * (1.04 + 0.14 * y), y * 1.12, z * (0.46 + 0.1 * g) + 0.1 * g * (1 - 4 * y * y)); }
        palm.computeVertexNormals(); put(palm, p.color, 2.6, 1.3);
        F.forEach(([x, len, r], i) => {   // three joints, each folding by the grip
          const gi = i ? g : g * (1 - kp / 12), fan = (i - 1.35) * 0.3 * (1 - gi) * ks / 10, pts = [[x * 0.92, 0.18, 0, r * 1.02]]; let y = 0.42, z = 0, bend = -0.05 + 0.12 * i * 0.3, X = x;
          pts.push([X, y, z, r]); for (let j = 0; j < 3; j++) { bend += [1.35, 1.6, 1.1][j] * gi + 0.1; const l = len * [0.42, 0.33, 0.25][j]; X += Math.sin(fan) * l * Math.cos(bend); y += Math.cos(bend) * l; z += Math.sin(bend) * l; pts.push([X, y, z, r * [0.98, 0.94, 0.88][j]]); }
          put(limb(pts), p.color, 1.25, 0.95, 1);
        });
        const th = 1 - 0.75 * g; put(limb([[-0.3, -0.24, 0.05, 0.2], [-0.56 * (0.7 + 0.3 * th), 0.02, 0.16 + 0.1 * g, 0.21], [-0.82 * (0.5 + 0.5 * th), 0.26, 0.24 + 0.24 * g, 0.19], [-0.98 * (0.3 + 0.7 * th), 0.52, 0.3 + 0.36 * g, 0.165]]), p.color, 1.1, 1, 1);
        const cuff = new THREE.CylinderGeometry(0.36, 0.42, 0.5, 28, 1, true).scale(1, 1, 0.72).translate(0, -0.66, 0); put(cuff, p.color, 2.2, 0.5);
        put(new THREE.CylinderGeometry(0.5, 0.72, 1.5, 28, 1, true).scale(1, 1, 0.8).translate(0, -1.55, 0), p.sleeve, 0, 0);
        const G = painted(parts.map(([ge, c]) => [ge, c])), col = G.attributes.color, tip = new THREE.Color(p.tips), c = new THREE.Color(); let v = 0;
        for (const [ge, , t] of parts) { const uv = ge.attributes.uv, n = ge.index ? ge.index.count : uv.count; for (let i = 0; i < n; i++, v++) { if (!t) continue; const w = THREE.MathUtils.smoothstep(uv.getX(ge.index ? ge.index.getX(i) : i), 0.84, 0.93); if (w > 0) { c.fromBufferAttribute(col, v).lerp(tip, w); col.setXYZ(v, c.r, c.g, c.b); } } }
        G.setAttribute('yarn', new THREE.Float32BufferAttribute(yarn, 2)); if (M < 0) { G.scale(-1, 1, 1); const ps = G.attributes; for (const n of Object.values(ps)) for (let i = 0; i < n.count; i += 3) for (let k2 = 0; k2 < n.itemSize; k2++) { const o = n.array, i1 = (i + 1) * n.itemSize + k2, i2 = (i + 2) * n.itemSize + k2, s = o[i1]; o[i1] = o[i2]; o[i2] = s; } }
        parts.forEach(([ge]) => ge.dispose()); geo.set(key, G); return G;
      };
      const follow = holder(p, entities, root), charm = p.charm === 'eye' ? eyeCharm(p.charmColor) : null; mesh.geometry = build(0.3); if (charm) { charm.group.position.set(0, 0.42, 0.62); charm.group.scale.set(M, 1, 1); hand.add(charm.group); }
      return { object: root, dispose() { geo.forEach((g) => g.dispose()); mat.dispose(); charm?.dispose(); }, update(props) {
        root.visible = root.visible && follow(props); if (!root.visible) return;
        mesh.geometry = build(Math.max(0, Math.min(1, props.grip)), Math.max(0, Math.min(1, props.point)), Math.max(0, props.splay)); charm?.glow(Math.max(0, props.charmGlow));
        hand.position.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z); hand.rotation.set(p.rotation[0] * deg, p.rotation[1] * deg, p.rotation[2] * deg + props.twist * Math.PI * 2); if (charm) charm.group.rotation.z = -hand.rotation.z * M; hand.scale.setScalar(p.size);
      } };
    },
  };
}

export function microbotPrefab(P) {
  return {
    label: 'Tiny robot (metal, claws, glowing chest)', category: 'Props',
    // on / position / rotation as in bigHand · size: its body's length (m) · color: the metal · dark: joints and seams · plate: the label on its back, with bars · glow: the light in its chest
    params: { ...PLACE(P), color: P.color('#c9ccd2'), dark: P.color('#2a2228'), plate: P.color('#a9dcea'), glow: P.color('#ff5a9a'), roughness: P.num(0.22, 0, 1, 0.01) },
    // charge: how bright its chest burns (0..) · claw: 0 shut … 1 open · crawl: moves its legs (turns)
    props: { x: 0, y: 0, z: 0, charge: 1, claw: 0.6, crawl: 0 },
    create({ scene, entities }, p) {
      const root = new THREE.Group(), bot = new THREE.Group(); root.add(bot); scene.add(root);
      const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p.roughness, metalness: 0.55 }), light = new THREE.MeshBasicMaterial({ color: p.glow });
      const halo = new THREE.SpriteMaterial({ color: p.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
      const add = (to, list) => { const m = new THREE.Mesh(painted(list), metal); m.castShadow = true; to.add(m); return m; };
      const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 24, 16).scale(sx, sy, sz).translate(x, y, z), ring = (r, t, x, y, z) => new THREE.TorusGeometry(r, t, 10, 28).translate(x, y, z);
      // body: an egg, nose down (−y), its back to +z, the big round shoulder joint on top
      const bars = Array.from({ length: 7 }, (_, i) => [new THREE.BoxGeometry(0.012 + 0.014 * ((i * 7) % 3), 0.085, 0.01).translate(-0.12 + i * 0.04, 0.1, 0.318), p.dark]);
      add(bot, [[ball(0.32, 0, 0.05, 0, 0.92, 1.3, 0.86), p.color], [ball(0.2, 0, -0.3, 0, 1, 0.8, 1), p.dark], [ring(0.2, 0.035, 0, 0, 0).rotateX(Math.PI / 2).translate(0, -0.27, 0), p.color],
        [new THREE.BoxGeometry(0.36, 0.17, 0.05).translate(0, 0.1, 0.285), p.plate], ...bars,
        [new THREE.CylinderGeometry(0.21, 0.21, 0.16, 28).rotateX(Math.PI / 2).translate(0, 0.58, 0), p.color], [ring(0.21, 0.03, 0, 0.58, 0.08), p.dark], [ring(0.13, 0.018, 0, 0.58, 0.085), p.dark], [ball(0.07, 0, 0.58, 0.07), p.color], [limb([[0, 0.4, 0, 0.1], [0, 0.48, 0, 0.09], [0, 0.56, 0, 0.09]], 10, 8), p.dark]]);
      const claws = [0, 1, 2].map((i) => { const h = new THREE.Group(), a = i * Math.PI * 2 / 3 + 0.5; h.position.set(Math.cos(a) * 0.13, -0.38, Math.sin(a) * 0.13); h.rotation.y = -a; const c = new THREE.Group(); h.add(c); bot.add(h); add(c, [[limb([[0, 0, 0, 0.055], [0.1, -0.14, 0, 0.05], [0.09, -0.3, 0, 0.035], [-0.02, -0.4, 0, 0.01]], 10, 14), p.color], [ball(0.062, 0, 0, 0), p.dark]]); return c; });
      const legs = [-1, 1].flatMap((s) => [0.12, -0.14].map((y, i) => { const g = new THREE.Group(); g.position.set(s * 0.27, y, 0); bot.add(g);
        add(g, [[ball(0.075, 0, 0, 0), p.color], [limb([[0, 0, 0, 0.05], [s * 0.16, 0.05, 0.02, 0.055], [s * 0.3, 0.02, 0.04, 0.045]], 10, 10), p.color], [ball(0.062, s * 0.31, 0.02, 0.04), p.dark], [limb([[s * 0.31, 0.02, 0.04, 0.042], [s * 0.4, -0.12, 0.03, 0.045], [s * 0.38, -0.3, 0, 0.02]], 10, 10), p.color], [ball(0.03, s * 0.38, -0.3, 0), p.dark]]); return [g, s, i]; }));
      const core = new THREE.Mesh(ball(0.115, 0, -0.42, 0.05), light), aura = new THREE.Sprite(halo); aura.position.set(0, -0.44, 0.1); bot.add(core, aura);
      const follow = holder(p, entities, root), G = new THREE.Color(p.glow), W = new THREE.Color('#ffffff');
      return { object: root, dispose() { halo.map.dispose(); halo.dispose(); }, update(props) {
        root.visible = root.visible && follow(props); if (!root.visible) return;
        bot.position.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z); bot.rotation.set(p.rotation[0] * deg, p.rotation[1] * deg, p.rotation[2] * deg); bot.scale.setScalar(p.size);
        const k = Math.max(0, props.charge), c = Math.max(0, props.claw); light.color.copy(G).lerp(W, Math.min(0.8, k * 0.35)).multiplyScalar(0.25 + k); aura.scale.setScalar(0.5 + 0.7 * k); halo.opacity = Math.min(1, k * 0.75);
        claws.forEach((h) => { h.rotation.z = 0.75 * c; }); for (const [g, s, i] of legs) g.rotation.z = s * 0.22 * Math.sin((props.crawl + i * 0.5 + (s > 0 ? 0.25 : 0)) * Math.PI * 2);
      } };
    },
  };
}
