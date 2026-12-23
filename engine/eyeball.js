// Ludo — "eyeMacro": one eye filling the screen (iris, pupil, lids, lashes, skin), drawn by a shader on a flat card. It faces +z.

import * as THREE from 'three';

const FRAG = `
uniform vec3 uSkin, uIris, uRim, uLash; uniform float uOpen, uPupil, uBurn, uFringe, uGlint; varying vec2 vP;
float h1(float x) { return fract(sin(x * 91.345) * 47453.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = i.x + i.y * 57.; return mix(mix(h1(a), h1(a + 1.), f.x), mix(h1(a + 57.), h1(a + 58.), f.x), f.y); }
vec3 eye(vec2 p) {   // the iris has radius 1, at the middle
  float up = uOpen * (1.12 - 0.13 * (p.x + 0.25) * (p.x + 0.25)), lo = -uOpen * (1.02 - 0.12 * (p.x - 0.2) * (p.x - 0.2));
  float r = length(p), a = atan(p.y, p.x) * 3.8197;   // a: 24 to a turn, so the fibres close
  float fib = 0.5 * n1(mod(a * 5., 120.)) + 0.3 * n1(mod(a * 11. + 7., 264.)) + 0.2 * n1(mod(a * 2., 48.) + r * 5.);
  vec3 iris = mix(uIris * 1.25, uIris * 0.7, smoothstep(0.35, 0.95, r)) * (0.55 + 0.9 * fib);
  iris = mix(iris, uRim, smoothstep(0.8, 0.98, r)); iris *= mix(0.25, 1., smoothstep(uPupil, uPupil + 0.12, r)); iris = mix(vec3(0.012), iris, smoothstep(uPupil - 0.02, uPupil + 0.02, r));
  vec3 c = mix(iris, vec3(0.86, 0.87, 0.88) - 0.09 * max(0., abs(p.x) - 1.2), smoothstep(0.97, 1.04, r));
  c *= 0.42 + 0.58 * smoothstep(0., 0.55, up - p.y); c *= 0.75 + 0.25 * smoothstep(0., 0.3, p.y - lo);   // the lids' shade
  c += 0.9 * smoothstep(0.17, 0.12, length(p - vec2(-0.34, 0.42)));                                       // the light it reflects
  vec3 skin = uSkin * (0.82 + 0.22 * n2(p * 26.) * n2(p * 9. + 3.) + 0.1 * p.x);
  skin *= 1. - 0.45 * exp(-pow((p.y - up - 0.5 + 0.04 * p.x) * 9., 2.)); skin *= 1. - 0.25 * exp(-max(0., lo - p.y) * 2.5);
  float du = p.y - up, dl = lo - p.y, ou = max(du, dl);
  c = mix(c, skin, smoothstep(-0.012, 0.012, ou)); c = mix(c, uLash, smoothstep(0.075, 0.045, abs(du + 0.0)) * step(abs(p.x), 3.2)); c = mix(c, uLash, 0.55 * smoothstep(0.035, 0.015, abs(dl)));
  float x = p.x - du * (0.35 * p.x), k = x * 7., id = floor(k), len = 0.35 + 0.45 * h1(id + 40.);           // lashes: thin hairs fanning out
  c = mix(c, uLash, step(0., du) * step(du, len) * smoothstep(0.3 * (1. - du / len), 0.1 * (1. - du / len), abs(fract(k) - 0.3 - 0.4 * h1(id))));
  x = p.x - dl * (0.4 * p.x); k = x * 5.; id = floor(k); len = 0.16 + 0.2 * h1(id + 9.);
  return mix(c, uLash, 0.7 * step(0., dl) * step(dl, len) * smoothstep(0.2 * (1. - dl / len), 0.06 * (1. - dl / len), abs(fract(k) - 0.3 - 0.4 * h1(id))));
}
void main() {
  float f = uFringe * (0.3 + uBurn); vec3 c = vec3(eye(vP * (1. + f)).r, eye(vP).g, eye(vP * (1. - f)).b);
  float r = length(vP); vec3 bow = 0.5 + 0.5 * cos(6.2832 * (r * 1.1 + vec3(0., 0.33, 0.67)));
  c = mix(c, 1. - (1. - min(c, 1.)) * (1. - min(c, 1.)), uBurn) * (1. + 1.1 * uBurn * uBurn) + uBurn * (0.12 + 0.35 * bow * smoothstep(0.7, 1.1, r) * exp(-max(0., r - 1.1) * 1.6));
  vec2 g = abs(vP - vec2(0.62, 0.05)); float gl = uGlint * (0.05 / (g.x * 1.6 + 0.05) * 0.03 / (g.y + 0.03) + 0.03 / (g.x + 0.03) * 0.05 / (g.y * 2.5 + 0.05) + 0.9 * exp(-dot(g, g) * 9.));   // a star of light on the iris
  if (gl > 0.) { c = 1. - (1. - min(c, 1.)) * (1. - min(vec3(0.45, 1., 0.98) * gl, 1.)); c += max(0., gl - 0.8); }
  gl_FragColor = vec4(c, 1.);
}`;

export function eyeMacroPrefab(P) {
  return {
    label: 'Eye close-up (one eye filling the screen)', category: 'Effects',
    // position: the pupil · size: the iris across (m); the card is ten irises wide · roll: degrees · fringe: how far the colours part (a rainbow round the edges)
    params: { position: P.vec3([0, 0, 0]), size: P.num(1, 0.01, 100, 0.01), roll: P.num(0, -180, 180, 1), skin: P.color('#a8714c'), iris: P.color('#9fc4cc'), rim: P.color('#16262c'), lash: P.color('#0c0706'), fringe: P.num(0.06, 0, 0.5, 0.005) },
    // open: the lids (0 = shut, 1 = wide) · pupil: its radius (1 = the whole iris) · burn: overexposed, 0..1 · glint: a star of light at the iris's edge, 0..1
    props: { x: 0, y: 0, z: 0, open: 1, pupil: 0.34, burn: 0, glint: 0 },
    create({ scene }, p) {
      const C = (c) => ({ value: new THREE.Color(c) }), u = { uSkin: C(p.skin), uIris: C(p.iris), uRim: C(p.rim), uLash: C(p.lash), uOpen: { value: 1 }, uPupil: { value: 0.34 }, uBurn: { value: 0 }, uFringe: { value: p.fringe }, uGlint: { value: 0 } };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.size * 10, p.size * 6), new THREE.ShaderMaterial({ uniforms: u, fragmentShader: FRAG, vertexShader: 'varying vec2 vP; void main() { vP = (uv - 0.5) * vec2(20., 12.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' }));
      mesh.rotation.z = p.roll * Math.PI / 180; scene.add(mesh);
      return { object: mesh, update(props) { mesh.position.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z); u.uOpen.value = Math.max(0.001, props.open); u.uPupil.value = props.pupil; u.uBurn.value = Math.max(0, props.burn); u.uGlint.value = Math.max(0, props.glint); } };
    },
  };
}
