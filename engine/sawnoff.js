// Ludo — "sawnOff": a sawn-off shotgun with its muzzle flash, carried by a vehicle or standing in the scene.
// It moves by its own props; an avatar can hold it (its params `grip` / `grip2`), so animating the weapon animates the arms.

import * as THREE from 'three';

let puff = null;
function flashTexture() {   // a ragged ball of burning powder: overlapping blobs, white in the middle
  if (puff) return puff;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const blob = (px, py, R, a) => { const g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.5, `rgba(255,255,255,${a * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
  for (let i = 0; i < 26; i++) { const an = r() * 6.283, d = 20 + r() * 58; blob(128 + Math.cos(an) * d, 128 + Math.sin(an) * d * 0.7, 14 + r() * 30, 0.35); }
  blob(128, 128, 70, 1); return (puff = new THREE.CanvasTexture(c));
}

export function sawnOffPrefab(P, { merge } = {}) {
  return {
    label: 'Sawn-off shotgun', category: 'Props',
    params: { ride: P.entity('', 'vehicle'), position: P.vec3([0, 1, 0]), size: P.num(1, 0.1, 20, 0.05), color: P.color('#b9c2c6'), dark: P.color('#23282c'), wood: P.color('#4a2c1c'), flashColor: P.color('#f4e84a'), flashSize: P.num(0.7, 0.05, 20, 0.05) },
    // ride: the vehicle whose space position and the props are in (+z its front, +x its left; empty: the scene's) · it points to +z · its middle is the action, over the grip
    // color: the polished action · dark: the barrels · wood: the grip and the fore end · flashColor / flashSize (m): the fire out of the muzzle
    // yaw / pitch / roll: turns (+pitch = muzzle up, +yaw = towards +x) · flash (0..1): the fire out of the muzzle
    props: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, flash: 0 },
    create({ scene, entities, id }, p) {
      const root = new THREE.Group(), g = new THREE.Group(); root.name = id; root.add(g); scene.add(root);
      const M = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
      const steel = M(p.color, 0.22, 0.75), dark = new THREE.MeshBasicMaterial({ color: p.dark }), wood = M(p.wood, 0.55, 0.05), bore = new THREE.MeshBasicMaterial({ color: 0x030303 });
      const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); return m; };
      const cyl = (a, b, len, n = 20) => new THREE.CylinderGeometry(b, a, len, n).rotateX(Math.PI / 2), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
      for (const s of [-1, 1]) {   // side by side barrels, their rims and their bores
        add(cyl(0.021, 0.018, 0.36), dark, s * 0.0185, 0.035, 0.24); add(cyl(0.0205, 0.0205, 0.02), steel, s * 0.0185, 0.035, 0.415); add(new THREE.CircleGeometry(0.0145, 20), bore, s * 0.0185, 0.035, 0.4262);
        add(box(0.008, 0.034, 0.02), steel, s * 0.022, 0.072, -0.045, -0.5);   // hammers
      }
      add(box(0.012, 0.008, 0.34), steel, 0, 0.057, 0.24); add(new THREE.SphereGeometry(0.006, 10, 8), steel, 0, 0.066, 0.405);   // rib, bead
      add(box(0.05, 0.062, 0.13), steel, 0, 0.022, 0.005); add(cyl(0.031, 0.027, 0.17), wood, 0, 0.012, 0.18);
      add(new THREE.TorusGeometry(0.026, 0.0045, 8, 20).rotateY(Math.PI / 2), steel, 0, -0.026, 0.012);   // trigger guard
      add(box(0.034, 0.075, 0.055), wood, 0, -0.03, -0.075, 0.75); add(box(0.032, 0.08, 0.05), wood, 0, -0.08, -0.115, 0.35);   // pistol grip
      merge?.(g);
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture(), color: p.flashColor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
      const heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture(), color: '#fffbe0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false }));
      for (const s of [fire, heart]) { s.position.set(0, 0.035, 0.5); s.renderOrder = 7; s.visible = false; root.add(s); }
      const e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), T = Math.PI * 2;
      const inst = { object: root, anchor: () => root.position.clone(),
        place(props) {
          root.position.set(p.position[0] + (props.x || 0), p.position[1] + (props.y || 0), p.position[2] + (props.z || 0)); root.quaternion.identity();
          const car = p.ride && entities.get(p.ride); if (car?.inst?.carry) { car.inst.place?.(car.props); car.inst.carry(root.position, root.quaternion); }
          root.quaternion.multiply(q.setFromEuler(e.set(-(props.pitch || 0) * T, (props.yaw || 0) * T, (props.roll || 0) * T))); root.scale.setScalar(p.size);
        },
        update(props) {
          inst.place(props); const k = Math.max(0, Math.min(1, props.flash || 0));
          fire.visible = heart.visible = k > 0.01; const s = p.flashSize / p.size * (0.55 + 0.45 * k);
          fire.scale.setScalar(s); heart.scale.setScalar(s * 0.62); fire.material.opacity = k; heart.material.opacity = Math.min(1, k * 1.4); fire.material.rotation = props.flash * 3;
        } };
      return inst;
    },
  };
}
