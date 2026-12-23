// What a vehicle's cabin can wear besides its seats (prefab `vehicle`):
//   stainMesh: a splash that creeps over the windscreen from one side with a ragged edge the light burns through
//   (one mesh, one small texture that says when each spot is covered; no lights, no second render)
//   mirrorMesh: the rear-view mirror hanging inside, with a small painted street as its reflection
import * as THREE from 'three';

const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.28 + noise(x * 5.1, y * 5.1, s + 2) * 0.17;

/** r = its own mottling, a = when the stain gets there (1 = first). u 0 → 1 across, starting at the splash's side; the lower far corner is the last. */
function stainTexture(seed, sides, holes) {
  const w = 256, h = 96, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u0 = x / (w - 1), u = sides ? 1 - Math.abs(2 * u0 - 1) : u0, v = y / (h - 1), k = (y * w + x) * 4;
    let when = 0.62 * u + 0.2 * (1 - v) * u + 0.5 * (fbm(u0 * 7, v * 3.2, seed) - 0.5) + 0.14 * (noise(u0 * 34, v * 9, seed + 5) - 0.5) + 0.1;
    if (sides) when += 0.42 * Math.pow(1 - v, 1.5) - 0.06;   // thrown at the top of the glass: the foot stays clear
    if (holes > 0) when += holes * 0.5 * Math.max(0, noise(u0 * 40 + v * 6, v * 13, seed + 21) - 0.45) / 0.55;   // it dries in spots: they open first
    d[k] = 255 * fbm(u0 * 5, v * 2.4, seed + 9); d[k + 1] = d[k + 2] = 0; d[k + 3] = 255 * (1 - Math.min(1, Math.max(0, when)));
  }
  const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** glass: true = it colours what is behind it and glows a little by itself (juice: the sun shines through), false = opaque. holes 0..1: spots that open as it retreats.
 * lo / hi: [y, z] of the glass's foot and top (inside face), half: half its width. from: 'left' (+x) | 'right' (−x) | 'sides' (both, towards the middle). → { mesh, set(0..1) } */
export function stainMesh({ lo, hi, half, color, edge, from = 'right', seed = 1, glass = false, holes = 0 }) {
  const geo = new THREE.PlaneGeometry(1, 1, 16, 6), P = geo.attributes.position, U = geo.attributes.uv, s = from === 'left' ? 1 : -1;
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); P.setXYZ(i, s * half * (1 - 2 * u), lo[0] + (hi[0] - lo[0]) * v, lo[1] + (hi[1] - lo[1]) * v); }
  const cut = { value: 2 }, rim = { value: new THREE.Color(edge) };
  const mat = new THREE.MeshBasicMaterial({ color, map: stainTexture(seed, from === 'sides', holes), side: THREE.DoubleSide,
    ...(glass ? { transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcColorFactor } : {}) });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.stainCut = cut; sh.uniforms.stainEdge = rim;
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float stainCut; uniform vec3 stainEdge;\nvoid main() {')
      .replace('#include <map_fragment>', `vec4 st = texture2D(map, vMapUv); if (st.a < stainCut) discard;
        float thick = smoothstep(0.0, ${glass ? '0.3' : '0.05'}, st.a - stainCut);   // thin at its edge: the light burns through
        diffuseColor.rgb = mix(stainEdge, diffuseColor.rgb * (0.45 + 1.1 * st.r), thick);`);
  };
  mat.customProgramCacheKey = () => (glass ? 'stain|glass' : 'stain');
  const mesh = new THREE.Mesh(geo, mat); mesh.visible = false; if (glass) mesh.renderOrder = 5;
  return { mesh, set(k) { mesh.visible = k > 0.001; cut.value = 1.02 - 1.0 * Math.min(1, k); } };
}

/** The street behind, painted small: sky, two rows of houses, the road and its line. */
function streetPicture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'), hx = 128, hy = 40;
  const sky = g.createLinearGradient(0, 0, 0, hy); sky.addColorStop(0, '#b9c6cc'); sky.addColorStop(1, '#f3d3b8'); g.fillStyle = sky; g.fillRect(0, 0, 256, hy);
  g.fillStyle = '#4d5357'; g.fillRect(0, hy, 256, 40);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = 128 * Math.pow(0.62, i), b = 128 * Math.pow(0.62, i + 1), k = 0.55 + 0.5 * hash(i, s, 3);
    g.fillStyle = ['#59605f', '#76695c', '#444c50', '#8a7f70'][(i * 3 + (s > 0 ? 1 : 0)) % 4];
    g.beginPath(); g.moveTo(hx + s * a, hy - a * k); g.lineTo(hx + s * b, hy - b * k); g.lineTo(hx + s * b, hy + b * 0.12); g.lineTo(hx + s * a, hy + a * 0.12); g.fill();
  }
  g.fillStyle = '#e9e4d6'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 9, 80); g.lineTo(hx + 3, 80); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** The cloth under the roof: a dark, slightly bent sheet (z0 back, z1 front) that hides the painted steel from inside. */
export function headliner({ y, z0, z1, half, color }) {
  const geo = new THREE.PlaneGeometry(half * 2, z1 - z0, 8, 6).rotateX(Math.PI / 2).translate(0, y, (z0 + z1) / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); return m;
}

/** Unlit skins over the dashboard and the front seat backs: a closed cabin, with no edge light on them. Same boxes as the vehicle's own, a hair larger. */
export function darkCabin({ W, belt, dashZ, cp, color, seats }) {
  const g = new THREE.Group(), e = 0.008, m = new THREE.MeshBasicMaterial({ color }), ms = new THREE.MeshBasicMaterial({ color: new THREE.Color(seats).multiplyScalar(0.3) });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18 + e, 0.22 + e, 0.32 + e), m); dash.position.set(0, belt - 0.06, dashZ); g.add(dash);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(W * 0.36 + e, (cp ? 0.44 : 0.62) + e, 0.12 + e), ms); b.position.set(s * W * 0.22, cp ? 0.66 : 0.75, -0.18); b.rotation.x = -0.18; g.add(b); }
  return g;
}

/** The mirror's group: at [x, y, z] (the middle of the glass, facing −z), hanging from a roof at height `roof`. */
export function mirrorMesh({ at, roof, width = 0.24 }) {
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.6 }), h = width * 0.32;
  const add = (geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(at[0] + x, at[1] + y, at[2] + z); g.add(q); return q; };
  add(new THREE.BoxGeometry(width, h, 0.025), dark, 0, 0, 0.014);
  const up = Math.max(0.01, roof - at[1] - h / 2); add(new THREE.BoxGeometry(0.014, up, 0.014), dark, 0, h / 2 + up / 2, 0.014);
  add(new THREE.PlaneGeometry(width * 0.93, h * 0.82).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: streetPicture() }), 0, 0, 0);
  return g;
}
