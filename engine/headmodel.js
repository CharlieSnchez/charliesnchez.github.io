// Ludo — "headModel": a modelled head worn by an avatar in place of its own (creatures, masks, sculpted faces), or standing on its own.
// The .glb's meshes: `skin` takes the finish below (its vertex colours shade it, or paint it with a white colour), `knit` is wool
// (hats), `matte` is dull (brows, hair, a beard), `eye` / `eyeL` / `eyeR` turn with lookX / lookY, anything else keeps its own vertex colours (teeth, brows, tongue).
// Its blend shapes are driven by the props of the same name; with `mimic`, by the avatar's own expressions too.

import * as THREE from 'three';
import { knitted } from './grab.js';
import { muscles, mimic } from './muscles.js';

const SHAPES = ['open', 'smile', 'grit', 'angry', 'brows', 'wide', 'blink', 'pop', 'tongue', 'wag', 'smirk', 'scream', 'squash', 'cocky', 'worry', 'laugh', 'frown', 'oo'];

// living skin: light seeps past the edge of the shadow and comes out red, and the skin's down catches the light at grazing angles.
// It can be painted (a picture wrapped round the skull: hair by hair, ink, lips), it has pores, it creases with the expression, and a face can have a key light of its own.
const SKIN_GLSL = `
uniform float uSkin, uFill, uKey, uPores, uSize; uniform vec4 uCrease; uniform vec3 uKeyColor; uniform vec3 uShadeColor; varying vec3 vRest, vKeyDir;
#ifdef SKIN_PAINT
uniform sampler2D uPaint;
vec4 skinPaint(vec3 p) {   // u: round the skull, wider in front; v: up
  float a = atan(p.x, p.z) / 3.14159265, s = 1. - abs(a); vec2 uv = vec2(.5 + sign(a) * .5 * (1. - s * s), (p.y + 1.75) / 3.1);
  return textureGrad(uPaint, uv, clamp(dFdx(uv), -.02, .02), clamp(dFdy(uv), -.02, .02));
}
#endif
float skinHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float skinNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(skinHash(i), skinHash(i + vec3(1, 0, 0)), f.x), mix(skinHash(i + vec3(0, 1, 0)), skinHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(skinHash(i + vec3(0, 0, 1)), skinHash(i + vec3(1, 0, 1)), f.x), mix(skinHash(i + vec3(0, 1, 1)), skinHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// uCrease: frown (between the brows), raised brows (across the forehead), smile (from the nose to the mouth's corners), bared teeth (across the nose)
float skinSq(float x) { return x * x; }
float skinCrease(vec3 p) {
  float q = abs(p.x), front = smoothstep(.2, .5, p.z), g = 0.;
  if (uCrease.x > .01) g += uCrease.x * exp(-skinSq((q - .065 - .10 * max(p.y - .2, 0.)) / .022)) * smoothstep(.06, .16, p.y) * (1. - smoothstep(.30, .46, p.y));
  if (uCrease.y > .01) { float w = p.y + .10 * q * q; g += .7 * uCrease.y * (exp(-skinSq((w - .40) / .016)) + exp(-skinSq((w - .50) / .016)) + .7 * exp(-skinSq((w - .60) / .016))) * (1. - smoothstep(.30, .55, q)); }
  if (uCrease.z > .01) { float t = clamp((-.40 - p.y) / .48, 0., 1.), c = .17 + .25 * pow(t + .0001, .8); g += .6 * uCrease.z * exp(-skinSq((q - c) / .030)) * smoothstep(-.36, -.44, p.y) * (1. - smoothstep(-.80, -.92, p.y) ); }
  if (uCrease.w > .01) g += .6 * uCrease.w * exp(-skinSq((p.y + .02 - .5 * q) / .020)) * (1. - smoothstep(.10, .20, q));
  return g * front;
}
`;
// the neck stays with the body while the head turns: from the jaw down, the skin goes over to the neck bone's own turn (uNeck), round the head bone's joint (uNeckAt)
function heldNeck(sh, live) {
  Object.assign(sh.uniforms, { uChin: live.uChin, uNeck: live.uNeck, uNeckAt: live.uNeckAt, uUnit: live.uUnit });
  const has = sh.vertexShader.includes('uniform float uUnit') || sh.vertexShader.includes(', uUnit');
  sh.vertexShader = 'uniform mat3 uNeck; uniform vec3 uNeckAt; uniform float uChin;' + (has ? '' : ' uniform float uUnit;') + `
float neckHeld(vec3 p) { return smoothstep(.02, .42, uNeckAt.y - p.y - .30 * smoothstep(.0, .55, p.z) - uChin * smoothstep(.12, .42, p.z)); }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mix(objectNormal, uNeck * objectNormal, neckHeld(position * uUnit));')
    .replace('#include <project_vertex>', '{ vec3 at = uNeckAt / uUnit; transformed = mix(transformed, uNeck * (transformed - at) + at, neckHeld(position * uUnit)); }\n#include <project_vertex>');
}
function skinMaterial(p, fill, live, paint, keyColor) {
  const m = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.52 }); m.userData.noToon = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, live, { uSkin: { value: p.soft }, uFill: fill, uPores: { value: p.pores }, uSize: { value: p.size }, uKeyColor: keyColor, uPaint: { value: paint } });
    if (p.neck > 0) heldNeck(sh, live);
    sh.vertexShader = SHADE_VERT + sh.vertexShader.replace('#include <displacementmap_vertex>', SHADE_AT);
    sh.vertexShader = 'uniform vec3 uKeyDir;' + (p.neck > 0 ? '' : ' uniform float uUnit;') + ' varying vec3 vRest, vKeyDir;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position * uUnit; vKeyDir = mat3(modelViewMatrix) * uKeyDir;');
    sh.fragmentShader = (paint ? '#define SKIN_PAINT\n' : '') + SKIN_GLSL + SHADE_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float inked = 0., creased = skinCrease(vRest), poreFade = 1. - smoothstep(.25, .8, length(fwidth(vRest)) * 46.), pore = skinNoise(vRest * 46.) * .65 + skinNoise(vRest * 97.) * .35;
      #ifdef SKIN_PAINT
      { vec4 k = skinPaint(vRest); inked = k.a; diffuseColor.rgb = mix(diffuseColor.rgb, k.rgb, k.a); }
      #endif
      diffuseColor.rgb *= (1. - .42 * clamp(creased, 0., 1.)) * (1. + uPores * ((pore - .5) * .22 * poreFade + (skinNoise(vRest * 7.) - .5) * .14));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + uPores * ((pore - .5) * .35 * poreFade - .08 * skinNoise(vRest * 5.)) + .25 * inked, .2, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float h = uSize * (uPores * .0045 * pore * poreFade - .030 * creased + .004 * inked); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
        vec3 bent = abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); if (dot(bent, bent) > 1e-24) normal = normalize(bent); }`)
      .replace('#include <opaque_fragment>', `{
      vec3 al = max(diffuseColor.rgb, vec3(.02)), lc = max(outgoingLight, vec3(0.)) / al; float k = dot(lc, vec3(.3, .59, .11)), e = k / (k + .35);
      float seep = smoothstep(.12, .42, e) * (1. - smoothstep(.42, .78, e)), fr = pow(clamp(1. - abs(dot(normal, normalize(vViewPosition))), .0001, 1.), 3.);
      outgoingLight *= mix(vec3(1.), vec3(1.16, .93, .86), seep * uSkin); outgoingLight += al * vec3(1., .82, .74) * k * fr * .35 * uSkin;
      outgoingLight += al * vec3(1., .9, .8) * uFill * (.35 + .65 * max(dot(normal, normalize(vec3(-.35, .5, .8))), 0.));
      if (uKey > .001) {   // its own key light: one side lit, the edge of the shadow red, the other side dark, a sheen on the skin
        vec3 K = normalize(vKeyDir), V = normalize(vViewPosition); float nl = dot(normal, K), cut = keyLit(nl), lit = smoothstep(mix(-.12, -.02, uShade.x), mix(.95, .98, uShade.x), nl) * cut, edge = mix(exp(-skinSq((nl - .02) / .20)), exp(-skinSq((nl - .05) / .10)) * cut + 2.4 * cut * (1. - cut) * step(0., nl), uShade.x);
        vec3 own = al * (uKeyColor * lit * 1.12 + vec3(.85, .24, .10) * edge * .16 * uSkin + mix(vec3(.11, .105, .135), uShadeColor, uShade.x));
        own += uKeyColor * mix(1., smoothstep(.01, .16, dot(al, vec3(.3, .59, .11))), uShade.x) * (.20 * pow(max(dot(normal, normalize(K + V)), .0001), 26.) * (1.35 - roughnessFactor) * lit + .10 * fr * max(nl, 0.) * cut); outgoingLight = mix(outgoingLight, own, min(uKey, 1.)); } }
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'skin' + (paint ? 'P' : '') + (p.neck > 0 ? 'N' : ''); return m;
}
// the key light's own shadow (keyShade): the brow, the nose and the cheekbones cut it, as a hard lamp would. The head alone is drawn once from the lamp, in skull radii.
const SHADE_VERT = 'uniform mat4 uShadeMat, uShadeBase; varying vec3 vShade;\n', SHADE_AT = '#include <displacementmap_vertex>\nvShade = (uShadeMat * inverse(uShadeBase) * modelMatrix * vec4(transformed, 1.)).xyz;';
const SHADE_GLSL = `
uniform sampler2D uShadeMap; uniform vec3 uShade; varying vec3 vShade;
float keyLit(float nl) {
  if (uShade.x < .001) return 1.; float d = vShade.z - .004 - .010 * (1. - clamp(nl, 0., 1.)), s = 0., w = uShade.y;
  float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.), t = a + float(i) * 2.399963; s += step(d, texture2D(uShadeMap, vShade.xy + w * r * vec2(cos(t), sin(t))).r); }
  return mix(1., s / 12., uShade.x);
}
`;
function keyShade(face, live) {
  const map = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); map.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.FloatType); map.depthTexture.minFilter = map.depthTexture.magFilter = THREE.NearestFilter;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1.75, 1.75, 1.75, -1.75, 0.1, 8), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), half = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), casts = []; let busy = false, drawn = false; scene.matrixWorldAutoUpdate = false;
  Object.assign(live, { uShadeMap: { value: map.depthTexture }, uShade: { value: new THREE.Vector3(0, 0.006, 0) }, uShadeMat: { value: new THREE.Matrix4() }, uShadeBase: { value: face.matrixWorld } });
  return { dirty: true, add(o) { const m = new THREE.Mesh(o.geometry, mat); m.morphTargetInfluences = o.morphTargetInfluences; m.frustumCulled = false; m.userData.of = o; casts.push(m); scene.add(m); },
    draw(r) {   // once a drawing of the face, just before it is needed (and once at the start, so that its program is ready)
      if (busy || (drawn && (!this.dirty || !(live.uShade.value.x > 0.001) || !(live.uKey.value > 0.001)))) return; busy = true; drawn = true; this.dirty = false;
      const was = r.getRenderTarget(), side = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), auto = r.shadowMap.autoUpdate; cam.position.copy(live.uKeyDir.value).multiplyScalar(4); cam.position.y -= 0.2; cam.lookAt(0, -0.2, 0); cam.updateMatrixWorld(); live.uShadeMat.value.multiplyMatrices(half, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      for (const m of casts) m.matrixWorld.compose(m.userData.of.position, m.userData.of.quaternion, m.userData.of.scale);
      try { r.shadowMap.autoUpdate = false; r.setRenderTarget(map); r.state.buffers.depth.setMask(true); r.clear(); r.render(scene, cam); } finally { r.setRenderTarget(was, side, mip); r.shadowMap.autoUpdate = auto; busy = false; }
    }, dispose() { map.depthTexture.dispose(); map.dispose(); mat.dispose(); } };
}
// a painted eye: fibres, a dark rim, light gathered low in the iris, the lid's shadow on the white, and two reflections that stay put while it turns
const EYE_GLSL = `
uniform vec3 uIris; uniform float uIrisSize, uIrisLit, uPupil, uWhite, uIrisGlow; varying vec3 vEye; varying float vEyeUp;
vec3 paintedEye() {
  vec3 d = normalize(vEye); float t = acos(clamp(d.z, -1., 1.)), r = t / uIrisSize, a = atan(d.y, d.x + 1e-5), px = max(fwidth(r), .001);
  float fib = .5 + (.3 * sin(a * 37. + 3. * sin(a * 11.)) + .2 * sin(a * 71.)) * (1. - smoothstep(.10, .35, px)), low = smoothstep(.75, -.85, d.y / sin(uIrisSize));
  vec3 I = uIris * (.30 + .95 * low) * (.82 + .36 * fib * smoothstep(.35, .6, r)); float g = (r - .52) / .13; I += uIris * .30 * exp(-g * g);
  I = I * (1. - .88 * smoothstep(.76, 1., r)) * smoothstep(.29 * uPupil - px, .38 * uPupil + px, r) + .004;
  vec3 W = mix(vec3(.80, .77, .74), vec3(.55, .33, .28), smoothstep(.7, 1.25, t)) * uWhite;
  return mix(I, W, smoothstep(.96 - px, 1.07 + px, r)) * (1. - .62 * smoothstep(.08, .46, vEyeUp));
}
`;
// the teeth, the eyes and the hair take the face's own key light too, or they keep the scene's while the skin does not
function keyed(m, live, keyColor, iris) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uKey: live.uKey, uKeyDir: live.uKeyDir, uKeyColor: keyColor });
    sh.vertexShader = 'uniform vec3 uKeyDir; varying vec3 vKeyDir;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKeyDir = mat3(viewMatrix) * mat3(uKeyBase) * uKeyDir;').replace('void main() {', 'uniform mat4 uKeyBase;\nvoid main() {');
    sh.uniforms.uKeyBase = live.uKeyBase; for (const k of ['uShadeMap', 'uShade', 'uShadeMat', 'uShadeBase', 'uShadeColor']) sh.uniforms[k] = live[k];
    sh.vertexShader = SHADE_VERT + sh.vertexShader.replace('#include <displacementmap_vertex>', SHADE_AT);
    sh.fragmentShader = 'uniform float uKey; uniform vec3 uKeyColor, uShadeColor; varying vec3 vKeyDir;\n' + SHADE_GLSL + sh.fragmentShader.replace('#include <opaque_fragment>', `if (uKey > .001) {
      float nl = dot(normal, normalize(vKeyDir)), lit = smoothstep(-.35, .95, nl) * keyLit(nl); vec3 own = diffuseColor.rgb * (uKeyColor * lit * .92 + mix(vec3(.13, .125, .14), uShadeColor * 1.3, uShade.x)) + totalSpecular * .45 + totalEmissiveRadiance;
      outgoingLight = mix(outgoingLight, own, min(uKey, 1.)); }
      #include <opaque_fragment>`);
    if (iris) {
      Object.assign(sh.uniforms, iris);
      sh.vertexShader = 'varying vec3 vEye; varying float vEyeUp;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vEye = transformed; vEyeUp = dot(normalize(mat3(modelMatrix) * transformed), normalize(mat3(uKeyBase) * vec3(0., 1., 0.)));\n#include <project_vertex>');
      sh.fragmentShader = EYE_GLSL + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = paintedEye();')
        .replace('#include <opaque_fragment>', `{ vec2 n = normal.xy; float glint = 1.5 * (1. - smoothstep(.060, .088, length(n - vec2(-.21, .21)))) + .4 * (1. - smoothstep(.03, .07, length(n - vec2(.22, -.18)))); outgoingLight += vec3(glint) * uIrisLit + diffuseColor.rgb * uIrisGlow * (1. - smoothstep(.92, 1.06, acos(clamp(normalize(vEye).z, -1., 1.)) / uIrisSize)); }
      #include <opaque_fragment>`);
    }
    m.userData.wave?.(sh);
  }; m.customProgramCacheKey = () => (iris ? 'keyedEye' : m.userData.wave ? 'keyedHair' : 'keyed'); return m;
}
// hair: a sheen across the strands; what hangs beyond the skull waves in the wind (blow), the further out the more
function hairMaterial(p, wind) {
  const m = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.55, vertexColors: true, side: THREE.DoubleSide }); m.userData.noToon = true; m.userData.wave = (sh) => {
    Object.assign(sh.uniforms, wind);
    sh.vertexShader = 'uniform vec3 uBlow;\n' + sh.vertexShader.replace('#include <project_vertex>', `{ vec3 h = position * uBlow.z; float far = max(length(h - vec3(0., .25, -.1)) - 1.15, 0.), a = uBlow.y * 5. - far * 2.6 + h.z * 1.5;
      transformed += uBlow.x * min(far, 1.8) * vec3(.10 * sin(a) + .04 * sin(a * 2.3 + h.y * 4.), .13 * sin(a * .83 + 1.) + .04 * sin(a * 2.9 + h.x * 5.), .09 * cos(a * 1.1)) / uBlow.z; }
      #include <project_vertex>`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');   // a strand is lit as part of the whole mane, whichever side it shows
  };
  return m;
}
// wool: the stitches run round the head and up to the crown
function yarn(geo) {
  if (geo.attributes.yarn) return; const a = geo.attributes.position, y = new Float32Array(a.count * 2), k = a.normalized ? 2.6 : 1;
  for (let i = 0; i < a.count; i++) { const X = a.getX(i) * k, Y = a.getY(i) * k, Z = a.getZ(i) * k; y[i * 2] = Math.atan2(X, Z); y[i * 2 + 1] = Math.atan2(Y - 0.2, Math.hypot(X, Z)) * (Y > 0.2 ? 1 : 0) + (Y > 0.2 ? 0 : Y - 0.2); }
  geo.setAttribute('yarn', new THREE.BufferAttribute(y, 2));
}

