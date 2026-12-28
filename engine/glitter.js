// Ludo — glitter body: a dark metallic skin covered in tiny flakes that flash as the body turns, and a ponytail that swings.
//   glitterMaterial(p)   the character's skin with `glitter` > 0. The flakes sit in the model's rest pose, so they stay on the body as it moves.
//   Ponytail             a chain of points hung from the back of the head, simulated in the body's own frame (a moving car doesn't drag it).

import * as THREE from 'three';

export function glitterMaterial(p) {
  const mat = new THREE.MeshStandardMaterial({ color: p.skin, roughness: Math.max(0.3, p.roughness), metalness: p.metalness });
  mat.userData.noToon = true;   // flat bands would hide the flakes
  const u = mat.userData.glitter = { gUnit: { value: 1 }, gAmt: { value: p.glitter }, gCol: { value: new THREE.Color(p.glitterColor) }, gCol2: { value: new THREE.Color(p.glitterColorB) }, gTime: { value: 0 }, gSil: { value: 0 }, gSilA: { value: new THREE.Color(p.silverColor || '#dff2ff') }, gSilB: { value: new THREE.Color(p.silverTint || '#f0a9bd') },
    rimC: { value: new THREE.Color(p.rimColor || '#000000').multiplyScalar(p.rimColor ? p.rimStrength : 0) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vRest; uniform float gUnit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position * gUnit;');
    sh.fragmentShader = `varying vec3 vRest; uniform vec3 gCol, gCol2, rimC, gSilA, gSilB; uniform float gAmt, gTime, gSil;
      vec3 gHash(vec3 q) { q = fract(q * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
      // one layer of flakes, cells of 1/d metres: x = the flake's flash, y = its own shade, z = which colour
      vec3 gFlakes(vec3 q, float d, vec3 n, float rate) {
        q *= d; vec3 c = floor(q), h = gHash(c + 17.0), h2 = gHash(c + 91.0);
        float fw = length(fwidth(q)), spot = smoothstep(0.62, 0.2, length(q - c - 0.3 - 0.4 * h));
        float face = sin(dot(n, h2 * 2.0 - 1.0) * 22.0 + h.x * 6.283 + gTime * rate * (0.6 + h.y));   // which way it faces: it flashes when the body turns
        float far = smoothstep(2.2, 0.7, fw);   // flakes smaller than a pixel fade into the average instead of boiling
        return vec3(spot * smoothstep(0.9, 1.0, face) * far, mix(0.5, h.z, far), h2.x);
      }
      float gNoise(vec3 q) { vec3 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);
        #define H(a) gHash(i + a).x
        return mix(mix(mix(H(vec3(0,0,0)), H(vec3(1,0,0)), f.x), mix(H(vec3(0,1,0)), H(vec3(1,1,0)), f.x), f.y), mix(mix(H(vec3(0,0,1)), H(vec3(1,0,1)), f.x), mix(H(vec3(0,1,1)), H(vec3(1,1,1)), f.x), f.y), f.z); }
      vec3 gFoil(vec3 q) { return vec3(gNoise(q), gNoise(q + 31.7), gNoise(q + 57.3)) - 0.5; }\n` + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 n = normalize(normal); float nv = clamp(dot(n, normalize(vViewPosition)), 0.0, 1.0);
        vec3 a = gFlakes(vRest, 360.0, n, 1.5), b = gFlakes(vRest + 3.1, 170.0, n, 2.2);
        outgoingLight *= mix(1.0, 0.45 + 1.1 * a.y, min(1.0, gAmt));                                   // each flake a slightly different tone
        if (gSil > 0.001) {   // crumpled silver foil: the creases mirror a pale sky above, a tint from below, dark blue between
          float px = length(fwidth(vRest)), cr = smoothstep(0.012, 0.003, px);
          vec3 w = gFoil(vRest * vec3(70.0, 42.0, 70.0)) * 1.3 + gFoil(vRest * vec3(190.0, 120.0, 190.0)) * 0.9 * cr, r = normalize(n + w * 0.75);
          float up = r.y * 0.5 + 0.5, hot = pow(clamp(dot(r, normalize(vec3(-0.35, 0.55, 0.75))), 0.0, 1.0), 26.0);
          vec3 foil = mix(gSilB * 0.3, gSilA * vec3(0.07, 0.15, 0.31), smoothstep(0.15, 0.48, up)); foil = mix(foil, gSilA * vec3(0.32, 0.44, 0.58), smoothstep(0.6, 0.95, up));
          foil = foil * (0.5 + 0.9 * a.y) + gSilA * hot * 0.8 + gSilB * pow(1.0 - nv, 2.5) * 0.3;
          outgoingLight = mix(outgoingLight, foil + outgoingLight * 0.12, gSil); }
        outgoingLight += gAmt * (a.x * 0.9 * mix(gCol, gCol2, step(0.72, a.z)) + b.x * 2.6 * mix(gCol, gCol2, step(0.8, b.z)));
        outgoingLight += rimC * pow(1.0 - nv, 3.0) * (0.5 + a.y); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'skin-glitter2';
  return mat;
}

/** The flakes' size is in metres of a 1.75 m body, whatever units the model was made in. */
export function fitGlitter(mat, model, size = 1) {
  let h = 0; model?.traverse((o) => { if (o.isSkinnedMesh && o.material === mat) { o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new THREE.Vector3()); h = Math.max(h, s.x, s.y, s.z); } });
  if (h > 0) mat.userData.glitter.gUnit.value = 1.75 / h / Math.max(0.1, size || 1);
}

export class Ponytail {
  constructor(root, { color = '#0d0f16', length = 0.6, width = 0.028, fray = 0, sticks = false } = {}) {
    this.n = 20; this.S = 10; this.seg = length / (this.n - 1); this.w = width; this.root = root; this.lastT = null;
    this.p = Array.from({ length: this.n }, () => new THREE.Vector3()); this.q = this.p.map((v) => v.clone());
    const N = this.n * this.S, idx = []; this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3);
    for (let i = 1; i < this.n; i++) for (let k = 0; k < this.S; k++) { const a = (i - 1) * this.S + k, b = (i - 1) * this.S + (k + 1) % this.S; idx.push(a, a + this.S, b, b, a + this.S, b + this.S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide })); this.mesh.material.userData.noToon = true;   // the toon rim would light all of so thin a shape
    this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    const tie = this.tie = new THREE.Mesh(new THREE.SphereGeometry(width * 0.95, 14, 10), this.mesh.material); root.add(this.mesh, tie);
    if (fray > 0) {   // loose strands: thin ribbons that run with the tail and spread towards its tip
      const M = this.M = Math.round(24 + 46 * fray), W = this.W = this.n + 5, ix = []; this.fray = fray;
      this.st = Array.from({ length: M }, (_, s) => { const h = (k) => { const v = Math.sin((s + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; return { a: h(1) * 6.283, r: 0.25 + 0.75 * h(2), from: 0.12 + 0.45 * h(3), len: 0.75 + 0.5 * h(4), ph: h(5) * 6.283 }; });
      this.sp = new Float32Array(M * W * 6);
      for (let s = 0; s < M; s++) for (let i = 0; i < W - 1; i++) { const o = (s * W + i) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); sg.setIndex(ix);
      this.strands = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); this.strands.material.userData.noToon = true; this.strands.frustumCulled = false; root.add(this.strands);
    }
    if (sticks) {   // two hair sticks through the knot
      const c = new THREE.CylinderGeometry(0.0035, 0.0025, 0.2, 6); this.sticks = [0, 1].map((k) => { const m = new THREE.Mesh(c, this.mesh.material); m.userData.k = k; root.add(m); return m; });
    }
    this.a = new THREE.Vector3(); this.back = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.qa = new THREE.Quaternion(); this.qb = new THREE.Quaternion();
  }
  /** head: the head bone, after the body is posed · t: song time (a jump lays the tail down at once) · wind: m/s² backwards · push: [x, y, z] m/s² in the body's axes (a whip of the hair) */
  update(head, t, wind = 1.5, push = null) {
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
        if (push && !jump) { const f = h * h * (0.35 + 0.65 * i / (this.n - 1)); p[i].x += push[0] * f; p[i].y += push[1] * f; p[i].z += push[2] * f; }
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
    if (this.sticks) for (const s of this.sticks) { const side = new THREE.Vector3().crossVectors(up, back).normalize(); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.copy(side).addScaledVector(up, s.userData.k ? 0.45 : 0.2).addScaledVector(back, 0.25).normalize()); s.position.copy(tie).addScaledVector(up, 0.012 * (s.userData.k ? 1 : -1)); }
    const T = new THREE.Vector3(), A = new THREE.Vector3(0.83, 0.11, 0.55), B = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      T.subVectors(p[Math.min(this.n - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); B.crossVectors(T, A).normalize(); A.crossVectors(B, T).normalize();
      const f = i / (this.n - 1), w = this.w * (f < 0.12 ? 0.75 + 2 * f : 1) * Math.pow(1 - f, 0.45) + 0.0015;
      for (let k = 0; k < this.S; k++) {
        const a = k / this.S * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), o = (i * this.S + k) * 3;
        for (const [j, e] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const v = A[e] * x + B[e] * y; this.nor[o + j] = v; this.pos[o + j] = p[i][e] + v * w; }
      }
    }
    if (this.strands) {
      const nn = this.n - 1, P = new THREE.Vector3(), O = new THREE.Vector3(), L = new THREE.Vector3(), sp = this.sp, W = this.W;
      this.st.forEach((s, j) => {
        for (let i = 0; i < W; i++) {
          const f = Math.min(1.2, s.from + (1.12 * s.len - s.from) * i / (W - 1)), x = f * nn, k = Math.min(nn - 1, Math.max(0, Math.floor(x))), u = i / (W - 1);
          P.lerpVectors(p[k], p[k + 1], x - k);   // past the tip it runs on in the tail's own direction
          const a = s.a + 0.6 * Math.sin(t * 2.1 + s.ph) + u * 1.4, sw = this.w * 0.7 + this.fray * s.r * 0.2 * Math.pow(Math.max(0, f - 0.15), 1.6) * (1 + 0.25 * Math.sin(t * 5 + s.ph + u * 5));
          T.subVectors(p[Math.min(nn, k + 1)], p[Math.max(0, k - 1)]).normalize(); O.set(Math.cos(a), 0.35 * Math.sin(a * 2), Math.sin(a)); O.addScaledVector(T, -O.dot(T)).multiplyScalar(sw); P.add(O);
          L.crossVectors(T, O).normalize().multiplyScalar(0.0022 * (1 - u * 0.85)); const o = (j * W + i) * 6;
          sp[o] = P.x - L.x; sp[o + 1] = P.y - L.y; sp[o + 2] = P.z - L.z; sp[o + 3] = P.x + L.x; sp[o + 4] = P.y + L.y; sp[o + 5] = P.z + L.z;
        }
      });
      this.strands.geometry.attributes.position.needsUpdate = true;
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.tie.geometry.dispose(); this.mesh.material.dispose(); this.strands?.geometry.dispose(); this.strands?.material.dispose(); this.sticks?.[0].geometry.dispose(); }
}

/** Small oval glasses with coloured lenses, held in front of the face of any body with a head bone. fit: across, up, forward from the head bone (m); size: 1 = 5 cm lenses */
export class OvalGlasses {
  constructor(root, { color = '#c8102a', frame = '#2a0a10', fit = [0, 0.065, 0.1], size = 1 } = {}) {
    const g = this.group = new THREE.Group(); this.root = root; this.fit = fit; root.add(g);
    this.lens = new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.35, emissive: color, emissiveIntensity: 0.25 }); this.rim = new THREE.MeshStandardMaterial({ color: frame, roughness: 0.25, metalness: 0.8 });
    this.lens.userData.noToon = this.rim.userData.noToon = true;
    const k = size, w = 0.026 * k, add = (geo, m, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(sx, sy, sz); g.add(o); this.geos.push(geo); return o; };
    this.geos = [];
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(w, 20, 14), this.lens, s * 0.033 * k, 0, 0, s * 0.3, 1, 0.72, 0.22);
      add(new THREE.TorusGeometry(w, 0.0022 * k, 6, 26), this.rim, s * 0.033 * k, 0, 0, s * 0.3, 1, 0.72, 1);
      const arm = add(new THREE.CylinderGeometry(0.0018 * k, 0.0018 * k, 0.085 * k, 5), this.rim, s * 0.064 * k, 0.004, -0.05 * k); arm.rotation.set(Math.PI / 2, 0, s * 0.12);
    }
    const br = add(new THREE.CylinderGeometry(0.002 * k, 0.002 * k, 0.018 * k, 5), this.rim, 0, 0.004 * k, 0.004); br.rotation.z = Math.PI / 2;
  }
  update(head) {
    head.updateWorldMatrix(true, false); this.root.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert(), g = this.group, rq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(this.root.matrixWorld)).invert();
    head.getWorldQuaternion(g.quaternion).premultiply(rq); g.position.set(...this.fit).applyQuaternion(g.quaternion).add(new THREE.Vector3().setFromMatrixPosition(head.matrixWorld).applyMatrix4(inv));
  }
  dispose() { this.geos.forEach((x) => x.dispose()); this.lens.dispose(); this.rim.dispose(); }
}
