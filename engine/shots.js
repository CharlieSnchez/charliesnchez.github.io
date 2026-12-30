// Ludo — Shot library (camera grammar as data)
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
  keys: (d) => ({ type: 'keys', default: d }),   // camera waypoints: [{ t, offset, look, fov, roll }]
  text: (d = '') => ({ type: 'text', default: d }),
};
// Catmull-Rom through p1..p2 (p0, p3 the neighbours), k 0..1
const cr = (p0, p1, p2, p3, k) => { const k2 = k * k, k3 = k2 * k; return 0.5 * (2 * p1 + (-p0 + p2) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k2 + (-p0 + 3 * p1 - 3 * p2 + p3) * k3); };
const crV = (a, b, c, d, k) => [0, 1, 2].map((i) => cr(a[i], b[i], c[i], d[i], k));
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
  track: {
    label: 'Track a target from a fixed spot (the camera stays put and pans / tilts to keep it in frame)',
    // pos (→ toPos): where the camera stands, in the world · lookOffset (→ toLookOffset): aimed this far from the target
    fields: { target: F.entity(), part: PART, pos: F.vec3([0, 2, 10]), lookOffset: F.vec3([0, 0, 0]), fov: F.num(42, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01),
      toPos: F.vec3(null), toLookOffset: F.vec3(null), toFov: F.num(null, 5, 120, 1), toRoll: F.num(null, -3.15, 3.15, 0.01), near: NEAR, ...ANIM },
    resolve(s, k, ctx) {
      const base = ctx.anchor(s.target, s.part || 'root'), e = progress(s, k);
      if (!base) return null;
      const lo = pick(s.lookOffset, s.toLookOffset, e);
      return { pos: pick(s.pos, s.toPos, e), look: [base.x + lo[0], base.y + lo[1], base.z + lo[2]], fov: s.toFov != null ? mix(s.fov, s.toFov, e) : s.fov, roll: s.toRoll != null ? mix(s.roll || 0, s.toRoll, e) : s.roll || 0, near: s.near };
    },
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
    // ground: a terrain the camera stays above (by clearance, m) and that never hides the target: it rises over the dune behind a car going down
    // lowSide: filmed from its left or its right, whichever ground is lower when the shot starts: the car stands out against the sky
    // lag: seconds the camera takes to swing round when the target turns (racing-game feel: the car slides in the frame)
    // carried: close beside a fast target, whatever is nearer than this (m) travels along with it: the motion blur leaves it sharp and smears the rest (0 = off)
    // heave: seconds the camera takes to follow it up and down (its jumps rise in the frame, its landings drop); never so far that it leaves the frame
    fields: { target: F.entity(), part: PART, offset: F.vec3([0, 3, -7]), lookOffset: F.vec3([0, 1, 8]), fov: F.num(50, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01),
      toOffset: F.vec3(null), toLookOffset: F.vec3(null), toFov: F.num(null, 5, 120, 1), toRoll: F.num(null, -3.15, 3.15, 0.01), align: F.select('yaw', ['yaw', 'full']), lag: F.num(0, 0, 3, 0.01), heave: F.num(0, 0, 2, 0.01), ground: F.entity(''), clearance: F.num(1.5, 0, 50, 0.1), lowSide: { type: 'bool', default: false }, carried: F.num(0, 0, 50, 0.1), near: NEAR, ...ANIM },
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
      let flip = 1;
      if (s.lowSide && s.ground && ctx.ground) {   // chosen as the shot starts, kept until it ends
        const key = 'side:' + s.target; let m = ctx.mem?.[key];
        if (!m || k < m.k || k - m.k > 2) { const g = [1, -1].map((f) => { const v = turn([s.offset[0] * f, 0, s.offset[2]]); return ctx.ground(s.ground, base.x + v[0], base.z + v[2]) ?? 1e9; }); m = { f: g[1] < g[0] ? -1 : 1 }; if (ctx.mem) ctx.mem[key] = m; }
        m.k = k; flip = m.f;
      }
      const sided = (v) => [v[0] * flip, v[1], v[2]], o = turn(sided(pick(s.offset, s.toOffset, e))), lo = turn(sided(pick(s.lookOffset, s.toLookOffset, e)));
      if (s.heave > 0 && ctx.mem) {   // m.d: how far the camera is behind it, up or down
        const m = ctx.mem['heave:' + s.target] ||= { y: base.y, x: base.x, z: base.z, d: 0 }, near = Math.hypot(base.x - m.x, base.z - m.z) < 12 && ctx.dt < 0.25;
        m.d = !near ? 0 : ctx.dt > 0 ? (m.d + m.y - base.y) * Math.exp(-ctx.dt / s.heave) : m.d; const top = 0.09 * Math.hypot(...o); m.d = Math.max(-top, Math.min(top, m.d)); m.x = base.x; m.y = base.y; m.z = base.z; o[1] += m.d; lo[1] += m.d;
      }
      if (s.ground && ctx.ground) {
        const c = s.clearance ?? 1.5, at = (f) => ctx.ground(s.ground, base.x + o[0] * (1 - f), base.z + o[2] * (1 - f)), own = at(0); let need = own == null ? -1e9 : own + c;
        for (const f of [0.2, 0.4, 0.6, 0.8]) { const g = at(f); if (g != null) need = Math.max(need, (g + 0.4 * c - (base.y + 1) * f) / (1 - f)); }   // the line of sight to the target
        const lift = Math.min(Math.max(0, need - (base.y + o[1])), Math.max(0, own == null ? 0 : own + c - (base.y + o[1])) + 0.5 * Math.hypot(o[0], o[2])), m = ctx.mem ? (ctx.mem['ground:' + s.target] ||= { y: lift }) : { y: lift };
        const cut = m.k == null || k < m.k; m.k = k;   // a new shot starts at its own height, not at the last one's
        m.y = !cut && ctx.dt > 0 && ctx.dt < 0.25 ? m.y + (lift - m.y) * Math.min(1, ctx.dt / (lift > m.y ? 0.12 : 0.5)) : lift;
        o[1] += Math.max(m.y, own == null ? 0 : own + 0.5 * c - (base.y + o[1]));
      }
      return { pos: [base.x + o[0], base.y + o[1], base.z + o[2]], look: [base.x + lo[0], base.y + lo[1], base.z + lo[2]], fov: s.toFov != null ? mix(s.fov, s.toFov, e) : s.fov, roll: s.toRoll != null ? mix(s.roll || 0, s.toRoll, e) : s.roll || 0, up, near: s.near };
    },
  },
  pass: {
    label: 'Roadside (planted ahead of a moving target: it comes, goes by and drives away)',
    // ahead / side / height: where the camera is planted when the shot starts, from the target (m; side + = to its left; height above the ground there, or above the target without one)
    // again: planted anew when the target is this far past it (m; 0 = never) · aimLag: seconds the operator takes to follow it with the pan · ground: as in chase
    fields: { target: F.entity(), part: PART, ahead: F.num(24, -500, 500, 0.5), side: F.num(7, -500, 500, 0.5), height: F.num(1.4, -50, 300, 0.1), lookOffset: F.vec3([0, 0.8, 0]), fov: F.num(35, 5, 120, 1), roll: F.num(0, -3.15, 3.15, 0.01),
      toFov: F.num(null, 5, 120, 1), aimLag: F.num(0.12, 0, 2, 0.01), again: F.num(0, 0, 1000, 1), ground: F.entity(''), clearance: F.num(1, 0, 50, 0.1), near: NEAR, ...ANIM },
    resolve(s, k, ctx) {
      const b = ctx.anchor(s.target, s.part || 'root'); if (!b) return null;
      const key = 'pass:' + s.target, to = [b.x + s.lookOffset[0], b.y + s.lookOffset[1], b.z + s.lookOffset[2]]; let m = ctx.mem?.[key];
      if (!m || k < m.k || k - m.k > 2 || (s.again > 0 && (b.x - m.pos[0]) * m.dir[0] + (b.z - m.pos[2]) * m.dir[1] > s.again)) {
        const yaw = ctx.yaw?.(s.target) || 0, dx = Math.sin(yaw), dz = Math.cos(yaw), x = b.x + dx * s.ahead + dz * s.side, z = b.z + dz * s.ahead - dx * s.side, g = s.ground ? ctx.ground?.(s.ground, x, z) : null;
        m = { k, dir: [dx, dz], pos: [x, (g ?? b.y) + s.height, z], look: to, lift: null }; if (ctx.mem) ctx.mem[key] = m;
      }
      const moved = k - m.k, u = s.aimLag > 0 && moved > 0 ? Math.min(1, moved / s.aimLag) : moved > 0 || s.aimLag <= 0 ? 1 : 0; m.k = k; m.look = mixV(m.look, to, u);
      let need = 0; if (s.ground && ctx.ground) for (const f of [0.2, 0.4, 0.6, 0.8]) { const g = ctx.ground(s.ground, mix(m.pos[0], b.x, f), mix(m.pos[2], b.z, f)); if (g != null) need = Math.max(need, (g + 0.4 * s.clearance - (b.y + 1) * f) / (1 - f) - m.pos[1]); }   // the hill between them
      need = Math.min(need, 0.5 * Math.hypot(b.x - m.pos[0], b.z - m.pos[2]));   // over a hill, not into the sky
      m.lift = m.lift == null ? need : m.lift + (need - m.lift) * Math.min(1, moved / 0.3);
      const e = progress(s, k); return { pos: [m.pos[0], m.pos[1] + m.lift, m.pos[2]], look: m.look, fov: s.toFov != null ? mix(s.fov, s.toFov, e) : s.fov, roll: s.roll || 0, near: s.near };
    },
  },
  path: {
    label: 'Long take (a camera path through waypoints, in the target’s own axes)',
    // keys: waypoints { t: seconds into the shot, offset: where the camera is (x = to its left, y = up, z = ahead), look: where it
    // looks (same axes), fov, roll }. The camera glides through them on a smooth curve (no stops); before the first / after the
    // last it holds. One unbroken move round a moving car: a plano secuencia. lag: as in chase.
    fields: { target: F.entity(), part: PART, keys: F.keys([{ t: 0, offset: [0, 3, -7], look: [0, 1, 8], fov: 50, roll: 0 }, { t: 4, offset: [6, 2, 0], look: [0, 1, 0], fov: 50, roll: 0 }]),
      lag: F.num(0, 0, 3, 0.01), carried: F.num(0, 0, 50, 0.1), near: NEAR },
    resolve(s, k, ctx) {
      const base = ctx.anchor(s.target, s.part || 'root'); if (!base) return null;
      const K = (s.keys || []).slice().sort((a, b) => a.t - b.t); if (!K.length) return null;
      let i = 0; while (i < K.length - 1 && k >= K[i + 1].t) i++;
      const a = K[Math.max(0, i - 1)], b = K[i], c = K[Math.min(K.length - 1, i + 1)], d = K[Math.min(K.length - 1, i + 2)];
      const u = c === b ? 0 : Math.min(1, Math.max(0, (k - b.t) / (c.t - b.t)));
      const o = crV(a.offset, b.offset, c.offset, d.offset, u), l = crV(a.look, b.look, c.look, d.look, u);
      const fov = cr(a.fov ?? 50, b.fov ?? 50, c.fov ?? 50, d.fov ?? 50, u), roll = cr(a.roll || 0, b.roll || 0, c.roll || 0, d.roll || 0, u);
      let yaw = ctx.yaw?.(s.target) || 0;
      if (s.lag > 0 && ctx.mem) {
        const m = ctx.mem['path:' + s.target] ||= { yaw };
        const dd = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw));
        m.yaw = ctx.dt > 0 && ctx.dt < 0.25 && Math.abs(dd) < 1.5 ? m.yaw + dd * Math.min(1, ctx.dt / s.lag) : yaw; yaw = m.yaw;
      }
      const cy = Math.cos(yaw), sy = Math.sin(yaw), turn = (v) => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
      const to = turn(o), tl = turn(l);
      return { pos: [base.x + to[0], base.y + to[1], base.z + to[2]], look: [base.x + tl[0], base.y + tl[1], base.z + tl[2]], fov, roll, near: s.near };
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
// Double exposure, on every shot type: another shot (double = its name) is filmed at the same time and laid over this one.
// doubleMix 0..1 (× the frame.double binding) · doubleMode: screen (its bright parts glow through, like two exposures on one negative) ·
// inside (it shows only inside this shot's dark shapes: a silhouette filled with another world) · mix (plain crossfade)
for (const T of Object.values(SHOT_TYPES)) Object.assign(T.fields, { double: F.text(''), doubleMix: F.num(0.6, 0, 1, 0.01), doubleMode: F.select('screen', ['screen', 'inside', 'mix']) });

