// Ludo — loose cloth on a body: the two ends of a tied blindfold, blown and dragged by how the body moves.
import * as THREE from 'three';

const N = 14, GAP = 0.018;   // points per ribbon · half the distance between the two at the knot (m)

/** Two ribbons knotted at the back of the head. Simulated in the world (running or turning drags them), drawn in the body's own frame. */
export class BandTails {
  constructor(root, { color = '#1a1a1a', length = 0.5, width = 0.045, shadow = true } = {}) {
    this.root = root; this.len = length; this.w = width; this.lastT = null; this.k = 1;
    this.r = [0, 1].map((s) => ({ s, seg: length * (s ? 0.86 : 1) / (N - 1), p: Array.from({ length: N }, () => new THREE.Vector3()), q: Array.from({ length: N }, () => new THREE.Vector3()) }));
    const idx = []; for (const s of [0, 1]) for (let i = 0; i < N - 1; i++) { const a = (s * N + i) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 2 * 2 * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.pos.length), 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow;
    this.knot = new THREE.Mesh(new THREE.SphereGeometry(width * 0.42, 10, 8), this.mesh.material); this.knot.castShadow = shadow; root.add(this.mesh, this.knot);
  }
  /** head: the head bone, once the body is posed · t: the body's time (a jump lays them down at once; held still, they hang still) · wind: [x, y, z] m/s² in the world · k: how much of their length shows (0 = none) */
  update(head, t, wind, k = 1) {
    this.mesh.visible = this.knot.visible = k > 0.01; if (!(k > 0.01)) { this.lastT = null; return; }
    head.updateWorldMatrix(true, false); this.root.updateWorldMatrix(true, false);
    const rs = this.root.getWorldScale(new THREE.Vector3()).x || 1, hq = head.getWorldQuaternion(new THREE.Quaternion());
    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(hq), up = new THREE.Vector3(0, 1, 0).applyQuaternion(hq), side = new THREE.Vector3(1, 0, 0).applyQuaternion(hq);
    const c = new THREE.Vector3().setFromMatrixPosition(head.matrixWorld), knot = c.clone().addScaledVector(up, 0.07 * rs).addScaledVector(back, 0.092 * rs), mid = c.clone().addScaledVector(up, 0.09 * rs);
    let dt = this.lastT == null ? 9 : t - this.lastT; this.lastT = t; const jump = dt < 0 || dt > 0.4; if (jump) dt = 1;
    const steps = Math.min(60, Math.ceil(dt * 60 - 1e-4)), h = steps ? dt / steps : 0, d = new THREE.Vector3(), from = (this.at ||= knot.clone()).clone(), at = new THREE.Vector3(); this.at.copy(knot);
    for (const r of this.r) {
      const seg = r.seg * rs * k, off = (r.s ? 1 : -1) * GAP * rs, p = r.p, q = r.q;
      if (jump) p.forEach((v, i) => { v.copy(knot).addScaledVector(side, off * (1 + i * 0.25)).addScaledVector(back, Math.min(i, 3) * seg * 0.6); v.y -= Math.max(0, i - 1) * seg * 0.8; q[i].copy(v); });
      for (let s = 0; s < steps; s++) {
        const tt = t - dt + h * (s + 1); if (jump) at.copy(knot); else at.lerpVectors(from, knot, (s + 1) / steps);   // the head's own path through the frame, not one leap at its start
        for (let i = 2; i < N; i++) {
          d.subVectors(p[i], q[i]).multiplyScalar(0.974); q[i].copy(p[i]); p[i].add(d);   // 0.974: thin cloth, the air holds it back
          const f = h * h * rs, fl = Math.sin(tt * 5.3 - i * 0.55 + r.s * 1.9), gust = 0.75 + 0.35 * Math.sin(tt * 1.3 + r.s) + 0.25 * Math.sin(tt * 3.7 + 2);
          p[i].x += wind[0] * gust * f; p[i].y += (wind[1] * gust - 8.5) * f; p[i].z += wind[2] * gust * f;
          const blow = 0.8 + 0.9 * Math.hypot(wind[0], wind[1], wind[2]); p[i].addScaledVector(side, blow * fl * f); p[i].y += 0.9 * blow * Math.cos(tt * 4.1 - i * 0.5 + r.s) * f;
        }
        p[0].copy(at).addScaledVector(side, off); p[1].copy(p[0]).addScaledVector(back, seg * 0.8).addScaledVector(side, off * 0.6).addScaledVector(up, -seg * 0.7);
        for (let it = 0; it < 5; it++) for (let i = 2; i < N; i++) {
          d.subVectors(p[i], p[i - 1]); const l = Math.max(1e-6, d.length()), e = (l - seg) / l; if (i === 2) p[i].addScaledVector(d, -e); else { p[i].addScaledVector(d, -e / 2); p[i - 1].addScaledVector(d, e / 2); }
          if (i > 2) { d.addVectors(p[i], p[i - 2]).multiplyScalar(0.5).sub(p[i - 1]); p[i - 1].addScaledVector(d, 0.015); }
        }
        for (let i = 2; i < N; i++) {   // what is left of the stretch; and off the skull, the neck and the back
          const v = p[i]; d.copy(v); v.sub(p[i - 1]).setLength(seg).add(p[i - 1]);
          const R0 = 0.118 * rs, l = v.distanceTo(mid); if (l < R0) v.sub(mid).multiplyScalar(R0 / Math.max(1e-6, l)).add(mid);
          const y = (v.y - c.y) / rs; if (y < 0) { const R = (y > -0.1 ? 0.075 + 0.6 * -y : 0.135) * rs, dx = v.x - c.x, dz = v.z - c.z, m = Math.hypot(dx, dz); if (m < R) { if (m > 1e-5) { v.x = c.x + dx * R / m; v.z = c.z + dz * R / m; } else { v.x = c.x + back.x * R; v.z = c.z + back.z * R; } } }
          q[i].add(d.subVectors(v, d));
        }
      }
    }
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert(), T = new THREE.Vector3(), W = new THREE.Vector3(), v = new THREE.Vector3(); this.knot.position.copy(knot).applyMatrix4(inv);
    for (const r of this.r) for (let i = 0; i < N; i++) {   // each ribbon's width: across its run, starting upright at the band and twisting a little as it goes
      const p = r.p, f = i / (N - 1); T.subVectors(p[Math.min(N - 1, i + 1)], p[Math.max(0, i - 1)]).normalize();
      W.copy(up).multiplyScalar(1 - 0.75 * f).addScaledVector(side, 0.25 + 0.75 * f + 0.35 * Math.sin(t * 2.3 - i * 0.4 + r.s * 2)); W.addScaledVector(T, -W.dot(T)); if (W.lengthSq() < 1e-6) W.copy(side); W.setLength(this.w * 0.5 * rs * (0.55 + 0.45 * Math.min(1, f * 5)));
      const o = (r.s * N + i) * 6, cut = i === N - 1 ? this.w * 0.5 * rs : 0;   // cut: the ends are cut on the slant
      v.copy(p[i]).add(W).addScaledVector(T, cut).applyMatrix4(inv); this.pos.set([v.x, v.y, v.z], o); v.copy(p[i]).sub(W).addScaledVector(T, -cut).applyMatrix4(inv); this.pos.set([v.x, v.y, v.z], o + 3);
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  dispose() { this.mesh.geometry.dispose(); this.knot.geometry.dispose(); this.mesh.material.dispose(); }
}
