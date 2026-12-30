// Ludo — "shiftGate": a dashboard panel with a chromed gear gate, lettering, lamps and a crystal knob with an eye in it · "festoon": a string of little lights
// Both stand still and are lit mostly by themselves: close-ups in the dark.

import * as THREE from 'three';
import { painted } from './splash.js';

const TAU = Math.PI * 2, deg = Math.PI / 180;

function halo() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.5)'); g.addColorStop(0.5, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

/** The slots of a gate: "x:up:down, …" (shares of the panel's width). */
const slotList = (s) => String(s || '').split(',').map((q) => q.split(':').map(Number)).filter((q) => q.length === 3 && q.every(Number.isFinite));

/** The panel's face, drawn once: plate, engraved lines, the gate with its chrome lip, letters and lamps. */
function face(p) {
  const W = 1536, H = 768, c = document.createElement('canvas'), lit = document.createElement('canvas'); c.width = lit.width = W; c.height = lit.height = H;
  const x = c.getContext('2d'), l = lit.getContext('2d'), X = (v) => (v + 0.5) * W, Y = (v) => H / 2 - v * W;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = p.color; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  l.fillStyle = '#000'; l.fillRect(0, 0, W, H);
  for (const v of [0.115, -0.105]) { x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(W * 0.03, Y(v), W * 0.94, 7); x.fillStyle = 'rgba(255,190,190,.25)'; x.fillRect(W * 0.03, Y(v) + 7, W * 0.94, 2); }
  for (let i = 0; i < 14; i++) for (const v of [0.075, -0.075]) { const a = X(-0.44 + i * 0.068), b = Y(v); x.fillStyle = 'rgba(0,0,0,.7)'; x.beginPath(); x.arc(a, b, 5, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,210,210,.6)'; x.beginPath(); x.arc(a - 1.5, b - 1.5, 2, 0, TAU); x.fill(); }
  const S = slotList(p.slots), w = W * 0.036, path = (q, k) => { q.lineCap = q.lineJoin = 'round'; q.lineWidth = k; q.beginPath(); q.moveTo(X(-0.4), Y(0)); q.lineTo(X(0.4), Y(0)); for (const [a, up, dn] of S) { q.moveTo(X(a), Y(up)); q.lineTo(X(a), Y(-dn)); } q.stroke(); };
  x.save(); x.shadowColor = '#000'; x.shadowBlur = 18; x.shadowOffsetY = 8; x.strokeStyle = '#5a5258'; path(x, w + 30); x.restore();
  for (const [k, col] of [[26, '#8d868c'], [21, '#d8d4d8'], [15, '#ffffff'], [10, '#a49ca4'], [5, '#4a444a'], [0, '#0b0709']]) { x.strokeStyle = col; path(x, w + k); }
  l.strokeStyle = '#8a8488'; path(l, w + 19); l.strokeStyle = '#000'; path(l, w + 8);
  const text = (s, a, b, px, col, glow, font = '900', wide = 0) => { for (const [q, f] of [[x, col], [l, glow]]) { q.font = `${font} ${px}px "Arial Narrow", Arial, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; if ('letterSpacing' in q) q.letterSpacing = wide + 'px'; if (q === x) { q.fillStyle = 'rgba(0,0,0,.6)'; q.fillText(s, X(a) + 3, Y(b) + 4); } q.fillStyle = f; q.fillText(s, X(a), Y(b)); } };
  const marks = String(p.marks || '').split(',').map((s) => s.trim());
  marks.forEach((m, i) => { const a = S[i], b = S[i + 1]; if (m && a) text(m, b ? (a[0] + b[0]) / 2 : a[0] + 0.1, 0.09, 27, '#e8dcd8', '#6a6058', '700', 2); });
  text(p.title, -0.06, -0.165, 34, '#f4eee8', '#8a827a', '700', 5); text(p.left, S[0] ? S[0][0] - 0.1 : -0.3, -0.145, 128, p.gold, '#3a1c06'); text(p.right, S[1] ? S[1][0] + 0.1 : 0.2, -0.145, 128, p.gold, '#3a1c06');
  const lamp = (a, b, u, v, col) => { for (const q of [x, l]) { q.fillStyle = q === x ? '#160a0c' : '#000'; q.fillRect(X(a) - 5, Y(b) - 5, u * W + 10, v * W + 10); q.fillStyle = col; q.fillRect(X(a), Y(b), u * W, v * W); } };
  lamp(-0.42, 0.215, 0.036, 0.04, '#ff5a20'); lamp(-0.33, 0.21, 0.022, 0.022, '#f4f0ff'); lamp(-0.285, 0.21, 0.018, 0.022, '#c01028'); lamp(0.08, 0.215, 0.11, 0.045, '#150a10'); lamp(0.27, 0.225, 0.1, 0.045, '#dfe6ee'); lamp(0.335, 0.21, 0.018, 0.018, '#e0a020');
  ['#ffe08a', '#ff6a7a', '#ffe08a', '#7ae0c0', '#6ab0ff', '#ffb0d0', '#ffe08a'].forEach((col, i) => lamp(-0.235 + i * 0.016, 0.21, 0.01, 0.014, col));
  const map = new THREE.CanvasTexture(c), glow = new THREE.CanvasTexture(lit); map.colorSpace = glow.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { map, glow };
}

export function shiftGatePrefab(P) {
  return {
    label: 'Gear gate (panel with a crystal knob)', category: 'Props',
    // size: the panel's width (m); its height is half. It faces +z · slots: the cross bars of the gate — "x:up:down, …", in shares of the width (the long slot runs from −0.4 to 0.4)
    // title / left / right / marks: the lettering (marks: one between each pair of slots) · knobSize: the ball's radius, as a share of the width
    params: { position: P.vec3([0, 1, 0]), rotation: P.vec3([0, 0, 0]), size: P.num(0.6, 0.01, 100, 0.01), color: P.color('#8c1620'), gold: P.color('#c9862e'), slots: P.text('-0.22:0.13:0.13, 0:0.09:0.09, 0.22:0.13:0.13'), title: P.text('SPARE TIRE SYSTEM'), left: P.text('F'), right: P.text('R'), marks: P.text('FREE, OPEN'), knob: P.color('#ff2a7a'), knobSize: P.num(0.07, 0, 0.3, 0.005) },
    // knobX / knobY: where the knob is on the panel (m, from its centre) · glow: the light inside it (0..) · lit: how bright the panel's own lights are · look: turns the eye (turns)
    props: { x: 0, y: 0, z: 0, knobX: 0, knobY: 0, glow: 0.4, lit: 1, look: 0 },
    create({ scene, id }, p) {
      const g = new THREE.Group(), k = new THREE.Group(); g.name = id; scene.add(g); g.add(k); const w = p.size, t = face(p), C = new THREE.Color(p.knob), hex = (q) => '#' + C.clone().multiplyScalar(q).getHexString();
      const front = new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.glow, emissive: 0xffffff, roughness: 0.38, metalness: 0.15 }), side = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.color).multiplyScalar(0.7), roughness: 0.4 });
      const add = (to, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; to.add(m); return m; };
      add(g, new THREE.PlaneGeometry(w, w / 2), front); add(g, new THREE.BoxGeometry(w * 1.02, w * 0.52, w * 0.04).translate(0, 0, -w * 0.021), side); add(g, new THREE.CylinderGeometry(w * 0.022, w * 0.022, w * 1.02, 20).rotateZ(Math.PI / 2).translate(0, -w * 0.262, w * 0.01), side);
      // the knob: an eye set in a ball of resin, on a chrome stem
      const r = p.knobSize * w, disc = (a, z) => new THREE.CircleGeometry(a, 32).translate(0, 0, z), eye = new THREE.Group(), solid = new THREE.MeshBasicMaterial({ vertexColors: true }), stem = new THREE.MeshStandardMaterial({ color: '#d8d4d8', roughness: 0.2, metalness: 0.7 });
      const lid = (s) => new THREE.TorusGeometry(0.42, 0.13, 10, 28, Math.PI).scale(1, 0.62, 0.8).rotateZ(s < 0 ? Math.PI : 0).translate(0, s * 0.02, 0.3);
      add(eye, painted([[new THREE.SphereGeometry(0.44, 28, 18).scale(1, 0.8, 0.8), '#f6dfe4'], [lid(1), hex(0.42)], [lid(-1), hex(0.5)], [disc(0.25, 0.362), hex(0.3)], [disc(0.22, 0.366), hex(1)], [new THREE.RingGeometry(0.12, 0.15, 28).translate(0, 0, 0.37), '#ffc4dc'], [disc(0.085, 0.372), '#1c0410'], [disc(0.045, 0.378).translate(0.07, 0.08, 0), '#ffffff'], [disc(0.025, 0.378).translate(-0.05, -0.06, 0), '#ffffff']]), solid);
      eye.scale.setScalar(r * 1.25); k.add(eye); add(k, new THREE.CylinderGeometry(r * 0.2, r * 0.28, r * 1.6, 16).rotateX(Math.PI / 2).translate(0, 0, -r * 1.5), stem);
      const resin = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { tint: { value: C.clone().convertLinearToSRGB() }, power: { value: 0.4 } },
        vertexShader: 'varying vec3 vN, vV; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -q.xyz; gl_Position = projectionMatrix * q; }',
        fragmentShader: 'uniform vec3 tint; uniform float power; varying vec3 vN, vV; void main() { vec3 n = normalize(vN), v = normalize(vV); float f = 1. - max(0., dot(n, v)), s = pow(max(0., dot(reflect(-v, n), normalize(vec3(.4, .7, .6)))), 40.) + .5 * pow(max(0., dot(reflect(-v, n), normalize(vec3(-.6, -.3, .7)))), 20.); gl_FragColor = vec4(mix(tint * (.35 + .5 * power), vec3(1., .8, .88), pow(f, 3.) * .7) + s, clamp(.22 + .6 * pow(f, 1.6) + s, 0., 1.)); }' });
      const ball = add(k, new THREE.SphereGeometry(r, 40, 28), resin); ball.renderOrder = 3; const sm = new THREE.SpriteMaterial({ map: halo(), color: p.knob, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), aura = new THREE.Sprite(sm); aura.position.z = r * 1.2; aura.renderOrder = 4; k.add(aura); if (!r) k.visible = false;
      const place = (q) => { g.position.set(p.position[0] + (q.x || 0), p.position[1] + (q.y || 0), p.position[2] + (q.z || 0)); g.rotation.set(...p.rotation.map((v) => v * deg)); };
      return { object: g, anchor: () => g.position.clone(), place,
        update(q) { place(q); k.position.set(q.knobX || 0, q.knobY || 0, r * 1.9); const v = Math.max(0, q.glow); front.emissiveIntensity = Math.max(0, q.lit); resin.uniforms.power.value = v; eye.rotation.y = (q.look || 0) * TAU; aura.visible = v > 0.01; aura.scale.setScalar(r * (2.5 + 3.5 * v)); sm.opacity = Math.min(1, v * 0.8); },
        dispose() { for (const o of [t.map, t.glow, front, side, solid, stem, resin, sm.map, sm]) o.dispose(); } };
    },
  };
}

export function festoonPrefab(P) {
  return {
    label: 'String of lights (stars or bulbs)', category: 'Lights',
    // from / to: where it hangs (m) · sag: how far its middle drops (m) · count: lights · size: a light's radius (m) · halo: the glow around each, in sizes · drop: how far below a light its glow sits (it lights the wall under it)
    params: { from: P.vec3([-2, 2, 0]), to: P.vec3([2, 2, 0]), sag: P.num(0.3, 0, 20, 0.01), count: P.num(12, 1, 200, 1), size: P.num(0.03, 0.002, 5, 0.001), halo: P.num(7, 0, 40, 0.5), drop: P.num(1.5, 0, 20, 0.1), shape: P.select('star', ['star', 'bulb']), color: P.color('#ffc04a'), heart: P.color('#fff2c0'), wire: P.color('#17130e'), seed: P.num(1, 0, 999, 1) },
    // glow: how bright (1 = on) · swing: the string swings (m) · twinkle (0..1): the lights flicker
    props: { x: 0, y: 0, z: 0, glow: 1, swing: 0, twinkle: 0 },
    create({ scene, id }, p) {
      const g = new THREE.Group(); g.name = id; scene.add(g); const n = p.count | 0, A = new THREE.Vector3(...p.from), D = new THREE.Vector3(...p.to).sub(A), at = (u) => A.clone().addScaledVector(D, u).add(new THREE.Vector3(0, -p.sag * 4 * u * (1 - u), 0)), rnd = (i) => { const s = Math.sin((i + 1) * 127.1 + p.seed * 311.7) * 43758.5; return s - Math.floor(s); };
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => at(i / 16))), 48, p.size * 0.12, 5), new THREE.MeshBasicMaterial({ color: p.wire })); g.add(wire);
      const star = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15); };
      const geo = p.shape === 'star' ? star() : new THREE.SphereGeometry(0.7, 14, 10).scale(1, 1.3, 1), mat = new THREE.MeshBasicMaterial({ color: p.heart }), M = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pts = [];
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, o = at(u); o.y -= p.size * (0.9 + rnd(i)); q.setFromEuler(e.set((rnd(i + 50) - 0.5) * 0.9, (rnd(i + 90) - 0.5) * 1.6, (rnd(i + 20) - 0.5) * 1.2)); M.setMatrixAt(i, m.compose(o, q, new THREE.Vector3().setScalar(p.size))); pts.push(o.x, o.y - p.size * p.drop, o.z, o.x, o.y, o.z); }
      M.frustumCulled = false; g.add(M); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const map = halo(), pm = new THREE.PointsMaterial({ map, color: p.color, size: p.size * p.halo * 2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), dots = new THREE.Points(pg, pm); dots.frustumCulled = false; dots.renderOrder = 2; if (p.halo > 0) g.add(dots);
      const heart = new THREE.Color(p.heart), glow = new THREE.Color(p.color), place = (v) => g.position.set(v.x || 0, v.y || 0, v.z || 0);
      return { object: g, anchor: () => at(0.5).add(g.position), place, update(v, dt, t) { place(v); g.position.x += (v.swing || 0) * Math.sin((t || 0) * 5.1); const k = Math.max(0, v.glow) * (1 - Math.max(0, v.twinkle || 0) * (0.5 + 0.5 * Math.sin((t || 0) * 23))); mat.color.copy(heart).multiplyScalar(0.12 + 1.3 * k); pm.color.copy(glow).multiplyScalar(k); }, dispose() { map.dispose(); pm.dispose(); mat.dispose(); geo.dispose(); pg.dispose(); M.dispose(); } };
    },
  };
}
