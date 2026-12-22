// Ludo — Rubber cars: a vehicle's whole body bends, twists, stretches and squashes like in a cartoon (vehicle.rubber).
//
// Everything happens in the car's own axes (x = its left, y = up, z = ahead, metres), in this order:
//   stretch / squash  longer and thinner / flatter and wider (the volume stays about the same)
//   swell             the nose grows and the tail shrinks (+), or the other way round (−): a wide-angle, forced perspective
//   twist             the nose rolls one way and the tail the other (rad between both ends)
//   arc               a banana seen from the side: + = both ends up (landing, the foot of a slope), − = both ends down (over a crest)
//   snake             a banana seen from above: + = both ends towards the car's left (+x)
// The mesh is bent on the graphics card (its shadow too); carry() does the same sums here, so whoever rides inside stays on the seat.
// On top of the props, springs answer to the driving: turns bend and twist it, the ground's slope arches it, braking and speeding up
// squeeze and stretch it, a landing flattens it, and all of it overshoots and wobbles before it settles.
// The wheels turn with the road (slower than real ones, or they would seem to stand still) and the front ones steer.
// The springs move in the simulation's fixed steps, so a seek or a replay gives the same shape.

import * as THREE from 'three';

const DECL = /* glsl */`
uniform float uRubOn; uniform mat4 uRubInv; uniform vec4 uRubA, uRubB, uRubC, uRubW; uniform float uRubA2;   // W: wheels' turn, front wheels' steering (rad), radius, axle z
attribute float rubWheel;
vec3 rubBend(vec3 p) {   // A: arc nose, arc tail, snake nose, snake tail (rad/m) · B: twist (rad/m), stretch z, x, y · C: swell, axis height, lift, half length
  if (rubWheel > 0.5) {
    float az = p.z < 0.0 ? -uRubW.w : uRubW.w, wx = sign(p.x) * uRubA2, c = cos(uRubW.x), n = sin(uRubW.x); vec2 q = vec2(p.y - uRubW.z, p.z - az); q = vec2(q.x * c - q.y * n, q.x * n + q.y * c);
    float e = p.x - wx; if (az > 0.0) { c = cos(uRubW.y); n = sin(uRubW.y); float e2 = e * c + q.y * n; q.y = q.y * c - e * n; e = e2; }
    p = vec3(wx + e, q.x + uRubW.z, az + q.y);
  }
  float g = 1.0 + uRubC.x * clamp(p.z / uRubC.w, -1.3, 1.3), s = p.z * uRubB.y, X = p.x * uRubB.z * g, Y = p.y * uRubB.w * g - uRubC.y;
  float a = uRubB.x * s, ca = cos(a), sa = sin(a); vec2 r = vec2(X * ca - Y * sa, X * sa + Y * ca);
  float d = s < 0.0 ? -1.0 : 1.0, k = s < 0.0 ? uRubA.y : uRubA.x; if (abs(k) < 1e-3) k = 1e-3;
  float th = k * abs(s), y = (1.0 - cos(th)) / k + r.y * cos(th), z = d * (sin(th) / k - r.y * sin(th));
  d = z < 0.0 ? -1.0 : 1.0; k = z < 0.0 ? uRubA.w : uRubA.z; if (abs(k) < 1e-3) k = 1e-3; th = k * abs(z);
  return vec3((1.0 - cos(th)) / k + r.x * cos(th), y + uRubC.y + uRubC.z, d * (sin(th) / k - r.x * sin(th)));
}
`;
const NORMAL = /* glsl */`#include <beginnormal_vertex>
if (uRubOn > 0.5) {
  mat4 rm = uRubInv * modelMatrix; vec3 rp = (rm * vec4(position, 1.0)).xyz, r0 = rubBend(rp);
  vec3 jx = rubBend(rp + vec3(0.02, 0.0, 0.0)) - r0, jy = rubBend(rp + vec3(0.0, 0.02, 0.0)) - r0, jz = rubBend(rp + vec3(0.0, 0.0, 0.02)) - r0;
  objectNormal = normalize(transpose(mat3(rm)) * (mat3(cross(jy, jz), cross(jz, jx), cross(jx, jy)) * (mat3(rm) * objectNormal)));
}`;
const POSITION = /* glsl */`#include <begin_vertex>
if (uRubOn > 0.5) { mat4 rq = uRubInv * modelMatrix; transformed = inverse(mat3(rq)) * (rubBend((rq * vec4(transformed, 1.0)).xyz) - rq[3].xyz); }`;

