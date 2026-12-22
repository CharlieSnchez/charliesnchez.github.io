// Ludo — clouds: painted on the sky's dome, and lying on the ground as a sea of mist.
import * as THREE from 'three';

export const CLOUD_NOISE = `
float clHash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float clNoise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(clHash(i), clHash(i + vec2(1, 0)), u.x), mix(clHash(i + vec2(0, 1)), clHash(i + vec2(1, 1)), u.x), u.y); }
float clFbm(vec2 p, int n){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 5; i++) { if (i >= n) break; s += a * clNoise(p); p = m * p + 7.3; a *= .5; } return s; }`;

/** `mist`: soft layers lying over a terrain; hills stand out of it like islands, with no hard line where they meet. */
export function mistPrefab(P) {
  return {
    label: 'Mist (a sea of clouds lying over a terrain)', category: 'Environment',
    params: { ground: P.entity('', 'terrain'), position: P.vec3([0, 0, 0]), size: P.vec3([1600, 0, 2000]), low: P.num(4, -500, 1000, 0.5), high: P.num(26, -500, 1000, 0.5), layers: P.num(4, 1, 8, 1),
      soft: P.num(14, 0.1, 200, 0.5), feature: P.num(90, 2, 2000, 1), cover: P.num(0.7, 0, 1, 0.01), color: P.color('#ffffff'), shade: P.color('#a8a5a3'), speed: P.num(4, -100, 100, 0.1), seed: P.num(1, 0, 999, 1) },
    // position / size: its middle and extent (m) · low / high: height of the lowest and highest layer (world y) · soft: how gently it closes on the ground (m)
    // feature: size of the billows · cover: how much of it is cloud (1 = closed) · color / shade: their tops and hollows · speed: wind (m/s)
    // opacity · light: brightness
    props: { opacity: 1, light: 1 },
    create({ scene, entities }, p) {
      const [W, , L] = p.size, N = Math.max(1, p.layers | 0), nx = 48, nz = 72, g = new THREE.Group(), layers = [];
      const col = new THREE.Color(p.color), shade = new THREE.Color(p.shade), time = { value: 0 }, op = { value: 1 }, li = { value: 1 };
      for (let i = 0; i < N; i++) {
        const f = N > 1 ? i / (N - 1) : 0.5, y = p.low + (p.high - p.low) * f, geo = new THREE.PlaneGeometry(W, L, nx, nz).rotateX(-Math.PI / 2); geo.setAttribute('deep', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
        const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
          uniforms: { time, op, li, col: { value: col }, shade: { value: shade }, k: { value: new THREE.Vector4(1 / p.feature, p.cover - 0.32 * f, i * 17.7 + p.seed * 3.1, f) }, half_: { value: new THREE.Vector2(W / 2, L / 2) } },
          vertexShader: `attribute float deep; varying float vD; varying vec2 vP, vL; void main(){ vD = deep; vL = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
          fragmentShader: `uniform float time, op, li; uniform vec3 col, shade; uniform vec4 k; uniform vec2 half_; varying float vD; varying vec2 vP, vL; ${CLOUD_NOISE}
void main(){ vec2 q = vP * k.x + vec2(time * k.x, k.z); float n = clFbm(q + .6 * clNoise(q * .7 - time * k.x * .4), 4); float d = smoothstep(.62 - .62 * k.y, 1.02 - .62 * k.y, n + .12);
  vec2 e = 1. - smoothstep(vec2(.6), vec2(1.), abs(vL) / half_); float a = d * smoothstep(0., 1., vD) * e.x * e.y * op * .62; if (a < .004) discard;
  gl_FragColor = vec4(mix(shade, col, clamp(.35 + .5 * k.w + .9 * (n - .4), 0., 1.)) * li, a); }` });
        const m = new THREE.Mesh(geo, mat); m.position.set(p.position[0], y, p.position[2]); m.renderOrder = 1 + i * 0.01; m.frustumCulled = false; g.add(m); layers.push(m);
      }
      scene.add(g); let known = null;
      const settle = () => {   // how far each point is above the ground
        const t = entities.get(p.ground)?.inst; if (t === known) return; known = t; const at = t?.groundAt || t?.heightAt;
        for (const m of layers) { const o = m.geometry.attributes.position, d = m.geometry.attributes.deep; for (let i = 0; i < o.count; i++) { const h = at ? at(o.getX(i) + m.position.x, o.getZ(i) + m.position.z) : NaN; d.setX(i, Number.isFinite(h) ? Math.max(0, (m.position.y - h) / p.soft) : 1); } d.needsUpdate = true; }
      };
      return { object: g, update(props, dt = 0) { settle(); if (dt > 0 && dt < 0.5) time.value += dt * p.speed; op.value = Math.max(0, props.opacity); li.value = Math.max(0, props.light); }, anchor: () => g.position.clone() };
    },
  };
}
