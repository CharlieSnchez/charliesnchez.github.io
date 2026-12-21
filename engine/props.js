// Ludo — "prop" prefab: small detailed objects for close-ups (a syringe, a briefcase, a stool with a lace doily).
// Real scale (metres; `scale` multiplies). attach: ride in another entity's frame (its position AND turn: a prop in a car stays put
// as the car turns); position / rotation (degrees) are then in that entity's own axes.
//   syringe   glass barrel with a glowing fluid (fluidColor, fill 0..1), rubber stopper, plunger rod and thumb press, finger
//             flange, hub and needle. Its origin is the top of the plunger: it hangs from there (swing / sway props).
//   briefcase hard-shell attaché case: rounded body, the lid seam with a metal trim, handle, two latches, corner guards (origin: bottom centre).
//   stool     a low padded stool covered with a lace doily (origin: on the floor).

import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function roundedBoxGeo(w, h, d, r) {   // a box with rounded vertical edges (extruded rounded rectangle), centred
  const s = new THREE.Shape(), x = w / 2 - r, z = d / 2 - r;
  s.moveTo(-x, -d / 2); s.lineTo(x, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -z); s.lineTo(w / 2, z); s.quadraticCurveTo(w / 2, d / 2, x, d / 2);
  s.lineTo(-x, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, z); s.lineTo(-w / 2, -z); s.quadraticCurveTo(-w / 2, -d / 2, -x, -d / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: r * 0.6, bevelSize: r * 0.6, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, -h / 2, 0); return g;
}

let LACE_DOILY = null;
function doilyTexture() {   // a round lace doily on transparency: scalloped rim, rings of holes, a rosette
  if (LACE_DOILY) return LACE_DOILY;
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), c = S / 2;
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, r = c * (0.93 + 0.06 * Math.cos(a * 24)); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); } g.fill();
  g.globalCompositeOperation = 'destination-out';
  for (const [rr, n, hs] of [[0.82, 40, 0.035], [0.68, 32, 0.045], [0.52, 24, 0.05], [0.36, 16, 0.05], [0.2, 8, 0.05]]) for (let i = 0; i < n; i++) {
    const a = (i + (n % 16 ? 0.5 : 0)) / n * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * c * rr, c + Math.sin(a) * c * rr, c * hs, 0, 7); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  LACE_DOILY = new THREE.CanvasTexture(cv); LACE_DOILY.colorSpace = THREE.SRGBColorSpace; return LACE_DOILY;
}

