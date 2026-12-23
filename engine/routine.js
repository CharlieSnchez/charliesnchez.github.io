// Ludo — routines: a dance (or any slow movement) written as key postures, in degrees; the body flows through them without stopping.
// Text, one posture after another:  "0: armR 123 0 8, armL 42 0 8, legL 36 0 0 45, spine 0 0 6; 1.6: armR 130; 3.2: …"   (seconds: joint values, …; …)
//   armL / armR  lift (0 hanging … 90 level at the side … 180 overhead) · forward (+ in front) · elbow · twist (which way the elbow folds)
//   legL / legR  out (to the side) · forward (− behind) · knee · point (toes) · turnout
//   spine        forward · turn · side (+ towards her left)      hips  turn · side · down (cm)      head  nod · turn · tilt
//   stand        0 on the left foot … 1 on the right: that foot stays where it is on the floor
// A joint left out of a posture keeps the one before. The last posture flows back into the first over `gap` seconds: it loops.
import * as THREE from 'three';

const D = Math.PI / 180, SIZE = { armL: 4, armR: 4, legL: 5, legR: 5, spine: 3, hips: 3, head: 3, stand: 1 }, LATE = { armL: 0.1, armR: 0.1, head: 0.16 };   // arms and head arrive a little after the body
const Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

export class Routine {
  constructor(text, gap = 1.6) {
    this.keys = []; let was = null;
    for (const part of String(text || '').split(';')) {
      const m = part.match(/^\s*([\d.]+)\s*:(.*)$/s); if (!m) continue;
      const k = { t: +m[1] }; for (const n in SIZE) k[n] = was ? was[n] : n === 'stand' ? [0.5] : new Array(SIZE[n]).fill(0);
      for (const j of m[2].split(',')) { const [n, ...v] = j.trim().split(/\s+/); if (SIZE[n]) k[n] = Array.from({ length: SIZE[n] }, (_, i) => +v[i] || 0); }
      this.keys.push(was = k);
    }
    this.keys.sort((a, b) => a.t - b.t); const K = this.keys; this.length = K.length ? K[K.length - 1].t - K[0].t + Math.max(0.1, gap) : 1;
    this.q = Q(); this.a = Q(); this.out = {}; for (const n in SIZE) this.out[n] = new Array(SIZE[n]).fill(0);
  }
  /** One joint at time t: a smooth curve through every posture (its speed never jumps). */
  at(name, t, out) {
    const K = this.keys, n = K.length, L = this.length, u = (((t - K[0].t) % L) + L) % L + K[0].t; let i = n - 1; while (i > 0 && K[i].t > u) i--;
    const time = (j) => K[((j % n) + n) % n].t + Math.floor(j / n) * L, val = (j) => K[((j % n) + n) % n][name];
    const t0 = time(i), h = time(i + 1) - t0, s = (u - t0) / h, a = val(i - 1), b = val(i), c = val(i + 1), d = val(i + 2), hb = time(i + 1) - time(i - 1), hc = time(i + 2) - t0, s2 = s * s, s3 = s2 * s;
    for (let k = 0; k < out.length; k++) out[k] = (2 * s3 - 3 * s2 + 1) * b[k] + (s3 - 2 * s2 + s) * h * 0.85 * (c[k] - a[k]) / hb + (3 * s2 - 2 * s3) * c[k] + (s3 - s2) * h * 0.85 * (d[k] - b[k]) / hc;
    return out;
  }
  /** Before the mannequin is posed: undo what only a routine turns. */
  clear(m) { for (const j of [m.hips, m.spine, m.neck, m.L.shoulder, m.R.shoulder, m.L.elbow, m.R.elbow, m.L.thigh, m.R.thigh, m.L.knee, m.R.knee]) j.rotation.set(0, 0, 0); }
  /** Lay the routine over the mannequin's posture (mix 0..1). Returns what the rig does with the feet. */
  apply(m, t, mix = 1) {
    if (!this.keys.length || !(mix > 0)) return null;
    const o = this.out, q = this.q, a = this.a; for (const n in SIZE) this.at(n, t - (LATE[n] || 0), o[n]);
    const put = (j) => j.quaternion.slerp(q, mix), turn = (ax, deg) => q.multiply(a.setFromAxisAngle(ax, deg * D));
    const [ht, hs, hd] = o.hips; q.identity(); turn(Y, ht); turn(Z, -hs); put(m.hips); m.hips.position.y -= (hd / 100) * mix;
    const [sf, st, ss] = o.spine; q.identity(); turn(Y, st); turn(Z, -ss); turn(X, sf); put(m.spine);
    const [nn, nt, nl] = o.head; q.identity(); turn(Y, nt); turn(Z, -nl); turn(X, nn); put(m.neck);
    for (const [s, sg, arm, leg] of [[m.L, 1, o.armL, o.legL], [m.R, -1, o.armR, o.legR]]) {
      q.identity(); turn(Y, -sg * arm[1]); turn(Z, sg * arm[0]); turn(Y, sg * arm[3]); put(s.shoulder); q.identity(); turn(X, -arm[2]); put(s.elbow);
      q.identity(); turn(Z, sg * leg[0]); turn(X, -leg[1]); turn(Y, sg * leg[4]); put(s.thigh); q.identity(); turn(X, leg[2]); put(s.knee);
    }
    return { pointL: o.legL[3] * mix, pointR: o.legR[3] * mix, stand: Math.max(0, Math.min(1, o.stand[0])), mix };
  }
}
