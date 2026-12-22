// Ludo — Flying through clouds: a sky of clouds all round (also below: there is no ground up there), banks of cloud that rush past
// the camera, and four-pointed glints on shiny things.

import * as THREE from 'three';

const N3 = /* glsl */`
float cH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cH(i), cH(i + vec3(1, 0, 0)), f.x), mix(cH(i + vec3(0, 1, 0)), cH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(cH(i + vec3(0, 0, 1)), cH(i + vec3(1, 0, 1)), f.x), mix(cH(i + vec3(0, 1, 1)), cH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float cF(vec3 p, int n) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { if (i >= n) break; s += a * cN(p); p = p.yzx * 2.03 + 11.7; a *= 0.5; } return s; }`;

const hash = (i, k) => { const s = Math.sin((i + 1) * k) * 43758.5453; return s - Math.floor(s); };

export function cloudscapePrefab(P) {
  return {
    label: 'Cloudscape (a sky of clouds all round, for flying)', category: 'Environment',
    params: { top: P.color('#1d5a78'), horizon: P.color('#8fb8b4'), bottom: P.color('#d8c49a'), lit: P.color('#ffe2a8'), shade: P.color('#6f8a90'), cover: P.num(0.5, 0, 1, 0.01), size: P.num(1, 0.1, 10, 0.05),
      wisp: P.num(0.5, 0, 2, 0.05), sunDirection: P.vec3([0.4, 0.5, 1]), sunColor: P.color('#fff0cc'), sunGlow: P.num(1, 0, 4, 0.05), speed: P.num(0.02, -1, 1, 0.005), seed: P.num(1, 0, 999, 1) },
    // top / horizon / bottom: the air, from straight up to straight down · lit / shade: the clouds' sunny side and their hollows · cover: how much of the sky they fill
    // size: of the billows · wisp: how torn their edges are · sunDirection, sunColor, sunGlow: where the light comes from, and its bright haze
    // Several can exist (one per moment): show one at a time. It hides the ordinary sky, which can stay on: it still lights and reflects
    // light: brightness · drift: moves the clouds (turns their pattern)
    props: { light: 1, drift: 0 },
    create({ scene }, p) {
      const C = (h) => ({ value: new THREE.Color(h) });
      const u = { top: C(p.top), hor: C(p.horizon), bot: C(p.bottom), lit: C(p.lit), shade: C(p.shade), sunC: C(p.sunColor), sunD: { value: new THREE.Vector3(...p.sunDirection).normalize() }, k: { value: new THREE.Vector4(p.cover, 2.2 / p.size, p.wisp, p.sunGlow) }, t: { value: 0 }, li: { value: 1 }, seed: { value: p.seed * 7.31 } };
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(880, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
        vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 top, hor, bot, lit, shade, sunC, sunD; uniform vec4 k; uniform float t, li, seed; varying vec3 vD; ${N3}
void main() {
  vec3 d = normalize(vD); float s = max(dot(d, sunD), 0.0);
  float h = 1.08 * d.y * d.y / (d.y * d.y + 0.08);   // flat at the horizon: no line there
  vec3 c = mix(hor, d.y > 0.0 ? top : bot, h);
  c += sunC * (pow(s, 6.0) * 0.22 + pow(s, 40.0) * 0.5) * k.w;
  vec3 q = d * k.y + vec3(seed + t, t * 0.3, 0.0);
  vec3 w = vec3(cN(q * 1.3 + 4.0), cN(q * 1.3 + 9.0), cN(q * 1.3 + 17.0)) - 0.5;
  q += w * k.z;
  float n = cF(q, 6), toSun = cF(q + sunD * 0.22, 4), lo = mix(0.66, 0.3, k.x);
  float a = smoothstep(lo, lo + 0.2, n);
  float l = clamp(0.45 + 3.4 * (n - toSun) + 0.35 * s, 0.0, 1.0);                      // the side turned to the sun
  float rim = (1.0 - smoothstep(lo + 0.02, lo + 0.26, n)) * (0.25 + pow(s, 3.0));        // thin edges let the light through
  vec3 cl = mix(shade, lit, l) + sunC * rim * 0.45 * k.w;
  gl_FragColor = vec4(mix(c, cl, a * 0.94) * li, 1.0);
}` }));
      mesh.frustumCulled = false; mesh.renderOrder = 0.5;   // after the solid things: only what is left of the picture is painted
      mesh.onBeforeRender = (r, sc, cam) => { mesh.position.setFromMatrixPosition(cam.matrixWorld); mesh.updateMatrixWorld(); mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, mesh.matrixWorld); };
      scene.add(mesh);
      return { object: mesh, update(props, dt = 0) { if (dt > 0 && dt < 0.5) u.t.value += dt * p.speed; u.t.value %= 1000; u.li.value = Math.max(0, props.light); u.seed.value = p.seed * 7.31 + props.drift; } };
    },
  };
}

/** Four soft puffs in one picture: r = how lit, a = how thick. Drawn once, shared. */
let PUFFS = null;
function puffTexture() {
  if (PUFFS) return PUFFS;
  const S = 128, W = S * 2, px = new Uint8Array(W * W * 4), lat = (x, y, s) => hash(x * 57 + y * 131 + s * 17, 12.9898);
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (lat(i, j, s) * (1 - f) + lat(i + 1, j, s) * f) * (1 - g) + (lat(i, j + 1, s) * (1 - f) + lat(i + 1, j + 1, s) * f) * g; };
  const fbm = (x, y, s) => { let v = 0, a = 0.5; for (let o = 0; o < 5; o++) { v += a * noise(x, y, s + o); x *= 2.03; y *= 2.03; a *= 0.45; } return v; };
  for (let k = 0; k < 4; k++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = (i + 0.5) / S * 2 - 1, y = (j + 0.5) / S * 2 - 1, r = Math.hypot(x, y * 1.25), n = fbm(x * 1.4 + 9, y * 1.4 + 9, k * 40), up = fbm(x * 1.4 + 9 - 0.15, y * 1.4 + 9 + 0.4, k * 40);
    const a = Math.max(0, Math.min(1, (1 - r + (n - 0.5) * 1.0) * 1.15)) * Math.max(0, Math.min(1, (1 - Math.max(Math.abs(x), Math.abs(y))) * 5)), l = Math.max(0, Math.min(1, 0.5 + 1.0 * (n - up) + 0.4 * y));
    const o = ((j + (k >> 1) * S) * W + i + (k & 1) * S) * 4; px[o] = px[o + 1] = px[o + 2] = l * 255; px[o + 3] = a * a * (3 - 2 * a) * 255;
  }
  PUFFS = new THREE.DataTexture(px, W, W); PUFFS.magFilter = PUFFS.minFilter = THREE.LinearFilter; PUFFS.needsUpdate = true; return PUFFS;
}

export function cloudbankPrefab(P) {
  return {
    label: 'Cloud banks (soft clouds that rush past the camera)', category: 'Environment',
    params: { position: P.vec3([0, 10, 0]), area: P.vec3([60, 30, 260]), clear: P.num(9, 0, 200, 0.5), count: P.num(36, 1, 200, 1), sizeMin: P.num(10, 0.5, 300, 0.5), sizeMax: P.num(34, 0.5, 300, 0.5),
      lit: P.color('#ffe9c4'), shade: P.color('#8aa0a4'), opacity: P.num(0.7, 0, 1, 0.01), near: P.num(14, 0.5, 200, 0.5), seed: P.num(1, 0, 999, 1) },
    // position: the middle of the way through them (x, y) · area: how far they spread to each side and up / down, and how long the stretch is; it repeats for ever along z
    // clear: radius (m) kept free round the way, so they never cover what the player must see · near: they fade out this close to the camera, instead of cutting through it
    // They stand still in the world: whoever moves makes them rush past. x, y, z: moves them all (z = -20 * t: wind) · opacity: × the param
    props: { opacity: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const N = Math.max(1, p.count | 0), quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv); g.instanceCount = N;
      const at = new Float32Array(N * 4), look = new Float32Array(N * 2), [AX, AY, AZ] = p.area;
      for (let i = 0; i < N; i++) {
        const s = i + p.seed * 101, size = p.sizeMin + (p.sizeMax - p.sizeMin) * hash(s, 5.71) ** 1.5; let x = (hash(s, 12.9898) * 2 - 1) * AX, y = (hash(s, 78.233) * 2 - 1) * AY; const r = Math.hypot(x, y) || 1, min = p.clear + size * 0.5; if (r < min) { x *= min / r; y *= min / r; }
        at.set([x, y, ((i + hash(s, 3.17)) / N) * AZ, size], i * 4); look.set([Math.floor(hash(s, 9.13) * 4), 0.75 + 0.25 * hash(s, 2.31)], i * 2);
      }
      g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('look', new THREE.InstancedBufferAttribute(look, 2));
      const u = { map: { value: puffTexture() }, lit: { value: new THREE.Color(p.lit) }, shade: { value: new THREE.Color(p.shade) }, op: { value: 1 }, len: { value: AZ }, near: { value: p.near }, base: { value: new THREE.Vector3() } };
      const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: u,
        vertexShader: `attribute vec4 at; attribute vec2 look; uniform float len, near, op; uniform vec3 base; varying vec2 vU; varying float vA;
void main() { vec3 c = vec3(base.xy + at.xy, 0.0); float z0 = cameraPosition.z - len * 0.5; c.z = z0 + mod(base.z + at.z - z0, len);
  vec4 v = viewMatrix * vec4(c, 1.0); float d = -v.z, side = look.x; v.xy += position.xy * at.w * vec2(1.0, 0.8);
  vA = op * look.y * smoothstep(near * 0.4, near * 1.6, d) * (1.0 - smoothstep(len * 0.32, len * 0.48, d));
  vU = (uv * 0.96 + 0.02 + vec2(mod(side, 2.0), floor(side / 2.0))) * 0.5; gl_Position = projectionMatrix * v; if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
        fragmentShader: 'uniform sampler2D map; uniform vec3 lit, shade; varying vec2 vU; varying float vA; void main() { vec4 m = texture2D(map, vU); float a = m.a * vA; if (a < 0.004) discard; gl_FragColor = vec4(mix(shade, lit, m.r), a); }' }));
      mesh.frustumCulled = false; mesh.renderOrder = 2; scene.add(mesh);
      return { object: mesh, update(props) { u.base.value.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z); u.op.value = p.opacity * Math.max(0, props.opacity); } };
    },
  };
}

