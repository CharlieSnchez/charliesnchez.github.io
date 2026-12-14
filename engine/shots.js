// Beast Runtime — Shot library (camera grammar as data)
//
// piece.json → "shots": { "pullout": { "type": "follow", "target": "martyr", "offset": [1.2,2.1,11], … } }
// Cues select shots ({ "type": "shot", "shot": "pullout", "blend": 1.6 }). Every shot type is a
// parametrised camera move; a designer picks a type and tunes numbers, with live preview.
// Optional animation: "to…" values reached after "duration" seconds with "easing", starting "hold" seconds into the shot.

import * as THREE from 'three';

const F = {
  num: (d, min, max, step = 0.1) => ({ type: 'number', default: d, min, max, step }),
  vec3: (d) => ({ type: 'vec3', default: d }),
  entity: (d = '') => ({ type: 'entity', default: d }),
  select: (d, options) => ({ type: 'select', default: d, options }),
};
const ANIM = { duration: F.num(0, 0, 60), easing: F.select('inOut', ['linear', 'in', 'out', 'inOut']), hold: F.num(0, 0, 60) };
const PART = F.select('root', ['root', 'chest', 'head']);
const NEAR = F.num(0.1, 0.001, 10, 0.001);   // near clipping plane: lower it for tiny close-ups (toy car on a head)

const EASE = {
  linear: (k) => k, in: (k) => k * k * k, out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
};
const mix = (a, b, k) => a + (b - a) * k;
const mixV = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const progress = (s, k) => (s.duration > 0 ? EASE[s.easing || 'inOut'](Math.min(1, Math.max(0, (k - (s.hold || 0)) / s.duration))) : 0);
const pick = (a, b, e) => (b ? mixV(a, b, e) : a);

