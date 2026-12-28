// Ludo — a dune buggy: a tube frame hanging from four springs, with bare wheels that each find the ground by themselves.
import * as THREE from 'three';
import { matter } from './matter.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ok = (v, d) => (Number.isFinite(v) ? v : d);

/** Bars, boxes and discs as one mesh. */
function build(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out;
}
const bar = (a, b, r = 0.045) => { const d = V(...b).sub(V(...a)), g = new THREE.CylinderGeometry(r, r, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
const box = (w, h, l, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, l).rotateX(rx).translate(x, y, z);
const both = (f) => [1, -1].flatMap(f);

/** `buggy`: drives on a terrain with real suspension. */
export function buggyPrefab(P) {
  return {
    label: 'Dune buggy (tube frame, real suspension)', category: 'Characters',
    params: { ground: P.entity('', ['terrain', 'street']), position: P.vec3([0, 0, 0]), scale: P.num(1, 0.002, 20, 0.001), color: P.color('#2b2b2e'), shine: P.num(0, 0, 2, 0.05), wheelColor: P.color('#1d1d1f'), lampColor: P.color('#fff4e0'),
      stiffness: P.num(11, 2, 40, 0.5), damping: P.num(0.32, 0, 2, 0.01), travel: P.num(0.34, 0.02, 1, 0.01), lean: P.num(1, 0, 5, 0.05),
      attach: P.entity('', 'character'), attachPart: P.select('head', ['root', 'chest', 'head']), lightColor: P.color('#7ff0ff'), lightIntensity: P.num(0, 0, 2000) },
    // stiffness: how fast the springs bounce (rad/s: 6 = a boat, 11 = a dune buggy, 20 = a racing car) · damping: how soon they settle (0.2 = it keeps bobbing, 1 = never bounces)
    // travel: how far a wheel moves up and down (m, before scale) · lean: how much it rolls outwards in a turn and dives when it brakes
    // attach / attachPart: it drives over a character's body part instead of the ground (x/y/z, heading and tilt in that part's own axes; no suspension): a toy car on a blindfold
    // lightColor / lightIntensity: a lamp hanging over it, so a dark car reads in a dark world (0 = no lamp at all)
    // x/y/z: offset (m; with a ground, y is the height above it: the wheels drop in the air) · heading: direction (turns, 0 = +z) · steer: front wheels (rad, + = to its left)
    // tilt / pitch: extra roll (turns, + = its left side up) / nose up (turns) · lamps: brightness
    props: { x: 0, y: 0, z: 0, heading: 0, steer: 0, tilt: 0, pitch: 0, lamps: 1 },
    create({ scene, entities }, p) {
      const S = p.scale, base = V(...p.position), WX = 0.92, WZ = 1.32, R = 0.47, g = new THREE.Group(), frame = new THREE.Group();
      const mat = matter(new THREE.MeshStandardMaterial({ color: p.color, roughness: p.shine > 0 ? 0.3 : 0.5, metalness: p.shine > 0 ? 0.6 : 0.15 }), { shine: p.shine }), rub = new THREE.MeshStandardMaterial({ color: p.wheelColor, roughness: 0.85 }), lamp = new THREE.MeshBasicMaterial({ color: p.lampColor, toneMapped: false }), lampC = new THREE.Color(p.lampColor);
      const add = (geo, m, to) => { const o = new THREE.Mesh(geo, m); o.castShadow = m !== lamp; o.receiveShadow = m !== lamp; to.add(o); return o; };
      add(build([
        ...both((s) => [
          bar([0.52 * s, 0.5, -1.35], [0.52 * s, 0.5, 0.75]), bar([0.52 * s, 0.5, 0.75], [0.3 * s, 0.62, 1.55]), bar([0.52 * s, 0.82, -0.75], [0.52 * s, 0.86, 0.6]), bar([0.52 * s, 0.86, 0.6], [0.3 * s, 0.62, 1.55]),   // sills, nose
          bar([0.52 * s, 0.86, 0.6], [0.44 * s, 1.52, 0.12]), bar([0.44 * s, 1.52, 0.12], [0.44 * s, 1.52, -0.62]), bar([0.44 * s, 1.52, -0.62], [0.52 * s, 0.5, -0.8]), bar([0.44 * s, 1.52, -0.62], [0.42 * s, 0.8, -1.5]), bar([0.42 * s, 0.8, -1.5], [0.52 * s, 0.5, -1.35]),   // cage
          bar([0.52 * s, 0.5, -0.8], [0.52 * s, 0.82, -0.75]), bar([0.52 * s, 0.5, 0.2], [0.52 * s, 0.86, 0.6], 0.035),
          box(0.36, 0.1, 0.46, 0.24 * s, 0.62, -0.18), box(0.36, 0.56, 0.1, 0.24 * s, 0.88, -0.46, -0.2), box(0.2, 0.14, 0.08, 0.24 * s, 1.2, -0.55, -0.2),   // seats
          bar([0.2 * s, 0.66, -1.5], [0.2 * s, 1.02, -1.86], 0.05),   // exhausts
        ]),
        ...[[0.5, -1.35, 0.52], [0.5, 0.75, 0.52], [0.86, 0.6, 0.52], [1.52, 0.12, 0.44], [1.52, -0.62, 0.44], [0.8, -1.5, 0.42], [0.62, 1.55, 0.3]].map(([y, z, x]) => bar([-x, y, z], [x, y, z])),
        bar([-0.44, 1.52, -0.62], [0.52, 0.5, -0.8], 0.035), bar([0.44, 1.52, -0.62], [-0.52, 0.5, -0.8], 0.035),
        box(0.98, 0.04, 2.1, 0, 0.47, -0.28), box(0.62, 0.4, 0.55, 0, 0.72, -1.2), box(0.4, 0.2, 0.42, 0, 1.0, -1.18), box(0.62, 0.05, 0.7, 0, 0.78, 1.08, 0.2),   // floor, engine, bonnet
      ]), mat, frame);
      const lamps = add(build(both((s) => [new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12).rotateX(Math.PI / 2).translate(0.26 * s, 1.62, 0.16), new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12).rotateX(Math.PI / 2).translate(0.22 * s, 0.74, 1.56)])), lamp, frame);
      // a fat tyre with lugs and spokes: its turning shows
      const wheelGeo = build([new THREE.TorusGeometry(R - 0.15, 0.15, 10, 20).rotateY(Math.PI / 2).scale(1.25, 1, 1), ...Array.from({ length: 12 }, (_, i) => box(0.36, 0.06, 0.1, 0, R - 0.01, 0).rotateX((i / 12) * Math.PI * 2)), ...Array.from({ length: 5 }, (_, i) => box(0.06, 0.34, 0.07, 0, 0.17, 0).rotateX((i / 5) * Math.PI * 2)), new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10).rotateZ(Math.PI / 2)]);
      const wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ sx, sz, y: R, v: 0, o: add(wheelGeo, rub, g) }));
      const arms = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), mat, 12); arms.castShadow = true; arms.frustumCulled = false; g.add(arms);
      if (p.lightIntensity > 0) { const l = new THREE.PointLight(p.lightColor, p.lightIntensity, 18 * S, 1.6); l.position.set(0, 2.6, -1.2); g.add(l); }
      frame.position.y = 0; g.add(frame); g.scale.setScalar(S); g.rotation.order = 'YXZ'; frame.rotation.order = 'YXZ'; scene.add(g);
      // the springs' state: s / sv = how far the frame hangs above (+) or below (−) its rest (m) · roll, pitch: against the wheels
      let st = null; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), one = V(1, 1, 1);
      const pose = (props) => {   // where the ground puts it
        const yaw = props.heading * Math.PI * 2, c = Math.cos(yaw), s = Math.sin(yaw), x = base.x + props.x, z = base.z + props.z, ter = p.ground && entities.get(p.ground)?.inst, mid = ter?.heightAt ? ter.heightAt(x, z) : NaN;
        const y0 = ok(mid, base.y), h = wheels.map((w) => (Number.isFinite(mid) ? ok(ter.heightAt(x + (w.sx * WX * c + w.sz * WZ * s) * S, z + (-w.sx * WX * s + w.sz * WZ * c) * S), y0) : y0));
        const air = Math.max(0, props.y), near = Number.isFinite(mid) ? 1 : 0, up = (h[0] + h[1] + h[2] + h[3]) / 4, pit = Math.atan2(h[0] + h[1] - h[2] - h[3], 4 * WZ * S), rol = Math.atan2(h[0] + h[2] - h[1] - h[3], 4 * WX * S);
        return { x, z, yaw, y: up + props.y, pit: pit * near, rol: rol * near, air: clamp(air / (0.6 * S), 0, 1), bump: wheels.map((w, i) => (h[i] - up) / S - w.sz * WZ * Math.tan(pit) - w.sx * WX * Math.tan(rol)) };
      };
      const snap = (o) => ({ ...o, gp: o.pit, gr: o.rol, vy: 0, vf: 0, yr: 0, s: 0, sv: 0, r: 0, rv: 0, p: 0, pv: 0, spin: st?.spin || 0, dy: 0 });
      const show = (props) => {
        g.position.set(st.x, st.y, st.z); g.rotation.set(-st.gp - (props.pitch || 0) * Math.PI * 2, st.yaw, st.gr + (props.tilt || 0) * Math.PI * 2);
        frame.position.y = st.s; frame.rotation.set(st.p, 0, st.r); let k = 0;
        for (const w of wheels) {
          w.o.position.set(w.sx * WX, w.y, w.sz * WZ); w.o.rotation.set(st.spin, w.sz > 0 ? clamp(props.steer || 0, -0.7, 0.7) : 0, 0, 'YXZ');
          for (const [ax, ay, az, by] of [[0.5, 0.5, 0.22, 0], [0.5, 0.5, -0.22, 0], [0.46, 1.0, -0.05, 0.05]]) {   // two arms and a damper, from the frame to the hub
            a.set(w.sx * ax, ay, w.sz * (WZ - 0.12) + az).applyEuler(frame.rotation); a.y += frame.position.y; b.set(w.sx * (WX - 0.14), w.y + by, w.sz * WZ); d.subVectors(b, a); const l = d.length();
            q.setFromUnitVectors(UP, d.multiplyScalar(1 / l)); arms.setMatrixAt(k++, m4.compose(a.add(b).multiplyScalar(0.5), q, one.set(1, l, 1)));
          }
        }
        arms.instanceMatrix.needsUpdate = true; lamps.material.color.copy(lampC).multiplyScalar(Math.max(0, props.lamps));
      };
      const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), basis = new THREE.Matrix4(), hostOf = () => (p.attach && entities.get(p.attach)?.inst?.part?.(p.attachPart)) || null;
      const ride = (props, host) => {   // on a body part: posed in its axes, then into the world (a stretched part skews them: keep the heading and an up square to it)
        const x = base.x + props.x, z = base.z + props.z, far = st ? Math.hypot(x - st.x, z - st.z) : 0;
        st = snap({ x, z, y: base.y + props.y, yaw: props.heading * Math.PI * 2, pit: 0, rol: 0 }); st.spin = (st.spin + (far < 4 * S ? far / (R * S) : 0)) % (Math.PI * 2);
        for (const w of wheels) { w.y = R; w.v = 0; } g.scale.setScalar(S); show(props);
        g.updateMatrix(); host.updateWorldMatrix(true, false); g.matrix.premultiply(host.matrixWorld); g.matrix.decompose(g.position, g.quaternion, g.scale);
        const e = g.matrix.elements; Z.set(e[8], e[9], e[10]).normalize(); Y.set(e[4], e[5], e[6]); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); g.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
      };
      return {
        object: g, reset() { st = null; }, anchor: () => g.position.clone(),
        step(props, dt) {
          if (hostOf()) return; const o = pose(props), far = st && Math.hypot(o.x - st.x, o.z - st.z) > 12; if (!st || far || !(dt > 0) || dt > 0.3) { if (!st || far || dt > 0.3) st = snap(o); return; }
          const c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = o.x - st.x, dz = o.z - st.z, vf = (dx * s + dz * c) / dt, vy = (o.y - st.y) / dt, yr = Math.atan2(Math.sin(o.yaw - st.yaw), Math.cos(o.yaw - st.yaw)) / dt;
          const jolt = clamp((vy - st.vy) / S, -9, 9), acc = clamp((vf - st.vf) / dt / S, -40, 40), side = clamp((vf * yr) / S, -40, 40), T = p.travel, w = p.stiffness, n = Math.max(1, Math.ceil(dt * 120)), e = dt / n;
          const ease = 1 - Math.exp(-14 * dt), gp = st.gp + (o.pit - st.gp) * ease * (1 - 0.85 * o.air), gr = st.gr + (o.rol - st.gr) * ease * (1 - 0.85 * o.air);
          st.sv -= jolt * 0.55; st.pv += clamp((gp - st.gp) * 0.5 * w, -2, 2); st.rv -= clamp((gr - st.gr) * 0.5 * w, -2, 2);   // the ground pushes the wheels; the frame stays behind
          for (let i = 0; i < n; i++) {
            st.sv += (-w * w * (st.s - 0.35 * T * o.air) - 2 * p.damping * w * st.sv) * e; st.s = clamp(st.s + st.sv * e, -T, T); if (Math.abs(st.s) >= T) st.sv *= -0.25;   // it bottoms out
            st.rv += (-w * w * st.r - 2 * p.damping * w * st.rv + side * 0.35 * p.lean) * e; st.r = clamp(st.r + st.rv * e, -0.3, 0.3);
            st.pv += (-w * w * st.p - 2 * p.damping * w * st.pv - acc * 0.3 * p.lean) * e; st.p = clamp(st.p + st.pv * e, -0.25, 0.25);
            wheels.forEach((k, j) => { const want = R + clamp(o.bump[j], -T, T) - 0.7 * T * o.air; k.v += ((want - k.y) * 900 - 34 * k.v) * e; k.y += k.v * e; if (o.air <= 0 && k.y < want) { k.y = want; k.v = Math.max(0, k.v); } });
          }
          Object.assign(st, { x: o.x, y: o.y, z: o.z, yaw: o.yaw, gp, gr, vf, vy, yr, spin: (st.spin + (vf * dt) / (R * S)) % (Math.PI * 2) });
        },
        update(props) { const host = hostOf(); if (host) { ride(props, host); return; } if (!st) st = snap(pose(props)); show(props); },
        dispose() { arms.dispose(); },
      };
    },
  };
}
