// Ludo — what a vehicle does to loose ground: the dust it throws up and the tracks it leaves.
import * as THREE from 'three';

/** `dust`: soft puffs thrown up behind a moving target. */
export function dustPrefab(P) {
  return {
    label: 'Dust (sand thrown up behind a moving target)', category: 'Effects',
    params: { target: P.entity(''), offset: P.vec3([0.8, 0.15, -1.6]), color: P.color('#e8e4dc'), count: P.num(500, 10, 4000, 1), size: P.num(1.2, 0.05, 20, 0.05), life: P.num(1.1, 0.1, 10, 0.05),
      back: P.num(4, -50, 50, 0.1), up: P.num(3, 0, 50, 0.1), spread: P.num(1.6, 0, 20, 0.1), gravity: P.num(-5, -50, 20, 0.1), puffCount: P.num(60, 0, 1000, 1), steps: P.num(0, 0, 200, 1), seed: P.num(1, 1, 999, 1) },
    // offset: one wheel, in the target's axes (x is mirrored for the other) · count: the most puffs alive at once · back / up / spread: how they fly (m/s)
    // steps: the target is a character: this many puffs each time a foot comes down, where it lands (back / up / spread then fly from the foot; size, up and spread are for a 1 m scale body)
    // rate: puffs per second · side: thrown sideways (m/s, + = to its left) · puff: a counter — each time it grows, puffCount go off at once (a landing) · light: brightness · opacity
    props: { rate: 0, side: 0, puff: 0, light: 1, opacity: 0.5 },
    create({ scene, entities }, p) {
      const n = p.count | 0, geo = new THREE.BufferGeometry(), A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; };
      const pos = A('position', 3), vel = A('vel', 3), inf = A('inf', 2);   // inf: born, size
      const u = { now: { value: 0 }, life: { value: p.life }, grav: { value: p.gravity }, color: { value: new THREE.Color(p.color) }, op: { value: 0.5 }, h: { value: 600 } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
        vertexShader: `attribute vec3 vel; attribute vec2 inf; uniform float now, life, grav, h; varying float k;
void main(){ float a = now - inf.x; k = a / life; float d = (1. - exp(-2.2 * a)) / 2.2; vec3 q = position + vel * d + vec3(0., .5 * grav * a * a * .5, 0.);
  vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = (k < 0. || k > 1. || inf.y <= 0.) ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; gl_PointSize = min(220., inf.y * (.5 + 1.6 * sqrt(clamp(k, 0., 1.))) * h * projectionMatrix[1][1] / max(.1, -mv.z)); }`,
        fragmentShader: `uniform vec3 color; uniform float op; varying float k; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .1, r) * (1. - k) * smoothstep(0., .08, k) * op; if (a < .004) discard; gl_FragColor = vec4(color, a); }` });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2; scene.add(pts);
      let s = p.seed * 9301 + 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280), c0 = new THREE.Color(p.color), q = new THREE.Quaternion(), o = new THREE.Vector3(), v = new THREE.Vector3(), size = new THREE.Vector2();
      let now = 0, i = 0, owed = 0, puffed = null, dirty = false;
      const emit = (obj, k, props) => {   // k: how hard (1 = driving, more = a landing)
        const w = rnd() < 0.5 ? -1 : 1; o.set(p.offset[0] * w, p.offset[1], p.offset[2] + (k > 1 ? rnd() * 3 : 0)).applyQuaternion(q).add(obj.position);
        v.set((rnd() - 0.5) * 2 * p.spread * k + (k > 1 ? w * 2 : 0) + props.side, p.up * (0.3 + 0.7 * rnd()) * (k > 1 ? 0.7 : 1), -p.back * (0.4 + 0.6 * rnd()) / k).applyQuaternion(q);
        pos.setXYZ(i, o.x, o.y, o.z); vel.setXYZ(i, v.x, v.y, v.z); inf.setXY(i, now - rnd() * 0.02, p.size * (0.5 + rnd() * 0.8) * (k > 1 ? 1.4 : 1)); i = (i + 1) % n; dirty = true;
      };
      const down = [];   // which feet are on the ground
      const stamp = ({ at, s: big }) => { for (let j = 0; j < p.steps; j++) {
        const a = rnd() * 6.283, r = (0.3 + 0.7 * rnd()) * p.spread * big; o.copy(at); o.x += Math.cos(a) * 0.06 * big; o.z += Math.sin(a) * 0.06 * big; o.y += p.offset[1] * big - 0.06 * big;
        v.set(0, 0, -p.back * rnd() * big).applyQuaternion(q); v.x += Math.cos(a) * r; v.z += Math.sin(a) * r; v.y += p.up * rnd() * big;
        pos.setXYZ(i, o.x, o.y, o.z); vel.setXYZ(i, v.x, v.y, v.z); inf.setXY(i, now - rnd() * 0.03, p.size * big * (0.5 + rnd() * 0.8)); i = (i + 1) % n; dirty = true; } };
      return { object: pts, reset() { inf.array.fill(0); inf.needsUpdate = true; owed = 0; puffed = null; },
        update(props, dt = 0) {
          const e = entities.get(p.target), obj = e?.inst?.object; now += dt; u.now.value = now; u.op.value = props.opacity; u.color.value.copy(c0).multiplyScalar(Math.max(0, props.light));
          if (!obj || !(dt > 0) || dt > 0.5) { puffed = props.puff; return; }
          pts.onBeforeRender = (r) => { r.getDrawingBufferSize(size); u.h.value = size.y / 2; };
          obj.getWorldQuaternion(q);
          if ((e.props.visible ?? 1) > 0.5 && props.visible > 0.5) {
            owed = Math.min(40, owed + Math.max(0, props.rate) * dt); while (owed >= 1) { owed--; emit(obj, 1, props); }
            if (p.steps > 0 && e.inst.soles) e.inst.soles().forEach((f, k) => { if (f.up < 0.018) { if (down[k] === false) stamp(f); down[k] = true; } else if (f.up > 0.028) down[k] = false; });
            if (puffed !== null && props.puff > puffed) for (let k = 0; k < p.puffCount; k++) emit(obj, 2.2, props);
          }
          puffed = props.puff; if (dirty) { pos.needsUpdate = vel.needsUpdate = inf.needsUpdate = true; dirty = false; }
        } };
    },
  };
}

