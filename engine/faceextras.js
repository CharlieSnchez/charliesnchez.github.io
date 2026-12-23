// Ludo — what an avatar's face can wear without touching its textures: a drawn beard (moustache, goatee) and an iris of rainbow rings.
// Each is a second skin over the model's own mesh (same bones, same expressions), painted from the face's shape at rest: it moves with the mouth and the eyes.

import * as THREE from 'three';

function overlay(mesh, uniforms, body) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position;');
    sh.fragmentShader = `varying vec3 vRest; ${Object.keys(uniforms).map((k) => `uniform ${uniforms[k].value.isVector4 ? 'vec4' : uniforms[k].value.isColor ? 'vec3' : 'float'} ${k};`).join(' ')}
float fh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + 1.), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${body}\n  if (diffuseColor.a < 0.01) discard;`);
  };
  mat.customProgramCacheKey = () => 'face-' + body.length;
  const o = new THREE.SkinnedMesh(mesh.geometry, mat); o.bind(mesh.skeleton, mesh.bindMatrix); o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.userData.wear = o.userData.faceExtra = true; o.renderOrder = (mesh.renderOrder || 0) + 1;
  o.morphTargetInfluences = mesh.morphTargetInfluences; o.morphTargetDictionary = mesh.morphTargetDictionary;   // the very same array: the same expression, always
  o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale); mesh.parent.add(o);
  return o;
}

/** The rest-pose bounds of the vertices a mesh really draws (side: only x < 0 or x > 0). */
function bounds(mesh, side = 0) {
  const p = mesh.geometry.attributes.position, idx = mesh.geometry.index, b = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0, n = idx ? idx.count : p.count; i < n; i++) { v.fromBufferAttribute(p, idx ? idx.getX(i) : i); if (!side || v.x * side > 0) b.expandByPoint(v); }
  return b;
}
const named = (root, re) => { let f = null; root.traverse((o) => { if (!f && o.isSkinnedMesh && !o.userData.wear && re.test([].concat(o.material)[0].name || '') && o.morphTargetInfluences?.length) f = o; }); return f; };

/** kind: moustache | goatee (both) · fit: [across, up (m), size] */
export function drawBeard(root, kind, color, fit = [0, 0, 1]) {
  const face = named(root, /Face.*SKIN/), mouth = named(root, /FaceMouth/); if (!face || !mouth || kind === 'none') return null;
  const b = bounds(mouth), w = (b.max.x - b.min.x) / 2 * (fit[2] || 1);
  return overlay(face, { bAt: { value: new THREE.Vector4((b.min.x + b.max.x) / 2 + fit[0], b.max.y + fit[1], w, kind === 'goatee' ? 1 : 0) }, bCol: { value: new THREE.Color(color) } }, `
  { vec2 q = (vRest.xy - bAt.xy) / bAt.z; float ax = abs(q.x);   // q: from the middle of the mouth's upper edge, in half mouths
    float hair = fn(vec2(q.x * 34. + q.y * 9. * sign(q.x), q.y * 9.)) - 0.5;
    float top = 0.12 + 0.1 * ax - 0.36 * ax * ax, th = 0.1 * smoothstep(1.34, 0.75, ax) * smoothstep(-0.02, 0.2, ax);
    float a = smoothstep(0.05, -0.05, abs(q.y - top) - th + 0.09 * hair) * step(ax, 1.34);
    vec2 g = (q - vec2(0., -1.34)) / vec2(0.46, 0.34); float gd = length(g) + 0.35 * hair + 0.25 * g.y * abs(g.x);
    a = max(a, bAt.w * smoothstep(1.08, 0.86, gd));
    diffuseColor = vec4(bCol, a * 0.93); }`);
}

/** Rings of rainbow over both irises; .userData.set(how much 0..1, time). */
export function drawPrism(root) {
  const iris = named(root, /EyeIris/); if (!iris) return null;
  const at = [-1, 1].map((s) => { const b = bounds(iris, s), c = b.getCenter(new THREE.Vector3()); return new THREE.Vector4(c.x, c.y, (b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2); });
  const k = { value: 0 }, pT = { value: 0 }, o = overlay(iris, { pL: { value: at[0] }, pR: { value: at[1] }, pK: k, pT }, `
  { vec4 e = vRest.x < 0. ? pL : pR; vec2 q = (vRest.xy - e.xy) / e.zw; float r = length(q), an = atan(q.y, q.x);
    vec3 c = 0.36 + 0.34 * cos(6.2832 * (r * 1.7 - 0.1 * pT + vec3(0., 0.33, 0.67)));
    c = mix(c, vec3(0.3, 0.62, 0.34), 0.25) * (0.72 + 0.4 * fn(vec2(an * 7., r * 3.))) * mix(0.5, 1., smoothstep(0.98, 0.8, r));
    c = mix(vec3(0.02, 0.04, 0.05), c, smoothstep(0.2, 0.32, r)); c += 0.7 * smoothstep(0.13, 0.08, length(q - vec2(-0.3, 0.38)));
    diffuseColor = vec4(c, pK * smoothstep(0.98, 0.88, r)); }`);
  o.visible = false; o.userData.set = (v, t) => { k.value = Math.min(1, Math.max(0, v || 0)); o.visible = k.value > 0.01; pT.value = t || 0; };
  return o;
}
