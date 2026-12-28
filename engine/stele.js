// Ludo — gravestones with a frame: chamfered shoulders, a sunken panel and a plinth. `scatter` places them by the dozen (shape stele);
// the prefab `stele` is a single one whose panel is an old screen: bars of light that can catch fire.
import * as THREE from 'three';
import { matter } from './matter.js';

const clamp01 = (x) => Math.max(0, Math.min(1, +x || 0));
/** The outline, 1 wide, up to 1 high; inset: how far inside the edge. */
function outline(inset, y0, C = THREE.Shape) {
  const w = 0.5 - inset, y1 = 0.87 - inset * 0.6, s = new C();
  s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1); s.lineTo(w * 0.86, y1 + 0.035); s.quadraticCurveTo(0, 1.045 - inset * 0.9, -w * 0.86, y1 + 0.035); s.lineTo(-w, y1); s.lineTo(-w, y0);
  return s;
}
const INSET = 0.125, FLOOR = 0.17;
/** 1 × 1 × 1 (the plinth is a little wider), standing on y = 0, its front towards +z; the panel darker in the vertex colours. */
export function steleGeometry(panel = 0.5) {
  const P = [], N = [], C = [], add = (geo, tone) => { const g = geo.index ? geo.toNonIndexed() : geo; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(tone, tone, tone); };
  const bevel = { bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 7 };
  add(new THREE.ExtrudeGeometry(outline(0.014, 0.06), { depth: 0.44, ...bevel }).translate(0, 0, -0.3), 1);
  const ring = outline(0.014, 0.06); ring.holes.push(outline(INSET, FLOOR, THREE.Path));
  add(new THREE.ExtrudeGeometry(ring, { depth: 0.12, ...bevel, bevelSize: 0.012 }).translate(0, 0, 0.17), 1);
  add(new THREE.ShapeGeometry(outline(INSET - 0.012, FLOOR - 0.012), 7).translate(0, 0, 0.18), panel);
  add(new THREE.BoxGeometry(1.24, 0.05, 1.15).translate(0, 0.025, 0), 1); add(new THREE.BoxGeometry(1.12, 0.03, 0.9).translate(0, 0.065, 0), 0.92);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

export function stelePrefab(P) {
  return {
    label: 'Gravestone with a screen (frame, bars of light)', category: 'Props',
    params: { position: P.vec3([0, 0, 0]), rotation: P.vec3([0, 0, 0]), size: P.vec3([1.35, 2, 0.5]), color: P.color('#4cb2a4'), roughness: P.num(0.65, 0, 1), wear: P.num(0, 0, 1, 0.01), screen: P.bool(true), dark: P.color('#0d2f31'), light: P.color('#c9fff2'),
      rows: P.num(38, 4, 120, 1), fireColor: P.color('#ff4a2a'), picture: P.image(''), paleColor: P.color('#d8cfcc'), shadows: P.bool(true) },
    // wear: stains, streaks and pores on the stone · size: width × height × depth (m) · screen: the panel shows bars of light (dark / light, rows) · picture: line drawing (with transparency) that shows on the panel as it burns
    // glow: the screen's brightness · fire (0..1): the whole panel turns into fireColor, with the picture · pale (0..1): the stone fades to paleColor · x/y/z: offset
    props: { glow: 1, fire: 0, pale: 0, x: 0, y: 0, z: 0 },
    create({ scene, texture }, p) {
      const g = new THREE.Group(), base = new THREE.Vector3(...p.position), [w, h, d] = p.size, a = new THREE.Color(p.color), b = new THREE.Color(p.paleColor);
      const mat = matter(new THREE.MeshStandardMaterial({ color: p.color, roughness: p.roughness, vertexColors: true }), { wear: p.wear, grain: 0.45 }), body = new THREE.Mesh(steleGeometry(), mat); body.scale.set(w, h, d); body.castShadow = body.receiveShadow = p.shadows; g.add(body);
      g.rotation.set(...p.rotation.map((x) => (x * Math.PI) / 180)); scene.add(g); let u = null, screen = null;
      if (p.screen) {
        u = { t: { value: 0 }, k: { value: new THREE.Vector2(1, 0) }, dk: { value: new THREE.Color(p.dark) }, li: { value: new THREE.Color(p.light) }, fi: { value: new THREE.Color(p.fireColor) }, rows: { value: p.rows }, pic: { value: null }, has: { value: 0 } };
        if (p.picture) u.pic.value = texture?.(p.picture, () => { u.has.value = 1; }) || null;
        const geo = new THREE.ShapeGeometry(outline(INSET + 0.004, FLOOR + 0.004), 7).translate(0, 0, 0.187), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u,
          vertexShader: 'varying vec2 q; void main(){ q = vec2(position.x / .75 + .5, (position.y - .17) / .74); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `uniform float t, rows, has; uniform vec2 k; uniform vec3 dk, li, fi; uniform sampler2D pic; varying vec2 q;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){ float y = q.y * rows, r = floor(y), f = fract(y), aa = min(.45, fwidth(y)), col = floor(q.x * 3.), x = fract(q.x * 3.);
  // every row of each column has its own length and light; now and then one of them changes
  float n = h1(vec2(r, col)), n2 = h1(vec2(r + 7., col + floor(t * 2. + n * 9.))), on = step(.12, n2) * (.45 + .55 * n);
  float bar = smoothstep(.22 - aa, .22 + aa, f) * (1. - smoothstep(.72 - aa, .72 + aa, f)); bar = mix(bar, .5, smoothstep(.35, .9, fwidth(y)));
  float side = smoothstep(.1, .13, x) * (1. - smoothstep(.62 + .28 * n, .66 + .28 * n, x));
  vec3 c = dk * (.6 + .5 * q.y) + li * bar * side * on * k.x;
  float e = smoothstep(0., .06, q.x) * smoothstep(0., .06, 1. - q.x), pl = has > .5 ? texture2D(pic, vec2(q.x * 1.1 - .05, q.y * 1.15 - .05)).a : 0.;
  vec3 hot = fi * (1.05 + .25 * sin(q.y * rows * 3.14159) + .1 * sin(t * 9. + q.y * 5.)) * (.7 + .3 * e) * (1. - .85 * pl);
  gl_FragColor = vec4(mix(c, hot, k.y), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.scale.copy(body.scale); g.add(m); screen = m;
      }
      return { object: g, dispose() { body.geometry.dispose(); mat.dispose(); },
        anchor() { return new THREE.Vector3(g.position.x, g.position.y + h * 0.55, g.position.z); },
        update(props, dt, t) { g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); mat.color.copy(a).lerp(b, clamp01(props.pale)); if (u) { screen.visible = props.pale < 0.5; u.t.value = t || 0; u.k.value.set(Math.max(0, props.glow), clamp01(props.fire)); } } };
    },
  };
}