// Hand-held, on every shot type: the camera breathes in the operator's hands (about this many degrees); 0 = on rails.
for (const T of Object.values(SHOT_TYPES)) Object.assign(T.fields, { handheld: F.num(0, 0, 5, 0.05) });
function hand(p, deg, k) {
  const n = (a) => 0.5 * Math.sin(k * 2.1 + a) + 0.3 * Math.sin(k * 4.7 + a * 2.3) + 0.2 * Math.sin(k * 9.1 + a * 3.7), d = Math.hypot(...p.look.map((v, i) => v - p.pos[i])) * deg * Math.PI / 180;
  return { ...p, look: [p.look[0] + n(1) * d, p.look[1] + n(4) * d * 0.8, p.look[2] + n(7) * d], roll: (p.roll || 0) + n(9) * deg * 0.008 };
}

export function shotDefaults(type) {
  return { type, ...Object.fromEntries(Object.entries(SHOT_TYPES[type].fields).map(([k, f]) => [k, structuredClone(f.default)])) };
}

/** Resolve the camera pose for shot definition `s`, `k` seconds into it. */
export function resolveShot(s, k, ctx) {
  const T = SHOT_TYPES[s?.type]; if (!T) return null;
  const p = T.resolve({ ...shotDefaults(s.type), ...s }, k, ctx);
  return p && s.handheld > 0 ? hand(p, s.handheld, k) : p;
}

/** Blend two poses (cue "blend" → smooth pans instead of cuts). */
export function blendPose(a, b, e) {
  const up = a.up || b.up ? new THREE.Vector3(...mixV(a.up || [0, 1, 0], b.up || [0, 1, 0], e)).normalize().toArray() : undefined;
  return { pos: mixV(a.pos, b.pos, e), look: mixV(a.look, b.look, e), fov: mix(a.fov, b.fov, e), roll: mix(a.roll || 0, b.roll || 0, e), up, near: Math.min(a.near ?? 0.1, b.near ?? 0.1) };
}
export const easeInOut = EASE.inOut;
export { THREE };
