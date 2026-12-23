// Ludo — Bodies: what turns a smooth mannequin into a figure worth a close-up.
//
//  refineBody    the model's skin, cut finer along its own curves (no more facets on the outline) and with its anatomy worked in:
//                collarbones, shoulder blades, the furrow of the spine, belly, knees, calves… placed from the skeleton, so any Mixamo body gets them
//  bodySurface   what the body is made of, drawn in its rest pose (it sticks to the skin as it moves): skin | stone | metal | marble
//  Hands         fingers that close, each a little differently, and never quite still (animation clips usually come without fingers)

import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const cache = new WeakMap();   // geometry → { key: refined copy } — shared by every character that wears the model

/** Each triangle in four; new points are pulled onto the curve the normals describe (Phong tessellation), so outlines turn round. */
function subdivide(g) {
  const P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, ix = g.index ? g.index.array : null;
  const nTri = (ix ? ix.length : P.count) / 3, id = (k) => (ix ? ix[k] : k);
  const pos = Array.from(P.array), nor = [], si = [], sw = [], out = [], mids = new Map();
  for (let i = 0; i < P.count; i++) { nor.push(N.getX(i), N.getY(i), N.getZ(i)); for (let c = 0; c < 4; c++) { si.push(SI.getComponent(i, c)); sw.push(SW.getComponent(i, c)); } }
  const a = V(), b = V(), na = V(), nb = V(), m = V(), q = V(), n = V();
  const mid = (i, j) => {
    const key = i < j ? i * 1e6 + j : j * 1e6 + i, was = mids.get(key); if (was !== undefined) return was;
    a.fromArray(pos, i * 3); b.fromArray(pos, j * 3); na.fromArray(nor, i * 3); nb.fromArray(nor, j * 3); m.copy(a).add(b).multiplyScalar(0.5);
    q.set(0, 0, 0).addScaledVector(na, -q.copy(m).sub(a).dot(na)); const da = q.clone(); const kb = m.clone().sub(b).dot(nb);
    m.addScaledVector(da, 0.375).addScaledVector(nb, -kb * 0.375);   // half of each side's pull, × 0.75
    n.copy(na).add(nb).normalize(); const w = new Map();
    for (const v of [i, j]) for (let c = 0; c < 4; c++) { const k = si[v * 4 + c], x = sw[v * 4 + c] / 2; if (x > 0) w.set(k, (w.get(k) || 0) + x); }
    const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0) || 1, k = pos.length / 3;
    pos.push(m.x, m.y, m.z); nor.push(n.x, n.y, n.z); for (let c = 0; c < 4; c++) { si.push(top[c]?.[0] || 0); sw.push((top[c]?.[1] || 0) / sum); }
    mids.set(key, k); return k;
  };
  for (let t = 0; t < nTri; t++) { const i = id(t * 3), j = id(t * 3 + 1), k = id(t * 3 + 2), x = mid(i, j), y = mid(j, k), z = mid(k, i); out.push(i, x, z, x, j, y, z, y, k, x, y, z); }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  r.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); r.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); r.setIndex(out); return r;
}

