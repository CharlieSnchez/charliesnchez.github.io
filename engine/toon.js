// Ludo — Cel shading: the light on every lit surface is cut into flat bands, like an anime cel.
//
// Driven by the visible look's params (look entity):
//   toon        0..1 how much of the cel look (0 = the usual smooth light; a binding can fade it in and out)
//   toonSteps   how many bands of light (2 = light / shadow, 3 = light / mid / shadow …)
//   toonShadow  how dark the darkest band is (0..1 of the colour: anime shadows are rarely black)
//   toonSoft    the softness of the band edges (0 = hard, 0.5 = gentle)
//   toonShadeColor  the shadow's hue (× the colour): modern anime shadows shift cool (violet, blue) instead of going grey
//   toonGradient    0..1 how much of the real light gradient stays inside each band (0 = flat cels, 0.5 = soft modern CG)
//   toonRim, toonRimColor  a crisp rim of light round every shape (back light), strongest on the lit side
//   toonSpecular    highlights cut as hard shapes (car paint, hair, eyes)
//   gloss         car paint (material.userData.paint) mirrors the place: sky above, the street's walls sliding by, the
//                 ground below, stronger at grazing angles. glossSky / glossHorizon / glossGround: what it mirrors ·
//                 glossWalls: how high the walls on both sides reach (0 = open road, 1 = 45 degrees, 2 = a narrow alley)
//   wear, relief  surfaces (material.userData.wear: buildings, streets) get stains, rain streaks and grit · bumps in the light
//   sheen         worn asphalt and other floors catch the sky at grazing angles, in patches (needs wear)
//   dapple        the sun arrives broken up, as through leaves and cables (surfaces only) · dappleSize: metres per patch
// toonSteps 1 = two tones (light / shadow) split at half light — the usual modern look.
// The bands follow how lit each pixel is (sun, lamps, shadows, all of it), and keep the light's tint (a fire still
// paints things orange) but not its gradient. Metals (metalness ≥ 0.8: chrome) keep their reflections; unlit and
// custom shaders (sky, particles, fire, screens) are left as they are. Every lit material is patched once, like the
// world bend; a piece pays only while its look has toon > 0.

import * as THREE from 'three';

// where each pixel is in the world, before the world bend: marks stay glued to the walls
const PLACE = /* glsl */`{ vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  vToonW = (modelMatrix * wp).xyz; vToonY = position.y; }
#include <project_vertex>`;
const NOISE = /* glsl */`varying vec3 vToonW; varying float vToonY;
float tHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.0); }
float tNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1, 0)), f.x), mix(tHash(i + vec2(0, 1)), tHash(i + vec2(1, 1)), f.x), f.y); }
`;
// before the bands: the sun broken up, and the grain of the surface catching the light
const SURFACE_LIGHT = /* glsl */`
  vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  bool wall = abs(wN.y) < 0.6;
  vec2 sp2 = wall ? vec2(abs(wN.x) > abs(wN.z) ? vToonW.z : vToonW.x, vToonW.y) : vToonW.xz;
  float near = 1.0 - smoothstep(0.25, 0.9, length(fwidth(sp2)) * 14.0);   // the fine grain fades before it would shimmer
  if (uDapple > 0.0) {
    vec3 sx = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir)), sy = cross(uSunDir, sx);
    vec2 q = vec2(dot(vToonW, sx), dot(vToonW, sy)) / uDappleSize;
    float leaf = tNoise(q) * 0.55 + tNoise(q * 2.3 + 7.0) * 0.3 + tNoise(q * 5.1 + 3.0) * 0.15;
    k *= mix(1.0, mix(0.2, 1.15, smoothstep(0.46, 0.54, leaf)), uDapple);
  }
`;
// after the bands: stains, rain streaks, grit, and the sky on a worn floor
const SURFACE_COLOR = /* glsl */`
  if (uRelief > 0.0 && near > 0.0) cel *= 1.0 + uRelief * near * (0.3 + 0.7 * band) * (tNoise(sp2 * 14.0) - tNoise(sp2 * 14.0 + vec2(0.35, -0.5))) * 0.55;   // after the bands: before them it would speckle
  if (uWear > 0.0) {
    float st = tNoise(sp2 * 0.55) * 0.6 + tNoise(sp2 * 2.1 + 5.0) * 0.4;
    float w = 1.0 - 0.34 * smoothstep(0.4, 0.8, st);
    if (wall) w *= 1.0 - 0.34 * smoothstep(0.55, 0.85, tNoise(vec2(sp2.x * 4.5, sp2.y * 0.3)));
    else w *= 1.0 - 0.2 * smoothstep(0.35, 0.75, tNoise(vec2(sp2.x * 1.7, sp2.y * 0.035)));   // years of tyres, along the road (z)
    w *= 1.0 + 0.22 * near * (tNoise(sp2 * 23.0) - 0.5);
    cel *= mix(vec3(1.0), w * vec3(1.06, 1.05, 1.02), uWear);
    if (!wall) { float g = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0); cel += uGlossHorizon * uSheen * g * (0.25 + 0.75 * st) * (0.3 + 0.7 * band); }
  }
`;
const PAINT = /* glsl */`
  if (uGloss > 0.0) {
    vec3 pN = normalize((vec4(normal, 0.0) * viewMatrix).xyz), pV = normalize((vec4(V, 0.0) * viewMatrix).xyz), R;
    float h = vToonY > 0.22 ? clamp((vToonY - 0.62) / 0.34, -1.0, 1.0) : 0.0;      // the panels are flat: bend what they mirror as if pressed steel, up above the waistline and down below it
    if (abs(pN.y) < 0.75) pN = normalize(pN + vec3(0.0, 0.5 * h * abs(h) + 0.12 * h, 0.0));
    R = reflect(-pV, pN);
    float side = max(abs(R.x), 0.06), el = R.y / side;
    vec3 sky = mix(uGlossHorizon, uGlossSky, smoothstep(0.02, 0.75, R.y));
    vec3 walls = uGlossGround * (0.35 + 2.2 * tNoise(vec2((vToonW.z + R.z / side * 3.0) * 0.45, el * 2.5)));   // the houses, sliding along the body
    float open = uGlossWalls > 0.0 ? smoothstep(uGlossWalls * 0.8, uGlossWalls * 1.15, el) : 1.0;
    vec3 mir = mix(walls, sky, open);
    mir = mix(uGlossGround * 0.7, mir, smoothstep(-0.06, 0.05, R.y));
    float f = pow(1.0 - clamp(dot(pN, pV), 0.0, 1.0), 3.0);
    cel *= mix(1.0, 0.62 + 0.42 * smoothstep(-0.5, 0.9, pN.y), min(uGloss, 1.0));    // the body turns away from the sky: darker flanks
    cel = mix(cel, mir * (0.45 + 0.55 * band), clamp(uGloss * (0.42 + 0.55 * f), 0.0, 0.95));
  }
`;

