// Ludo — "cones": traffic cones in a row, joined by a striped bar: a closed road. One mesh, one draw call.

import * as THREE from 'three';
import { painted } from './splash.js';

export function conesPrefab(P) {
  return {
    label: 'Traffic cones (a row, joined by a striped bar)', category: 'World',
    params: { position: P.vec3([0, 0, 0]), turn: P.num(0, -360, 360, 1), slope: P.num(0, -45, 45, 0.1), count: P.num(3, 1, 40, 1), gap: P.num(1.6, 0.3, 20, 0.05), size: P.num(0.8, 0.1, 10, 0.05), bar: P.bool(true), cones: P.bool(true), color: P.color('#d8381c'), bandColor: P.color('#f4efe4') },
    // position: the middle of the row · turn: degrees round the vertical (0 = the row runs along x) · slope: degrees the ground climbs (towards +z)
    // gap: metres from cone to cone · size: a cone's height (m) · bar: a striped bar from tip to tip · cones: false = only the bar
    props: { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0 },   // rot…: turns round the middle of the row, half a cone up: they tumble through the air
    create({ scene }, p) {
      const h = p.size, n = Math.max(1, Math.round(p.count)), list = [], x0 = -(n - 1) * p.gap / 2, rad = (y) => h * (0.2 - 0.155 * y / h);
      const slice = (a, b, c, x) => list.push([new THREE.CylinderGeometry(rad(b), rad(a), b - a, 16, 1, false).translate(x, (a + b) / 2, 0), c]);
      if (p.cones !== false) for (let i = 0; i < n; i++) {
        const x = x0 + i * p.gap; list.push([new THREE.BoxGeometry(h * 0.5, h * 0.05, h * 0.5).translate(x, h * 0.025, 0), '#1c1a1a']);
        [0.05, 0.34, 0.5, 0.66, 0.8, 1].forEach((k, j, a) => { if (j) slice(a[j - 1] * h, k * h, j % 2 ? p.color : p.bandColor, x); });
      }
      if (p.bar && n > 1) { const L = (n - 1) * p.gap, m = Math.max(2, Math.round(L / 0.3)); for (let i = 0; i < m; i++) list.push([new THREE.CylinderGeometry(h * 0.03, h * 0.03, L / m, 8).rotateZ(Math.PI / 2).translate(x0 + L * (i + 0.5) / m, h * 0.96, 0), i % 2 ? p.color : p.bandColor]); }
      const mesh = new THREE.Mesh(painted(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); mesh.castShadow = mesh.receiveShadow = true;
      mesh.rotation.set(-p.slope * Math.PI / 180, p.turn * Math.PI / 180, 0, 'YXZ'); scene.add(mesh);
      const q0 = mesh.quaternion.clone(), e = new THREE.Euler(), mid = new THREE.Vector3(0, h * (p.cones === false ? 0.96 : 0.5), 0).applyQuaternion(q0), v = new THREE.Vector3(), T = Math.PI * 2;
      return { object: mesh, update(props) { mesh.position.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z);
        if (!props.rotX && !props.rotY && !props.rotZ) { mesh.quaternion.copy(q0); return; }
        mesh.quaternion.setFromEuler(e.set(props.rotX * T, props.rotY * T, props.rotZ * T)); mesh.position.add(mid).sub(v.copy(mid).applyQuaternion(mesh.quaternion)); mesh.quaternion.multiply(q0);
      } };
    },
  };
}
