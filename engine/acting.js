// Ludo — Acting: what an animator adds on top of a motion clip, worked out for a whole body every frame.
//   push     poses go further: every joint's distance from where it has lately been grows (0..1)
//   follow   overlapping action: spine, neck, head and arms arrive late, overshoot and settle, each in its own time (0..1)
//   inertia  the body feels the ride: it leans against turns, braking and bumps, and squashes on a landing (0..2)
//   life     nobody sits still: it breathes, shifts, turns and tilts its head from pose to pose, its eyes there first (0..1)
//   smear    a fast hand pulls its forearm long for one drawing, as in hand-drawn hits (0..1)
//   frames   poses per second (0 = every frame): 12 = "on twos", as in hand-drawn film, under a camera that stays smooth
// Everything runs on the song's time, so it is the same at every playback; a cut or a jump lands on the pose at once.

import * as THREE from 'three';

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const soft = (v, max) => max * Math.tanh(v / max);
// [how fast it follows (Hz), damping, share of the ride's push, share of the head's turns]
const JOINTS = { spine: [6, 0.62, 0.5, 0], chest: [5.2, 0.52, 0.5, 0.12], neck: [4.6, 0.46, -0.3, 0.38], head: [4, 0.42, -0.35, 0.5], leftUpperArm: [5, 0.5], rightUpperArm: [5, 0.5], leftLowerArm: [4.4, 0.46], rightLowerArm: [4.4, 0.46], leftHand: [3.8, 0.42], rightHand: [3.8, 0.42] };

