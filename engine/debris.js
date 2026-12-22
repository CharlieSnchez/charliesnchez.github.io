// Ludo — "debris" prefab: things floating in the air (cars, traffic cones, crates, panels) that tumble slowly.
// Item i sits at
//   z = position.z + start + i · gap
//   x = position.x + side(i) · offset,   side(i) = fract(sin((i + 1) · 12.9898) · 43758.5453) < 0.5 ? -1 : 1   (same as street obstacles)
//   y = position.y + (fract(sin((i + 1) · 78.233) · 43758.5453) − 0.5) · ySpread
// so a sheet can use the same formulas to know where they are. Bit i of props.knocked sends item i flying away.

import * as THREE from 'three';

const hash = (i, k) => { const s = Math.sin((i + 1) * k) * 43758.5453; return s - Math.floor(s); };

function carGeometry() {   // a simple 70s car, unit length along z: body with narrower ends, dark glass under a slim roof, bumpers, lamps, tyres
  const taper = (g, fn) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); } g.computeVertexNormals(); return g; };
  const body = taper(new THREE.BoxGeometry(1.8, 0.52, 4.4, 1, 1, 6).translate(0, 0.6, 0), (x, y, z) => { const e = Math.abs(z) / 2.2; return [x * (1 - 0.1 * e * e) * (y > 0.6 ? 0.95 : 1), y > 0.6 ? y - 0.1 * e * e : y + 0.08 * e * e, z]; });
  const cab = taper(new THREE.BoxGeometry(1.6, 0.42, 2.3).translate(0, 1.05, -0.25), (x, y, z) => (y > 1.05 ? [x * 0.82, y, -0.3 + (z + 0.25) * 0.62] : [x, y, z]));
  const roof = new THREE.BoxGeometry(1.34, 0.06, 1.46).translate(0, 1.28, -0.3), parts = [body, cab, roof], kind = [0, 2, 0];
  for (const s of [-1, 1]) { parts.push(new THREE.BoxGeometry(1.66, 0.14, 0.12).translate(0, 0.45, s * 2.2)); kind.push(2); for (const x of [-0.58, 0.58]) { parts.push(new THREE.BoxGeometry(0.36, 0.14, 0.06).translate(x, 0.66, s * 2.2)); kind.push(1); } }
  for (const sx of [-0.84, 0.84]) for (const sz of [-1.4, 1.4]) { parts.push(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12).rotateZ(Math.PI / 2).translate(sx, 0.34, sz)); kind.push(2); }
  return merge(parts, kind);
}
function coneGeometry() { return merge([new THREE.ConeGeometry(0.35, 0.9, 12).translate(0, 0.55, 0), new THREE.BoxGeometry(0.75, 0.08, 0.75).translate(0, 0.04, 0), new THREE.CylinderGeometry(0.255, 0.3, 0.14, 12).translate(0, 0.5, 0)], [0, 0, 1]); }
function crateGeometry() { return merge([new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)], [0]); }
function panelGeometry() { return merge([new THREE.BoxGeometry(1.8, 1.1, 0.08).translate(0, 0.55, 0), new THREE.BoxGeometry(0.06, 0.06, 0.06)], [0, 1]); }

