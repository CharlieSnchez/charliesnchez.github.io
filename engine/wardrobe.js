// Ludo — clothes cut from a VRM's own body: gloves and sleeves that follow its bones, a thin second skin standing a little off the first.
// One draw call each; nothing when their colour is empty.

import * as THREE from 'three';

const PIECES = {   // which bones carry it · how far it stands off the skin (m), and further towards its open end
  gloves: { from: 'Hand', until: null, off: 0.0025, flare: 0.004 },
  sleeves: { from: 'UpperArm', until: 'Hand', off: 0.009, flare: 0.007 },
};

/** Puts gloves and / or sleeves on a VRM ({ gloves, sleeves }: colours, '' = none). The meshes are marked faceExtra: the avatar takes them off when it is rebuilt. */
export function dressArms(vrm, colors) {
  const wanted = Object.keys(PIECES).filter((k) => colors[k]); if (!wanted.length) return;
  const bodies = []; vrm.scene.traverse((o) => { if (o.isSkinnedMesh && !o.userData.faceExtra && !o.userData.wear && [].concat(o.material)[0].isMToonMaterial && /Body.*SKIN/.test([].concat(o.material)[0].name || '')) bodies.push(o); });
  const raw = (n) => vrm.humanoid.getRawBoneNode(n);
  for (const o of bodies) for (const kind of wanted) {
    const P = PIECES[kind], carried = new Set(), ends = new Set(), g = o.geometry, at = g.attributes, bones = o.skeleton.bones;
    for (const side of ['left', 'right']) { raw(side + P.from)?.traverse((b) => carried.add(b)); if (P.until) raw(side + P.until)?.traverse((b) => { carried.delete(b); ends.add(b); }); }
    const n = at.position.count, w = new Float32Array(n), end = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const b = bones[at.skinIndex.getComponent(i, k)], q = at.skinWeight.getComponent(i, k); if (carried.has(b)) w[i] += q; else if (ends.has(b) || !P.until) end[i] += q; }
    const src = g.index, idx = [], total = src ? src.count : n;
    for (let i = 0; i < total; i += 3) { const t = [0, 1, 2].map((k) => (src ? src.getX(i + k) : i + k)); if (t.some((v) => w[v] > 0.5)) idx.push(...t); }
    if (!idx.length) continue;
    // vertices split along a texture seam move together: one shared normal for each place
    const place = new Map(), key = (i) => [at.position.getX(i), at.position.getY(i), at.position.getZ(i)].map((v) => Math.round(v * 5e3)).join(), v = new THREE.Vector3(), used = new Set(idx);
    for (const i of used) { const k = key(i), s = place.get(k) || place.set(k, new THREE.Vector3()).get(k); s.add(v.fromBufferAttribute(at.normal, i)); }
    const pos = new Float32Array(n * 3);
    for (const i of used) { const s = v.copy(place.get(key(i))).normalize(), d = P.off + P.flare * Math.min(1, end[i] * 2); pos[i * 3] = at.position.getX(i) + s.x * d; pos[i * 3 + 1] = at.position.getY(i) + s.y * d; pos[i * 3 + 2] = at.position.getZ(i) + s.z * d; }
    const geo = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(at)) if (name !== 'position') geo.setAttribute(name, a); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mat = [].concat(o.material)[0].clone(), c = new THREE.Color(colors[kind]); mat.name = kind; mat.map = null; mat.shadeMultiplyTexture = null; mat.color.copy(c); mat.shadeColorFactor?.copy(c).multiplyScalar(0.6).lerp(new THREE.Color('#4a3a5a'), 0.15); mat.needsUpdate = true;
    const mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = kind; mesh.userData.faceExtra = true; mesh.frustumCulled = false; mesh.receiveShadow = o.receiveShadow; mesh.layers.mask = o.layers.mask;
    mesh.position.copy(o.position); mesh.quaternion.copy(o.quaternion); mesh.scale.copy(o.scale); o.parent.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(o.skeleton, o.bindMatrix);
  }
}
