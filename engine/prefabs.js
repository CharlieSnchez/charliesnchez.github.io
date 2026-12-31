// Ludo — Prefab library (what a designer can place in a scene)
//
// Each prefab declares:
//   params  editable in the Studio inspector (changing one rebuilds the entity)
//   props   runtime values other parts of the piece drive through bindings (e.g. sky.dawn)
// Adding a new prefab type is engine work (code); using, combining and tuning them is design work.

import * as THREE from 'three';
import { Mannequin } from './mannequin.js';
import { ModelRig, ClipPlayer } from './rig.js';
import { bodySurface, Hands, SURFACES } from './body.js';
import { matter } from './matter.js';
import { Assets } from './assets.js';
import { streetPrefab } from './street.js';
import { shopfrontPrefab, stairwayPrefab } from './shopfront.js';
import { dustPrefab, tracksPrefab } from './sand.js';
import { buggyPrefab } from './buggy.js';
import { mirrorFloorPrefab } from './mirror.js';
import { crtPrefab } from './crt.js';
import { Routine } from './routine.js';
import { stelePrefab, steleGeometry } from './stele.js';
import { lathePrefab } from './lathe.js';
import { wreckPrefab } from './wreck.js';
import { mistPrefab, CLOUD_NOISE } from './clouds.js';
import { cloudscapePrefab, cloudbankPrefab, glintsPrefab } from './cloudscape.js';
import { beastHeadPrefab, bulletPrefab } from './chrome.js';
import { launcherPrefab } from './launcher.js'; import { sawnOffPrefab } from './sawnoff.js';
import { grinShellPrefab, looseWheelPrefab } from './shell.js';
import { shiftGatePrefab, festoonPrefab } from './gearpanel.js';
import { helixRampPrefab, pavingTexture } from './helix.js';
import { splashPrefab, cupMesh } from './splash.js';
import { conesPrefab } from './cones.js';
import { eyeMacroPrefab } from './eyeball.js';
import { mouthMacroPrefab } from './mouthmacro.js';
import { gagFacePrefab } from './gagface.js';
import { bigHandPrefab, microbotPrefab, knitted } from './grab.js';
import { rearMirrorPrefab } from './rearview.js';
import { lampFlare, underside } from './flare.js';
import { painted } from './splash.js';
import { stainMesh, mirrorMesh, headliner, darkCabin } from './stain.js';
import { roadsidePrefab, scaffoldPrefab } from './roadside.js';
import { avatarPrefab, glassMaterial } from './avatar.js';
import { headModelPrefab } from './headmodel.js';
import { locsHair, wrapShades } from './trinkets.js';
import { debrisPrefab } from './debris.js';
import { skylinePrefab, landmarkPrefab } from './skyline.js';
import { propPrefab } from './props.js';
import { tendrilsPrefab } from './tendrils.js';
import { laceTexture, drapeGeometry, cloudTexture } from './lace.js';
import { firePrefab } from './fire.js';
import { Rubber } from './rubber.js';
import { shapeBody } from './bodywork.js';
import { glitterMaterial, fitGlitter, Ponytail, OvalGlasses } from './glitter.js';
import { BandTails } from './cloth.js';

const P = {
  num: (d, min, max, step = 0.01) => ({ type: 'number', default: d, min, max, step }),
  color: (d) => ({ type: 'color', default: d }),
  vec3: (d) => ({ type: 'vec3', default: d }),
  bool: (d) => ({ type: 'bool', default: d }),
  select: (d, options) => ({ type: 'select', default: d, options }),
  entity: (d = '', of = null) => ({ type: 'entity', default: d, of }),
  model: (d = '') => ({ type: 'model', default: d }),
  models: (d = '') => ({ type: 'models', default: d }),   // several model files, named: "walk=assets/clips/walk.glb, run=…" (all preloaded)
  acts: (d = []) => ({ type: 'acts', default: d }),       // an avatar's performance: clips started at song times (see engine/avatar.js)
  image: (d = '') => ({ type: 'image', default: d }),   // a picture (.png/.webp/.jpg) relative to the piece
  text: (d = '') => ({ type: 'text', default: d }),   // a .glb path relative to the piece (preloaded before the scene is built)
};
const lerp = (a, b, k) => a + (b - a) * k;
const v3 = (a) => new THREE.Vector3(...(a || [0, 0, 0]));
const clamp01 = (x) => Math.max(0, Math.min(1, x || 0));

const SIZE = new THREE.Vector2();
/** A flat glowing ribbon that follows a moving point (light trails, comet tails). push() it every frame. */
function makeRibbon(scene, { length = 60, width = 0.09, color = '#ffffff', colorB = null, minStep = 0.2 }) {
  const N = Math.max(2, length | 0), pos = new Float32Array(N * 6), col = new Float32Array(N * 6), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, forceSinglePass: true }));
  mesh.frustumCulled = false; scene.add(mesh);
  const ca = new THREE.Color(color), cb = new THREE.Color(colorB || color), c = new THREE.Color(), side = new THREE.Vector3(), pts = [];
  return {
    mesh,
    reset() { pts.length = 0; },
    dispose() { mesh.parent?.remove(mesh); geo.dispose(); mesh.material.dispose(); },
    push(p, opacity = 1, visible = true) {
      mesh.visible = visible;
      const last = pts[0], d2 = last ? last.distanceToSquared(p) : 1;
      if (d2 > 400) pts.length = 0;                                   // teleport (seek) → restart
      if (!pts.length || d2 > minStep * minStep) { pts.unshift(p.clone()); if (pts.length > N) pts.pop(); }
      const n = pts.length, op = clamp01(opacity);
      for (let i = 0; i < N; i++) {
        const a = pts[Math.min(i, n - 1)], b = pts[Math.min(i + 1, n - 1)];
        side.subVectors(a, b); side.set(-side.z, 0, side.x); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize().multiplyScalar(width);
        pos.set([a.x - side.x, a.y, a.z - side.z, a.x + side.x, a.y, a.z + side.z], i * 6);
        const f = i < n ? Math.pow(1 - i / N, 1.4) * op : 0; c.copy(ca).lerp(cb, i / N);
        col.set([c.r * f, c.g * f, c.b * f, c.r * f, c.g * f, c.b * f], i * 6);
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
  };
}

/** Texture coordinates in metres, seen from the side each face looks at (one texture = 4 tiles). */
function metreUVs(geo, tile) {
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv; if (!N || !U) return;
  for (let i = 0; i < P.count; i++) { const x = Math.abs(N.getX(i)), y = Math.abs(N.getY(i)), z = Math.abs(N.getZ(i)), q = 1 / (4 * tile);
    if (y >= x && y >= z) U.setXY(i, P.getX(i) * q, P.getZ(i) * q); else if (x >= z) U.setXY(i, P.getZ(i) * q, P.getY(i) * q); else U.setXY(i, P.getX(i) * q, P.getY(i) * q); }
}

/** Pieces flying out of a point. update(origin, time): time = seconds since it went off (≤ 0 or ≥ life → hidden). Stateless, so seeking works. */
function makeBurst(scene, { count = 60, color = '#ff40c0', colorB = null, size = 0.4, speed = 8, life = 1.6, gravity = -4, direction = [0, 0, 0], spread = 1, shape = 'shard', seed = 1, unlit = true }) {
  const geo = ({ shard: () => new THREE.TetrahedronGeometry(0.5), star: () => new THREE.ConeGeometry(0.16, 1.6, 4).translate(0, 0.8, 0),
    panel: () => new THREE.BoxGeometry(1, 0.75, 0.08), paper: () => new THREE.PlaneGeometry(0.75, 1), pole: () => new THREE.CylinderGeometry(0.09, 0.09, 2, 7) }[shape] || (() => new THREE.TetrahedronGeometry(0.5)))();
  const mat = unlit ? new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.4, side: THREE.DoubleSide, transparent: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count); mesh.frustumCulled = false; scene.add(mesh);
  let sd = (seed * 9301 + 49297) % 233280; const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
  const dir0 = v3(direction), aimed = dir0.lengthSq() > 1e-6, ca = new THREE.Color(color), cb = new THREE.Color(colorB || color), items = [];
  if (aimed) dir0.normalize();
  for (let i = 0; i < count; i++) {
    const r = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (r.lengthSq() < 1e-4) r.set(0, 1, 0); r.normalize();
    const d = aimed ? dir0.clone().addScaledVector(r, spread).normalize() : r;
    items.push({ d, v: speed * (0.45 + rnd() * 0.8), s: size * (0.5 + rnd()), axis: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), spin: (rnd() - 0.5) * 14,
      q0: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d) });
    mesh.setColorAt(i, ca.clone().lerp(cb, rnd()));
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), sc = new THREE.Vector3();
  return {
    mesh,
    update(o, time, glow = 1, visible = true, k = 1) {   // k: scale of the whole burst (sizes, distances)
      const on = visible && time > 0 && time < life; mesh.visible = on; if (!on) return;
      mat.opacity = Math.min(1, (1 - time / life) * 1.6) * Math.min(1, glow);
      items.forEach((it, i) => {
        if (shape === 'star') { pp.copy(o).addScaledVector(it.d, it.v * time * 0.15 * k); q.copy(it.q0); sc.setScalar(it.s * k * (0.6 + 3 * Math.sqrt(time / life))); }
        else { pp.copy(o).addScaledVector(it.d, it.v * time * k); pp.y += 0.5 * gravity * time * time * k; q.setFromAxisAngle(it.axis, it.spin * time).premultiply(it.q0); sc.setScalar(it.s * k); }
        m4.compose(pp, q, sc); mesh.setMatrixAt(i, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Heart outline (unit size, centred) for extrusion. */
/** One geometry from every mesh of a model (world transforms baked), centred and fitted into a w×h×d box. */
function modelGeometry(root, w, h, d) {
  if (!root) return null;
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse((n) => { if (n.isMesh && !n.isSkinnedMesh) { const g = n.geometry.clone().applyMatrix4(n.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); parts.push(g.index ? g.toNonIndexed() : g); } });
  if (!parts.length) return null;
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (!parts.every((g) => g.attributes.normal)) geo.computeVertexNormals();
  geo.computeBoundingBox(); const b = geo.boundingBox, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  return geo.translate(-c.x, -c.y, -c.z).scale(w / Math.max(1e-6, s.x), h / Math.max(1e-6, s.y), d / Math.max(1e-6, s.z));
}

/** Vertex colours running from a to b along dir (in the shape's own axes), over the whole of it. */
function paintGradient(geo, a, b, dir) {
  const pos = geo.attributes.position, ca = new THREE.Color(a), cb = new THREE.Color(b), c = new THREE.Color(), d = v3(dir), q = new THREE.Vector3(), k = new Float32Array(pos.count), out = new Float32Array(pos.count * 3);
  if (d.lengthSq() < 1e-9) d.set(0, 1, 0); d.normalize();
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < pos.count; i++) { k[i] = q.fromBufferAttribute(pos, i).dot(d); lo = Math.min(lo, k[i]); hi = Math.max(hi, k[i]); }
  for (let i = 0; i < pos.count; i++) c.copy(ca).lerp(cb, (k[i] - lo) / Math.max(1e-9, hi - lo)).toArray(out, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(-0.15, -0.36, -0.5, -0.12, -0.5, 0.15); s.bezierCurveTo(-0.5, 0.42, -0.18, 0.55, 0, 0.3);
  s.bezierCurveTo(0.18, 0.55, 0.5, 0.42, 0.5, 0.15); s.bezierCurveTo(0.5, -0.12, 0.15, -0.36, 0, -0.5);
  return s;
}


/** Skin: a standard material plus an optional rim light (silhouette edge) and a cheap "scatter" (warm light wrapping
 *  past the terminator, as light through skin). Both are a few shader lines: no extra pass, no extra light. */
/** A box with rounded edges (r = corner radius, m), centred like BoxGeometry. */
function roundedBox(w, h, d, r, seg = 3) {   // seg: bevel steps (1 = a cheap chamfer, for things instanced by the hundred)
  r = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
  const ir = r * 0.5;   // corner radius of the outline; the bevel rounds the rest
  const ox = w / 2 - r, oy = h / 2 - r;   // outline half sizes before the bevel grows it by r
  const s2 = new THREE.Shape(); const cx = ox - ir, cy = oy - ir;
  s2.moveTo(-cx, -oy); s2.lineTo(cx, -oy); s2.absarc(cx, -cy, ir, -Math.PI / 2, 0, false); s2.lineTo(ox, cy); s2.absarc(cx, cy, ir, 0, Math.PI / 2, false);
  s2.lineTo(-cx, oy); s2.absarc(-cx, cy, ir, Math.PI / 2, Math.PI, false); s2.lineTo(-ox, -cy); s2.absarc(-cx, -cy, ir, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s2, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: seg, curveSegments: seg > 1 ? 4 : 1 });
  g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g;
}

/** Scatter shapes. A headstone: an arched slab with bevelled edges (1 wide, 1.3 tall, 1 deep, base at y 0.12). */
function tombGeometry() {
  const sh = new THREE.Shape(); sh.moveTo(-0.45, 0.12); sh.lineTo(0.45, 0.12); sh.lineTo(0.45, 0.85); sh.absarc(0, 0.85, 0.45, 0, Math.PI, false); sh.lineTo(-0.45, 0.12);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.84, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -0.42); g.computeVertexNormals(); return g;
}
/** Wind ripples and grains on a terrain's material: they fade out before they would shimmer. */
function sandSurface(mat, p) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uRip: { value: p.ripples }, uRipL: { value: Math.max(0.1, p.rippleSize) }, uGrain: { value: p.grain }, uLump: { value: new THREE.Vector2(p.lumps || 0, 1 / Math.max(0.1, p.lumpSize || 1.6)) }, ...mat.userData.wet });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSand = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSand; uniform float uRip, uRipL, uGrain; uniform vec2 uLump;
float sandHash(vec2 q){ q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
vec3 sandBump(vec2 q){ vec2 i = floor(q), f = q - i, u = f * f * (3. - 2. * f), d = 6. * f * (1. - f); float a = sandHash(i), b = sandHash(i + vec2(1., 0.)), c = sandHash(i + vec2(0., 1.)), e = sandHash(i + 1.), k = a - b - c + e;
  return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, d * (vec2(b - a, c - a) + k * u.yx)); }   // height and slope`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 q = vSand.xz; float w = 1.7 * sin(q.x * .13 + 1.4 * sin(q.y * .06)) + .7 * sin(q.x * .37 + q.y * .11) + .25 * sin(q.x * 1.1 - q.y * .4);
  float ph = (q.y + w * uRipL * .45) * 6.2832 / uRipL, patchy = .55 + .45 * sin(q.x * .045 + 2. * sin(q.y * .031)), f = uRip * patchy * (1. - smoothstep(.7, 2.4, fwidth(ph)));
  normal = normalize(normal + (viewMatrix * vec4(0., 0., 1., 0.)).xyz * cos(ph) * .55 * f); diffuseColor.rgb *= 1. - .16 * f * (.5 - .5 * sin(ph));
  if (uLump.x > 0.) { mat2 R = mat2(.8, .6, -.6, .8); vec2 lq = R * q * uLump.y + 40., sl = vec2(0.); float h = 0., am = 1., fr = 1., px = max(fwidth(lq.x), fwidth(lq.y));
    for (int i = 0; i < 3; i++) { float s = am * (1. - smoothstep(.35, 1.1, px * fr)); if (s <= 0.) break; vec3 b = sandBump(lq * fr); h += s * (b.x - .5); sl += s * fr * .8 * b.yz; am *= .55; fr *= 2.1; }
    sl = sl * R; normal = normalize(normal - (viewMatrix * vec4(sl.x, 0., sl.y, 0.)).xyz * uLump.x * .5); diffuseColor.rgb *= 1. + uLump.x * .45 * h; }
  vec2 gq = q * 2.6, gi = floor(gq), gr = vec2(sandHash(gi), sandHash(gi + 71.)); float gd = length(gq - gi - .25 - .5 * gr), gf = uGrain * (1. - smoothstep(.25, .9, max(fwidth(gq.x), fwidth(gq.y)))); diffuseColor.rgb *= 1. - .4 * gf * step(.6, sandHash(gi + 13.)) * smoothstep(.2, .06, gd); }`);
    if (mat.userData.wet) sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vSand;', 'varying vec3 vSand; uniform vec2 uWet; uniform vec3 uWetC, uGlintC, uGlintD;').replace('#include <opaque_fragment>', `
if (uWet.x > 0.) outgoingLight = mix(outgoingLight, uWetC * dot(outgoingLight, vec3(.3, .55, .15)) * 1.6, uWet.x);
if (uWet.y > 0.) { vec2 ax = normalize(uGlintD.xz), q = vec2(dot(vSand.xz, vec2(ax.y, -ax.x)), dot(vSand.xz, ax)), k = vec2(.55, 1.5), sl = vec2(0.); float am = 1., px = max(fwidth(q.x) * k.x, fwidth(q.y) * k.y), lost = 0.;   // ripples of wet sand, longer across the light
  for (int i = 0; i < 3; i++) { float s = 1. - smoothstep(.4, 1.4, px); sl += s * am * sandBump(q * k + 17. * float(i)).yz * vec2(.4, 1.); lost += (1. - s) * am; am *= .7; k *= 2.3; px *= 2.3; }
  vec2 w = vec2(ax.y, -ax.x) * sl.x + ax * sl.y; vec3 wn = normalize(normal - (viewMatrix * vec4(w.x, 0., w.y, 0.)).xyz * .2);
  float d = max(dot(reflect(-normalize(vViewPosition), wn), normalize((viewMatrix * vec4(uGlintD, 0.)).xyz)), 0.), pool = smoothstep(.3, .62, .7 * sandBump(q * vec2(.05, .13) + 5.).x + .3 * sandBump(q * vec2(.21, .5)).x);
  outgoingLight += uGlintC * uWet.y * pow(d, mix(140., 40., clamp(lost * .5, 0., 1.))) * mix(.15, 1., pool) * mix(1., .4, clamp(lost * .5, 0., 1.)); }
#include <opaque_fragment>`);
  };
}

/** "a b c; d e f" → [[a, b, c], [d, e, f]]: short lists of numbers typed by hand. */
const rows = (t) => String(t || '').split(';').map((l) => l.trim().split(/[\s,]+/).map(Number)).filter((l) => l.length > 1 && l.every(Number.isFinite));

/** Turns a rigged figure's limbs in its rest pose (deg): arms up from hanging, legs apart. Gives a reader of vertex positions. */
function posedVertex(mesh, armsOut, legsOut) {
  const pos = mesh.geometry.attributes.position, J = mesh.geometry.attributes.skinIndex, K = mesh.geometry.attributes.skinWeight, sk = mesh.skeleton, limbs = [];
  if (sk && J && K && (armsOut || legsOut)) for (const [name, deg] of [['LeftArm', armsOut], ['RightArm', armsOut], ['LeftUpLeg', legsOut], ['RightUpLeg', legsOut]]) {
    const b = sk.bones.find((x) => x.name.endsWith(name)); if (!b || !deg) continue;
    const own = new Set(); b.traverse((x) => { const i = sk.bones.indexOf(x); if (i >= 0) own.add(i); });
    const at = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(b)].clone().invert()).applyMatrix4(mesh.bindMatrix.clone().invert()), a = (deg * Math.PI / 180) * Math.sign(at.x || 1); limbs.push({ own, at, c: Math.cos(a), s: Math.sin(a) });
  }
  return (j, out) => { let x = pos.getX(j), y = pos.getY(j);
    for (const l of limbs) { let w = 0; for (let k = 0; k < 4; k++) if (l.own.has(J.getComponent(j, k))) w += K.getComponent(j, k); if (w <= 0) continue; const dx = pos.getX(j) - l.at.x, dy = pos.getY(j) - l.at.y; x += w * (l.at.x + dx * l.c - dy * l.s - pos.getX(j)); y += w * (l.at.y + dx * l.s + dy * l.c - pos.getY(j)); }
    out[0] = x; out[1] = y; out[2] = pos.getZ(j); return out; };
}

/** An upright model laid on its back, seen from above: a height (m) for each x / z, as sand would show it. The terrain prefab's `model`. */
function lyingRelief(root, p) {
  if (!root) return () => 0;
  const tris = [], box = new THREE.Box3(), [w, tall, len] = p.modelSize;
  root.traverse((n) => { if (n.isMesh) { const g = n.geometry; g.computeBoundingBox(); box.union(g.boundingBox); tris.push(n); } });   // the rest pose, straight from the geometry
  const s = box.getSize(new THREE.Vector3()), cell = Math.max(0.5, len / 700), pad = Math.ceil((p.smooth * 3) / cell) + 2;
  const nx = Math.ceil((w * (p.armsOut || p.legsOut ? 1.6 : 1)) / cell) + 2 * pad + 1, nz = Math.ceil(len / cell) + 2 * pad + 1, mid = (nx - 1) / 2; let H = new Float32Array(nx * nz);
  for (const m of tris) {
    const g = m.geometry, at = posedVertex(m, p.armsOut, p.legsOut), q = [0, 0, 0], pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count, v = [0, 1, 2].map(() => [0, 0, 0]);
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) { at(idx ? idx.getX(i + k) : i + k, q);   // its up → along z, its front → up, its left stays on the right-hand side
        v[k][0] = mid - ((q[0] - (box.min.x + box.max.x) / 2) / s.x) * w / cell; v[k][1] = pad + ((q[1] - box.min.y) / s.y) * len / cell; v[k][2] = ((q[2] - box.min.z) / s.z) * tall; }
      const [a, b, c] = v, d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-6) continue;
      const x1 = Math.min(nx - 1, Math.floor(Math.max(a[0], b[0], c[0]))), z1 = Math.min(nz - 1, Math.floor(Math.max(a[1], b[1], c[1])));
      for (let z = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); z <= z1; z++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= x1; x++) {
        const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (z - a[1])) / d, t = ((b[0] - a[0]) * (z - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
        if (u < -1e-4 || t < -1e-4 || u + t > 1.0001) continue;
        const h = a[2] + u * (b[2] - a[2]) + t * (c[2] - a[2]); if (h > H[z * nx + x]) H[z * nx + x] = h;
      }
    }
  }
  const F = Math.round(p.fillWidth / 2 / cell);
  if (p.fill > 0 && F > 0) for (let z = 0; z < nz; z++) {   // across the middle only: the ground rises to its banks (widen, then narrow back)
    const amt = p.fill * THREE.MathUtils.smoothstep((z - pad) * cell + p.modelAt, p.fillFrom - 25, p.fillFrom + 25); if (amt <= 0) continue;
    const row = H.subarray(z * nx, (z + 1) * nx), up = new Float32Array(nx), lo = Math.max(0, Math.floor(mid - 2 * F)), hi = Math.min(nx - 1, Math.ceil(mid + 2 * F));
    for (let x = lo; x <= hi; x++) { let m = 0; for (let k = Math.max(0, x - F); k <= Math.min(nx - 1, x + F); k++) m = Math.max(m, row[k]); up[x] = m; }
    const out = []; for (let x = Math.ceil(mid - F); x <= mid + F; x++) { let m = Infinity; for (let k = Math.max(lo, x - F); k <= Math.min(hi, x + F); k++) m = Math.min(m, up[k]); out.push([x, Math.max(row[x], lerp(row[x], m, amt))]); }
    for (const [x, v] of out) row[x] = v;
  }
  // three box blurs ≈ a gaussian: no cliffs, no creases
  const blur = (src, R) => { if (R > 0) for (let k = 0; k < 3; k++) for (const [n, m, sn, sm] of [[nx, nz, 1, nx], [nz, nx, nx, 1]]) {
    const out = new Float32Array(src.length);
    if (sn === 1) for (let j = 0; j < m; j++) { let sum = 0; const o = j * sm; for (let i = 0; i < R && i < n; i++) sum += src[o + i];
      for (let i = 0; i < n; i++) { if (i + R < n) sum += src[o + i + R]; out[o + i] = sum / (2 * R + 1); if (i >= R) sum -= src[o + i - R]; } }
    else { const sum = new Float64Array(m);   // down the columns, a whole row at a time (much faster than one column after another)
      for (let i = 0; i < R && i < n; i++) for (let j = 0, o = i * sn; j < m; j++) sum[j] += src[o + j];
      for (let i = 0; i < n; i++) { const o = i * sn, a = o + R * sn, b = o - R * sn, more = i + R < n, less = i >= R;
        for (let j = 0; j < m; j++) { let v = sum[j]; if (more) v += src[a + j]; out[o + j] = v / (2 * R + 1); if (less) v -= src[b + j]; sum[j] = v; } } }
    src = out;
  } return src; };
  if (p.detail > 0) {   // against the average of the figure around it (the sand beside it does not count)
    const on = H.map((v) => (v > 0 ? 1 : 0)), R = Math.max(1, Math.round(p.detailSize / 2 / cell)), fine = blur(H, Math.round(2 / cell)), mean = blur(H, R), cover = blur(on, R), top = p.modelSize[1] * 0.12;
    H = H.map((v, i) => { if (!on[i] || cover[i] < 0.05) return v; const d = (fine[i] - mean[i] / cover[i]) * p.detail, inside = THREE.MathUtils.smoothstep(cover[i], 0.55, 0.95); return Math.max(0, v + top * Math.tanh(d / top) * inside); });
  }
  const marks = rows(p.sculpt); if (marks.length) { const was = H.slice(); for (const [mx, mz, rx, rz, up] of marks) for (const sx of mx ? [1, -1] : [1]) {   // pressed or raised by hand, on the figure only
    const cx = mx * sx / cell + mid, cz = (mz - p.modelAt) / cell + pad, ax = Math.max(0.5, rx) / cell, az = Math.max(0.5, rz) / cell;
    for (let z = Math.max(0, Math.floor(cz - 2 * az)); z <= Math.min(nz - 1, cz + 2 * az); z++) for (let x = Math.max(0, Math.floor(cx - 2 * ax)); x <= Math.min(nx - 1, cx + 2 * ax); x++) { const i = z * nx + x; if (was[i] > 0) H[i] = Math.max(0.01, H[i] + up * Math.exp(-1.6 * (((x - cx) / ax) ** 2 + ((z - cz) / az) ** 2)) * THREE.MathUtils.smoothstep(was[i], 0, tall * 0.4)); }
  } }
  const lane = rows(p.road), soft = lane.length && p.roadWidth > 0 ? blur(H, Math.round(p.roadSmooth / cell)) : null;
  H = blur(H, Math.round(p.smooth / cell));
  for (const [ax, az, bx, bz, wide = 4, deep = 4] of rows(p.creases)) for (const sx of [1, -1]) {   // cloth creases: a groove with a lip along a line, dying out at both ends
    const x0 = ax * sx, dx = (bx - ax) * sx, dz = bz - az, l = Math.hypot(dx, dz) || 1, R = wide * 4, nxs = (dz / l) * sx, nzs = (-dx / l) * sx;
    for (let z = Math.max(0, Math.floor((Math.min(az, bz) - R - p.modelAt) / cell + pad)); z <= Math.min(nz - 1, (Math.max(az, bz) + R - p.modelAt) / cell + pad); z++) for (let x = Math.max(0, Math.floor((Math.min(x0, x0 + dx) - R) / cell + mid)); x <= Math.min(nx - 1, (Math.max(x0, x0 + dx) + R) / cell + mid); x++) {
      const i = z * nx + x; if (H[i] < tall * 0.12) continue;
      const qx = (x - mid) * cell - x0, qz = (z - pad) * cell + p.modelAt - az, t = (qx * dx + qz * dz) / (l * l); if (t < 0 || t > 1) continue;
      const d = qx * nxs + qz * nzs + wide * 1.4 * Math.sin(t * Math.PI * 1.3), g = (v) => Math.exp(-v * v);   // a little curved
      H[i] = Math.max(0.01, H[i] + deep * (0.65 * g(d / wide / 1.5 - 1.1) - g(d / wide)) * Math.pow(Math.sin(Math.PI * t), 0.7));
    }
  }
  if (soft) for (let z = 0; z < nz; z++) {
    const m = (z - pad) * cell + p.modelAt; if (m < lane[0][0] || m > lane[lane.length - 1][0]) continue;
    let k = 0; while (k < lane.length - 2 && m > lane[k + 1][0]) k++; const [z0, x0, w0 = p.roadWidth] = lane[k], [z1, x1, w1 = p.roadWidth] = lane[k + 1] || lane[k], u = THREE.MathUtils.smoothstep(m, z0, z1), line = lerp(x0, x1, u), wide = lerp(w0, w1, u), ends = THREE.MathUtils.smoothstep(m, lane[0][0], lane[0][0] + 20) * (1 - THREE.MathUtils.smoothstep(m, lane[lane.length - 1][0] - 20, lane[lane.length - 1][0]));
    for (let x = 0; x < nx; x++) { const d = Math.abs((x - mid) * cell - line); if (d < wide) H[z * nx + x] = lerp(H[z * nx + x], soft[z * nx + x], (1 - THREE.MathUtils.smoothstep(d, wide * 0.5, wide)) * ends); }
  }
  if (p.lift) for (let z = 0; z < nz; z++) {
    const d = ((z - pad) * cell + p.modelAt - p.liftAt) / p.liftOver, k = p.lift * Math.exp(-2 * d * d); if (Math.abs(k) < 0.05) continue;
    for (let x = z * nx, e = x + nx; x < e; x++) if (H[x] > 0) H[x] = Math.max(0, H[x] + k * THREE.MathUtils.smoothstep(H[x], 0, tall * 0.45));
  }
  return (x, z) => {
    if (p.sway) x -= p.sway * THREE.MathUtils.smoothstep(z, p.swayFrom, p.swayFrom + 120) * Math.sin((2 * Math.PI * (z - p.swayFrom)) / p.swayLength);
    const fx = x / cell + mid, fz = (z - p.modelAt) / cell + pad, xi = Math.floor(fx), zi = Math.floor(fz); if (xi < 0 || zi < 0 || xi >= nx - 1 || zi >= nz - 1) return 0;
    const u = fx - xi, v = fz - zi, i = zi * nx + xi; return lerp(lerp(H[i], H[i + 1], u), lerp(H[i + nx], H[i + nx + 1], u), v);
  };
}

/** A weathered rock / dune: a sphere pushed in and out by layered waves, flattened where it meets the ground. */
function rockGeometry(seed = 1) {
  const g = new THREE.SphereGeometry(0.5, 28, 18), pos = g.attributes.position, v = new THREE.Vector3(), o = seed * 1.7;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); const n = v.clone().normalize();
    const d = 0.16 * Math.sin(n.x * 3.1 + o) * Math.cos(n.z * 2.7 - o) + 0.08 * Math.sin(n.y * 6.3 + n.x * 4.1 + o * 2) + 0.04 * Math.sin(n.z * 11 + n.y * 9 - o);
    v.multiplyScalar(1 + d); if (v.y < 0) v.y *= 0.35; pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