export function headModelPrefab(P, { glassMaterial } = {}) {
  return {
    label: 'Modelled head (replaces an avatar’s)', category: 'Characters',
    params: { on: P.entity('', 'avatar'), model: P.model(''), position: P.vec3([0, 0.095, 0]), turn: P.num(0, -360, 360, 1), size: P.num(0.105, 0.01, 5, 0.001),
      finish: P.select('glass', ['glass', 'chrome', 'matte', 'skin']), color: P.color('#7fc4c9'), spiritColor: P.color('#3f9cff'), gloss: P.num(0.84, 0, 1, 0.01),
      soft: P.num(1, 0, 2, 0.05), knit: P.num(1, 0, 2, 0.05), knitColor: P.color('#e2b423'), stitches: P.num(11, 2, 40, 1), mimic: P.bool(false), jaw: P.num(1, 0, 1.5, 0.05),
      paint: P.image(''), pores: P.num(0, 0, 2, 0.05), keyColor: P.color('#ffe2c4'), shadeColor: P.color('#5c5a66'), iris: P.color(''), irisSize: P.num(25, 8, 60, 1), glint: P.num(1, 0, 2, 0.05), pupil: P.num(1, 0.2, 1.8, 0.05), white: P.num(1, 0.2, 1.4, 0.05), neck: P.num(0, 0, 1, 0.05), chin: P.num(0, 0, 1.5, 0.05) },
    // on: the avatar that wears it (it follows its head bone; hide the avatar's own with its look: "Face=hide, Eye=hide, HairBack=hide") · empty: it stands at position (m, in the scene)
    // position: the skull's middle from that bone (m; +z = towards the face) · turn: degrees, if the model looks the other way · size: metres per unit of the model
    // finish / color: the skin (glass: the same gel as the avatar's finish, and it lights up with the avatar's spirit · skin: living skin, soft = how much light seeps through it) · gloss: how shiny the eye, the teeth and the tongue are
    // fill (prop): a soft light only this face gets, from the front (skin finish; 0 = none): a dark cabin's close-up, without another lamp in the scene
    // knit, knitColor, stitches: the wool of a `knit` mesh (relief, colour, rows per skull radius) · mimic: the avatar's expressions (aa, shout, angry, blink …) move this face · jaw: how far mimic opens the mouth
    // paint (skin finish): a picture with transparency wrapped round the skull: across = the angle from the face's middle (a, −1…1 → 0.5 ± 0.5·(1 − (1 − |a|)²)), up = from −1.75 to 1.35 skull radii · pores: relief and blotches of the skin (0 = smooth)
    // iris (skin finish): the eyes are painted with this colour (fibres, dark rim, a lid's shadow, reflections) instead of the model's own · irisSize: degrees from its middle to its rim · glint: how bright the reflections are · pupil: × its size (small = a piercing, pale look) · white: × how bright the white of the eye is
    // neck (skin finish): how much the neck stays with the avatar's body when the head turns (0 = it turns with the head, 1 = it follows the neck bone) · chin (skin finish): keeps the chin out of that: raise it if the chin stretches when the head tips up (about 1)
    // keyShade (prop): the key light casts the face's own shadow — nose, brow, cheekbones — and its edge is hard (0 = soft and without it, 1 = a lamp close by) · keySoft (prop): how blurred that shadow's edge is · shadeColor: what is left in the dark (keyShade 1) · keyGain (prop): × the key light
    // key (prop): how much of the scene's light on this skin is replaced by a key light of its own (0–1), keyColor; keyTurn / keyLift (props): where it comes from (turns; + = the face's left, + = above)
    props: { lookX: 0, lookY: 0, open: 0, smile: 0, tongue: 0, wag: 0, grit: 0, angry: 0, brows: 0, wide: 0, blink: 0, pop: 0, smirk: 0, scream: 0, squash: 0, cocky: 0, worry: 0, laugh: 0, frown: 0, oo: 0, pinch: 0, irisGlow: 0, grow: 1, x: 0, y: 0, z: 0, crease: 1, fill: 0, key: 0, keyTurn: 0.12, keyLift: 0.08, keyShade: 0, keySoft: 1, keyGain: 1, nod: 0, yaw: 0, tilt: 0, blow: 0, blowT: 0 },
    // blow / blowT: a `hair` mesh waves in the wind: how strongly (1 = a fall) and its clock (seconds; bind it to t)
    // scream: the face turns into a mouth and two globes · squash: one side of it is folded over by a push · pinch: the irises shrink with fear (0–1) · irisGlow: light of the irises' own, even in shadow (0–2) · grow: × its size · x / y / z: moves it (m; worn: in the head's own frame, + = its left / up / forwards)
    // lookX/Y: where the eyes look (turns) · grit: bared teeth · brows: raised · wide: eyes wide open · pop: the eyes bulge out of their sockets (a cartoon scream) · smirk: a smile on one side · cocky: heavy lids, one brow up · worry: brows of someone afraid or sad · laugh / frown: an open mouth, happy or upset · oo: rounded lips · crease: how deep the skin folds with the expression (0 = never) · nod / yaw / tilt: turn the head (turns) · the rest: blend shapes (0 = as modelled; may be negative)
    create({ scene, entities, model, id, texture }, p) {
      const root = new THREE.Group(), face = new THREE.Group(); root.name = id; root.add(face); scene.add(root);
      const src = p.model && model?.(p.model)?.scene, parts = [], eyes = [], R = Math.PI / 180, muscle = muscles(), fill = { value: 0 }, live = { uKey: { value: 0 }, uKeyDir: { value: new THREE.Vector3(0, 0, 1) }, uCrease: { value: new THREE.Vector4() }, uUnit: { value: 1 }, uKeyBase: { value: face.matrixWorld }, uNeck: { value: new THREE.Matrix3() }, uNeckAt: { value: new THREE.Vector3(...p.position).multiplyScalar(-1 / p.size) } }, keyColor = { value: new THREE.Color(p.keyColor) }; let spirit = null, body = null, glow = null;
      live.uChin = { value: p.chin || 0 }; live.uShadeColor = { value: new THREE.Color(p.shadeColor) }; const shade = p.finish === 'skin' ? keyShade(face, live) : null;
      const irisSize = { value: p.irisSize * R }, irisGlow = { value: 0 };
      const wind = { uBlow: { value: new THREE.Vector3(0, 0, 1) } };
      if (src) {
        face.add(src);
        const skin = p.finish === 'glass' && glassMaterial ? glassMaterial(p.color, p.spiritColor, 2.6 * p.size) : p.finish === 'skin' ? skinMaterial(p, fill, live, p.paint ? texture?.(p.paint) || null : null, keyColor) : new THREE.MeshStandardMaterial({ color: p.color, metalness: p.finish === 'chrome' ? 1 : 0, roughness: p.finish === 'chrome' ? 0.12 : 0.8 });
        const lit = (m) => (p.finish === 'skin' ? keyed(m, live, keyColor) : m), paint = lit(new THREE.MeshStandardMaterial({ roughness: 1 - p.gloss })); paint.userData.noToon = true; skin.vertexColors = paint.vertexColors = true; spirit = skin.userData.spirit;
        const ball = p.finish === 'skin' && p.iris ? keyed(paint.clone(), live, keyColor, { uIris: { value: new THREE.Color(p.iris) }, uIrisSize: irisSize, uIrisLit: { value: p.glint }, uPupil: { value: p.pupil }, uWhite: { value: p.white }, uIrisGlow: irisGlow }) : lit(paint.clone()); ball.userData = { noToon: true }; glow = ball;
        let flat = null; const matte = () => { if (!flat) { flat = lit(paint.clone()); flat.roughness = 0.85; flat.userData.noToon = true; } return flat; };
        let wool = null; const knit = (o) => { if (!wool) { wool = new THREE.MeshStandardMaterial({ color: p.knitColor, roughness: 1, vertexColors: true }); wool.userData.noToon = true; if (p.knit > 0) knitted(wool, p.knit, p.stitches); } yarn(o.geometry); return wool; };
        src.traverse((o) => { if (!o.isMesh) return; if (o.name === 'skin') live.uUnit.value = o.scale.x; if (o.name === 'hair') wind.uBlow.value.z = o.scale.x; o.material = o.name === 'skin' ? skin : o.name === 'hair' ? keyed(hairMaterial(p, wind), live, keyColor) : o.name === 'knit' ? knit(o) : o.name === 'matte' ? matte() : /^eye/.test(o.name) ? ball : paint; o.castShadow = o.name === 'skin' || o.name === 'hair' || o.name === 'knit'; o.receiveShadow = o.name === 'skin' && p.finish === 'skin'; o.frustumCulled = false; if (/^eye/.test(o.name)) eyes.push(o);
          if (o.name === 'skin' && p.finish === 'skin' && p.neck > 0) { o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); o.customDepthMaterial.onBeforeCompile = (sh) => heldNeck(sh, live); o.customDepthMaterial.customProgramCacheKey = () => 'neckDepth'; } if (shade && (o.name === 'skin' || o.name === 'hair' || o.name === 'knit')) { shade.add(o); if (o.name === 'skin') o.onBeforeRender = (g) => shade.draw(g); } if (o.morphTargetDictionary) parts.push(o); });
      }
      face.rotation.order = 'YXZ'; face.rotation.y = p.turn * R; face.scale.setScalar(p.size); if (p.on) face.position.set(...p.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.turn * R); else root.position.set(...p.position);
      // a blend shape that carries a whole eye along moves its pivot instead, or the eye could not turn (and its iris is painted from the pivot)
      for (const e of eyes) { e.userData.p0 = e.position.clone(); e.userData.carry = {}; const M = e.geometry.morphAttributes.position || [];
        for (const [k, i] of Object.entries(e.morphTargetDictionary || {})) { const a = M[i], v = new THREE.Vector3(), w = new THREE.Vector3(); if (!a) continue; for (let n = 0; n < a.count; n++) v.add(w.fromBufferAttribute(a, n)); v.multiplyScalar(e.scale.x / a.count); if (v.length() > 0.01) e.userData.carry[k] = v; } }
      const home = face.position.clone(), off = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      const q = new THREE.Quaternion(), nq = new THREE.Quaternion(), fq = new THREE.Quaternion(), rest = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.turn * R), nm = new THREE.Matrix4(), s = new THREE.Vector3(), T = Math.PI * 2; let beat = null, owed = 0;
      return { object: root, reset() { muscle.reset(); }, dispose() { shade?.dispose(); }, update(props, dt) {
        const who = p.on ? entities.get(p.on) : null, bone = who?.inst?.part?.('head'); root.visible = (!!bone || !p.on) && !!src && (props.visible ?? 1) > 0.5; if (!root.visible) { muscle.reset(); beat = null; return; }
        if (bone) {
          for (let o = bone; o && !body; o = o.parent) if (o.userData.spirit) body = o.userData.spirit;
          for (let o = bone; o; o = o.parent) if (!o.visible) { root.visible = false; muscle.reset(); beat = null; return; }   // the avatar is away: so is its head
          bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(root.position, q, s); root.quaternion.copy(q); root.scale.copy(s);
        }
        if (who && bone) who.inst.faceless = true;
        if (glow) { const k = Math.max(0, who?.props.eyeGlow || 0); glow.emissive.set(who?.params?.eyeGlowColor || '#ffffff').multiplyScalar(k); }
        face.rotation.set(-(props.nod || 0) * T, p.turn * R + (props.yaw || 0) * T, (props.tilt || 0) * T);
        if (p.neck > 0 && bone?.parent) { bone.parent.getWorldQuaternion(nq); fq.copy(q).multiply(face.quaternion).invert().multiply(nq).multiply(rest); live.uNeck.value.setFromMatrix4(nm.makeRotationFromQuaternion(nq.identity().slerp(fq, p.neck))); }
        const glance = p.mimic ? who?.inst?.glance : null;   // its avatar's own glances (life)
        for (const e of eyes) { e.rotation.set(-(props.lookY + (glance?.y || 0)) * T, (props.lookX + (glance?.x || 0)) * T, 0); if (e.userData.r0 === undefined) e.userData.r0 = e.scale.x; e.scale.setScalar(e.userData.r0 * (1 + 0.5 * (muscle.last('pop') || 0))); }
        face.position.copy(home); if (props.x || props.y || props.z) face.position.add(off.set(props.x || 0, props.y || 0, props.z || 0).applyAxisAngle(up, p.turn * R));
        face.scale.setScalar(p.size * (props.grow ?? 1));
        irisSize.value = p.irisSize * R * (1 - 0.7 * Math.max(0, Math.min(1, props.pinch || 0)));
        irisGlow.value = Math.max(0, props.irisGlow || 0);
        wind.uBlow.value.x = props.blow || 0; wind.uBlow.value.y = props.blowT || 0;
        fill.value = Math.max(0, props.fill || 0);
        if (spirit && body) { spirit.uSpirit.value = body.uSpirit.value; spirit.uSpiritT.value = body.uSpiritT.value; }
        { const n = who?.inst?.beat; owed += dt || 0; if (n !== undefined && n === beat) return; beat = n; dt = owed; owed = 0; }   // on twos: the face waits for its avatar's next drawing
        const own = p.mimic && who ? mimic({ ...who.props, blink: Math.max(who.props.blink || 0, who.inst.lids || 0) }, p.jaw) : null, at = {};
        const posed = who?.props.posed > 0.5; for (const k of SHAPES) at[k] = p.mimic ? muscle[posed ? 'put' : 'ease'](k, (props[k] || 0) + (own?.[k] || 0) + (posed ? 0 : who?.inst?.mood?.[k] || 0), dt) : props[k] || 0;
        const c01 = (v) => Math.max(0, Math.min(1, v || 0)), cr = Math.max(0, props.crease ?? 1); live.uCrease.value.set(c01(at.angry), c01(at.brows), c01(Math.max(at.smile, at.grit, 0.7 * (at.smirk || 0))), c01(at.grit)).multiplyScalar(cr);
        live.uKey.value = c01(props.key); keyColor.value.set(p.keyColor).multiplyScalar(Math.max(0, props.keyGain ?? 1)); { const u = (props.keyTurn || 0) * T, v = (props.keyLift || 0) * T; live.uKeyDir.value.set(Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)); if (shade) { live.uShade.value.set(c01(props.keyShade), 0.006 * Math.max(0.05, props.keySoft ?? 1), 0); shade.dirty = true; } }
        for (const o of parts) for (const [k, i] of Object.entries(o.morphTargetDictionary)) o.morphTargetInfluences[i] = o.userData.carry?.[k] ? 0 : at[k] || 0;
        for (const e of eyes) { e.position.copy(e.userData.p0); for (const k in e.userData.carry) e.position.addScaledVector(e.userData.carry[k], at[k] || 0); }
      } };
    },
  };
}
