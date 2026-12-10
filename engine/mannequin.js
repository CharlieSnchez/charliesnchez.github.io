// Beast Runtime — Mannequin (procedural humanoid placeholder)
//
// An articulated capsule figure (hips, spine, head, arms, legs) with procedural poses, used until
// real rigged characters (glTF + skeletal animation) are dropped in. The run cycle is driven by
// distance travelled, so feet never slide whatever speed the mechanic produces.

import * as THREE from 'three';

function limb(len, r, mat) {
  const pivot = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10), mat);
  m.position.y = -len / 2; m.castShadow = true;
  pivot.add(m);
  const end = new THREE.Group(); end.position.y = -len; pivot.add(end);
  return { pivot, end };
}

/** Paint a blindfold as a tiny road: its colour as the asphalt, a dashed glowing centre line and edges. */
function roadBand(mat, line) {
  const W = 1024, H = 64, mk = (bg) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = line; g.globalAlpha = 0.55; g.fillRect(0, 5, W, 3); g.fillRect(0, H - 8, W, 3); g.globalAlpha = 1;
    for (let x = 0; x < W; x += 32) g.fillRect(x, H / 2 - 2.5, 18, 5);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  mat.map = mk('#' + mat.color.getHexString()); mat.color.set(0xffffff);
  mat.emissiveMap = mk('#000000'); mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 1.2; mat.side = THREE.DoubleSide;
}

export class Mannequin {
  /**
   * @param {object} o
   * @param {THREE.Material} o.skin
   * @param {number} [o.scale]
   * @param {'blindfold'|'mask'|null} [o.headwear]
   * @param {THREE.Material} [o.headwearMat]
   * @param {string} [o.bandLine]  blindfold painted as a road: colour of its dashed centre line and edges
   */
  constructor({ skin, scale = 1, headwear = null, headwearMat, eyeColor = 0xff2a2a, bandLine = '' }) {
    this.root = new THREE.Group();
    this.root.scale.setScalar(scale);
    const H = this.H = { hip: 0.95, torso: 0.52, upperArm: 0.3, foreArm: 0.28, thigh: 0.45, shin: 0.45 };

    this.hips = new THREE.Group(); this.hips.position.y = H.hip; this.root.add(this.hips);
    const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.12, 4, 10), skin);
    pelvis.rotation.z = Math.PI / 2; pelvis.castShadow = true; this.hips.add(pelvis);

    this.spine = new THREE.Group(); this.hips.add(this.spine);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, H.torso - 0.3, 4, 12), skin);
    torso.position.y = H.torso / 2; torso.scale.set(1, 1, 0.72); torso.castShadow = true; this.spine.add(torso);

    this.neck = new THREE.Group(); this.neck.position.y = H.torso + 0.04; this.spine.add(this.neck);
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), skin);
    this.head.position.y = 0.14; this.head.scale.set(0.92, 1.08, 1); this.head.castShadow = true; this.neck.add(this.head);
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 8), skin); neckMesh.position.y = 0.03; this.neck.add(neckMesh);

    if (headwear === 'blindfold') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.045, 48, 1, true), headwearMat);
      band.position.y = 0.015; band.scale.set(1.04, 1, 1.14); this.head.add(band);
      if (bandLine) roadBand(headwearMat, bandLine);
      this.band = band; this.headwear = band;
    } else if (headwear === 'mask') {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.113, 20, 16), headwearMat); this.head.add(mask); this.headwear = mask;
      const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
      for (const x of [-0.035, 0.035]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), eyeMat);
        eye.position.set(x, 0.02, 0.105); eye.userData.keep = true; this.head.add(eye);   // keep: still shown over a rigged model
      }
    }

    const side = (s) => {
      const shoulder = new THREE.Group(); shoulder.position.set(0.2 * s, H.torso - 0.04, 0); this.spine.add(shoulder);
      const upper = limb(H.upperArm, 0.05, skin); shoulder.add(upper.pivot);
      const fore = limb(H.foreArm, 0.043, skin); upper.end.add(fore.pivot);
      const hip = new THREE.Group(); hip.position.set(0.1 * s, 0, 0); this.hips.add(hip);
      const thigh = limb(H.thigh, 0.072, skin); hip.add(thigh.pivot);
      const shin = limb(H.shin, 0.058, skin); thigh.end.add(shin.pivot);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.22), skin); foot.position.set(0, -0.02, 0.06); shin.end.add(foot);
      return { shoulder: upper.pivot, elbow: fore.pivot, thigh: thigh.pivot, knee: shin.pivot };
    };
    this.L = side(1); this.R = side(-1);
    this.phase = 0;
    this.state = { run: 0, caught: 0, face: 0 };
  }

  /** Advance the run cycle by distance (m). */
  stride(dist, strideLen = 1.6) { this.phase += (dist / strideLen) * Math.PI * 2; }

  /**
   * @param {object} p
   * @param {number} p.run      0..1 running intensity
   * @param {number} [p.caught] 0..1 slumped / restrained
   * @param {number} [p.reach]  0..1 arms reaching forward (chaser grabbing)
   * @param {number} [p.time]   for idle breathing
   */
  pose({ run = 0, caught = 0, reach = 0, time = 0, armL = 0, armR = 0, legL = 0, legR = 0, bend = 0, hug = 0 }) {
    const φ = this.phase, k = run;
    const sL = Math.sin(φ), sR = Math.sin(φ + Math.PI);
    const breath = Math.sin(time * 2.2) * 0.02 * (1 - k);
    this.hips.position.y = this.H.hip + Math.abs(Math.cos(φ)) * 0.06 * k - caught * 0.25 + breath;
    this.spine.rotation.x = 0.28 * k + caught * 0.55 + reach * 0.15;
    this.neck.rotation.x = -0.18 * k - caught * 0.2;
    for (const [side, s, ph] of [[this.L, sL, φ], [this.R, sR, φ + Math.PI]]) {
      side.thigh.rotation.x = -s * 0.95 * k - caught * 0.6;
      side.knee.rotation.x = Math.max(0, Math.cos(ph)) * 1.4 * k + 0.15 * k + caught * 1.1;
      side.shoulder.rotation.x = s * 0.9 * k - reach * 1.35 + caught * 0.3;
      side.shoulder.rotation.z = (side === this.L ? 1 : -1) * (0.12 + caught * 0.25);
      side.elbow.rotation.x = -(1.2 * k + reach * 0.1 + 0.15);
      // Free pose (dance, texting…): arm -1 = forearm up in front (phone) · 0 = rest · 1 = raised to the side/up
      const arm = side === this.L ? armL : armR, leg = side === this.L ? legL : legR;
      if (arm > 0) { side.shoulder.rotation.z += (side === this.L ? 1 : -1) * arm * 2.6; side.elbow.rotation.x *= 1 - arm; }
      else if (arm < 0) { side.shoulder.rotation.x += arm * 0.5; side.elbow.rotation.x += arm * 1.5; }
      // leg: + = lifted forward, - = stretched back
      side.thigh.rotation.x += -leg * 0.9; side.knee.rotation.x += Math.max(0, leg) * 0.5;
      // hug: arms forward and round someone in front
      if (hug) { side.shoulder.rotation.x -= hug * 1.25; side.shoulder.rotation.z += (side === this.L ? -1 : 1) * hug * 0.35; side.elbow.rotation.x -= hug * 1.1; }
    }
    this.spine.rotation.x += bend * 0.6;
  }
}