const CHUNK = /* glsl */`
if (uToon > 0.0 && metalnessFactor < 0.8) {
  vec3 alb = max(diffuseColor.rgb, vec3(0.02));
  vec3 lit = max(outgoingLight - totalEmissiveRadiance, vec3(0.0));
  vec3 lc = lit / alb;                                         // the light reaching this pixel, per channel
  float k = dot(lc, vec3(0.299, 0.587, 0.114));                // … how strong
  vec3 hue = min(lc / max(k, 1e-3), vec3(2.0));                // … and its tint
  //SURFACE_LIGHT
  float s = k * uToonSteps, f = fract(s);
  float band = clamp((floor(s) + smoothstep(0.5 - uToonSoft, 0.5 + uToonSoft, f)) / uToonSteps, 0.0, 1.0);
  vec3 shade = diffuseColor.rgb * uToonShadow * uToonShadeColor;          // the shadow: its own hue, not just darker
  vec3 light = diffuseColor.rgb * mix(vec3(1.0), hue, 0.55);
  vec3 cel = mix(shade, light, band);
  cel *= mix(1.0, clamp(0.78 + 0.3 * k, 0.65, 1.25), uToonGrad);         // a little of the real gradient inside each band
  //SURFACE_COLOR
  vec3 V = normalize(vViewPosition);
  //PAINT
  float fres = 1.0 - clamp(dot(normal, V), 0.0, 1.0);
  cel += uToonRimColor * uToonRim * smoothstep(0.62, 0.7, fres) * (0.35 + 0.65 * band);   // a crisp rim of light round the shape
  float sp = dot(totalSpecular, vec3(0.299, 0.587, 0.114));
  cel += vec3(smoothstep(0.32, 0.38, sp)) * uToonSpec;                    // highlights cut as shapes
  outgoingLight = mix(outgoingLight, cel + totalEmissiveRadiance, uToon);
}
#include <opaque_fragment>`;

