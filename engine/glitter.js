// Ludo — glitter body: a dark metallic skin covered in tiny flakes that flash as the body turns, and a ponytail that swings.
//   glitterMaterial(p)   the character's skin with `glitter` > 0. The flakes sit in the model's rest pose, so they stay on the body as it moves.
//   Ponytail             a chain of points hung from the back of the head, simulated in the body's own frame (a moving car doesn't drag it).

import * as THREE from 'three';

export function glitterMaterial(p) {
  const mat = new THREE.MeshStandardMaterial({ color: p.skin, roughness: Math.max(0.3, p.roughness), metalness: p.metalness });
  mat.userData.noToon = true;   // flat bands would hide the flakes
  const u = mat.userData.glitter = { gUnit: { value: 1 }, gAmt: { value: p.glitter }, gCol: { value: new THREE.Color(p.glitterColor) }, gCol2: { value: new THREE.Color(p.glitterColorB) }, gTime: { value: 0 },
    rimC: { value: new THREE.Color(p.rimColor || '#000000').multiplyScalar(p.rimColor ? p.rimStrength : 0) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vRest; uniform float gUnit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position * gUnit;');
    sh.fragmentShader = `varying vec3 vRest; uniform vec3 gCol, gCol2, rimC; uniform float gAmt, gTime;
      vec3 gHash(vec3 q) { q = fract(q * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
      // one layer of flakes, cells of 1/d metres: x = the flake's flash, y = its own shade, z = which colour
      vec3 gFlakes(vec3 q, float d, vec3 n, float rate) {
        q *= d; vec3 c = floor(q), h = gHash(c + 17.0), h2 = gHash(c + 91.0);
        float fw = length(fwidth(q)), spot = smoothstep(0.62, 0.2, length(q - c - 0.3 - 0.4 * h));
        float face = sin(dot(n, h2 * 2.0 - 1.0) * 22.0 + h.x * 6.283 + gTime * rate * (0.6 + h.y));   // which way it faces: it flashes when the body turns
        float far = smoothstep(2.2, 0.7, fw);   // flakes smaller than a pixel fade into the average instead of boiling
        return vec3(spot * smoothstep(0.9, 1.0, face) * far, mix(0.5, h.z, far), h2.x);
      }\n` + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 n = normalize(normal); float nv = clamp(dot(n, normalize(vViewPosition)), 0.0, 1.0);
        vec3 a = gFlakes(vRest, 360.0, n, 1.5), b = gFlakes(vRest + 3.1, 170.0, n, 2.2);
        outgoingLight *= mix(1.0, 0.45 + 1.1 * a.y, min(1.0, gAmt));                                   // each flake a slightly different tone
        outgoingLight += gAmt * (a.x * 0.9 * mix(gCol, gCol2, step(0.72, a.z)) + b.x * 2.6 * mix(gCol, gCol2, step(0.8, b.z)));
        outgoingLight += rimC * pow(1.0 - nv, 3.0) * (0.5 + a.y); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'skin-glitter';
  return mat;
}

/** The flakes' size is in metres of a 1.75 m body, whatever units the model was made in. */
export function fitGlitter(mat, model, size = 1) {
  let h = 0; model?.traverse((o) => { if (o.isSkinnedMesh && o.material === mat) { o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new THREE.Vector3()); h = Math.max(h, s.x, s.y, s.z); } });
  if (h > 0) mat.userData.glitter.gUnit.value = 1.75 / h / Math.max(0.1, size || 1);
}

export class Ponytail {
  constructor(root, { color = '#0d0f16', length = 0.6, width = 0.028 } = {}) {
    this.n = 20; this.S = 10; this.seg = length / (this.n - 1); this.w = width; this.root = root; this.lastT = null;
    this.p = Array.from({ length: this.n }, () => new THREE.Vector3()); this.q = this.p.map((v) => v.clone());
    const N = this.n * this.S, idx = []; this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3);
    for (let i = 1; i < this.n; i++) for (let k = 0; k < this.S; k++) { const a = (i - 1) * this.S + k, b = (i - 1) * this.S + (k + 1) % this.S; idx.push(a, a + this.S, b, b, a + this.S, b + this.S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide })); this.mesh.material.userData.noToon = true;   // the toon rim would light all of so thin a shape
    this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    const tie = this.tie = new THREE.Mesh(new THREE.SphereGeometry(width * 0.95, 14, 10), this.mesh.material); root.add(this.mesh, tie);
    this.a = new THREE.Vector3(); this.back = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.qa = new THREE.Quaternion(); this.qb = new THREE.Quaternion();
  }
  /** head: the head bone, after the body is posed · t: song time (a jump lays the tail down at once) · wind: m/s² backwards */
  update(head, t, wind = 1.5) {
    head.updateWorldMatrix(true, false); this.root.updateWorldMatrix(true, false);
    const inv = this.m.copy(this.root.matrixWorld).invert(), c = this.a.setFromMatrixPosition(head.matrixWorld).applyMatrix4(inv);
    const rq = this.qb.setFromRotationMatrix(this.m.extractRotation(this.root.matrixWorld)).invert(), hq = head.getWorldQuaternion(this.qa).premultiply(rq);
    const back = this.back.set(0, 0, -1).applyQuaternion(hq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(hq), p = this.p, q = this.q;
    const neck = c.clone(), tie = c.addScaledVector(up, 0.15).addScaledVector(back, 0.075);
    let dt = this.lastT == null ? 9 : t - this.lastT; this.lastT = t;
    const jump = dt < 0 || dt > 0.4; if (jump) dt = 1.2;
    if (jump) p.forEach((v, i) => { v.copy(tie).addScaledVector(back, Math.min(i, 3) * this.seg * 0.8); v.y -= Math.max(0, i - 2) * this.seg; q[i].copy(v); });
    const steps = Math.min(80, Math.ceil(dt * 60)), h = steps ? dt / steps : 0, d = new THREE.Vector3();
    for (let s = 0; s < steps; s++) {
      for (let i = 2; i < this.n; i++) {
        d.subVectors(p[i], q[i]).multiplyScalar(0.94); q[i].copy(p[i]); p[i].add(d);
        p[i].y -= 9.8 * h * h; p[i].addScaledVector(back, wind * (1 + 0.6 * Math.sin(t * 3.1 - i * 0.15)) * h * h); p[i].x += 1.2 * Math.sin(t * 2.3 - i * 0.12) * h * h;
      }
      p[0].copy(tie); p[1].copy(tie).addScaledVector(back, this.seg * 0.8).addScaledVector(up, -this.seg * 0.6);
      for (let k = 0; k < 6; k++) for (let i = 2; i < this.n; i++) {   // lengths, shared between both ends of each link (pulling only one end makes a chain fold up)
        d.subVectors(p[i], p[i - 1]); const l = Math.max(1e-5, d.length()), e = (l - this.seg) / l;
        if (i === 2) p[i].addScaledVector(d, -e); else { p[i].addScaledVector(d, -e / 2); p[i - 1].addScaledVector(d, e / 2); }
        if (i > 2) { d.addVectors(p[i], p[i - 2]).multiplyScalar(0.5).sub(p[i - 1]); p[i - 1].addScaledVector(d, 0.08); }   // it curves, it doesn't crease
      }
      for (let i = 2; i < this.n; i++) {   // what is left of the stretch, and the body: moved without adding speed
        const v = p[i]; d.copy(v); const o = p[i - 1];
        v.sub(o).setLength(this.seg).add(o);
        const dx = v.x - neck.x, dz = v.z - neck.z, r = Math.hypot(dx, dz), R = v.y > neck.y - 0.1 ? 0.1 : 0.15;   // it lies on the back, not through it
        if (r < R) { if (r > 1e-4) { v.x = neck.x + dx * R / r; v.z = neck.z + dz * R / r; } else { v.x = neck.x + back.x * R; v.z = neck.z + back.z * R; } }
        q[i].add(d.subVectors(v, d));
      }
    }
    this.tie.position.copy(tie);
    const T = new THREE.Vector3(), A = new THREE.Vector3(0.83, 0.11, 0.55), B = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      T.subVectors(p[Math.min(this.n - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); B.crossVectors(T, A).normalize(); A.crossVectors(B, T).normalize();
      const f = i / (this.n - 1), w = this.w * (f < 0.12 ? 0.75 + 2 * f : 1) * Math.pow(1 - f, 0.45) + 0.0015;
      for (let k = 0; k < this.S; k++) {
        const a = k / this.S * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), o = (i * this.S + k) * 3;
        for (const [j, e] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const v = A[e] * x + B[e] * y; this.nor[o + j] = v; this.pos[o + j] = p[i][e] + v * w; }
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.tie.geometry.dispose(); this.mesh.material.dispose(); }
}