export const SHOT_TYPES = {
  static: {
    label: 'Static / crane (world position)',
    fields: { pos: F.vec3([0, 2, 10]), look: F.vec3([0, 1, 0]), fov: F.num(45, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01),
      toPos: F.vec3(null), toLook: F.vec3(null), toFov: F.num(null, 5, 120, 1), toRoll: F.num(null, -3.15, 3.15, 0.01), ...ANIM },
    resolve(s, k) { const e = progress(s, k); return { pos: pick(s.pos, s.toPos, e), look: pick(s.look, s.toLook, e), fov: s.toFov != null ? mix(s.fov, s.toFov, e) : s.fov, roll: s.toRoll != null ? mix(s.roll || 0, s.toRoll, e) : s.roll || 0 }; },
  },
  follow: {
    label: 'Follow a character (offset in world axes)',
    fields: { target: F.entity(), part: PART, offset: F.vec3([0, 2, 10]), lookOffset: F.vec3([0, 1.3, -3]), fov: F.num(42, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01),
      toOffset: F.vec3(null), toLookOffset: F.vec3(null), toFov: F.num(null, 5, 120, 1), toRoll: F.num(null, -3.15, 3.15, 0.01), near: NEAR, ...ANIM },
    resolve(s, k, ctx) {
      const base = ctx.anchor(s.target, s.part || 'root'), e = progress(s, k);
      if (!base) return null;
      const o = pick(s.offset, s.toOffset, e), lo = pick(s.lookOffset, s.toLookOffset, e);
      return { pos: [base.x + o[0], base.y + o[1], base.z + o[2]], look: [base.x + lo[0], base.y + lo[1], base.z + lo[2]], fov: s.toFov != null ? mix(s.fov, s.toFov, e) : s.fov, roll: s.toRoll != null ? mix(s.roll || 0, s.toRoll, e) : s.roll || 0, near: s.near };
    },
  },
  chase: {
    label: 'Chase (offset in the target’s own axes: turns with it — cars, runners)',
    // offset / lookOffset: x = to its left, y = up, z = ahead (negative z = behind it)
    // align: "yaw" turns with its heading only · "full" also tilts with it (its own "up": a car riding on a wall, on a head…)
    // lag: seconds the camera takes to swing round when the target turns (racing-game feel: the car slides in the frame)
    fields: { target: F.entity(), part: PART, offset: F.vec3([0, 3, -7]), lookOffset: F.vec3([0, 1, 8]), fov: F.num(50, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01),
      toOffset: F.vec3(null), toLookOffset: F.vec3(null), toFov: F.num(null, 5, 120, 1), toRoll: F.num(null, -3.15, 3.15, 0.01), align: F.select('yaw', ['yaw', 'full']), lag: F.num(0, 0, 3, 0.01), near: NEAR, ...ANIM },
    resolve(s, k, ctx) {
      const base = ctx.anchor(s.target, s.part || 'root'), e = progress(s, k);
      if (!base) return null;
      let turn, up;
      const q = s.align === 'full' && ctx.quat?.(s.target);
      if (q) { turn = (v) => new THREE.Vector3(...v).applyQuaternion(q).toArray(); up = turn([0, 1, 0]); }
      else {
        let yaw = ctx.yaw?.(s.target) || 0;
        if (s.lag > 0 && ctx.mem) {   // the camera's own heading eases towards the target's
          const m = ctx.mem['chase:' + s.target] ||= { yaw };
          const d = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw));
          m.yaw = ctx.dt > 0 && ctx.dt < 0.25 && Math.abs(d) < 1.5 ? m.yaw + d * Math.min(1, ctx.dt / s.lag) : yaw;
          yaw = m.yaw;
        }
        const c = Math.cos(yaw), sn = Math.sin(yaw); turn = (v) => [v[0] * c + v[2] * sn, v[1], -v[0] * sn + v[2] * c];
      }
      const o = turn(pick(s.offset, s.toOffset, e)), lo = turn(pick(s.lookOffset, s.toLookOffset, e));
      return { pos: [base.x + o[0], base.y + o[1], base.z + o[2]], look: [base.x + lo[0], base.y + lo[1], base.z + lo[2]], fov: s.toFov != null ? mix(s.fov, s.toFov, e) : s.fov, roll: s.toRoll != null ? mix(s.roll || 0, s.toRoll, e) : s.roll || 0, up, near: s.near };
    },
  },
  orbit: {
    label: 'Orbit (circle round a target, from one angle to another)',
    // angle in degrees round the target (0 = in front along +z, 90 = to its +x side) · height above it · lookHeight: where it looks (above the target)
    fields: { target: F.entity(), part: PART, radius: F.num(12, 0.5, 500, 0.5), height: F.num(3, -100, 300, 0.1), lookHeight: F.num(1.5, -100, 300, 0.1),
      angle: F.num(0, -720, 720, 1), toAngle: F.num(null, -720, 720, 1), toRadius: F.num(null, 0.5, 500, 0.5), toHeight: F.num(null, -100, 300, 0.1),
      fov: F.num(45, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01), ...ANIM },
    resolve(s, k, ctx) {
      const c = ctx.anchor(s.target, s.part || 'root'); if (!c) return null;
      const e = progress(s, k), a = ((s.toAngle != null ? mix(s.angle, s.toAngle, e) : s.angle) * Math.PI) / 180;
      const r = s.toRadius != null ? mix(s.radius, s.toRadius, e) : s.radius, h = s.toHeight != null ? mix(s.height, s.toHeight, e) : s.height;
      return { pos: [c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r], look: [c.x, c.y + s.lookHeight, c.z], fov: s.fov, roll: s.roll || 0 };
    },
  },
  twoShot: {
    label: 'Two-shot (side view framing two characters)',
    fields: { a: F.entity(), b: F.entity(), side: F.num(1, -1, 1, 2), base: F.num(2.6, 0, 50), perMeter: F.num(1.15, 0, 5, 0.05), height: F.num(1.65, -10, 50),
      lookHeight: F.num(1.3, -10, 50), fov: F.num(34, 5, 120, 1), push: F.num(0.35, -10, 10, 0.05) },
    resolve(s, k, ctx) {
      const a = ctx.anchor(s.a, 'root'), b = ctx.anchor(s.b, 'root'); if (!a || !b) return null;
      const mid = a.clone().add(b).multiplyScalar(0.5), sep = a.distanceTo(b);
      const d = (s.base + sep * s.perMeter - k * s.push) * (s.side >= 0 ? 1 : -1);
      return { pos: [mid.x + d, a.y + s.height - 0.5, mid.z + 0.3], look: [mid.x, a.y + s.lookHeight - 0.5, mid.z], fov: s.fov, roll: 0 };
    },
  },
  dollyTo: {
    label: 'Dolly from the previous camera into a character',
    fields: { target: F.entity(), part: F.select('head', ['root', 'chest', 'head']), endOffset: F.vec3([0.05, 0.02, 0.5]), endFov: F.num(22, 5, 120, 1),
      endRoll: F.num(-1.5708, -6.3, 6.3, 0.01), duration: F.num(2.4, 0.1, 60), easing: F.select('inOut', ['linear', 'in', 'out', 'inOut']) },
    resolve(s, k, ctx) {
      const p = ctx.anchor(s.target, s.part || 'head'); if (!p) return null;
      const prev = ctx.prev || { pos: [p.x + 3, p.y, p.z], look: [p.x, p.y, p.z], fov: 40, roll: 0 };
      const e = progress(s, k), end = [p.x + s.endOffset[0], p.y + s.endOffset[1], p.z + s.endOffset[2]];
      return { pos: mixV(prev.pos, end, e), look: mixV(prev.look, [p.x, p.y, p.z], e), fov: mix(prev.fov, s.endFov, e), roll: mix(prev.roll || 0, s.endRoll, e) };
    },
  },
};

// Lens, on every shot type: aperture (0 = everything sharp … 1 = very shallow depth of field) and focus (metres from the
// camera; 0 = on the point it looks at). Needs post effects.
for (const T of Object.values(SHOT_TYPES)) Object.assign(T.fields, { aperture: F.num(0, 0, 1, 0.01), focus: F.num(0, 0, 2000, 0.1) });

export function shotDefaults(type) {
  return { type, ...Object.fromEntries(Object.entries(SHOT_TYPES[type].fields).map(([k, f]) => [k, structuredClone(f.default)])) };
}

/** Resolve the camera pose for shot definition `s`, `k` seconds into it. */
export function resolveShot(s, k, ctx) {
  const T = SHOT_TYPES[s?.type]; if (!T) return null;
  return T.resolve({ ...shotDefaults(s.type), ...s }, k, ctx);
}

/** Blend two poses (cue "blend" → smooth pans instead of cuts). */
export function blendPose(a, b, e) {
  const up = a.up || b.up ? new THREE.Vector3(...mixV(a.up || [0, 1, 0], b.up || [0, 1, 0], e)).normalize().toArray() : undefined;
  return { pos: mixV(a.pos, b.pos, e), look: mixV(a.look, b.look, e), fov: mix(a.fov, b.fov, e), roll: mix(a.roll || 0, b.roll || 0, e), up, near: Math.min(a.near ?? 0.1, b.near ?? 0.1) };
}
export const easeInOut = EASE.inOut;
export { THREE };