export class ToonShade {
  constructor(scene) {
    this.scene = scene; this.n = 0; this.active = false;
    this.u = { uToon: { value: 0 }, uToonSteps: { value: 2 }, uToonShadow: { value: 0.45 }, uToonSoft: { value: 0.04 }, uToonGrad: { value: 0 },
      uToonRim: { value: 0 }, uToonSpec: { value: 0 }, uToonShadeColor: { value: new THREE.Color(1, 1, 1) }, uToonRimColor: { value: new THREE.Color(1, 1, 1) },
      uGloss: { value: 0 }, uGlossWalls: { value: 0 }, uGlossSky: { value: new THREE.Color() }, uGlossHorizon: { value: new THREE.Color() }, uGlossGround: { value: new THREE.Color() },
      uWear: { value: 0 }, uRelief: { value: 0 }, uSheen: { value: 0 }, uDapple: { value: 0 }, uDappleSize: { value: 2 }, uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.5) } };
    this.sun = null;
    this.done = new WeakSet();
  }

  patch(m) {
    if (!m || this.done.has(m) || m.userData.noToon || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return;   // noToon: a material with its own look (glass)
    this.done.add(m);
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey(), u = this.u, noRim = !!m.userData.noRim, wear = !!m.userData.wear, paint = !!m.userData.paint;   // noRim: no rim light (leaves: every one is an edge)
    m.onBeforeCompile = function (sh, r) {
      prev?.call(this, sh, r);
      Object.assign(sh.uniforms, u);
      let chunk = noRim ? CHUNK.replace('* uToonRim *', '* 0.0 *') : CHUNK;
      chunk = chunk.replace('//SURFACE_LIGHT', wear ? SURFACE_LIGHT : '').replace('//SURFACE_COLOR', wear ? SURFACE_COLOR : '').replace('//PAINT', paint ? PAINT : '');
      if (wear || paint) sh.vertexShader = 'varying vec3 vToonW; varying float vToonY;\n' + sh.vertexShader.replace('#include <project_vertex>', PLACE);
      sh.fragmentShader = (wear || paint ? 'uniform float uGloss, uGlossWalls, uWear, uRelief, uSheen, uDapple, uDappleSize; uniform vec3 uGlossSky, uGlossHorizon, uGlossGround, uSunDir;\n' + NOISE : '') + 'uniform float uToon, uToonSteps, uToonShadow, uToonSoft, uToonGrad, uToonRim, uToonSpec; uniform vec3 uToonShadeColor, uToonRimColor;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', chunk);
    };
    m.customProgramCacheKey = () => prevKey + (noRim ? '|toon|norim' : '|toon') + (wear ? '|wear' : '') + (paint ? '|paint' : '');
    m.needsUpdate = true;
  }

  patchAll() {
    this.sun = null;
    this.scene.traverse((o) => {
      if (o.isDirectionalLight && o.castShadow) this.sun = o;
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) this.patch(m);
    });
  }

  /** Each frame, before rendering: look = the visible look entity ({ p, props }) or null. */
  update(look) {
    const p = look?.p, k = Math.max(0, Math.min(1, (p?.toon || 0) * (look?.props?.toon ?? 1)));
    this.u.uToon.value = k;
    if (!(k > 0)) return;
    if (!this.active || ++this.n % 30 === 0) { this.patchAll(); this.active = true; }   // entities built later (rebuilds, the Studio)
    this.u.uToonSteps.value = Math.max(1, Math.round(p.toonSteps || 2));
    this.u.uToonShadow.value = (p.toonShadow ?? 0.45) * Math.max(0, look.props?.shadow ?? 1);   // props.shadow: × the shadow band (a dim cabin)
    this.u.uToonSoft.value = Math.max(0.001, Math.min(0.5, p.toonSoft ?? 0.04));
    this.u.uToonGrad.value = p.toonGradient || 0; this.u.uToonRim.value = p.toonRim || 0; this.u.uToonSpec.value = p.toonSpecular || 0;
    const u = this.u, q = look.props || {};
    u.uGloss.value = (p.gloss || 0) * Math.max(0, q.gloss ?? 1); u.uGlossWalls.value = p.glossWalls || 0;
    u.uGlossSky.value.set(p.glossSky || '#8fb4dc'); u.uGlossHorizon.value.set(p.glossHorizon || '#f2e6d0'); u.uGlossGround.value.set(p.glossGround || '#3a3c40');
    u.uWear.value = p.wear || 0; u.uRelief.value = p.relief || 0; u.uSheen.value = p.sheen || 0;
    u.uDapple.value = (p.dapple || 0) * Math.max(0, Math.min(1, q.dapple ?? 1)); u.uDappleSize.value = Math.max(0.1, p.dappleSize || 2);
    if (this.sun) u.uSunDir.value.subVectors(this.sun.position, this.sun.target.position).normalize();
    this.u.uToonShadeColor.value.set(p.toonShadeColor || '#ffffff'); this.u.uToonRimColor.value.set(p.toonRimColor || '#ffffff');
  }
}