function skinMaterial(p) {
  if (p.glitter > 0) return glitterMaterial(p);
  const mat = new THREE.MeshStandardMaterial({ color: p.skin, roughness: p.roughness, metalness: p.metalness });
  const surf = p.surface && p.surface !== 'plain' && p.surfaceAmount > 0 ? p.surface : ''; mat.userData.unit = { value: 1, isUnit: true };
  if (!p.rimColor && !(p.scatter > 0) && !surf) return matter(mat, { shine: p.shine });
  const rim = new THREE.Color(p.rimColor || '#000000'), sc = new THREE.Color(p.skin).lerp(new THREE.Color('#ff3018'), 0.55);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.rimC = { value: rim.multiplyScalar(p.rimColor ? p.rimStrength : 0) }; sh.uniforms.scC = { value: sc.multiplyScalar(p.scatter || 0) };
    sh.fragmentShader = 'uniform vec3 rimC, scC;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float edge = pow(1.0 - nv, 3.0);
        reflectedLight.directDiffuse += (rimC * edge + scC * (0.35 + 0.65 * edge) * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * 2.0) * diffuseColor.rgb; }`);
  };
  if (surf) { const prev = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { prev(sh); bodySurface(sh, surf, p.surfaceAmount, mat.userData.unit); }; }
  mat.customProgramCacheKey = () => 'skin-fx' + surf;
  return matter(mat, { shine: p.shine });
}

/** A side profile ([z, y] points) cut at z = at: keep the part ahead (dir 1) or behind (dir -1) — Sutherland–Hodgman on one line. */
/** Merge geometries (position + normal) into one, so a car's many small parts cost one draw call per material. */
function mergeGeo(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)), n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (parts.every((g) => g.attributes.uv)) { const uv = new Float32Array(n * 2); o = 0; for (const g of parts) { uv.set(g.attributes.uv.array, o * 2); o += g.attributes.uv.count; } out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }   // textured parts keep their UVs
  return out;
}

/**
 * Something held in the right hand: shotgun (pump, wooden stock) · pistol · bat · phone (lit screen; placed in the hand bone's frame). Built along +z (the barrel points out
 * of the fist, the way the hand faces), merged per material.
 */
function heldItem(kind) {
  if (!kind || kind === 'none') return null;
  if (kind === 'cup') return cupMesh();   // a paper cup of coffee, placed in the hand bone's frame (holdOffset / holdTurn), like the phone
  const metal = new THREE.MeshStandardMaterial({ color: 0x1c1d22, roughness: 0.35, metalness: 0.8 }), wood = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.6 });
  const by = new Map(), put = (geo, mat, x, y, z, rx = 0) => { geo.rotateX(rx); geo.translate(x, y, z); (by.get(mat) || by.set(mat, []).get(mat)).push(geo); };
  const cyl = (r, len) => new THREE.CylinderGeometry(r, r, len, 10).rotateX(Math.PI / 2);
  if (kind === 'shotgun') {
    put(new THREE.BoxGeometry(0.045, 0.07, 0.2), metal, 0, 0.02, 0.06);              // receiver, over the fist
    put(cyl(0.017, 0.62), metal, 0, 0.04, 0.47);                                       // barrel
    put(cyl(0.013, 0.5), metal, 0, 0.012, 0.42);                                       // magazine tube
    put(cyl(0.024, 0.16), wood, 0, 0.012, 0.36);                                       // pump
    put(new THREE.BoxGeometry(0.036, 0.09, 0.09), wood, 0, -0.03, -0.02, 0.35);        // grip
    put(new THREE.BoxGeometry(0.042, 0.08, 0.3), wood, 0, -0.01, -0.2, -0.12);         // stock, back along the forearm
  } else if (kind === 'pistol') {
    put(new THREE.BoxGeometry(0.03, 0.04, 0.17), metal, 0, 0.04, 0.06);
    put(new THREE.BoxGeometry(0.028, 0.1, 0.045), metal, 0, -0.01, 0.0, 0.25);
  } else if (kind === 'bat') {
    put(new THREE.CylinderGeometry(0.035, 0.018, 0.8, 10).rotateX(Math.PI / 2), wood, 0, 0, 0.36);
  } else if (kind === 'phone') {   // a smartphone with a lit screen, held in the hand bone's own frame (holdOffset / holdTurn)
    put(new THREE.BoxGeometry(0.072, 0.15, 0.009), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.3, metalness: 0.6 }), 0, 0, 0);
    put(new THREE.PlaneGeometry(0.064, 0.138), new THREE.MeshBasicMaterial({ color: 0xd8ecff, toneMapped: false }), 0, 0, 0.0047);
  }
  const g = new THREE.Group(); g.userData.inHand = kind === 'phone';
  for (const [mat, list] of by) { const m = new THREE.Mesh(mergeGeo(list), mat); m.castShadow = true; g.add(m); }
  return g;
}

/** A round wheel arch (side profile, from the front backwards): its feet at heights a (front) and b (back). */
function arch(z, R, a, b) { const q = R + 0.075, o = []; for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI, y = R + Math.sin(t) * q * 0.98; o.push([z + Math.cos(t) * q, y]); } return [[z + q + 0.01, a], ...o, [z - q - 0.01, b]]; }

/** Replace a group's static child meshes by one merged mesh per material (textured ones are kept as they are). */
function mergeByMaterial(group) {
  const by = new Map();
  for (const c of [...group.children]) {
    if (!c.isMesh || c.material.map || Array.isArray(c.material) || !c.geometry.attributes.normal) continue;
    c.updateMatrix(); const e = by.get(c.material) || by.set(c.material, { geos: [], shadow: false, receive: false }).get(c.material);
    e.geos.push(c.geometry.clone().applyMatrix4(c.matrix)); e.shadow ||= c.castShadow; e.receive ||= c.receiveShadow; group.remove(c);
  }
  for (const [mat, e] of by) { const m = new THREE.Mesh(mergeGeo(e.geos), mat); m.castShadow = e.shadow; m.receiveShadow = e.receive; group.add(m); }
}

const PLATES = new Map();   // plate textures, shared by every car with the same text
/** Pleated upholstery (padded bands with dark stitched seams), white so the material's colour tints it — shared by every car. */
let PLEAT = null;
function pleatTexture() {
  if (PLEAT) return PLEAT;
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 128; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, '#9a9a9a'); g.addColorStop(0.18, '#f4f4f4'); g.addColorStop(0.55, '#ffffff'); g.addColorStop(0.9, '#c8c8c8'); g.addColorStop(1, '#7a7a7a');
  c.fillStyle = g; for (let y = 0; y < 128; y += 32) { c.save(); c.translate(0, y); c.fillRect(0, 0, 16, 32); c.restore(); }
  c.fillStyle = '#5a5a5a'; for (let y = 0; y < 128; y += 32) c.fillRect(0, y, 16, 2);
  PLEAT = new THREE.CanvasTexture(cv); PLEAT.colorSpace = THREE.SRGBColorSpace; PLEAT.wrapS = PLEAT.wrapT = THREE.RepeatWrapping; return PLEAT;
}

/** The small parts that make a sedan / coupe read as a real car (front = +z, driver's side = +x). */
function carDetail({ body, cp, h, W, L, belt, top, fr, re, wz, R, mChrome, mLamp, plate, plateColor, doors = [], dz0 = 0, dz1 = 0 }) {
  h += 0.045;   // the body's bevel puts its true front / back 5 cm out: parts sit on that surface, not inside it
  const B = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let onDoor = null;   // the door the next parts hang on
  const put = (mat, geo, x, y, z, rx = 0, ry = 0, rz = 0) => { m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1)); geo.applyMatrix4(m4);
    if (onDoor) { geo.translate(-onDoor.position.x, -onDoor.position.y, -onDoor.position.z); onDoor.add(new THREE.Mesh(geo, mat)); return; }
    (B.get(mat) || B.set(mat, []).get(mat)).push(geo); };
  const bx = (mat, w, hh, d, x, y, z, rx, ry, rz) => put(mat, new THREE.BoxGeometry(w, hh, d), x, y, z, rx, ry, rz);
  const cyl = (mat, r, d, x, y, z, seg = 14) => put(mat, new THREE.CylinderGeometry(r, r, d, seg).rotateX(Math.PI / 2), x, y, z);
  const rub = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.7 }), amber = new THREE.MeshBasicMaterial({ color: '#ffa21a' });
  const red = new THREE.MeshBasicMaterial({ color: '#d41410' }), redDim = new THREE.MeshStandardMaterial({ color: '#5a0c0c', roughness: 0.3 });
  const fy = cp ? 0.56 : 0.64;   // headlight height
  // front: chrome grille frame and slats, lamp bezels, indicators, a rubber strip on the bumper, the plate
  if (cp) { bx(rub, W * 0.82, 0.16, 0.03, 0, fy, h + 0.015); for (let i = 0; i < 4; i++) bx(mChrome, W * 0.8, 0.012, 0.035, 0, fy - 0.06 + i * 0.04, h + 0.02);
    for (const sx of [-1, 1]) { cyl(mChrome, 0.085, 0.04, sx * W * 0.36, fy, h + 0.025); cyl(mLamp, 0.065, 0.045, sx * W * 0.36, fy, h + 0.03); } }
  else { bx(mChrome, W * 0.46, 0.2, 0.03, 0, fy, h + 0.012); for (let i = 0; i < 5; i++) bx(rub, W * 0.42, 0.018, 0.035, 0, fy - 0.07 + i * 0.035, h + 0.02);
    for (let i = -3; i <= 3; i++) bx(mChrome, 0.012, 0.17, 0.04, i * W * 0.06, fy, h + 0.025);
    for (const sx of [-1, 1]) bx(mChrome, W * 0.24, 0.16, 0.03, sx * W * 0.355, fy, h + 0.012);
    put(mChrome, new THREE.ConeGeometry(0.025, 0.09, 6), 0, belt + 0.04, h - 0.35); }   // hood ornament
  for (const sx of [-1, 1]) { bx(amber, 0.16, 0.05, 0.04, sx * W * 0.36, 0.5, h + 0.06); bx(amber, 0.04, 0.06, 0.1, sx * (W / 2 + 0.03), fy, h - 0.16); }
  bx(rub, W + 0.05, 0.035, 0.16, 0, 0.42, h + 0.03); bx(rub, W + 0.05, 0.035, 0.16, 0, 0.42, -h - 0.03);
  // rear: a lamp cluster across the tail (red, dark red, amber, white reverse), trim between, plate and exhaust
  const ty = cp ? 0.66 : 0.7;
  if (cp) for (const sx of [-1, 1]) for (const k of [0.24, 0.38]) { cyl(mChrome, 0.07, 0.03, sx * W * k, ty, -h - 0.015); cyl(red, 0.055, 0.035, sx * W * k, ty, -h - 0.025); }
  else { for (const sx of [-1, 1]) { bx(red, W * 0.34, 0.16, 0.03, sx * W * 0.31, ty, -h - 0.015); bx(redDim, W * 0.34, 0.03, 0.035, sx * W * 0.31, ty, -h - 0.02); bx(amber, W * 0.07, 0.12, 0.035, sx * W * 0.45, ty, -h - 0.03); bx(mLamp, W * 0.06, 0.12, 0.035, sx * W * 0.16, ty, -h - 0.03); }
    bx(mChrome, W * 0.24, 0.1, 0.03, 0, ty, -h - 0.015); bx(mChrome, W * 0.95, 0.015, 0.03, 0, ty + 0.1, -h - 0.015); }
  cyl(mChrome, 0.035, 0.18, -W * 0.3, 0.3, -h - 0.04, 10);
  // sides: belt-line chrome, a rubbing strip, door handles, the window drip rail, side markers
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 + 0.026);
    const dg = doors.find((o) => o.sx === sx)?.g;
    const strip = (mat, w, hh, len, y) => {   // along the whole side; over an opening door, cut at its edges and carried by it
      if (!dg) return bx(mat, w, hh, len, x, y, 0);
      for (const [a, b, on] of [[-len / 2, dz0], [dz0 + 0.012, dz1 - 0.012, 1], [dz1, len / 2]]) if (b > a) { if (on) onDoor = dg; bx(mat, w, hh, b - a, x, y, (a + b) / 2); onDoor = null; }
    };
    strip(mChrome, 0.012, 0.022, L * 0.9, belt - 0.03); strip(rub, 0.02, 0.05, L * 0.7, 0.56);
    (cp ? [L * fr - 0.25] : [dg ? dz0 + 0.16 : L * fr - 0.15, L * re + 0.45]).forEach((z, i) => { if (dg && i === 0) onDoor = dg; bx(mChrome, 0.025, 0.03, 0.16, sx * (W / 2 + 0.034), belt - 0.1, z); onDoor = null; });
    bx(mChrome, 0.02, 0.02, (fr - re) * L + 0.3, sx * W * (cp ? 0.42 : 0.43), top - 0.01, (fr + re) * L / 2 + 0.05);
    bx(amber, 0.02, 0.04, 0.08, x, 0.6, h - 0.28); bx(red, 0.02, 0.04, 0.08, x, 0.62, -h + 0.25);
  }
  // hubcaps: a dished disc with slots and a centre cap on every wheel
  for (const sx of [-1, 1]) for (const sz of [-wz, wz]) {
    const x = sx * (W * 0.43 + 0.105);
    put(mChrome, new THREE.CylinderGeometry(R - 0.14, R - 0.1, 0.03, 18).rotateZ(Math.PI / 2), x, R, sz);
    put(rub, new THREE.CylinderGeometry(0.06, 0.06, 0.035, 10).rotateZ(Math.PI / 2), x + sx * 0.004, R, sz);
    for (let i = 0; i < (cp ? 6 : 8); i++) { const a = (i / (cp ? 6 : 8)) * Math.PI * 2; bx(rub, 0.032, 0.035, 0.05, x + sx * 0.003, R + Math.cos(a) * (R - 0.2), sz + Math.sin(a) * (R - 0.2), a); }
  }
  put(rub, new THREE.CylinderGeometry(0.006, 0.006, 0.9, 4), -W * 0.42, belt + 0.45, -h + 0.5);   // antenna
  for (const [mat, list] of B) { const mesh = new THREE.Mesh(mergeGeo(list), mat); mesh.castShadow = mat !== amber && mat !== red; body.add(mesh); }
  // plates: plain ones are flat colour (no texture); a rear plate with text is a lit canvas, shared by every car with that text
  const pg = new THREE.PlaneGeometry(0.42, 0.21), plain = new THREE.MeshBasicMaterial({ color: '#efeee6' });
  let rm = plain;
  if (plate) {
    const key = plate + '|' + plateColor; let tex = PLATES.get(key);
    if (!tex) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
      c.fillStyle = '#161012'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#3a2a2c'; c.lineWidth = 8; c.strokeRect(6, 6, 244, 116);
      c.font = 'bold 52px Impact, Arial Black, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = plateColor; c.shadowBlur = 18; c.fillStyle = plateColor; c.fillText(plate.toUpperCase(), 128, 66, 236);
      tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; PLATES.set(key, tex);
    }
    rm = new THREE.MeshBasicMaterial({ map: tex });
  }
  const rp = new THREE.Mesh(pg, rm); rp.position.set(0, cp ? 0.52 : 0.55, -h - 0.025); rp.rotation.y = Math.PI; body.add(rp);
  const fp = new THREE.Mesh(pg, plain); fp.position.set(0, 0.3, h + 0.09); body.add(fp);
}

function clipZ(pts, at, dir) {
  const inside = (q) => (q[0] - at) * dir >= 0, out = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) { const k = (at - a[0]) / (b[0] - a[0]); out.push([at, a[1] + (b[1] - a[1]) * k]); }
  });
  return out;
}

/**
 * A character's accessories, in its head's frame (the mannequin head sphere, radius ≈ 0.104, +y up, +z forward); the
 * model rig fits that frame to the model's skull, so hair and hats sit on any head.
 */
function accessories(p) {
  const r = 0.104, grp = new THREE.Group(), std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const n = new THREE.Mesh(geo, mat); n.position.set(x, y, z); n.rotation.set(rx, ry, rz); n.castShadow = true; grp.add(n); return n; };
  const capGeo = (k, cut) => new THREE.SphereGeometry(r * k, 22, 12, 0, Math.PI * 2, 0, Math.PI * cut);
  const hairM = std(p.hairColor, { roughness: 0.9 }), gold = std('#d8b04a', { roughness: 0.25, metalness: 1 });
  const lock = new THREE.ConeGeometry(r * 0.3, r * 0.95, 4); lock.translate(0, r * 0.47, 0); lock.scale(1, 1, 0.45);
  const lockAt = (n, len, w, lift = 0.35) => {   // a flat lock of hair lying on the skull at direction n, falling down and back
    const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, -0.35).normalize(); n.normalize();
    const d = down.clone().addScaledVector(n, -down.dot(n)).normalize().addScaledVector(n, lift).normalize();
    const m = new THREE.Mesh(lock, hairM); m.position.copy(n).multiplyScalar(r * 1.0); m.position.y += r * 0.05; m.quaternion.setFromUnitVectors(up, d);
    m.rotateY(Math.atan2(n.x, n.z)); m.scale.set(w, len, w); m.castShadow = true; grp.add(m); };
  if (p.hair !== 'none' && p.hat === 'none' || p.hair === 'long') {
    if (p.hair === 'locs') { const m = locsHair(r, p.hairColor, p.hairRoot || undefined); m.castShadow = true; grp.add(m); }
    else if (p.hair === 'buzz') add(capGeo(1.03, 0.38), hairM, 0, 0.004, -0.008, -0.3);
    else if (p.hair === 'spiky') {   // anime hair: a cap and flat locks lying on the skull, falling down and back, a fringe over the brow
      add(capGeo(1.07, 0.44), hairM, 0, 0.008, -0.012, -0.32);
      for (let i = 0; i < 11; i++) { const a = -2.4 + (i / 10) * 4.8; lockAt(new THREE.Vector3(Math.sin(a), 0.55, Math.cos(a) * 0.8 - 0.35), 1.1, 1); }   // round the head
      for (let i = 0; i < 5; i++) lockAt(new THREE.Vector3((i - 2) * 0.3, 0.75, 0.62), 0.85, 1.05, 0.5);   // fringe, over the brow
      for (let i = 0; i < 3; i++) lockAt(new THREE.Vector3((i - 1) * 0.35, 0.95, -0.2), 1.2, 1.1, 0.6);    // the crown, a little up
    } else if (p.hair === 'braids') {   // twists / dreads: a cap and thick cords from the scalp, out and down to the jaw
      add(capGeo(1.06, 0.45), hairM, 0, 0.006, -0.01, -0.3);
      const cord = new THREE.CylinderGeometry(r * 0.075, r * 0.06, r * 1.5, 6); cord.translate(0, -r * 0.75, 0);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
        const a = -2.5 + (i / 8) * 5 + row * 0.18, y = 0.25 + row * 0.25, n = new THREE.Vector3(Math.sin(a) * (1 - y * 0.4), y, Math.cos(a) * (1 - y * 0.4) - 0.1).normalize();
        if (n.z > 0.25) continue;   // not over the face (they fall at the sides and the back)
        const m = new THREE.Mesh(cord, hairM); m.position.copy(n).multiplyScalar(r * 1.02);
        const out = new THREE.Vector3(n.x, 0, n.z).normalize(), dir = out.multiplyScalar(0.55 - row * 0.12).add(new THREE.Vector3(0, -1 + row * 0.35, -0.15)).normalize();
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); m.castShadow = true; grp.add(m);
      }
    } else if (p.hair !== 'none') add(capGeo(1.08, 0.44), hairM, 0, 0.008, -0.012, -0.32);
    if (p.hair === 'long') {   // long hair: a straight fringe and side locks framing the face
      for (let i = 0; i < 6; i++) lockAt(new THREE.Vector3((i - 2.5) * 0.24, 0.7, 0.66), 0.95, 1.15, 0.45);
      for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) lockAt(new THREE.Vector3(sx * 0.95, 0.15 - i * 0.2, 0.25 - i * 0.2), 1.9, 1.1, 0.15);
    }
    if (p.hair === 'bun') add(new THREE.SphereGeometry(r * 0.42, 14, 10), hairM, 0, r * 0.95, -r * 0.62);
    if (p.hair === 'long') add(new THREE.CylinderGeometry(r * 1.02, r * 1.25, r * 2.4, 18, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: p.hairColor, roughness: 0.9, side: THREE.DoubleSide }), 0, -r * 0.75, -r * 0.08);
  }
  if (p.hat === 'beanie' || p.hat === 'trapper') {   // a knitted hood: down over the ears, a turned-up rim and a bobble
    const m = std(p.hatColor, { roughness: 1 }), cord = p.hatKnit > 0 ? 0.075 : 0.035; if (p.hatKnit > 0) knitted(m, p.hatKnit, 11, [6.3, 2]);
    add(capGeo(1.14, 0.6), m, 0, r * 0.3, -r * 0.12, -0.42).scale.set(1, 1.05, 1.05);
    add(new THREE.TorusGeometry(r * 1.1, r * 0.13, 8, 26), m, 0, r * 0.3, r * 0.02, Math.PI / 2 - 0.42);
    add(new THREE.SphereGeometry(r * 0.24, 10, 8), m, 0, r * 1.42, -r * 0.42);
    if (p.hat === 'trapper') for (const sx of [-1, 1]) {   // ear flaps down to the jaw, a cord and a tassel hanging from each
      add(new THREE.SphereGeometry(r * 0.5, 12, 10), m, sx * r * 1.0, -r * 0.35, -r * 0.05).scale.set(0.42, 1.25, 0.95);
      add(new THREE.CylinderGeometry(r * cord, r * cord, r * 1.3, 8), m, sx * r * 0.98, -r * 1.35, r * 0.05);
      add(new THREE.ConeGeometry(r * 0.12, r * 0.35, 7), m, sx * r * 0.98, -r * 2.05, r * 0.05);
    }
  } else if (p.hat === 'hood') {   // a sweatshirt's hood, worn up: a soft shell round the head, open at the face, gathered at the neck
    const m = std(p.hatColor, { roughness: 1, side: THREE.DoubleSide }), g = new THREE.SphereGeometry(r * 1.38, 36, 26), q = g.attributes.position, open = 0.62;
    for (let i = 0; i < q.count; i++) {
      let x = q.getX(i) / r, y = q.getY(i) / r, z = q.getZ(i) / r;
      if (z > open) { const k = Math.hypot(x, y) || 1e-6, w = 1.04; x = x / k * w; y = y / k * w * 1.1; z = open + 0.34 - (1.38 - z) * 0.3; }   // the opening's edge, a little ahead
      if (z < 0 && y > 0) { y *= 1.04; z *= 1.12; }                                      // the point at the back
      if (y < 0) y *= 1.5;                                                                // an anime face is long: the opening goes down past the chin
      if (y < -1.1) { const d = -1.1 - y; x *= 1 + d * 0.5; z = z * (1 + d * 0.3) - d * 0.12; y -= d * 0.5; }   // down to the shoulders
      const c = 0.025 * Math.sin(Math.atan2(x, z) * 9 + y * 5); q.setXYZ(i, x * r * (1 + c), y * r, z * r * (1 + c));
    }
    const ix = [...g.index.array], keep = []; for (let i = 0; i < ix.length; i += 3) { let f = 0; for (let j = 0; j < 3; j++) { const v = ix[i + j]; if (q.getZ(v) / r > open + 0.14) f++; } if (f < 3) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(keep); g.computeVertexNormals(); add(g, m, 0, r * 0.05, -r * 0.1);
  } else if (p.hat === 'cap') {
    const m = std(p.hatColor);
    add(capGeo(1.1, 0.42), m, 0, r * 0.08, 0, -0.15);
    add(new THREE.BoxGeometry(r * 1.4, r * 0.06, r * 0.9), m, 0, r * 0.42, r * 1.05, 0.12);
  }
  if (p.hood) {   // a hood lying on the shoulders behind the head
    const m = std(p.hoodColor || '#8a8a90', { roughness: 0.95, side: THREE.DoubleSide });
    add(new THREE.SphereGeometry(r * 1.35, 18, 12, Math.PI * 0.15, Math.PI * 1.7, Math.PI * 0.3, Math.PI * 0.55), m, 0, -r * 1.1, -r * 0.55, 0.3, Math.PI).scale.set(1.05, 0.8, 0.9);
  }
  if (p.glasses === 'shades') { const g = wrapShades(r, { frame: p.glassesFrame || undefined, rim: p.glassesRim, slant: p.glassesSlant }); g.traverse((o) => { o.castShadow = true; }); grp.add(...g.children); }   // two almond lenses in a polished frame
  if (p.glasses === 'sunglasses') {   // wraparound shades: one curved dark lens across the eyes, a thin frame
    add(new THREE.CylinderGeometry(r * 1.13, r * 1.13, r * 0.36, 20, 1, true, -1.0, 2.0), new THREE.MeshStandardMaterial({ color: '#0d0d12', roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide }), 0, r * 0.02, -r * 0.02);
    add(new THREE.CylinderGeometry(r * 1.15, r * 1.15, r * 0.05, 20, 1, true, -1.05, 2.1), std('#d8d8dc', { metalness: 1, roughness: 0.2, side: THREE.DoubleSide }), 0, r * 0.2, -r * 0.02);
  }
  if (p.earrings) for (const sx of [-1, 1]) add(new THREE.TorusGeometry(r * 0.16, r * 0.04, 6, 14), gold, sx * r * 0.98, -r * 0.42, r * 0.02, 0, Math.PI / 2);
  if (p.chain) add(new THREE.TorusGeometry(r * 0.78, r * 0.05, 6, 28), p.chainColor && p.chainColor !== '#d8b04a' ? std(p.chainColor, { roughness: 0.2, metalness: 1 }) : gold, 0, -r * 1.95, -r * 0.05, Math.PI / 2 - 0.55);
  if (p.face === 'anime' && p.eye !== 'cyclops') {   // drawn on the face: flat, unlit, facing out from the skull
    const mats = new Map(), flat = (c) => mats.get(c) || mats.set(c, new THREE.MeshBasicMaterial({ color: c })).get(c), d = p.faceDepth || 1, k = p.eyeSize || 1;   // one material per colour: the face merges into a few meshes
    const disc = new THREE.CircleGeometry(1, 28), up = new THREE.Vector3(0, 0, 1);
    const onFace = (mat, x, y, w, h, out = 0, rot = 0) => {   // x, y: across / up the face (fractions of r) → on the sphere, facing out
      const n = new THREE.Vector3(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).normalize();
      const o = new THREE.Mesh(disc, mat); o.position.copy(n).multiplyScalar(r * (d + out)); o.quaternion.setFromUnitVectors(up, n); o.rotateZ(rot);
      o.scale.set(r * w, r * h, 1); grp.add(o); return o;
    };
    for (const sx of [-1, 1]) {
      const ex = sx * 0.36, ey = 0.02;
      onFace(flat('#fbfaf6'), ex, ey, 0.21 * k, 0.24 * k, 0.0);                      // white
      onFace(flat(p.irisColor), ex - sx * 0.015, ey - 0.02, 0.16 * k, 0.23 * k, 0.012);  // iris: tall, filling the eye
      onFace(flat('#0c0a0c'), ex - sx * 0.015, ey - 0.03, 0.08 * k, 0.12 * k, 0.02);     // pupil
      onFace(flat('#ffffff'), ex + sx * 0.03, ey + 0.08, 0.055 * k, 0.065 * k, 0.03);    // highlight
      onFace(flat('#ffffff'), ex - sx * 0.07, ey - 0.1, 0.025 * k, 0.025 * k, 0.03);     // small highlight
      onFace(flat('#0c0a0c'), ex + sx * 0.01, ey + 0.2 * k, 0.26 * k, 0.07, 0.025, -sx * 0.14);   // upper lash line (thick, over the top of the eye)
      onFace(flat('#0c0a0c'), ex + sx * 0.22 * k, ey + 0.14 * k, 0.07, 0.03, 0.026, -sx * 0.7);  // its flick at the outer corner
      onFace(flat(p.browColor), ex + sx * 0.02, ey + 0.4 * k, 0.17, 0.035, 0.005, -sx * 0.18);   // brow
    }
    // the mouth is its own mesh (not merged): shout opens it, the upper teeth show as it opens
    const mg = mergeGeo([new THREE.CircleGeometry(1, 20), new THREE.PlaneGeometry(1.5, 0.32).translate(0, 0.62, 0.001)]);
    const nMouth = 20 * 3 * 3,   // the disc's vertices (20 triangles, unindexed): lip colour; the rest are the teeth
      col = new Float32Array(mg.attributes.position.count * 3), lip = new THREE.Color('#5a1e1e'), teeth = new THREE.Color('#fbf8f0'), cc = new THREE.Color();
    mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mouth = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ vertexColors: true }));
    const mn = new THREE.Vector3(0, -0.46, Math.sqrt(1 - 0.46 * 0.46)).normalize();
    mouth.position.copy(mn).multiplyScalar(r * d); mouth.quaternion.setFromUnitVectors(up, mn);
    const setShout = (v) => {
      v = Math.max(0, Math.min(1, v || 0));
      mouth.scale.set(r * (0.09 + 0.09 * v), r * (0.02 + 0.23 * v), 1); mouth.position.copy(mn).multiplyScalar(r * d).addScaledVector(mn.clone().cross(new THREE.Vector3(1, 0, 0)).normalize(), -r * 0.06 * v);
      cc.copy(lip).lerp(teeth, Math.min(1, v * 2.5));
      for (let i = 0; i < col.length / 3; i++) { const c = i * 3 < nMouth ? lip : cc; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      mg.attributes.color.needsUpdate = true;
    };
    setShout(0); grp.userData.mouth = mouth; grp.userData.setShout = setShout;
  }
  if (p.eye === 'cyclops') {   // one big eye on the face (the chrome creature)
    const k = p.eyeSize || 1, er = r * 0.58 * k, lid = Math.max(0, Math.min(1, p.lid || 0));
    const ez = r * (0.62 + 0.3 * k) - (lid > 0 ? er * 0.3 : 0), ey = r * 0.18;   // a lidded eye sits deeper in the face
    add(new THREE.SphereGeometry(er, 24, 16), std('#f4f4f2', { roughness: 0.15 }), 0, ey, ez);
    if (p.eyeIris) {   // a coloured iris round the pupil (a flattened disc on the eyeball's front)
      const iris = add(new THREE.SphereGeometry(er * 0.5, 20, 12), std(p.eyeIris, { roughness: 0.2 }), 0, ey, ez + er * 0.87); iris.scale.z = 0.35;
      const pup = add(new THREE.SphereGeometry(er * 0.22, 14, 10), std('#0c0c10', { roughness: 0.1 }), 0, ey, ez + er * 0.95); pup.scale.z = 0.35;
    } else add(new THREE.SphereGeometry(r * 0.2 * k, 12, 10), std('#0c0c10', { roughness: 0.1 }), 0, r * 0.2, r * (0.62 + 0.3 * k) + r * 0.5 * k - (lid > 0 ? er * 0.3 : 0));
    if (lid > 0) {   // the upper lid: a shell over the top of the eyeball down to `lid` (1 = shut), its edge drawn as a dark line, drooping forward
      const th = Math.acos(Math.max(-0.95, Math.min(0.95, 1 - 2 * lid))), lidR = er * 1.05;
      const shell = add(new THREE.SphereGeometry(lidR, 28, 12, 0, Math.PI * 2, 0, th), std(p.lidColor || '#8ccfdc', { roughness: 0.15 }), 0, ey, ez);
      const line = add(new THREE.SphereGeometry(lidR * 1.01, 28, 2, 0, Math.PI * 2, th - 0.06, 0.08), std('#101418', { roughness: 0.5 }), 0, ey, ez);
      shell.rotation.x = line.rotation.x = 0.15;   // tipped forward: the lid comes down over the front, not the top
    }
  }
  if (!grp.children.length) return null;
  // one mesh per material: a full head of hair, a face and a hat cost a few draw calls, not dozens
  const by = new Map(); for (const c of grp.children) { c.updateMatrix(); const g = c.geometry.clone().applyMatrix4(c.matrix); (by.get(c.material) || by.set(c.material, []).get(c.material)).push(g); }
  const out = new THREE.Group();
  for (const [mat, list] of by) { const mesh = new THREE.Mesh(mat.vertexColors && list.length === 1 ? list[0] : mergeGeo(list), mat); mesh.castShadow = !mat.isMeshBasicMaterial; out.add(mesh); }
  if (grp.userData.mouth) { out.add(grp.userData.mouth); out.userData.setShout = grp.userData.setShout; }
  return out;
}

export const PREFABS = {
  sky: {
    label: 'Sky (night ↔ dawn)', category: 'Environment',
    params: { nightTop: P.color('#010305'), nightHorizon: P.color('#05101a'), dawnTop: P.color('#1a1229'), dawnHorizon: P.color('#d95c38'),
      sunColor: P.color('#ffa066'), sunDirection: P.vec3([0, 0.02, -1]), sunRise: P.num(0.05, 0, 0.5), sunSize: P.num(1, 0.1, 4, 0.05), sunHalo: P.num(1, 0, 4, 0.05), reflections: P.num(0, 0, 3, 0.05),
      clouds: P.num(0, 0, 1, 0.01), cloudColor: P.color('#ffffff'), cloudShade: P.color('#77777c'), cloudSize: P.num(1, 0.1, 10, 0.05), cloudSpeed: P.num(0.02, -1, 1, 0.005),
      haze: P.num(0, 0, 1, 0.01), hazeColor: P.color('#f2cfa8'), hazeSize: P.num(1, 0.1, 5, 0.05), height: P.num(1, 0.05, 1, 0.01), bandColor: P.color('#ff3a5a'), bandWidth: P.num(0.08, 0.002, 1, 0.002) },   // sunSize: disc size (1 = default) · sunHalo: glow around it
    // clouds: how much of the sky they cover (0 = none) · cloudColor / cloudShade: lit and dark parts · cloudSize · cloudSpeed: wind
    // reflections: the sky is also mirrored by every lit surface (chrome, glass, wet paint) with this strength (0 = off)
    // haze: warm, dusty air on the sun's side of the sky (hazeColor; hazeSize: how far round it reaches) · height: how high up the top colour is reached (1 = overhead)
    // band (prop, 0..): a strip of light lying on the horizon, bandColor, bandWidth high (share of the sky) · bandWide (prop): × its width
    props: { dawn: 0, band: 0, bandWide: 1, haze: 1 },
    create({ scene, renderer }, p) {
      const u = { dawn: { value: 0 }, sunDir: { value: v3(p.sunDirection).normalize() }, nT: { value: new THREE.Color(p.nightTop) }, nH: { value: new THREE.Color(p.nightHorizon) },
        dT: { value: new THREE.Color(p.dawnTop) }, dH: { value: new THREE.Color(p.dawnHorizon) }, sun: { value: new THREE.Color(p.sunColor) }, sunK: { value: 900 / Math.max(0.01, p.sunSize * p.sunSize) }, halo: { value: p.sunHalo },
        cl: { value: new THREE.Vector4(p.clouds, 1 / p.cloudSize, 0, 0) }, clC: { value: new THREE.Color(p.cloudColor) }, clS: { value: new THREE.Color(p.cloudShade) },
        hz: { value: new THREE.Vector4(p.haze, 1.6 / Math.max(0.05, p.hazeSize), 1 / p.height, 0) }, hzC: { value: new THREE.Color(p.hazeColor) }, bdC: { value: new THREE.Color(p.bandColor) }, bdW: { value: p.bandWidth } };
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform float dawn; uniform vec3 sunDir, nT, nH, dT, dH, sun; uniform float sunK, halo; varying vec3 vDir; uniform vec4 cl, hz; uniform vec3 clC, clS, hzC, bdC; uniform float bdW; ${p.clouds > 0 ? CLOUD_NOISE : ''}
          void main(){ float h = clamp(vDir.y * hz.z, 0.0, 1.0);
            vec3 c = mix(mix(nH, dH, dawn), mix(nT, dT, dawn), pow(h, 0.45));
            float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
            c = mix(c, hzC, hz.x * pow(s, hz.y * 4.) * (1. - .55 * h)); c += bdC * hz.w * exp(-pow(abs(vDir.y) / bdW, 1.4));
            c += sun * (pow(s, sunK) * 6.0 + pow(s, 24.0) * 0.5 * halo) * dawn;
            ${p.clouds > 0 ? `vec3 dv = normalize(vDir); if (dv.y > 0.0) { vec2 q = dv.xz / (dv.y + .16) * 1.5 * cl.y + vec2(cl.z, cl.z * .4);
              float n = clFbm(q + .8 * clNoise(q * .6 + 3.), 5), up = clFbm(q * 1.03 + vec2(.12, .16), 4), a = smoothstep(.72 - .6 * cl.x, 1.05 - .5 * cl.x, n + .16);
              c = mix(c, mix(clS, clC, clamp(.5 + 3.2 * (n - up), 0., 1.)), a * smoothstep(0., .1, dv.y) * .92); }` : ''}
            gl_FragColor = vec4(c, 1.0); }`,
      }));
      mesh.frustumCulled = false;
      mesh.onBeforeRender = (r, sc, cam) => { mesh.matrixWorld.setPosition(cam.position); };   // the sky is always around the camera
      scene.add(mesh);
      const base = v3(p.sunDirection);
      // reflections: the same sky rendered into an environment map (again only when dawn moves noticeably)
      let pmrem = null, env = null, envDawn = -1; const envScene = new THREE.Scene();
      if (p.reflections > 0 && renderer) { pmrem = new THREE.PMREMGenerator(renderer); envScene.add(new THREE.Mesh(mesh.geometry, mesh.material)); }
      return { object: mesh, sunDir: () => u.sunDir.value,   // where the sun is (a key light can follow it)
        update(props, dt = 0) {
          if (dt > 0 && dt < 0.5) u.cl.value.z += dt * p.cloudSpeed; u.dawn.value = props.dawn; u.hz.value.w = Math.max(0, props.band || 0); u.bdW.value = Math.max(0.001, p.bandWidth * (props.bandWide ?? 1)); u.hz.value.x = p.haze * (props.haze ?? 1); u.sunDir.value.set(base.x, base.y + p.sunRise * props.dawn, base.z).normalize();
          if (pmrem && props.visible > 0.5) {
            if (Math.abs(props.dawn - envDawn) > 0.05) { env?.dispose(); env = pmrem.fromScene(envScene, 0, 1, 1000); envDawn = props.dawn; }
            scene.environment = env.texture; scene.environmentIntensity = p.reflections;
          }
        },
        dispose() { if (env && scene.environment === env.texture) scene.environment = null; env?.dispose(); pmrem?.dispose(); } };
    },
  },

  sea: {
    label: 'Sea (turbulent shader)', category: 'Environment',
    params: { deep: P.color('#04121a'), crest: P.color('#175459'), vein: P.color('#730d14'), veinAmount: P.num(0.85, 0, 1),
      dawnTint: P.color('#4d1f0f'), scale: P.num(0.06, 0.005, 0.3, 0.005), speed: P.num(0.06, 0, 1), size: P.num(1600, 100, 4000, 50),
      position: P.vec3([0, 0, 0]), sharpness: P.num(0, 0, 1),
      lightColor: P.color('#ffc477'), lightAt: P.vec3([0, 0, 0]), lightReach: P.num(20, 1, 500, 1), lightFrom: P.entity(''),
      contour: P.num(0, 0, 1, 0.01), lineWidth: P.num(0.12, 0.01, 5, 0.01), relief: P.num(1, 0, 4, 0.05), shine: P.num(0, 0, 4, 0.05),
      web: P.num(0, 0, 1, 0.01), webSize: P.num(12, 0.5, 200, 0.5) },
    // web: 1 = a net of thin bright threads (crest) on dark water, its meshes about webSize m wide; the veins then run along the threads, in pieces, eating them as they widen
    // contour: 1 = the veins become clean closed lines, like a map's contours, of one width (lineWidth, m), on smooth wet ground · relief: how bumpy that ground looks · shine: its wet highlights (in the crest colour)
    // lightFrom: the lamp follows that entity (a car's glow on the ground) instead of staying at lightAt
      // light (prop, 0..): a lamp near the water, at lightAt (m, from the sea's position), reaching lightReach m · sharpness: 0 soft waves … 1 thin bright crests (glossy terrain)
    props: { dawn: 0, light: 0, veinGlow: 1, veins: 1, murk: 0, x: 0, y: 0, z: 0 },   // murk (web): 0 dark water between the threads … 1 it fills with the crest colour, half as bright · x/y/z: offset (m): a small sheet can follow who is under it, its waves stay where they are · veinGlow: brightness of the red veins (pulse it with the music) · veins: their width (1 = thin cracks, 3+ = spreading)
    create({ scene, entities }, p) {
      const mat = new THREE.ShaderMaterial({
        fog: true, defines: { ...(p.contour > 0 && { CONTOUR: 1 }), ...(p.web > 0 && { WEB: 1 }) },
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, dawn: { value: 0 }, glow: { value: 1 }, deep: { value: new THREE.Color(p.deep) },
          crest: { value: new THREE.Color(p.crest) }, vein: { value: new THREE.Color(p.vein) }, veinAmt: { value: p.veinAmount }, tint: { value: new THREE.Color(p.dawnTint) },
          sc: { value: p.scale }, sp: { value: p.speed }, sharp: { value: p.sharpness }, ct: { value: new THREE.Vector4(p.contour, p.lineWidth, p.relief, p.shine) }, vw: { value: 1 }, wb: { value: new THREE.Vector3(p.web, 1 / Math.max(0.5, p.webSize), 0) }, lp: { value: new THREE.Vector4(p.position[0] + p.lightAt[0], p.position[2] + p.lightAt[2], p.lightReach, 0) }, lc: { value: new THREE.Color(p.lightColor) } }]),
        vertexShader: `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
        fragmentShader: `uniform float time, dawn, veinAmt, sc, sp, glow, sharp, vw; uniform vec4 lp, ct; uniform vec3 wb, deep, crest, vein, tint, lc; varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i=0;i<5;i++){ v += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return v; }