export function propPrefab(P) {
  return {
    label: 'Prop (syringe, briefcase, lace stool — detailed, for close-ups)', category: 'Props',
    params: {
      kind: P.select('syringe', ['syringe', 'briefcase', 'stool']), position: P.vec3([0, 0, 0]), rotation: P.vec3([0, 0, 0]), scale: P.num(1, 0.05, 20, 0.01),
      attach: P.entity(''), color: P.color('#18191c'), colorB: P.color('#c9c4b4'), fluidColor: P.color('#3dff7a'), fill: P.num(0.7, 0, 1, 0.01), glow: P.num(1.2, 0, 5, 0.05),
    },
    // color: the main body (briefcase shell, stool cushion) · colorB: trim (latches, doily) · fluidColor / fill / glow: the syringe's liquid
    // props: swing / sway (radians): the syringe swinging on its hanging point (x / z axes) · x / y / z offset (m)
    props: { swing: 0, sway: 0, x: 0, y: 0, z: 0 },
    create({ scene, entities }, p) {
      const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root);
      const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; body.add(m); return m; };
      if (p.kind === 'syringe') {   // hangs from its top (the thumb press), along −y
        const glass = new THREE.MeshPhysicalMaterial({ color: '#e6fff4', emissive: '#203a30', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
        const fluid = new THREE.MeshStandardMaterial({ color: p.fluidColor, emissive: p.fluidColor, emissiveIntensity: p.glow, roughness: 0.3 });
        const white = new THREE.MeshStandardMaterial({ color: '#eef0ec', roughness: 0.35 }), rubber = new THREE.MeshStandardMaterial({ color: '#202224', roughness: 0.6 });
        const steel = new THREE.MeshStandardMaterial({ color: '#dfe4e8', roughness: 0.15, metalness: 1 });
        const R = 0.009, BL = 0.085, top = -0.055;   // barrel radius, length; the barrel starts 5.5 cm under the thumb press
        add(new THREE.CylinderGeometry(0.011, 0.011, 0.003, 20), white, 0, -0.0015, 0);                                   // thumb press
        add(new THREE.BoxGeometry(0.008, 0.06, 0.0025), white, 0, -0.03, 0); add(new THREE.BoxGeometry(0.0025, 0.06, 0.008), white, 0, -0.03, 0);   // plunger rod (cross section)
        add(new THREE.BoxGeometry(0.034, 0.003, 0.014), white, 0, top, 0);                                                // finger flange
        add(new THREE.CylinderGeometry(R, R, BL, 24, 1, true), glass, 0, top - BL / 2, 0);                                // barrel
        const empty = 1 - p.fill, sy = top - 0.004 - empty * (BL - 0.012);
        add(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.006, 20), rubber, 0, sy, 0);                                   // stopper (rides on the fluid)
        const fTop = sy - 0.003, fBot = top - BL + 0.002; if (p.fill > 0) add(new THREE.CylinderGeometry(R * 0.86, R * 0.86, Math.max(0.002, fTop - fBot), 20), fluid, 0, (fTop + fBot) / 2, 0);   // the fluid, under the stopper
        for (let i = 1; i < 8; i++) add(new THREE.CylinderGeometry(R * 1.01, R * 1.01, 0.0006, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#2a3a30', transparent: true, opacity: 0.5 }), 0, top - BL * i / 8, 0);   // graduations
        add(new THREE.ConeGeometry(R, 0.012, 20, 1, true), glass, 0, top - BL - 0.006, 0).rotation.x = Math.PI;           // tip
        add(new THREE.CylinderGeometry(0.0035, 0.004, 0.008, 12), new THREE.MeshStandardMaterial({ color: p.fluidColor, roughness: 0.4 }), 0, top - BL - 0.014, 0);   // hub
        add(new THREE.CylinderGeometry(0.0005, 0.0005, 0.045, 6), steel, 0, top - BL - 0.04, 0);                           // needle
      } else if (p.kind === 'briefcase') {   // 46 × 34 × 11 cm, lying flat, handle towards +z
        const W = 0.46, D = 0.34, H = 0.11, shell = new THREE.MeshPhysicalMaterial({ color: p.color, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.35 });
        shell.userData.noToon = true;   // the toon rim would light its whole lid, seen edge-on from a seat
        const metal = new THREE.MeshStandardMaterial({ color: p.colorB, roughness: 0.25, metalness: 1 }), dark = new THREE.MeshStandardMaterial({ color: '#0c0c0e', roughness: 0.5 });
        add(roundedBoxGeo(W, H, D, 0.018), shell, 0, H / 2, 0);
        add(new THREE.BoxGeometry(W + 0.012, 0.008, D + 0.012), metal, 0, H * 0.55, 0);                                   // the lid seam's trim
        for (const sx of [-1, 1]) {
          add(new THREE.BoxGeometry(0.04, 0.03, 0.012), metal, sx * W * 0.32, H * 0.55, D / 2 + 0.006);                    // latches
          add(new THREE.BoxGeometry(0.022, 0.012, 0.006), dark, sx * W * 0.32, H * 0.58, D / 2 + 0.013);
          for (const sz of [-1, 1]) for (const yy of [0.006, H - 0.006]) add(new THREE.SphereGeometry(0.014, 8, 6), metal, sx * (W / 2 - 0.008), yy, sz * (D / 2 - 0.008));   // corner guards
        }
        const hand = add(new THREE.TorusGeometry(0.045, 0.009, 8, 20, Math.PI), dark, 0, H * 0.45, D / 2 + 0.012); hand.rotation.x = Math.PI / 2 - 0.3;   // handle, folded down
        for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.02, 0.016), metal, sx * 0.045, H * 0.5, D / 2 + 0.008);   // handle mounts
      } else {   // stool: a padded round seat on short legs, a lace doily over it
        const cush = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.85 }), wood = new THREE.MeshStandardMaterial({ color: '#3a2216', roughness: 0.55 });
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add(new THREE.CylinderGeometry(0.012, 0.009, 0.16, 8), wood, Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12); }
        add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 28), wood, 0, 0.175, 0);
        add(new THREE.CylinderGeometry(0.165, 0.175, 0.08, 28), cush, 0, 0.23, 0);
        const lace = new THREE.MeshStandardMaterial({ color: p.colorB, map: doilyTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
        const top = add(new THREE.CircleGeometry(0.19, 48), lace, 0, 0.272, 0); top.rotation.x = -Math.PI / 2;
        const skirt = add(new THREE.CylinderGeometry(0.19, 0.2, 0.07, 48, 1, true), new THREE.MeshStandardMaterial({ color: p.colorB, map: (() => { const t = doilyTexture().clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 0.4); t.offset.set(0, 0.55); return t; })(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), 0, 0.235, 0);
        void skirt;
      }
      const base = new THREE.Vector3(...p.position), rot = new THREE.Euler(...p.rotation.map((d) => d * Math.PI / 180)), qLocal = new THREE.Quaternion().setFromEuler(rot);
      root.scale.setScalar(p.scale);
      const q = new THREE.Quaternion(), off = new THREE.Vector3();
      const place = (props) => {
        const he = p.attach ? entities.get(p.attach) : null, host = he?.inst?.object;
        if (he?.inst?.place) he.inst.place(he.props);   // the host placed first this frame: no lag behind a moving car
        off.set(base.x + props.x, base.y + props.y, base.z + props.z);
        if (host) { host.updateMatrixWorld(true); host.getWorldQuaternion(q); root.position.copy(off.applyQuaternion(q).add(host.getWorldPosition(new THREE.Vector3()))); root.quaternion.copy(q).multiply(qLocal); }
        else { root.position.copy(off); root.quaternion.copy(qLocal); }
        body.rotation.set(props.swing || 0, 0, props.sway || 0);
      };
      return { object: root, step: (props) => place(props), update(props) { place(props); }, anchor: () => root.getWorldPosition(new THREE.Vector3()) };
    },
  };
}
