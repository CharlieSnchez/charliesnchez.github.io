// Beast Runtime — "fire" prefab: flames licking up from a footprint (a burning car, a bonfire, a burning floor).
// Hundreds of additive sprites animated on the GPU (one draw call): each rises from the footprint, narrows towards the tip and
// cools from core (white-yellow) through body (orange) to tip (red) as it climbs. It can follow another entity (attach).

import * as THREE from 'three';

export function firePrefab(P) {
  return {
    label: 'Fire (flames rising from an area; can sit on a car or a character)', category: 'Effects',
    params: {
      position: P.vec3([0, 0, 0]), attach: P.entity(''), area: P.vec3([2, 0.2, 4]), height: P.num(2.5, 0.1, 100, 0.1), count: P.num(500, 1, 6000, 1),
      size: P.num(0.7, 0.01, 20, 0.01), rise: P.num(3, 0.1, 50, 0.1), sway: P.num(0.35, 0, 10, 0.01),
      core: P.color('#fff2c4'), body: P.color('#ff8a1e'), tip: P.color('#b8261a'), seed: P.num(1, 1, 999, 1),
    },
    // position: where (or the offset from the attached entity's root) · area: the footprint flames rise from (x, y, z sizes, m)
    // height: how tall the flames are · rise: m/s up · sway: how much they flicker sideways (m)
    // glow: brightness (0 = out) · scale: grows/shrinks the whole fire (animate it 0 → 1 for an ignition) · x/y/z: extra offset (m)
    props: { glow: 1, scale: 1, x: 0, y: 0, z: 0 },
    create({ scene, renderer, entities }, p) {
      const n = Math.max(1, p.count | 0), pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
      let s = p.seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < n; i++) {
        pos.set([(r() - 0.5) * p.area[0], (r() - 0.5) * p.area[1], (r() - 0.5) * p.area[2]], i * 3);
        rnd.set([r(), r(), r(), r()], i * 4);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
      const u = { time: { value: 0 }, glow: { value: 1 }, scale: { value: 1 }, size: { value: p.size }, height: { value: p.height }, rise: { value: p.rise }, sway: { value: p.sway },
        cCore: { value: new THREE.Color(p.core) }, cBody: { value: new THREE.Color(p.body) }, cTip: { value: new THREE.Color(p.tip) },
        px: { value: renderer.getPixelRatio() * renderer.domElement.clientHeight * 0.5 } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 rnd; uniform float time, scale, size, height, rise, sway, px; uniform vec3 cCore, cBody, cTip; varying vec3 vC; varying float vA; varying float vSeed;
          void main() {
            float h = max(0.01, height * scale), sp = rise * (0.7 + 0.6 * rnd.y);
            float life = fract(time * sp / h + rnd.x);                 // 0 at the base, 1 at the tip
            vec3 q = position * vec3(1.0 - 0.75 * life, 1.0, 1.0 - 0.75 * life) * max(scale, 0.0);
            float ph = rnd.z * 6.2831;
            q.x += sin(time * (5.0 + 4.0 * rnd.w) + ph + life * 4.0) * sway * life;
            q.z += cos(time * (4.0 + 3.0 * rnd.y) + ph * 1.7) * sway * 0.6 * life;
            q.y += life * h * (0.55 + 0.45 * rnd.w);
            vC = life < 0.35 ? mix(cCore, cBody, life / 0.35) : mix(cBody, cTip, (life - 0.35) / 0.65);
            vA = smoothstep(0.0, 0.08, life) * pow(1.0 - life, 1.4);
            vSeed = rnd.w;
            vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
            float sz = size * max(scale, 0.0) * (1.15 - 0.6 * life) * (0.6 + 0.8 * rnd.y);
            gl_PointSize = clamp(sz * px * projectionMatrix[1][1] / -mv.z, 1.0, 160.0);
          }`,
        fragmentShader: `uniform float glow; varying vec3 vC; varying float vA; varying float vSeed;
          void main() {
            vec2 d = gl_PointCoord - 0.5; d.y *= 0.8 + 0.4 * vSeed;   // slightly tall, irregular licks
            float a = smoothstep(0.5, 0.05, length(d));
            gl_FragColor = vec4(vC * glow * a * a * vA, 1.0);
          }` });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
      const base = new THREE.Vector3(...p.position);
      return {
        object: pts,
        update(props, dt, t) {
          const a = p.attach ? entities.get(p.attach)?.inst?.anchor?.('root') : null;
          pts.position.copy(a || new THREE.Vector3()).add(base).add(new THREE.Vector3(props.x || 0, props.y || 0, props.z || 0));
          if (!pts.visible) return;
          u.time.value = t || 0; u.glow.value = props.glow; u.scale.value = props.scale;
          u.px.value = renderer.getPixelRatio() * renderer.domElement.clientHeight * 0.5;
        },
        anchor: () => pts.position.clone(),
        dispose() { geo.dispose(); mat.dispose(); },
      };
    },
  };
}
