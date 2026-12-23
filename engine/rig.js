// Ludo — Model rig: dresses a procedural Mannequin in a real skinned character (Mixamo skeleton)
//
// The Mannequin keeps computing every pose (run cycle by distance, arms, legs, hug, caught…), hidden; each frame
// its joints' rotations are copied onto the model's bones as rotations *from rest*, measured in world space, so
// any bone axes work. The model's T-pose arms are first swung down to match the mannequin's rest (arms hanging).
// Bones are found by name suffix (mixamorig:Hips, mixamorigHips, Hips…).

import * as THREE from 'three';
import { refineBody } from './body.js';

const DOWN = new THREE.Vector3(0, -1, 0);
// full side+part names never collide by suffix ("LeftArm" is not a suffix of "LeftForeArm", nor "LeftLeg" of "LeftUpLeg")
const find = (root, suffix) => { let b = null; root.traverse((n) => { if (!b && n.isBone && n.name.replace(/[^A-Za-z0-9]/g, '').endsWith(suffix)) b = n; }); return b; };

export class ModelRig {
  /**
   * @param {THREE.Object3D} model  a fresh copy of the glTF scene (rest pose)
   * @param {import('./mannequin.js').Mannequin} m
   * @param {{ body?: THREE.Material, headwear?: THREE.Material, castShadow?: boolean, showHeadwear?: boolean, ownHeadwear?: boolean }} o   ownHeadwear false: hide the model's headwear and wear the mannequin's (road paint)
   */
  constructor(model, m, { body, headwear, castShadow = true, showHeadwear = true, ownHeadwear = true, outfit = null, headScale = 1, slim = 0, smoothFace = false, refine = 0, anatomy = 0 } = {}) {
    this.m = m; this.model = model;
    const B = (n) => find(model, n);
    const hips = B('Hips');
    if (!hips) throw new Error('no Hips bone');
    // materials by mesh role ("body" / "headwear"), shadows
    let hasHeadwear = false; const hwMeshes = new Set();
    model.traverse((n) => {
      if (!n.isMesh) return;
      const role = `${n.name} ${[].concat(n.material).map((x) => x?.name).join(' ')}`.toLowerCase();
      const hw = role.includes('headwear'); if (hw) hwMeshes.add(n); hasHeadwear ||= hw && ownHeadwear;
      n.material = hw && headwear ? headwear : body || n.material;
      if (hw && (!showHeadwear || !ownHeadwear)) n.visible = false;
      n.castShadow = castShadow; n.receiveShadow = false;
      if (n.isSkinnedMesh) n.frustumCulled = false;   // its bounds are the rest pose's: a posed body (flying, seated in a car) would vanish
    });
    // one skeleton for the whole character (each skeleton costs a bone texture on the GPU)
    const skinned = []; model.traverse((n) => { if (n.isSkinnedMesh) skinned.push(n); });
    const main = skinned.reduce((a, b) => (b.skeleton.bones.length > (a?.skeleton.bones.length || 0) ? b : a), null);
    for (const s of skinned) {
      if (s === main || s.skeleton === main.skeleton) continue;
      const idx = s.skeleton.bones.map((b) => main.skeleton.bones.indexOf(b));
      if (idx.some((i) => i < 0)) continue;
      // remap this mesh's joint indices and inverse binds onto the main skeleton
      const inv = main.skeleton.boneInverses.map((m2) => m2.clone());
      s.skeleton.bones.forEach((b, j) => { inv[idx[j]] = s.skeleton.boneInverses[j].clone(); });
      if (inv.some((m2, i) => !m2.equals(main.skeleton.boneInverses[i]))) continue;   // different bind poses: keep its own
      const si = s.geometry.attributes.skinIndex;   // geometry is shared by every copy of the model: remap it once
      if (!s.geometry.userData.sharedSkeleton) {
        for (let v = 0; v < si.count; v++) for (let c = 0; c < si.itemSize; c++) si.setComponent(v, c, idx[si.getComponent(v, c)]);
        si.needsUpdate = true; s.geometry.userData.sharedSkeleton = true;
      }
      s.bind(main.skeleton, s.bindMatrix);
    }
    if (main) this.unit = 1.75 / Math.max(1e-6, ...new THREE.Box3().setFromBufferAttribute(main.geometry.attributes.position).getSize(new THREE.Vector3()).toArray());   // metres per model unit
    for (const s of skinned) refineBody(s, { levels: refine, detail: hwMeshes.has(s) ? 0 : anatomy });
    if (outfit) this._dress(skinned.filter((s) => !hwMeshes.has(s)), main, outfit, body);
    if (smoothFace) this._smoothFace(skinned.filter((s) => !hwMeshes.has(s)));
    // fit: hips at the mannequin's hip height, standing on the ground
    model.updateMatrixWorld(true);
    const hp = hips.getWorldPosition(new THREE.Vector3());
    const box = new THREE.Box3().setFromObject(model);
    const k = m.H.hip / Math.max(0.01, hp.y - box.min.y);
    model.scale.multiplyScalar(k); model.position.set(-hp.x * k, -box.min.y * k, -hp.z * k);
    m.root.add(model);
    // hide the mannequin's own meshes (its joints keep moving: shots and attachments use them) — except glowing eyes
    m.root.traverse((n) => { if (n.isMesh && !n.userData.keep && !this._inModel(n)) n.visible = false; });
    // a model without its own headwear wears the mannequin's (blindfold / mask, road paint included), moved onto its
    // Head bone and fitted to the skull: the box of the vertices the Head bone drives (in its frame) stands in for the
    // mannequin's head sphere. this.head is then the head part things attach to (a toy car on the blindfold…).
    this.head = null;
    const hb = B('Head');
    if (hb && (outfit?.accessories || (!hasHeadwear && m.headwear))) {
      m.root.updateMatrixWorld(true);
      const box = new THREE.Box3(), v = new THREE.Vector3();
      for (const s of skinned) {
        if (hwMeshes.has(s)) continue;   // the skull, not a hat
        const bi = s.skeleton.bones.indexOf(hb); if (bi < 0) continue;
        const toHead = s.bindMatrix.clone().premultiply(s.skeleton.boneInverses[bi]);   // bind space → Head bone space
        const si = s.geometry.attributes.skinIndex, sw = s.geometry.attributes.skinWeight, pos = s.geometry.attributes.position;
        for (let i = 0; i < si.count; i++) {
          let w = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === bi) w += sw.getComponent(i, c);
          if (w < 0.5) continue;
          box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(toHead));
        }
      }
      if (!box.isEmpty()) {
        const anchor = new THREE.Group(), half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5); hb.add(anchor);
        box.getCenter(anchor.position); anchor.scale.copy(half).divideScalar(0.11 / 1.06);   // 0.11: the mannequin head sphere's radius (+6 % so it sits on the skull)
        if (!hasHeadwear && m.headwear) { anchor.add(m.headwear); m.headwear.position.set(0, 0, 0); m.headwear.traverse((n) => { n.visible = true; }); }
        this.head = anchor;
        if (outfit?.accessories) anchor.add(outfit.accessories);
      }
    }

    // map: mannequin joint → bone, with the rest correction (T-pose arm → hanging)
    const pairs = [
      [m.hips, 'Hips'], [m.spine, 'Spine'], [m.neck, 'Neck'],
      [m.L.shoulder, 'LeftArm', 'LeftForeArm'], [m.L.elbow, 'LeftForeArm', 'LeftHand'],
      [m.R.shoulder, 'RightArm', 'RightForeArm'], [m.R.elbow, 'RightForeArm', 'RightHand'],
      [m.L.thigh, 'LeftUpLeg', 'LeftLeg'], [m.L.knee, 'LeftLeg', 'LeftFoot'],
      [m.R.thigh, 'RightUpLeg', 'RightLeg'], [m.R.knee, 'RightLeg', 'RightFoot'],
    ];
    // rest pose in the mannequin root's frame (root at identity while measuring)
    const saved = { p: m.root.position.clone(), q: m.root.quaternion.clone(), s: m.root.scale.clone() };
    m.root.position.set(0, 0, 0); m.root.quaternion.identity(); m.root.scale.setScalar(1); m.root.updateMatrixWorld(true);
    this.map = new Map();
    const chainFix = new Map();   // limb chains swing down together: the forearm takes its upper arm's correction
    for (const [joint, name, child] of pairs) {
      const bone = B(name); if (!bone) continue;
      const q0 = bone.getWorldQuaternion(new THREE.Quaternion());
      let fix = new THREE.Quaternion();
      if (child) {
        const c = B(child);
        const upper = { LeftForeArm: 'LeftArm', RightForeArm: 'RightArm', LeftLeg: 'LeftUpLeg', RightLeg: 'RightUpLeg' }[name];
        if (upper && chainFix.has(upper)) fix = chainFix.get(upper).clone();
        else if (c) {
          const dir = c.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
          fix.setFromUnitVectors(dir, DOWN);
        }
        chainFix.set(name, fix);
      }
      this.map.set(bone, { joint, rest: fix.clone().multiply(q0) });   // world rest, as the mannequin's rest would hold it
    }
    m.root.position.copy(saved.p); m.root.quaternion.copy(saved.q); m.root.scale.copy(saved.s); m.root.updateMatrixWorld(true);
    // bones in hierarchy order (parents first), so each one's parent is already posed
    this.order = []; hips.traverse((n) => { if (n.isBone) this.order.push(n); });
    this.hips = hips;
    // anime proportions: a bigger head, a slimmer neck, waist and limbs (bones scaled across their length; children inherit)
    if (headScale !== 1 || slim) {
      const thin = (name, k) => { const b = B(name); if (b) { b.scale.x *= k; b.scale.z *= k; } return b; };
      const kn = 1 - 0.3 * slim, ka = 1 - 0.28 * slim, kl = 1 - 0.18 * slim, ks = 1 - 0.1 * slim;
      thin('Spine1', ks); thin('LeftArm', ka); thin('RightArm', ka); thin('LeftUpLeg', kl); thin('RightUpLeg', kl);
      const neck = thin('Neck', kn), head = B('Head');
      if (head) { const ix = 1 / (kn * ks), iy = 1; head.scale.set(headScale * ix, headScale * iy, headScale * ix); }
    }
    this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._pw = new THREE.Quaternion();
    this._w = new Map(this.order.map((b) => [b, new THREE.Quaternion()]));   // each bone's world rotation this frame
  }

  /**
   * Clothes painted on the body by the bone that drives each vertex: torso and upper arms → shirt, forearms → shirt
   * (long sleeves) or skin, hands → gloves or skin, hips and legs → trousers, feet → shoes, head and neck → skin.
   * Each character gets its own copy of the geometry (the glTF's is shared by every copy of the model).
   */
  _dress(meshes, main, o, body) {
    const C = (c, d) => new THREE.Color(c || d);
    const skin = C(o.skin, '#d9bfae'), shirt = C(o.shirt, o.skin), pants = C(o.pants, o.skin), shoes = C(o.shoes, o.pants || o.skin);
    const gloves = o.gloves ? C(o.gloves) : skin, fore = o.sleeves === 'long' ? shirt : skin, upper = o.sleeves === 'none' ? skin : shirt;
    const region = (name) => {
      const n = name.replace(/[^A-Za-z0-9]/g, '');
      if (/(Head|Neck|Eye|Jaw)/.test(n)) return skin;
      if (/(Hand|Thumb|Index|Middle|Ring|Pinky)/.test(n)) return gloves;
      if (/ForeArm/.test(n)) return fore;
      if (/(Arm|Shoulder|Spine)/.test(n)) return upper;
      if (/(Foot|Toe)/.test(n)) return shoes;
      if (/(Hips|UpLeg|Leg)/.test(n)) return pants;
      return skin;
    };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: body?.roughness ?? 0.7, metalness: body?.metalness ?? 0 });
    mat.name = 'outfit';
    for (const s of meshes) {
      const g = s.geometry = s.geometry.clone(); g.userData.own = true; const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count;
      const cols = s.skeleton.bones.map((b) => region(b.name)), col = new Float32Array(n * 3), c = new THREE.Color();
      for (let i = 0; i < n; i++) {   // the bone with most weight decides: crisp seams, like the edge of a sleeve
        let best = -1, bw = 0;
        for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
        c.copy(cols[best] || skin);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (o.loose > 0) {   // the cloth stands off the body: more on the torso, tapering to the cuffs and the neck, with soft folds
        const fit = s.skeleton.bones.map((b) => { const q = b.name.replace(/[^A-Za-z0-9]/g, ''); return region(q) !== shirt && region(q) !== pants || /(Head|Neck|Hand|Foot|Toe)/.test(q) ? 0 : /Spine|Hips/.test(q) ? 1.5 : /UpLeg|Shoulder/.test(q) ? 1.1 : 0.85; });
        const ps = g.attributes.position = g.attributes.position.clone(), nr = g.attributes.normal; g.computeBoundingBox(); const bb = g.boundingBox.getSize(new THREE.Vector3()), m = Math.max(bb.x, bb.y, bb.z) / 1.75;   // model units per metre
        for (let i = 0; i < n; i++) {
          let w = 0; for (let k = 0; k < 4; k++) w += sw.getComponent(i, k) * (fit[si.getComponent(i, k)] || 0); if (w <= 0) continue;
          const x = ps.getX(i) / m, y = ps.getY(i) / m, z = ps.getZ(i) / m, d = o.loose * m * w * (1 + 0.35 * Math.sin(y * 34 + x * 21) * Math.cos(z * 27 - y * 11));
          ps.setXYZ(i, ps.getX(i) + nr.getX(i) * d, ps.getY(i) + nr.getY(i) * d, ps.getZ(i) + nr.getZ(i) * d);
        }
      }
      s.material = mat;
    }
    this.outfitMaterial = mat;
  }

  /**
   * Anime faces are lit like a smooth ball: the head's normals are bent towards the direction from the head's centre,
   * so nose, lips and brow ridges stop catching their own shading (the trick anime CG uses with edited normals).
   */
  _smoothFace(meshes) {
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3();
    for (const s of meshes) {
      const bi = s.skeleton.bones.findIndex((b) => /Head$/.test(b.name.replace(/[^A-Za-z0-9]/g, ''))); if (bi < 0) continue;
      if (!s.geometry.userData.own) { s.geometry = s.geometry.clone(); s.geometry.userData.own = true; }
      const g = s.geometry, pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      const wOf = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bi) w += sw.getComponent(i, k); return w; };
      const box = new THREE.Box3(); for (let i = 0; i < pos.count; i++) if (wOf(i) > 0.5) box.expandByPoint(v.fromBufferAttribute(pos, i));
      if (box.isEmpty()) continue;
      box.getCenter(c); const size = box.getSize(new THREE.Vector3()); c.y -= size.y * 0.08;   // a little below the middle: the face's centre
      for (let i = 0; i < pos.count; i++) {
        const w = wOf(i); if (w <= 0.05) continue;
        v.fromBufferAttribute(pos, i).sub(c).divide(size).normalize();
        n.fromBufferAttribute(nor, i).lerp(v, Math.min(1, w * 1.1)).normalize();
        nor.setXYZ(i, n.x, n.y, n.z);
      }
      nor.needsUpdate = true;
    }
  }

  _inModel(n) { for (let o = n; o; o = o.parent) if (o === this.model) return true; return false; }

  /** Copy the mannequin's current pose onto the bones. */
  apply() {
    const W = this._w;
    this.m.root.updateMatrixWorld(true);
    const parentW = this.hips.parent.getWorldQuaternion(this._pw);
    for (const bone of this.order) {
      const pw = bone === this.hips ? parentW : W.get(bone.parent), w = W.get(bone);
      const e = this.map.get(bone);
      if (e) {
        e.joint.getWorldQuaternion(w).multiply(e.rest);                          // joint's rotation from rest × the bone's rest
        bone.quaternion.copy(pw).invert().multiply(w);
      } else w.copy(pw).multiply(bone.quaternion);
    }
    // hips follow the mannequin's hips up and down (bounce, slump)
    const hp = this.m.hips.getWorldPosition(this._p);
    this.hips.parent.updateMatrixWorld(true);
    this.hips.position.copy(this.hips.parent.worldToLocal(hp));
  }
}

