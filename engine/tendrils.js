// Ludo — "tendrils" prefab: cables, tentacles or roots that burst out of a body and writhe (a dream opening someone's back).
// They leave from one point of another entity (attach, in its own axes) and fan out over a disc facing `direction`:
//   grow 0..1 how much of them is out · sway how much they writhe · x/y/z offset (m). A pure function of time: seeking is safe.

import * as THREE from 'three';

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function tendrilsPrefab(P) {
  return {
    label: 'Tendrils (cables or tentacles bursting out of a body)', category: 'Props',
    params: {
      attach: P.entity(''), position: P.vec3([0, 1, 0]), direction: P.vec3([0, 0.2, -1]), count: P.num(36, 1, 200, 1), length: P.num(1.6, 0.05, 50, 0.05), thickness: P.num(0.03, 0.001, 2, 0.001),
      spread: P.num(1, 0, 1, 0.01), curl: P.num(0.5, 0, 3, 0.05), segments: P.num(10, 3, 40, 1), color: P.color('#16201f'), colorB: P.color('#2f5a58'), roughness: P.num(0.35, 0, 1, 0.01), seed: P.num(1, 0, 999, 1), shadows: P.bool(false),
    },
    // direction: where they come out towards (the attached entity's axes: −z = its back) · spread: 0 = a tight jet, 1 = a flat fan all around it
    // curl: how much each one bends · thickness: at the root (they taper) · color / colorB: from root to tip
    props: { grow: 1, sway: 1, x: 0, y: 0, z: 0 },
    create({ scene, entities }, p) {
      const N = p.count | 0, S = p.segments | 0, R = 5, root = new THREE.Group(); scene.add(root);
      const pos = new Float32Array(N * (S + 1) * R * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), idx = [];
      const cA = new THREE.Color(p.color), cB = new THREE.Color(p.colorB), c = new THREE.Color();
      for (let n = 0; n < N; n++) for (let s = 0; s <= S; s++) for (let k = 0; k < R; k++) {
        const v = (n * (S + 1) + s) * R + k; c.copy(cA).lerp(cB, s / S).toArray(col, v * 3);
        if (s < S) { const a = v, b = (n * (S + 1) + s) * R + (k + 1) % R; idx.push(a, b, a + R, b, b + R, a + R); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p.roughness, side: THREE.DoubleSide }); mat.userData.noToon = true;   // smooth and glossy: a cel rim on something this thin would paint it all
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = p.shadows; root.add(mesh);
      const D = new THREE.Vector3(...p.direction).normalize(), U = new THREE.Vector3(0, 1, 0).addScaledVector(D, -D.y); if (U.lengthSq() < 1e-4) U.set(1, 0, 0); U.normalize();
      const W = new THREE.Vector3().crossVectors(D, U), q = new THREE.Quaternion(), off = new THREE.Vector3();
      const a = new THREE.Vector3(), prev = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), nn = new THREE.Vector3();
      const place = (props) => {
        if (!root.visible) return;   // hidden: nothing to carry
        const he = p.attach ? entities.get(p.attach) : null, host = he?.inst?.object; if (he?.inst?.place) he.inst.place(he.props);
        off.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z);
        if (host) { host.updateWorldMatrix(true, false); host.getWorldQuaternion(q); root.quaternion.copy(q); root.position.copy(off.applyQuaternion(q)).add(host.getWorldPosition(a)); } else root.position.copy(off);
      };
      return { object: root, step: place, update(props, dt, t = 0) {
        place(props); const g = Math.max(0, props.grow); mesh.visible = g > 0.001; if (!mesh.visible || !root.visible) return;
        for (let n = 0; n < N; n++) {
          const h = (k) => hash(n * 7.3 + k + p.seed * 13.7), ang = ((n + h(1) * 0.8) / N) * Math.PI * 2, open = p.spread * (0.45 + 0.55 * h(2)) * Math.PI / 2;
          const len = p.length * (0.55 + 0.45 * h(3)) * Math.min(1, Math.max(0, g * 1.4 - 0.4 * h(4))), ph = h(5) * 6.283, sp = 1.4 + h(6) * 1.8, cu = p.curl * (h(7) - 0.5) * 2;
          prev.set(0, 0, 0);
          for (let s = 0; s <= S; s++) {
            const u = s / S, wave = props.sway * 0.35 * u, an = ang + cu * u + wave * Math.sin(t * sp + ph - u * 5), op = open * (0.5 + 0.5 * u) + wave * Math.cos(t * sp * 0.8 + ph * 1.7 - u * 4);
            dir.copy(D).multiplyScalar(Math.cos(op)).addScaledVector(U, Math.sin(op) * Math.cos(an)).addScaledVector(W, Math.sin(op) * Math.sin(an));
            if (s) prev.addScaledVector(dir, len / S);
            side.crossVectors(dir, Math.abs(dir.y) < 0.9 ? up.set(0, 1, 0) : up.set(1, 0, 0)).normalize(); up.crossVectors(side, dir);
            const rad = p.thickness * (len > 0.001 ? 1 - 0.8 * u : 0);
            for (let k = 0; k < R; k++) { const an2 = (k / R) * Math.PI * 2, i = ((n * (S + 1) + s) * R + k) * 3; nn.copy(side).multiplyScalar(Math.cos(an2)).addScaledVector(up, Math.sin(an2)); nn.toArray(nor, i); a.copy(prev).addScaledVector(nn, rad).toArray(pos, i); }
          }
        }
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      }, anchor: () => root.getWorldPosition(new THREE.Vector3()) };
    },
  };
}