/** bone(name): a humanoid bone · all: every bone a held pose keeps · seed: tells characters apart. */
export function acting({ root, bone, raw, all, hips, seed = 1 }) {
  const arms = ['left', 'right'].map((s) => ({ lo: raw(s + 'LowerArm'), hand: raw(s + 'Hand'), was: new THREE.Vector3(), on: false, k: 0 })).filter((x) => x.lo && x.hand);
  for (const x of arms) { const c = [x.hand.position.x, x.hand.position.y, x.hand.position.z], m = c.map(Math.abs), i = m.indexOf(Math.max(...m)); x.axis = 'xyz'[i]; x.ok = m[i] > 0.9 * x.hand.position.length(); }
  const joints = Object.entries(JOINTS).map(([name, [hz, z, ride = 0, turn = 0]]) => ({ b: bone(name), w0: hz * Math.PI * 2, z, ride, turn, arm: ride === 0, q: new THREE.Quaternion(), v: new THREE.Vector3(), mean: new THREE.Quaternion() })).filter((j) => j.b);
  const kept = all.map(() => new THREE.Quaternion()), keptHips = new THREE.Vector3(), held = { x: 0, y: 0 };
  let last = null, beat = null, cutWas, fresh = true, hasPos = false, hasVel = false;
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), g = new THREE.Vector3(), a = new THREE.Vector3(), e = new THREE.Vector3(), rq = new THREE.Quaternion(), pq = new THREE.Quaternion(), d = new THREE.Quaternion(), t1 = new THREE.Quaternion(), t2 = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const sq = { x: 0, v: 0 }, out = { fresh: true, beat: undefined, glance: held, squash: 0, blink: 0, mood: { brows: 0, smirk: 0, smile: 0, blink: 0 } };
  /** The head's pose for this stretch of time: [yaw, pitch, roll], and how long ago it took it. */
  const mood = (t) => { const n = t / 1.15 + seed * 0.37, k = Math.floor(n), f = n - k, at = hash(k, seed) * 0.45, i = f < at ? k - 1 : k; return [i, (f < at ? 1 + f - hash(k - 1, seed) * 0.45 : f - at) * 1.15]; };
  const turn = (i) => [(hash(i, seed + 3) - 0.5) * 2, (hash(i, seed + 7) - 0.5) * 2, (hash(i, seed + 11) - 0.5) * 2];
  return {
    out, reset() { last = null; },
    /** The bones hold the clip's pose; on return they hold the acted one. t: song time · cut: changes with every cut. */
    run(t, cut, { push = 0, follow = 0, inertia = 0, life = 0, frames = 0 }) {
      const gap = last === null ? -1 : t - last, jump = gap < -1e-4 || gap > 0.25 || cut !== cutWas; last = t; cutWas = cut;
      if (jump) { fresh = true; hasPos = hasVel = false; g.set(0, 0, 0); sq.x = sq.v = 0; }
      const dt = jump ? 0 : gap;
      // the ride: how the chest's own spot accelerates, in the body's axes (+x its left, +z ahead)
      if (inertia > 0) {
        root.getWorldQuaternion(rq); p1.set(0, 0.9, 0).applyQuaternion(rq).add(root.getWorldPosition(v1));
        if (dt > 1e-4) {
          if (hasPos) { v1.subVectors(p1, p0).divideScalar(dt); if (hasVel) { a.subVectors(v1, v0).divideScalar(dt); if (a.length() > 400) a.set(0, 0, 0); a.applyQuaternion(rq.invert()); g.lerp(a, 1 - Math.exp(-dt / 0.07)); } v0.copy(v1); hasVel = true; }
          p0.copy(p1); hasPos = true;
        } else if (!hasPos) { p0.copy(p1); hasPos = true; }
      }
      const lean = inertia * soft(g.x * 0.028, 0.5), fold = inertia * soft(-g.z * 0.022 + g.y * 0.008, 0.45);
      const [i, since] = mood(t), look = turn(i), breath = Math.sin(t * 1.9 + seed * 2.1) * 0.022 * life, sway = Math.sin(t * 0.83 + seed) * 0.03 * life;
      root.getWorldQuaternion(rq).invert();
      for (const j of joints) {
        const q = j.b.quaternion;
        if (push > 0) {   // from where it has lately been, further
          if (fresh) j.mean.copy(q); else if (dt > 0) j.mean.slerp(q, 1 - Math.exp(-dt / 0.6));
          const c = Math.abs(j.mean.dot(q)); if (c < 0.99999 && c > 0.6) { t1.copy(q); q.copy(j.mean).slerp(t1, 1 + push * (c - 0.6) / 0.4); q.normalize(); }
        }
        const lx = (fold * j.ride + (j.b === joints[1]?.b ? breath : 0)) - j.turn * life * look[1] * 0.16, ly = j.turn * life * look[0] * 0.3, lz = (lean + sway) * j.ride + j.turn * life * look[2] * 0.2;
        if (lx || ly || lz) {   // in the body's own axes, whatever the bone's
          j.b.parent.getWorldQuaternion(pq).premultiply(rq); d.setFromEuler(eu.set(lx, ly, lz));
          q.premultiply(t1.copy(pq).invert().multiply(d).multiply(pq));
        }
        if (follow > 0) {
          if (fresh) { j.q.copy(q); j.v.set(0, 0, 0); }
          const w = j.w0 / (0.55 + 0.45 * follow), z = j.z + (1 - follow) * 0.4;
          for (let left = dt; left > 1e-5; left -= 1 / 60) {
            const h = Math.min(left, 1 / 60); t1.copy(j.q).invert().premultiply(q); if (t1.w < 0) t1.set(-t1.x, -t1.y, -t1.z, -t1.w);
            const s = Math.sqrt(Math.max(0, 1 - t1.w * t1.w)), an = 2 * Math.acos(Math.min(1, t1.w)); if (s > 1e-6) e.set(t1.x, t1.y, t1.z).multiplyScalar(an / s); else e.set(0, 0, 0);
            j.v.addScaledVector(e, w * w * h).multiplyScalar(1 / (1 + 2 * z * w * h));
            const sp = j.v.length(); if (sp > 1e-6) j.q.premultiply(t2.setFromAxisAngle(e.copy(j.v).divideScalar(sp), sp * h)).normalize();
          }
          q.copy(j.q);
        }
      }
      if (inertia > 0 && dt > 0) { const aim = soft(-g.y * 0.0035, 0.1) * inertia, w = 24; sq.v += ((aim - sq.x) * w * w - 0.7 * w * sq.v) * Math.min(dt, 1 / 30); sq.x = Math.max(-0.16, Math.min(0.16, sq.x + sq.v * Math.min(dt, 1 / 30))); }
      // held poses: this one lasts until the next drawing
      const k = frames > 0 ? Math.floor(t * frames + 1e-4) : null, now = fresh || k === null || k !== beat; beat = k; fresh = false;
      if (now) { all.forEach((b, n) => kept[n].copy(b.quaternion)); if (hips) keptHips.copy(hips.position); out.squash = sq.x;
        // the eyes go first: they already look where the head will turn next
        const [n] = mood(t + 0.13), to = turn(n); held.x = life * (to[0] * 0.045 + (since < 0.25 ? 0 : 0.012 * Math.sin(Math.floor(t * 2.3 + seed) * 5.1))); held.y = life * -to[1] * 0.02;
        out.mood.brows = life * Math.max(0, hash(n, seed + 19) - 0.6) * 1.1; out.mood.smirk = life * Math.max(0, hash(n, seed + 23) - 0.62) * 1.2; out.mood.smile = life * Math.max(0, hash(n, seed + 29) - 0.7) * 0.7; out.mood.blink = life * Math.max(0, hash(n, seed + 31) - 0.55) * 0.45;
        out.blink = life > 0 && n !== i && Math.abs(to[0] - look[0]) > 0.8 ? 1 : 0;
      } else { all.forEach((b, n) => b.quaternion.copy(kept[n])); if (hips) hips.position.copy(keptHips); }
      out.fresh = now; out.beat = k ?? undefined; out.jump = jump; return out;
    },
    /** After the skeleton is up to date, on a new drawing: k = the param smear, since = seconds since the last one. */
    stretch(k, since) {
      for (const x of arms) {
        if (!x.ok) continue; if (x.k) { x.lo.scale[x.axis] = 1; x.hand.scale[x.axis] = x.hand.scale[x.axis === 'x' ? 'y' : 'x']; x.k = 0; }
        x.hand.getWorldPosition(e); root.worldToLocal(e); const far = x.on && since > 0 ? e.distanceTo(x.was) / Math.max(1, since * 12) : 0; x.was.copy(e); x.on = !out.jump;
        const s = k * Math.min(0.5, Math.max(0, far - 0.2) * 1.2); if (s > 0.02 && !out.jump) { x.k = s; x.lo.scale[x.axis] = 1 + s; x.hand.scale[x.axis] /= 1 + s; }
      }
    },
  };
}
