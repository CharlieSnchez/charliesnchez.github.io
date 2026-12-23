// Ludo — headlight flare: a round halo of light on each lamp, brighter the more the car looks at the camera. Sprites, not lights.

import * as THREE from 'three';

let glow = null;
function glowTexture() {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, a] of [[0, 1], [0.08, 0.9], [0.2, 0.42], [0.45, 0.13], [0.75, 0.03], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (glow = new THREE.CanvasTexture(c));
}

/** at: the lamps, in the car's axes · color: the halo's · size: metres across. set(k): 0 = off. */
export function lampFlare({ at, color, size }) {
  const group = new THREE.Group(), fw = new THREE.Vector3(), to = new THREE.Vector3(), q = new THREE.Quaternion(); let k = 0;
  for (const p of at) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false }));
    s.position.set(...p); s.scale.setScalar(size); s.renderOrder = 6; group.add(s);
    s.onBeforeRender = (r, sc, cam) => { fw.set(0, 0, 1).applyQuaternion(group.getWorldQuaternion(q)); to.setFromMatrixPosition(cam.matrixWorld).sub(group.getWorldPosition(s.userData.w ||= new THREE.Vector3())).normalize(); s.material.opacity = k * THREE.MathUtils.smoothstep(fw.dot(to), 0, 0.8); };
  }
  group.visible = false;
  // bend(position, turn): moves a lamp with the bodywork (a rubber car)
  return { group, follow(bend) { if (group.visible) group.children.forEach((s, i) => bend(s.position.set(...at[i]), q.identity())); }, set(v) { k = Math.max(0, v); group.visible = k > 0.001; } };
}

/** What hangs under a car, for shots from below: dark plates, a sump, the axles, the exhaust. [geometry, colour] pairs for painted(). */
export function underside({ h, W, wz, y, coupe }) {
  const list = [], b = (w, t, d, c, x, dy, z) => list.push([new THREE.BoxGeometry(w, t, d, 1, 1, Math.max(1, Math.round(d / 0.3))).translate(x, y - dy, z), c]);
  const pipe = (r, d, c, x, dy, z) => list.push([new THREE.CylinderGeometry(r, r, d, 10, Math.max(1, Math.round(d / 0.3))).rotateX(Math.PI / 2).translate(x, y - dy, z), c]);
  b(W * 0.9, 0.03, h * 2 - 0.5, '#58382b', 0, 0, 0);                                                         // the floor, over everything
  for (const s of [-1, 1]) { b(0.09, 0.06, wz * 2 - 0.8, '#9b654d', s * W * 0.27, 0.03, 0); b(0.12, 0.05, wz * 2 - 0.75, '#794d3a', s * W * 0.42, 0.025, 0); }   // rails and sills
  for (const z of [-0.6, 0, 0.6]) b(W * 0.8, 0.05, 0.08, '#805441', 0, 0.025, z);                             // cross members
  b(0.62, 0.12, 0.7, '#b07c61', 0, 0.06, wz - 0.05); b(0.3, 0.1, 0.8, '#9b6c56', 0, 0.05, wz - 0.75);         // sump, gearbox
  for (const s of [-1, 1]) list.push([new THREE.CylinderGeometry(0.045, 0.045, W * 0.8, 8).rotateZ(Math.PI / 2).translate(0, y - 0.07, s * wz), '#dea17f']);   // axles
  pipe(0.05, wz * 1.8, '#3a261f', 0, 0.07, -0.25);                                                           // propeller shaft
  pipe(0.035, h + wz - 0.5, '#ffd5a7', W * 0.16, 0.08, -h / 2 + wz / 2 - 0.2); b(0.3, 0.12, 0.6, '#ffb991', W * 0.16, 0.07, coupe ? -h + 0.75 : -h + 0.8);   // exhaust, silencer
  b(0.7, 0.1, 0.42, '#6b4430', -W * 0.16, 0.05, -h + 0.7);                                                    // fuel tank
  return list;
}