export function glintsPrefab(P) {
  return {
    label: 'Glints (four-pointed sparkles on something shiny)', category: 'Effects',
    params: { attach: P.entity(''), attachPart: P.select('root', ['root', 'chest', 'head']), position: P.vec3([0, 1, 0]), size: P.vec3([0.7, 1.6, 0.5]), count: P.num(9, 1, 80, 1), star: P.num(0.5, 0.02, 20, 0.01), rate: P.num(1.1, 0.05, 10, 0.05), color: P.color('#ffffff'), seed: P.num(1, 0, 999, 1) },
    // attach / attachPart: what they shine on (empty: a fixed place) · position, size: the middle and extent of the box they appear in (m)
    // star: how big a glint gets · rate: how often each one flashes (per second), every time somewhere else
    props: { opacity: 1 },
    create({ scene, entities }, p) {
      const N = Math.max(1, p.count | 0), quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.instanceCount = N;
      const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); const col = { value: new THREE.Color(p.color) };
      const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { col },
        vertexShader: 'attribute vec4 at; varying vec2 vP; void main() { vP = position.xy; vec4 v = viewMatrix * vec4(at.xyz, 1.0); float a = 0.35; v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * at.w; gl_Position = projectionMatrix * v; }',
        fragmentShader: 'uniform vec3 col; varying vec2 vP; void main() { vec2 q = abs(vP); float r = length(vP), a = max(0.0, 1.0 - r); float s = a * a * (0.012 / (q.x + 0.012) + 0.012 / (q.y + 0.012)) + 0.5 * exp(-r * r * 60.0); gl_FragColor = vec4(col * s, 1.0); }' }));
      mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh); const o = new THREE.Vector3();
      return { object: mesh, update(props, dt, t = 0) {
        const a = p.attach ? entities.get(p.attach)?.inst?.anchor?.(p.attachPart) : null; o.set(...p.position); if (a) o.add(a);
        for (let i = 0; i < N; i++) { const f = t * p.rate * (0.7 + 0.6 * hash(i, 4.7)) + hash(i + p.seed, 8.3) * 9, n = Math.floor(f), k = Math.sin((f - n) * Math.PI) ** 6, s = i * 31 + n * 7 + p.seed * 101;
          at.setXYZW(i, o.x + (hash(s, 12.9898) - 0.5) * p.size[0], o.y + (hash(s, 78.233) - 0.5) * p.size[1], o.z + (hash(s, 37.719) - 0.5) * p.size[2], p.star * (0.4 + 0.6 * hash(s, 5.31)) * k * Math.max(0, props.opacity)); }
        at.needsUpdate = true;
      } };
    },
  };
}