/** Normals from the faces, joined where two vertices sit on the same point (no seam where the model was split). */
function smoothNormals(g) {
  const p = g.attributes.position, ix = g.index.array, acc = new Float32Array(p.count * 3), a = V(), b = V(), c = V(), box = new THREE.Box3().setFromBufferAttribute(p), u = 2e4 / box.getSize(V()).length();
  for (let t = 0; t < ix.length; t += 3) {
    a.fromBufferAttribute(p, ix[t]); b.fromBufferAttribute(p, ix[t + 1]).sub(a); c.fromBufferAttribute(p, ix[t + 2]).sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) { const i = ix[t + k] * 3; acc[i] += b.x; acc[i + 1] += b.y; acc[i + 2] += b.z; }
  }
  const at = new Map(), who = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * u)},${Math.round(p.getY(i) * u)},${Math.round(p.getZ(i) * u)}`; let j = at.get(k); if (j === undefined) at.set(k, j = i); who[i] = j; if (j !== i) for (let c2 = 0; c2 < 3; c2++) acc[j * 3 + c2] += acc[i * 3 + c2]; }
  const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { a.fromArray(acc, who[i] * 3).normalize(); n.setXYZ(i, a.x, a.y, a.z); } n.needsUpdate = true;
}

/** Anatomy: ridges (+) and furrows (−) along lines laid out from the joints. In metres on a 1.75 m body. */
function anatomy(g, skel, amount) {
  const J = (name) => { const i = skel.bones.findIndex((b) => b.name.replace(/[^A-Za-z0-9]/g, '').endsWith(name)); return i < 0 ? null : V().setFromMatrixPosition(skel.boneInverses[i].clone().invert()); };
  const need = ['Hips', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'LeftHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot'].map(J); if (need.some((x) => !x)) return;
  const [hips, neck, head] = need, up = head.clone().sub(hips).normalize(), left = need[3].clone().sub(need[4]).normalize(), fwd = left.clone().cross(up).normalize(); up.copy(fwd).cross(left).normalize();
  const box = new THREE.Box3().setFromBufferAttribute(g.attributes.position), sz = box.getSize(V()), m = Math.max(Math.abs(sz.dot(up)), 1e-6) / 1.75;   // model units per metre
  const at = (o, l, u, f) => o.clone().addScaledVector(left, l * m).addScaledVector(up, u * m).addScaledVector(fwd, f * m), F = [];
  const dir = (l, u, f) => V().addScaledVector(left, l).addScaledVector(up, u).addScaledVector(fwd, f).normalize();
  const line = (a, b, r, h, d) => F.push({ a, ab: b.clone().sub(a), r: r * m, h: h * m * amount, d });
  const front = dir(0, 0, 1), back = dir(0, 0, -1), notch = at(neck, 0, -0.035, 0.05), xiph = at(neck, 0, -0.225, 0.09), navel = at(hips, 0, 0.075, 0.1);
  line(notch, notch.clone(), 0.016, -0.007, front); line(at(notch, 0, -0.02, 0), xiph, 0.014, -0.005, front); line(xiph, navel, 0.013, -0.004, front);
  for (const y of [0.33, 0.62]) { const c = xiph.clone().lerp(navel, y); line(at(c, -0.05, 0, 0), at(c, 0.05, 0, 0), 0.01, -0.0022, front); }
  line(at(neck, 0, -0.02, -0.05), at(hips, 0, 0.02, -0.1), 0.017, -0.008, back);
  for (const s of [1, -1]) {
    const S = s > 0 ? 'Left' : 'Right', sh = J(S + 'Arm'), el = J(S + 'ForeArm'), ha = J(S + 'Hand'), th = J(S + 'UpLeg'), kn = J(S + 'Leg'), an = J(S + 'Foot'), out = dir(s, 0, 0), inn = dir(-s, 0, 0);
    line(at(notch, s * 0.018, 0.002, 0.01), at(sh, -s * 0.01, 0.035, 0.02), 0.011, 0.0055, dir(0, 0.5, 1)); line(at(notch, s * 0.04, 0.024, -0.01), at(sh, -s * 0.05, 0.05, 0), 0.014, -0.006, dir(0, 0.8, 0.7));   // collarbone and the hollow over it
    line(at(head, s * 0.06, 0.0, -0.01), at(notch, s * 0.012, 0, 0), 0.011, 0.005, dir(s * 0.6, 0, 1));                                          // neck
    line(at(xiph, s * 0.01, -0.005, 0), at(xiph, s * 0.12, -0.09, -0.04), 0.015, 0.0038, front);                                               // rib arch
    line(at(xiph, s * 0.062, -0.05, 0), at(hips, s * 0.055, 0.02, 0.09), 0.014, -0.0035, front);                                              // side of the belly
    line(at(hips, s * 0.135, 0.075, 0.05), at(hips, s * 0.03, -0.075, 0.1), 0.014, -0.0045, front);                                             // groin
    line(at(hips, s * 0.13, 0.095, 0.05), at(hips, s * 0.145, 0.085, 0), 0.016, 0.0045, dir(s, 0, 0.6));                                        // hip bone
    line(at(neck, s * 0.065, -0.05, -0.1), at(neck, s * 0.075, -0.18, -0.11), 0.02, 0.0065, back); line(at(neck, s * 0.075, -0.05, -0.1), at(sh, -s * 0.02, 0.0, -0.05), 0.016, 0.0045, back);   // shoulder blade
    line(at(neck, s * 0.05, -0.24, -0.08), at(hips, s * 0.035, 0.05, -0.1), 0.02, 0.005, back); line(at(hips, s * 0.045, 0.055, -0.1), at(hips, s * 0.045, 0.055, -0.1), 0.014, -0.004, back);
    const on = (a, b, u) => a.clone().lerp(b, u);
    line(on(sh, el, 0.38), on(sh, el, 0.72), 0.026, 0.0055, front); line(on(sh, el, 0.3), on(sh, el, 0.65), 0.028, 0.0055, back); line(on(sh, el, 0.34), on(sh, el, 0.44), 0.013, -0.005, out);      // biceps, triceps, end of the deltoid
    line(at(el, 0, 0, -0.03), at(el, 0, 0, -0.03), 0.016, 0.006, back); line(on(el, ha, 0.08), on(el, ha, 0.42), 0.02, 0.005, dir(s * 0.6, 0.6, 0.5));                                                          // elbow, forearm
    line(on(th, kn, 0.1).add(dir(s, 0, 0).multiplyScalar(0.05 * m)), on(th, kn, 0.86).add(dir(-s, 0, 0).multiplyScalar(0.035 * m)), 0.014, -0.004, front);                                                       // sartorius
    line(at(on(th, kn, 0.8), -s * 0.035, 0, 0.035), at(on(th, kn, 0.9), -s * 0.035, 0, 0.035), 0.022, 0.0075, dir(-s * 0.6, 0, 1)); line(at(on(th, kn, 0.45), s * 0.05, 0, 0.03), at(on(th, kn, 0.82), s * 0.04, 0, 0.03), 0.024, 0.005, dir(s, 0, 0.7));
    line(at(kn, 0, 0.012, 0.045), at(kn, 0, -0.008, 0.045), 0.02, 0.0065, front); for (const q of [-1, 1]) line(at(kn, q * 0.034, 0.02, 0.03), at(kn, q * 0.03, -0.025, 0.03), 0.012, -0.0045, front);          // kneecap
    line(on(th, kn, 0.45), on(th, kn, 0.95), 0.014, -0.0045, back); line(at(kn, 0, -0.035, 0.04), on(kn, an, 0.7), 0.01, 0.003, front);                                                                          // hamstrings, shin
    line(at(on(kn, an, 0.16), -s * 0.022, 0, -0.03), at(on(kn, an, 0.44), -s * 0.02, 0, -0.03), 0.026, 0.0085, back); line(at(on(kn, an, 0.14), s * 0.025, 0, -0.03), at(on(kn, an, 0.36), s * 0.024, 0, -0.03), 0.024, 0.0065, back);
    line(at(an, s * 0.03, 0.005, -0.005), at(an, s * 0.03, 0.005, -0.005), 0.014, 0.006, out); line(at(an, -s * 0.03, 0.012, 0), at(an, -s * 0.03, 0.012, 0), 0.014, 0.0055, inn);                                // ankles
    for (const q of [-1, 1]) line(at(an, q * 0.018, 0.02, -0.03), at(on(kn, an, 0.82), q * 0.018, 0, -0.03), 0.011, -0.004, back);                                                                                 // Achilles
  }
  const p = g.attributes.position, n = g.attributes.normal, v = V(), nn = V(), q = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); let d = 0;
    for (const f of F) {
      const k = nn.dot(f.d); if (k <= 0.05) continue;
      q.copy(v).sub(f.a); const L = f.ab.lengthSq(), u = L > 0 ? Math.min(1, Math.max(0, q.dot(f.ab) / L)) : 0; q.addScaledVector(f.ab, -u);
      q.addScaledVector(f.d, -q.dot(f.d) * 0.75);   // the lines run near the bones or near the skin: depth counts for little
      const x = q.lengthSq() / (f.r * f.r); if (x < 6) d += f.h * Math.exp(-x) * Math.min(1, k * 1.8) * (L > 0 ? 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.8 + 0.1))) : 1);
    }
    if (d) p.setXYZ(i, v.x + nn.x * d, v.y + nn.y * d, v.z + nn.z * d);
  }
}

/** The body mesh's geometry, refined (levels: 0–2, × 4 triangles each) and with anatomy (0..). Made once per model and setting. */
export function refineBody(mesh, { levels = 0, detail = 0 } = {}) {
  if (!(levels > 0) && !(detail > 0)) return;
  const src = mesh.geometry, key = `${levels}|${detail}`; let c = cache.get(src); if (!c) cache.set(src, c = {});
  if (!c[key]) { let g = src; for (let i = 0; i < Math.min(2, levels | 0); i++) g = subdivide(g); if (g === src) g = src.clone(); if (detail > 0) anatomy(g, mesh.skeleton, detail); smoothNormals(g); g.userData = { ...src.userData }; c[key] = g; }
  mesh.geometry = c[key];
}

export const NOISE = `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float f3(vec3 p){ return 0.5*n3(p) + 0.27*n3(p*2.1+3.1) + 0.15*n3(p*4.3+7.7) + 0.08*n3(p*8.9+1.3); }`;
// each: h = relief (m, tiny), then what it does to colour (diffuseColor), roughness (rgh) and metal (mtl); R = rest position in metres, fine = 0 far … 1 near
const KINDS = {
  skin: { h: 'f3(R*230.0) * 0.00022 * fine + f3(R*30.0) * 0.0004', c: 'float t = f3(R*9.0); diffuseColor.rgb *= mix(vec3(0.86,0.80,0.80), vec3(1.10,1.07,1.05), smoothstep(0.3,0.72,t)); rgh = clamp(rgh + (n3(R*55.0)-0.5)*0.16 - 0.1, 0.05, 1.0);' },
  stone: { h: '(f3(R*26.0) + 0.5*f3(R*90.0)*fine) * 0.006 - crack(R) * 0.007', c: 'float t = f3(R*7.0), k = crack(R); diffuseColor.rgb *= mix(0.74, 1.08, smoothstep(0.25,0.75,t)) * (1.0 - 0.75*k); rgh = clamp(rgh + (t-0.36)*0.7 + 0.5*k, 0.14, 1.0); mtl *= 1.0 - 0.3*smoothstep(0.4,0.7,t);' },
  metal: { h: 'f3(R*14.0) * 0.0035 + n3(R*160.0) * 0.0003 * fine', c: 'float t = f3(R*12.0); rgh = clamp(rgh * mix(0.55, 1.75, smoothstep(0.35,0.7,t)), 0.06, 1.0); diffuseColor.rgb *= mix(0.8, 1.1, t);' },
  marble: { h: 'f3(R*40.0) * 0.0012 * fine', c: 'float v = 1.0 - abs(2.0*f3(R*5.0 + 1.6*f3(R*3.0)) - 1.0); v = pow(v, 14.0); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42,0.44,0.5), 0.75*v); rgh = clamp(rgh + 0.15*v, 0.05, 1.0);' },
};
export const SURFACES = ['plain', ...Object.keys(KINDS)];

/** Adds a surface to a shader being compiled. `unit`: model units per metre is worked out from the rest pose (the shader gets metres). */
export function bodySurface(sh, kind, amount = 1, unit = 1) {
  const K = KINDS[kind]; if (!K) return;
  sh.uniforms.sfAmt = { value: amount }; sh.uniforms.sfUnit = unit.isUnit ? unit : { value: unit };
  sh.vertexShader = 'varying vec3 vRest; uniform float sfUnit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position * sfUnit;');
  sh.fragmentShader = `varying vec3 vRest; uniform float sfAmt;\n${NOISE}
  float crack(vec3 p){ float a = abs(n3(p*5.0 + 1.5*n3(p*11.0)) - 0.5); return (1.0 - smoothstep(0.004, 0.022, a)) * smoothstep(0.42, 0.6, n3(p*3.1+9.0)); }
  float sfH(vec3 R, float fine){ return ${K.h}; }\n` + sh.fragmentShader
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      vec3 R = vRest; { vec3 was = diffuseColor.rgb; float rgh = roughnessFactor, mtl = metalnessFactor; ${K.c}
        diffuseColor.rgb = mix(was, diffuseColor.rgb, sfAmt); roughnessFactor = mix(roughnessFactor, rgh, sfAmt); metalnessFactor = mix(metalnessFactor, mtl, sfAmt); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float px = length(fwidth(vRest)), fine = 1.0 - smoothstep(0.0015, 0.007, px), on = 1.0 - smoothstep(0.012, 0.05, px);
        if (on > 0.0) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float s = length(sx) / max(1e-6, length(dFdx(vRest))), h0 = sfH(vRest, fine);
          float dx = (sfH(vRest + dFdx(vRest), fine) - h0) * s, dy = (sfH(vRest + dFdy(vRest), fine) - h0) * s;
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g2 = sign(det) * (dx * r1 + dy * r2);
          normal = normalize(mix(normal, normalize(abs(det) * normal - g2), sfAmt * on)); } }`);
}