/** Merge geometries, writing a "part" index into the colour channel (part 0 = main colour, 1 = second colour, 2 = dark). */
function merge(geos, parts) {
  const pos = [], nor = [], col = [];
  geos.forEach((g, gi) => {
    const n = g.toNonIndexed(); const p = n.attributes.position, q = n.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(q.getX(i), q.getY(i), q.getZ(i)); col.push(parts[gi], 0, 0); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(col.filter((_, i) => i % 3 === 0), 1));
  return g;
}

export function debrisPrefab(P) {
  return {
    label: 'Debris (floating cars, cones, crates, panels that tumble)', category: 'Props',
    params: {
      position: P.vec3([0, 10, 0]), count: P.num(8, 1, 60, 1), start: P.num(40, -1000, 5000, 0.5), gap: P.num(25, 0.5, 500, 0.5), offset: P.num(2, 0, 50, 0.05), ySpread: P.num(1.5, 0, 50, 0.1),
      kinds: P.text('car,cone,crate,cone,car,panel'), colors: P.text('#e9e4da,#d8261e,#f2a01e,#5f8fb8,#c9c6c0'), size: P.num(1, 0.1, 10, 0.05),
      spread: P.num(0, 0, 200, 0.5), tumble: P.num(0.25, 0, 3, 0.01), wobble: P.num(0.4, 0, 5, 0.05), upright: P.bool(false), seed: P.num(1, 0, 999, 1),
    },
    // kinds: the cycle of shapes (car, cone, crate, panel) · colors: main colours, cycled (cones are always orange-red with a white band)
    // spread: up to this many metres further out, each item its own (0 = all in the two lines of `offset`): scenery around the way, not obstacles
    // upright: no tumbling or bobbing, every item faces +z (e.g. traffic on a road; move it with z = speed · t)
    // tumble: turns per second (each item its own axis) · wobble: how far they bob (m) · the formulas for where item i sits are at the top of engine/debris.js
    // knocked: bit i set = item i is hit: the last one hit flies off spinning (kickTime = seconds since that hit), earlier ones are gone · x/y/z offset
    props: { knocked: 0, kickTime: 0, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const N = Math.max(1, p.count | 0), base = new THREE.Vector3(...p.position), group = new THREE.Group(); scene.add(group);
      const GEO = { car: carGeometry, cone: coneGeometry, crate: crateGeometry, panel: panelGeometry };
      const kinds = String(p.kinds || 'crate').split(',').map((s) => s.trim()).filter((s) => GEO[s]); if (!kinds.length) kinds.push('crate');
      const colors = String(p.colors || '#ffffff').split(',').map((s) => new THREE.Color(s.trim() || '#ffffff'));
      const meshes = {};
      const items = Array.from({ length: N }, (_, i) => {
        const kind = kinds[i % kinds.length];
        if (!meshes[kind]) {
          const mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 });
          mat.onBeforeCompile = (sh) => {   // part 0 = instance colour, 1 = white band / second colour, 2 = dark (tyres)
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part;');
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vPart > 1.5) diffuseColor.rgb = vec3(0.04); else if (vPart > 0.5) diffuseColor.rgb = vec3(0.92);');
          };
          meshes[kind] = { geo: GEO[kind](), mat, list: [] };
        }
        const m = meshes[kind], k = m.list.length; m.list.push(i);
        const c = kind === 'cone' ? new THREE.Color('#ff4a1a') : colors[i % colors.length];
        const axis = new THREE.Vector3(hash(i, 3.1) - 0.5, hash(i, 5.7) - 0.5, hash(i, 9.3) - 0.5).normalize();
        return { kind, k, c, axis, phase: hash(i, 2.3) * 6.28,
          home: new THREE.Vector3((hash(i, 12.9898) < 0.5 ? -1 : 1) * (p.offset + hash(i, 41.17) * p.spread), (hash(i, 78.233) - 0.5) * p.ySpread, p.start + i * p.gap) };
      });
      for (const m of Object.values(meshes)) {
        m.inst = new THREE.InstancedMesh(m.geo, m.mat, m.list.length); m.inst.castShadow = true; m.inst.frustumCulled = false; group.add(m.inst);
        m.list.forEach((i, k) => m.inst.setColorAt(k, items[i].c));
      }
      const q = new THREE.Quaternion(), mtx = new THREE.Matrix4(), v = new THREE.Vector3(), sc = new THREE.Vector3(p.size, p.size, p.size), zero = new THREE.Vector3(0, 0, 0);
      const inst = {
        object: group,
        update(props, dt, t) {
          group.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
          const mask = Math.max(0, Math.floor(props.knocked || 0)), kt = Math.max(0, props.kickTime || 0);
          items.forEach((it, i) => {
            const hit = Math.floor(mask / 2 ** i) % 2 === 1;
            const spin = (t || 0) * p.tumble * Math.PI * 2 * (hit ? 4 : 1) + it.phase;
            if (p.upright && !hit) q.identity(); else q.setFromAxisAngle(it.axis, spin);
            v.copy(it.home); if (!p.upright) v.y += Math.sin((t || 0) * 0.9 + it.phase) * p.wobble;
            const latest = mask > 0 && i === Math.floor(Math.log2(mask));   // items are met in order: the highest bit is the last hit
            if (hit) { v.x += Math.sign(it.home.x || 1) * kt * 9; v.y += kt * 6; v.z += kt * 14; }
            mtx.compose(v, q, hit && (!latest || kt > 2.5) ? zero : sc); meshes[it.kind].inst.setMatrixAt(it.k, mtx);
          });
          for (const m of Object.values(meshes)) { m.inst.instanceMatrix.needsUpdate = true; if (m.inst.instanceColor) m.inst.instanceColor.needsUpdate = true; }
        },
        anchor: () => group.position.clone(),
        dispose() { for (const m of Object.values(meshes)) { m.geo.dispose(); m.mat.dispose(); } },
      };
      inst.step = inst.update;
      return inst;
    },
  };
}