#ifdef CONTOUR
float lump(vec2 p){ vec2 q = mat2(.8, .6, -.6, .8) * p; vec2 i = floor(q), f = fract(q), u = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float hill(vec2 p){ p += 1.1 * vec2(lump(p * .8 + 3.7), lump(p * .8 + 27.1)); return lump(p) * .72 + lump(p * 1.9 + 11.3) * .28; }
#endif
void main(){ vec2 p = vW.xz * sc; float t = time*sp;
#ifdef CONTOUR
  float n = ct.x < 1. ? fbm(p + vec2(t, -t*0.7) + fbm(p*0.7 - t)*1.6) : hill(p + vec2(t, -t*0.7));   // all contours: the veins' noise is not needed
#else
  float n = fbm(p + vec2(t, -t*0.7) + fbm(p*0.7 - t)*1.6);
#endif
  vec3 base = mix(deep, crest, smoothstep(mix(0.35, 0.62, sharp), mix(0.85, 0.66, sharp), n));
  float v = 1.0 - smoothstep(0.0, 0.035 * vw, abs(n - 0.52));
  base = mix(base, vein * glow, v*veinAmt);
#ifdef CONTOUR
  { vec2 q = p + vec2(t, -t * .7); const float e = .04; float h = hill(q); vec2 g = vec2(hill(q + vec2(e, 0.)) - h, hill(q + vec2(0., e)) - h) / e;
    vec3 V = normalize(cameraPosition - vW), N = normalize(vec3(-g.x * ct.z, 1., -g.y * ct.z)), H = normalize(V + normalize(vec3(-.5, .8, -.6)));
    float wet = pow(max(dot(N, H), 0.), 26.) * (.25 + 1.1 * smoothstep(.2, .85, fbm(vW.xz * .9 + fbm(vW.xz * .5) * 3.)));
    vec3 c = deep + crest * wet * ct.w;
    float d = abs(h - .5) / max(length(g) * sc, .02), w = ct.y * .5 * vw, aa = max(fwidth(d), 1e-4);   // metres to the line
    c = mix(c, vein * glow, (1. - smoothstep(w, w + aa * 1.5, d)) * veinAmt * min(1., glow * 2.));
    base = mix(base, c, ct.x); }
#endif
#ifdef WEB
  { vec2 q = vW.xz * wb.y; float s = t * 1.5; vec2 w = vec2(fbm(q * .6 + s), fbm(q * .6 + 19.3 - s)) - .5; q += w * 2.2;   // threads: where two slow noises cross their middle, thin and frayed
    float a = 1. - abs(2. * noise(q + s * .4) - 1.), b = 1. - abs(2. * noise(q * 1.7 + 31.7 - s * .5) - 1.), fr = fbm(q * vec2(5., 5.) + w * 9.);
    float far = clamp(1. - fwidth(q.x + q.y) * 1.2, 0., 1.);   // far away the threads are thinner than a pixel: an even tone
    float e = 1. - abs(2. * noise(q * 3.1 + 11.3) - 1.), net = max(max(pow(a, 6.), pow(b, 7.) * .85), pow(e, 8.) * .5) * smoothstep(.12, .75, fr) * 1.35 + .16 * smoothstep(.45, .8, fr); net = mix(.3, net, far);
    vec3 c = mix(deep, crest, clamp(mix(net, .2 + .3 * fr + net * .38, wb.z), 0., 1.));
    float cut = smoothstep(.34, .42, noise(q * 2.1 + 57.)) * smoothstep(.34, .44, fr), r = max(max(a, b * .985), e * .97), lim = 1. - .035 * vw;
    c = mix(c, vein * glow, smoothstep(lim, lim + .015 + (1. - far) * .05, r + (fr - .5) * .1) * cut * veinAmt * smoothstep(.05, .4, vw) * mix(.4, 1., far));
    base = mix(base, c, wb.x); }
#endif
  base += tint * dawn * smoothstep(0.4,0.9,n);
  if (lp.w > 0.) { vec2 l = (vW.xz - lp.xy) / lp.z; base += lc * lp.w * exp(-dot(l, l) * 2.) * (.15 + .9 * smoothstep(.3, .8, n)); }
  gl_FragColor = vec4(base, 1.0);
#include <fog_fragment>
}`,
      });
      mat.side = THREE.DoubleSide;   // also seen from below: a sea overhead
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.size, p.size), mat);
      mesh.rotation.x = -Math.PI / 2; const base = v3(p.position); mesh.position.copy(base); scene.add(mesh);
      return { object: mesh, update(props, dt, t) { mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); mat.uniforms.dawn.value = props.dawn; mat.uniforms.time.value = t; mat.uniforms.glow.value = Math.max(0, props.veinGlow); mat.uniforms.vw.value = Math.max(0.05, props.veins); mat.uniforms.wb.value.z = clamp01(props.murk); mat.uniforms.lp.value.w = Math.max(0, props.light || 0);
        const lamp = p.lightFrom && entities.get(p.lightFrom)?.inst?.anchor?.(); if (lamp) { mat.uniforms.lp.value.x = lamp.x; mat.uniforms.lp.value.y = lamp.z; } } };
    },
  },

  fog: {
    label: 'Fog', category: 'Environment',
    params: { nightColor: P.color('#061015'), dawnColor: P.color('#3a2328'), nightDensity: P.num(0.0075, 0, 0.05, 0.0005), dawnDensity: P.num(0.0045, 0, 0.05, 0.0005) },
    props: { dawn: 0 },
    create({ scene }, p) {
      const fog = new THREE.FogExp2(p.nightColor, p.nightDensity); scene.fog = fog;
      const a = new THREE.Color(p.nightColor), b = new THREE.Color(p.dawnColor);
      // Several fogs can exist (one per place); the visible one is the scene's fog.
      return { object: null, update(props) { if (props.visible > 0.5) scene.fog = fog; fog.color.copy(a).lerp(b, props.dawn); fog.density = lerp(p.nightDensity, p.dawnDensity, props.dawn); }, dispose() { if (scene.fog === fog) scene.fog = null; } };
    },
  },

  look: {
    label: 'Look (bloom · grade)', category: 'Environment',
    // Post-processing for a place. Like fog, several can exist (one per place): the visible one is the scene's look.
    // bloomThreshold: how bright a pixel on screen must be to glow (0..1; 0.8 ≈ near white) · bloomRadius: how wide the glow spreads
    // shadows / highlights: colour the dark / bright parts (white = neutral)
    // lift: the black level and its hue (black = none; a dark teal gives milky film blacks) · gamma: mid-tones (>1 brighter) · temperature: white balance (−1 cool … +1 warm)
    params: { bloomStrength: P.num(0.6, 0, 3), bloomThreshold: P.num(0.8, 0, 1), bloomRadius: P.num(0.8, 0, 1.5),
      saturation: P.num(1, 0, 2), contrast: P.num(1, 0.5, 1.6), shadows: P.color('#ffffff'), highlights: P.color('#ffffff'),
      lift: P.color('#000000'), gamma: P.num(1, 0.5, 2, 0.01), temperature: P.num(0, -1, 1, 0.01),
      grain: P.num(0, 0, 1, 0.01), vignette: P.num(0, 0, 1, 0.01), motionBlur: P.num(0, 0, 2, 0.05),
      halation: P.num(0, 0, 1, 0.01), weave: P.num(0, 0, 1, 0.01), gate: P.num(0, 0, 1, 0.01),
      toon: P.num(0, 0, 1, 0.01), toonSteps: P.num(2, 1, 6, 1), toonShadow: P.num(0.45, 0, 1, 0.01), toonSoft: P.num(0.04, 0, 0.5, 0.01), toonShadeColor: P.color('#ffffff'), toonGradient: P.num(0, 0, 1, 0.01), toonRim: P.num(0, 0, 2, 0.01), toonRimColor: P.color('#ffffff'), toonSpecular: P.num(0, 0, 1, 0.01),
      gloss: P.num(0, 0, 1.5, 0.01), glossSky: P.color('#8fb4dc'), glossHorizon: P.color('#f2e6d0'), glossGround: P.color('#3a3c40'), glossWalls: P.num(0, 0, 4, 0.05),
      wear: P.num(0, 0, 1.5, 0.01), relief: P.num(0, 0, 2, 0.01), sheen: P.num(0, 0, 2, 0.01), dapple: P.num(0, 0, 1, 0.01), dappleSize: P.num(2, 0.1, 20, 0.1),
      occlusion: P.num(0, 0, 1.5, 0.01), occlusionSize: P.num(0.6, 0.05, 5, 0.05), occlusionColor: P.color('#0a1012'),
      outline: P.num(0, 0, 4, 0.1), outlineColor: P.color('#16121a'), outlineTint: P.num(0, 0, 1, 0.01), outlineAlpha: P.num(1, 0, 1, 0.01), outlineDepth: P.num(0.06, 0.005, 0.5, 0.005),
      voidColor: P.color('#ffffff'), washColor: P.color('#ffb428'), flashColor: P.color('#ff3b2c'), voidDepth: P.num(3, 0.2, 100, 0.1), edgeWidth: P.num(26, 1, 80, 1),
      letterbox: P.num(0, 0, 3, 0.01), playBars: P.num(1, 0, 1, 0.01), grainSize: P.num(1, 1, 4, 0.1), grainColor: P.num(0, 0, 1, 0.01), diffusion: P.num(0, 0, 1, 0.01), softEdges: P.num(0, 0, 1, 0.01),
      sunHaze: P.num(0, 0, 1, 0.01), sunHazeColor: P.color('#ffe2b0'), sunHazeDir: P.vec3([0, 0.05, -1]), sunHazeDepth: P.num(300, 1, 5000, 1), sunHazeSpread: P.num(6, 0.5, 64, 0.5), sunHazeHeight: P.num(0, 0, 60, 0.5),
      rays: P.num(0, 0, 2, 0.01), raysColor: P.color('#ffd9a0'), raysSky: P.entity('', 'sky'), raysDir: P.vec3([0, 0.05, -1]), raysLength: P.num(0.7, 0.05, 1, 0.01), raysSpread: P.num(0.5, 0.05, 2, 0.01), raysStreaks: P.num(0.5, 0, 1, 0.01), raysDepth: P.num(8, 0.1, 2000, 0.1) },
    // rays: beams of light from the sun, cut by whatever stands in front of it (needs depth) — raysSky: the sky whose sun they come from (it follows it as it rises or sets), or raysDir: where the light is · raysLength: how far they reach over the picture
    //   raysSpread: how much sky round the sun gives light (picture heights) · raysStreaks: 0 = an even glow, 1 = separate beams · raysDepth: how much air (m) it takes to see them: nearer things stay dark against them · raysColor · prop rays: ×
    // sunHaze: the air glowing towards the sun (needs depth) — sunHazeDir: where the sun is (match sky.sunDirection) · sunHazeDepth: distance (m) at which
    //   the haze is ~63% thick · sunHazeSpread: how tight it gathers round the sun (higher = tighter) · sunHazeHeight: how fast it thins upwards (0 = not at all; ~10 = it hugs the horizon) · sunHazeColor: its colour
    // letterbox: the picture's aspect ratio (2.39 = scope; 0 = the whole screen) — black bars, and gate / vignette / soft edges fit the picture
    // playBars: how closed the bars stay while the player has control (an input sheet is active): 0 = they open (bars mark the watch-only parts), 1 = always
    // grainSize: grain clumps (px; film ≈ 1.6–2.2) · grainColor: grain per colour layer (0 = mono) · diffusion: a mist filter — highlights and
    //   light parts haze softly over their surroundings · softEdges: the lens goes soft and smeared towards the corners
    // voidColor / voidDepth: with the void prop, everything further than voidDepth (m) from the camera — sky included — becomes flat voidColor
    //   (a character on a white page; needs the depth buffer)
    // gloss: car paint mirrors the place (needs toon) — glossSky / glossHorizon / glossGround: its colours · glossWalls: how high the walls on both sides stand (0 = open road, ~1.5 = an alley)
    // wear: stains, rain streaks and grit on buildings and streets · relief: their bumps in the light · sheen: worn floors catching the sky at grazing angles (all need toon)
    // dapple: the sun broken up on them, as through leaves and cables · dappleSize: metres per patch
    // occlusion: contact shadows where things meet (corners, under eaves and cars; needs depth) · occlusionSize: their reach (m) · occlusionColor: what they darken to
    // toon: cel shading (0..1) — the light cut into toonSteps flat bands, the darkest at toonShadow of the colour, toonSoft: band edges
    // toonShadeColor: the shadows' hue · toonGradient: real gradient kept in the bands · toonRim / toonRimColor: rim light · toonSpecular: hard highlights
    // outlineTint: 0 = lines in outlineColor (ink), 1 = a darker shade of what they outline (modern CG lines) · outlineAlpha: how strongly the lines are drawn (0..1)
    // outline: ink lines round shapes (px; needs the depth buffer) in outlineColor, where the depth jumps by more than outlineDepth (relative)
    // grain: film grain (0..1) · vignette: darker corners (0..1) · motionBlur: smear from the camera's own movement (1 ≈ a 180° film shutter)
    // halation: red-orange light bleeding around bright parts (needs bloom) · weave: the film frame drifting in the gate · gate: rounded, burnt frame edges
    props: { bloom: 1, chroma: 1, aberration: 0, leak: 0, toon: 1, void: 0, voidAt: 0, solar: 0, negative: 0, wash: 0, flash: 0, flashX: 0.5, flashY: 0.5, lines: 1, edge: 0, edgeAt: 0, edgeHue: 0.75, edgeX: 1, edgeY: 0, shadow: 1, gloss: 1, dapple: 1, occlusion: 1, sunHaze: 1, rays: 1 },   // shadow: × toonShadow (darker shadows for a while: inside a car) · sunHaze: × the sun's glowing air (down to ~0 as the sun sets)
    // edge: 0..1 a coloured light from behind on whatever stands nearer than edgeAt (m; 0 = voidAt), on the side edgeX / edgeY points to (right / up) · edgeHue: its colour (turns) · param edgeWidth: how far it reaches in (px at 720 lines; needs the depth buffer)
    // solar: 0..1 a solarised print (lights and shadows dark, the middle tones glow) · negative: 0..1 the picture inverted · wash: 0..1 all of it in washColor: a frame or two on a hit
    // lines: how much the outlines show (0 = none): fire and smoke do not cover what is behind them in depth, so its lines would show through
    // flash: a blast or a shot lights up the picture from one point (flashX / flashY: 0..1 from the left / from below): the dark parts turn flashColor, white at its heart; 1 = the shot, 2 = nearly everything burnt out
    // void: 0..1 the far background turns into voidColor · voidAt: overrides voidDepth (m) per shot when > 0 · toon: × the cel shading (fade it in / out) · bloom: multiplier · chroma: × saturation (0 = black and white: drain a section so the next colour lands) · aberration: colour fringe at the edges (0..1), e.g. on a hit · leak: warm light leak (0..1)
    create({ scene, entities }, p) {
      const look = { p, props: null, sun: null };
      return { object: null, update(props) { if (props.visible > 0.5) { look.props = props; look.sun = p.rays > 0 && p.raysSky ? entities.get(p.raysSky)?.inst?.sunDir?.() || null : null; scene.userData.look = look; } }, dispose() { if (scene.userData.look === look) scene.userData.look = null; } };
    },
  },

  lightShaft: {
    label: 'Light shaft (fake volumetric beam)', category: 'Lights',
    // A soft additive cone: a beam of light through haze, without any volumetric rendering (one draw, no lighting).
    // position: where the beam starts (the lamp / the sun gap) · direction: where it points · length, radius (at the far end)
    params: { position: P.vec3([0, 10, 0]), direction: P.vec3([0, -1, 0]), length: P.num(12, 0.5, 400, 0.5), radius: P.num(3, 0.05, 100, 0.05), startRadius: P.num(0.2, 0, 20, 0.05),
      color: P.color('#fff2dc'), intensity: P.num(0.35, 0, 4), dust: P.num(0.4, 0, 1) },   // dust: drifting streaks inside the beam
    props: { glow: 1 },
    create({ scene }, p) {
      const geo = new THREE.CylinderGeometry(p.startRadius, p.radius, p.length, 32, 1, true); geo.translate(0, -p.length / 2, 0);
      const u = { col: { value: new THREE.Color(p.color) }, k: { value: p.intensity }, dust: { value: p.dust }, time: { value: 0 } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: `varying vec3 vN, vV; varying vec2 vUv; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 col; uniform float k, dust, time; varying vec3 vN, vV; varying vec2 vUv;
          void main() {
            float facing = abs(dot(normalize(vN), normalize(vV)));
            float core = pow(facing, 2.0);                       // brighter through the middle of the beam, soft at its edges
            float along = vUv.y * vUv.y;                         // fades out towards the far end (uv.y = 1 at the start)
            float streak = 1.0 - dust + dust * (0.6 + 0.4 * sin(vUv.x * 60.0 + time * 0.7) * sin(vUv.x * 23.0 - time * 0.4 + vUv.y * 6.0));
            gl_FragColor = vec4(col * k * core * along * streak, 1.0);
          }` });
      const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(v3(p.position)); mesh.renderOrder = 3; mesh.frustumCulled = false;
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v3(p.direction).normalize());
      scene.add(mesh);
      return { object: mesh, update(props, dt, t) { u.time.value = t || 0; u.k.value = p.intensity * props.glow; } };
    },
  },

  motes: {
    label: 'Motes (dust · ash · sparks in the air)', category: 'Effects',
    // Hundreds of tiny glowing specks floating in a box, animated on the GPU (one draw call, no per-frame CPU work).
    // rise: m/s upwards (sparks / ash ≈ 0.3–1, dust ≈ 0.02, bubbles 1–2) · drift: sideways sway (m) · twinkle: flicker 0..1
    params: { center: P.vec3([0, 2, 0]), area: P.vec3([20, 4, 20]), count: P.num(300, 1, 4000, 1), size: P.num(0.05, 0.005, 1, 0.005),
      color: P.color('#ffd9a0'), colorB: P.color(''), rise: P.num(0.1, -3, 3, 0.01), drift: P.num(0.3, 0, 5, 0.05), twinkle: P.num(0.5, 0, 1), shape: P.select('dot', ['dot', 'petal']), target: P.entity(''), reach: P.num(1.5, 0.05, 100, 0.05), seed: P.num(1, 1, 999, 1) },
    // target: a body or a thing that stirs them: they part round it and are drawn along in its wake, up to `reach` m away (prop push: how much; a pulse blows them outwards)
    // shape: dot = a glowing speck · petal = a solid curled petal turning in the air (size is its length; twinkle 0)
    props: { glow: 1, push: 1, x: 0, y: 0, z: 0 },   // x/y/z: moves the whole box (e.g. z = car.z to keep petals around a moving car)
    create({ scene, renderer, entities }, p) {
      const n = p.count | 0, pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
      let s = p.seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < n; i++) { pos.set([(r() - 0.5) * p.area[0], r() * p.area[1], (r() - 0.5) * p.area[2]], i * 3); rnd.set([r(), r(), r(), r()], i * 4); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
      const c2 = new THREE.Color(p.colorB || p.color);
      const u = { time: { value: 0 }, glow: { value: 1 }, size: { value: p.size }, h: { value: Math.max(0.01, p.area[1]) }, rise: { value: p.rise }, drift: { value: p.drift }, tw: { value: p.twinkle },
        cA: { value: new THREE.Color(p.color) }, cB: { value: c2 }, px: { value: renderer.getPixelRatio() * renderer.getSize(SIZE).y * 0.5 } };
      const petal = p.shape === 'petal', stir = !!p.target; if (stir) Object.assign(u, { bA: { value: new THREE.Vector3() }, bB: { value: new THREE.Vector3() }, reach: { value: p.reach }, push: { value: 0 } });
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: petal ? THREE.NormalBlending : THREE.AdditiveBlending, defines: { ...(petal ? { PETAL: 1 } : {}), ...(stir ? { STIR: 1 } : {}) },
        vertexShader: `attribute vec4 rnd; uniform float time, size, h, rise, drift, px; varying vec3 vT; varying float vA; varying vec3 vC; uniform vec3 cA, cB; uniform float tw;
          #ifdef STIR
            uniform vec3 bA, bB; uniform float reach, push;
          #endif
          void main() {
            vec3 q = position; float ph = rnd.x * 6.2831;
            q.y = mod(q.y + time * rise * (0.6 + 0.8 * rnd.y), h);
            q.x += sin(time * (0.3 + rnd.z * 0.5) + ph) * drift; q.z += cos(time * (0.25 + rnd.w * 0.5) + ph * 1.3) * drift;
            float edge = smoothstep(0.0, 0.15, q.y / h) * smoothstep(1.0, 0.75, q.y / h);   // fade in and out at the box's floor / ceiling
            vA = edge * (1.0 - tw + tw * (0.5 + 0.5 * sin(time * (2.0 + rnd.w * 5.0) + ph)));
            vC = mix(cA, cB, rnd.z);
            #ifdef STIR   // from where the body is (bA) back to where it was a moment ago (bB): parted round it, dragged along behind it
              vec3 w = bA - bB; float s = clamp(dot(q - bB, w) / max(dot(w, w), 1e-5), 0.0, 1.0); vec3 o = q - (bB + w * s); o.y *= 0.55;
              float l = length(o), k = exp(-l * l / (reach * reach)), sp = min(1.0, length(w) / reach);
              vec3 n = o / max(l, 1e-3), sw = cross(vec3(0.0, 1.0, 0.0), n);
              q += push * k * (n * reach * 0.55 + (w * 0.45 * s + (sw * sin(ph + time * 1.7) * 0.35 + vec3(0.0, 0.3 * rnd.y, 0.0)) * reach) * sp); vA *= 1.0 + 0.9 * k * sp * min(push, 1.0);
            #endif
            vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(size * (0.6 + 0.8 * rnd.y) * px * projectionMatrix[1][1] / -mv.z, 1.0, ${petal ? '420.0' : '48.0'});
            vT = vec3(ph + time * (rnd.w - 0.5) * 2.4, time * (0.5 + rnd.y) + ph * 2.0, rnd.w);   // petal: turn in the picture, flutter, shape
          }`,
        fragmentShader: `uniform float glow; varying vec3 vT; varying float vA; varying vec3 vC;
          void main() { vec2 d = gl_PointCoord - 0.5;
            #ifdef PETAL
              float c = cos(vT.x), s = sin(vT.x), tip = sin(vT.y); d = mat2(c, -s, s, c) * d * 2.1;
              d.x /= 0.25 + 0.75 * abs(tip); d.x += (vT.z - 0.5) * 0.7 * (d.y * d.y - 0.3);                       // seen edge-on as it flutters; curled
              float w = 0.72 * sqrt(max(0.0, 1.0 - d.y * d.y)) * (0.62 + 0.38 * d.y), notch = 0.16 * smoothstep(0.22, 0.0, abs(d.x)) * step(0.0, d.y);
              float in1 = smoothstep(0.0, 0.05, w - abs(d.x)) * smoothstep(1.0 - notch, 0.94 - notch, d.y);
              if (in1 * vA < 0.02) discard;
              float lit = (tip > 0.0 ? 1.0 : 0.62) * (0.72 + 0.4 * smoothstep(-0.9, 0.9, d.y + d.x * 0.6)) - 0.14 * smoothstep(0.05, 0.0, abs(d.x));   // its dark side, a vein
              gl_FragColor = vec4(vC * glow * lit, in1 * vA); return;
            #endif
            float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vC * glow * a * a * vA, 1.0); }` });
      const pts = new THREE.Points(geo, mat), home = v3(p.center).add(new THREE.Vector3(0, -p.area[1] / 2, 0)); pts.position.copy(home); pts.frustumCulled = false; pts.renderOrder = 4;
      const now = new THREE.Vector3(), was = new THREE.Vector3(); let seen = null;
      scene.add(pts);
      return { object: pts, update(props, dt, t) {
        pts.position.set(home.x + (props.x || 0), home.y + (props.y || 0), home.z + (props.z || 0));
        if (!pts.visible) return;
        if (stir) {
          const e = entities.get(p.target), at = (e?.props?.visible ?? 1) > 0.5 && (e?.inst?.anchor?.('chest') || e?.inst?.object?.getWorldPosition(now));
          if (at) { now.copy(at); const d = seen == null ? 9 : t - seen; if (d < 0 || d > 0.4 || now.distanceTo(was) > p.reach * 8) was.copy(now); else was.lerp(now, 1 - Math.exp(-d / 0.55)); seen = t; u.bA.value.copy(now).sub(pts.position); u.bB.value.copy(was).sub(pts.position); }
          else seen = null; u.push.value = at ? Math.max(0, props.push) : 0;
        }
        u.time.value = t || 0; u.glow.value = props.glow; u.px.value = renderer.getPixelRatio() * renderer.getSize(SIZE).y * 0.5;   // (asking the canvas itself would make the browser lay out the page, every frame)
      } };
    },
  },

  steppedTower: {
    label: 'Stepped tower (brutalist)', category: 'Architecture',
    params: { position: P.vec3([0, -4, -120]), levels: P.num(16, 1, 60, 1), baseWidth: P.num(34, 2, 200, 0.5), shrink: P.num(1.7, 0, 10, 0.1),
      levelHeight: P.num(6.5, 0.5, 30, 0.5), color: P.color('#6d0f1b'), windowColor: P.color('#ff8a7a'), windowsEvery: P.num(2, 0, 10, 1), wear: P.num(0, 0, 1, 0.01) },
    // wear: stains, streaks and pores on the stone · glow: window brightness multiplier · emissive: the concrete itself glows (0..1) · x/y/z: offset (m), e.g. rising from the ground
    props: { glow: 1, emissive: 0, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const g = new THREE.Group(); g.position.copy(v3(p.position)); scene.add(g);
      const mat = matter(new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.95, emissive: p.color, emissiveIntensity: 0 }), { wear: p.wear, grain: 2.5 }), win = new THREE.MeshBasicMaterial({ color: p.windowColor });
      const winBase = new THREE.Color(p.windowColor);
      for (let i = 0; i < p.levels; i++) {
        const w = Math.max(1, p.baseWidth - i * p.shrink), d = w * (i % 2 ? 0.86 : 1);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, p.levelHeight, d), mat);
        m.position.y = i * p.levelHeight + p.levelHeight / 2; m.rotation.y = (i % 3) * 0.06; g.add(m);
        if (p.windowsEvery && i % p.windowsEvery === 0) { const r = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.25, 0.2), win); r.position.set(0, m.position.y + 1.2, d / 2 + 0.11); g.add(r); }
      }
      const base = g.position.clone();
      return { object: g, update(props) { g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); win.color.copy(winBase).multiplyScalar(Math.max(0, props.glow)); mat.emissiveIntensity = Math.max(0, props.emissive); } };
    },
  },

  causeway: {
    label: 'Stepped causeway', category: 'Architecture',
    params: { start: P.vec3([0, 0, -100]), slabs: P.num(70, 1, 400, 1), slabLength: P.num(3.2, 0.5, 20, 0.1), width: P.num(5.2, 1, 40, 0.1),
      stepWidth: P.num(1, 0, 10, 0.1), color: P.color('#7e5258'), height: P.num(0.5, 0.05, 5, 0.05), glowColor: P.color(''),
      wear: P.num(0, 0, 1, 0.01), stainColor: P.color('#5a0508'), wet: P.num(0, 0, 1, 0.01) },   // glowColor empty = the stone's own colour · wear: worn stone, dark streaks along it · wet: puddles that mirror the horizon
    props: { glow: 0, stain: 0 },   // stain 0..1: the stone turns stainColor · glow: the stone lights up (0..1) — e.g. on the kick
    create({ scene }, p) {
      const cmat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.92, emissive: p.glowColor || p.color, emissiveIntensity: 0 });
      if (p.wear > 0) { cmat.onBeforeCompile = (sh) => { sh.uniforms.uWear = { value: p.wear };
        sh.vertexShader = 'varying vec3 vWear;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;');
        sh.fragmentShader = `uniform float uWear; varying vec3 vWear;
