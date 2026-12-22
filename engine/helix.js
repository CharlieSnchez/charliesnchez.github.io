// Ludo — a spiral car-park ramp: a paved lane climbing round a drum, between concrete parapets, with pillars and the turns above as its ceiling.
// Also the paving texture that `primitive` uses.

import * as THREE from 'three';

const PAVING = {};
/** Greyscale paving, multiplied by the colour: 4 × 4 tiles of rings pressed in concrete, or plain slabs. Drawn once per kind, shared. */
export function pavingTexture(kind) {
  if (PAVING[kind]) return PAVING[kind];
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280), T = 128;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = 205 + r() * 50; x.fillStyle = `rgb(${v},${v * 0.985},${v * 0.96})`; x.fillRect(i * T, j * T, T, T); x.strokeStyle = 'rgba(60,56,52,0.55)'; x.lineWidth = 3; x.strokeRect(i * T, j * T, T, T);
    if (kind === 'rings') { x.strokeStyle = 'rgba(80,76,72,0.5)'; x.lineWidth = 12; x.beginPath(); x.arc((i + 0.5) * T, (j + 0.5) * T, T * 0.3, 0, 7); x.stroke(); }
  }
  for (let k = 0; k < 40; k++) { const a = r() * 512, b = r() * 512, q = 20 + r() * 70, g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, 'rgba(50,46,42,0.16)'); g.addColorStop(1, 'rgba(50,46,42,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (PAVING[kind] = t);
}
const TAU = Math.PI * 2;

