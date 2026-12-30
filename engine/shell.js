// Ludo — "grinShell": a flying grenade with a face (steel egg, a lens for a nose, a grin with a gold tooth, red boots), and "looseWheel": a car's wheel on its own.
// The shell's face is drawn in its shader, on the body's own coordinates, so it stays sharp however close the camera is.

import * as THREE from 'three';

const TAU = Math.PI * 2;

const FACE = /* glsl */`
uniform vec3 steel, tooth, gold, ink, boots; uniform float bump; varying vec3 vP, vNo, vW; varying float vBoot;
float seg(vec2 p, vec2 a, vec2 b, float r0, float r1, out float u) { vec2 e = b - a, w = p - a; u = dot(w, e) / dot(e, e); float k = clamp(u, 0., 1.); return length(w - e * k) - mix(r0, r1, k); }
float sq(float x) { return x * x; }
float hash(float n) { return fract(sin(n * 91.7) * 4375.5); }
// q: x = along the body, y = the way round from the top (both sides alike). Gives the height (x) and what it is made of (y: 0 steel, 1 ink, 2 tooth, 3 gold)
vec2 face(vec2 q, float r) {
  float h = 0., m = 0.;
  float g = abs(q.x - .47); h -= .03 * smoothstep(.035, .012, g); if (g < .022) m = 1.;                                    // the groove behind the nose
  float u = clamp((.46 - q.x) / .62, 0., 1.), c = q.y - (.86 - .34 * pow(u, 1.5)), w = .012 + .085 * pow(1. - u, 2.2), on = step(q.x, .47) * step(-.16, q.x);   // the cheek's crease, from the groove up and back
  float cr = abs(c) - w; h += on * (.022 * exp(-sq((c + w + .035) / .035)) - .03 * smoothstep(.012, -.02, cr)); if (on > .5 && cr < 0.) m = 1.;
  float t, d = seg(q, vec2(.25, 1.62), vec2(-.36, .98), .14, .19, t), L = 1.;                                           // the mouth
  h += .035 * exp(-sq((d - .035) / .03)) - .05 * smoothstep(.01, -.02, d);
  if (d < 0.) { m = 1.; vec2 e = normalize(vec2(-.61, -.64)); float along = dot(q - vec2(.25, 1.62), e), across = dot(q - vec2(.25, 1.62), vec2(-e.y, e.x));
    float k = along / .19 + .35 + (across > 0. ? 0. : .32), id = floor(k); vec2 b = vec2(abs(fract(k) - .5) * .19, abs(abs(across + .008) - .085)); float edge = max(b.x - .087, b.y - .078);
    if (edge < 0. && d < -.014) { m = across > 0. ? (id == 1. || id == -1. ? 3. : 2.) : (id == -1. ? 3. : 2.); h += .05 * smoothstep(0., -.03, edge); } }
  vec2 o = (q - vec2(.2, .25)) / vec2(.13, .055); o.y += .25 * o.x * o.x; float ey = length(o) - 1.; h += .02 * exp(-sq((ey - .25) / .2)) - .03 * smoothstep(.1, -.5, ey); if (ey < -.12) m = 1.;   // the eye, a slit on top
  return vec2(h, m);
}
vec3 place(vec3 r, float rough) {   // what steel mirrors out on the road: a bright sky, a pale horizon, the dark line of the walls, the asphalt
  float y = r.y, s = .03 + rough; vec3 sky = mix(vec3(.93, .92, .93), vec3(.55, .67, .82), smoothstep(.15, .95, y)), low = mix(vec3(.2, .21, .25), vec3(.42, .4, .42), smoothstep(-.35, -1., y));
  vec3 c = mix(low, vec3(.1, .1, .13), smoothstep(-.3, -.06, y)); c = mix(c, vec3(1., .96, .9), smoothstep(-.02 - s, .05 + s, y)); c = mix(c, sky, smoothstep(.1, .4 + s, y));
  return c + vec3(1.1, 1.05, .95) * pow(max(0., dot(r, normalize(vec3(-.35, .62, .7)))), mix(90., 14., clamp(rough * 3., 0., 1.))) * (1. - rough);
}
void main() {
  vec3 n = normalize(vNo), v = normalize(cameraPosition - vW); float m = 0., rough = .1; vec3 base = steel;
  if (vBoot > .5) { base = boots; vec3 r = reflect(-v, n); float f = .06 + .7 * pow(1. - max(0., dot(n, v)), 4.); vec3 c = base * (.35 + .65 * max(0., .5 + .5 * n.y)) + place(r, .02) * f + pow(max(0., dot(r, normalize(vec3(-.35, .62, .7)))), 60.); gl_FragColor = vec4(c, 1.); return; }
  float r = length(vP.xy); vec2 q = vec2(vP.z, atan(abs(vP.x), vP.y) * .6); float h = 0.;
  if (vP.z < .6 && vP.z > -.9) { vec2 f = face(q, r); h = f.x; m = f.y; }
  if (vP.z > .5) { rough = .22 + .06 * hash(floor(atan(vP.x, vP.y) * 40.) + floor(r * 60.) * 7.); base = steel * 1.04; }        // the nose cap: brushed, paler
  if (vP.z > .9 && r < .262) { rough = .03; base = steel * .92; if (r < .155) { m = 1.; base = vec3(.1, .17, .2); } if (abs(r - .185) < .008) m = 1.; }
  vec3 a = dFdx(vW), b = dFdy(vW), r1 = cross(b, n), r2 = cross(n, a); float det = dot(a, r1); if (abs(det) > 1e-12) n = normalize(abs(det) * n - sign(det) * bump * (dFdx(h) * r1 + dFdy(h) * r2));
  vec3 R = reflect(-v, n); float fr = pow(1. - max(0., dot(n, v)), 4.); vec3 env = place(R, rough), c = base * env;
  if (m == 1.) { c = (vP.z > .9 ? base * (.5 + .8 * smoothstep(.1, .15, r)) + .16 * smoothstep(.02, .0, abs(r - .085)) : ink) + env * .16; if (r < .05 && vP.z > .9) c = ink; }
  if (m == 2.) c = tooth * (.5 + .5 * max(0., .4 + .6 * n.y + .3 * n.z)) + env * .14; if (m == 3.) c = gold * (.35 + 1.1 * env) ;
  c = mix(c, env, .3 * fr); gl_FragColor = vec4(c, 1.);
}`;

