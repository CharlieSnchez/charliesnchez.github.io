// Ludo — "mouthMacro": a mouth filling the screen (lips, teeth, moustache, goatee, a nostril with its rings), drawn by a shader on a flat card. It faces +z.

import * as THREE from 'three';

const FRAG = `
uniform vec3 uSkin, uLip, uHair, uShade, uRing; uniform float uOpen, uBeard, uRings; varying vec2 vP;
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
float strands(vec2 p, float lean) { p.x += p.y * lean; return 0.6 * n2(p * vec2(46., 7.)) + 0.4 * n2(p * vec2(90., 12.) + 7.); }
void main() {   // the mouth is 2 wide (x from -1 to 1), its line at y = 0
  vec2 p = vP; float x = p.x, m = max(0., 1. - x * x), s = pow(m, 0.62), o = clamp(uOpen, 0., 1.5);
  float drop = 0.42 * o, yT = 0.4 * s - 0.085 * exp(-x * x * 26.) + 0.03, yB = -0.5 * pow(m, 0.55) - drop * 0.75 * pow(m, 0.7) - 0.02;
  float yU = 0.045 * sin(x * 3.1416 * 1.5 + 1.57) * m + 0.05 * o * m, yL = yU - drop * pow(m, 0.75) - 0.012;
  // skin: lit from one side, pores, a cooler shade on the other
  float lit = smoothstep(-2.6, 1.2, x + 0.35 * p.y); vec3 c = mix(uShade, uSkin, lit) * (0.93 + 0.1 * n2(p * 60.) + 0.06 * n2(p * 17.));
  c *= 1. - 0.32 * exp(-pow((p.y - yB + 0.2) * 5., 2.)) * smoothstep(1.1, 0.2, abs(x)); c += 0.1 * exp(-pow((p.y - yT - 0.06) * 16., 2.)) * s;
  c *= 1. - 0.14 * exp(-pow(x * 6., 2.)) * smoothstep(0.35, 0.8, p.y) * smoothstep(1.4, 0.9, p.y);   // the groove under the nose
  c = mix(c, uShade * 0.55, 0.6 * exp(-dot((p - vec2(sign(x) * 1.06, 0.0)) * vec2(7., 9.), (p - vec2(sign(x) * 1.06, 0.0)) * vec2(7., 9.))));   // the corners
  // lips
  float up = smoothstep(0.02, -0.02, p.y - yT) * step(yU, p.y), lo = smoothstep(-0.02, 0.02, p.y - yB) * step(p.y, yL), in1 = step(abs(x), 1.);
  float wr = n2(vec2(x * 26. + p.y * 3. * x, p.y * 2.)), ku = clamp((p.y - yU) / max(0.02, yT - yU), 0., 1.), kl = clamp((yL - p.y) / max(0.02, yL - yB), 0., 1.);
  vec3 lipU = uLip * (0.62 + 0.42 * ku) * (0.88 + 0.2 * wr), lipL = uLip * (0.55 + 0.75 * sin(3.1416 * min(1., kl * 0.95 + 0.05))) * (0.88 + 0.2 * wr);
  lipL += 0.2 * exp(-pow((kl - 0.42) * 5., 2.)) * (0.5 + 0.5 * n2(p * 40.)) * m; lipU += 0.07 * smoothstep(0.6, 1., ku);
  c = mix(c, lipU, up * in1); c = mix(c, lipL, lo * in1);
  // inside
  if (abs(x) < 1. && p.y < yU && p.y > yL) {
    vec3 d = mix(vec3(0.02, 0.012, 0.02), uLip * 0.18, smoothstep(yL + 0.12, yL, p.y));
    float tx = x * 4.2, tw = abs(fract(tx + 0.5) - 0.5), ty = yU - 0.17 + 0.05 * abs(x) + 0.03 * pow(tw * 2., 4.);
    float tooth = smoothstep(ty - 0.012, ty + 0.012, p.y) * smoothstep(0.92, 0.7, abs(x));
    d = mix(d, vec3(0.8, 0.82, 0.86) * (0.6 + 0.4 * smoothstep(0.5, 0.3, tw)) * (0.45 + 0.55 * smoothstep(yU, yU - 0.09, p.y)) * (1. - 0.45 * abs(x)), tooth);
    c = d;
  }
  c = mix(c, vec3(0.05, 0.012, 0.015), 0.85 * smoothstep(0.03, 0.006, min(abs(p.y - yU), abs(p.y - yL) + 0.012)) * step(abs(x), 0.99));
  // moustache and goatee
  if (uBeard > 0.01) {
    float ax = abs(x), my = 0.62 - 0.1 * exp(-x * x * 20.) + 0.06 * ax - 0.46 * ax * ax, th = 0.13 * smoothstep(1.42, 0.8, ax) * (0.75 + 0.25 * smoothstep(0., 0.25, ax)) + 0.03;
    float st = strands(p, -0.9 * sign(x)), e = abs(p.y - my) - th; float a = smoothstep(0.09, -0.07, e + 0.16 * (st - 0.5)) * step(ax, 1.42) * (0.62 + 0.5 * st);
    vec2 g = (p - vec2(0., yB - 0.86)) / vec2(0.72, 0.5); st = strands(p + 3., 0.5 * x); a = max(a, smoothstep(1.1, 0.8, length(g) + 0.4 * (st - 0.5)) * (0.62 + 0.5 * st));
    c = mix(c, uHair * (0.7 + 0.8 * st), clamp(a, 0., 1.) * uBeard);
  }
  // the nose: its underside, two nostrils, and rings through one of them
  vec2 q = p - vec2(0., 1.62); float nose = smoothstep(1.05, 0.75, length(q / vec2(0.95, 0.62))); c = mix(c, mix(uShade, uSkin, 0.55) * (0.72 + 0.35 * smoothstep(-0.6, 0.2, q.y)), nose * 0.85);
  for (float i = -1.; i < 2.; i += 2.) c = mix(c, uShade * 0.12, smoothstep(1.1, 0.7, length((p - vec2(i * 0.4, 1.36 + 0.0)) * mat2(0.96, i * 0.28, -i * 0.28, 0.96) / vec2(0.24, 0.13))));
  if (uRings > 0.01) for (float i = 0.; i < 2.; i++) {
    vec2 r = p - vec2(0.72 + 0.06 * i, 1.2 - 0.05 * i); float d = abs(length(r) - 0.21) - 0.026, an = atan(r.y, r.x);
    c = mix(c, uShade * 0.4, 0.5 * uRings * smoothstep(0.05, 0., d - 0.02)); c = mix(c, uRing * (0.45 + 0.75 * pow(0.5 + 0.5 * sin(an * 2. + 0.8 + i), 3.)), uRings * smoothstep(0.012, -0.004, d));
  }
  gl_FragColor = vec4(c, 1.);
}`;

