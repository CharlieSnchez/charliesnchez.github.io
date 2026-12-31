// Ludo — avatar: an anime character from a VRM file (VRoid Studio…), animated by motion-capture clips.
//
// What it brings over `character` (the mannequin + rigged model):
//   · the model's own face: expressions (joy, anger, sorrow, fun, surprise), the five mouth vowels, blinking, eyes that look at things
//   · spring bones: hair, skirts, hoods and cords swing with inertia (the VRM's own physics)
//   · MToon, the VRM's anime shader (flat shades, rim, outline), as authored in VRoid
//   · body animation from clips (Mixamo / any .glb on a Mixamo skeleton), retargeted to the VRM's humanoid skeleton
//
// Animation is a list of ACTS (param `acts`): each starts a clip at a song time, with its speed, its start in the clip,
// a crossfade and a layer. Everything is computed from the song time, so seeking is exact:
//   · full acts follow each other: a new one fades in over `fade` seconds while the previous fades out
//   · upper acts (layer 'upper') play over the full ones on the spine, arms and head only, for `dur` seconds
//     (0 = the clip's length), fading in and out: a punch or a yell while the legs keep driving / sitting / running
// Clips are named in `clips`: "drive=assets/clips/driving.glb, idle=assets/clips/sit-idle.glb" (a name = a file).
//
// Placement is the same as `character`: ride / seat (in a vehicle, riding 1 / 2 / 0), position / facing, x / z / lift /
// turn / lean / scale props, so choreography written for characters carries over.

import { acting } from './acting.js';
import * as THREE from 'three';
import { muscles } from './muscles.js';
import { drawBeard, drawPrism } from './faceextras.js';
import { dressArms } from './wardrobe.js';
import { beadNecklace } from './trinkets.js';
import { wearOutfit } from './outfit.js';

/** Mixamo bone → VRM humanoid bone. */
const MIXAMO = {
  Hips: 'hips', Spine: 'spine', Spine1: 'chest', Spine2: 'upperChest', Neck: 'neck', Head: 'head',
  LeftShoulder: 'leftShoulder', LeftArm: 'leftUpperArm', LeftForeArm: 'leftLowerArm', LeftHand: 'leftHand',
  RightShoulder: 'rightShoulder', RightArm: 'rightUpperArm', RightForeArm: 'rightLowerArm', RightHand: 'rightHand',
  LeftUpLeg: 'leftUpperLeg', LeftLeg: 'leftLowerLeg', LeftFoot: 'leftFoot', LeftToeBase: 'leftToes',
  RightUpLeg: 'rightUpperLeg', RightLeg: 'rightLowerLeg', RightFoot: 'rightFoot', RightToeBase: 'rightToes',
};
for (const s of ['Left', 'Right']) {
  const l = s.toLowerCase();
  Object.assign(MIXAMO, {
    [`${s}HandThumb1`]: `${l}ThumbMetacarpal`, [`${s}HandThumb2`]: `${l}ThumbProximal`, [`${s}HandThumb3`]: `${l}ThumbDistal`,
    [`${s}HandIndex1`]: `${l}IndexProximal`, [`${s}HandIndex2`]: `${l}IndexIntermediate`, [`${s}HandIndex3`]: `${l}IndexDistal`,
    [`${s}HandMiddle1`]: `${l}MiddleProximal`, [`${s}HandMiddle2`]: `${l}MiddleIntermediate`, [`${s}HandMiddle3`]: `${l}MiddleDistal`,
    [`${s}HandRing1`]: `${l}RingProximal`, [`${s}HandRing2`]: `${l}RingIntermediate`, [`${s}HandRing3`]: `${l}RingDistal`,
    [`${s}HandPinky1`]: `${l}LittleProximal`, [`${s}HandPinky2`]: `${l}LittleIntermediate`, [`${s}HandPinky3`]: `${l}LittleDistal`,
  });
}
/** Bones an 'upper' act drives (everything above the hips, arms and fingers included). */
const UPPER = new Set(['spine', 'chest', 'upperChest', 'neck', 'head', 'leftEye', 'rightEye', 'jaw']);
for (const v of Object.values(MIXAMO)) if (/Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Little/.test(v)) UPPER.add(v);

/**
 * A Mixamo clip (a .glb converted from Mixamo's FBX: its skeleton + one animation) as a clip for this VRM.
 * Every bone keeps the motion relative to its own rest pose, so it works whatever the skeletons' orientations.
 * Returns { lower, upper, duration }: the same motion split by body part (for layering).
 */
export function retargetMixamo(src, vrm) {
  const root = src.scene; root.updateMatrixWorld(true);
  const clip = src.animations?.[0]; if (!clip) return null;
  const find = (n) => { let f = null; root.traverse((o) => { if (!f && o.name.replace(/^mixamorig:?/, '') === n) f = o; }); return f; };
  const hips = find('Hips'); if (!hips) return null;
  const v = new THREE.Vector3(), qa = new THREE.Quaternion(), restInv = new THREE.Quaternion(), parentRest = new THREE.Quaternion();
  const motionHips = hips.getWorldPosition(v).y - root.getWorldPosition(new THREE.Vector3()).y;
  const vrmHipsNode = vrm.humanoid.getNormalizedBoneNode('hips');
  vrm.scene.updateMatrixWorld(true);
  const vrmHips = Math.abs(vrmHipsNode.getWorldPosition(v).y - vrm.scene.getWorldPosition(new THREE.Vector3()).y);
  const hipScale = vrmHips / Math.max(1e-4, motionHips) * (hips.parent?.getWorldScale(new THREE.Vector3()).y || 1);
  const v0 = vrm.meta?.metaVersion === '0';
  const lower = [], upper = [];
  for (const track of clip.tracks) {
    const [node, prop] = [track.name.slice(0, track.name.lastIndexOf('.')), track.name.slice(track.name.lastIndexOf('.') + 1)];
    const bone = MIXAMO[node.replace(/^mixamorig:?/, '')]; if (!bone) continue;
    const target = vrm.humanoid.getNormalizedBoneNode(bone); if (!target) continue;
    const srcNode = find(node.replace(/^mixamorig:?/, '')); if (!srcNode) continue;
    let out = null;
    if (prop === 'quaternion') {
      srcNode.getWorldQuaternion(restInv).invert(); srcNode.parent.getWorldQuaternion(parentRest);
      const vals = new Float32Array(track.values.length);
      for (let i = 0; i < vals.length; i += 4) {
        qa.fromArray(track.values, i).premultiply(parentRest).multiply(restInv);
        vals[i] = v0 ? -qa.x : qa.x; vals[i + 1] = qa.y; vals[i + 2] = v0 ? -qa.z : qa.z; vals[i + 3] = qa.w;
      }
      out = new THREE.QuaternionKeyframeTrack(`${target.name}.quaternion`, track.times, vals);
    } else if (prop === 'position' && bone === 'hips') {
      const vals = new Float32Array(track.values.length);
      for (let i = 0; i < vals.length; i += 3) { vals[i] = track.values[i] * hipScale * (v0 ? -1 : 1); vals[i + 1] = track.values[i + 1] * hipScale; vals[i + 2] = track.values[i + 2] * hipScale * (v0 ? -1 : 1); }
      out = new THREE.VectorKeyframeTrack(`${target.name}.position`, track.times, vals);
    }
    if (out) (UPPER.has(bone) ? upper : lower).push(out);
  }
  return { lower: new THREE.AnimationClip('lower', clip.duration, lower), upper: new THREE.AnimationClip('upper', clip.duration, upper), duration: clip.duration };
}

/** "a=x.glb, b=y.glb" → [['a','x.glb'], ['b','y.glb']] (a bare path is named after its file). */
export function parseClips(s) {
  return String(s || '').split(/[,\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const i = x.indexOf('='); const file = (i < 0 ? x : x.slice(i + 1)).trim();
    return [(i < 0 ? file.split('/').pop().replace(/\.\w+$/, '') : x.slice(0, i)).trim(), file];
  });
}