/** Cuts long triangles along z, so a flat panel can curve. A shared edge is cut the same way from both sides: no cracks. */
function sliceZ(geo, limit, isWheel) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n0 = g.attributes.position.count, wheel = new Float32Array(n0), pa = g.attributes.position; for (let i = 0; i < n0; i += 3) if (isWheel(pa, i) && isWheel(pa, i + 1) && isWheel(pa, i + 2)) wheel.fill(1, i, i + 3);
  g.setAttribute('rubWheel', new THREE.BufferAttribute(wheel, 1));
  const names = Object.keys(g.attributes), at = names.map((n) => g.attributes[n]), w = at.map((a) => a.itemSize);
  const out = names.map(() => []), P = names.indexOf('position');
  const mid = (a, b) => a.map((v, i) => v.map((q, j) => (q + b[i][j]) / 2));
  const cut = (a, b, c, n) => {
    const d = [Math.abs(a[P][2] - b[P][2]), Math.abs(b[P][2] - c[P][2]), Math.abs(c[P][2] - a[P][2])], m = Math.max(...d);
    if (m <= limit || n > 14) { for (const v of [a, b, c]) v.forEach((q, i) => out[i].push(...q)); return; }
    if (d[0] === m) { const q = mid(a, b); cut(a, q, c, n + 1); cut(q, b, c, n + 1); } else if (d[1] === m) { const q = mid(b, c); cut(a, b, q, n + 1); cut(a, q, c, n + 1); } else { const q = mid(c, a); cut(a, b, q, n + 1); cut(q, b, c, n + 1); }
  };
  const read = (i) => at.map((a, k) => Array.from(a.array.slice(i * w[k], (i + 1) * w[k])));
  for (let i = 0; i < g.attributes.position.count; i += 3) cut(read(i), read(i + 1), read(i + 2), 0);
  const r = new THREE.BufferGeometry(); names.forEach((n, i) => r.setAttribute(n, new THREE.BufferAttribute(new Float32Array(out[i]), w[i])));
  r.computeBoundingSphere(); r.boundingSphere.radius *= 1.6; return r;   // bent, it reaches further than its own bounds
}

const clamp = (v, a) => Math.max(-a, Math.min(a, v));