export function mouthMacroPrefab(P) {
  return {
    label: 'Mouth close-up (a mouth filling the screen)', category: 'Effects',
    // position: the middle of the mouth · size: the mouth across (m); the card is six mouths wide · roll: degrees · shade: the skin on the unlit side
    // beard 0..1: how much the moustache and goatee show · rings 0..1: two rings in the nose
    params: { position: P.vec3([0, 0, 0]), size: P.num(1, 0.01, 100, 0.01), roll: P.num(0, -180, 180, 1), skin: P.color('#c08a62'), shade: P.color('#6d4a48'), lip: P.color('#b0685c'), hair: P.color('#1c100c'), beard: P.num(1, 0, 1, 0.05), rings: P.num(0, 0, 1, 0.05), ringColor: P.color('#e8ecf4') },
    // open: 0 shut … 1 wide (follow the voice)
    props: { x: 0, y: 0, z: 0, open: 0.3 },
    create({ scene }, p) {
      const C = (c) => ({ value: new THREE.Color(c) }), u = { uSkin: C(p.skin), uShade: C(p.shade), uLip: C(p.lip), uHair: C(p.hair), uRing: C(p.ringColor), uOpen: { value: 0 }, uBeard: { value: p.beard }, uRings: { value: p.rings } };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.size * 6, p.size * 5), new THREE.ShaderMaterial({ uniforms: u, fragmentShader: FRAG, vertexShader: 'varying vec2 vP; void main() { vP = (uv - 0.5) * vec2(12., 10.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' }));
      mesh.rotation.z = p.roll * Math.PI / 180; scene.add(mesh);
      return { object: mesh, update(props) { mesh.position.set(p.position[0] + props.x, p.position[1] + props.y, p.position[2] + props.z); u.uOpen.value = Math.max(0, props.open); } };
    },
  };
}