float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vec2(vWear.x + (wn(vWear.xz * vec2(.5, .12)) - .5) * 1.6, vWear.z); float a = wn(q * vec2(5., .22)) * .6 + wn(q * vec2(13., .6)) * .4, b = wn(q * vec2(1.6, .09) + 40.), c = wn(q * vec2(.5, .35) + 9.);
  float d = smoothstep(.5, .75, a) * .5 + smoothstep(.62, .74, b) * smoothstep(.4, .7, a) * .8 + (c - .5) * .5; diffuseColor.rgb *= clamp(1. - uWear * d, .08, 1.3); }`); };
        cmat.customProgramCacheKey = () => 'causeway-wear'; }
      matter(cmat, { wet: p.wet });
      const stone = new THREE.Color(p.color), stained = new THREE.Color(p.stainColor);
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cmat, p.slabs * 2);
      mesh.receiveShadow = true;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s0 = v3(p.start);
      for (let i = 0; i < p.slabs; i++) {
        const z = s0.z + i * p.slabLength, w = p.width + (i % 2) * p.stepWidth;
        m4.compose(new THREE.Vector3(s0.x, s0.y + p.height / 2, z), q, new THREE.Vector3(w, p.height, p.slabLength)); mesh.setMatrixAt(i * 2, m4);
        // Side step: its top sits 6 cm above sea level (y=0) — a top face exactly at 0 z-fights with the sea and "pops".
        m4.compose(new THREE.Vector3(s0.x, s0.y - 0.24, z), q, new THREE.Vector3(w + 3.3 - (i % 3) * 0.9, 0.6, p.slabLength * 0.94)); mesh.setMatrixAt(i * 2 + 1, m4);
      }
      scene.add(mesh);
      return { object: mesh, update(props) { cmat.emissiveIntensity = Math.max(0, props.glow); cmat.color.copy(stone).lerp(stained, clamp01(props.stain)); } };
    },
  },

  path: {
    label: 'Path (straight line)', category: 'Motion',
    params: { start: P.vec3([0, 0.5, -70]), direction: P.vec3([0, 0, 1]), show: P.bool(false) },
    props: {},
    create({ scene }, p) {
      const o = v3(p.start), d = v3(p.direction).normalize();
      let line = null;
      if (p.show) { line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([o, o.clone().addScaledVector(d, 200)]), new THREE.LineBasicMaterial({ color: 0x00ffaa })); scene.add(line); }
      return { object: line, at: (dist, out = new THREE.Vector3()) => out.copy(o).addScaledVector(d, dist), heading: Math.atan2(d.x, d.z) };
    },
  },

  character: {
    label: 'Character (humanoid; optional rigged .glb model)', category: 'Characters',
    params: { skin: P.color('#d9bfae'), scale: P.num(1, 0.3, 3), headwear: P.select('none', ['none', 'blindfold', 'mask']), headwearColor: P.color('#1a1a1a'),
      eyeColor: P.color('#ff2a2a'), path: P.entity('', 'path'), start: P.num(30, -1000, 1000, 0.5), leader: P.entity('', 'character'),
      position: P.vec3([0, 0, 0]), facing: P.num(0, -360, 360, 1), castShadow: P.bool(true),   // position/facing: used when there is no path
      roughness: P.num(0.78, 0, 1), metalness: P.num(0, 0, 1), shards: P.num(0, 0, 400, 1), bandLine: P.color(''), model: P.model(''), shirt: P.color(''), pants: P.color(''), shoes: P.color(''), gloves: P.color(''), sleeves: P.select('short', ['long', 'short', 'none']), loose: P.num(0, 0, 0.12, 0.005),
      hair: P.select('none', ['none', 'short', 'buzz', 'spiky', 'braids', 'locs', 'bun', 'long']), hairColor: P.color('#1b1512'), hat: P.select('none', ['none', 'beanie', 'trapper', 'cap', 'hood']), glasses: P.select('none', ['none', 'sunglasses', 'shades', 'oval']), hood: P.bool(false), hoodColor: P.color('#8a8a90'), hatColor: P.color('#e0b21c'), hatKnit: P.num(0, 0, 2, 0.05),
      ride: P.entity('', 'vehicle'), seat: P.vec3([0.38, 0.42, 0.1]), ride2: P.entity('', 'vehicle'), seat2: P.vec3([-0.38, 0.42, 0.1]), earrings: P.bool(false), chain: P.bool(false), chainColor: P.color('#d8b04a'), eye: P.select('normal', ['normal', 'cyclops']), eyeSize: P.num(1, 0.3, 3, 0.05), face: P.select('none', ['none', 'anime']), headScale: P.num(1, 0.6, 1.8, 0.01), slim: P.num(0, 0, 1, 0.01), irisColor: P.color('#5a3320'), faceDepth: P.num(1, 0.7, 1.4, 0.01), browColor: P.color('#1b1512'), clip: P.model(''), clipClock: P.select('song', ['song', 'distance']), clipRoot: P.select('full', ['full', 'inPlace']), clip2: P.model(''), modelHeadwear: P.select('model', ['model', 'procedural']), hold: P.select('none', ['none', 'shotgun', 'pistol', 'bat', 'phone', 'cup']), holdOffset: P.vec3([0, 0, 0]), holdTurn: P.vec3([0, 0, 0]), rimColor: P.color(''), rimStrength: P.num(0.6, 0, 3), scatter: P.num(0, 0, 1),
      glitter: P.num(0, 0, 3, 0.05), glitterColor: P.color('#dcecff'), glitterColorB: P.color('#ffe08a'), glitterSize: P.num(1, 0.2, 6, 0.05), ponytail: P.num(0, 0, 1.5, 0.01), ponytailColor: P.color('#0d0f16'), ponytailWidth: P.num(0.028, 0.005, 0.12, 0.001), ponytailFray: P.num(0, 0, 1, 0.05), ponytailSticks: P.bool(false), tails: P.num(0, 0, 2, 0.01), tailsWidth: P.num(0.045, 0.005, 0.3, 0.005),
      silverColor: P.color('#dff2ff'), silverTint: P.color('#f0a9bd'), glassesColor: P.color('#c8102a'), glassesFit: P.vec3([0, 0.065, 0.1]), glassesSize: P.num(1, 0.3, 3, 0.05),
      floor: P.entity('', 'terrain'), refine: P.num(0, 0, 2, 1), anatomy: P.num(0, 0, 2.5, 0.05), surface: P.select('plain', SURFACES), surfaceAmount: P.num(1, 0, 1, 0.05), shine: P.num(0, 0, 2, 0.05), clipSmooth: P.num(0, 0, 0.3, 0.01), routine: P.text(''), routineGap: P.num(1.6, 0.1, 10, 0.05) },
    // routine: a dance written as key postures, looped on the body's own clock (see routine.js for the format; for a body with no clip) · routineGap: seconds from the last posture back to the first
    //   prop: routineMix (0..1)
    // clock (prop): the body's own time in seconds, for its clips, routine, breathing and fingers (−1 = the piece's): held at a value it is frozen, bound to a slowed t it moves in slow motion
    // floor: a terrain this one stands on (its height is added to position / lift)
    // refine: the model cut finer along its own curves (1 = × 4 triangles, 2 = × 16) · anatomy: collarbones, back, belly, knees, calves worked into it (1 = natural; use with refine 1+)
    // surface: what the body is made of (skin | stone | metal | marble), surfaceAmount how much of it · shine: it mirrors the place (its fog and ambient light), most of all with metalness · clipSmooth (s): takes the steps out of clips stored at few frames per second (≈ 0.07 for 15 a second)
    // handL / handR (props): how closed the fingers are, −1 = as modelled, 0 straight … 1 a fist · overlap (s): forearms, hands and head arrive a little after the body (≈ 0.06)
    // ground (0..1): lets the body down (or up) until its lowest foot stands on the floor, whatever the pose or clip does
    // glitter: the skin covered in flakes that flash as the body turns (glitterColor, some of glitterColorB; skin = the dark under them; glitterSize: how big, 2+ = sequins to be seen from close) · ponytail: its length in m, hung from the back of the head (needs a model)
    // silver (prop, 0..1; needs glitter): the skin turns into crumpled silver foil (silverColor from above, silverTint from below and on the edges)
    // ponytailWidth (m) · ponytailFray 0..1: loose strands that spread towards the tip · ponytailSticks: two hair sticks through the knot
    //   hairX / hairY / hairZ (props): a push on the ponytail (m/s², the body's own axes: x to its left, y up, z ahead) — a short strong one is a whip (≈ 60–150 for 0.1 s)
    // tails: the blindfold's two loose ends, this long (m; needs a model): cloth that trails when she runs and swings when she turns · tailsWidth (m)
    //   props: tail (0..1, how much of them shows) · windX / windY / windZ: a wind on them (m/s², in the world)
    // glasses oval: small oval lenses (glassesColor), worn by any model with a head bone; glassesFit: across, up, forward from the head bone (m), glassesSize
    // rimColor: light on the silhouette's edge (empty = none) · scatter: warm light bleeding through the skin where the light turns away (0 = off)   // roughness/metalness: low + high = glossy statue · shards: pieces it breaks into (shatter) · bandLine: paints the blindfold as a road (line colour; empty = plain)
    // ride: a vehicle the character travels in (or on) — seat: where, in the car's own axes (x = to its left, y = up, z = ahead;
    //   driver ≈ [0.38, 0.42, 0.1], passenger [-0.38, …], back seat z ≈ -0.75); x / lift / z and turn still move it from there · sit 0..1: seated pose
    //   riding (prop): 1 = in ride / seat (default), 2 = in ride2 / seat2 (changing cars), 0 = free (its own position / path: out of the car)
    // outfit (needs a model): shirt / pants / shoes / gloves colours painted on the body by bone (empty = skin), sleeves long | short | none · loose: how far the shirt and trousers stand off the body (m; 0 = skin-tight, 0.03 = a sweatshirt)
    // headScale: head size (anime ≈ 1.15–1.3) · slim 0..1: slimmer neck, waist, arms and legs (needs a model)
    // face anime: big drawn eyes (irisColor, two highlights), brows (browColor) and a mouth line, unlit like a cel; faceDepth: how far out
    //   on the skull they sit (1 = on the head's sphere; more if they sink into the face, less if they float) · eyeSize scales the eyes
    // hair none | short | buzz | spiky (anime locks) | braids (twists) | locs (short, curled, dark at the root) | bun | long (fringe and side locks) (hairColor)
    // hat … | trapper (beanie with ear flaps and tassels) · glasses sunglasses (one wraparound lens) | shades (two almond lenses, silver frame) · hood (hoodColor): a hood on the shoulders · hat none | beanie | cap (hatColor) · hatKnit: wool stitches on a beanie or trapper hat (0 = smooth) · earrings, chain (gold) · eye normal | cyclops (one big eye, eyeSize)
    // model: a rigged character (.glb, Mixamo skeleton) worn over the procedural body — every pose/prop still applies; its "headwear" mesh takes headwearColor
    // clip: an animation (.glb, Mixamo, retargeted) played on the model — clipMix 0..1 blends it over the pose, clipSpeed, clipOffset: its time is (t - clipOffset) × clipSpeed
    //   clipClock distance: t is the metres walked instead of the song time (steps follow the speed: clipSpeed = clip seconds per metre)
    // modelHeadwear procedural: hide the model's own headwear and wear the procedural blindfold / mask instead (road paint, things on the head)
    //   clipRoot inPlace: drop the clip's horizontal hip travel (walks and runs — the path already moves the character)
    // speed: m/s along the path (no leader) · offset: metres relative to the leader · run: -1 = automatic from speed
    props: { routineMix: 1, clock: -1, tail: 1, windX: 0, windY: 0, windZ: 0, handL: -1, handR: -1, overlap: 0, ground: 0, clipMix: 1, clipSpeed: 1, clipOffset: 0, speed: 0, offset: 0, run: -1, turn: 0, caught: 0, reach: 0, lateral: 0, lift: 0, armL: 0, armR: 0, legL: 0, legR: 0, legOutL: 0, legOutR: 0, bend: 0, lean: 0, x: 0, z: 0, scale: 1, shatter: 0, hug: 0, bandGlow: 1, shade: 1, bandUnroll: 0, bandPivot: 0, bandStretch: 1, bandShift: 0, punchL: 0, punchR: 0, crouch: 0, spread: 0, pitch: 0, flip: 0, sit: 0, riding: 1, guard: 0, windL: 0, windR: 0, recoil: 0, look: 0, tuck: 0, flail: 0, reachUp: 0, kick: 0, shout: 0, aim: 0, headPitch: 0, alive: 0, pant: 0, clip2Mix: 0, clip2Speed: 1, clip2Offset: 0, silver: 0, hairX: 0, hairY: 0, hairZ: 0 },   // clip2: a second animation clip (song time) blended over the first by clip2Mix (0..1; clip2Speed, clip2Offset) — a run that settles into an idle ·
    // pant (0..1): with alive, the breathing quickens and deepens (out of breath) · alive (0..1): on top of the pose or clip, she breathes, shifts her weight and her head drifts (a held pose that isn't frozen) ·
    // headPitch: on top of the animation clip, the head (and a little the neck) bows to look down (+, radians) or up (−) ·
    // holdOffset (m) / holdTurn (degrees): where a phone or a cup sits in the right hand, in the hand bone's frame · shout: the anime mouth opens (0..1) · aim: the held item turns from across the fist (0, carried) to along the forearm (1, pointing where the arm points)
    // punchL/punchR: that arm thrown forward · crouch: knees bent, hips low · spread: arms wide · pitch: tips forward round the hips (1 = flat, a dive) · flip: turns of a forward somersault
    // shade: skin brightness (1 = as lit, 0 = black: a body fading into the dark while its blindfold still shines)
    // bandGlow: how bright the road paint on the blindfold shines (needs bandLine; 1 = as painted)
    // bandUnroll: the road-painted blindfold comes off the head and straightens into a road (0 = round the head, 1 = straight),
    // opening round bandPivot (the angle a car on the band is at: x = 0.1135·sin a, z = 0.1245·cos a, so it stays on the road);
    // bandStretch: the road's length in blindfold lengths (it runs on ahead and behind) · bandShift: slides the road paint along it (blindfold lengths; 1/32 = one dash)
    // shatter: seconds since it broke into pieces (0 = whole; needs shards > 0), e.g. t - pursuit.hitT · hug 0..1: arms round someone in front
    // armL/armR: -1 phone … 0 rest … 1 raised · legL/legR: + forward, - back · legOutL/legOutR: open to the side (0..1) · bend: forward · lean: sideways tilt (-1..1) · x/z: offset (m) · scale   // lateral: metres to the right of the path · lift: metres up
    create({ scene, entities, model, id }, p) {
      const m = new Mannequin({ skin: skinMaterial(p), scale: p.scale,
        headwear: p.headwear === 'none' ? null : p.headwear, headwearMat: new THREE.MeshStandardMaterial({ color: p.headwearColor, roughness: 0.8 }), eyeColor: p.eyeColor, bandLine: p.bandLine });
      scene.add(m.root);
      m.root.traverse((n) => { if (n.isMesh) n.castShadow = p.castShadow; });
      let rig = null;
      const g = p.model && model?.(p.model);
      const dressed = g && (p.shirt || p.pants || p.shoes || p.gloves || p.hair !== 'none' || p.hat !== 'none' || p.earrings || p.chain || p.eye === 'cyclops' || p.face === 'anime' || p.hood || p.glasses === 'sunglasses' || p.glasses === 'shades');
      const acc = dressed ? accessories(p) : null;
      const outfit = dressed ? { skin: p.skin, shirt: p.shirt, pants: p.pants, shoes: p.shoes, gloves: p.gloves, sleeves: p.sleeves, loose: p.loose || 0, accessories: acc } : null;
      if (g) try { rig = new ModelRig(g.scene, m, { refine: p.refine || 0, anatomy: p.anatomy || 0, outfit, headScale: p.headScale ?? 1, slim: p.slim || 0, smoothFace: p.face === 'anime', body: m.head.material, headwear: new THREE.MeshStandardMaterial({ color: p.headwearColor, roughness: 0.7, side: THREE.DoubleSide }), castShadow: p.castShadow, showHeadwear: p.headwear !== 'none', ownHeadwear: p.modelHeadwear !== 'procedural' }); } catch (e) { console.warn(`character model "${p.model}":`, e.message); }
      if (p.glitter > 0) fitGlitter(m.head.material, rig?.model, p.glitterSize);
      if (rig?.unit && m.head.material.userData.unit) m.head.material.userData.unit.value = rig.unit;
      const held = heldItem(p.hold); if (held) m.R.hand.add(held);   // in the right fist (placed on the model's hand bone each frame)
      let handBone = null, headBone = null, neckBone = null;
      let chestBone = null, spineBone = null;
      rig?.model.traverse((n) => { if (!n.isBone) return; if (/RightHand$/.test(n.name)) handBone = n; else if (/Head$/.test(n.name)) headBone = n; else if (/Neck$/.test(n.name)) neckBone = n; else if (/Spine2$/.test(n.name)) chestBone = n; else if (/Spine$/.test(n.name)) spineBone = n; });
      const tail = p.ponytail > 0 && headBone ? new Ponytail(m.root, { color: p.ponytailColor, length: p.ponytail, width: p.ponytailWidth, fray: p.ponytailFray, sticks: p.ponytailSticks }) : null;
      const tails = p.tails > 0 && headBone ? new BandTails(m.root, { color: p.headwearColor, length: p.tails, width: p.tailsWidth, shadow: p.castShadow }) : null;
      const ovals = p.glasses === 'oval' && headBone ? new OvalGlasses(m.root, { color: p.glassesColor, fit: p.glassesFit, size: p.glassesSize }) : null;
      const seed = [...String(id || p.model || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) / 997 * 6.283;   // each body breathes out of step
      const hq = new THREE.Quaternion(), hq2 = new THREE.Quaternion(), hq3 = new THREE.Quaternion(), hv = new THREE.Vector3(), hs = new THREE.Vector3();
      const holdQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.holdTurn || [0, 0, 0]).map((d) => d * Math.PI / 180)));
      const routine = p.routine ? new Routine(p.routine, p.routineGap) : null, soles = {}; let step = null;
      const turned = new Map(), hands = rig ? new Hands(rig.model, seed) : null, feet = [];
      if (rig) { rig.model.updateMatrixWorld(true); rig.model.traverse((n) => { if (n.isBone && /(Foot|ToeBase|Toe_?End)$/.test(n.name)) feet.push([n, m.root.worldToLocal(n.getWorldPosition(new THREE.Vector3())).y]); }); }   // how high each sits when it stands on the floor
      let clip = null;
      const cg = rig && p.clip && model?.(p.clip);
      if (cg) try { clip = new ClipPlayer(rig, cg, { inPlace: p.clipRoot === 'inPlace' }); } catch (e) { console.warn(`character clip "${p.clip}":`, e.message); }
      let clip2 = null; const cg2 = rig && p.clip2 && model?.(p.clip2);
      if (cg2) try { clip2 = new ClipPlayer(rig, cg2, { inPlace: true }); } catch (e) { console.warn(`character clip2 "${p.clip2}":`, e.message); }
      const shards = p.shards > 0 ? makeBurst(scene, { count: p.shards | 0, color: p.skin, colorB: p.headwearColor, size: 0.32, speed: 3.5, life: 3, gravity: -3, unlit: false, seed: p.shards }) : null;
      const turnBone = (b, axis, ang) => {   // rotate a bone about a world axis, on top of what it already does
        if (!b || !ang) return; b.updateWorldMatrix(true, false); if (!turned.has(b)) turned.set(b, b.quaternion.clone());
        const w = b.getWorldQuaternion(hq).premultiply(hq3.setFromAxisAngle(axis, ang));
        b.quaternion.copy(b.parent.getWorldQuaternion(hq2).invert().multiply(w));
      };
      if (rig && routine) for (const s of ['Left', 'Right']) { const f = feet.find(([n]) => n.name.endsWith(s + 'Foot'))?.[0]; if (f) soles[s] = { foot: f, at: m.root.worldToLocal(f.getWorldPosition(new THREE.Vector3())) }; }
      /** A routine's feet: toes pointed, and the foot she stands on stays where it is. */
      const footwork = (st) => {
        for (const [s, side, point] of [['Left', m.L, st.pointL], ['Right', m.R, st.pointR]]) if (point && soles[s]) { rig.model.updateWorldMatrix(true, true); turnBone(soles[s].foot, hs.set(1, 0, 0).applyQuaternion(side.knee.getWorldQuaternion(hq2)).clone(), point * Math.PI / 180); }
        if (!soles.Left || !soles.Right) return; rig.model.updateWorldMatrix(true, true);
        const off = new THREE.Vector3(); for (const [s, w] of [['Left', 1 - st.stand], ['Right', st.stand]]) off.addScaledVector(m.root.worldToLocal(soles[s].foot.getWorldPosition(hv)).sub(soles[s].at), w);
        rig.hips.getWorldPosition(hv); m.root.worldToLocal(hv); hv.x -= off.x * st.mix; hv.z -= off.z * st.mix; rig.hips.position.copy(rig.hips.parent.worldToLocal(m.root.localToWorld(hv)));
      };
      const inst = {
        object: m.root, dist: p.start, vel: 0, travel: 0,
        dispose() { tail?.dispose(); tails?.dispose(); ovals?.dispose(); if (shards) { shards.mesh.parent?.remove(shards.mesh); shards.mesh.geometry.dispose(); shards.mesh.material.dispose(); } },
        reset() { inst.dist = p.start; inst.vel = 0; inst.travel = 0; },
        step(props, dt) {                        // simulation (also during fast-forward)
          const before = inst.dist;
          const lead = p.leader && entities.get(p.leader)?.inst;
          if (lead) inst.dist = lead.dist + props.offset; else inst.dist += props.speed * dt;
          inst.vel = dt > 0 ? (inst.dist - before) / dt : inst.vel;
          m.stride(Math.abs(inst.dist - before), p.scale * 1.6); inst.travel += Math.abs(inst.dist - before);
          inst.place(props);
        },
        place(props) {                           // position on the path (needed by shots during simulation too)
          const rv = Math.round(props.riding ?? 1), car = rv > 0 && entities.get(rv === 2 ? p.ride2 : p.ride);
          if (car?.inst) {   // in the car's frame: placed after the car this frame, so it never lags behind its seat
            car.inst.place(car.props); car.inst.object.updateWorldMatrix(true, false);
            const st = (rv === 2 ? p.seat2 : p.seat) || [0, 0, 0];
            m.root.position.set(st[0] + (props.x || 0), st[1] + (props.lift || 0), st[2] + (props.z || 0)); car.inst.carry(m.root.position, m.root.quaternion); m.root.rotateY(Math.PI * (props.turn || 0)); m.root.rotateZ(-(props.lean || 0) * 0.9);
            m.root.scale.setScalar(props.scale ?? 1); return;
          }
          const path = entities.get(p.path)?.inst;
          if (!path) {
            m.root.position.set(p.position[0] + (props.x || 0), p.position[1] + (props.lift || 0), p.position[2] + (props.z || 0));
            m.root.rotation.y = (p.facing * Math.PI) / 180 + Math.PI * props.turn;
          }
          m.root.rotation.z = -(props.lean || 0) * 0.9;
          m.root.scale.setScalar(props.scale ?? 1);
          if (path) {
            path.at(inst.dist, m.root.position); m.root.rotation.y = path.heading + Math.PI * props.turn;
            m.root.position.x += Math.cos(path.heading) * (props.lateral || 0); m.root.position.z -= Math.sin(path.heading) * (props.lateral || 0);
            m.root.position.y += props.lift || 0;
          }
          if (p.floor) { const h = entities.get(p.floor)?.inst?.heightAt?.(m.root.position.x, m.root.position.z); if (Number.isFinite(h)) m.root.position.y += h; }
        },
        update(props, dt, t) {                   // presentation
          if (props.clock >= 0) t = props.clock;
          for (const [b, q] of turned) b.quaternion.copy(q); turned.clear();   // last frame's breathing and head drift come off first: a bone no clip writes (a posed body's head) would wind itself round
          inst.place(props);
          if (p.bandLine && m.band?.material) m.band.material.emissiveIntensity = 1.2 * Math.max(0, props.bandGlow ?? 1);
          if (m.strip) {   // straight and true in the world: unrolled at the scale it is seen at
            if (props.bandUnroll > 0) { const ws = m.band.parent.getWorldScale(new THREE.Vector3()), u = Math.max(1e-6, ws.y); m.strip.scaleTo(ws.x / u, 1, ws.z / u); }
            m.strip.set(props.bandUnroll || 0, props.bandPivot || 0, props.bandStretch || 1, props.bandShift || 0);
          }
          const om = rig?.outfitMaterial; if (om) { om.userData.base ||= om.color.clone(); om.color.copy(om.userData.base).multiplyScalar(Math.max(0, props.shade ?? 1)); }
          const skinM = m.head.material; if (skinM?.color) { skinM.userData.base ||= skinM.color.clone(); skinM.color.copy(skinM.userData.base).multiplyScalar(Math.max(0, props.shade ?? 1)); }
          if (shards) {
            const sc = (props.scale ?? 1) * p.scale;
            if (props.shatter > 0) m.root.visible = false;
            shards.update(m.root.position.clone().add(new THREE.Vector3(0, 1.1 * sc, 0)), props.shatter, 1, props.visible > 0.5, sc);
          }
          const run = props.run >= 0 ? props.run : Math.min(1, Math.abs(inst.vel) / 6);
          if (routine) routine.clear(m);
          m.pose({ run, caught: props.caught, reach: props.reach, time: t, armL: props.armL, armR: props.armR, legL: props.legL, legR: props.legR, legOutL: props.legOutL, legOutR: props.legOutR, bend: props.bend, hug: props.hug,
            punchL: props.punchL, punchR: props.punchR, crouch: props.crouch, spread: props.spread, pitch: props.pitch, flip: props.flip, sit: props.sit,
            guard: props.guard, windL: props.windL, windR: props.windR, recoil: props.recoil, look: props.look, tuck: props.tuck, flail: props.flail, reachUp: props.reachUp, kick: props.kick });
          step = routine ? routine.apply(m, t || 0, props.routineMix) : null;
          if (rig && m.root.visible) { rig.apply(); if (step) footwork(step); clip?.apply(((p.clipClock === 'distance' ? inst.travel : t || 0) - props.clipOffset) * props.clipSpeed, props.clipMix, { overlap: props.overlap * props.clipSpeed, smooth: p.clipSmooth }); clip2?.apply(((t || 0) - props.clip2Offset) * props.clip2Speed, props.clip2Mix, { smooth: p.clipSmooth });
            if (hands && (props.handL >= 0 || props.handR >= 0)) hands.apply(Math.max(0, props.handL), Math.max(0, props.handR), t || 0, Math.min(1, 0.4 + (props.alive || 0)));
            if (props.ground > 0 && feet.length) {
              rig.model.updateWorldMatrix(true, true); let low = Infinity; for (const [b, y] of feet) low = Math.min(low, m.root.worldToLocal(b.getWorldPosition(hv)).y - y);
              if (Number.isFinite(low)) { rig.hips.getWorldPosition(hv); m.root.worldToLocal(hv); hv.y -= low * Math.min(1, props.ground); rig.hips.position.copy(rig.hips.parent.worldToLocal(m.root.localToWorld(hv))); }
            }
          }
          if (rig && m.root.visible && props.alive > 0) {
            const a = props.alive, tt = t || 0, rq = m.root.getWorldQuaternion(new THREE.Quaternion());
            const side = new THREE.Vector3(1, 0, 0).applyQuaternion(rq), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rq), up = new THREE.Vector3(0, 1, 0);
            turnBone(spineBone, fwd, a * 0.03 * Math.sin(tt * 0.82 + seed));                                  // weight shifts side to side
            const pa = Math.min(1, Math.max(0, props.pant || 0));
            const br = (1 - pa) * 0.03 * (0.5 + 0.5 * Math.sin(tt * 1.65 + seed * 2)) + pa * 0.07 * (0.5 + 0.5 * Math.sin(tt * 7.5 + seed * 2));
            turnBone(chestBone, side, -a * br);                                                                  // breathing: the chest lifts (pant: faster, deeper)
            turnBone(spineBone, side, a * pa * 0.05 * (0.5 + 0.5 * Math.sin(tt * 7.5 + seed * 2)));              // and the body heaves with it
            turnBone(headBone, up, a * 0.07 * Math.sin(tt * 0.53 + seed * 3));                                  // the head drifts
            turnBone(headBone, side, a * 0.025 * Math.sin(tt * 0.71 + seed * 5));
          }
          if (rig && m.root.visible && props.headPitch) {   // bow the head over the clip: about the body's side axis, 40 % neck · 60 % head
            const ax = hv.set(1, 0, 0).applyQuaternion(m.root.getWorldQuaternion(hq3));
            for (const [b, f] of [[neckBone, 0.4], [headBone, 0.6]]) {
              if (!b) continue; b.updateWorldMatrix(true, false); if (!turned.has(b)) turned.set(b, b.quaternion.clone());
              const w = b.getWorldQuaternion(hq).premultiply(hq3.setFromAxisAngle(ax, props.headPitch * f));
              b.quaternion.copy(b.parent.getWorldQuaternion(hq2).invert().multiply(w));
            }
          }
          acc?.userData.setShout?.(props.shout);
          if (tail && m.root.visible) tail.update(headBone, t || 0, 1.5, props.hairX || props.hairY || props.hairZ ? [props.hairX, props.hairY, props.hairZ] : null);
          if (tails && m.root.visible) tails.update(headBone, t || 0, [props.windX, props.windY, props.windZ], props.tail);
          if (ovals && m.root.visible) ovals.update(headBone);
          const gl = m.head.material?.userData.glitter; if (gl) { gl.gTime.value = t || 0; gl.gSil.value = props.silver || 0; }
          if (held?.userData.inHand && handBone) {   // in the hand bone's own frame (it follows the clip's fingers), nudged by holdOffset / holdTurn
            handBone.updateWorldMatrix(true, false); held.parent.updateWorldMatrix(true, false);
            const wq = handBone.getWorldQuaternion(hq), wp = handBone.getWorldPosition(hs).add(hv.fromArray(p.holdOffset || [0, 0, 0]).applyQuaternion(wq));
            held.position.copy(held.parent.worldToLocal(wp));
            held.quaternion.copy(held.parent.getWorldQuaternion(hq2).invert().multiply(wq).multiply(holdQ));
            held.scale.setScalar(1 / Math.max(1e-6, held.parent.getWorldScale(hv).x));
          } else if (held) {   // on the model's hand bone (its arm is not the mannequin's length), turned from down the forearm to ahead by aim
            if (handBone) { handBone.updateWorldMatrix(true, false); held.position.copy(m.R.hand.worldToLocal(handBone.getWorldPosition(new THREE.Vector3()))); }
            held.rotation.set(-Math.PI / 2 * (1 - (props.aim || 0)) + Math.PI / 2, 0, 0);
          }
        },
        /** Its feet now: where each is in the world, and how high over where it stands (m). */
        soles() { return m.root.visible ? feet.filter(([n]) => n.name.endsWith('Foot')).map(([n, y]) => { const at = n.getWorldPosition(new THREE.Vector3()), s = m.root.getWorldScale(hs).y; return { at, up: (at.y - m.root.position.y) / s - y, s }; }) : []; },
        /** The body part as a 3D object (things can be attached to it: a vehicle on the blindfold…). */
        part(name = 'root') { return name === 'head' ? rig?.head || m.head : name === 'chest' ? m.neck : m.root; },
        anchor(part = 'root') {
          if (part === 'head') return (rig?.head || m.head).getWorldPosition(new THREE.Vector3());
          if (part === 'chest') return m.neck.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.2, 0));
          return m.root.position.clone();
        },
      };
      return inst;
    },
  },

  hemiLight: {
    label: 'Ambient light (hemisphere)', category: 'Lights',
    params: { sky: P.color('#2b5561'), ground: P.color('#070707'), intensity: P.num(0.9, 0, 10) },
    props: { intensity: -1 },
    create({ scene }, p) { const l = new THREE.HemisphereLight(p.sky, p.ground, p.intensity); scene.add(l); return { object: l, update(props) { l.intensity = props.intensity >= 0 ? props.intensity : p.intensity; } }; },
  },

  moonLight: {
    label: 'Key light (follows a target, night ↔ dawn)', category: 'Lights',
    params: { target: P.entity('', 'character'), nightColor: P.color('#9cc3d6'), dawnColor: P.color('#ffa070'), nightIntensity: P.num(1.6, 0, 20), dawnIntensity: P.num(2.6, 0, 20),
      nightOffset: P.vec3([18, 26, 14]), dawnOffset: P.vec3([0, 10, -40]), shadows: P.bool(true), sky: P.entity('', 'sky'), sunLift: P.num(0.12, 0, 1, 0.01), altOffset: P.vec3([-20, 8, 4]), shadowMap: P.num(1024, 512, 4096, 512), shadowDetail: P.num(0, 0, 0.2, 0.001) },
    // altOffset + prop alt (0..1): a second place it can come from (e.g. low through the side windows while the camera is in a car)
    // sky + prop sunFollow (0..1): the light comes from that sky's sun instead of the offsets (backlight when the camera faces the sun);
    // sunLift: the least height it comes from (a sun on the horizon would only graze the ground)
    // props reach: half the width (m) of the ground that gets shadows round the target (8 = only close by; ~30 for a whole street, with shadowMap 2048) ·
    //   ahead: that area moved along z (+ = where the camera drives) · shadowMap: the shadows' resolution (px)
    // shadowDetail: the finest shadow detail worth drawing (metres per pixel; 0 = always the whole shadowMap): a small reach then uses a smaller, faster map (0.016 with reach 8 → 1024)
    props: { dawn: 0, sunFollow: 0, alt: 0, power: 1, reach: 8, ahead: 0 },   // power: × its intensity (a dimmed sun)
    create({ scene, entities }, p) {
      const l = new THREE.DirectionalLight(p.nightColor, p.nightIntensity);
      if (p.shadows) {
        l.castShadow = true; l.shadow.mapSize.set(p.shadowMap || 1024, p.shadowMap || 1024); Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 });
        l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03;   // no shadow acne flicker on large flat surfaces
      }
      scene.add(l, l.target);
      let reach = 8; const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), tgt = new THREE.Vector3();
      const a = new THREE.Color(p.nightColor), b = new THREE.Color(p.dawnColor), on = v3(p.nightOffset), od = v3(p.dawnOffset);
      return { object: l, update(props) {
        const at = entities.get(p.target)?.inst?.anchor?.('root'); if (at) tgt.copy(at); else tgt.set(0, 0, 0);
        l.color.copy(a).lerp(b, props.dawn); l.intensity = lerp(p.nightIntensity, p.dawnIntensity, props.dawn) * Math.max(0, props.power ?? 1);
        const off = on.clone().lerp(od, props.dawn); if (props.alt > 0) off.lerp(v3(p.altOffset), Math.min(1, props.alt));
        const sd = props.sunFollow > 0 && entities.get(p.sky)?.inst?.sunDir?.();
        if (sd) { const d = sd.clone(); d.y = Math.max(d.y, p.sunLift); off.lerp(d.normalize().multiplyScalar(off.length()), Math.min(1, props.sunFollow)); }
        const R = Math.max(1, props.reach || 8);
        if (R !== reach && p.shadows) { reach = R; const c = l.shadow.camera; Object.assign(c, { left: -R, right: R, top: R, bottom: -R, far: Math.max(80, R * 5) }); c.updateProjectionMatrix(); l.shadow.normalBias = 0.03 * Math.max(1, R / 16); }
        if (p.shadows && p.shadowDetail > 0) {   // the smallest map that still shows that detail over this reach
          const max = p.shadowMap || 1024, n = Math.min(max, Math.max(512, 2 ** Math.ceil(Math.log2(2 * R / p.shadowDetail))));
          if (n !== l.shadow.mapSize.x) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; }
        }
        if (R > 8) {   // a wide area: seen from further away, and moved in whole shadow pixels so the edges don't crawl
          tgt.z += props.ahead || 0; off.setLength(Math.max(off.length(), R * 2.2));
          Z.copy(off).normalize(); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); const px = 2 * R / l.shadow.mapSize.x, dx = tgt.dot(X), dy = tgt.dot(Y);
          tgt.addScaledVector(X, Math.round(dx / px) * px - dx).addScaledVector(Y, Math.round(dy / px) * px - dy);
        }
        l.position.copy(tgt).add(off); l.target.position.copy(tgt);
      } };
    },
  },

  spotLight: {
    label: 'Spot light (from one entity onto another)', category: 'Lights',
    params: { from: P.entity(''), to: P.entity(''), offset: P.vec3([0, 4, -3]), color: P.color('#ff3040'), intensity: P.num(60, 0, 2000), distance: P.num(40, 0, 500), angle: P.num(0.6, 0.05, 1.5),
      shadows: P.bool(false), penumbra: P.num(0.6, 0, 1) },   // "from" empty → offset is an absolute position · "to" empty → aims at (0,0,0)
    props: { intensity: -1 },
    create({ scene, entities }, p) {
      const l = new THREE.SpotLight(p.color, p.intensity, p.distance, p.angle, p.penumbra, 1.2); scene.add(l, l.target);
      if (p.shadows) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0004; }
      if (!p.from) l.position.copy(v3(p.offset));
      return { object: l, update(props) {
        const f = entities.get(p.from)?.inst?.anchor?.('root'), t = entities.get(p.to)?.inst?.anchor?.('root');
        if (f) l.position.copy(f).add(v3(p.offset)); if (t) l.target.position.copy(t);
        l.intensity = props.intensity >= 0 ? props.intensity : p.intensity;
      } };
    },
  },

  pointLight: {
    label: 'Point light', category: 'Lights',
    params: { position: P.vec3([0, 18, -90]), color: P.color('#ff2030'), intensity: P.num(900, 0, 20000), distance: P.num(160, 0, 2000) },
    props: { intensity: -1, dx: 0, dy: 0, dz: 0 },   // dx/dy/dz: moves it from its position (m)
    create({ scene }, p) { const l = new THREE.PointLight(p.color, p.intensity, p.distance, 1.6); l.position.copy(v3(p.position)); scene.add(l); return { object: l, update(props) { l.intensity = props.intensity >= 0 ? props.intensity : p.intensity; l.position.set(p.position[0] + props.dx, p.position[1] + props.dy, p.position[2] + props.dz); } }; },
  },

  primitive: {
    label: 'Shape (box, sphere, cylinder…)', category: 'Props',
    params: { shape: P.select('box', ['box', 'sphere', 'cylinder', 'cone', 'torus', 'plane', 'heart', 'model', 'drape']), model: P.model(''), size: P.vec3([1, 1, 1]), position: P.vec3([0, 1, 0]),   // shape drape: a cloth over the top of a seat back (its middle top at position; size = across, how far it hangs, how thick the back is) · pattern lace / clouds: colour = the ground / the sky, colorB = the thread / the lit clouds
      rotation: P.vec3([0, 0, 0]), color: P.color('#2a2a2e'), glowColor: P.color('#ff2a3a'), roughness: P.num(0.8, 0, 1), unlit: P.bool(false),
      shadows: P.bool(true), attach: P.entity(''), bevel: P.num(0, 0, 2, 0.01), detail: P.num(24, 3, 128, 1), fog: P.bool(true), pattern: P.select('none', ['none', 'rings', 'grid', 'lace', 'clouds']), patternSize: P.num(0.9, 0.05, 50, 0.05), colorB: P.color(''), gradient: P.vec3([0, 1, 0]) },   // colorB: the colour fades into this one along gradient (a direction in the shape's own axes; empty = one colour) · pattern: paving drawn over the colour (rings pressed in concrete, or slabs), one tile = patternSize m · bevel: rounds a box's edges (m) · detail: sides of a sphere (more = rounder, for big ones) · fog off: far away but never fogged (a sun, a moon)
    // x/y/z: offset (m) · rotY: turn (turns, 1 = 360°) · scale / scaleY multiply size · glow: glowColor intensity (0..) · hue: shifts the glow colour (turns; animate it for a rainbow)
    props: { x: 0, y: 0, z: 0, rotY: 0, scale: 1, scaleY: 1, glow: 0, hue: 0, shade: 1 },   // shade: brightness of its own colour (1 = as painted, 0 = black)
    create({ scene, entities, model }, p) {
      const [w, h, d] = p.size;
      const geo = { box: () => (p.bevel > 0 ? roundedBox(w, h, d, p.bevel) : new THREE.BoxGeometry(w, h, d)), sphere: () => new THREE.SphereGeometry(w / 2, p.detail | 0 || 24, Math.max(2, Math.round((p.detail | 0 || 24) * 2 / 3))), cylinder: () => new THREE.CylinderGeometry(w / 2, w / 2, h, 24),
        cone: () => new THREE.ConeGeometry(w / 2, h, 24), torus: () => new THREE.TorusGeometry(w / 2, Math.max(0.01, d / 2), 12, 32), plane: () => new THREE.PlaneGeometry(w, h), drape: () => drapeGeometry(w, h, d),
        heart: () => new THREE.ExtrudeGeometry(heartShape(), { depth: 1, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3, curveSegments: 16 }).translate(0, 0, -0.5).scale(w, h, d),
        // model: the .glb's meshes merged into one shape, centred and fitted into size (painted with this entity's colours)
        model: () => modelGeometry(p.model && model?.(p.model)?.scene, w, h, d) || new THREE.BoxGeometry(w, h, d) }[p.shape]();
      const mat = p.unlit ? new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({ color: p.color, roughness: p.roughness, emissive: p.glowColor, emissiveIntensity: 0, side: p.shape === 'plane' || p.shape === 'drape' ? THREE.DoubleSide : THREE.FrontSide });
      if (p.fog === false) mat.fog = false;
      const woven = p.pattern === 'lace' || p.pattern === 'clouds';
      if (woven) { mat.map = p.pattern === 'lace' ? laceTexture(p.colorB || '#efe9dc', p.color) : cloudTexture(p.color, p.colorB || '#ffffff'); mat.color.set('#ffffff'); if (p.pattern === 'lace') mat.alphaTest = 0.5; }
      else if (p.pattern && p.pattern !== 'none') { mat.map = pavingTexture(p.pattern); metreUVs(geo, p.patternSize); }
      if (p.colorB && !woven) paintGradient(geo, p.color, p.colorB, p.gradient), mat.vertexColors = true, mat.color.set('#ffffff');
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = p.shadows; scene.add(mesh);
      const base = v3(p.position), rot = v3(p.rotation).multiplyScalar(Math.PI / 180), glowC = new THREE.Color(p.glowColor), baseC = new THREE.Color(p.colorB || woven ? '#ffffff' : p.color), hueC = new THREE.Color(); let shaded = 1, ownC = null;
      const place = (props) => {
        const a = p.attach ? entities.get(p.attach)?.inst?.anchor?.('root') : null;
        mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); if (a) mesh.position.add(a);
        mesh.rotation.set(rot.x, rot.y + props.rotY * Math.PI * 2, rot.z);
        mesh.scale.set(props.scale, props.scale * props.scaleY, props.scale);
      };
      return { object: mesh, step: (props) => place(props), update(props) {
        place(props);
        const gc = props.hue ? hueC.copy(glowC).offsetHSL(props.hue % 1, 0, 0) : glowC;
        if (p.unlit) mat.color.copy(baseC).lerp(gc, Math.min(1, Math.max(0, props.glow))).multiplyScalar(Math.max(0, props.shade)); else { if (props.shade !== shaded) { ownC ||= mat.color.clone(); mat.color.copy(ownC).multiplyScalar(Math.max(0, shaded = props.shade)); } mat.emissive.copy(gc); mat.emissiveIntensity = Math.max(0, props.glow); }
      }, anchor: () => mesh.position.clone() };
    },
  },

  blockGrid: {
    label: 'Block grid (bricks, windows, tiles)', category: 'Props',
    params: { position: P.vec3([0, 1, 0]), rotation: P.vec3([0, 0, 0]), rows: P.num(5, 1, 60, 1), cols: P.num(8, 1, 60, 1), cell: P.vec3([0.5, 0.2, 0.1]),
      gap: P.num(0.04, 0, 2), color: P.color('#ff2a3a'), colorB: P.color('#7e1020'), unlit: P.bool(true), order: P.select('top', ['top', 'random', 'center']) },
    // fill: 0..1 how many blocks are visible (blocks vanish in "order") · glow: brightness · x/y/z offset
    props: { fill: 1, glow: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const n = p.rows * p.cols, [cw, ch, cd] = p.cell;
      const mat = p.unlit ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(cw, ch, cd), mat, n);
      const g = new THREE.Group(); g.add(mesh); scene.add(g);
      const base = v3(p.position); g.rotation.set(...v3(p.rotation).multiplyScalar(Math.PI / 180).toArray());
      const ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), m4 = new THREE.Matrix4(), cells = [];
      for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
        const x = (c - (p.cols - 1) / 2) * (cw + p.gap), y = ((p.rows - 1) / 2 - r) * (ch + p.gap);
        const rank = p.order === 'random' ? Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1 : p.order === 'center' ? -Math.hypot(x, y) : -r + c * 0.001;
        cells.push({ x, y, rank, col: ca.clone().lerp(cb, (r + c) % 2 ? 0.6 : 0) });
      }
      const sorted = [...cells].sort((a, b) => a.rank - b.rank); sorted.forEach((cl, i) => { cl.k = i; });
      let lastFill = -1, lastGlow = -1;
      return { object: g, update(props) {
        g.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
        const shown = Math.round(Math.max(0, Math.min(1, props.fill)) * n);
        if (shown === lastFill && props.glow === lastGlow) return; lastFill = shown; lastGlow = props.glow;
        cells.forEach((cl, i) => {
          m4.makeTranslation(cl.x, cl.y, 0); if (cl.k < n - shown) m4.scale(new THREE.Vector3(0, 0, 0));
          mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cl.col.clone().multiplyScalar(Math.max(0, props.glow)));
        });
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      } };
    },
  },

  chat: {
    label: 'Chat screen (message pictures stack up)', category: 'Props',
    // image0…image7: message pictures (bubbles) · align: one letter per message, L / R / C (e.g. "LRLLLLLL")
    // width: bubble width as a share of the screen · size: screen width × height (m) · newest at the bottom; older ones scroll off the top
    params: { position: P.vec3([0, 1, 0]), rotation: P.vec3([0, 0, 0]), size: P.vec3([0.9, 1.3, 0]), width: P.num(0.86, 0.1, 1), gap: P.num(0.03, 0, 0.5),
      align: P.text('LLLLLLLL'), image0: P.image(''), image1: P.image(''), image2: P.image(''), image3: P.image(''), image4: P.image(''), image5: P.image(''), image6: P.image(''), image7: P.image('') },
    // m0…m7: message i is on the screen while > 0 (bind them: "t > 43", "outcome.provocation == \"wave\"") · glow: brightness · x/y/z offset
    props: { m0: 0, m1: 0, m2: 0, m3: 0, m4: 0, m5: 0, m6: 0, m7: 0, glow: 1, x: 0, y: 0, z: 0 },
    create({ scene, renderer, texture }, p) {
      const g = new THREE.Group(); scene.add(g);
      const base = v3(p.position); g.rotation.set(...v3(p.rotation).multiplyScalar(Math.PI / 180).toArray());
      const [W, H] = p.size, bw = W * p.width;
      if (renderer) renderer.localClippingEnabled = true;
      const clip = [new THREE.Plane(), new THREE.Plane()];   // the screen's top and bottom edges (world space, set every frame)
      const slots = [];
      for (let i = 0; i < 8; i++) {
        const file = p['image' + i]; if (!file) { slots.push(null); continue; }
        const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, clippingPlanes: clip, side: THREE.DoubleSide, color: 0xffffff });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.visible = false; mesh.renderOrder = 2; g.add(mesh);
        const sl = { mesh, mat, aspect: 0.38, pop: 0, side: (p.align || '')[i]?.toUpperCase() || 'L' };
        mat.map = texture?.(file, (tx) => { sl.aspect = tx.image.height / tx.image.width; }) || null;
        slots.push(sl);
      }
      let order = [];
      const n = new THREE.Vector3(), q = new THREE.Quaternion(), wp = new THREE.Vector3();
      return { object: g, reset() { order = []; slots.forEach((sl) => { if (sl) { sl.pop = 0; sl.mesh.visible = false; } }); },
        update(props, dt) {
          g.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
          slots.forEach((sl, i) => { if (!sl) return; const on = props['m' + i] > 0; if (on && !order.includes(i)) order.push(i); if (!on) { order = order.filter((k) => k !== i); sl.pop = 0; sl.mesh.visible = false; } });
          // stack from the top; when it overflows, the whole column slides up (newest stays in view)
          let total = 0; for (const i of order) total += bw * slots[i].aspect + p.gap;
          let y = H / 2 - p.gap + Math.max(0, total + p.gap - H);
          const bright = Math.max(0, props.glow);
          for (const i of order) {
            const sl = slots[i], h = bw * sl.aspect;
            sl.pop = Math.min(1, sl.pop + (dt > 0 && dt < 0.5 ? dt * 7 : 1));
            const k = sl.pop < 1 ? 1 + 0.12 * Math.sin(sl.pop * Math.PI) - 0.25 * (1 - sl.pop) : 1;   // a little pop as it lands
            const x = sl.side === 'R' ? (W - bw) / 2 : sl.side === 'C' ? 0 : -(W - bw) / 2;
            sl.mesh.position.set(x, y - h / 2, 0.002 * (1 + i)); sl.mesh.scale.set(bw * k, h * k, 1); sl.mesh.visible = true;
            sl.mat.color.setScalar(bright); sl.mat.opacity = Math.min(1, sl.pop * 2);
            y -= h + p.gap;
          }
          // clip to the screen
          g.updateMatrixWorld(true); g.getWorldQuaternion(q);
          n.set(0, -1, 0).applyQuaternion(q); clip[0].setFromNormalAndCoplanarPoint(n, wp.set(0, H / 2, 0).applyMatrix4(g.matrixWorld));
          n.set(0, 1, 0).applyQuaternion(q); clip[1].setFromNormalAndCoplanarPoint(n, wp.set(0, -H / 2, 0).applyMatrix4(g.matrixWorld));
        } };
    },
  },

  hologram: {
    label: 'Hologram (glowing picture: scanlines, flicker, glitch)', category: 'Effects',
    // image: a picture with transparency (its shape glows in "color") · billboard: always faces the camera
    // attach + part: rides on an entity (a character's head…) with offset (m, world axes)
    params: { image: P.image(''), size: P.vec3([1, 1, 0]), position: P.vec3([0, 1, 0]), rotation: P.vec3([0, 0, 0]), color: P.color('#ff2a2a'), billboard: P.bool(true),
      attach: P.entity(''), part: P.select('head', ['root', 'chest', 'head']), offset: P.vec3([0, 0, 0]), scanlines: P.num(0.4, 0, 1), flicker: P.num(0.25, 0, 1), blend: P.select('add', ['add', 'normal']) },
    // glow: brightness · glitch 0..1: horizontal tearing (animate it on entrances) · scale · x/y/z offset
    props: { glow: 1, glitch: 0, scale: 1, x: 0, y: 0, z: 0 },
    create({ scene, entities, texture }, p) {
      const [w, h] = p.size;
      const u = { map: { value: texture?.(p.image) || null }, color: { value: new THREE.Color(p.color) }, glow: { value: 1 }, time: { value: 0 }, scan: { value: p.scanlines }, flick: { value: p.flicker }, glitch: { value: 0 } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: p.blend === 'normal' ? THREE.NormalBlending : THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D map; uniform vec3 color; uniform float glow, time, scan, flick, glitch; varying vec2 vUv;
          float h1(float x){ return fract(sin(x * 91.17) * 43758.5453); }
          void main(){
            vec2 uv = vUv; float row = floor(uv.y * 28.0);
            uv.x += glitch * (h1(row + floor(time * 18.0)) - 0.5) * 0.25 * step(0.55, h1(row * 3.1 + floor(time * 9.0)));
            vec4 t = texture2D(map, uv);
            float a = t.a * max(max(t.r, t.g), t.b);
            float lines = 1.0 - scan * (0.5 + 0.5 * sin(uv.y * 260.0 - time * 9.0));
            float band = 1.0 + 0.6 * smoothstep(0.03, 0.0, abs(fract(uv.y - time * 0.35) - 0.5));
            float fl = 1.0 - flick * step(0.82, h1(floor(time * 22.0))) * 0.7;
            vec3 c = color * glow * lines * band * fl;
            gl_FragColor = vec4(c * a, a * clamp(glow, 0.0, 1.0));
          }` });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); mesh.renderOrder = 3; scene.add(mesh);
      const base = v3(p.position), off = v3(p.offset), rot = new THREE.Euler(...v3(p.rotation).multiplyScalar(Math.PI / 180).toArray());
      if (p.billboard) mesh.onBeforeRender = (r, s, cam) => { mesh.quaternion.copy(cam.quaternion); mesh.updateMatrixWorld(); };
      const place = (props) => {
        const a = p.attach ? entities.get(p.attach)?.inst?.anchor?.(p.part) : null;
        if (a) mesh.position.copy(a).add(off); else mesh.position.copy(base);
        mesh.position.x += props.x; mesh.position.y += props.y; mesh.position.z += props.z;
        if (!p.billboard) mesh.rotation.copy(rot);
        mesh.scale.setScalar(Math.max(0.0001, props.scale));
      };
      return { object: mesh, step: (props) => place(props), anchor: () => mesh.position.clone(), update(props, dt, t) {
        place(props); u.glow.value = Math.max(0, props.glow); u.glitch.value = props.glitch; u.time.value = t || 0;
      } };
    },
  },

  vehicle: {
    label: 'Vehicle (limo / car, glowing, light trails)', category: 'Characters',
    params: { kind: P.select('limo', ['limo', 'car', 'sedan', 'coupe']), color: P.color('#f4efe8'), windowColor: P.color('#ff7a2a'), trailColor: P.color('#4f9dff'),
      lightColor: P.color('#ff6a2a'), lightIntensity: P.num(40, 0, 2000), position: P.vec3([0, 0, 0]), scale: P.num(1, 0.002, 20, 0.001), trailLength: P.num(60, 0, 300, 1), trailWidth: P.num(0.09, 0.01, 5, 0.01), ground: P.entity('', ['terrain', 'street']), hug: P.num(0, 0, 1, 0.01),
      attach: P.entity('', 'character'), attachPart: P.select('head', ['root', 'chest', 'head']), model: P.model(''), bodyGlow: P.color(''), metalness: P.num(0.2, 0, 1, 0.01), roughness: P.num(0.35, 0, 1, 0.01), shine: P.num(0, 0, 2, 0.05), interior: P.color(''), glass: P.num(1, 0, 1, 0.01), detail: P.bool(true), curves: P.num(0, 0, 1.5, 0.01), wheelSide: P.select('left', ['left', 'right']), doors: P.select('none', ['none', 'left', 'right', 'both']), plate: P.text(''), plateColor: P.color('#ff2a3a'), seatCover: P.color(''), rearSeat: P.color(''), mirror: P.bool(false), headliner: P.color(''), stainColor: P.color(''), stainEdge: P.color('#ff5a1e'), stainFrom: P.select('right', ['right', 'left']), stainSeed: P.num(1, 0, 99, 1), juiceColor: P.color(''), juiceEdge: P.color('#ffc21a'), juiceSeed: P.num(7, 0, 99, 1), juiceHoles: P.num(0.8, 0, 1, 0.01), flareColor: P.color(''), flareSize: P.num(3, 0.1, 30, 0.1), under: P.bool(false), rubber: P.bool(false) },   // under: the car's underside in detail, for shots from below (sedan / coupe)   // flareColor: a halo on the headlights (empty = no), flareSize metres across; prop `flare` lights it, more the more the car looks at the camera   // mirror: a rear-view mirror hanging inside (sedan / coupe with an interior) · headliner: the ceiling's cloth (its colour; empty = bare paint), with the dashboard and the seat backs in the dark too · stainColor: something can splash the windscreen (empty = no); prop `stain` spreads it from stainFrom (left = +x) with a ragged edge lit in stainEdge · juiceColor: a see-through liquid on it (empty = no); prop `juice` (0..1) covers it from both sides, juiceEdge where it is thin, juiceHoles: how much it opens in spots   // rearSeat: the back bench's own colour, pleated upholstery (empty = the interior colour, plain) · seatCover: lace covers over the seat backs (their colour; empty = none)   // metalness 1 + roughness ~0.15 = chrome (needs sky.reflections)   // bodyGlow: the body's own glow colour (empty = windowColor)   // model: a .glb whose meshes are named body / window / headlight / taillight / tyre / trim (fitted to the kind's length; front = +z) · ground: a terrain it drives on (height + pitch) · attach: ride on a character's body part (position/x/y/z/heading/tilt become local to it — a toy car on her blindfold)
    // interior (sedan / coupe): a cabin colour → the body is hollow, with seats, dashboard and steering wheel (driver on the left, +x),
    //   so characters can ride inside (character.ride) and a camera can go in · glass: window opacity (1 = painted windows, ~0.25 = see the cabin)
    // wheelSide: the steering wheel's side (left = +x; right = −x, a Japanese right-hand drive)
    // doors: which front doors can open (left = +x, right = −x; needs an interior) · door (prop): how open they are (0 = shut, 1 = wide open, 70°; 2 = torn off) · doorL (prop, ≥ 0): the left one on its own
    // detail (sedan / coupe): chrome grille and trim, lamp clusters, indicators, plates, hubcaps, handles, exhaust — merged into a few meshes
    //   (≈ 6 draw calls) · plate: text on the rear plate (empty = a plain plate), lit in plateColor ('PUT ME ON')
    // hug: how much it rolls with the slope it drives across (0 = always upright, 1 = all four wheels on the ground); in the air it lets go of the ground's shape
    // x/y/z: offset (m) · heading: direction (turns, 0 = +z) · glow: body/window brightness (0..) · trail: light-trail opacity (0..1) · tilt: roll (turns)
    // Tip: circle around a point with x = r*sin(a), z = r*cos(a), heading = a/(2*PI) + 0.25
    // rubber: a cartoon body that bends and wobbles with the driving, passengers included (engine/rubber.js). Its props (all 0 = only the driving; they add to it):
    //   jelly: how much the driving deforms it (1 = as is, 0 = stiff) · arc: banana from the side (rad at each end; + = both ends up, − = down) · nose / tail: the same, one end only ·
    //   lost: a wheel is missing (1 front left, 2 front right, 3 rear left, 4 rear right; 0 = none)
    //   snake: banana from above (+ = both ends to its left) · twist: nose against tail (rad) · stretch: longer (+) or shorter (−) · squash: flatter (+) or taller (−) · swell: a big nose (+) or a big tail (−)
    props: { x: 0, y: 0, z: 0, heading: 0, glow: 1, trail: 1, tilt: 0, grow: 1, door: 0, doorL: -1, pitch: 0, flip: 0, ghost: 0, jelly: 1, arc: 0, nose: 0, tail: 0, snake: 0, twist: 0, stretch: 0, squash: 0, swell: 0, lost: 0, stain: 0, juice: 0, lining: 1, mirrorOn: 1, helm: 1, panes: 1, flare: 0 },   // lining: 2 = by day: the ceiling in the interior's colour and the seats lit · 0 hides the mirror and the headliner (say, for shots from outside) · mirrorOn: 0 hides only the mirror · helm: 0 hides the steering wheel (a close-up of the driver from the dashboard) · panes: 0 hides the window glass (a camera that looks through its edge) · stain: how much of the windscreen is covered (0..1; needs stainColor) · ghost 1: the car vanishes and only its steering wheel stays (needs an interior); whoever rides it seems to fly · pitch: nose up (turns; negative = down) · flip: turns of a forward somersault, round the middle of the car (negative = backwards) · grow: size over time (× scale) — a toy car, a car as big as the buildings
    create({ scene, entities, model }, p) {
      const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g);
      const L = p.kind === 'limo' ? 6.2 : p.kind === 'sedan' ? 4.7 : p.kind === 'coupe' ? 4.6 : 4.2; let W = p.kind === 'sedan' ? 1.72 : p.kind === 'coupe' ? 1.8 : 1.9;
      const mBody = new THREE.MeshStandardMaterial({ color: p.color, roughness: p.roughness ?? 0.35, metalness: p.metalness ?? 0.2, emissive: p.bodyGlow || p.windowColor, emissiveIntensity: 0.15 }); mBody.userData.paint = true;   // look.gloss mirrors the place in it (needs toon); param shine does without
      matter(mBody, { shine: p.shine });
      const mWin = new THREE.MeshBasicMaterial({ color: p.windowColor, ...(p.glass < 1 ? { transparent: true, opacity: p.glass, depthWrite: false, side: THREE.DoubleSide } : {}) });
      const mLamp = new THREE.MeshBasicMaterial({ color: 0xffffff }), doors = []; let wheelOnly = null, helm = null;
      const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; body.add(b); return b; };
      const mTyre = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
      const src = p.model && model?.(p.model)?.scene;
      if (src) {   // the real car: each named part takes the vehicle's material for its role
        const mTrim = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.3, metalness: 0.8 });
        const MAT = { body: mBody, window: mWin, headlight: mLamp, taillight: mWin, tyre: mTyre, trim: mTrim };
        const car = src.clone(true), bb = new THREE.Box3().setFromObject(car), k = L / Math.max(1e-6, bb.max.z - bb.min.z);
        car.traverse((n) => { if (!n.isMesh) return; const r = Object.keys(MAT).find((key) => n.name.includes(key) || n.material?.name === key) || 'trim';
          n.material = MAT[r]; n.castShadow = r !== 'window'; });
        car.scale.setScalar(k); car.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k);
        W = (bb.max.x - bb.min.x) * k; body.add(car);
      } else {
        // sculpted body: side profiles (length × height) extruded across the width, rounded by a bevel
        const ext = (pts, depth, m, bevel = 0.08) => {
          const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(-z, y) : sh.moveTo(-z, y)));
          const geo = new THREE.ExtrudeGeometry(sh, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 });
          geo.translate(0, 0, -(depth - bevel * 2) / 2); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
          const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; body.add(mesh); return mesh;
        };
        const h = L / 2, limo = p.kind === 'limo', R = p.kind === 'sedan' || p.kind === 'coupe' ? 0.33 : 0.36, wz = h - (limo ? 0.95 : 0.85);
        if (p.kind === 'sedan' || p.kind === 'coupe') {   // sedan: an 80s three-box saloon (upright glasshouse, quad headlights) · coupe: a 70s fastback (long hood, roof sloping to the tail)
          const cp = p.kind === 'coupe', fr = cp ? 0.06 : 0.13, re = cp ? -0.12 : -0.2, mChrome = new THREE.MeshStandardMaterial({ color: 0xdedfe2, roughness: 0.18, metalness: 0.9 });
          const belt = cp ? 0.84 : 0.9, top = cp ? 1.22 : 1.33;
          const lo = p.curves > 0 ? 0.21 : 0.36, le = p.curves > 0 ? 0.3 : 0.36;   // curves: the sills come down between the wheels, as on a real car
          const outline = [[-h, le], [-h, cp ? 0.76 : 0.8], [-h + 0.12, belt - 0.02], [L * re - 0.12, belt], [L * fr + 0.42, belt], [h - 0.1, belt - (cp ? 0.1 : 0.06)], [h, cp ? 0.66 : 0.78], [h, le],
            ...(p.curves > 0 ? [...arch(wz, R, le, lo), ...arch(-wz, R, lo, le)] : [[wz + R + 0.1, 0.36], [wz + R, 0.62], [wz - R, 0.62], [wz - R - 0.1, 0.36], [-wz + R + 0.1, 0.36], [-wz + R, 0.62], [-wz - R, 0.62], [-wz - R - 0.1, 0.36]])];
          const dz0 = L * (re + fr) / 2 + 0.045, dz1 = L * fr + 0.36;   // a front door: from the middle pillar to the windscreen's foot
          const door = (sx) => doors.find((q) => q.sx === sx)?.g;
          if (p.interior && !cp) for (const sx of [-1, 1]) if (p.doors === 'both' || p.doors === (sx > 0 ? 'left' : 'right')) {
            const dg = new THREE.Group(); dg.position.set(sx * W / 2, 0, dz1); doors.push({ sx, g: dg }); }
          if (!p.interior) ext(outline, W, mBody, 0.05);
          else {   // hollow: two side walls, the bonnet and the boot as blocks, a floor; then the cabin
            const z0 = (cp ? L * re - 0.3 : L * re - 0.12), z1 = L * fr + 0.42, wall = 0.09;
            for (const sx of [-1, 1]) {
              const x = sx * (W / 2 - wall / 2), dr = door(sx); if (!dr) { ext(outline, wall, mBody, 0.02).position.x = x; continue; }
              ext(clipZ(outline, dz1, 1), wall, mBody, 0.02).position.x = x; ext(clipZ(outline, dz0, -1), wall, mBody, 0.02).position.x = x;   // an opening door: the wall in two, a sill, and the door on its hinge
              ext([[dz0, lo], [dz0, 0.44], [dz1, 0.44], [dz1, lo]], wall, mBody, 0.02).position.x = x;
              const hang = (m) => { m.position.x += x - dr.position.x; m.position.z -= dr.position.z; dr.add(m); return m; };
              hang(ext([[dz0 + 0.012, 0.455], [dz0 + 0.012, belt], [dz1 - 0.012, belt], [dz1 - 0.012, 0.455]], wall, mBody, 0.02));
              hang(box(0.02, belt - 0.54, dz1 - dz0 - 0.12, new THREE.MeshStandardMaterial({ color: p.interior, roughness: 0.85 }), 0, (belt + 0.46) / 2, (dz0 + dz1) / 2)).position.x -= sx * (wall / 2 + 0.008);   // its trim, inside
            }
            ext(clipZ(outline, z1, 1), W, mBody, 0.05); ext(clipZ(outline, z0, -1), W, mBody, 0.05);
            const mIn = new THREE.MeshStandardMaterial({ color: p.interior, roughness: 0.85 }), mDark = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.6 });
            const pan = cp ? 0.14 : 0.2; box(W - wall * 2, 0.38 - pan, z1 - z0, mDark, 0, (0.38 + pan) / 2, (z0 + z1) / 2).castShadow = false;   // floor pan: deep enough for the feet, shallow enough not to hang under the sills
            box(W - wall * 2, 0.22, 0.32, mDark, 0, belt - 0.06, z1 - 0.18);                                         // dashboard
            for (const sx of [-1, 1]) {                                                                            // front seats
              box(W * 0.36, 0.12, 0.5, mIn, sx * W * 0.22, 0.42, 0.12); box(W * 0.36, cp ? 0.44 : 0.62, 0.12, mIn, sx * W * 0.22, cp ? 0.66 : 0.75, -0.18).rotation.x = -0.18;   // a coupe's low bucket backs
            }
            const rz = cp ? -0.62 : -0.78;                                                                         // back bench
            let mRear = mIn; if (p.rearSeat) { const tx = pleatTexture().clone(); tx.needsUpdate = true; tx.repeat.set(1, 1.6); mRear = new THREE.MeshStandardMaterial({ color: p.rearSeat, map: tx, roughness: 0.78 }); }
            box(W - wall * 2 - 0.04, 0.12, 0.48, mRear, 0, 0.42, rz); box(W - wall * 2 - 0.04, 0.56, 0.12, mRear, 0, 0.72, rz - 0.3).rotation.x = -0.22;
            if (p.seatCover) {   // lace covers draped over the tops of the front backs (as in the video; the bench stays plain, it shows through the rear window) (engine/lace.js)
              const lace = new THREE.MeshStandardMaterial({ map: laceTexture(p.seatCover, p.interior), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), list = [];
              const bh = cp ? 0.44 : 0.62, by = cp ? 0.66 : 0.75;   // the front backs (as built above); the cloth is hung in their axes
              for (const sx of [-1, 1]) list.push(drapeGeometry(W * 0.375, cp ? 0.27 : 0.4, 0.145).translate(0, bh / 2 + 0.012, 0).rotateX(-0.18).translate(sx * W * 0.22, by, -0.18));
              const lm = new THREE.Mesh(mergeGeo(list), lace); lm.castShadow = false; body.add(lm);
            }
            const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 44), mDark); helm = wheel; wheel.position.set(W * 0.22 * (p.wheelSide === 'right' ? -1 : 1), belt + 0.05, z1 - 0.48); wheel.rotation.x = -0.45;
            wheelOnly = wheel.clone(); wheelOnly.position.z -= 0.14; wheelOnly.position.y -= 0.05; wheelOnly.scale.setScalar(0.88); for (const a of [0, 1.9, -1.9]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.015).translate(0, -0.08, 0), mDark); sp.rotation.z = a; wheelOnly.add(sp); }   // the ghost's own wheel, with spokes: shown only then
          }
          if (cp) {
            ext([[-h + 0.25, belt - 0.01], [L * re, top], [L * fr - 0.1, top], [L * fr + 0.45, belt - 0.01]], W * 0.84, mWin, 0.03);   // fastback glass
            ext([[L * re - 0.02, top - 0.01], [L * re + 0.05, top + 0.05], [L * fr - 0.12, top + 0.05], [L * fr - 0.05, top - 0.01]], W * 0.86, mBody, 0.03);   // roof
            for (const sx of p.interior ? [-1, 1] : [0]) ext([[-h + 0.2, belt - 0.02], [-h + 0.35, belt + 0.04], [L * re - 0.05, top - 0.04], [L * re + 0.1, top - 0.02], [-h + 0.6, belt - 0.02]], sx ? W * 0.13 : W * 0.88, mBody, 0.02).position.x = sx * W * 0.375;   // C-pillar sail
            if (p.interior) for (const sx of [-1, 1]) box(0.07, 0.36, 0.08, mBody, sx * W * 0.4, belt + 0.18, L * fr - 0.06); else box(W * 0.855, 0.36, 0.08, mBody, 0, belt + 0.18, L * fr - 0.06);
          } else {
            if (!doors.length) ext([[L * re - 0.1, belt - 0.01], [L * re + 0.25, top], [L * fr - 0.1, top], [L * fr + 0.4, belt - 0.01]], W * 0.86, mWin, 0.03);   // glass
            else {   // panes one by one, so an opening door takes its window along
              const gx = W * 0.43, zm = L * (re + fr) / 2;
              const pane = (v, to = body, o = [0, 0, 0]) => { const geo = new THREE.BufferGeometry(), t = v.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
                geo.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap((i) => [v[i][0] - o[0], v[i][1] - o[1], v[i][2] - o[2]]), 3)); geo.computeVertexNormals(); to.add(new THREE.Mesh(geo, mWin)); };
              for (const [za, zb] of [[L * fr + 0.4, L * fr - 0.1], [L * re - 0.1, L * re + 0.25]]) pane([[-gx, belt, za], [gx, belt, za], [gx, top, zb], [-gx, top, zb]]);   // windscreen, rear window
              for (const sx of [-1, 1]) { const x = sx * gx, dg = door(sx);
                pane([[x, belt, L * re - 0.1], [x, belt, zm], [x, top, zm], [x, top, L * re + 0.25]]);
                pane([[x, belt, zm], [x, belt, L * fr + 0.4], [x, top, L * fr - 0.1], [x, top, zm]], dg || body, dg ? dg.position.toArray() : undefined); }
            }
            ext([[L * re + 0.2, top - 0.01], [L * re + 0.27, top + 0.05], [L * fr - 0.12, top + 0.05], [L * fr - 0.05, top - 0.01]], W * 0.88, mBody, 0.03);   // roof
            for (const zp of [L * re + 0.22, (L * re + L * fr) / 2, L * fr - 0.08]) {   // pillars (posts at the sides when the cabin shows)
              if (p.interior) for (const sx of [-1, 1]) box(0.07, 0.43, 0.08, mBody, sx * W * 0.41, 1.11, zp); else box(W * 0.875, 0.43, 0.08, mBody, 0, 1.11, zp);
            }
          }
          box(W + 0.04, 0.12, 0.14, mChrome, 0, 0.42, h + 0.02); box(W + 0.04, 0.12, 0.14, mChrome, 0, 0.42, -h - 0.02);   // bumpers
          box(W * 0.42, 0.16, 0.04, new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.4, metalness: 0.6 }), 0, cp ? 0.56 : 0.64, h + 0.055).castShadow = false;   // grille
          if (!(cp && p.detail !== false)) for (const sx of [-1, 1]) for (const k of (cp ? [0.36] : [0.3, 0.41])) box(cp ? 0.24 : 0.16, cp ? 0.1 : 0.12, 0.04, mLamp, sx * W * k, cp ? 0.56 : 0.64, h + 0.07).castShadow = false;   // headlights
          const mTail = new THREE.MeshBasicMaterial({ color: '#ff2418' });
          if (p.detail === false) for (const sx of [-1, 1]) box(W * 0.3, 0.14, 0.04, mTail, sx * W * 0.32, 0.7, -h - 0.055).castShadow = false;   // tail lights (red, whatever the glass)
          const mRim = new THREE.MeshStandardMaterial({ color: 0xb4b4b8, roughness: 0.25, metalness: 0.9 });
          const tyre = new THREE.TorusGeometry(R - 0.1, 0.11, 8, 20).rotateY(Math.PI / 2), rim = new THREE.CylinderGeometry(R - 0.11, R - 0.11, 0.2, 16).rotateZ(Math.PI / 2);
          for (const sx of [-1, 1]) for (const sz of [-wz, wz]) {
            const w = new THREE.Mesh(tyre, mTyre); w.position.set(sx * W * 0.43, R, sz); w.castShadow = true; body.add(w);
            const rr = new THREE.Mesh(rim, mRim); rr.position.copy(w.position); body.add(rr);
          }
          for (const sx of [-1, 1]) { const m = box(0.1, 0.07, 0.12, mChrome, sx * (W / 2 + 0.03), belt + 0.08, L * fr + 0.25), dg = door(sx); if (dg) { m.position.sub(dg.position); dg.add(m); } }   // mirrors
          if (p.under) { const m = new THREE.Mesh(painted(underside({ h, W, wz, y: lo - 0.01, coupe: cp })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 })); m.castShadow = false; body.add(m); }
          if (p.detail !== false) carDetail({ body, cp, h, W, L, belt, top, fr, re, wz, R, mChrome, mLamp, plate: p.plate, plateColor: p.plateColor, doors, dz0, dz1 });
        } else {
        const front = limo ? 0.26 : 0.2, rear = limo ? -0.34 : -0.22;   // where the greenhouse starts / ends (fraction of the length)
        ext([[-h, 0.3], [-h, 0.82], [-h + 0.35, 0.95], [L * rear - 0.25, 0.98], [L * front + 0.3, 0.98], [h - 0.25, 0.86], [h, 0.7], [h, 0.3],
          [wz + R + 0.12, 0.3], [wz + R, 0.62], [wz - R, 0.62], [wz - R - 0.12, 0.3], [-wz + R + 0.12, 0.3], [-wz + R, 0.62], [-wz - R, 0.62], [-wz - R - 0.12, 0.3]], W, mBody, 0.1);
        ext([[L * rear - 0.2, 0.96], [L * rear + 0.18, 1.4], [L * front - 0.12, 1.4], [L * front + 0.3, 0.96]], W * 0.86, mWin, 0.04);   // the glass
        ext([[L * rear + 0.14, 1.38], [L * rear + 0.22, 1.47], [L * front - 0.16, 1.47], [L * front - 0.08, 1.38]], W * 0.88, mBody, 0.05);   // the roof
        for (const zp of (limo ? [L * rear + 0.32, -0.6, 0.6, L * front - 0.2] : [L * rear + 0.3, (L * rear + L * front) / 2, L * front - 0.2]))   // pillars
          box(W * 0.88, 0.42, 0.1, mBody, 0, 1.18, zp);
        box(W * 0.7, 0.1, 0.06, mLamp, 0, 0.74, h + 0.02).castShadow = false;            // headlights
        box(W * 0.82, 0.1, 0.06, mWin, 0, 0.8, -h - 0.02).castShadow = false;            // tail lights
        const mRim = new THREE.MeshStandardMaterial({ color: 0x9a9a9e, roughness: 0.25, metalness: 0.9 });
        const tyre = new THREE.TorusGeometry(R - 0.1, 0.11, 8, 20).rotateY(Math.PI / 2), rim = new THREE.CylinderGeometry(R - 0.12, R - 0.12, 0.2, 16).rotateZ(Math.PI / 2);
        for (const sx of [-1, 1]) for (const sz of [-wz, wz]) {
          const w = new THREE.Mesh(tyre, mTyre); w.position.set(sx * W * 0.44, R, sz); w.castShadow = true; body.add(w);
          const r = new THREE.Mesh(rim, mRim); r.position.copy(w.position); body.add(r);
        }
        for (const sx of [-1, 1]) box(0.12, 0.08, 0.16, mBody, sx * (W / 2 + 0.04), 1.02, L * front + 0.1);   // mirrors
        }
      }
      for (const o of doors) mergeByMaterial(o.g);
      if (!src) mergeByMaterial(body); if (helm) { helm.castShadow = helm.receiveShadow = true; body.add(helm); } if (wheelOnly) { wheelOnly.visible = false; body.add(wheelOnly); }   // the sculpted body is static: one mesh per material (≈ 70 draw calls → ≈ 20 with shadows)
      for (const o of doors) body.add(o.g);
      let stain = null, juice = null, mirror = null; const lining = new THREE.Group();
      if (!src && p.interior && (p.kind === 'sedan' || p.kind === 'coupe')) {   // on the inside of the windscreen: a stain; under the roof: the mirror
        const cp = p.kind === 'coupe', belt = cp ? 0.84 : 0.9, top = cp ? 1.22 : 1.33, zf = L * (cp ? 0.06 : 0.13);
        if (p.stainColor) { stain = stainMesh({ lo: [belt, zf + 0.4], hi: [top - 0.01, zf - 0.13], half: W * 0.41, color: p.stainColor, edge: p.stainEdge, from: p.stainFrom, seed: p.stainSeed }); body.add(stain.mesh); }
        if (p.juiceColor) { juice = stainMesh({ lo: [belt, zf + 0.4], hi: [top - 0.01, zf - 0.13], half: W * 0.41, color: p.juiceColor, edge: p.juiceEdge, from: 'sides', seed: p.juiceSeed, glass: true, holes: p.juiceHoles }); body.add(juice.mesh); }
        if (p.headliner) lining.add(headliner({ y: top - 0.045, z0: L * (cp ? -0.12 : -0.2) - 0.35, z1: zf - 0.1, half: W * 0.42, color: p.headliner }), darkCabin({ W, belt, dashZ: zf + 0.24, cp, color: p.headliner, seats: p.interior }));
        if (p.mirror) lining.add(mirror = mirrorMesh({ at: [0, top - 0.105, zf - 0.13], roof: top }));
        if (lining.children.length) body.add(lining);
      }
      if (!src && p.curves > 0 && (p.kind === 'sedan' || p.kind === 'coupe')) { const cp = p.kind === 'coupe'; shapeBody(body, { L, W, belt: cp ? 0.84 : 0.9, top: cp ? 1.22 : 1.33, wz: L / 2 - 0.85, R: 0.33, cp, k: p.curves }); }
      const rubber = p.rubber ? new Rubber(g, body, { L: L * p.scale, W: W * p.scale, wz: (L / 2 - (p.kind === 'limo' ? 0.95 : 0.85)) * p.scale, R: (p.kind === 'sedan' || p.kind === 'coupe' ? 0.33 : 0.36) * p.scale }) : null;
      const cpe = p.kind === 'coupe', flare = p.flareColor ? lampFlare({ at: [-1, 1].map((sx) => [sx * W * 0.36 * p.scale, (cpe ? 0.56 : 0.64) * p.scale, (L / 2 + 0.12) * p.scale]), color: p.flareColor, size: p.flareSize * p.scale }) : null; if (flare) g.add(flare.group);
      const light = new THREE.PointLight(p.lightColor, p.lightIntensity, 18 * p.scale, 1.6); light.position.set(0, 2, 0); if (p.lightIntensity > 0) body.add(light);   // 0 = no lamp at all: every light in sight costs on each pixel, and each number of lights needs its own shaders
      body.scale.setScalar(p.scale);
      // light trails: two flat ribbons following the tail lights
      const N = Math.max(2, p.trailLength | 0), trails = [0, 1].map(() => {
        const pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 3), idx = [];
        for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, forceSinglePass: true }));
        mesh.frustumCulled = false; scene.add(mesh); return { mesh, pos, col, pts: [] };
      });
      const tc = new THREE.Color(p.trailColor), base = v3(p.position), tmp = new THREE.Vector3(), side = new THREE.Vector3(), winC = new THREE.Color(p.windowColor);
      let ghosted = false; const hidden = [];
      const inst = {
        object: g,
        reset() { trails.forEach((t) => { t.pts.length = 0; }); rubber?.reset(); },
        /** A point in the car's axes → the world, and that spot's turn (a rubber car moves its seats). */
        get room() { return rubber ? rubber.room : 1; },
        carry(pos, quat) { const t = new THREE.Quaternion(); if (rubber) rubber.carry(pos, t); g.updateWorldMatrix(true, false); pos.applyMatrix4(g.matrixWorld); if (quat) g.getWorldQuaternion(quat).multiply(t); return pos; },
        dispose() { trails.forEach((t) => { t.mesh.parent?.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); }); },
        place(props) {
          g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); stain?.set(props.stain || 0); juice?.set(props.juice || 0); flare?.set(props.flare || 0); lining.visible = props.lining !== 0; if (lining.userData.day !== (props.lining > 1.5)) { const day = lining.userData.day = props.lining > 1.5; if (p.headliner) { lining.children[0].material.color.set(day ? p.interior : p.headliner); lining.children[1].children.forEach((o, i) => { if (i) o.visible = !day; }); } } mWin.visible = props.panes !== 0; if (mirror) mirror.visible = props.mirrorOn !== 0; if (helm && !ghosted) helm.visible = props.helm !== 0;
          const host = p.attach && entities.get(p.attach)?.inst?.part?.(p.attachPart);
          if (host) {   // local to the body part, then into the world
            g.rotation.set(0, props.heading * Math.PI * 2, props.tilt * Math.PI * 2, 'YXZ'); g.scale.setScalar(1);
            g.updateMatrix(); host.updateWorldMatrix(true, false);
            g.matrix.premultiply(host.matrixWorld); g.matrix.decompose(g.position, g.quaternion, g.scale);
            // a stretched body part (a head fitted to a skull) skews the axes: keep the true heading and the up square to it
            const e = g.matrix.elements, fw = tmp.set(e[8], e[9], e[10]).normalize(), up = side.set(e[4], e[5], e[6]), rt = new THREE.Vector3().crossVectors(up, fw).normalize();
            up.crossVectors(fw, rt); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, fw)); return;
          }
          let pitch = 0, roll = 0; const ter = p.ground && entities.get(p.ground)?.inst;
          if (ter?.heightAt) {   // on the terrain: its height (+ y) and the slope ahead; off its edges it keeps y (falls)
            const a = props.heading * Math.PI * 2, fx = Math.sin(a) * 1.6, fz = Math.cos(a) * 1.6, x = g.position.x, z = g.position.z;
            const h = ter.heightAt(x, z), h1 = ter.heightAt(x + fx, z + fz), h0 = ter.heightAt(x - fx, z - fz);
            if (Number.isFinite(h)) { g.position.y = h + props.y; if (Number.isFinite(h1) && Number.isFinite(h0)) pitch = -Math.atan2(h1 - h0, 3.2); }
            if (p.hug > 0) { const near = Math.max(0, 1 - Math.max(0, props.y) / 1.2), hl = ter.heightAt(x + fz, z - fx), hr = ter.heightAt(x - fz, z + fx); pitch *= near; if (Number.isFinite(hl) && Number.isFinite(hr)) roll = Math.atan2(hl - hr, 3.2) * p.hug * near; }
          }
          if (rubber && props.jelly > 0) g.position.y += Math.abs(Math.sin(props.tilt * Math.PI * 2)) * W * 0.45 * p.scale;   // leaning, it stands on two wheels instead of sinking
          g.rotation.set(pitch - (props.pitch || 0) * Math.PI * 2, props.heading * Math.PI * 2, props.tilt * Math.PI * 2 + roll, 'YXZ'); g.scale.setScalar(Math.max(0.01, props.grow ?? 1));
          if (props.flip) {   // keep the middle of the body where it was, so it tumbles in place instead of swinging round its wheels
            const up = side.set(0, 0.65 * p.scale * g.scale.y, 0), c0 = tmp.copy(up).applyQuaternion(g.quaternion); g.position.add(c0); g.rotation.x += props.flip * Math.PI * 2; g.position.sub(up.applyQuaternion(g.quaternion));
          }
        },
        step(props, dt) {
          inst.place(props); if (!rubber) return;
          const ter = p.ground && entities.get(p.ground)?.inst, a = props.heading * Math.PI * 2, x = g.position.x, z = g.position.z, at = (d) => ter.heightAt(x + Math.sin(a) * d, z + Math.cos(a) * d);
          const h0 = ter?.heightAt ? at(0) : NaN, on = Number.isFinite(h0), rise = (v) => (Number.isFinite(v) ? v : h0), sl = on ? (rise(at(1.6)) - rise(at(-1.6))) / 3.2 : 0, near = Math.max(0, 1 - Math.max(0, props.y) / 0.5);   // in the air the ground says nothing
          rubber.step(dt, (d) => (on ? (rise(at(d)) - h0 - sl * d) * near : 0)); rubber.shape(props);
        },
        update(props) {
          inst.place(props); rubber?.shape(props); if (rubber) flare?.follow((v, t) => rubber.carry(v, t));
          const gone = (props.ghost || 0) > 0.5 && !!wheelOnly;
          if (gone !== ghosted) { ghosted = gone; if (gone) { for (let o = wheelOnly; o !== g; o = o.parent) for (const s of o.parent.children) if (s !== o && s.visible && !s.isLight) { s.visible = false; hidden.push(s); } } else { for (const s of hidden) s.visible = true; hidden.length = 0; } wheelOnly.visible = gone; }
          for (const o of doors) { const v = o.sx > 0 && props.doorL >= 0 ? props.doorL : props.door || 0; o.g.visible = v < 1.5; o.g.rotation.y = -o.sx * Math.max(0, Math.min(1, v)) * 1.22; }   // on its front edge, swinging out
          const k = Math.max(0, props.glow); mWin.color.copy(winC).multiplyScalar(k); mBody.emissiveIntensity = 0.15 * k; light.intensity = p.lightIntensity * k;
          trails.forEach((t) => { t.mesh.visible = g.visible; });
          g.updateMatrixWorld(true); rubber?.sync();
          trails.forEach((t, j) => {
            tmp.set((j ? 1 : -1) * W * 0.35, 0.62, -L / 2).applyMatrix4(body.matrixWorld);
            const sc = Math.max(p.scale, 0.01);   // spacing and teleport distance follow the size (a toy car leaves a fine trail)
            if (t.pts.length && t.pts[0].distanceToSquared(tmp) > 400 * sc * sc) t.pts.length = 0;   // teleport (seek) → restart the trail
            if (!g.visible) t.pts.length = 0;                          // hidden: the trail starts afresh where it reappears
            if (!t.pts.length) t.pts.push(tmp.clone(), tmp.clone());
            if (t.pts[1].distanceToSquared(tmp) > 0.04 * sc * sc) { t.pts.unshift(tmp.clone()); if (t.pts.length > N) t.pts.pop(); }
            else t.pts[0].copy(tmp);                                  // the newest point always sits on the car
            const n = t.pts.length, op = Math.max(0, Math.min(1, props.trail));
            for (let i = 0; i < N; i++) {
              const a = t.pts[Math.min(i, n - 1)], b = t.pts[Math.min(i + 1, n - 1)];
              side.subVectors(a, b); side.set(-side.z, 0, side.x); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize().multiplyScalar(p.trailWidth * p.scale);
              t.pos.set([a.x - side.x, a.y, a.z - side.z, a.x + side.x, a.y, a.z + side.z], i * 6);
              const f = i < n ? Math.pow(1 - i / N, 1.4) * op : 0;
              t.col.set([tc.r * f, tc.g * f, tc.b * f, tc.r * f, tc.g * f, tc.b * f], i * 6);
            }
            t.mesh.geometry.attributes.position.needsUpdate = true; t.mesh.geometry.attributes.color.needsUpdate = true;
          });
        },
        anchor() { return g.position.clone(); },
      };
      return inst;
    },
  },

  scatter: {
    label: 'Scatter (tombstones, rocks, debris, pillars, old TVs, papers)', category: 'Props',
    params: { shape: P.select('tombstone', ['tombstone', 'stele', 'rock', 'box', 'pillar', 'tv', 'paper']), count: P.num(40, 1, 2000, 1), center: P.vec3([0, 0, 0]), area: P.vec3([60, 0, 60]),
      clear: P.num(0, 0, 200, 0.5), lane: P.num(0, 0, 200, 0.5), facing: P.select('random', ['random', 'lane', 'back']), pile: P.num(0, 0, 24, 1), pileCols: P.num(2, 1, 8, 1), screenColor: P.color('#8ff8ff'), size: P.vec3([0.7, 1, 0.25]), sizeJitter: P.num(0.3, 0, 1), turnJitter: P.num(0.08, 0, 1), tiltJitter: P.num(0.05, 0, 1),
      color: P.color('#2f8f84'), colorB: P.color('#256f68'), roughness: P.num(0.85, 0, 1), wear: P.num(0, 0, 1, 0.01), seed: P.num(1, 0, 999, 1), shadows: P.bool(true),
      floor: P.entity('', 'terrain'), sweepAxis: P.select('z', ['z', 'x', 'y', 'out']), sweepWidth: P.num(20, 0.1, 500, 0.5), sweepEvery: P.num(0, 0, 1000, 1),
      screenImage: P.image(''), screenCols: P.num(1, 1, 16, 1), screenRows: P.num(1, 1, 16, 1) },
    // area: x/z spread (m; y = height spread) · clear: keep a circle around the center empty · lane: keep a strip along z (|x| < lane) empty, e.g. a road
    // facing: random, or lane = each one turns its front (a TV's screen) towards that strip (turnJitter adds variety) · back = towards −z, and a little towards the strip: whoever drives along +z sees their fronts
    // pile: they stand in piles of this many instead (0 = loose), pileCols side by side, every other column half a step higher; the piles are spread evenly along z, on one side and the other of the strip, from the ground (center y) up
    // wear: stains, streaks and pores on them
    // floor: a terrain they stand on: each one at its own spot's height (center y is added)
    // fill: 0..1 how many are visible · glow: emissive (0..; for TVs: how bright the screens are) · x/y/z offset
    // sweep: 0..1 a wave of light runs over the TVs' screens and those it has left (or not reached) go this dark (1 = off) · sweepAt: where its front is (m from
    //   center along sweepAxis; out = distance from it), e.g. barPhase() * 90 · sweepWidth: how long the lit tail is · sweepEvery: another wave every so many metres (0 = one)
    // screenImage: pictures on the TVs' screens (tinted by screenColor), one sheet of 4:3 cells: each row a scene (screenRows), its columns the frames of its loop (screenCols)
    // pictures: 0..1 how many of the TVs show them (the others stay plain) · channel: -1 = each TV its own scene, 0, 1, 2… = all of them that row · frame: the loop's clock, in frames (e.g. t * 6)
    props: { fill: 1, glow: 0, x: 0, y: 0, z: 0, sweep: 0, sweepAt: 0, pictures: 0, channel: -1, frame: 0 },
    create({ scene, texture, entities }, p) {
      const [sw, sh, sd] = p.size;
      const parts = { tombstone: [[tombGeometry(), 0], [new THREE.BoxGeometry(1.3, 0.14, 1.7), 0.07]], stele: [[p.shape === 'stele' ? steleGeometry() : null, 0]],
        rock: [[rockGeometry(p.seed), 0.15]], box: [[new THREE.BoxGeometry(1, 1, 1), 0.5]], pillar: [[new THREE.CylinderGeometry(0.5, 0.5, 1, 10), 0.5]],
        tv: [[roundedBox(1, 0.78, 0.8, 0.07, 1), 0.39], [new THREE.PlaneGeometry(0.74, 0.56).translate(-0.06, 0, 0.401), 0.4, 'screen']],
        paper: [[new THREE.PlaneGeometry(1, 1), 0.5]] }[p.shape];
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: p.roughness, emissive: p.color, emissiveIntensity: 0, side: p.shape === 'paper' ? THREE.DoubleSide : THREE.FrontSide, vertexColors: p.shape === 'stele' });
      const screenMat = new THREE.MeshBasicMaterial({ color: p.screenColor }), screenC = new THREE.Color(p.screenColor), hasScreen = parts.some((q) => q[2] === 'screen');
      const g = new THREE.Group(); scene.add(g);
      let seed = (p.seed * 9301 + 49297) % 233280; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      const ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), c0 = v3(p.center), items = []; let pile = null;
      for (let i = 0; i < p.count; i++) {
        let x, z, tries = 0;
        do { x = (rnd() - 0.5) * p.area[0]; z = (rnd() - 0.5) * p.area[2]; } while (((p.clear && Math.hypot(x, z) < p.clear) || (p.lane && Math.abs(x) < p.lane)) && ++tries < 30);
        let k = 1 + (rnd() * 2 - 1) * p.sizeJitter, y = (rnd() - 0.5) * p.area[1];
        let yaw = p.facing === 'back' ? Math.PI + (x > 0 ? 0.35 : -0.35) : p.facing === 'lane' ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
        if (p.pile > 0) {   // its place in its pile; the first of each pile chooses where it stands
          const j = i % p.pile, gi = Math.floor(i / p.pile), n = Math.ceil(p.count / p.pile), cols = Math.max(1, p.pileCols | 0), sd1 = gi % 2 ? -1 : 1;
          if (!j) pile = { x: sd1 * (p.lane + rnd() * Math.max(0, p.area[0] / 2 - p.lane)), z: ((gi + 0.5 + (rnd() - 0.5) * 0.5) / n - 0.5) * p.area[2], k };
          k = pile.k; yaw = p.facing === 'back' ? Math.PI + sd1 * 0.35 : p.facing === 'lane' ? -sd1 * Math.PI / 2 : 0;
          const col = j % cols, side = (col - (cols - 1) / 2) * sw * k * 1.06; x = pile.x + Math.cos(yaw) * side; z = pile.z - Math.sin(yaw) * side; y = (Math.floor(j / cols) + (col % 2) * 0.5) * sh * k * (p.shape === 'tv' ? 0.82 : 1.02);
        }
        items.push({ pos: new THREE.Vector3(c0.x + x, c0.y + y, c0.z + z), scl: new THREE.Vector3(sw * k, sh * k, sd * k),
          q: new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * p.tiltJitter * 2, yaw + (rnd() - 0.5) * p.turnJitter * Math.PI * 2, (rnd() - 0.5) * p.tiltJitter * 2, 'YXZ')),
          col: ca.clone().lerp(cb, rnd()), rank: rnd() });
      }
      const meshes = parts.map(([geo, y, kind]) => { geo.translate(0, y, 0); const m = new THREE.InstancedMesh(geo, kind === 'screen' ? screenMat : mat, p.count); m.userData.screen = kind === 'screen';
        m.castShadow = m.receiveShadow = p.shadows && kind !== 'screen'; g.add(m); return m; });
      const white = new THREE.Color(1, 1, 1);
      const m4 = new THREE.Matrix4(), zero = new THREE.Vector3(0, 0, 0);
      const along = (it) => { const d = it.pos.clone().sub(c0); return p.sweepAxis === 'out' ? Math.hypot(d.x, d.z) : d[p.sweepAxis || 'z']; };
      const screens = meshes.find((m) => m.userData.screen), at = screens ? items.map(along) : [], tint = new THREE.Color();
      const rest = (it) => 0.7 + 0.3 * it.rank; let swept = false;
      const sweep = (k, front) => {
        if (!screens || (!k && !swept)) return; swept = k > 0;
        const w = Math.max(0.1, p.sweepWidth), edge = w * 0.12, every = p.sweepEvery;   // edge: the front's soft lip
        items.forEach((it, i) => {
          let d = front - at[i] + edge; if (every > 0) d -= Math.floor(d / every) * every;
          const lit = d < 0 ? 0 : d < edge ? d / edge : Math.max(0, 1 - (d - edge) / w) ** 2;
          screens.setColorAt(i, tint.setScalar(rest(it) * (1 - k * (1 - lit))));
        });
        screens.instanceColor.needsUpdate = true;
      };
      let pics = null, picsReady = false;
      if (screens && p.screenImage) {
        pics = { uPicMap: { value: null }, uPic: { value: new THREE.Vector4(0, -1, 0, 0) }, uPicN: { value: new THREE.Vector2(Math.max(1, p.screenCols | 0), Math.max(1, p.screenRows | 0)) } };
        pics.uPicMap.value = texture?.(p.screenImage, () => { picsReady = true; }) || null;
        // per TV: its scene, where its loop starts, and its place in the queue for `pictures` (golden-ratio steps: neighbours in the list differ)
        const own = new Float32Array(p.count * 3); items.forEach((it, i) => own.set([i % pics.uPicN.value.y, (i * 0.618034) % 1 * pics.uPicN.value.x, (i * 0.754878) % 1], i * 3));
        screens.geometry.setAttribute('aPic', new THREE.InstancedBufferAttribute(own, 3));
        screenMat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, pics);
          sh.vertexShader = 'attribute vec3 aPic; varying vec3 vPic; varying vec2 vPicUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPic = aPic; vPicUv = uv;');
          sh.fragmentShader = 'uniform sampler2D uPicMap; uniform vec4 uPic; uniform vec2 uPicN; varying vec3 vPic; varying vec2 vPicUv;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            if (vPic.z < uPic.x) {
              float row = uPic.y < -0.5 ? floor(vPic.x + 0.5) : mod(floor(uPic.y + 0.5), uPicN.y), col = floor(mod(uPic.z + vPic.y, uPicN.x));
              vec2 cell = clamp(vPicUv, 0.012, 0.988);
              diffuseColor.rgb *= texture2D(uPicMap, vec2(col + cell.x, uPicN.y - 1.0 - row + cell.y) / uPicN).rgb;
            }`);
        };
        screenMat.customProgramCacheKey = () => 'tv-pictures';
      }
      let last = -1, grounded = !p.floor;
      return { object: g, update(props) {
        g.position.set(props.x, props.y, props.z);
        const ter = grounded ? null : entities.get(p.floor)?.inst;
        if (ter?.heightAt) { grounded = true; last = -1; for (const it of items) { const h = ter.heightAt(it.pos.x, it.pos.z); if (Number.isFinite(h)) it.pos.y += h; } for (const m of meshes) m.boundingSphere = null; }
        if (pics) pics.uPic.value.set(picsReady ? clamp01(props.pictures) * 1.001 : 0, props.channel ?? -1, +props.frame || 0, 0);
        if (hasScreen) screenMat.color.copy(screenC).multiplyScalar(Math.max(0, props.glow)); else mat.emissiveIntensity = Math.max(0, props.glow);
        const f = Math.max(0, Math.min(1, props.fill)); if (f !== last) { last = f;
          items.forEach((it, i) => { m4.compose(it.pos, it.q, it.rank < f ? it.scl : zero); meshes.forEach((m) => { m.setMatrixAt(i, m4); m.setColorAt(i, m.userData.screen ? white.clone().multiplyScalar(rest(it)) : it.col); }); });
          meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
        }
        sweep(clamp01(props.sweep), +props.sweepAt || 0);
      } };
    },
  },

  pagoda: {
    label: 'Pagoda tower (floors of rooms that light up)', category: 'Architecture',
    // wear: stains, streaks and pores on its walls and roofs
    params: { wear: P.num(0, 0, 1, 0.01), position: P.vec3([0, 0, -60]), levels: P.num(9, 1, 40, 1), width: P.num(9, 2, 80, 0.5), taper: P.num(0.035, 0, 0.1, 0.005), levelHeight: P.num(5.5, 1, 30, 0.5),
      eave: P.num(1.8, 0, 10, 0.1), eaveHeight: P.num(1.3, 0.1, 10, 0.1), twist: P.num(7, 0, 45, 1), roomsPerSide: P.num(2, 1, 6, 1), slats: P.num(7, 0, 20, 1),
      color: P.color('#8c0f14'), roomColor: P.color('#fff1e6'), darkColor: P.color('#1c0306'), burstColor: P.color('#ff3a1a'), door: P.bool(false), slant: P.num(0, -45, 45, 1), facets: P.bool(false) },
    // door: the middle room of each side is a tall open doorway, down to the terrace (use an odd roomsPerSide) · slant: the slats lean (degrees) · facets: each side of the flared floors shaded flat
    // litMask / burstMask: floors (bit 0 = ground floor) lit / with burst bulbs · active: floor being charged (-1 none) · charge 0..1: its rooms warming up
    // flash 0..1: burst flash · glow: brightness · x/y/z offset (e.g. rising) · anchor = the floor in focus (follow shots climb with it)
    props: { litMask: 0, burstMask: 0, active: -1, charge: 0, flash: 0, glow: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const g = new THREE.Group(); scene.add(g);
      const base = v3(p.position);
      const mat = matter(new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.9, flatShading: p.facets }), { wear: p.wear, grain: 1.6 });
      const slatMat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.8 });
      const roomMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const n = p.levels, perLevel = 4 * p.roomsPerSide;
      const rooms = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), roomMat, n * perLevel);
      const nSlats = n * perLevel * p.slats, slats = nSlats ? new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), slatMat, nSlats) : null;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const levelY = [];
      let ri = 0, si = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.max(1, p.width * (1 - i * p.taper)), y0 = i * p.levelHeight, bodyH = p.levelHeight - p.eaveHeight;
        const lv = new THREE.Group(); lv.rotation.y = ((i % 2 ? -1 : 1) * p.twist * Math.PI) / 180; g.add(lv);
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, w), mat); body.position.y = y0 + p.eaveHeight + bodyH / 2; body.castShadow = body.receiveShadow = true; lv.add(body);
        // eave: a square slab wider at the top (the pagoda's flared floors)
        const eave = new THREE.Mesh(new THREE.CylinderGeometry(((w + p.eave * 2) / 2) * Math.SQRT2, (w / 2) * Math.SQRT2, p.eaveHeight, 4, 1), mat);
        eave.rotation.y = Math.PI / 4; eave.position.y = y0 + p.eaveHeight / 2; lv.add(eave);
        levelY.push(y0 + p.eaveHeight + bodyH / 2);
        lv.updateMatrix();
        const rw = (w / p.roomsPerSide) * 0.62, rh = bodyH * 0.62;
        for (let s = 0; s < 4; s++) for (let r = 0; r < p.roomsPerSide; r++) {
          const door = p.door && r === (p.roomsPerSide - 1) / 2, fw = door ? rw * 0.6 : rw, fh = door ? bodyH * 0.9 : rh, fy = door ? levelY[i] - bodyH * 0.05 : levelY[i];
          const ang = (s * Math.PI) / 2, along = (r - (p.roomsPerSide - 1) / 2) * (w / p.roomsPerSide);
          const local = new THREE.Vector3(along, fy, w / 2 + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
          e.set(0, ang, 0); q.setFromEuler(e);
          m4.compose(local, q, new THREE.Vector3(fw, fh, 1)).premultiply(lv.matrix); rooms.setMatrixAt(ri++, m4);
          for (let k = 0; k < p.slats; k++) {
            const off = new THREE.Vector3(along + (k - (p.slats - 1) / 2) * (rw / p.slats), levelY[i], w / 2 + 0.08).applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
            if (p.slant) q.setFromEuler(e.set(0, ang, (p.slant * Math.PI) / 180, 'YXZ'));
            m4.compose(off, q, new THREE.Vector3((rw / p.slats) * (door ? 0 : 0.35), door ? 0 : rh * (p.slant ? 1.1 : 1.02), door ? 0 : 0.08)).premultiply(lv.matrix); slats.setMatrixAt(si++, m4);
          }
        }
      }
      g.add(rooms); if (slats) g.add(slats);
      const cRoom = new THREE.Color(p.roomColor), cDark = new THREE.Color(p.darkColor), cBurst = new THREE.Color(p.burstColor), c = new THREE.Color();
      for (let i = 0; i < n * perLevel; i++) rooms.setColorAt(i, cDark);   // colours must exist before the first render (shader variant)
      let key = '', focusY = levelY[0];
      return { object: g,
        update(props, dt) {
          g.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
          const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
          const lit = num(props.litMask) | 0, burst = num(props.burstMask) | 0, act = Math.round(num(props.active, -1)), charge = num(props.charge), flash = num(props.flash), glow = num(props.glow, 1);
          // the floor in focus: the one being charged, else the highest lit/burst one
          let f = act >= 0 ? act : -1; if (f < 0) for (let i = n - 1; i >= 0; i--) if (((lit | burst) >> i) & 1) { f = i; break; }
          const ty = levelY[Math.max(0, Math.min(n - 1, f < 0 ? 0 : f))];
          focusY += (ty - focusY) * Math.min(1, (dt || 0) * 2.5);
          const k = `${lit}|${burst}|${act}|${charge.toFixed(2)}|${flash.toFixed(2)}|${glow.toFixed(2)}`;
          if (k === key) return; key = k;
          for (let i = 0; i < n; i++) {
            if ((burst >> i) & 1) c.copy(cDark).lerp(cBurst, Math.max(0, Math.min(1, flash)));
            else if ((lit >> i) & 1) c.copy(cRoom).multiplyScalar(Math.max(0, glow));
            else if (i === act) c.copy(cDark).lerp(cRoom, Math.max(0, Math.min(1, charge)) * 0.75);
            else c.copy(cDark);
            for (let r = 0; r < perLevel; r++) rooms.setColorAt(i * perLevel + r, c);
          }
          if (rooms.instanceColor) rooms.instanceColor.needsUpdate = true;
        },
        anchor() { return new THREE.Vector3(g.position.x, g.position.y + focusY, g.position.z); },
      };
    },
  },

  dust: dustPrefab(P),
  tracks: tracksPrefab(P),
  buggy: buggyPrefab(P),
  mirrorFloor: mirrorFloorPrefab(P),
  stele: stelePrefab(P),
  lathe: lathePrefab(P),
  wreck: wreckPrefab(P),
  mist: mistPrefab(P),
  cloudscape: cloudscapePrefab(P),
  cloudbank: cloudbankPrefab(P),
  glints: glintsPrefab(P),
  roadside: roadsidePrefab(P),
  scaffold: scaffoldPrefab(P),
  helixRamp: helixRampPrefab(P),
  beastHead: beastHeadPrefab(P),
  bullet: bulletPrefab(P),
  launcher: launcherPrefab(P, { merge: mergeByMaterial }), sawnOff: sawnOffPrefab(P, { merge: mergeByMaterial }),
  grinShell: grinShellPrefab(P),
  looseWheel: looseWheelPrefab(P, { merge: mergeByMaterial }),
  shiftGate: shiftGatePrefab(P),
  festoon: festoonPrefab(P),

  streaks: {
    label: 'Speed streaks (lines rushing past a moving target)', category: 'Effects',
    params: { target: P.entity(''), count: P.num(140, 1, 2000, 1), area: P.vec3([16, 7, 90]), length: P.num(4, 0.1, 50, 0.1), width: P.num(0.04, 0.005, 2, 0.005),
      color: P.color('#bfefff'), clear: P.num(2.5, 0, 50, 0.1), seed: P.num(1, 0, 999, 1), blend: P.select('add', ['add', 'normal']) },   // blend: add = light (dark worlds) · normal = paint (bright worlds)
    // In the target's frame (turns with it): area = width × height × depth (from behind it to ahead); clear = empty corridor (m) around it
    // speed: m/s they rush back at (e.g. the car's speed) · glow: opacity (0 = off) · stretch: length multiplier
    props: { speed: 20, glow: 1, stretch: 1 },
    create({ scene, entities }, p) {
      const n = p.count | 0, geo = new THREE.BoxGeometry(1, 1, 1);
      const mat = new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0, blending: p.blend === 'normal' ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, fog: true });
      const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; scene.add(mesh);
      let r = (p.seed + 1) * 9301; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      const pts = Array.from({ length: n }, () => {
        let x, y; do { x = (rnd() - 0.5) * p.area[0]; y = rnd() * p.area[1]; } while (Math.abs(x) < p.clear && y < p.clear * 0.8);
        return { x, y, z: rnd() * p.area[2], k: 0.6 + rnd() * 0.8 };
      });
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), sc = new THREE.Vector3();
      return {
        object: mesh,
        dispose() { geo.dispose(); mat.dispose(); },
        update(props, dt) {
          const tgt = p.target && entities.get(p.target)?.inst?.object;
          const a = tgt ? tgt.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
          const d = new THREE.Vector3(0, 0, 1); if (tgt) { d.transformDirection(tgt.matrixWorld); d.y = 0; d.normalize(); }
          const yaw = Math.atan2(d.x, d.z); q.setFromAxisAngle(up, yaw);
          mat.opacity = Math.max(0, Math.min(1, props.glow)) * 0.55; mesh.visible = mesh.visible && props.glow > 0.01;
          const behind = p.area[2] * 0.25, L = p.length * props.stretch;
          pts.forEach((s, i) => {
            s.z -= props.speed * s.k * dt; if (s.z < -behind) s.z += p.area[2];
            pos.set(s.x, s.y, s.z).applyQuaternion(q).add(a);
            sc.set(p.width, p.width, L * s.k);
            m4.compose(pos, q, sc); mesh.setMatrixAt(i, m4);
          });
          mesh.instanceMatrix.needsUpdate = true;
        },
      };
    },
  },

  trail: {
    label: 'Trail (glowing ribbon behind a moving entity)', category: 'Effects',
    params: { target: P.entity(''), color: P.color('#ff4fd8'), colorB: P.color('#ffd23a'), width: P.num(0.25, 0.01, 10, 0.01), length: P.num(40, 2, 400, 1), offset: P.vec3([0, 0, 0]) },
    // opacity 0..1 · it follows the target's position (+ offset) and is hidden with it
    props: { opacity: 1 },
    create({ scene, entities }, p) {
      const r = makeRibbon(scene, { length: p.length, width: p.width, color: p.color, colorB: p.colorB }), g = new THREE.Group(), off = v3(p.offset), q = new THREE.Vector3();
      scene.add(g);
      return { object: g, reset: () => r.reset(), dispose: () => r.dispose(),
        update(props) {
          const e = entities.get(p.target), a = e?.inst?.anchor?.('root');
          if (!a) { r.mesh.visible = false; return; }
          r.push(q.copy(a).add(off), props.opacity, props.visible > 0.5 && (e.props.visible ?? 1) > 0.5);
        } };
    },
  },

  road: {
    label: 'Road / ribbon (glowing strip along a gentle curve)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), length: P.num(200, 1, 5000, 1), width: P.num(1.2, 0.05, 50, 0.05), amplitude: P.num(4, 0, 200, 0.1), wavelength: P.num(90, 1, 2000, 1),
      color: P.color('#f2f6ff'), edgeColor: P.color('#7fb8ff'), segments: P.num(300, 8, 3000, 1), fog: P.bool(true),
      asphalt: P.color(''), dash: P.num(0, 0, 50, 0.05), gap: P.num(0.7, 0, 50, 0.05), lineWidth: P.num(0.2, 0.01, 5, 0.01),
      calmFrom: P.num(0, 0, 5000, 1), calmLength: P.num(0, 0, 5000, 1), shaded: P.bool(false), wet: P.num(0, 0, 1, 0.05),
    // shaded: the asphalt takes the scene's light and the shadows of what drives over it (off: a flat colour)
      turn: P.num(0, -360, 360, 1), barrier: P.num(0, 0, 10, 0.05), deck: P.num(0, 0, 20, 0.1), barrierColor: P.color('#cfc9be'),
      radius: P.num(0, -1000, 1000, 0.5), climb: P.num(0, -200, 200, 0.5), bank: P.num(0, -45, 45, 0.5), piers: P.num(0, 0, 500, 1), pierDepth: P.num(20, 0.5, 300, 0.5) },
    // radius (m, 0 = the wavy line above): a ring or a spiral instead, turning towards +x (negative: towards −x) · climb: metres it rises each full turn (negative = down) · bank (degrees): the outer edge raised
    //   After s metres of road, a = s / radius: x = radius·(1 − cos a), z = radius·sin a, y = climb·a / 2π, heading a / 2π turns; o metres across (+x at the start) add x + o·cos a, z − o·sin a, y − o·tan(bank)
    // piers: a pillar every so many metres under the slab, pierDepth long (0 = none)
    // turn (degrees): the whole road turned about its start · barrier / deck (m): walls along both edges, and the slab's depth under them — an elevated road
    // wet (asphalt only): 0 = matte … 1 = a wet road that catches the lights' glints
    // Its centre line is x = amplitude · sin(2π · z / wavelength), z from 0 to length (from position): use the same formula in a sheet to know where the road is.
    // calmFrom / calmLength: straight until z = calmFrom, then the curve grows to full amplitude over calmLength metres
    // (x = amplitude · smoothstep(calmFrom, calmFrom + calmLength, z) · sin(…); calmLength 0 = curved all along)
    // asphalt (empty = a glowing ribbon): a painted road of that colour with a centre line (color; dashed when dash > 0: dash / gap metres) and edge lines (edgeColor)
    // glow: brightness · reveal: 0..1 how much of it is drawn (from the start) · x/y/z offset
    props: { glow: 1, reveal: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const n = Math.max(2, p.segments | 0), calm = (z) => { if (!(p.calmLength > 0)) return 1; const u = Math.min(1, Math.max(0, (z - p.calmFrom) / p.calmLength)); return u * u * (3 - 2 * u); },
        cx = (z) => p.amplitude * calm(z) * Math.sin((2 * Math.PI * z) / p.wavelength);
      const bk = Math.tan((p.bank * Math.PI) / 180);
      const frameAt = (z) => {
        if (p.radius) { const a = z / p.radius; return { x: p.radius * (1 - Math.cos(a)), y: (p.climb * Math.abs(a)) / (2 * Math.PI), z: p.radius * Math.sin(a), nx: Math.cos(a), nz: -Math.sin(a) }; }
        const dx = (cx(z + 0.01) - cx(z)) / 0.01, nx = 1 / Math.hypot(1, dx); return { x: cx(z), y: 0, z, nx, nz: -dx * nx };
      };
      const group = new THREE.Group(), base = v3(p.position); scene.add(group);
      const parts = [];   // { mesh, zs: z of each quad's start (sorted), per: indices per quad }
      // a strip from offset a to b (metres across the road), only where on(z) is true
      const strip = (a, b, y, colA, colB, cMid, on = () => true, step = p.length / n) => {
        const pos = [], col = [], idx = [], zs = []; let v = 0;
        for (let z = 0; z < p.length - 1e-6; z += step) {
          const z2 = Math.min(p.length, z + step); if (!on(z, z2)) continue;
          const f0 = frameAt(z), f1 = frameAt(z2), m = (a + b) / 2;
          for (const f of [f0, f1]) for (const [o, c] of [[a, colA], [m, cMid], [b, colB]]) { pos.push(f.x + f.nx * o, f.y + y - o * bk, f.z + f.nz * o); col.push(c.r, c.g, c.b); }
          idx.push(v, v + 3, v + 1, v + 1, v + 3, v + 4, v + 1, v + 4, v + 2, v + 2, v + 4, v + 5); v += 6; zs.push(z);
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
        const lit = parts.length === 0 && p.asphalt && (p.wet > 0 || p.shaded);   // the wet asphalt is lit (glints); the paint keeps glowing
        const mat = new (lit ? THREE.MeshStandardMaterial : THREE.MeshBasicMaterial)({ userData: { wear: !!lit, noRim: true }, vertexColors: true, side: THREE.DoubleSide, fog: p.fog, polygonOffset: true, polygonOffsetFactor: -parts.length, polygonOffsetUnits: -parts.length,
          ...(lit ? { roughness: 1 - 0.82 * (p.wet || 0), metalness: 0 } : {}) });
        const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = !!(lit && p.shaded); if (lit && p.shaded) geo.computeVertexNormals(); group.add(mesh); parts.push({ mesh, mat, zs }); return mesh;
      };
      const mid = new THREE.Color(p.color), edge = new THREE.Color(p.edgeColor), hw = p.width / 2;
      if (!p.asphalt) strip(-hw, hw, 0, edge, edge, mid);
      else {
        const as = new THREE.Color(p.asphalt), lw = p.lineWidth;
        strip(-hw, hw, 0, as, as, as);
        const period = p.dash + p.gap, dashed = p.dash > 0 && period > 0, fine = Math.min(p.length / n, dashed ? p.dash / 2 : 1e9);
        strip(-lw / 2, lw / 2, 0.003, mid, mid, mid, dashed ? (z) => (z % period) < p.dash : undefined, fine);
        for (const s of [-1, 1]) strip(s * (hw - lw * 1.4), s * (hw - lw * 0.7), 0.003, edge, edge, edge);
      }
      if (p.barrier > 0 || p.deck > 0) {   // each side: a wall from the slab's foot to the barrier's top, 0.3 m thick
        const pos = [], idx = [], t = 0.3, y0 = -p.deck, y1 = p.barrier, step = p.length / n; let v = 0;
        for (const s of [-1, 1]) {
          const ring = [[hw, 0], [hw, y1], [hw + t, y1], [hw + t, y0]], start = v;
          for (let i = 0; i <= n; i++) { const z = Math.min(p.length, i * step), f = frameAt(z); for (const [o, y] of ring) pos.push(f.x + f.nx * o * s, f.y + y - o * s * bk, f.z + f.nz * o * s); v += 4; }
          for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = start + i * 4 + k, b = a + 4; idx.push(...(s > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
        }
        if (p.deck > 0) {   // the slab's underside, seen from below
          const start = v; for (let i = 0; i <= n; i++) { const f = frameAt(Math.min(p.length, i * step)); for (const o of [-hw - t, hw + t]) pos.push(f.x + f.nx * o, f.y + y0 - o * bk, f.z + f.nz * o); v += 2; }
          for (let i = 0; i < n; i++) { const a = start + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
        }
        let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo = geo.toNonIndexed(); geo.computeVertexNormals();
        if (p.piers > 0) {
          const list = [geo];
          for (let z = p.piers / 2; z < p.length; z += p.piers) { const f = frameAt(z), turnY = Math.atan2(-f.nz, f.nx);
            for (const [w, hh, d, y] of [[p.width * 0.16, p.pierDepth, p.width * 0.13, y0 - p.pierDepth / 2], [p.width * 0.8, 1.1, p.width * 0.15, y0 - 0.55]]) { const g = new THREE.BoxGeometry(w, hh, d); g.deleteAttribute('uv'); list.push(g.rotateY(turnY).translate(f.x, f.y + y, f.z)); } }
          geo = mergeGeo(list);
        }
        const wall = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: p.barrierColor, roughness: 0.9, side: THREE.DoubleSide, fog: p.fog, userData: { wear: true } })); wall.castShadow = wall.receiveShadow = true; group.add(wall);
      }
      group.rotation.y = (p.turn * Math.PI) / 180;
      return { object: group, update(props) {
        group.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
        const g = Math.max(0, props.glow), upTo = clamp01(props.reveal) * p.length;
        parts.forEach((q) => {
          q.mat.color.setScalar(g);
          let k = q.zs.length; if (upTo < p.length) { k = 0; while (k < q.zs.length && q.zs[k] < upTo) k++; }
          q.mesh.geometry.setDrawRange(0, k * 12);
        });
      }, anchor: () => group.position.clone() };
    },
  },

  burst: {
    label: 'Burst (shards, star, panels, papers or poles flying out)', category: 'Effects',
    params: { shape: P.select('shard', ['shard', 'star', 'panel', 'paper', 'pole']), count: P.num(60, 1, 1000, 1), color: P.color('#ff3fd0'), colorB: P.color('#ffffff'),
      size: P.num(0.4, 0.01, 20, 0.01), speed: P.num(8, 0, 200, 0.1), life: P.num(1.6, 0.1, 20, 0.1), gravity: P.num(-4, -50, 50, 0.1),
      direction: P.vec3([0, 0, 0]), spread: P.num(1, 0, 2, 0.05), position: P.vec3([0, 0, 0]), unlit: P.bool(true), seed: P.num(1, 0, 999, 1) },
    // time: seconds since it went off (≤ 0 = hidden), e.g. t - pursuit.hitT · x/y/z: where (offset from position) · glow: opacity
    // direction (0,0,0) = all around; otherwise pieces fly that way, spread = how wide
    props: { time: 0, x: 0, y: 0, z: 0, glow: 1 },
    create({ scene }, p) {
      const b = makeBurst(scene, p), base = v3(p.position), o = new THREE.Vector3();
      return { object: b.mesh, update(props) { o.set(base.x + props.x, base.y + props.y, base.z + props.z); b.update(o, props.time, props.glow, props.visible > 0.5); }, anchor: () => o.clone() };
    },
  },

  crt: crtPrefab(P),

  slabTower: {
    label: 'Slab tower (jagged skyscraper / mould of stacked slabs)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), count: P.num(16, 1, 200, 1), slab: P.vec3([6, 1.5, 6]), turnJitter: P.num(0.12, 0, 1, 0.01), offsetJitter: P.num(0.5, 0, 10, 0.05),
      color: P.color('#8d929a'), colorB: P.color('#3f434a'), roughness: P.num(0.7, 0, 1), seed: P.num(1, 0, 999, 1) },
    // peel 0..1: slabs blown off one by one (random order), flying outwards · collapse 0..1: the whole stack tumbles down
    // carved: bitmask of slabs knocked off one at a time (bit 0 = the bottom slab; e.g. a sheet var built with setbit), each flies off when its bit turns on
    // chiselAt: which slab a tool is pressing on (0 = bottom … count−1 = top; −1 = none) · chisel 0..1: how hard — that slab gives way and trembles
    // x/y/z offset · scale · glow (emissive, colour = colorB)
    props: { peel: 0, collapse: 0, carved: 0, chiselAt: -1, chisel: 0, x: 0, y: 0, z: 0, scale: 1, glow: 0 },
    create({ scene }, p) {
      const [sw, sh, sd] = p.slab, n = p.count | 0;
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: p.roughness, emissive: p.colorB, emissiveIntensity: 0 });
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n); mesh.castShadow = mesh.receiveShadow = true;
      const g = new THREE.Group(); g.add(mesh); scene.add(g);
      let sd0 = (p.seed * 9301 + 49297) % 233280; const rnd = () => ((sd0 = (sd0 * 9301 + 49297) % 233280) / 233280);
      const ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), items = [];
      for (let i = 0; i < n; i++) {
        const k = 0.8 + rnd() * 0.45, out = new THREE.Vector3(rnd() - 0.5, 0.3 + rnd() * 0.6, rnd() - 0.5).normalize();
        items.push({ pos: new THREE.Vector3((rnd() - 0.5) * p.offsetJitter, (i + 0.5) * sh, (rnd() - 0.5) * p.offsetJitter), yaw: (rnd() - 0.5) * p.turnJitter * Math.PI * 2,
          tilt: (rnd() - 0.5) * 0.12, scl: new THREE.Vector3(sw * k, sh * (0.85 + rnd() * 0.3), sd * k), rank: rnd(), out, spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(6),
          fall: new THREE.Vector3((rnd() - 0.5) * 2, 0, (rnd() - 0.5) * 2) });
        mesh.setColorAt(i, ca.clone().lerp(cb, rnd() * 0.8));
      }
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pp = new THREE.Vector3(), sc = new THREE.Vector3(), base = v3(p.position), H = n * sh;
      let key = '';
      const cutT = new Array(n).fill(null);   // song time each carved slab came off (forgotten when time runs backwards past it)
      return { object: g, update(props, dt, t = 0) {
        g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); g.scale.setScalar(Math.max(0.001, props.scale));
        mat.emissiveIntensity = Math.max(0, props.glow);
        const cv = Math.max(0, Math.floor(props.carved || 0)), at = Math.round(props.chiselAt ?? -1), ch = clamp01(props.chisel || 0);
        let moving = ch > 0 && at >= 0;
        for (let i = 0; i < n; i++) {
          const on = Math.floor(cv / 2 ** i) % 2 === 1;
          if (!on || (cutT[i] !== null && t < cutT[i])) cutT[i] = on ? t : null; else if (cutT[i] === null) cutT[i] = t;
          if (cutT[i] !== null && t - cutT[i] < 1.6) moving = true;
        }
        const pe = clamp01(props.peel), co = clamp01(props.collapse), k = `${pe.toFixed(3)}|${co.toFixed(3)}|${cv}`; if (k === key && !moving) return; key = k;
        items.forEach((it, i) => {
          const fc = cutT[i] === null ? 0 : clamp01((t - cutT[i]) / 1.4);     // carved off: flies out over 1.4 s
          const f = Math.max(clamp01((pe - it.rank * 0.9) / 0.1), fc);          // this slab's own "blown off" progress
          const press = i === at && fc === 0 ? ch : 0;                           // under the chisel: pushed in and trembling
          pp.copy(it.pos).addScaledVector(it.out, f * f * 3 * H);
          if (press) { pp.x -= it.scl.x * 0.12 * press; pp.y += Math.sin(t * 70 + i) * 0.03 * press * it.scl.y; pp.z += Math.cos(t * 83 + i) * 0.04 * press * it.scl.z; }
          pp.y -= co * co * it.pos.y; pp.addScaledVector(it.fall, co * H * 0.25 * (it.pos.y / H));
          e.set(it.tilt + it.spin.x * f + co * it.fall.x * 0.8, it.yaw + it.spin.y * f, it.spin.z * f + co * it.fall.z * 0.8); q.setFromEuler(e);
          sc.copy(it.scl).multiplyScalar(Math.max(0, 1 - f * 0.85));
          m4.compose(pp, q, sc); mesh.setMatrixAt(i, m4);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }, anchor: () => g.position.clone().add(new THREE.Vector3(0, H * g.scale.y * 0.5, 0)) };
    },
  },

  street: streetPrefab(P),
  shopfront: shopfrontPrefab(P),
  stairway: stairwayPrefab(P),
  avatar: avatarPrefab(P, { heldItem, accessories }),
  debris: debrisPrefab(P),
  skyline: skylinePrefab(P),
  landmark: landmarkPrefab(P),
  prop: propPrefab(P),
  splash: splashPrefab(P),
  cones: conesPrefab(P),
  eyeMacro: eyeMacroPrefab(P),
  mouthMacro: mouthMacroPrefab(P),
  gagFace: gagFacePrefab(P),
  headModel: headModelPrefab(P, { glassMaterial }),
  bigHand: bigHandPrefab(P),
  microbot: microbotPrefab(P),
  rearMirror: rearMirrorPrefab(P),
  tendrils: tendrilsPrefab(P),
  fire: firePrefab(P),

  terrain: {
    label: 'Organic terrain (dunes, hills, a giant body)', category: 'Environment',
    params: { position: P.vec3([0, 0, 0]), size: P.vec3([80, 0, 500]), segments: P.num(160, 8, 600, 1), height: P.num(8, 0, 200, 0.1), feature: P.num(40, 1, 1000, 1),
      roundness: P.num(0.6, 0, 1, 0.05), level: P.text(''), color: P.color('#e9e7e3'), colorB: P.color('#bdbab4'), roughness: P.num(0.9, 0, 1), seed: P.num(1, 0, 999, 1), calmFrom: P.num(0, 0, 3000, 1), calmOver: P.num(80, 1, 1000, 1), calm: P.num(1, 0, 1, 0.01),
      model: P.model(''), modelSize: P.vec3([100, 40, 400]), modelAt: P.num(0, -1000, 3000, 1), smooth: P.num(3, 0, 40, 0.1), detail: P.num(0, 0, 6, 0.05), detailSize: P.num(18, 1, 200, 1), fill: P.num(0, 0, 1, 0.01), fillWidth: P.num(50, 0, 500, 1), fillFrom: P.num(-1000, -1000, 3000, 1), sway: P.num(0, -200, 200, 0.5), swayLength: P.num(300, 10, 3000, 1), swayFrom: P.num(0, -1000, 3000, 1), armsOut: P.num(0, -180, 180, 1), legsOut: P.num(0, -90, 90, 0.5), sculpt: P.text(''), creases: P.text(''), road: P.text(''), roadWidth: P.num(20, 0, 500, 1), roadSmooth: P.num(9, 0, 60, 0.5), lift: P.num(0, -200, 200, 0.5), liftAt: P.num(0, -1000, 3000, 1), liftOver: P.num(60, 1, 1000, 1), folds: P.num(0, 0, 50, 0.05), foldSize: P.num(40, 1, 1000, 0.1), foldAt: P.num(0, -1000, 3000, 0.1), polish: P.num(0, 0, 30, 0.5), shade: P.num(0, 0, 1, 0.01), shadeFrom: P.vec3([-34, 20, 16]), shadeSoft: P.num(5, 0.1, 60, 0.1), cavity: P.num(0, 0, 3, 0.05), cavitySize: P.num(9, 0.5, 200, 0.5), reach: P.num(0, 0, 5000, 10), farHeight: P.num(60, 0, 1000, 1), bare: P.num(0, 0, 1, 0.01), ripples: P.num(0, 0, 1, 0.01), rippleSize: P.num(2.2, 0.1, 50, 0.1), grain: P.num(0, 0, 1, 0.01), lumps: P.num(0, 0, 1, 0.01), lumpSize: P.num(1.6, 0.1, 20, 0.1), castShadow: P.bool(true),
      wetColor: P.color(''), glintColor: P.color('#ffb070'), glintDir: P.vec3([0, 0.08, 1]) },
    // wetColor: the ground can get wet (empty = never): its tone then · wet (prop, 0..1): how much of it has that tone · glint (prop, 0..): the sun's path on the wet ripples, glintColor, with the sun towards glintDir (match sky.sunDirection)
    // model: a standing figure (or any upright .glb) laid on its back under the sand: the ground takes its shape, feet first, head at the far end ·
    //   modelSize: its width, relief and length in m · modelAt: where its feet are (m along z) · smooth: how much the sand rounds it off (m). height/feature are then the dunes on top of it
    // detail: brings out its anatomy (muscles, face): × what stands out from its surroundings, detailSize m wide
    // fill: how much sand fills the gap down its middle (between the legs), up to fillWidth m wide, from fillFrom on (m along z): 0 = a gorge … 1 = level
    // sway: the figure lies curved like an S, this many m to each side, one S every swayLength m, starting at swayFrom (it grows over the first 120 m).
    //   Its middle line, for formulas: sway * smoothstep(swayFrom, swayFrom + 120, z) * sin(2 * PI() * (z - swayFrom) / swayLength)
    // armsOut / legsOut: turn a rigged figure's arms up and legs apart (deg) before laying it down
    // sculpt: bumps and hollows worked by hand into the figure: "x z width length height; …" (m; x off the middle is done on both sides; a negative height presses in)
    // creases: cloth creases in it: "x z x2 z2 width depth; …" (m; from one point to another, on both sides)
    // road: a soft lane through all that detail for whatever drives on it: "z x width; …" (m; the width is optional), roadWidth m to each side, smoothed by roadSmooth m
    // lift: raises (m) a stretch of the figure around liftAt (m along z), fading out over liftOver m each way: knees bent upwards, a raised chest
    // folds: soft folds across the figure, like cloth over it: this high (m), one every foldSize m, a crest at foldAt (m along z). A long way up and a short way down: ramps
    // cavity: hollows darker and crests lighter, so its shape reads from the driver's seat · cavitySize: how wide a hollow it looks for (m)
    // shade: how dark the shadows the relief throws on itself are, with the light coming from shadeFrom; worked out once, so they reach the whole landscape · shadeSoft: how soft their edge (m)
    // polish: evens out the light over this many metres (not the relief): steep sides without streaks
    // reach: the ground goes on this far past its edges (m), as dunes that grow up to farHeight: no visible end. Only to be seen: vehicles still fall at the edge
    // bare: how much the dunes leave the figure uncovered (1 = they only lie around it)
    // lumps: rough, trodden ground (0..1), one bump every lumpSize m, drawn by the light
    // ripples: wind ripples drawn on the sand, one every rippleSize m, and grain: specks: a smooth hill gives no sense of speed, these rush by under the wheels (seen only from near)
    // breathe (prop): the whole relief swells (0.03 = 3 % higher): a slow sine makes the ground breathe, with everything that stands on it
    // level: places kept flat (at the terrain's own height 0) for whatever stands there: "x z radius; …" (m, from its position); the dunes grow back over the next radius
    // calm: × the height from calmFrom on (m along it), reached over calmOver metres: dunes that die out into a plain (1 = the same all along)
    // size x/z (m; it starts at position and runs along +z, centred in x) · feature: size of the swells · roundness: 0 sharp ridges … 1 soft swells
    // Vehicles with this terrain as their "ground" drive on it (height + pitch); beyond its edges there is nothing (they fall)
    props: { x: 0, y: 0, z: 0, breathe: 0, wet: 0, glint: 0 },
    create({ scene, model }, p) {
      const [W, , L] = p.size, relief = p.model ? lyingRelief(model?.(p.model)?.scene, p) : () => 0;
      const n = Math.max(2, p.segments | 0), nx = Math.max(2, Math.round((n * W) / Math.max(W, L))), nz = Math.max(2, Math.round((n * L) / Math.max(W, L)));
      const seed = p.seed * 13.37, hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7 + seed) * 43758.5453; return s - Math.floor(s); };
      const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
        return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v); };
      const fold = (x, z) => { const u = ((z - p.foldAt + 5 * Math.sin(x * 0.045) + 0.0016 * x * x) / p.foldSize) * Math.PI * 2, m = 0.75 + 0.5 * vnoise(x * 0.03 + 9, z * 0.02); return p.folds * m * (0.5 + 0.5 * Math.cos(u + 0.47 - 0.55 * Math.cos(u + 0.47))); };
      const flats = String(p.level || '').split(';').map((q) => q.trim().split(/[\s,]+/).map(Number)).filter((q) => q.length >= 3 && q.every(Number.isFinite));
      const h = !flats.length ? (x, z) => shape(x, z) : (x, z) => { let k = 1; for (const [a, b, r] of flats) k *= THREE.MathUtils.smoothstep(Math.hypot(x - a, z - b), r, r * 2.4); return k > 0 ? shape(x, z) * k : 0; };
      let lay = NaN;   // the figure's own height at the point just worked out
      const shape = (x, z) => { let s = 0, a = 0.6, f = 1 / p.feature; for (let o = 0; o < 3; o++) { s += a * vnoise(x * f, z * f); a *= 0.38; f *= 2.1; }
        const r = s / 0.888; const q = p.calm < 1 ? THREE.MathUtils.smoothstep(z, p.calmFrom, p.calmFrom + p.calmOver) : 0; const lying = lay = relief(x, z), body = lying + (p.folds > 0 && lying > 0 ? fold(x, z) * THREE.MathUtils.smoothstep(lying, p.modelSize[1] * 0.2, p.modelSize[1] * 0.5) : 0); return body + (p.bare > 0 ? 1 - p.bare * THREE.MathUtils.smoothstep(body, 0, p.modelSize[1] * 0.2) : 1) * p.height * lerp(1, p.calm, q) * lerp(1 - Math.abs(r * 2 - 1), r * r * (3 - 2 * r), p.roundness); };
      const geo = new THREE.PlaneGeometry(W, L, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, L / 2);
      const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) { lay = NaN; const y = h(pos.getX(i), pos.getZ(i)); pos.setY(i, y); c.copy(cb).lerp(ca, p.model ? THREE.MathUtils.smoothstep(lay === lay ? lay : relief(pos.getX(i), pos.getZ(i)), 0, p.modelSize[1] * 0.3) : p.height ? y / p.height : 1); col.set([c.r, c.g, c.b], i * 3); }
      const A = nx + 1, B = nz + 1, spread = (m, metres) => {   // average over that many metres around
        for (const [n1, m1, s1, s2, R] of [[A, B, 1, A, Math.max(1, Math.round((metres * nx) / W))], [B, A, A, 1, Math.max(1, Math.round((metres * nz) / L))]]) { const o = new Float32Array(m.length);
          for (let j = 0; j < m1; j++) for (let i = 0; i < n1; i++) { let t = 0; for (let k = -R; k <= R; k++) t += m[j * s2 + Math.max(0, Math.min(n1 - 1, i + k)) * s1]; o[j * s2 + i * s1] = t / (2 * R + 1); } m = o; }
        return m; };
      if (p.cavity > 0) {   // against the average height around: below it = a hollow
        const y = new Float32Array(A * B); for (let i = 0; i < y.length; i++) y[i] = pos.getY(i); const m = spread(y, p.cavitySize); let k = new Float32Array(A * B);
        for (let i = 0; i < y.length; i++) k[i] = 1 - 0.45 * p.cavity * Math.max(-0.25, Math.min(1, (m[i] - y[i]) / (p.cavitySize * 0.14)));
        if (p.polish > 0) k = spread(k, p.polish);
        for (let i = 0; i < y.length; i++) for (let q = 0; q < 3; q++) col[i * 3 + q] = Math.max(0, col[i * 3 + q] * k[i]);
      }
      if (p.shade > 0) {   // towards the light from every point: is there a hill in the way?
        const [lx, ly, lz] = p.shadeFrom, l = Math.hypot(lx, lz) || 1, cx = W / nx, cz = L / nz, step = Math.min(cx, cz) * 1.5, ux = lx / l, uz = lz / l, rise = ly / l, Y = new Float32Array(A * B); let dark = new Float32Array(A * B), peak = -Infinity; for (let i = 0; i < Y.length; i++) { Y[i] = pos.getY(i); if (Y[i] > peak) peak = Y[i]; }
        for (let j = 0, i = 0; j < B; j++) for (let k = 0; k < A; k++, i++) { const y = Y[i]; let most = 0;
          for (let q = 2; q < 60 && most < p.shadeSoft; q++) { const d = q * step; if (y + rise * d + most > peak) break; const a = k + (ux * d) / cx, b = j + (uz * d) / cz; if (a < 0 || b < 0 || a > nx - 1 || b > nz - 1) break; const a0 = a | 0, b0 = b | 0, fa = a - a0, fb = b - b0, o = b0 * A + a0;
            most = Math.max(most, lerp(lerp(Y[o], Y[Math.min(o + 1, Y.length - 1)], fa), lerp(Y[Math.min(o + A, Y.length - 1)], Y[Math.min(o + A + 1, Y.length - 1)], fa), fb) - y - rise * d); }
          dark[i] = THREE.MathUtils.smoothstep(most, 0, p.shadeSoft); }
        dark = spread(dark, 1.5); for (let i = 0; i < dark.length; i++) for (let q = 0; q < 3; q++) col[i * 3 + q] *= 1 - p.shade * dark[i];
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
      if (p.polish > 0) { const N = geo.attributes.normal, one = new Float32Array(A * B); for (let q = 0; q < 3; q++) { for (let i = 0; i < one.length; i++) one[i] = N.array[i * 3 + q]; const o = spread(one, p.polish); for (let i = 0; i < one.length; i++) N.array[i * 3 + q] = o[i]; } geo.normalizeNormals(); }
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: p.roughness, side: THREE.DoubleSide });
      const wet = p.wetColor ? { uWet: { value: new THREE.Vector2() }, uWetC: { value: new THREE.Color(p.wetColor) }, uGlintC: { value: new THREE.Color(p.glintColor) }, uGlintD: { value: v3(p.glintDir).normalize() } } : null;
      if (wet) { mat.userData.wet = wet; mat.defines.WET = 1; }
      if (p.ripples > 0 || p.grain > 0 || p.lumps > 0 || wet) sandSurface(mat, p);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true; mesh.castShadow = p.castShadow !== false; scene.add(mesh);   // castShadow off: big hills would only throw a cut-out of the lit area
      const base = v3(p.position);
      // past the edges: rings of the same outline, each one further out
      const farAt = (x, z) => { const q = Math.max(1, Math.abs(x) / (W / 2), Math.abs(z - L / 2) / (L / 2)), ex = x / q, ez = L / 2 + (z - L / 2) / q, d = Math.hypot(x - ex, z - ez), r = 0.65 * vnoise(x / (p.feature * 4) + 31, z / (p.feature * 4)) + 0.35 * vnoise(x / (p.feature * 1.7), z / (p.feature * 1.7) + 17);
        return lerp(h(ex, ez), p.height * 0.5 + p.farHeight * r * THREE.MathUtils.smoothstep(d, 40, p.reach * 0.45), THREE.MathUtils.smoothstep(d, 0, 90)); };
      if (p.reach > 0) {
        const rim = [], K = 26, step = 14; for (let x = -W / 2; x < W / 2; x += step) rim.push([x, 0]); for (let z = 0; z < L; z += step) rim.push([W / 2, z]); for (let x = W / 2; x > -W / 2; x -= step) rim.push([x, L]); for (let z = L; z > 0; z -= step) rim.push([-W / 2, z]);
        const M = rim.length, v = new Float32Array(M * (K + 1) * 3), cc = new Float32Array(v.length), id = [], half = Math.min(W, L) / 2;
        for (let k = 0; k <= K; k++) for (let i = 0; i < M; i++) { const q = 1 + (p.reach / half) * (k / K) ** 2.2, x = rim[i][0] * q, z = L / 2 + (rim[i][1] - L / 2) * q, o = (k * M + i) * 3; v.set([x, k ? farAt(x, z) : h(x, z), z], o); cc.set([cb.r, cb.g, cb.b], o); if (k < K) { const a = k * M + i, b = k * M + ((i + 1) % M); id.push(a, b, a + M, b, b + M, a + M); } }
        const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(v, 3)); fg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); fg.setIndex(id); fg.computeVertexNormals();
        const far = new THREE.Mesh(fg, mat); far.frustumCulled = false; mesh.add(far);
      }
      const inst = { object: mesh,
        /** The ground as it is seen, also past the edges (world y). */
        groundAt(x, z) { const lx = x - mesh.position.x, lz = z - mesh.position.z; return mesh.position.y + (Math.abs(lx) > W / 2 || lz < 0 || lz > L ? (p.reach > 0 ? farAt(lx, lz) : NaN) : h(lx, lz)) * mesh.scale.y; },
        update(props) { mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); mesh.scale.y = 1 + (props.breathe || 0); if (wet) wet.uWet.value.set(clamp01(props.wet), Math.max(0, props.glint)); },
        /** Ground height (world y) at world x/z, or NaN off the edge. */
        heightAt(x, z) { const lx = x - mesh.position.x, lz = z - mesh.position.z; if (Math.abs(lx) > W / 2 || lz < 0 || lz > L) return NaN; return mesh.position.y + h(lx, lz) * mesh.scale.y; },
        anchor: () => mesh.position.clone() };
      inst.step = inst.update;
      return inst;
    },
  },

  snake: {
    label: 'Snake (giant, slithering along a line)', category: 'Characters',
    params: { start: P.vec3([0, 0, 0]), length: P.num(200, 2, 3000, 1), radius: P.num(3, 0.05, 50, 0.05), amplitude: P.num(3, 0, 100, 0.1), wavelength: P.num(60, 1, 1000, 1),
      color: P.color('#8b8882'), colorB: P.color('#4a4844'), segments: P.num(240, 8, 2000, 1), headAt: P.select('end', ['end', 'start']) },
    // its body runs along +z from start, waving sideways · slither: phase (animate with t) · x/y/z offset · glow: eye brightness
    props: { slither: 0, x: 0, y: 0, z: 0, glow: 1 },
    create({ scene }, p) {
      const n = Math.max(4, p.segments | 0), R = 10, geo = new THREE.CylinderGeometry(1, 1, 1, R, n, true);
      const cnt = geo.attributes.position.count, col = new Float32Array(cnt * 3), ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), c = new THREE.Color();
      const ring = [], ang = [];   // per vertex: which ring (0 = tail end) and angle
      for (let i = 0; i < cnt; i++) {
        const y = geo.attributes.position.getY(i), x = geo.attributes.position.getX(i), z = geo.attributes.position.getZ(i);
        ring.push(Math.round((0.5 - y) * n)); ang.push(Math.atan2(z, x));
        const scale = (Math.sin(ring[i] * 2.1 + ang[i] * 5) > 0.2 ? 1 : 0.72) * (0.85 + 0.15 * Math.sin(ang[i] * 3)); c.copy(cb).lerp(ca, scale * (0.6 + 0.4 * Math.max(0, Math.sin(ang[i])))); col.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
      const body = new THREE.Mesh(geo, mat); body.frustumCulled = false; body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); head.scale.set(p.radius * 1.3, p.radius * 0.85, p.radius * 1.9);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), eyeMat); e.position.set(s * 0.62, 0.35, 0.55); head.add(e); }
      const g = new THREE.Group(); g.add(body, head); scene.add(g);
      const base = v3(p.start), P0 = geo.attributes.position;
      const center = (k, ph) => { const z = k * p.length; return new THREE.Vector3(p.amplitude * Math.sin((2 * Math.PI * z) / p.wavelength + ph), 0, z); };
      const thick = (k) => p.radius * Math.min(1, (p.headAt === 'end' ? k : 1 - k) * 8 + 0.15) ;
      let last = null;
      const rx = new Float32Array(n + 1), rr = new Float32Array(n + 1), cosA = Float32Array.from(ang, Math.cos), sinA = Float32Array.from(ang, Math.sin);
      return { object: g, update(props) {
        g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); eyeMat.color.setRGB(Math.max(0, props.glow), 0.16 * props.glow, 0.16 * props.glow);
        if (!g.visible || last === props.slither) return; last = props.slither;   // hidden: no reshaping (it costs ~1 ms a frame)
        const ph = props.slither * Math.PI * 2;
        for (let j = 0; j <= n; j++) { const k = j / n; rx[j] = p.amplitude * Math.sin((2 * Math.PI * k * p.length) / p.wavelength + ph); rr[j] = thick(k); }   // once per ring
        for (let i = 0; i < cnt; i++) {
          const j = ring[i], r = rr[j];
          P0.setXYZ(i, rx[j] + cosA[i] * r, r * 0.8 + sinA[i] * r * 0.8, (j / n) * p.length);
        }
        P0.needsUpdate = true; geo.computeVertexNormals();
        const hk = p.headAt === 'end' ? 1 : 0, hp = center(hk, ph), hp2 = center(hk + (hk ? -0.01 : 0.01), ph);
        head.position.copy(hp).add(new THREE.Vector3(0, p.radius * 0.8, 0)); head.lookAt(head.position.clone().add(hp.clone().sub(hp2)));
      } };
    },
  },

  marker: {
    label: 'Indicator (the HUD diamond ◇→ or a crosshair, in the world)', category: 'Effects',
    params: { shape: P.select('diamond', ['diamond', 'crosshair']), color: P.color('#ff2a3a'), size: P.num(1, 0.05, 50, 0.05), thickness: P.num(0.06, 0.005, 2, 0.005), position: P.vec3([0, 1, 0]) },
    // x/y/z offset · rotY / tilt (turns) · scale · glow (brightness)
    props: { x: 0, y: 0, z: 0, rotY: 0, tilt: 0, scale: 1, glow: 1 },
    create({ scene }, p) {
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: p.color, fog: false }), base = v3(p.position), c0 = new THREE.Color(p.color);
      const s = p.size / 36, pts = p.shape === 'crosshair'   // crosshair: a ring (diameter = size) with four ticks pointing in
        ? [Array.from({ length: 25 }, (_, i) => [23 + 18 * Math.cos(i / 24 * Math.PI * 2), 23 + 18 * Math.sin(i / 24 * Math.PI * 2)]), [[23, 1], [23, 13]], [[23, 33], [23, 45]], [[1, 23], [13, 23]], [[33, 23], [45, 23]], [[22, 23], [24, 23]]]
        : [[[23, 5], [41, 23], [23, 41], [5, 23], [23, 5]], [[5, 23], [31, 23]], [[25, 17], [31, 23], [25, 29]]];
      for (const line of pts) for (let i = 0; i < line.length - 1; i++) {
        const a = new THREE.Vector3((line[i][0] - 23) * s, (23 - line[i][1]) * s, 0), b = new THREE.Vector3((line[i + 1][0] - 23) * s, (23 - line[i + 1][1]) * s, 0);
        const m = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b) + p.thickness, p.thickness, p.thickness), mat);
        m.position.copy(a).add(b).multiplyScalar(0.5); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(m);
      }
      scene.add(g);
      return { object: g, update(props) {
        g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); g.rotation.set(props.tilt * Math.PI * 2, props.rotY * Math.PI * 2, 0, 'YXZ');
        g.scale.setScalar(Math.max(0.001, props.scale)); mat.color.copy(c0).multiplyScalar(Math.max(0, props.glow));
      }, anchor: () => g.position.clone() };
    },
  },

};

/** Default values for a prefab's params/props. */
export function defaultsOf(type) {
  const def = PREFABS[type];
  return { params: Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, structuredClone(v.default)])), props: { ...def.props } };
}

/** The live scene built from piece.json → scene.entities. */
const SPLIT = new Map();   // "entity.prop" → [entity, prop], taken apart once
export class SceneKit {
  constructor(scene, renderer, assets = null) { this.scene = scene; this.renderer = renderer; this.assets = assets; this.entities = new Map(); }

  /** Model files these definitions use that are not loaded yet. */
  missingModels(list) { if (!this.assets) return []; return Assets.filesOf(list, PREFABS).filter((f) => !this.assets.has(f)); }

  build(list = []) {
    for (const e of this.entities.values()) this._dispose(e);
    this.entities.clear();
    // Two passes so entities can reference each other regardless of order.
    for (const d of list) this.entities.set(d.id, { id: d.id, type: d.type, def: d, inst: null, props: {} });
    for (const d of list) this._create(this.entities.get(d.id));
  }

  _create(e) {
    const proto = PREFABS[e.type];
    if (!proto) { console.warn(`Unknown prefab "${e.type}"`); return; }
    const params = { ...defaultsOf(e.type).params, ...(e.def.params || {}) };
    e.params = params;
    // every entity can be shown/hidden by a binding · def.props: the entity's resting values (set in the inspector)
    const rest = Object.fromEntries(Object.entries(e.def.props || {}).filter(([k]) => k === 'visible' || k in proto.props));
    e.defaults = { visible: 1, ...proto.props, ...rest };
    e.props = { ...e.defaults };
    const model = (f) => this.assets?.instance(f) || null;
    // a model chosen in the Studio that is not loaded yet: build now without it, rebuild when it arrives
    if (this.assets) for (const f of Assets.filesOf([{ type: e.type, params }], PREFABS)) if (!this.assets.has(f)) this.assets.load(f).then(() => { if (this.entities.get(e.id) === e) this.rebuild(e.def); });
    const texture = (f, onLoad) => this.assets?.texture(f, onLoad) || null;
    const had = new Set(this.scene.children);
    e.inst = proto.create({ scene: this.scene, entities: this.entities, renderer: this.renderer, model, texture, id: e.id }, params);
    e.extras = this.scene.children.filter((o) => !had.has(o) && o !== e.inst?.object && !o.isLight && o !== e.inst?.object?.target);   // what it keeps in the scene on its own (light trails, flying pieces): drawn ahead with it (player warmUp)
    if (e.inst?.object && e.def.visible === false) e.inst.object.visible = false;
  }

  _dispose(e) {
    e.inst?.dispose?.();
    const o = e.inst?.object; if (!o) return;
    o.parent?.remove(o); if (o.target) o.target.parent?.remove(o.target);
    o.traverse?.((n) => { n.geometry?.dispose?.(); if (n.material) [].concat(n.material).forEach((m) => m.dispose?.()); });
  }

  /** Rebuild one entity after its params changed in the Studio. */
  rebuild(def) {
    const e = this.entities.get(def.id);
    if (e) this._dispose(e);
    const n = { id: def.id, type: def.type, def, inst: null, props: {} };
    this.entities.set(def.id, n); this._create(n);
  }
  remove(id) { const e = this.entities.get(id); if (e) { this._dispose(e); this.entities.delete(id); } }

  resetState() { for (const e of this.entities.values()) { e.props = { ...e.defaults }; e.inst?.reset?.(); } }

  /** "entity.prop" ← value (from bindings). Unknown targets are ignored. */
  set(target, value) {
    let at = SPLIT.get(target); if (!at) { const dot = target.indexOf('.'); SPLIT.set(target, at = dot < 0 ? [null, target] : [target.slice(0, dot), target.slice(dot + 1)]); }
    const e = this.entities.get(at[0]), k = at[1];
    if (!e || !(k in e.props) || value === undefined || value === null) return false;   // e.g. a sheet var read before the sheet started
    e.props[k] = value; (e.fresh ||= new Set()).add(k); return true;
  }
  get(target) { const dot = target.indexOf('.'); const e = this.entities.get(target.slice(0, dot)); return e?.props[target.slice(dot + 1)]; }

  step(dt) { for (const e of this.entities.values()) e.inst?.step?.(e.props, dt); }
  update(dt, t, song = t) {
    for (const e of this.entities.values()) {
      const o = e.inst?.object; if (o) o.visible = e.def.visible !== false && e.props.visible > 0.5;
      e.inst?.update?.(e.props, dt, t, song);
    }
  }
  anchor(id, part) { return this.entities.get(id)?.inst?.anchor?.(part) || null; }
  /** Full world orientation of an entity (chase shots with align "full"). */
  quat(id) { const o = this.entities.get(id)?.inst?.object; if (!o) return null; o.updateWorldMatrix(true, false); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(o.matrixWorld)); }
  /** Which way an entity faces (radians about y; 0 = +z) — chase shots turn with it. */
  yaw(id) {
    const o = this.entities.get(id)?.inst?.object; if (!o) return 0;
    o.updateWorldMatrix(true, false); const d = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
    return Math.atan2(d.x, d.z);
  }

  /** Every bindable "entity.prop", for the Studio's target picker. */
  targets() { const out = []; for (const e of this.entities.values()) for (const k of Object.keys(e.props)) out.push(`${e.id}.${k}`); return out; }
}
