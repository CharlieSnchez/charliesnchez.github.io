// Ludo — polished metal seen side on, over a flat background: a beast's head in relief that cracks and bursts, and a bullet.
// The head is a card: its volume is worked out in the shader, so it only holds up in profile (camera on +z of it).
// Its pixels are opaque and blended with `backdrop`, because `look.void` replaces the background by depth.

import * as THREE from 'three';

/** Catmull-Rom: one more point in the middle of each stretch, so the drawing has no corners. */
const round = (l, closed) => l.flatMap((b, i) => { const n = l.length, at = (k) => (closed ? l[(k + n) % n] : l[Math.max(0, Math.min(n - 1, k))]); if (!closed && i === n - 1) return [b];
  const a = at(i - 1), c = at(i + 1), d = at(i + 2); return [b, [0, 1].map((k) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16)]; });
const px = (l) => l.map(([x, y]) => `vec2(${((x - 448) / 400).toFixed(4)},${((205 - y) / 400).toFixed(4)})`);   // drawn over a 400 px per unit profile, nose at (448, 205)
/** Skips a drawing far from the point: most of the head is far from most of them. */
const far = (l) => { const x = l.map((q) => (q[0] - 448) / 400), y = l.map((q) => (205 - q[1]) / 400), f = (v) => v.toFixed(3); return `if (p.x < ${f(Math.min(...x) - 0.09)} || p.x > ${f(Math.max(...x) + 0.09)} || p.y < ${f(Math.min(...y) - 0.09)} || p.y > ${f(Math.max(...y) + 0.09)}) return 1.0;`; };
const poly = (name, l0, l = round(l0, true)) => `const vec2 ${name}[${l.length}] = vec2[${l.length}](${px(l).join(',')});
float sd${name}(vec2 p) { ${far(l)} float d = 9.0, s = 1.0; int j = ${l.length - 1}; for (int i = 0; i < ${l.length}; i++) { vec2 a = ${name}[i], e = ${name}[j] - a, w = p - a, b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= a.y, p.y < ${name}[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; j = i; } return s * sqrt(d); }`;
const line = (name, l0, l = round(l0)) => `const vec2 ${name}[${l.length}] = vec2[${l.length}](${px(l).join(',')});
float sd${name}(vec2 p) { ${far(l)} float d = 9.0; for (int i = 1; i < ${l.length}; i++) { vec2 a = ${name}[i - 1], e = ${name}[i] - a, w = p - a, b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0); d = min(d, dot(b, b)); } return sqrt(d); }`;
const curve = (name, l0, l = [l0[0], ...round(round(l0.slice(1)))]) => `const vec2 ${name}[${l.length}] = vec2[${l.length}](${l.map(([x, y]) => `vec2(${x.toFixed(3)},${y.toFixed(3)})`).join(',')});
float at${name}(float x) { float v = ${name}[0].y; for (int i = 1; i < ${l.length}; i++) { vec2 a = ${name}[i - 1], b = ${name}[i]; v = mix(v, b.y, clamp((x - a.x) / (b.x - a.x), 0.0, 1.0)); } return v; }`;

/** What polished metal mirrors in a white studio, by how much it looks up (−1 … 1). Linear colours. */
const METAL = `vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 mirror(float u, vec3 tint, vec3 low) {
  vec3 c = mix(tint * 0.62, tint, smoothstep(0.25, 0.85, u));
  c = mix(mix(tint, low, 0.5) * 0.42, c, smoothstep(-0.02, 0.34, u));
  c = mix(low * 1.12, c, smoothstep(-0.2, -0.04, u));
  c = mix(low * 0.5, c, smoothstep(-0.62, -0.3, u));
  return mix(tint * 0.75, c, smoothstep(-0.98, -0.75, u)); }`;

