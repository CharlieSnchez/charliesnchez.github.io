// Ludo — "rearMirror": the picture seen in a car's inside mirror: a card held in front of the lens with a rounded window in it, drawn by a shader.

import * as THREE from 'three';

export function rearMirrorPrefab(P) {
  return {
    label: 'Rear-view mirror (the shot, seen in it)', category: 'Effects',
    params: { distance: P.num(0.3, 0.02, 10, 0.01), width: P.num(0.4, 0.01, 20, 0.01), ratio: P.num(3, 1, 8, 0.05), roll: P.num(4, -180, 180, 0.5), frame: P.color('#0d0b0e'), cabin: P.color('#7a4a5c'), glass: P.color('#d9a8c4') },
    // distance: metres in front of the lens (nearer than everything else) · width: the glass across (m) · ratio: its width over its height · roll: degrees
    // frame: the rubber edge and the stalk · cabin: the roof and windscreen behind it, out of focus · glass: the light through them
    props: { x: 0, y: 0, roll: 0, scale: 1 },   // x/y: slides it across the picture (m) · roll: more turn (turns)
    create({ scene }, p) {
      const C = (c) => ({ value: new THREE.Color(c) }), u = { uF: C(p.frame), uC: C(p.cabin), uG: C(p.glass), uAt: { value: new THREE.Vector4() }, uR: { value: 0 }, uK: { value: p.ratio } };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
        vertexShader: 'uniform vec4 uAt; uniform float uR; varying vec2 vP; void main() { vP = position.xy; float c = cos(uR), s = sin(uR); gl_Position = projectionMatrix * vec4(mat2(c, s, -s, c) * vP * uAt.w + uAt.xy, -uAt.z, 1.0); }',
        fragmentShader: `uniform vec3 uF, uC, uG; uniform float uK; varying vec2 vP;
          float box(vec2 q, vec2 b, float r) { q = abs(q) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
          void main() {
            vec2 h = vec2(0.5, 0.5 / uK), q = vP; q.y *= 1.0 - 0.12 * q.x; float d = box(q, h, h.y * 0.5); if (d < 0.0) discard;
            float stalk = min(box(vP - vec2(0.02, h.y + 0.24), vec2(0.022, 0.24), 0.01), min(box(vP + vec2(0.05, h.y + 0.045), vec2(0.016, 0.045), 0.008), box(vP + vec2(0.05, h.y + 0.09), vec2(0.06, 0.012), 0.01)));
            float k = 0.5 + 0.5 * sin(vP.x * 2.3 + vP.y * 3.1 + 0.6), roof = smoothstep(0.1, 0.45, vP.y + 0.18 * vP.x);
            vec3 c = mix(mix(uC, uG, k * 0.75 + 0.25 * smoothstep(0.0, -0.6, vP.y)), uC * 0.28, roof); c *= 0.75 + 0.25 * smoothstep(0.0, 0.12, d);
            float e = smoothstep(0.03, 0.026, d); vec3 f = uF + 0.35 * uG * smoothstep(0.006, 0.0, abs(d - 0.02)) * smoothstep(-0.1, 0.3, vP.y + 0.1);
            c = mix(c, uF, smoothstep(0.004, 0.0, stalk)); gl_FragColor = vec4(mix(c, f, e), 1.0);
          }` }));
      mesh.frustumCulled = false; scene.add(mesh);
      return { object: mesh, update(props) { u.uAt.value.set(props.x, props.y, p.distance, p.width * props.scale); u.uR.value = p.roll * Math.PI / 180 + props.roll * Math.PI * 2; } };
    },
  };
}