const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / Math.max(1e-4, b - a))); return k * k * (3 - 2 * k); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const EXPRESSIONS = ['happy', 'angry', 'sad', 'relaxed', 'surprised', 'aa', 'ih', 'ou', 'ee', 'oh', 'blink'];

/** "Hair=#e0567a, Tops=#222, EYE=hide" → [['Hair', '#e0567a'], …]: material-name fragments and what to do with them. */
export function parseLook(s) {
  return String(s || '').split(/[,\n]/).map((x) => x.split('=').map((y) => y.trim())).filter(([k, v]) => k && v);
}

const grayCache = new WeakMap(), plainCache = new WeakMap();
/** A colour matrix filter (SVG, sRGB) the 2D canvas can draw through: our luminance weights, times a gain. */
let grayMatrix = null;
function grayFilter(k) {
  if (!grayMatrix) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), f = document.createElementNS(NS, 'filter');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    f.id = 'ludo-gray'; f.setAttribute('color-interpolation-filters', 'sRGB');
    grayMatrix = document.createElementNS(NS, 'feColorMatrix'); grayMatrix.setAttribute('type', 'matrix');
    f.append(grayMatrix); svg.append(f); document.body.append(svg);
  }
  const [r, g, b] = [0.299, 0.587, 0.114].map((w) => (w * k).toFixed(5)), row = `${r} ${g} ${b} 0 0`;
  grayMatrix.setAttribute('values', `${row} ${row} ${row} 0 0 0 1 0`);
  return 'url(#ludo-gray)';
}
/** A texture as luminance only (its brightest 5 % at 1), to be tinted by the material's colour: recolours hair, clothes, skin.
 *  The pixels go through a colour-matrix filter (GPU); only a 256 px copy is read back, for the histogram. Reading every
 *  pixel in JS cost ~0.5 s per avatar (2.7 s of KIZAO's load); same result to within a level or two. */
function grayTexture(tex, plain = false) {
  if (!tex?.image) return tex;
  const cache = plain ? plainCache : grayCache; if (cache.has(tex)) return cache.get(tex);
  const im = tex.image, w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const S = Math.min(256, w, h), sc = document.createElement('canvas'); sc.width = sc.height = S;
  const sx = sc.getContext('2d', { willReadFrequently: true }); sx.drawImage(im, 0, 0, S, S);
  const px = sx.getImageData(0, 0, S, S).data, hist = new Uint32Array(256); let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 8) { hist[Math.round(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114)]++; n++; }
  let acc = 0, top = 255; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.05) { top = Math.max(1, v); break; } }
  if ('filter' in x) { x.filter = grayFilter(255 / top); x.drawImage(im, 0, 0); x.filter = 'none'; }
  else {   // no canvas filters (older Safari): per pixel, as before
    x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h), q = d.data;
    for (let i = 0; i < q.length; i += 4) { const l = Math.min(255, (q[i] * 0.299 + q[i + 1] * 0.587 + q[i + 2] * 0.114) * (255 / top)); q[i] = q[i + 1] = q[i + 2] = l; }
    x.putImageData(d, 0, 0);
  }
  if (plain) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.86; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }   // a drawn vest, a print: only a trace of it stays
  const t = tex.clone(); t.image = c; t.source = new THREE.Source(c); t.needsUpdate = true; cache.set(tex, t); return t;
}