/**
 * Plays a skeletal animation clip (a .glb with one animation on the same Mixamo skeleton) on a ModelRig, on top of
 * the procedural pose: mix 0 = the mannequin's pose, 1 = the clip. Time comes from the song, so seeking is exact.
 * Hips root motion is rescaled to the model's size (clips exported from another rig still fit).
 */
const lagOf = (n) => (/Hand/.test(n) ? 1 : /ForeArm/.test(n) ? 0.66 : /Head$/.test(n) ? 0.7 : /Arm$/.test(n) ? 0.35 : /Neck/.test(n) ? 0.4 : 0);   // legs and hips are never late: the feet stay planted
export class ClipPlayer {
  constructor(rig, gltf, { inPlace = false } = {}) {
    const clip = gltf.animations?.[0]; if (!clip) throw new Error('no animation in the clip file');
    this.rig = rig; this.duration = clip.duration || 1;
    const bones = new Map(); rig.model.traverse((n) => { if (n.isBone) bones.set(n.name, n); });
    const clipNodes = new Map(); gltf.scene.traverse((n) => clipNodes.set(n.name, n));
    // retarget: both skeletons are read in their rest pose (relative to their own scene root). With R = rest rotation
    // in that space and P its parent's, the clip's local q becomes  (Pt⁻¹·Pc) · q · (Rc⁻¹·Rt)  on this model — the same
    // world-space motion from rest, whatever each rig's rest orientation (Mixamo rigs exported from different files).
    const restW = (n, root) => { const q = new THREE.Quaternion(); for (let o = n; o && o !== root; o = o.parent) q.premultiply(o.quaternion); return q; };
    const parentW = (n, root) => (n.parent && n.parent !== root ? restW(n.parent, root) : new THREE.Quaternion());
    this.tracks = [];
    for (const tr of clip.tracks) {
      const dot = tr.name.lastIndexOf('.'), node = tr.name.slice(0, dot), prop = tr.name.slice(dot + 1);
      const bone = bones.get(node), cn = clipNodes.get(node); if (!bone) continue;
      const pre = cn ? parentW(bone, rig.model).invert().multiply(parentW(cn, gltf.scene)) : new THREE.Quaternion();
      const post = cn ? restW(cn, gltf.scene).invert().multiply(restW(bone, rig.model)) : new THREE.Quaternion();
      if (prop === 'quaternion') this.tracks.push({ bone, q: true, it: tr.createInterpolant(), pre, post });
      else if (prop === 'position' && bone === rig.hips) {
        const rest = cn?.position.clone() || new THREE.Vector3(...tr.values.slice(0, 3));
        this.tracks.push({ bone, q: false, it: tr.createInterpolant(), rest, pre, k: rig.hips.position.length() / Math.max(1e-6, rest.length()) });
      }
    }
    // in place: keep only the hips' travel along the model's up axis (expressed in the hips' parent frame)
    this.up = inPlace ? new THREE.Vector3(0, 1, 0).applyQuaternion(parentW(rig.hips, rig.model).invert()) : null;
    this._q = new THREE.Quaternion(); this._q2 = new THREE.Quaternion(); this._v = new THREE.Vector3();
  }