const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'];
/** Fingers: curl 0 = as modelled (straight) … 1 = a fist. Reads the rest pose once; works on any Mixamo hand. */
export class Hands {
  constructor(model, seed = 0) {
    this.seed = seed; this.sides = []; const B = {}; model.traverse((n) => { if (n.isBone) B[n.name.replace(/[^A-Za-z0-9]/g, '').replace(/^mixamorig\d*/, '')] = n; });
    model.updateMatrixWorld(true); const W = (n) => n.getWorldPosition(V());
    for (const S of ['Left', 'Right']) {
      const h = B[S + 'Hand'], i1 = B[S + 'HandIndex1'], p1 = B[S + 'HandPinky1'], m1 = B[S + 'HandMiddle1']; if (!h || !i1 || !m1) { this.sides.push(null); continue; }
      const along = W(m1).sub(W(h)).normalize(), across = W(p1 || B[S + 'HandRing1']).sub(W(i1)).normalize(); let palm = along.clone().cross(across).normalize(); if (palm.y > 0) palm.negate();   // rest: palms face the floor
      const list = [];
      const add = (b, axis, k, f, j) => { const q = b.getWorldQuaternion(new THREE.Quaternion()).invert(); list.push({ b, rest: b.quaternion.clone(), axis: axis.clone().applyQuaternion(q).normalize(), k, f, j }); };
      FINGERS.forEach((n, f) => { for (let j = 1; j <= 3; j++) { const b = B[`${S}Hand${n}${j}`], c = B[`${S}Hand${n}${j + 1}`]; if (!b) continue; const d = (c ? W(c).sub(W(b)) : along.clone()).normalize(); add(b, d.cross(palm).normalize(), [0, 1.15, 1.5, 0.95][j] * (0.86 + f * 0.09), f, j); } });
      for (let j = 1; j <= 3; j++) { const b = B[`${S}HandThumb${j}`]; if (b) add(b, along, (S === 'Left' ? 1 : -1) * [0, 0.35, 0.45, 0.6][j] * Math.sign(across.clone().cross(along).dot(palm) || 1) * (S === 'Left' ? 1 : -1), 4, j); }
      this.sides.push(list);
    }
    this._q = new THREE.Quaternion();
  }
  apply(l, r, t = 0, alive = 0) {
    [l, r].forEach((c, s) => { for (const e of this.sides[s] || []) { const w = c > 0 || alive > 0 ? alive * 0.09 * Math.sin(t * (0.9 + 0.17 * e.f) + this.seed + e.f * 1.3 + s * 2.1) : 0; e.b.quaternion.copy(e.rest).multiply(this._q.setFromAxisAngle(e.axis, e.k * Math.max(-0.1, c + w))); } });
  }
}