export function beastHeadPrefab(P) {
  return {
    label: 'Chrome beast head (in profile; cracks and bursts)', category: 'Props',
    params: { position: P.vec3([0, 0, 0]), size: P.num(1, 0.01, 100, 0.01), metal: P.color('#d9cfe2'), low: P.color('#eef7f1'), eye: P.color('#b2dcee'), flesh: P.color('#ec7f88'), fire: P.color('#ff9a2a'), backdrop: P.color('#f4fafc') },
    // position: the tip of its nose; it looks towards −x · size: m per unit (the head is about 0.8 units high and 2 long)
    // crack 0..1: cracks spread from the nose · burst 0..1: the skull breaks open and burns
    props: { x: 0, y: 0, z: 0, crack: 0, burst: 0 },
    create({ scene }, p) {
      const X0 = -0.75, X1 = 2.3, Y0 = -0.65, Y1 = 1.05, geo = new THREE.PlaneGeometry(X1 - X0, Y1 - Y0).translate((X0 + X1) / 2, (Y0 + Y1) / 2, 0), c = (v) => ({ value: new THREE.Color(v) });
      const u = { metal: c(p.metal), low: c(p.low), eyeC: c(p.eye), flesh: c(p.flesh), fireC: c(p.fire), back: c(p.backdrop), crack: { value: 0 }, burst: { value: 0 }, time: { value: 0 } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, fog: false, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 metal, low, eyeC, flesh, fireC, back; uniform float crack, burst, time; varying vec2 vP;
${METAL}
${curve('TOP', [[-0.004, 0], [0.004, 0.075], [0.05, 0.155], [0.13, 0.195], [0.2, 0.225], [0.28, 0.305], [0.4, 0.365], [0.58, 0.405], [0.83, 0.422], [1.13, 0.417], [1.5, 0.39], [2.3, 0.28]])}
${curve('BOT', [[-0.004, 0], [0.008, -0.06], [0.05, -0.115], [0.12, -0.14], [0.3, -0.15], [0.5, -0.185], [0.72, -0.235], [0.82, -0.29], [0.9, -0.36], [1.05, -0.39], [1.3, -0.385], [2.3, -0.26]])}
${poly('SOCK', [[592, 168], [640, 140], [740, 108], [825, 84], [858, 96], [877, 150], [862, 205], [820, 232], [740, 245], [660, 234], [612, 208]])}
${poly('EYE', [[610, 166], [640, 146], [698, 136], [713, 128], [728, 146], [768, 163], [755, 175], [730, 181], [720, 200], [680, 213], [645, 208], [620, 190]])}
${poly('PUP', [[640, 160], [655, 149], [690, 153], [722, 158], [690, 166], [668, 182], [648, 178]])}
${poly('FIN', [[752, 292], [830, 262], [878, 225], [890, 175], [915, 148], [958, 150], [988, 190], [980, 250], [935, 292], [860, 304]])}
${poly('BROW', [[570, 122], [576, 104], [600, 98], [640, 98], [676, 86], [648, 110], [610, 122]])}
${poly('LIP', [[484, 250], [500, 220], [528, 208], [562, 222], [548, 236], [520, 238], [500, 256]])}
${line('JAW', [[478, 250], [496, 214], [530, 202], [580, 224], [640, 248], [710, 268], [782, 290]])}
${line('FOLD', [[512, 150], [545, 172], [592, 184]])}
${line('CREASE', [[858, 92], [882, 72], [896, 48]])}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.28 + noise(p * 4.3 + 3.0) * 0.15 + noise(p * 9.0) * 0.07; }
float ridge(float d, float w) { return exp(-d * d / (w * w)); }
float S, EY, PU, FI, BR, JA, FO;   // distances to the drawings, kept from the last relief()
float relief(vec2 p) {
  float t = atTOP(p.x), b = atBOT(p.x), k = clamp((p.y - (t + b) * 0.5) / max(0.02, (t - b) * 0.5), -1.0, 1.0), h = sqrt(max(0.0, 1.0 - k * k)) * min(0.36, 0.1 + p.x * 0.9);
  S = sdSOCK(p); EY = sdEYE(p); PU = sdPUP(p); FI = sdFIN(p); BR = sdBROW(p); JA = sdJAW(p); FO = sdFOLD(p); float s = S - 0.012; h += 0.02 * ridge(s, 0.013) - 0.012 * ridge(s + 0.026, 0.014) + 0.03 * smoothstep(0.0, 0.16, -s);
  float e = EY - 0.006; h += 0.012 * ridge(e, 0.008) - 0.014 * smoothstep(0.0, 0.03, -e); h += 0.012 * smoothstep(0.0, 0.025, -PU);
  float f = FI - 0.02; h += 0.03 * ridge(f - 0.008, 0.017) + 0.045 * smoothstep(0.0, 0.1, -f);
  float w = BR; h += 0.012 * ridge(w - 0.01, 0.012) - 0.022 * smoothstep(0.012, -0.02, w);
  h -= 0.026 * ridge(JA, 0.011); h += 0.013 * ridge(sdJAW(p + vec2(0.0, -0.022)), 0.014); h -= 0.02 * ridge(FO, 0.012); h += 0.012 * ridge(sdCREASE(p), 0.012);
  return h; }
vec2 spike(vec2 p, vec2 a, vec2 b, float r, vec2 best) { vec2 e = b - a, w = p - a; float k = clamp(dot(w, e) / dot(e, e), 0.0, 1.0), q = r * (1.0 - k) * (0.75 + 0.7 * k), side = (w.x * e.y - w.y * e.x) / length(e); float d = length(w - e * k) - q; return d < best.x ? vec2(d, side / max(q, 1e-3)) : best; }
vec3 spikes(vec2 p) { vec2 b = vec2(9.0, 0.0);   // distance, −1..1 across, distance to the teeth only
  b = spike(p, vec2(0.13, -0.095), vec2(0.235, -0.185), 0.022, b); b = spike(p, vec2(0.17, -0.085), vec2(0.315, -0.2), 0.027, b); b = spike(p, vec2(0.215, -0.08), vec2(0.4, -0.225), 0.033, b); b = spike(p, vec2(0.1, -0.11), vec2(0.17, -0.165), 0.016, b);
  float teeth = b.x;
  b = spike(p, vec2(0.93, -0.27), vec2(0.66, -0.255), 0.036, b); b = spike(p, vec2(0.96, -0.31), vec2(0.625, -0.298), 0.038, b); b = spike(p, vec2(0.98, -0.35), vec2(0.71, -0.342), 0.036, b); return vec3(b, teeth); }
vec3 cells(vec2 p) { vec2 g = floor(p), f = fract(p), id = vec2(0.0); float a = 9.0, b = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(i, j), c = o + 0.1 + 0.8 * vec2(hash(g + o), hash(g + o + 31.7)); float d = length(c - f); if (d < a) { b = a; a = d; id = g + c; } else b = min(b, d); } return vec3(b - a, id); }
vec3 flame(float k) { vec3 c = mix(vec3(0.05, 0.004, 0.0), fireC * vec3(0.75, 0.3, 0.12), smoothstep(0.1, 0.4, k)); c = mix(c, fireC * 1.1, smoothstep(0.35, 0.62, k)); return mix(c, vec3(1.25, 1.0, 0.62), smoothstep(0.58, 0.9, k)); }
void main() {
  vec2 p = vP; float aa = max(fwidth(p.x), fwidth(p.y)); vec4 c = vec4(back, 0.0);
  float inside = min(atTOP(p.x) - p.y, p.y - atBOT(p.x)); inside = min(inside, (p.x + 0.004) * 1.5); vec3 sp = spikes(p);
  vec2 hole = vec2(0.56, 0.35), hole2 = vec2(0.56, -0.17); float R = burst * 0.36, R2 = max(0.0, burst - 0.35) * 0.26;
  if (inside > -aa * 1.5 && sp.x > -aa) {
    vec2 e = vec2(0.0035, 0.0); float hx = relief(p + e.xy), hy = relief(p + e.yx), h = relief(p); hx -= h; hy -= h; vec3 n = normalize(vec3(-hx, -hy, e.x));
    float grime = fbm(p * vec2(9.0, 14.0)) - 0.5, fine = noise(p * vec2(60.0, 220.0)) - 0.5, up = n.y + grime * 0.1 + n.x * 0.12;
    float s = S, eye = EY - 0.006, pup = PU, fin = FI - 0.02, lip = sdLIP(p), brow = BR;
    vec3 m = mirror(up, metal, low);
    m = mix(m, mirror(up * 0.7 + (p.y - 0.06) * 4.0, eyeC, eyeC * 1.5), smoothstep(aa, -aa, eye)); m = mix(m, mirror(up * 0.6 + 0.1, metal * 0.55, metal * 0.9), smoothstep(aa, -aa, pup));
    vec3 red = flesh * (0.72 + 0.65 * smoothstep(-0.7, 0.6, n.y) + 0.35 * pow(max(0.0, n.y * 0.6 + n.z * 0.7), 14.0)) * (0.9 + 0.4 * grime); m = mix(m, red, smoothstep(aa, -aa, fin)); m = mix(m, flesh * 0.55, smoothstep(aa, -aa, lip));
    m = mix(m, metal * 0.16, 0.85 * smoothstep(0.004, -0.012, brow)); m *= 1.0 - 0.6 * ridge(JA, 0.007) - 0.55 * ridge(FO, 0.006) - 0.4 * ridge(s + 0.014, 0.006) - 0.45 * ridge(eye - 0.004, 0.004);
    m *= 0.94 + 0.12 * fine + 0.3 * grime; m += 0.35 * pow(max(0.0, dot(n, normalize(vec3(-0.35, 0.6, 0.72)))), 40.0);
    float edge = 1.0 - smoothstep(0.0, 0.05, inside); m = mix(m, metal * 1.15 + 0.12, edge * 0.45);   // light wrapping round the outline
    vec3 v = crack + burst < 0.001 ? vec3(1.0) : cells(p * 11.0 + (vec2(noise(p * 26.0), noise(p * 26.0 + 9.0)) - 0.5) * 0.7); vec2 cp = v.yz / 11.0;
    float reach = crack * 1.25 - length((p - vec2(0.0, 0.05)) * vec2(0.8, 1.1)) + (noise(p * 6.0) - 0.5) * 0.35, near = 1.0 - smoothstep(0.1, 0.55, p.x - burst * 0.25);
    float cr = smoothstep(0.075 * (0.5 + 0.5 * near), 0.015, v.x) * smoothstep(0.0, 0.12, reach) * step(0.34 - 0.2 * near, hash(floor(cp * 7.0)));
    m = mix(m, mix(metal * 0.08, mix(fireC * 1.3, vec3(1.3, 1.15, 0.8), 0.65), near), cr);
    float gone = max(step(length((cp - hole) * vec2(0.85, 1.05)), R * 0.95), step(length((cp - hole2) * vec2(0.7, 2.2)), R2)) * step(0.001, burst);
    float k = fbm(p * 8.0 - vec2(0.0, time * 2.6)); m = mix(m, flame(k * 0.95 + (hole2.y > p.y - 0.12 ? 0.42 : 0.0)), gone); m = mix(m, metal * 0.05, gone * smoothstep(0.1, 0.03, v.x) * 0.7);
    c = vec4(m, smoothstep(-aa, aa, inside)); }
  float body = c.a;
  if (sp.x < aa) { float up = -sp.y * 0.95; vec3 m = mirror(up, metal, low) * (sp.z > 0.02 ? 1.0 : 0.9); m = mix(m, metal * 0.12, smoothstep(0.75, 1.0, abs(sp.y)) * 0.6); c = vec4(mix(c.rgb, m, smoothstep(aa, -aa, sp.x)), max(c.a, smoothstep(aa, -aa, sp.x))); }
  vec3 rgb = mix(back, c.rgb, c.a); float a = c.a;
  if (burst > 0.001) {   // the fire that comes out of it
    vec2 q = p - hole - vec2(0.03, 0.1 + 0.17 * burst); float f = fbm(p * vec2(5.0, 4.2) + vec2(0.0, -time * 2.3) + fbm(p * 7.0 + vec2(3.0, -time * 1.7)) * 0.9);
    float w = R * 0.92 - length(q * vec2(0.8, 0.62)) + (f - 0.5) * 0.52 * min(1.0, burst * 2.2) - 0.03 * (1.0 - burst), fa = smoothstep(0.0, 0.1, w) * smoothstep(0.0, 0.12, burst);
    float heat = clamp(0.12 + f * 0.95 + w * 1.0 + smoothstep(-0.12, 0.3, q.y) * 0.3 - 0.25 * (1.0 - smoothstep(-0.14, 0.05, q.y)), 0.0, 1.0);
    rgb = mix(rgb, flame(heat), fa * 0.96); a = max(a, fa);
    vec2 q2 = p - hole2 - vec2(0.02, -0.05); float w2 = R2 * 1.1 - length(q2 * vec2(0.6, 1.5)) + (f - 0.5) * 0.2, fb = smoothstep(0.0, 0.07, w2) * step(0.35, burst); rgb = mix(rgb, flame(0.62 + f * 0.4), fb * 0.9); a = max(a, fb); }
  if (a < 0.01) discard; gl_FragColor = vec4(rgb, 1.0); }` });
      const mesh = new THREE.Mesh(geo, mat), base = new THREE.Vector3(...p.position); mesh.scale.setScalar(p.size); scene.add(mesh);
      return { object: mesh, anchor: () => mesh.position.clone(), update(props, dt, t = 0) { mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); u.crack.value = Math.max(0, Math.min(1, props.crack)); u.burst.value = Math.max(0, Math.min(1, props.burst)); u.time.value = t % 100; } };
    },
  };
}

export function bulletPrefab(P) {
  return {
    label: 'Bullet (grooved metal)', category: 'Props',
    params: { position: P.vec3([0, 0, 0]), length: P.num(0.12, 0.001, 50, 0.001), width: P.num(0.11, 0.001, 50, 0.001), grooves: P.num(6, 0, 24, 1), metal: P.color('#d8c8d2'), low: P.color('#f6f0f2') },
    // points towards +x · turn, tilt: turns (1 = 360°), rolling round its own axis and tipping up · x/y/z: offset
    props: { x: 0, y: 0, z: 0, turn: 0, tilt: 0 },
    create({ scene }, p) {
      const prof = [[0, 0], [0.82, 0], [0.96, 0.03], [1, 0.1], [1, 0.42], [0.95, 0.6], [0.82, 0.77], [0.6, 0.9], [0.32, 0.98], [0, 1]].map(([r, y]) => new THREE.Vector2((r * p.width) / 2, (y - 0.5) * p.length));
      const geo = new THREE.LatheGeometry(prof, 48).rotateZ(-Math.PI / 2), c = (v) => ({ value: new THREE.Color(v) }), g = new THREE.Group();
      const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { metal: c(p.metal), low: c(p.low), n: { value: p.grooves }, len: { value: p.length } },
        vertexShader: 'varying vec3 vN, vQ; void main() { vQ = position; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 metal, low; uniform float n, len; varying vec3 vN, vQ; ${METAL}
void main() { vec3 q = normalize(vN); if (q.z < 0.0) q = -q; float x = vQ.x / len, a = atan(vQ.z, vQ.y) * n / 6.2832 + x * 0.35, d = abs(fract(a) - 0.5), k = n > 0.5 ? smoothstep(0.16, 0.08, d) * smoothstep(0.32, 0.1, x) : 0.0;
  vec3 c = mirror(q.y + k * 0.25, metal, low); c *= 1.0 - 0.55 * k; c = mix(c, metal * 1.1 + 0.1, 0.5 * pow(1.0 - q.z, 3.0)); gl_FragColor = vec4(c, 1.0); }` }));
      g.add(mesh); scene.add(g); const base = new THREE.Vector3(...p.position);
      return { object: g, anchor: () => g.position.clone(), update(props) { g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); g.rotation.z = props.tilt * Math.PI * 2; mesh.rotation.x = props.turn * Math.PI * 2; } };
    },
  };
}