export function helixRampPrefab(P) {
  return {
    label: 'Spiral ramp (car park: paved lane, parapets, pillars)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), radius: P.num(13, 2, 300, 0.1), width: P.num(7, 1, 60, 0.1), climb: P.num(5, 0, 60, 0.1), from: P.num(-0.6, -20, 20, 0.05), to: P.num(1.5, -20, 20, 0.05), wall: P.num(1.1, 0, 10, 0.05), thick: P.num(0.35, 0.02, 5, 0.01), slab: P.num(0.5, 0.02, 5, 0.01),
      pillars: P.num(10, 0, 60, 1), pillar: P.num(0.9, 0.05, 10, 0.05), beams: P.bool(true), pattern: P.select('rings', ['none', 'rings', 'grid']), patternSize: P.num(0.42, 0.05, 50, 0.01), floorColor: P.color('#746e64'), wallColor: P.color('#a39b90'), pillarColor: P.color('#8f8a84'), glowColor: P.color('#ff8a3a'), glowReach: P.num(6, 0.1, 100, 0.1) },
    // radius: of the middle of the lane · climb: metres up per turn · from / to: where it starts and ends, in turns (0 = on +x, growing towards +z; its height there is position.y)
    // A point of the lane at a radians: x = radius · cos(a), y = climb · a / 2π, z = radius · sin(a); heading of a car going up = −a / 2π turns
    // glow 0..1: warm light on the floor and walls round the point glowAt (radians), glowSide metres outwards from the middle of the lane — it is painted, not a real light
    props: { glow: 0, glowAt: 0, glowSide: 0 },
    create({ scene }, p) {
      const group = new THREE.Group(); group.position.set(...p.position); scene.add(group);
      const A0 = p.from * TAU, A1 = p.to * TAU, N = Math.max(8, Math.ceil((A1 - A0) / 0.07)), ri = p.radius - p.width / 2, ro = p.radius + p.width / 2, y = (a) => (p.climb * a) / TAU, at = (a, r, h) => new THREE.Vector3(r * Math.cos(a), y(a) + h, r * Math.sin(a));
      const make = () => { const pos = [], nor = [], uv = [], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(); return {
        quad(a, b, c, d, dir, t = [0, 0, 1, 1]) {   // turned so that it faces dir
          e1.subVectors(b, a); e2.subVectors(d, a); n.crossVectors(e1, e2); const flip = n.dot(dir) < 0, V = flip ? [a, d, c, a, c, b] : [a, b, c, a, c, d], U = [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]], I = flip ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3];
          n.normalize().multiplyScalar(flip ? -1 : 1); V.forEach((v, k) => { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(...U[I[k]]); }); },
        geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; } }; };
      const floor = make(), wall = make(), up = new THREE.Vector3(0, 1, 0), dn = new THREE.Vector3(0, -1, 0), out = new THREE.Vector3(), q = 1 / (4 * p.patternSize);
      for (let i = 0; i < N; i++) {
        const a = A0 + ((A1 - A0) * i) / N, b = A0 + ((A1 - A0) * (i + 1)) / N, m = (a + b) / 2, inn = new THREE.Vector3(-Math.cos(m), 0, -Math.sin(m)); out.copy(inn).negate();
        floor.quad(at(a, ri, 0), at(a, ro, 0), at(b, ro, 0), at(b, ri, 0), up, [ri * q, a * p.radius * q, ro * q, b * p.radius * q]);
        wall.quad(at(a, ri - p.thick, -p.slab), at(a, ro + p.thick, -p.slab), at(b, ro + p.thick, -p.slab), at(b, ri - p.thick, -p.slab), dn);
        for (const [r0, r1] of [[ri - p.thick, ri], [ro, ro + p.thick]]) { wall.quad(at(a, r0, -p.slab), at(a, r0, p.wall), at(b, r0, p.wall), at(b, r0, -p.slab), inn); wall.quad(at(a, r1, -p.slab), at(a, r1, p.wall), at(b, r1, p.wall), at(b, r1, -p.slab), out); wall.quad(at(a, r0, p.wall), at(a, r1, p.wall), at(b, r1, p.wall), at(b, r0, p.wall), up); }
      }
      const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, ...o }); m.userData.wear = true; m.userData.noRim = true; return m; }, gF = floor.geometry(), gW = wall.geometry();
      const add = (g, m) => { const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; group.add(me); return me; };
      add(gF, std({ color: p.floorColor, map: p.pattern === 'none' ? null : pavingTexture(p.pattern) })); add(gW, std({ color: p.wallColor }));
      if (p.pillars > 0) {
        const lo = y(A0) - 3, hi = y(A1) + 3, H = hi - lo, n = p.pillars, m4 = new THREE.Matrix4(), mP = std({ color: p.pillarColor }), cyl = new THREE.InstancedMesh(new THREE.CylinderGeometry(p.pillar / 2, p.pillar / 2, H, 18), mP, n * 2); cyl.castShadow = cyl.receiveShadow = true;
        for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU; [ro + p.thick + p.pillar * 0.55, ri - p.thick - p.pillar * 0.55].forEach((r, j) => cyl.setMatrixAt(k * 2 + j, m4.makeTranslation(r * Math.cos(a), (lo + hi) / 2, r * Math.sin(a)))); }
        cyl.computeBoundingSphere(); group.add(cyl);
        if (p.beams) { const list = []; for (let k = Math.ceil((p.from * n) - 0.5); (k + 0.5) / n < p.to; k++) list.push(((k + 0.5) / n) * TAU);
          const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(p.width + p.pillar * 2, p.slab * 0.9, p.pillar * 0.5), mP, list.length), e = new THREE.Euler(), qt = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); bm.castShadow = bm.receiveShadow = true; list.forEach((a, i) => bm.setMatrixAt(i, m4.compose(at(a, p.radius, -p.slab * 1.4), qt.setFromEuler(e.set(0, -a, 0)), one))); bm.computeBoundingSphere(); group.add(bm); }
      }
      const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { col: { value: new THREE.Color(p.glowColor) }, at: { value: new THREE.Vector3() }, k: { value: 0 }, reach: { value: p.glowReach } },
        vertexShader: 'varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 col, at; uniform float k, reach; varying vec3 vP, vN; void main() { vec3 l = at - vP; float d = length(l) / reach, f = k * exp(-d * d * 2.2) * (0.35 + 0.65 * max(0.0, dot(normalize(l), vN))); f *= smoothstep(-0.6, 0.0, vN.y); if (f < 0.004) discard; gl_FragColor = vec4(col * f, 1.0); }' });   // not on the ceiling
      const glows = [gF, gW].map((g) => { const me = new THREE.Mesh(g, gm); me.renderOrder = 1; me.visible = false; group.add(me); return me; });
      return { object: group, anchor: () => group.position.clone(), heightAt: () => NaN, update(props) { const k = Math.max(0, props.glow); glows.forEach((g) => (g.visible = k > 0.001)); gm.uniforms.k.value = k; gm.uniforms.at.value.copy(at(props.glowAt, p.radius + props.glowSide, 0.8)); } };
    },
  };
}
