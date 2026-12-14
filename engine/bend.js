// Beast Runtime — World bend: the whole world curls, coils and twists ahead of the camera.
//
// Driven by frame.* bindings (all 0 = off, zero cost beyond one branch per vertex):
//   frame.bend     the world curves up (+) or falls away (−) with distance, like a road climbing into the sky / a planet.
//                  Rise = bend × d² / 100 metres, d = distance past bendStart (bend 0.3 → 30 m up at 100 m, 120 m at 200 m).
//   frame.twist    the world rolls around the view axis with distance (radians per 100 m): a corkscrew horizon.
//   frame.coil     roads snake left/right (metres of sway); frame.coilUp: up/down (both → a rollercoaster spiral).
//   frame.coilLen  the length of one snake (metres, default 120). The waves are fixed in the world, so you drive
//                  through them; they fade in past bendStart, so the car and what is near it stay true.
//   frame.bendStart  metres in front of the camera where the bending starts (default 12).
// Every lit / unlit mesh material is patched once (three's built-in materials, instanced ones included); custom
// shaders (sky, particles, fire) are left straight. A piece pays only if one of its bindings names these targets.

import * as THREE from 'three';

const CHUNK = /* glsl */`
#include <project_vertex>
if (uBendOn > 0.5) {
  vec4 bw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    bw = instanceMatrix * bw;
  #endif
  bw = modelMatrix * bw;
  float bd = max(-mvPosition.z - uBendB.z, 0.0);
  float bs = dot(bw.xz, uBendFwd);
  float ramp = smoothstep(0.0, uBendB.w * 0.5, bd);
  float ph = bs / uBendB.w * 6.2831853;
  mvPosition.x += uBendA.z * sin(ph) * ramp;
  mvPosition.y += uBendB.x * cos(ph) * ramp + uBendA.x * bd * bd * 0.01;
  float ba = uBendA.y * bd * 0.01;
  float bc = cos(ba), bsn = sin(ba);
  mvPosition.xy = mat2(bc, bsn, -bsn, bc) * mvPosition.xy;
  gl_Position = projectionMatrix * mvPosition;
}`;

export class WorldBend {
  constructor(scene) {
    this.scene = scene; this.enabled = false; this.n = 0;
    this.u = { uBendOn: { value: 0 }, uBendA: { value: new THREE.Vector4() }, uBendB: { value: new THREE.Vector4(0, 0, 12, 120) }, uBendFwd: { value: new THREE.Vector2(0, -1) } };
    this.done = new WeakSet();
    this._f = new THREE.Vector3();
  }

  /** Whether the piece uses it at all (its bindings name a bend target). */
  setDefs(bindings, frame) {
    this.enabled = (bindings || []).some((b) => /^frame\.(bend|twist|coil|coilUp)$/.test(b.target)) || !!(frame?.bend || frame?.twist || frame?.coil || frame?.coilUp);
    if (this.enabled) this.patchAll();
  }

  patch(m) {
    if (!m || this.done.has(m) || m.isShaderMaterial || m.isRawShaderMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isSpriteMaterial) return;
    this.done.add(m);
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey();
    const u = this.u;
    m.onBeforeCompile = function (sh, r) {
      prev?.call(this, sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'uniform float uBendOn; uniform vec4 uBendA, uBendB; uniform vec2 uBendFwd;\n' + sh.vertexShader.replace('#include <project_vertex>', CHUNK);
    };
    m.customProgramCacheKey = () => prevKey + '|bend';
    m.needsUpdate = true;
  }

  patchAll() {
    this.scene.traverse((o) => {
      if (!(o.isMesh || o.isInstancedMesh || o.isSkinnedMesh)) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) this.patch(m);
    });
  }

  /** Each frame, before rendering. */
  update(frame, camera) {
    if (!this.enabled) { this.u.uBendOn.value = 0; return; }
    if (++this.n % 30 === 0) this.patchAll();   // entities built later (rebuilds, the Studio)
    const on = !!(frame.bend || frame.twist || frame.coil || frame.coilUp);
    this.u.uBendOn.value = on ? 1 : 0;
    if (!on) return;
    this.u.uBendA.value.set(frame.bend || 0, frame.twist || 0, frame.coil || 0, 0);
    this.u.uBendB.value.set(frame.coilUp || 0, 0, frame.bendStart ?? 12, Math.max(1, frame.coilLen || 120));
    camera.getWorldDirection(this._f);
    const l = Math.hypot(this._f.x, this._f.z) || 1;
    this.u.uBendFwd.value.set(this._f.x / l, this._f.z / l);
  }
}