export class Rubber {
  /** body: the finished car (its meshes) · g: the group the car is moved with · L, W: its length and width · wz: where its axles are */
  constructor(g, body, { L, W, wz, R }) {
    this.g = g; this.h = L / 2; this.W = W; this.wz = wz; this.R = R; const k = body.scale.x, wx = W * 0.43;
    const isWheel = (a, i) => { const x = Math.abs(a.getX(i) * k), y = a.getY(i) * k - R, z = Math.abs(a.getZ(i) * k) - wz; return x > wx - 0.15 * k && x < wx + 0.128 * k && y * y + z * z < (R + 0.02 * k) ** 2; };
    this.u = { uRubOn: { value: 0 }, uRubInv: { value: new THREE.Matrix4() }, uRubA: { value: new THREE.Vector4() }, uRubB: { value: new THREE.Vector4(0, 1, 1, 1) }, uRubC: { value: new THREE.Vector4(0, 0.45, 0, L / 2) }, uRubW: { value: new THREE.Vector4(0, 0, R, wz) }, uRubA2: { value: wx } };
    const seen = new Set(), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this._patch(depth);
    body.traverse((m) => {
      if (!m.isMesh || !m.geometry.attributes.normal) return;
      m.geometry = sliceZ(m.geometry, 0.3 / Math.max(1e-6, m.scale.z), m.parent === body ? isWheel : () => false); m.customDepthMaterial = depth;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) if (!seen.has(mat)) { seen.add(mat); this._patch(mat); }
    });
    this.v = new THREE.Vector3(); this.reset();
  }

  _patch(m) {
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), u = this.u;
    m.onBeforeCompile = function (sh, r) {
      prev?.call(this, sh, r); Object.assign(sh.uniforms, u);
      sh.vertexShader = DECL + sh.vertexShader.replace('#include <beginnormal_vertex>', m.isMeshStandardMaterial ? NORMAL : '#include <beginnormal_vertex>').replace('#include <begin_vertex>', POSITION);
    };
    m.customProgramCacheKey = () => key + '|rubber';
  }

  reset() { this.s = {}; for (const k of ['nose', 'tail', 'snake', 'twist', 'stretch', 'squash']) this.s[k] = { x: 0, v: 0 }; this.last = null; this.spin = 0; }

  _spring(k, to, dt, hz, damp) {
    const s = this.s[k], w = hz * Math.PI * 2, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) { s.v += (w * w * (to - s.x) - 2 * damp * w * s.v) * h; s.x += s.v * h; }
  }

  /** One simulation step, after the car has been placed. slope(d): how high the ground is d metres ahead, against the line the car sits on (m). */
  step(dt, slope) {
    if (!(dt > 0)) return;
    const p = this.g.position, e = this.g.rotation.y, L = this.last;
    if (!L || p.distanceToSquared(L.p) > 25) { this.reset(); this.last = { p: p.clone(), e, f: 0, vy: 0, a: 0, w: 0 }; return; }   // the first step, or it was put somewhere else
    const vx = (p.x - L.p.x) / dt, vz = (p.z - L.p.z) / dt, vy = (p.y - L.p.y) / dt, f = vx * Math.sin(e) + vz * Math.cos(e), k = Math.min(1, dt * 14);
    let w = (e - L.e) / dt; if (Math.abs(w) > 12) w = L.w;                       // a full turn's wrap, not a spin
    const fresh = L.n === undefined; L.n = 1;
    if (!fresh) { L.a += ((f - L.f) / dt - L.a) * k; const jolt = vy - L.vy;
      if (jolt > 2.5) { const j = Math.min(9, jolt); this.s.squash.v += j * 1.1; this.s.nose.v += j * 0.9; this.s.tail.v += j * 0.9; } }   // it landed: flat, with both ends still going up… then down
    L.w += (w - L.w) * k; L.f = f; L.vy = vy; L.p.copy(p); L.e = e;
    this.spin = (this.spin + Math.max(-15, Math.min(15, f / this.R)) * dt) % (Math.PI * 2);
    const up = slope(3.6), dn = slope(-3.6);
    this._spring('nose', clamp(up * 0.55, 0.7), dt, 2.6, 0.3); this._spring('tail', clamp(dn * 0.55, 0.7), dt, 2.3, 0.28);
    this._spring('snake', clamp(L.w * 0.42, 0.75), dt, 2.0, 0.26); this._spring('twist', clamp(L.w * 0.4, 0.8), dt, 1.8, 0.22);
    this._spring('stretch', clamp(L.a * 0.012, 0.22), dt, 2.4, 0.3); this._spring('squash', 0, dt, 2.8, 0.24);
  }

  /** The shape for this frame: the springs (× jelly) plus the props. */
  shape(q) {
    const s = this.s, j = Math.max(0, q.jelly ?? 1), h = this.h, A = this.u.uRubA.value, B = this.u.uRubB.value, C = this.u.uRubC.value;
    const nose = clamp(s.nose.x * j + (q.arc || 0) + (q.nose || 0), 1.5), tail = clamp(s.tail.x * j + (q.arc || 0) + (q.tail || 0), 1.5);
    const snake = clamp(s.snake.x * j + (q.snake || 0), 1.4), twist = clamp(s.twist.x * j + (q.twist || 0), 2.5);
    const len = Math.exp(clamp(s.stretch.x * j + (q.stretch || 0), 0.8)), sq = Math.exp(-clamp(s.squash.x * j + (q.squash || 0), 0.5));
    const swell = clamp(q.swell || 0, 0.7), on = Math.abs(nose) + Math.abs(tail) + Math.abs(snake) + Math.abs(twist) + Math.abs(len - 1) + Math.abs(sq - 1) + Math.abs(swell) > 2e-3 || Math.abs(this.last?.f || 0) > 0.5;
    this.u.uRubW.value.x = this.spin; this.u.uRubW.value.y = clamp((this.last?.w || 0) * 0.22, 0.5);
    this.on = on; this.u.uRubOn.value = on ? 1 : 0; if (!on) return;
    const hl = h * len; A.set(nose / hl, tail / hl, snake / hl, snake / hl); B.set(twist / (2 * hl), len, 1 / Math.sqrt(len * sq), sq / Math.sqrt(len)); C.set(swell, 0.45, 0, h);
    let low = 1e3; const v = this.v;                                             // the lowest of the wheels (and of the floor between them) touches the ground
    for (const x of [-1, 1]) for (const z of [-1, 1]) low = Math.min(low, this.bend(v.set(x * this.W * 0.45, 0, z * this.wz)).y);
    low = Math.min(low, this.bend(v.set(0, 0.16, 0)).y); C.z = -low;
  }

  /** Where a point of the car (in its own axes) goes. */
  bend(p) {
    const A = this.u.uRubA.value, B = this.u.uRubB.value, C = this.u.uRubC.value, g = 1 + C.x * Math.max(-1.3, Math.min(1.3, p.z / C.w)), s = p.z * B.y, X = p.x * B.z * g, Y = p.y * B.w * g - C.y;
    const a = B.x * s, ca = Math.cos(a), sa = Math.sin(a), rx = X * ca - Y * sa, ry = X * sa + Y * ca;
    let d = s < 0 ? -1 : 1, k = s < 0 ? A.y : A.x; if (Math.abs(k) < 1e-3) k = 1e-3;
    let th = k * Math.abs(s); const y = (1 - Math.cos(th)) / k + ry * Math.cos(th), z = d * (Math.sin(th) / k - ry * Math.sin(th));
    d = z < 0 ? -1 : 1; k = z < 0 ? A.w : A.z; if (Math.abs(k) < 1e-3) k = 1e-3; th = k * Math.abs(z);
    return p.set((1 - Math.cos(th)) / k + rx * Math.cos(th), y + C.y + C.z, d * (Math.sin(th) / k - rx * Math.sin(th)));
  }

  /** A seat: the point p (the car's axes) moved to where the bent car has it; q (optional) gets the turn of that spot. */
  carry(p, q) {
    if (!this.on) { q?.identity(); return p; }
    if (q) {
      const o = this.bend(p.clone()), z = this.bend(p.clone().add(new THREE.Vector3(0, 0, 0.05))).sub(o).normalize(), y = this.bend(p.clone().add(new THREE.Vector3(0, 0.05, 0))).sub(o);
      const x = new THREE.Vector3().crossVectors(y, z).normalize(); y.crossVectors(z, x); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    }
    return this.bend(p);
  }

  /** How much whoever sits inside has to shrink to stay under the roof (1 = nothing). */
  get room() { return this.on ? Math.max(0.6, Math.min(1, this.u.uRubB.value.w * (1 - 0.12 * Math.min(1, Math.max(0, -this.u.uRubA.value.x - this.u.uRubA.value.y) * this.h)))) : 1; }

  /** Before drawing: the car's place, for the shader. */
  sync() { if (this.on) this.u.uRubInv.value.copy(this.g.matrixWorld).invert(); }
}