/** `tracks`: two lines pressed into a terrain by whatever drives on it. */
export function tracksPrefab(P) {
  return {
    label: 'Tracks (tyre marks left on a terrain)', category: 'Effects',
    params: { target: P.entity(''), ground: P.entity('', 'terrain'), gauge: P.num(1.5, 0, 50, 0.05), width: P.num(0.28, 0.02, 10, 0.01), length: P.num(160, 4, 600, 1), step: P.num(0.7, 0.1, 10, 0.05), color: P.color('#6f6b66') },
    // gauge: distance between the two lines (m) · length: points kept, one every `step` m
    // press: how marked they are now (0 = nothing: in the air) · opacity: all of them
    props: { press: 1, opacity: 0.6 },
    create({ scene, entities }, p) {
      const N = p.length | 0, pos = new Float32Array(N * 12), col = new Float32Array(N * 16), idx = [], c = new THREE.Color(p.color);
      for (let i = 0; i < N * 4; i++) col.set([c.r, c.g, c.b, 0], i * 4);
      for (let i = 0; i < N - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(idx);
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
      const pts = [];   // newest first: [8 numbers: x, h, z… of the four edges], press
      const make = (o, ter, press) => { const yaw = Math.atan2(2 * (o.quaternion.w * o.quaternion.y + o.quaternion.x * o.quaternion.z), 1 - 2 * (o.quaternion.x ** 2 + o.quaternion.y ** 2)), cx = Math.cos(yaw), sz = -Math.sin(yaw), g = p.gauge / 2, w = p.width / 2, k = mesh.scale.y || 1;
        return { x: o.position.x, z: o.position.z, press, e: [-g - w, -g + w, g - w, g + w].map((d) => { const x = o.position.x + cx * d, z = o.position.z + sz * d, h = ter.heightAt(x, z); return [x, (Number.isFinite(h) ? h : o.position.y) / k + 0.09, z]; }) }; };
      return { object: mesh, reset() { pts.length = 0; },
        update(props) {
          const e = entities.get(p.target), o = e?.inst?.object, ter = entities.get(p.ground)?.inst; mat.opacity = props.opacity;
          if (!o || !ter?.heightAt || !((e.props.visible ?? 1) > 0.5)) { pts.length = 0; mesh.visible = false; return; }
          mesh.scale.y = ter.object.scale.y;
          const head = make(o, ter, Math.max(0, Math.min(1, props.press))), d = pts.length > 1 ? Math.hypot(pts[1].x - head.x, pts[1].z - head.z) : 0;
          if (d > 25) pts.length = 0;   // a jump in time
          if (!pts.length) pts.push(head, head); else { pts[0] = head; if (d > p.step) { pts.unshift(head); if (pts.length > N) pts.pop(); } }
          for (let i = 0; i < N; i++) { const q = pts[Math.min(i, pts.length - 1)], a = i < pts.length ? q.press * Math.min(1, (N - i) / (N * 0.5)) : 0;
            for (let k = 0; k < 4; k++) { pos.set(q.e[k], (i * 4 + k) * 3); col[(i * 4 + k) * 4 + 3] = a; } }
          geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
        } };
    },
  };
}
