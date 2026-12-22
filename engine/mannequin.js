// Ludo — Mannequin (procedural humanoid placeholder)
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
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
  };
  mat.map = mk('#' + mat.color.getHexString()); mat.color.set(0xffffff);
  mat.emissiveMap = mk('#000000'); mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = 1.2; mat.side = THREE.DoubleSide;
}

/**
 * The road-painted blindfold as a strip that can come off the head: an elliptical ring (rx, rz; height h) that unrolls
 * round a pivot point into a straight road. unroll 0 = round the head, 1 = straight (tangent to the ring at the pivot);
 * pivot = the ring angle it opens round (x = rx·sin a, z = rz·cos a: the angle a thing riding the band is placed at, so
 * it stays on the road); stretch = its length in ring lengths (the road runs on ahead and behind, same paint scale);
 * shift = slides the paint along it (ring lengths; a road-painted band has 32 dashes round).
 */
class BandStrip {
  constructor(rx, rz, h, cols = 480) {
    this.r0 = [rx, rz]; this.h0 = h; this.cols = cols; this.sk = '';
    const g = this.geometry = new THREE.BufferGeometry(); g.userData.strip = this;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((cols + 1) * 6), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((cols + 1) * 4), 2));
    const idx = []; for (let i = 0; i < cols; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); this.key = ''; this.set(0, 0, 1);
  }
  /** sx, sy, sz: the scale the strip is seen at (its parent's world scale), so the unrolled road is straight and true in the world. */
  scaleTo(sx = 1, sy = 1, sz = 1) {
    const sk = `${sx.toFixed(4)}|${sy.toFixed(4)}|${sz.toFixed(4)}`; if (sk === this.sk) return; this.sk = sk; this.key = '';
    this.s = [sx, sy, sz]; const rx = this.rx = this.r0[0] * sx, rz = this.rz = this.r0[1] * sz, n = 1024;
    this.tab = new Float32Array(n + 1);   // arc length from angle 0, every 2π/n
    for (let i = 1; i <= n; i++) { const a = ((i - 0.5) / n) * Math.PI * 2; this.tab[i] = this.tab[i - 1] + Math.hypot(rx * Math.cos(a), rz * Math.sin(a)) * (Math.PI * 2 / n); }
    this.len = this.tab[n];
  }
  arcAt(a) { const n = 1024, T = Math.PI * 2, k = Math.floor(a / T); let f = ((a - k * T) / T) * n; const i = Math.min(n - 1, Math.floor(f)); f -= i; return k * this.len + this.tab[i] + (this.tab[i + 1] - this.tab[i]) * f; }
  angleAt(s) {   // inverse of arcAt
    const k = Math.floor(s / this.len), r = s - k * this.len, t = this.tab; let lo = 0, hi = 1024;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m] <= r) lo = m; else hi = m; }
    return (k + (lo + (r - t[lo]) / Math.max(1e-9, t[lo + 1] - t[lo])) / 1024) * Math.PI * 2;
  }
  set(unroll = 0, pivot = 0, stretch = 1, shift = 0) {
    if (!this.tab) this.scaleTo();
    unroll = Math.min(1, Math.max(0, unroll)); stretch = Math.max(1, stretch);
    const key = `${unroll.toFixed(5)}|${pivot.toFixed(5)}|${stretch.toFixed(4)}|${shift.toFixed(5)}`; if (key === this.key) return; this.key = key;
    const { rx, rz, cols, len } = this, [sx, sy, sz] = this.s, h = this.h0, pos = this.geometry.attributes.position.array, uv = this.geometry.attributes.uv.array;
    const px = rx * Math.sin(pivot), pz = rz * Math.cos(pivot), s0 = this.arcAt(pivot);
    let tx = rx * Math.cos(pivot), tz = -rz * Math.sin(pivot); const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;   // tangent (angle increasing)
    const nx = -tz, nz = tx;   // outward normal
    const k0 = (Math.PI * 2) / len, k = k0 * (1 - unroll), keep = (1 - unroll) * (1 - unroll);
    const arc = (s, kk, o) => { if (kk < 1e-6) { o[0] = s; o[1] = 0; } else { o[0] = Math.sin(kk * s) / kk; o[1] = -(1 - Math.cos(kk * s)) / kk; } return o; };
    const A = [0, 0], B = [0, 0];
    for (let i = 0; i <= cols; i++) {
      const s = (i / cols - 0.5) * len * stretch, a = this.angleAt(s0 + s);
      const ex = rx * Math.sin(a), ez = rz * Math.cos(a);   // where it sits on the ring
      arc(s, k, A); arc(s, k0, B);                          // along the bending arc / the round arc (tangent, normal)
      const cx = px + tx * B[0] + nx * B[1], cz = pz + tz * B[0] + nz * B[1];
      const x = (px + tx * A[0] + nx * A[1] + (ex - cx) * keep) / sx, z = (pz + tz * A[0] + nz * A[1] + (ez - cz) * keep) / sz;
      for (let r = 0; r < 2; r++) { const j = (i * 2 + r) * 3; pos[j] = x; pos[j + 1] = r ? -h / 2 : h / 2; pos[j + 2] = z; uv[(i * 2 + r) * 2] = (s0 + s) / len + shift; uv[(i * 2 + r) * 2 + 1] = r ? 0 : 1; }
    }
    this.geometry.attributes.position.needsUpdate = true; this.geometry.attributes.uv.needsUpdate = true;
    this.geometry.computeVertexNormals(); this.geometry.computeBoundingSphere();
  }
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
      if (bandLine) { roadBand(headwearMat, bandLine); this.strip = new BandStrip(0.108 * 1.04, 0.108 * 1.14, 0.045); }   // a road that can come off the head
      const band = new THREE.Mesh(this.strip ? this.strip.geometry : new THREE.CylinderGeometry(0.108, 0.108, 0.045, 48, 1, true), headwearMat);
      band.position.y = 0.015; if (!this.strip) band.scale.set(1.04, 1, 1.14); this.head.add(band);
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
      return { shoulder: upper.pivot, elbow: fore.pivot, hand: fore.end, thigh: thigh.pivot, knee: shin.pivot };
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
   * Action poses (0..1 unless noted): punchL / punchR (that arm thrown straight forward, the chest turning into it) ·
   * crouch (knees bent, hips low: landing, grinding, ready) · spread (arms wide to the sides: balancing, falling) ·
   * sit (seated: hips on the root, thighs forward, shins down — in a car seat) ·
   * pitch (-1..1: the whole body tips forward / back round the hips, 1 = flat, a dive) · flip (turns of a forward somersault round the hips)
   * Fight / stunt poses: guard (fists up in front of the face) · windL / windR (that arm drawn back before a punch, the chest
   * turned away) · recoil (hit: head snapped back, chest arched, arms thrown out) · look (-1..1 head turned left / right) ·
   * tuck (knees to the chest: a readable somersault) · flail (arms and legs thrashing: thrown, falling) · reachUp (arms up
   * overhead: catching, grabbing a ledge) · kick (the right leg thrown forward)
   */
  pose({ run = 0, caught = 0, reach = 0, time = 0, armL = 0, armR = 0, legL = 0, legR = 0, legOutL = 0, legOutR = 0, bend = 0, hug = 0, punchL = 0, punchR = 0, crouch = 0, spread = 0, pitch = 0, flip = 0, sit = 0, guard = 0, windL = 0, windR = 0, recoil = 0, look = 0, tuck = 0, flail = 0, reachUp = 0, kick = 0 }) {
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
      side.thigh.rotation.z = (side === this.L ? 1 : -1) * (side === this.L ? legOutL : legOutR) * 1.2;   // open to the side
      side.thigh.rotation.x += -leg * 0.9; side.knee.rotation.x += Math.max(0, leg) * 0.5;
      // hug: arms forward and round someone in front
      if (hug) { side.shoulder.rotation.x -= hug * 1.25; side.shoulder.rotation.z += (side === this.L ? -1 : 1) * hug * 0.35; side.elbow.rotation.x -= hug * 1.1; }
      const sg = side === this.L ? 1 : -1, pu = side === this.L ? punchL : punchR;
      if (spread) { side.shoulder.rotation.z += sg * spread * 1.35; side.elbow.rotation.x *= 1 - spread * 0.85; }
      if (pu) { side.shoulder.rotation.x = side.shoulder.rotation.x * (1 - pu) - pu * 1.55; side.shoulder.rotation.z *= 1 - pu; side.elbow.rotation.x *= 1 - pu; }
      if (crouch) { side.thigh.rotation.x -= crouch * 1.15; side.knee.rotation.x += crouch * 2.0; }
      if (sit) { side.thigh.rotation.x = side.thigh.rotation.x * (1 - sit) - sit * 1.5; side.knee.rotation.x = side.knee.rotation.x * (1 - sit) + sit * 0.35; }   // legs out forward, as in a low car
      const g = guard * (1 - pu);   // guard: upper arm forward and in, forearm up, fist by the chin
      if (g) { side.shoulder.rotation.x = side.shoulder.rotation.x * (1 - g) - g * 1.25; side.shoulder.rotation.z = side.shoulder.rotation.z * (1 - g) - sg * g * 0.5; side.elbow.rotation.x = side.elbow.rotation.x * (1 - g) - g * 1.85; }
      const wd = side === this.L ? windL : windR;   // wind-up: elbow back and high, fist by the ear
      if (wd) { side.shoulder.rotation.x = side.shoulder.rotation.x * (1 - wd) + wd * 0.55; side.shoulder.rotation.z += sg * wd * 0.5; side.elbow.rotation.x = side.elbow.rotation.x * (1 - wd) - wd * 2.2; }
      if (recoil) { side.shoulder.rotation.z += sg * recoil * 1.1; side.shoulder.rotation.x += recoil * 0.5; side.elbow.rotation.x *= 1 - recoil * 0.6; }
      if (tuck) { side.thigh.rotation.x = side.thigh.rotation.x * (1 - tuck) - tuck * 2.1; side.knee.rotation.x = side.knee.rotation.x * (1 - tuck) + tuck * 2.3;
        side.shoulder.rotation.x = side.shoulder.rotation.x * (1 - tuck) - tuck * 0.9; side.elbow.rotation.x = side.elbow.rotation.x * (1 - tuck) - tuck * 1.3; }
      if (flail) { const w = Math.sin(time * 13 + (sg > 0 ? 0 : 2.1)), v = Math.sin(time * 9.5 + (sg > 0 ? 1 : 3.4));
        side.shoulder.rotation.z += sg * flail * (1.2 + 0.7 * w); side.shoulder.rotation.x += flail * 0.9 * v; side.elbow.rotation.x -= flail * (0.5 + 0.4 * w);
        side.thigh.rotation.x += flail * 0.6 * v; side.knee.rotation.x += flail * (0.6 + 0.4 * w); }
      if (reachUp) { side.shoulder.rotation.x = side.shoulder.rotation.x * (1 - reachUp) - reachUp * 2.75; side.shoulder.rotation.z = side.shoulder.rotation.z * (1 - reachUp) + sg * reachUp * 0.2; side.elbow.rotation.x *= 1 - reachUp * 0.8; }
      if (kick && side === this.R) { side.thigh.rotation.x -= kick * 1.6; side.knee.rotation.x *= 1 - kick; }
    }
    this.hips.position.y -= crouch * 0.36;
    if (sit) this.hips.position.y += (0.1 - this.hips.position.y) * sit;   // seated: the hips on the root (the seat), legs forward
    this.spine.rotation.x += bend * 0.6 + crouch * 0.35 - recoil * 0.45 + tuck * 0.5 + guard * 0.12;
    this.spine.rotation.y = (punchL - punchR) * 0.5 - (windL - windR) * 0.45;
    this.neck.rotation.x += -recoil * 0.6 + tuck * 0.3 - reachUp * 0.35;
    this.neck.rotation.y = look * 1.0 + (punchR - punchL) * 0.15;
    this.hips.rotation.y = kick * 0.3;
    this.hips.rotation.x = pitch * Math.PI / 2 + flip * Math.PI * 2;
  }
}
