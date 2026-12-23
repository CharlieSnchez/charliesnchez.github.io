// Ludo — "gagFace": a cartoon face put on an avatar: one bulging eye, a huge open mouth with teeth, and a tongue hanging out. Two draw calls.

import * as THREE from 'three';
import { painted } from './splash.js';

export function gagFacePrefab(P) {
  return {
    label: 'Cartoon face (bulging eye, huge mouth, tongue)', category: 'Characters',
    params: { on: P.entity('', 'avatar'), position: P.vec3([0, 0.1, 0]), turn: P.num(0, -360, 360, 1), size: P.num(0.12, 0.01, 5, 0.005), eye: P.num(0.62, 0, 2, 0.01), lips: P.bool(true),
      skin: P.color('#7fc4c9'), white: P.color('#f2f2ee'), iris: P.color('#8d9aa4'), inside: P.color('#2a0a10'), teeth: P.color('#f6f1e2'), tongue: P.color('#c8202c') },
    // on: the avatar that wears it (it follows its head bone) · position: the skull's middle from that bone (m; +z = towards the face) · turn: degrees, if the model looks the other way
    // size: the skull's radius (m) · eye: the eyeball's radius, in skulls (0 = no eye) · lips: a muzzle round the mouth; without it, only the opening, flat on the face
    props: { open: 1, tongue: 1, wag: 0, lookX: 0, lookY: 0 },   // open: the mouth (0..1) · tongue: how far it hangs out (0..1) · wag: swings it (turns) · lookX/Y: where the eye looks (turns)
    create({ scene, entities }, p) {
      const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 });
      const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, ...arc) => new THREE.SphereGeometry(r, 32, 20, ...arc).scale(sx, sy, sz).translate(x, y, z);
      const root = new THREE.Group(), face = new THREE.Group(), mouth = new THREE.Group(), eye = new THREE.Group(); root.add(face); face.add(mouth, eye); scene.add(root);
      const add = (to, list) => { const m = new THREE.Mesh(painted(list), mat()); m.castShadow = true; to.add(m); return m; };
      const e = p.eye;
      if (e > 0) { add(eye, [[ball(e, 0, 0, 0), p.white], [ball(e * 0.3, 0, 0, e * 0.9, 1, 1, 0.42), p.iris], [ball(e * 0.15, 0, 0, e * 0.99, 1, 1, 0.42), '#0c0c10']]); eye.position.set(0, 0.42, 0.62); }
      const H = Math.PI;   // the mouth: a muzzle in the skin's colour, the dark inside, teeth round its upper and lower edge
      add(mouth, [...(p.lips ? [[ball(1, 0, 0, -0.1, 0.95, 0.62, 0.62), p.skin]] : []), [ball(1, 0, -0.02, 0.1, 0.82, 0.5, 0.5), p.inside],
        [ball(1, 0, -0.02, 0.1, 0.835, 0.51, 0.515, 0, H, H * 0.2, H * 0.17), p.teeth], [ball(1, 0, -0.02, 0.1, 0.835, 0.51, 0.515, 0, H, H * 0.69, H * 0.1), p.teeth]]);
      mouth.position.set(0, -0.42, 0.55);
      const curve = new THREE.CatmullRomCurve3([[0.05, -0.2, 0.1], [0.14, -0.2, 0.5], [0.3, -0.34, 0.74], [0.46, -0.8, 0.78], [0.54, -1.25, 0.7]].map((q) => new THREE.Vector3(...q)));
      const tube = new THREE.TubeGeometry(curve, 24, 1, 14, false), at = tube.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i = 0; i <= 24; i++) { const u = i / 24, r = (0.17 + 0.07 * u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.82) / 0.18) ** 2)); curve.getPointAt(u, c);
        for (let j = 0; j <= 14; j++) { const n = i * 15 + j; v.fromBufferAttribute(at, n).sub(c); v.z *= 0.6; v.multiplyScalar(r).add(c); at.setXYZ(n, v.x, v.y, v.z); } }
      tube.computeVertexNormals(); const tongue = add(mouth, [[tube, p.tongue]]);
      const T = Math.PI * 2, off = new THREE.Vector3(...p.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.turn * Math.PI / 180), q = new THREE.Quaternion(), s = new THREE.Vector3();
      face.rotation.y = p.turn * Math.PI / 180; face.scale.setScalar(p.size); face.position.copy(off);
      return { object: root, update(props) {
        const bone = entities.get(p.on)?.inst?.part?.('head'); root.visible = !!bone && (props.visible ?? 1) > 0.5; if (!bone) return;
        bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(root.position, q, s); root.quaternion.copy(q); root.scale.copy(s);
        mouth.scale.set(1, Math.max(0.08, props.open), p.lips ? 1 : 0.45); eye.rotation.set(-props.lookY * T, props.lookX * T, 0);
        tongue.visible = props.tongue > 0.02; tongue.scale.set(1, props.tongue / Math.max(0.3, props.open), 0.5 + 0.5 * props.tongue); tongue.rotation.set(0, 0, props.wag * T);
      } };
    },
  };
}