export function grinShellPrefab(P) {
  return {
    label: 'Grenade with a grin (steel, gold tooth, red boots)', category: 'Props',
    params: { position: P.vec3([0, 1, 0]), size: P.num(0.4, 0.01, 50, 0.01), steel: P.color('#e6e8ec'), boots: P.color('#c01420'), tooth: P.color('#eeebe2'), gold: P.color('#c06a12'), ink: P.color('#17181c'), beamColor: P.color('#ff5f86') },
    // size: its length (m); it flies towards +z, its boots down
    // x/y/z: offset (m) · yaw / pitch / roll: turns (+pitch = nose up) · stretch: longer and thinner with speed (0 = as it is) · body 0 hides it and leaves its beam · beam: length (m) of the streak of light behind it (0 = none) · beamWidth: how wide the far end is (m)
    props: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, stretch: 0, body: 1, beam: 0, beamWidth: 0.6 },
    create({ scene, id }, p) {
      const g = new THREE.Group(), body = new THREE.Group(), c = (v) => { const k = new THREE.Color(v).convertLinearToSRGB(); return { value: k }; }; g.name = id; g.add(body); scene.add(g);
      const prof = [[0, -1.04], [0.12, -1.03], [0.26, -0.98], [0.4, -0.86], [0.52, -0.66], [0.6, -0.4], [0.63, -0.12], [0.62, 0.12], [0.575, 0.32], [0.53, 0.44], [0.5, 0.455], [0.495, 0.485], [0.51, 0.5], [0.515, 0.56], [0.5, 0.68], [0.45, 0.8], [0.37, 0.88], [0.28, 0.915], [0.262, 0.92], [0.262, 0.99], [0.25, 1.02], [0.225, 1.035], [0.195, 1.03], [0.165, 1.0], [0.155, 0.97], [0.1, 0.955], [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y));
      const flag = (geo, v) => { geo.deleteAttribute('uv'); geo.setAttribute('boot', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(v), 1)); return geo; };
      const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { steel: c(p.steel), boots: c(p.boots), tooth: c(p.tooth), gold: c(p.gold), ink: c(p.ink), bump: { value: p.size / 2 } },
        vertexShader: 'attribute float boot; varying vec3 vP, vNo, vW; varying float vBoot; void main() { vP = position; vBoot = boot; vNo = normalize(transpose(inverse(mat3(modelMatrix))) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FACE });
      const add = (geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; body.add(m); return m; };
      add(flag(new THREE.LatheGeometry(prof, 72).rotateX(Math.PI / 2), 0));
      for (const x of [-1, 1]) for (const [z, r, y] of [[0.2, 0.13, -0.6], [-0.55, 0.19, -0.5]]) add(flag(new THREE.SphereGeometry(r, 24, 16).scale(0.95, 0.85, 1.25).translate(x * 0.27, y, z), 1));
      // the streak: a cone of light from its tail, white inside and coloured at the rim
      const cone = new THREE.CylinderGeometry(1, 0.02, 1, 28, 12, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2), glow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { tint: c(p.beamColor) },
        vertexShader: 'varying vec3 vN, vV; varying float vT; void main() { vT = -position.z; vec4 q = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * vec3(normal.xy, 0.); vV = -q.xyz; gl_Position = projectionMatrix * q; }',
        fragmentShader: 'uniform vec3 tint; varying vec3 vN, vV; varying float vT; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float k = smoothstep(.25, .75, f); gl_FragColor = vec4(mix(tint, vec3(1., .96, .95), k), smoothstep(.0, .55, f) * smoothstep(1., .55, vT) * .95); }' });
      const beam = new THREE.Mesh(cone, glow); beam.frustumCulled = false; beam.renderOrder = 6; g.add(beam);
      const e = new THREE.Euler(0, 0, 0, 'YXZ');
      const inst = { object: g, anchor: () => g.position.clone(),
        place(q) { g.position.set(p.position[0] + (q.x || 0), p.position[1] + (q.y || 0), p.position[2] + (q.z || 0)); g.quaternion.setFromEuler(e.set(-(q.pitch || 0) * TAU, (q.yaw || 0) * TAU, (q.roll || 0) * TAU));
          const s = Math.exp(q.stretch || 0), k = p.size / 2; body.scale.set(k / Math.sqrt(s), k / Math.sqrt(s), k * s); },
        update(q) { inst.place(q); body.visible = (q.body ?? 1) > 0.5; beam.visible = q.beam > 0; if (beam.visible) beam.scale.set(q.beamWidth, q.beamWidth, q.beam); },
        dispose() { mat.dispose(); glow.dispose(); cone.dispose(); } };
      return inst;
    },
  };
}

