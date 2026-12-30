// Ludo — "launcher": a grenade launcher with a shell waiting in its mouth, carried by a vehicle or standing in the scene.
// It moves by its own props; an avatar can hold it (its param `grip`), so animating the weapon animates the arms.

import * as THREE from 'three';

export function launcherPrefab(P, { merge } = {}) {
  return {
    label: 'Grenade launcher', category: 'Props',
    params: { ride: P.entity('', 'vehicle'), position: P.vec3([0, 1, 0]), size: P.num(1, 0.1, 20, 0.05), color: P.color('#14201f'), trim: P.color('#b9b48f'), plate: P.color('#a08058'), shell: P.color('#74777a') },
    // ride: the vehicle whose space position and the props are in (+z its front, +x its left; empty: the scene's) · it points to +z · its middle is the grip
    // color: the tube · trim: the muzzle's ring and the sights · plate: the worn plate under the muzzle · shell: the grenade's nose
    // yaw / pitch / roll: turns (+pitch = muzzle up, +yaw = towards +x) · loaded (0/1): the grenade in the mouth
    props: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, loaded: 1 },
    create({ scene, entities, id }, p) {
      const root = new THREE.Group(), g = new THREE.Group(), nose = new THREE.Group(); root.name = id; root.add(g); g.add(nose); scene.add(root);
      const M = (color, roughness, metalness, side) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(side ? { side } : {}) });
      const tube = M(p.color, 0.3, 0.6), trim = M(p.trim, 0.42, 0.5), plate = M(p.plate, 0.7, 0.2), dark = new THREE.MeshBasicMaterial({ color: 0x050607, side: THREE.BackSide });
      const add = (to, geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; to.add(m); return m; };
      const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2);   // profile: radius, z
      const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
      // tube: receiver, barrel with cooling bands, muzzle ring
      add(g, lathe([[0, -0.42], [0.05, -0.42], [0.062, -0.38], [0.062, -0.2], [0.074, -0.18], [0.074, 0.08], [0.066, 0.1], [0.066, 0.24], [0.072, 0.25], [0.072, 0.29], [0.066, 0.3], [0.066, 0.42]]), tube);
      add(g, lathe([[0.068, 0.38], [0.094, 0.39], [0.1, 0.41], [0.1, 0.475], [0.094, 0.49], [0.082, 0.49], [0.078, 0.475], [0.078, 0.38]], 40), trim);
      add(g, lathe([[0.0, 0.3], [0.0772, 0.3], [0.0772, 0.482]], 32), dark);
      // sights: two prongs over the ring, a block at its side; the plate hangs under it, with its bolt
      add(g, box(0.02, 0.12, 0.024), trim, -0.075, 0.115, 0.44); add(g, box(0.02, 0.1, 0.024), trim, 0.075, 0.105, 0.44); add(g, box(0.05, 0.03, 0.04), trim, 0, 0.112, 0.43); add(g, box(0.034, 0.085, 0.05), trim, -0.112, 0.01, 0.44);
      const s = new THREE.Shape([[-0.05, 0], [0.05, 0], [0.082, -0.075], [0.055, -0.17], [-0.055, -0.17], [-0.082, -0.075]].map(([x, y]) => new THREE.Vector2(x, y)));
      add(g, new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false }), plate, 0, -0.085, 0.45); add(g, lathe([[0, 0.02], [0.013, 0.018], [0.015, 0]], 12), trim, 0, -0.2, 0.466);
      // grip, trigger guard, fore grip, stock, rail
      add(g, box(0.036, 0.13, 0.05), tube, 0, -0.12, -0.12, 0.3); add(g, box(0.034, 0.11, 0.045), tube, 0, -0.115, 0.2, -0.1); add(g, box(0.04, 0.1, 0.24), tube, 0, -0.045, -0.5, -0.08); add(g, box(0.03, 0.03, 0.4), tube, 0, 0.082, 0.02);
      merge?.(g);
      // the grenade's nose: steel rings round a small eye
      const steel = M(p.shell, 0.45, 0.35), ink = M('#15181c', 0.35, 0.5);
      add(nose, lathe([[0.0755, 0.33], [0.0735, 0.37], [0.066, 0.4], [0.05, 0.42]], 32), ink); add(nose, lathe([[0.056, 0.4], [0.056, 0.425], [0.042, 0.44], [0.03, 0.446]], 32), steel);
      add(nose, lathe([[0.03, 0.44], [0.028, 0.452], [0.018, 0.456]], 24), ink); add(nose, lathe([[0.019, 0.45], [0.016, 0.464], [0.009, 0.466]], 24), steel); add(nose, lathe([[0.01, 0.46], [0, 0.462]], 16), ink);
      const e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), T = Math.PI * 2;
      const inst = { object: root, anchor: () => root.position.clone(),
        place(props) {
          root.position.set(p.position[0] + (props.x || 0), p.position[1] + (props.y || 0), p.position[2] + (props.z || 0)); root.quaternion.identity();
          const car = p.ride && entities.get(p.ride); if (car?.inst?.carry) { car.inst.place?.(car.props); car.inst.carry(root.position, root.quaternion); }
          root.quaternion.multiply(q.setFromEuler(e.set(-(props.pitch || 0) * T, (props.yaw || 0) * T, (props.roll || 0) * T))); root.scale.setScalar(p.size);
        },
        update(props) { inst.place(props); nose.visible = (props.loaded ?? 1) > 0.5; } };
      return inst;
    },
  };
}