  /** Blend the clip at `time` (s, looped) over the current pose by `mix` (0..1). Call after rig.apply(). */
  // overlap (s): the ends of the body arrive a little after its middle (shoulders, then forearms, then hands and head), as a moving
  // body does · smooth (s): averages the clip over that long, which takes the steps out of clips stored at few frames per second
  apply(time, mix = 1, { overlap = 0, smooth = 0 } = {}) {
    if (mix <= 0) return;
    const wrap = (x) => ((x % this.duration) + this.duration) % this.duration, t = wrap(time), k = Math.min(1, mix);
    for (const tr of this.tracks) {
      if (tr.q) {
        const at = time - (overlap ? overlap * (tr.lag ??= lagOf(tr.bone.name)) : 0);
        if (smooth > 0) { this._q.fromArray(tr.it.evaluate(wrap(at - smooth / 2))); this._q2.fromArray(tr.it.evaluate(wrap(at + smooth / 2))); this._q.slerp(this._q2, 0.5); } else this._q.fromArray(tr.it.evaluate(wrap(at)));
        tr.bone.quaternion.slerp(this._q.premultiply(tr.pre).multiply(tr.post), k);
      }
      else {   // root motion, relative to the clip's rest, scaled to this model; added to where the mannequin put the hips
        this._v.fromArray(tr.it.evaluate(t)).sub(tr.rest).applyQuaternion(tr.pre).multiplyScalar(tr.k);
        if (this.up) this._v.projectOnVector(this.up);
        this._v.add(tr.bone.position);
        tr.bone.position.lerp(this._v, k);
      }
    }
  }
}