export function looseWheelPrefab(P, { merge } = {}) {
  return {
    label: 'Wheel (tyre and spoked rim)', category: 'Props',
    params: { position: P.vec3([0, 0, 0]), radius: P.num(0.33, 0.02, 20, 0.01), width: P.num(0.22, 0.01, 10, 0.01), spokes: P.num(10, 3, 24, 1), style: P.select('spokes', ['spokes', 'lattice']), color: P.color('#141416'), rim: P.color('#d9dce0') },
    // it stands on the ground at y = 0 and rolls towards +z · its outer face looks to +x
    // x/y/z: offset (m) · yaw: where it rolls to (turns) · lean: tipped over (turns, + = towards −x) · roll: how much it has turned (turns)
    props: { x: 0, y: 0, z: 0, yaw: 0, lean: 0, roll: 0 },
    create({ scene, id }, p) {
      const g = new THREE.Group(), w = new THREE.Group(), R = p.radius, H = p.width / 2; g.name = id; g.add(w); scene.add(g);
      const tyre = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.75 }), rim = new THREE.MeshStandardMaterial({ color: p.rim, roughness: 0.22, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.6 });
      const lathe = (l, n = 48) => new THREE.LatheGeometry(l.map(([r, x]) => new THREE.Vector2(r * R, x * H)), n).rotateZ(-Math.PI / 2);
      const put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; w.add(m); };
      put(lathe([[0.62, -0.86], [0.66, -1], [0.84, -1], [0.95, -0.9], [1, -0.68], [1, -0.36], [0.975, -0.34], [0.975, -0.26], [1, -0.24], [1, 0.24], [0.975, 0.26], [0.975, 0.34], [1, 0.36], [1, 0.68], [0.95, 0.9], [0.84, 1], [0.66, 1], [0.62, 0.86]]), tyre);
      put(lathe([[0.66, 1.0], [0.63, 1.03], [0.6, 0.98], [0.57, 0.7], [0.55, 0.1], [0.57, -0.7], [0.63, -0.98]]), rim); put(lathe([[0, 0.1], [0.56, 0.1]]), dark); put(lathe([[0, 0.95], [0.1, 0.93], [0.13, 0.8], [0.14, 0.4]], 24), rim);
      const mesh = p.style === 'lattice', N = (p.spokes | 0) * 2, bar = (r0, r1, a, tw) => { const A = new THREE.Vector3(0, Math.cos(a) * r0, Math.sin(a) * r0), Z = new THREE.Vector3(0, Math.cos(a + tw) * r1, Math.sin(a + tw) * r1), l = A.distanceTo(Z); return new THREE.BoxGeometry(H * 0.22, l * R, R * 0.032).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Z.clone().sub(A).normalize())).translate(H * 0.72, (A.y + Z.y) / 2 * R, (A.z + Z.z) / 2 * R); };
      if (mesh) {   // style lattice: a mesh of crossing bars round a dished hub plate with four bolts
        for (let i = 0; i < N; i++) for (const s of [-1, 1]) put(bar(0.32, 0.57, (i / N) * TAU, s * TAU / N * 1.5), rim);
        put(lathe([[0.36, 0.5], [0.36, 0.9], [0.33, 0.98], [0.2, 0.94], [0.17, 1.02], [0.12, 1.12], [0, 1.13]]), rim);
        for (const [r, x] of [[0.345, 0.985], [0.175, 1.03]]) put(new THREE.TorusGeometry(R * r, R * 0.009, 6, 48).rotateY(Math.PI / 2).translate(H * x, 0, 0), dark);   // grooves
        for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(H * 0.1, R * 0.075, R * 0.075).rotateX(0.78).translate(H * 0.96, R * 0.26, 0).rotateX((i / 4) * TAU + 0.4), dark);
      } else for (let i = 0; i < (p.spokes | 0); i++) put(new THREE.BoxGeometry(H * 0.3, R * 0.5, R * 0.075).translate(0, R * 0.34, 0).rotateZ(0.12).translate(H * 0.68, 0, 0).rotateX((i / (p.spokes | 0)) * TAU), rim);
      for (const m of w.children) m.geometry.deleteAttribute('uv'); merge?.(w); const e = new THREE.Euler(0, 0, 0, 'YXZ');
      const place = (q) => { g.position.set(p.position[0] + (q.x || 0), p.position[1] + (q.y || 0), p.position[2] + (q.z || 0)); g.quaternion.setFromEuler(e.set(0, (q.yaw || 0) * TAU, (q.lean || 0) * TAU)); w.position.y = R; w.rotation.x = (q.roll || 0) * TAU; };
      return { object: g, anchor: () => g.position.clone(), place, update: place };
    },
  };
}