/** Glass / gel skin: clear coat, a sheen and a fresnel edge that goes pale and bright, the middle deeper and tinted (the cyclops's look). */
export function glassMaterial(color, light, rest = 1) {   // rest: metres per unit of the mesh (the currents' scale)
  const c = new THREE.Color(color), m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    sheen: 0.7, sheenColor: new THREE.Color('#e6ffff'), sheenRoughness: 0.35, emissive: c.clone().multiplyScalar(0.12), envMapIntensity: 1.6, specularIntensity: 1 });
  m.userData.noToon = true;
  const u = m.userData.spirit = { uSpirit: { value: 0 }, uSpiritT: { value: 0 }, uSpiritC: { value: new THREE.Color(light) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position;');
    sh.fragmentShader = `uniform float uSpirit, uSpiritT; uniform vec3 uSpiritC; varying vec3 vRest;
      float spW(vec3 q) { return abs(sin(q.x) * cos(q.y) + sin(q.y * 1.3 + 1.) * cos(q.z) + sin(q.z * 1.1 + 2.) * cos(q.x * 1.2)); }\n` + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { float fr = pow(clamp(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0001, 1.0), 2.2);   // clamped: a rounding error under 0 would turn into a NaN and black out the picture
        // thick glass: a made-up room mirrored on it (pale sky, a bright horizon, a dark floor) and light gathering on the far side
        vec3 gn = normalize(vNormal), gv = normalize(vViewPosition), gr = (vec4(reflect(-gv, gn), 0.) * viewMatrix).xyz, gw = (vec4(gn, 0.) * viewMatrix).xyz;
        float lum = dot(gl_FragColor.rgb, vec3(0.3, 0.5, 0.2)), sky = smoothstep(-0.12, 0.3, gr.y), band = exp(-36. * (gr.y - 0.16) * (gr.y - 0.16)), core = (1. - fr) * (1. - fr) * (1. - fr);
        vec3 room = mix(vec3(0.10, 0.14, 0.16), vec3(0.62, 0.74, 0.78), sky) + band * vec3(0.34, 0.33, 0.30);
        gl_FragColor.rgb = mix(gl_FragColor.rgb * (0.72 + 0.4 * smoothstep(0.5, -0.7, gw.y)) * mix(vec3(1.), vec3(0.72, 0.9, 0.95), core), room * (0.35 + 1.1 * lum), 0.3 + 0.35 * fr);
        gl_FragColor.rgb += fr * (0.12 + 0.35 * lum) * vec3(0.85, 1.0, 1.0);
        if (uSpirit > 0.001) {   // made of light: a deep glowing body, bright edges, currents running up inside
          vec3 q = vRest * ${(26 * rest).toFixed(3)} - vec3(0., uSpiritT * 5., 0.); float w = exp(-spW(q + 0.6 * sin(q.zxy * 0.7)) * 7.);
          vec3 l = uSpiritC * (0.3 + 0.35 * dot(gl_FragColor.rgb, vec3(0.333))) + mix(uSpiritC, vec3(1.), 0.55) * (0.95 * pow(fr, 0.75) + 0.6 * w);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, l * max(1., uSpirit), min(1., uSpirit)); } }`);
  };
  return m;
}

/** A drawn texture in two colours: `a` where it was light, `b` where it was dark (a printed vest over a shirt: two garments, two colours). */
function duoTexture(tex, a, b) {
  const g = grayTexture(tex); if (!g?.image) return g;
  const im = g.image, w = im.width, h = im.height, cv = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const paint = (x, fill, mode) => { x.globalCompositeOperation = mode; x.fillStyle = fill; x.fillRect(0, 0, w, h); };
  const [lit, x] = cv(), [dark, y] = cv();
  x.drawImage(im, 0, 0); paint(x, a, 'multiply');
  y.drawImage(im, 0, 0); paint(y, '#fff', 'difference'); paint(y, b, 'multiply');
  x.globalCompositeOperation = 'lighter'; x.drawImage(dark, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  const t = tex.clone(); t.image = lit; t.source = new THREE.Source(lit); t.needsUpdate = true; return t;
}

/** Restyles a VRM: per material-name fragment a colour (tints the part), 'hide', or 'chrome'; and the outline on / off. */
function applyLook(vrm, p) {
  const look = parseLook(p.look), chromeM = p.finish === 'chrome' ? new THREE.MeshStandardMaterial({ color: p.chromeColor, metalness: 1, roughness: 0.12 }) : p.finish === 'glass' ? glassMaterial(p.chromeColor, p.spiritColor) : null;
  vrm.scene.userData.spirit = chromeM?.userData.spirit;
  vrm.scene.traverse((o) => {
    if (!o.isMesh || o.userData.wear) return;   // the extra pieces keep their own materials
    const mats = [].concat(o.material), main = mats[0], name = main.name || '';
    const rule = look.filter(([k]) => name.includes(k)).pop()?.[1];
    if (rule === 'hide') { o.visible = false; return; }
    if (chromeM && rule !== 'keep') { o.material = chromeM; return; }
    for (const m of mats) {
      if (/Outline/.test(m.name || '')) { if (!p.outline) m.visible = false; continue; }
      if (rule && /^#\w+\/#/.test(rule) && m.isMToonMaterial) {   // two colours: light / dark parts of the drawing
        const [a, b] = rule.split('/'); m.map = duoTexture(m.map, a, b); if (m.shadeMultiplyTexture) m.shadeMultiplyTexture = m.map;
        m.color.set('#ffffff'); m.shadeColorFactor?.set('#a78f9c'); m.needsUpdate = true;
      } else if (rule && /^(plain)?#/.test(rule) && m.isMToonMaterial) {
        const plain = rule.startsWith('plain'), c = new THREE.Color(rule.replace('plain', '')), lit = m.color?.clone(), shade = m.shadeColorFactor?.clone();
        // the shade keeps its ratio to the lit colour (a darker, a little warmer copy of the new colour)
        const k = lit && shade ? Math.min(1, (shade.r + shade.g + shade.b) / Math.max(0.05, lit.r + lit.g + lit.b)) : 0.7;
        m.map = grayTexture(m.map, plain); if (m.shadeMultiplyTexture) m.shadeMultiplyTexture = grayTexture(m.shadeMultiplyTexture, plain);
        m.color.copy(c); m.shadeColorFactor?.copy(c).multiplyScalar(k).lerp(new THREE.Color('#6a2a3a'), 0.12);
        m.needsUpdate = true;
      }
    }
  });
}

/**
 * Fewer draw calls and textures for a VRoid model: skinned meshes sharing materials (a head of hair is dozens of strands)
 * become one, and the textures a toon finish barely shows (normal, emission, matcap maps; a shade map that copies the
 * colour map) are dropped. Meshes with blend shapes (the face) are left alone.
 */
const slimmed = new WeakSet();
function slimVRM(vrm) {
  const groups = new Map();
  vrm.scene.updateMatrixWorld(true);
  vrm.scene.traverse((o) => {
    if (!o.isSkinnedMesh || o.geometry.morphAttributes.position?.length) return;
    const key = [].concat(o.material).map((m) => m.uuid).join() + '|' + o.skeleton.uuid + '|' + o.bindMatrix.elements.map((x) => x.toFixed(5)) + '|' + o.matrixWorld.elements.map((x) => x.toFixed(5)) + '|' + Object.keys(o.geometry.attributes).sort();
    (groups.get(key) || groups.set(key, []).get(key)).push(o);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const names = Object.keys(list[0].geometry.attributes), g = new THREE.BufferGeometry(), idx = [];
    let base = 0;
    for (const n of names) {
      const a0 = list[0].geometry.attributes[n], total = list.reduce((s, o) => s + o.geometry.attributes[n].count, 0);
      const arr = new a0.array.constructor(total * a0.itemSize); let off = 0;
      for (const o of list) { const a = o.geometry.attributes[n]; for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) arr[off++] = a.getComponent ? a.getComponent(i, k) : a.array[i * a.itemSize + k]; }
      g.setAttribute(n, new THREE.BufferAttribute(arr, a0.itemSize, a0.normalized));
    }
    for (const o of list) { const gi = o.geometry.index; if (gi) for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + base); else for (let i = 0; i < o.geometry.attributes.position.count; i++) idx.push(i + base); base += o.geometry.attributes.position.count; }
    g.setIndex(idx);
    const nm = Array.isArray(list[0].material) ? list[0].material.length : 1; for (let m = 0; m < nm; m++) g.addGroup(0, idx.length, m);
    if (nm === 1) g.clearGroups();
    const keep = list[0]; keep.geometry.dispose(); keep.geometry = g;
    for (const o of list.slice(1)) { o.geometry.dispose(); o.parent?.remove(o); }
  }
  const seen = new Set();
  vrm.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m.isMToonMaterial || seen.has(m)) continue; seen.add(m);
      if (m.emissiveMap) { m.emissiveMap = null; m.emissive?.setRGB(0, 0, 0); }   // without its mask the glow would tint the whole part
      m.normalMap = null; m.matcapTexture = null;
      if (m.shadeMultiplyTexture && m.map && m.shadeMultiplyTexture.source === m.map.source) m.shadeMultiplyTexture = m.map;
      m.needsUpdate = true;
    }
  });
}

/**
 * Every part's colour map packed into one texture (`size` px): each map is cropped to the area its UVs use, scaled to fit,
 * and the UVs remapped. A VRoid model goes from ~20 textures to 1. Parts whose UVs tile (outside 0..1) keep their own.
 */
function atlasVRM(vrm, size = 2048) {
  const pad = 4, parts = [], regions = new Map(), bad = new Set();
  // every (mesh, material group): which vertices it uses and the UV area of its colour map
  vrm.scene.traverse((o) => {
    if (!o.isMesh || o.userData.wear || !o.geometry.attributes.uv) return;
    const mats = [].concat(o.material), g = o.geometry, ix = g.index, uv = g.attributes.uv;
    const groups = g.groups.length ? g.groups : [{ start: 0, count: ix ? ix.count : uv.count, materialIndex: 0 }];
    const owner = new Map();   // vertex → texture it is remapped for
    for (const gr of groups) {
      const m = mats[gr.materialIndex] || mats[0], img = m?.isMToonMaterial && m.map?.image; if (!img) continue;
      const key = m.map.source.uuid, verts = new Set();
      for (let i = gr.start; i < gr.start + gr.count; i++) verts.add(ix ? ix.getX(i) : i);
      let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
      for (const k of verts) {
        const u = uv.getX(k), v = uv.getY(k); if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
        const was = owner.get(k); if (was && was !== key) { bad.add(key); bad.add(was); } owner.set(k, key);
      }
      if (u0 < -0.002 || v0 < -0.002 || u1 > 1.002 || v1 > 1.002) { bad.add(key); continue; }
      const r = regions.get(key) || { img, W: img.width, H: img.height, u0: 1, v0: 1, u1: 0, v1: 0 };
      r.u0 = Math.min(r.u0, u0); r.v0 = Math.min(r.v0, v0); r.u1 = Math.max(r.u1, u1); r.v1 = Math.max(r.v1, v1); regions.set(key, r);
      parts.push({ o, m, key, verts });
    }
  });
  for (const key of bad) regions.delete(key);   // tiled maps, or a vertex shared by two maps: those stay as they are
  if (regions.size < 2) return;
  const list = [...regions.values()];
  for (const r of list) { r.sx = Math.max(0, Math.floor(r.u0 * r.W) - 1); r.sy = Math.max(0, Math.floor(r.v0 * r.H) - 1); r.sw = Math.max(2, Math.min(r.W, Math.ceil(r.u1 * r.W) + 1) - r.sx); r.sh = Math.max(2, Math.min(r.H, Math.ceil(r.v1 * r.H) + 1) - r.sy); }
  // shelf packing; shrink everything until it fits
  let k = Math.min(1, Math.sqrt((size * size * 0.8) / list.reduce((a, r) => a + r.sw * r.sh, 0)));
  for (let tries = 0; tries < 30; tries++, k *= 0.93) {
    let x = 0, y = 0, row = 0, ok = true;
    for (const r of [...list].sort((a, b) => b.sh - a.sh)) {
      r.dw = Math.max(2, Math.round(r.sw * k)); r.dh = Math.max(2, Math.round(r.sh * k));
      if (x + r.dw + pad * 2 > size) { x = 0; y += row; row = 0; }
      if (y + r.dh + pad * 2 > size) { ok = false; break; }
      r.dx = x + pad; r.dy = y + pad; x += r.dw + pad * 2; row = Math.max(row, r.dh + pad * 2);
    }
    if (ok) break;
  }
  const c = document.createElement('canvas'); c.width = c.height = size; const g2 = c.getContext('2d');
  for (const r of list) {   // the crop, plus its edge pixels smeared into the padding (no seams once mip-mapped)
    g2.drawImage(r.img, r.sx, r.sy, r.sw, r.sh, r.dx - pad, r.dy - pad, r.dw + pad * 2, r.dh + pad * 2);
    g2.drawImage(r.img, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 4;
  const fresh = new Map(), done = new Set();
  for (const { o, m, key, verts } of parts) {
    const r = regions.get(key); if (!r) continue;
    const src = o.geometry.attributes.uv;
    let uv = fresh.get(o); if (!uv) { uv = src.clone(); fresh.set(o, uv); }
    for (const i of verts) uv.setXY(i, (r.dx + (src.getX(i) * r.W - r.sx) * (r.dw / r.sw)) / size, (r.dy + (src.getY(i) * r.H - r.sy) * (r.dh / r.sh)) / size);
    if (done.has(m)) continue; done.add(m);
    const same = m.shadeMultiplyTexture && m.shadeMultiplyTexture.source === m.map.source;
    m.map = tex; m.shadeMultiplyTexture = same ? tex : null; m.outlineWidthMultiplyTexture = null; m.needsUpdate = true;
  }
  for (const [o, uv] of fresh) o.geometry.setAttribute('uv', uv);
}

/** Where the head is (the face mesh's bounds at rest, in world space): accessories are fitted to it. */
function headFrame(vrm) {
  const box = new THREE.Box3(), eyes = new THREE.Box3(), v = new THREE.Vector3(); let found = false;
  vrm.scene.updateMatrixWorld(true);
  vrm.scene.traverse((o) => {
    if (!o.isMesh) return;
    const n = [].concat(o.material)[0].name || '', into = /Face.*SKIN/.test(n) ? box : /EyeWhite/.test(n) ? eyes : null; if (!into) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) into.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    if (into === box) found = true;
  });
  if (!found) return null;
  // the skull: as wide as the face mesh without its ears, its top at the mesh's top
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), radius = s.x * 0.5 * 0.82;
  c.y = box.max.y - radius; c.z -= s.z * 0.06;
  // the face pieces (glasses, earrings, a cyclops eye) are drawn for eyes level with the skull's centre, on its front:
  // an anime face has them lower and further forward, so that frame is moved onto the eyes
  const face = c.clone(); if (!eyes.isEmpty()) face.y = (eyes.min.y + eyes.max.y) / 2 - radius * 0.02;
  face.z = box.max.z - radius * 1.02;
  return { center: c, face, radius, eyes: eyes.isEmpty() ? null : eyes };
}

export function avatarPrefab(P, { heldItem, accessories } = {}) {
  return {
    label: 'Avatar (anime VRM character + mocap clips)', category: 'Characters',
    params: {
      model: P.model(''), outfit: P.model(''), outfitHides: P.text('Tops, Accessory'), clips: P.models(''), acts: P.acts([]), scale: P.num(1, 0.3, 3),
      position: P.vec3([0, 0, 0]), facing: P.num(0, -360, 360, 1), castShadow: P.bool(true),
      ride: P.entity('', 'vehicle'), seat: P.vec3([0.38, 0.2, 0.1]), ride2: P.entity('', 'vehicle'), seat2: P.vec3([-0.38, 0.2, 0.1]),
      hold: P.select('none', ['none', 'shotgun', 'pistol', 'bat', 'cup']), holdOffset: P.vec3([0, 0, 0]), holdTurn: P.vec3([0, 0, 0]),
      grip: P.entity(''), gripAtR: P.vec3([0, -0.1, -0.12]), gripAtL: P.vec3([0, -0.1, 0.2]), elbow: P.vec3([0.7, -0.7, -0.2]),
      grip2: P.entity(''), grip2AtR: P.vec3([0, -0.1, -0.12]), grip2AtL: P.vec3([0, -0.1, 0.2]),
      gaze: P.entity(''), autoBlink: P.bool(true), jaw: P.num(1, 0, 1, 0.05), physics: P.bool(true), slots: P.text(''),
      frames: P.num(0, 0, 60, 1), push: P.num(0, 0, 1, 0.05), follow: P.num(0, 0, 1, 0.05), inertia: P.num(0, 0, 2, 0.05), life: P.num(0, 0, 1, 0.05), smear: P.num(0, 0, 1, 0.05),
      look: P.text(''), finish: P.select('toon', ['toon', 'chrome', 'glass']), chromeColor: P.color('#e8eef4'), spiritColor: P.color('#3f9cff'), outline: P.bool(true),
      hair: P.select('none', ['none', 'braids', 'locs', 'spiky', 'buzz', 'bun']), hairColor: P.color('#1b1512'), hat: P.select('none', ['none', 'beanie', 'trapper', 'cap', 'hood']), hatColor: P.color('#e2b423'), hatKnit: P.num(0, 0, 2, 0.05),
      glasses: P.select('none', ['none', 'sunglasses', 'shades']), glassesFrame: P.color('#cfd6dc'), glassesRim: P.num(1, 0.2, 2, 0.05), glassesSlant: P.num(1, 0, 2, 0.05), hairRoot: P.color('#1c1214'), beads: P.color(''), beadsFit: P.vec3([0, 0, 1]), hood: P.bool(false), hoodColor: P.color('#8a8a90'), earrings: P.bool(false), chain: P.bool(false), chainColor: P.color('#d8b04a'),
      eye: P.select('normal', ['normal', 'cyclops']), eyeSize: P.num(1, 0.3, 3, 0.05), eyeIris: P.color(''), lid: P.num(0, 0, 1, 0.01), lidColor: P.color('#8ccfdc'), eyeGlowColor: P.color('#ffffff'), beard: P.select('none', ['none', 'moustache', 'goatee']), beardColor: P.color('#1c100c'), beardFit: P.vec3([0, 0, 1]), shade: P.num(0, 0, 1, 0.01), wearFit: P.vec3([0, 0, 0]), wearScale: P.num(1, 0.5, 2, 0.01), gloves: P.color(''), sleeves: P.color(''),
    },
    // look: restyle the model's own parts by material name — "Hair=#e0567a, Tops=#1b1b22, Bottoms=#2a3a5a, SKIN=#7a4a32,
    //   EyeIris=#3a2a20, HairBack=hide" (a colour tints the part, keeping its drawn detail; hide removes it; plain#e9e6df: one colour, its drawing wiped off: a printed vest becomes a plain shirt; #8a8288/#4a48a8: the light parts of its drawing in one colour, the dark ones in another). VRoid names its
    //   materials Hair / HairBack / Tops / Bottoms / Shoes / Body…SKIN / Face…SKIN / EyeIris / EyeWhite / FaceBrow / FaceMouth / Accessory
    // finish chrome: every part a polished metal (chromeColor), except those the look marks 'keep' · glass: a clear gel skin in chromeColor (pale, bright edges) · outline: the anime ink line
    // hair … eye: extra pieces on the head (the same as a character's: braids, trapper beanie, sunglasses, chain…), fitted to
    //   the model's head; wearFit (m) / wearScale nudge them
    // hair locs: short curled locs, dark at the scalp (hairRoot) and hairColor further out · glasses shades: two almond lenses in a polished frame (glassesFrame; glassesRim: its thickness; glassesSlant: how much the outer ends rise)
    // beads: a bead necklace in this colour (empty = none); beadsFit: up, forward (m), size
    // gloves / sleeves: colours of gloves and long sleeves put on over the model's bare arms (empty = none; finish toon)
    // acts: [{ t, clip, speed, from, fade, layer: 'full' | 'upper', dur, loop }] — see the top of engine/avatar.js
    // slots: clips driven by props — "1=cross:upper, 2=jump:full:still": slot 1 plays clip cross on the torso with weight s1 at
    //   progress s1t (0..1; -1 = looping), slot 2 the whole body with s2 / s2t; up to 8 (bind them to what the player does).
    //   A third field holds the clip's own travel: still (the hips keep their first position) · inplace (only their height moves)
    // hold: a prop in the right hand; holdOffset (m) / holdTurn (half-turns, x y z) place it in the fist · the prop armed (0/1) hides / shows it
    // grip: a thing in the scene both hands can hold (a weapon, a wheel): animate the thing and the arms follow. gripAtR / gripAtL: where each hand
    //   takes it, in its own frame (m) · elbow: where the elbows point (outwards, up, forwards) · the props gripR / gripL (0..1): how much each hand holds it
    // grip2 / grip2AtR / grip2AtL: another thing to hold; the prop gripSet says which: 0 = grip, 1 = grip2 · fistR / fistL (0..1): the fingers of each hand close
    // hands (prop): the size of the hands (1 = its own): cartoon fists on a steering wheel in front of a wide lens
    // sway / twist (props, ±): the spine bends to the side / turns, over whatever the clip does (leaning out of a window)
    // jaw: how far the mouth opens at most (0..1): VRoid's own `aa` is a very wide, very cartoon mouth
    // gaze: an entity the eyes (and a little the head) follow while the prop gazeOn is 1 · autoBlink: natural blinking on top of `blink`
    // acting (engine/acting.js), on top of the clips: push: poses go further · follow: head, spine and arms arrive late and overshoot · inertia: the body
    //   leans against the ride's turns, brakes and bumps · life: breathing, weight, head poses, glances and small faces · smear: a fast hand pulls its forearm long for one drawing · frames: poses per second (12 = on twos; 0 = smooth)
    //   the prop of the same name (≥ 0) takes the param's place for a while: frames 24 for a fast fall, life 0 where the head is choreographed
    // physics: spring bones (hair, cloth) — off freezes them in their rest shape
    props: {
      x: 0, z: 0, lift: 0, turn: 0, lean: 0, bend: 0, scale: 1, riding: 1, armed: 1, gazeOn: 0, headYaw: 0, headPitch: 0, spin: 0, tumble: 0, pitch: 0, flip: 0, look: 0, shout: 0,
      s1: 0, s1t: -1, s2: 0, s2t: -1, s3: 0, s3t: -1, s4: 0, s4t: -1, s5: 0, s5t: -1, s6: 0, s6t: -1, s7: 0, s7t: -1, s8: 0, s8t: -1,
      happy: 0, angry: 0, sad: 0, relaxed: 0, surprised: 0, aa: 0, ih: 0, ou: 0, ee: 0, oh: 0, blink: 0, posed: 0, shade: -1, tone: 1,
      arms: 0, armsUp: 0, armsFront: 0, gripR: 0, gripL: 0, gripSet: 0, fistR: 0, fistL: 0, hands: 1, frames: -1, push: -1, follow: -1, inertia: -1, life: -1, sway: 0, twist: 0, windX: 0, windY: 0, windZ: 0, eyeGlow: 0, prism: 0, spirit: 0, hair: 1, outfit: 1, flutter: 0,
    },
    // beard (param): a thin moustache, or that and a goatee, drawn on the face (beardColor); it follows the mouth · beardFit: across, up (m), size
    // spirit (finish glass; 0..1, above 1 brighter): the body turns into light in the param spiritColor
    // prism (0..1): the irises turn into rings of rainbow
    // eyeGlow (0..): the eyes turn into pure light in the param eyeGlowColor (above ~1 they bloom; the eyes of its modelled head, if it wears one)
    // arms (0..1): how far the arms open into a cross, over whatever the clip does with them (falling, a hug, balance) · armsUp / armsFront
    //   (quarter-turns, ±): raise them, bring them forward · windX/Y/Z: a wind on the hair and the loose cloth, in the world's axes
    //   (strength ≈ 0.3 a breeze … 1.5 a fall; it needs physics)
    // outfit (param): a skinned .glb of clothes on the avatar's own bones; outfitHides: its own parts they replace · outfit (0/1): worn or not ·
    //   flutter: how strongly its loose parts flap (0 = it hangs still, 1 = blown open in a fall)
    // hair (0/1): 0 = its own hair is away for a while (under a hood, or while it wears modelled hair)
    // tone: how bright its clothes and body are (1 = as painted): a white shirt in full sun burns out in a close-up, 0.6 keeps its folds
    // shade (≥ 0): overrides the param shade for a while (bind it: deep shading inside a car, flat outside)
    // headYaw / headPitch (half-turns): turn the head on top of the clip · spin / tumble (half-turns): the whole body around its
    // up / side axis (falls, flips) · happy … oh: the face (0..1), on top of the automatic blinking · posed: 1 = this moment's face is keyed by hand: no blinks of its own, and a modelled head takes each expression in one drawing instead of easing into it
    // pitch / flip / look / shout: the same as a character's (tip forward, somersault turns, head left / right, yell)
    create({ scene, entities, model, id }, p) {
      const root = new THREE.Group(); root.name = id; scene.add(root);
      const g = p.model && model?.(p.model), vrm = g?.vrm;
      if (!vrm) { if (p.model) console.warn(`avatar "${id}": "${p.model}" is not a VRM`); return { object: root, update() {}, place() {} }; }
      root.add(vrm.scene);
      // extra pieces on the head, fitted to the face at rest and carried by the head bone
      const hf = accessories && headFrame(vrm), rawHead = vrm.humanoid.getRawBoneNode('head');
      if (hf && rawHead) {
        root.updateMatrixWorld(true);
        const none = { glasses: 'none', earrings: false, chain: false, eye: 'normal', hair: 'none', hat: 'none', hood: false, face: 'none' };
        for (const [w, at] of [[accessories({ ...p, ...none, hair: p.hair, hairRoot: p.hairRoot, hat: p.hat, hood: p.hood }), hf.center],
          [accessories({ ...p, ...none, glasses: p.glasses, glassesFrame: p.glassesFrame, glassesRim: p.glassesRim, glassesSlant: p.glassesSlant, earrings: p.earrings, chain: p.chain, eye: p.eye, eyeSize: p.eyeSize, eyeIris: p.eyeIris, lid: p.lid, lidColor: p.lidColor }), hf.face]]) {
          if (!w) continue;
          w.position.copy(at).add(new THREE.Vector3(...p.wearFit)); w.scale.setScalar((hf.radius / 0.104) * p.wearScale);
          root.getWorldQuaternion(w.quaternion); scene.add(w); rawHead.attach(w);   // the character's front (+z), not the VRM node's (turned round for VRM 0.x)
          w.traverse((o) => { if (o.isMesh) { o.castShadow = p.castShadow; o.userData.wear = true; } });
        }
      }
      const nape = p.beads && hf && vrm.humanoid.getRawBoneNode('neck');
      if (nape) {   // carried by the chest, not the head: it stays on the collar when the head turns
        const w = beadNecklace(hf.radius, p.beads), at = nape.getWorldPosition(new THREE.Vector3()); w.position.set(at.x, at.y + p.beadsFit[0], at.z + p.beadsFit[1]); w.scale.setScalar(p.beadsFit[2]);
        root.getWorldQuaternion(w.quaternion); w.castShadow = p.castShadow; w.userData.wear = true; scene.add(w); (vrm.humanoid.getRawBoneNode('upperChest') || vrm.humanoid.getRawBoneNode('chest') || nape).attach(w);
      }
      let glowEyes = null;
      if (hf?.eyes && rawHead) {   // two almonds of light just in front of the eyes, carried by the head (hidden = no draw call)
        const e = hf.eyes, sz = e.getSize(new THREE.Vector3()), c = e.getCenter(new THREE.Vector3()), w = sz.x * 0.38;
        const list = [-1, 1].map((s) => new THREE.SphereGeometry(1, 14, 8).scale(w / 2, sz.y * 0.44, 0.008).rotateY(s * 0.3).translate(s * (sz.x - w) / 2, 0, 0));
        const geo = new THREE.BufferGeometry(), arr = []; for (const g of list) arr.push(...g.toNonIndexed().attributes.position.array); geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); geo.computeVertexNormals();
        glowEyes = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: p.eyeGlowColor, fog: false })); glowEyes.position.set(c.x, c.y, e.max.z + 0.01); glowEyes.userData.wear = true; glowEyes.visible = false;
        scene.add(glowEyes); rawHead.attach(glowEyes);
      }
      applyLook(vrm, p);   // after the head is measured (by its material names, which the chrome finish replaces)
      // parts the look hides leave the scene: no draw call, and their textures never reach the GPU
      const gone = []; vrm.scene.traverse((o) => { if (o.isMesh && !o.visible && !o.userData.wear) gone.push(o); });
      for (const o of gone) o.parent?.remove(o);
      if (p.finish === 'toon') atlasVRM(vrm);
      if (!slimmed.has(vrm)) { slimVRM(vrm); slimmed.add(vrm); }
      const worn = []; vrm.scene.traverse((o) => { if (o.userData.faceExtra) worn.push(o); }); for (const o of worn) { o.parent?.remove(o); o.material.dispose(); }   // rebuilt in the Studio
      if (p.finish === 'toon') dressArms(vrm, { gloves: p.gloves, sleeves: p.sleeves });
      if (p.beard !== 'none') drawBeard(vrm.scene, p.beard, p.beardColor, p.beardFit);
      const prism = drawPrism(vrm.scene);   // hidden until the prop asks for it (made now, so its shader is ready)
      // shade: how much the MToon light models the shapes. VRoid's shades sit close to the lit colour, so a face looks flat
      // whatever the light does: this darkens the shade (a little cooler) and lets more of the shape fall into it
      const toonMats = []; vrm.scene.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMToonMaterial && m.shadeColorFactor && !toonMats.some((e) => e.m === m)) toonMats.push({ m, color: m.color.clone(), shade: m.shadeColorFactor.clone(), shift: m.shadingShiftFactor ?? 0, gi: m.giEqualizationFactor ?? 0.9 }); });
      const outfit = p.outfit ? wearOutfit(vrm, model?.(p.outfit), { hides: p.outfitHides, castShadow: p.castShadow }) : null;
      const locks = []; vrm.scene.traverse((o) => { if (o.isMesh && !o.userData.wear && /Hair/.test([].concat(o.material)[0].name || '')) locks.push(o); });
      const coolShade = new THREE.Color('#3b3150'); let shadeK = -1, toneK = 1;
      const setShade = (k, tone = 1) => {
        k = Math.max(0, Math.min(1, k)); if (Math.abs(k - shadeK) < 0.01 && Math.abs(tone - toneK) < 0.005) return; const toned = tone !== toneK; shadeK = k; toneK = tone;
        for (const e of toonMats) {
          e.m.shadeColorFactor.copy(e.shade).multiplyScalar(1 - 0.5 * k).lerp(coolShade, 0.18 * k).multiplyScalar(tone); if (toned) e.m.color.copy(e.color).multiplyScalar(tone);
          if ('shadingShiftFactor' in e.m) e.m.shadingShiftFactor = e.shift - 0.3 * k;
          if ('giEqualizationFactor' in e.m) e.m.giEqualizationFactor = e.gi * (1 - 0.6 * k);   // the ambient follows the shape too
        }
      };
      setShade(p.shade);
      // shadows from the big shapes only (body, clothes, hair mass): the eyes, brows and strands add draw calls, not shadow
      vrm.scene.traverse((o) => { if (o.isMesh) { o.castShadow = p.castShadow && /Body|Tops|Bottoms|Shoes|HairBack/.test([].concat(o.material)[0].name || ''); o.frustumCulled = false; } });
      const H = vrm.humanoid, bone = (n) => H.getNormalizedBoneNode(n);
      // clips → actions (lower / upper halves of each)
      const mixer = new THREE.AnimationMixer(vrm.scene), clips = new Map();
      for (const [name, file] of parseClips(p.clips)) {
        const src = model?.(file); if (!src) continue;
        const r = retargetMixamo(src, vrm); if (!r) { console.warn(`avatar "${id}": clip "${file}" has no Mixamo skeleton`); continue; }
        const lo = mixer.clipAction(r.lower), up = mixer.clipAction(r.upper);
        for (const a of [lo, up]) { a.play(); a.enabled = false; a.setEffectiveTimeScale(0); }
        clips.set(name, { lo, up, dur: r.duration, r });
      }
      // driven clips: slot n plays a clip with the weight of prop sN, at the progress of prop sNt (0..1 through the clip;
      // below 0 = looping with the song) — for what the player triggers (a punch, a jump) rather than the timeline
      const slots = parseClips(p.slots).map(([n, spec]) => {
        const [clip, layer = 'full', root = ''] = spec.split(':').map((x) => x.trim()), c = clips.get(clip); if (!c || !/^[1-8]$/.test(n)) return null;
        const lower = c.r.lower.clone();
        if (root === 'still' || root === 'inplace') for (const tr of lower.tracks) if (/\.position$/.test(tr.name)) {   // the hips stay where the clip starts
          const v = tr.values; tr.values = v.slice(); for (let i = 0; i < v.length; i += 3) { tr.values[i] = v[0]; tr.values[i + 2] = v[2]; if (root === 'still') tr.values[i + 1] = v[1]; }
        }
        const lo = mixer.clipAction(lower), up = mixer.clipAction(c.r.upper.clone());
        for (const a of [lo, up]) { a.play(); a.enabled = false; a.setEffectiveTimeScale(0); }
        return { n, lo, up, dur: c.dur, layer: layer === 'upper' ? 'upper' : 'full' };
      }).filter(Boolean);
      const acts = (Array.isArray(p.acts) ? p.acts : []).filter((a) => clips.has(a.clip)).map((a) => ({ speed: 1, from: 0, fade: 0.3, layer: 'full', dur: 0, loop: false, ...a })).sort((a, b) => a.t - b.t);
      const full = acts.filter((a) => a.layer !== 'upper'), upper = acts.filter((a) => a.layer === 'upper');
      const clipTime = (a, t) => { const c = clips.get(a.clip), x = a.from + (t - a.t) * a.speed; return a.loop ? ((x % c.dur) + c.dur) % c.dur : Math.min(Math.max(0, x), c.dur - 1e-3); };
      const held = heldItem?.(p.hold); if (held) { bone('rightHand')?.add(held); held.position.set(...p.holdOffset); held.rotation.set(...p.holdTurn.map((k) => k * Math.PI)); }
      const head = bone('head'), neck = bone('neck'), hipsN = bone('hips'), spineN = bone('spine'), chestN = bone('chest'), fx = vrm.meta?.metaVersion === '0' ? -1 : 1;
      const armN = [['left', 1], ['right', -1]].map(([s, k]) => ({ k, up: bone(s + 'UpperArm'), lo: bone(s + 'LowerArm'), hand: bone(s + 'Hand') })).filter((a) => a.up && a.lo && a.hand);
      // fingers, for the props fistR / fistL: [bone, how far it closes (rad), thumb]
      for (const a of armN) { const s = a.k > 0 ? 'left' : 'right'; a.digits = [...['Index', 'Middle', 'Ring', 'Little'].flatMap((f) => [['Proximal', 1.25], ['Intermediate', 1.5], ['Distal', 0.9]].map(([b, r]) => [bone(s + f + b), r, false])), [bone(s + 'ThumbProximal'), 0.5, true], [bone(s + 'ThumbDistal'), 0.7, true]].filter((d) => d[0]); }
      const legs = ['upperChest', 'leftShoulder', 'rightShoulder', ...['left', 'right'].flatMap((s) => ['UpperLeg', 'LowerLeg', 'Foot', 'Toes'].map((l) => s + l))].map(bone);
      const mods = [neck, head, spineN, chestN, hipsN, ...legs, ...armN.flatMap((a) => [a.up, a.lo, a.hand, ...a.digits.map((d) => d[0])])].filter(Boolean), wrote = mods.map((b) => b.quaternion.clone()), wroteHips = hipsN ? hipsN.position.clone() : null;
      const rawHands = ['leftHand', 'rightHand'].map((n) => H.getRawBoneNode(n)).filter(Boolean); let lastT = null, owed = 0;
      const ACT = ['push', 'follow', 'inertia', 'life', 'frames'], act = {}, calm = {}, posed = ACT.some((k) => p[k] > 0) ? mods : null;
      const actor = posed && acting({ root, bone, raw: (n) => H.getRawBoneNode(n), all: mods, hips: hipsN, seed: [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 97, 7) });
      // wind: added to each spring's own gravity
      const springs = [...(vrm.springBoneManager?.joints || [])].map((j) => ({ s: j.settings, dir: j.settings.gravityDir.clone(), power: j.settings.gravityPower })), wind = new THREE.Vector3(), windWas = new THREE.Vector3();
      const setWind = (x, y, z) => {
        if (wind.set(x, y, z).equals(windWas)) return; windWas.copy(wind);
        for (const j of springs) { j.s.gravityDir.copy(j.dir).multiplyScalar(j.power).add(wind); const l = j.s.gravityDir.length(); j.s.gravityPower = l; if (l > 1e-6) j.s.gravityDir.divideScalar(l); else j.s.gravityDir.copy(j.dir); }
      };
      const pose = (t, props) => {
        for (const c of [...clips.values(), ...slots]) { c.lo.enabled = c.up.enabled = false; c.lo.weight = c.up.weight = 0; }
        // upper layer weight (fades in and out within each act's span)
        let u = 0; const uw = [];
        for (const a of upper) {
          const len = a.dur > 0 ? a.dur : clips.get(a.clip).dur / Math.max(1e-3, a.speed), f = Math.max(0.01, a.fade);
          const w = t < a.t || t > a.t + len ? 0 : smooth(a.t, a.t + f, t) * (1 - smooth(a.t + len - f, a.t + len, t));
          if (w > 0) { uw.push([a, w]); u = Math.max(u, w); }
        }
        // full acts: each newer one fades over the older ones
        const fw = []; let rest = 1;
        for (let i = full.length - 1; i >= 0 && rest > 1e-4; i--) {
          const a = full[i]; if (t < a.t) continue;
          const w = (i === 0 ? 1 : smooth(a.t, a.t + Math.max(0.01, a.fade), t)) * rest; rest -= w; if (w > 1e-4) fw.push([a, w]);
        }
        for (const [a, w] of fw) { const c = clips.get(a.clip), x = clipTime(a, t);
          c.lo.enabled = true; c.lo.time = x; c.lo.weight += w; c.up.enabled = true; c.up.time = x; c.up.weight += w * (1 - u); }
        const su = uw.reduce((s, [, w]) => s + w, 0);
        for (const [a, w] of uw) { const c = clips.get(a.clip); c.up.enabled = true; c.up.time = clipTime(a, t); c.up.weight += u * (w / su); }   // overlapping upper acts share the layer
        // driven slots, on top: each takes its share from everything under it (the whole body, or the torso and arms)
        for (const sl of slots) {
          const w = Math.min(1, Math.max(0, props[`s${sl.n}`] || 0)); if (w < 1e-3) continue;
          for (const c of [...clips.values(), ...slots]) { if (c === sl) continue; c.up.weight *= 1 - w; if (sl.layer === 'full') c.lo.weight *= 1 - w; }
          const pr = props[`s${sl.n}t`] ?? -1, x = pr < 0 ? ((t % sl.dur) + sl.dur) % sl.dur : Math.min(1, pr) * (sl.dur - 1e-3);
          sl.up.enabled = true; sl.up.time = x; sl.up.weight = w;
          if (sl.layer === 'full') { sl.lo.enabled = true; sl.lo.time = x; sl.lo.weight = w; }
        }
        for (const c of [...clips.values(), ...slots]) { c.lo.setEffectiveWeight(c.lo.weight); c.up.setEffectiveWeight(c.up.weight); }
        // the mixer only writes a bone whose value changed since its last write: put back what it wrote (the bones the
        // head turn / bend / tumble edit by hand afterwards) so it and the skeleton agree — never reset the pose
        // (a repeated time would then leave the rest pose, a T-pose, on screen)
        mods.forEach((b, i) => b.quaternion.copy(wrote[i])); hipsN?.position.copy(wroteHips);
        mixer.update(0);
        mods.forEach((b, i) => wrote[i].copy(b.quaternion)); if (hipsN) wroteHips.copy(hipsN.position);
      };
      // an arm reaches for its point on the thing it grips: the shoulder and the elbow turn, the elbow towards the param `elbow`
      const v = Array.from({ length: 6 }, () => new THREE.Vector3()), rq = Array.from({ length: 4 }, () => new THREE.Quaternion());
      const reach = (a, w, second) => {
        const id = second ? p.grip2 : p.grip, e = id && entities.get(id), at = second ? (a.k > 0 ? p.grip2AtL : p.grip2AtR) : a.k > 0 ? p.gripAtL : p.gripAtR; if (!e?.inst?.object) return;
        e.inst.place?.(e.props); e.inst.object.updateWorldMatrix(true, false); a.up.updateWorldMatrix(true, false);
        const [from, to, dir, side, was, want] = v, [pq, uq, dq, iq] = rq;
        a.up.getWorldPosition(from); to.set(...at).applyMatrix4(e.inst.object.matrixWorld); a.up.parent.getWorldQuaternion(pq);
        const k = a.up.getWorldScale(want).x, l1 = a.lo.position.length() * k, l2 = a.hand.position.length() * k;
        dir.subVectors(to, from); const d = Math.min(Math.max(dir.length(), Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3); dir.normalize();
        root.getWorldQuaternion(dq); side.set(p.elbow[0] * a.k, p.elbow[1], p.elbow[2]).applyQuaternion(dq); side.addScaledVector(dir, -side.dot(dir)).normalize();
        const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), s = Math.sqrt(Math.max(0, 1 - c * c));
        want.copy(dir).multiplyScalar(c).addScaledVector(side, s); was.copy(a.lo.position).normalize().applyQuaternion(pq);
        uq.setFromUnitVectors(was, want).multiply(pq); a.up.quaternion.slerp(iq.copy(pq).invert().multiply(uq), w);
        want.multiplyScalar(-l1).addScaledVector(dir, d).normalize(); was.copy(a.hand.position).normalize().applyQuaternion(uq);
        dq.setFromUnitVectors(was, want).multiply(uq); a.lo.quaternion.slerp(iq.copy(uq).invert().multiply(dq), w);
        a.hand.quaternion.slerp(iq.identity(), w);
      };
      const curl = new THREE.Quaternion(), curlY = new THREE.Vector3(0, 1, 0), curlZ = new THREE.Vector3(0, 0, 1), muscle = muscles(), inst = {
        object: root, vrm,
        /** What each clip contributes right now (debugging the layers). */
        weights: () => [...[...clips].map(([n, c]) => [n, c]), ...slots.map((c) => ['s' + c.n, c])].map(([n, c]) => `${n} lo${c.lo.enabled ? c.lo.getEffectiveWeight().toFixed(2) : '-'} up${c.up.enabled ? c.up.getEffectiveWeight().toFixed(2) : '-'} @${c.up.time.toFixed(2)}`).join(' | '),
        place(props) {
          if (held) held.visible = (props.armed ?? 1) > 0.5;   // armed 0: the held prop is put away
          const rv = Math.round(props.riding ?? 1), car = rv > 0 && entities.get(rv === 2 ? p.ride2 : p.ride);
          if (car?.inst) {
            car.inst.place?.(car.props); car.inst.object.updateWorldMatrix(true, false);
            const st = (rv === 2 ? p.seat2 : p.seat) || [0, 0, 0];
            root.position.set(st[0] + (props.x || 0), st[1] + (props.lift || 0), st[2] + (props.z || 0)); car.inst.carry(root.position, root.quaternion);
          } else {
            root.position.set(p.position[0] + (props.x || 0), p.position[1] + (props.lift || 0), p.position[2] + (props.z || 0));
            root.quaternion.setFromEuler(new THREE.Euler(0, (p.facing * Math.PI) / 180, 0));
          }
          root.rotateY(Math.PI * (props.turn || 0)); root.rotateZ(-(props.lean || 0) * 0.9);
          root.scale.setScalar(p.scale * (props.scale ?? 1) * (car?.inst?.room ?? 1));   // under a squashed roof
        },
        step(props) { inst.place(props); },
        update(props, dt, t, song) {
          inst.place(props);
          if (!root.visible) return;
          for (const o of locks) o.visible = (props.hair ?? 1) > 0.5;
          outfit?.set((props.outfit ?? 1) > 0.5, props.flutter || 0, song ?? t ?? 0);
          setShade(props.shade >= 0 ? props.shade : p.shade, Math.max(0, props.tone ?? 1));
          t = t || 0;
          const jump = lastT == null || Math.abs(t - lastT) > 0.4; lastT = t;
          // the acts and slots are written against the song (t is the entities' own clock, slowed in slow motion)
          pose(song ?? t, props);
          // on top of the clip: head turn, whole-body spin / tumble about the hips
          // (a VRM 0.x humanoid faces -z in its own space: rotations round x are mirrored)
          const yaw = (props.headYaw || 0) * Math.PI * 0.5 + (props.look || 0) * 0.5, pitch = -(props.headPitch || 0) * Math.PI * 0.5 * fx;
          if (yaw || pitch) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); neck?.quaternion.multiply(q); head?.quaternion.multiply(q); }
          const tumble = ((props.tumble || 0) * Math.PI + (props.pitch || 0) * Math.PI / 2 + (props.flip || 0) * Math.PI * 2) * fx;
          // bend: the spine and chest fold forward (a seated body throwing its weight into a punch); negative arches back
          if (props.bend) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(props.bend * 0.45 * fx * -1, 0, 0)); spineN?.quaternion.multiply(q); chestN?.quaternion.multiply(q); }
          if (props.sway || props.twist) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (props.twist || 0) * 0.5, -(props.sway || 0) * 0.5 * fx * -1, 'YXZ')); spineN?.quaternion.multiply(q); chestN?.quaternion.multiply(q); }
          if (props.arms > 0) {   // the rest pose is a cross: turn the arms towards it
            const w = Math.min(1, props.arms), q = new THREE.Quaternion(), e = new THREE.Euler();
            for (const a of armN) {
              a.up.quaternion.slerp(q.setFromEuler(e.set(0, -a.k * (props.armsFront || 0) * Math.PI / 2, a.k * fx * (props.armsUp || 0) * Math.PI / 2, 'ZYX')), w);
              a.lo.quaternion.slerp(q.setFromEuler(e.set(0, -a.k * 0.16, 0)), w); a.hand.quaternion.slerp(q.setFromEuler(e.set(0, 0, a.k * fx * 0.25)), w * 0.8);
            }
          }
          if (props.spin || tumble) hipsN.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tumble, (props.spin || 0) * Math.PI, 0, 'YXZ')));
          let drawn = true; inst.beat = undefined; inst.glance = null;
          if (actor) {   // what a camera follows is the calm pose of the clip, every frame: it neither shakes nor steps with the acting
            (calm.head ||= new THREE.Vector3()).setFromMatrixPosition((head.updateWorldMatrix(true, false), head.matrixWorld)); const c = bone('upperChest') || chestN; if (c) (calm.chest ||= new THREE.Vector3()).setFromMatrixPosition((c.updateWorldMatrix(true, false), c.matrixWorld));
            for (const k of ACT) act[k] = props[k] >= 0 ? props[k] : p[k];
            const o = actor.run(song ?? t, scene.userData.cut, act); drawn = o.fresh; inst.beat = o.beat; inst.glance = o.glance; inst.mood = o.mood; if (o.squash) { root.scale.y *= 1 + o.squash; root.scale.x *= 1 - o.squash / 2; root.scale.z *= 1 - o.squash / 2; } }
          if (rawHands.length && rawHands[0].scale.x !== Math.max(0.05, props.hands ?? 1)) for (const h of rawHands) h.scale.setScalar(Math.max(0.05, props.hands ?? 1));
          for (const a of armN) { const w = Math.min(1, (a.k > 0 ? props.gripL : props.gripR) || 0); if (w > 0) reach(a, w, props.gripSet > 0.5);
            const f = Math.min(1, (a.k > 0 ? props.fistL : props.fistR) || 0); if (f > 0) for (const [b, r, thumb] of a.digits) b.quaternion.slerp(curl.setFromAxisAngle(thumb ? curlY : curlZ, a.k * r * (thumb ? -1 : 1)), f); }
          // face
          const E = vrm.expressionManager;
          if (E) {
            let blink = props.blink || 0;
            if (p.autoBlink && !(props.posed > 0.5)) {   // a blink every 2–6 s (seeded by time: the same at every playback), 0.15 s long
              const k = Math.floor(t / 4), at = k * 4 + hash(k) * 3, d = t - at; if (d > 0 && d < 0.15) blink = Math.max(blink, Math.sin((d / 0.15) * Math.PI));
            }
            // shout (the characters' prop): mouth wide open, angry brows — so choreography written for characters drives the face
            const sh = Math.max(0, props.shout || 0), v = (n) => n === 'aa' ? Math.max(props.aa || 0, sh) : n === 'angry' ? Math.max(props.angry || 0, sh * 0.8) : props[n] || 0;
            if (actor?.out.blink) blink = Math.max(blink, 0.9);
            inst.lids = blink;
            const max = (n) => n === 'aa' || n === 'oh' || n === 'surprised' ? p.jaw : 1;   // eased like muscles; jaw: how far the mouth opens at most
            for (const n of EXPRESSIONS) E.setValue(n, muscle.ease(n === 'aa' || n === 'oh' ? 'open' + n : n, Math.min(1, Math.max(0, n === 'blink' ? blink * (1 - Math.max(props.surprised || 0, sh, 0)) : v(n))) * max(n), dt));
          }
          prism?.userData.set(props.prism, t);
          const sp = vrm.scene.userData.spirit; if (sp) { sp.uSpirit.value = Math.max(0, props.spirit || 0); sp.uSpiritT.value = t; }
          if (glowEyes) { const k = Math.max(0, props.eyeGlow || 0); glowEyes.visible = k > 0.01 && !inst.faceless; glowEyes.material.color.set(p.eyeGlowColor).multiplyScalar(k); }
          const target = props.gazeOn > 0.5 && p.gaze && entities.get(p.gaze)?.inst?.object;
          if (vrm.lookAt) { vrm.lookAt.target = target || null; vrm.lookAt.autoUpdate = !!target; if (!target) vrm.lookAt.reset?.(); }
          setWind(props.windX || 0, props.windY || 0, props.windZ || 0);
          if (jump) vrm.springBoneManager?.reset();
          if (!p.physics && vrm.springBoneManager) vrm.springBoneManager.reset();
          owed = jump ? 0 : Math.min(0.1, owed + (dt || 0));   // between two drawings the hair and the cloth wait too
          if (!drawn) vrm.update(0); else { vrm.update(Math.min(owed, 1 / 20)); if (owed > 1 / 20) vrm.springBoneManager?.update(owed - 1 / 20); if (actor && p.smear > 0) actor.stretch(p.smear, owed); owed = 0; }
        },
        part(name = 'root') { return name === 'head' ? H.getRawBoneNode('head') : name === 'chest' ? H.getRawBoneNode('upperChest') || H.getRawBoneNode('chest') : root; },
        anchor(part = 'root') { if (calm[part]) return calm[part].clone(); return inst.part(part).getWorldPosition(new THREE.Vector3()); },
        dispose() { mixer.stopAllAction(); held?.parent?.remove(held); },
      };
      return inst;
    },
  };
}
