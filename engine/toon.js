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
// toonSteps 1 = two tones (light / shadow) split at half light — the usual modern look.
// The bands follow how lit each pixel is (sun, lamps, shadows, all of it), and keep the light's tint (a fire still
// paints things orange) but not its gradient. Metals (metalness ≥ 0.8: chrome) keep their reflections; unlit and
// custom shaders (sky, particles, fire, screens) are left as they are. Every lit material is patched once, like the
// world bend; a piece pays only while its look has toon > 0.

import * as THREE from 'three';

const CHUNK = /* glsl */`
if (uToon > 0.0 && metalnessFactor < 0.8) {
  vec3 alb = max(diffuseColor.rgb, vec3(0.02));
  vec3 lit = max(outgoingLight - totalEmissiveRadiance, vec3(0.0));
  vec3 lc = lit / alb;                                         // the light reaching this pixel, per channel
  float k = dot(lc, vec3(0.299, 0.587, 0.114));                // … how strong
  vec3 hue = min(lc / max(k, 1e-3), vec3(2.0));                // … and its tint
  float s = k * uToonSteps, f = fract(s);
  float band = clamp((floor(s) + smoothstep(0.5 - uToonSoft, 0.5 + uToonSoft, f)) / uToonSteps, 0.0, 1.0);
  vec3 shade = diffuseColor.rgb * uToonShadow * uToonShadeColor;          // the shadow: its own hue, not just darker
  vec3 light = diffuseColor.rgb * mix(vec3(1.0), hue, 0.55);
  vec3 cel = mix(shade, light, band);
  cel *= mix(1.0, clamp(0.78 + 0.3 * k, 0.65, 1.25), uToonGrad);         // a little of the real gradient inside each band
  vec3 V = normalize(vViewPosition);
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
      uToonRim: { value: 0 }, uToonSpec: { value: 0 }, uToonShadeColor: { value: new THREE.Color(1, 1, 1) }, uToonRimColor: { value: new THREE.Color(1, 1, 1) } };
    this.done = new WeakSet();
  }

  patch(m) {
    if (!m || this.done.has(m) || m.userData.noToon || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return;   // noToon: a material with its own look (glass)
    this.done.add(m);
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey(), u = this.u, noRim = !!m.userData.noRim;   // noRim: no rim light (leaves: every one is an edge)
    m.onBeforeCompile = function (sh, r) {
      prev?.call(this, sh, r);
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform float uToon, uToonSteps, uToonShadow, uToonSoft, uToonGrad, uToonRim, uToonSpec; uniform vec3 uToonShadeColor, uToonRimColor;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', noRim ? CHUNK.replace('* uToonRim *', '* 0.0 *') : CHUNK);
    };
    m.customProgramCacheKey = () => prevKey + (noRim ? '|toon|norim' : '|toon');
    m.needsUpdate = true;
  }

  patchAll() {
    this.scene.traverse((o) => {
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
    this.u.uToonShadeColor.value.set(p.toonShadeColor || '#ffffff'); this.u.uToonRimColor.value.set(p.toonRimColor || '#ffffff');
  }
}
