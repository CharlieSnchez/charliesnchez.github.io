// Ludo — "fire" prefab: flames licking up from a footprint (a burning car, a bonfire, a burning floor).
// Hundreds of additive sprites animated on the GPU (one draw call): each rises from the footprint, narrows towards the tip and
// cools from core (white-yellow) through body (orange) to tip (red) as it climbs. It can follow another entity (attach).
// style flames: fewer, larger cards with the flame drawn inside each one (moving noise torn into tongues), for close shots; they
// cover what is behind, so they read on a bright sky too. style smoke: the same cards, soft, for haze behind or over the scene.
// style billow: thick smoke in round puffs with light and shade on them, that swell and are left behind (drift): burning tyres, a crash.

import * as THREE from 'three';

export function firePrefab(P) {
  return {
    label: 'Fire (flames rising from an area; can sit on a car or a character)', category: 'Effects',
    params: {
      position: P.vec3([0, 0, 0]), attach: P.entity(''), area: P.vec3([2, 0.2, 4]), height: P.num(2.5, 0.1, 100, 0.1), count: P.num(500, 1, 6000, 1), style: P.select('sprites', ['sprites', 'flames', 'smoke', 'billow']), opacity: P.num(1, 0, 1, 0.01),
      size: P.num(0.7, 0.01, 20, 0.01), rise: P.num(3, 0.1, 50, 0.1), sway: P.num(0.35, 0, 10, 0.01),
      core: P.color('#fff2c4'), body: P.color('#ff8a1e'), tip: P.color('#b8261a'), seed: P.num(1, 1, 999, 1),
      drift: P.vec3([0, 0, 0]), life: P.num(1, 0.1, 20, 0.1), light: P.num(-0.5, -1, 1, 0.05),
    },
    // position: where (or the offset from the attached entity's root) · area: the footprint flames rise from (x, y, z sizes, m)
    // height: how tall the flames are · rise: m/s up · sway: how much they flicker sideways (m)
    // style: sprites (hundreds of small soft licks) · flames / smoke (cards size wide and height tall: 15–40 are plenty; opacity: how much they cover)
    // billow: puffs size wide when grown; rise: m/s up · drift: m/s they are carried off (x, y, z), so a moving car leaves them behind · life: seconds a puff lasts
    //   light: where it comes from (−1 = left of the picture, 0 = above, 1 = right) · core / body / tip: lit side, middle, shade
    // glow: brightness (0 = out) · scale: grows/shrinks the whole fire (animate it 0 → 1 for an ignition) · x/y/z: extra offset (m)
    props: { glow: 1, scale: 1, x: 0, y: 0, z: 0, cover: 1 },   // cover: × opacity over time (flames / smoke), so smoke can clear
    create({ scene, renderer, entities }, p) {
      if (p.style === 'flames' || p.style === 'smoke' || p.style === 'billow') return flameCards({ scene, entities }, p);
      const n = Math.max(1, p.count | 0), pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
      let s = p.seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < n; i++) {
        pos.set([(r() - 0.5) * p.area[0], (r() - 0.5) * p.area[1], (r() - 0.5) * p.area[2]], i * 3);
        rnd.set([r(), r(), r(), r()], i * 4);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('rnd', new THREE.BufferAttribute(rnd, 4));
      const u = { time: { value: 0 }, glow: { value: 1 }, scale: { value: 1 }, size: { value: p.size }, height: { value: p.height }, rise: { value: p.rise }, sway: { value: p.sway },
        cCore: { value: new THREE.Color(p.core) }, cBody: { value: new THREE.Color(p.body) }, cTip: { value: new THREE.Color(p.tip) },
        px: { value: renderer.getPixelRatio() * renderer.getSize(new THREE.Vector2()).y * 0.5 } }, size = new THREE.Vector2();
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
          u.px.value = renderer.getPixelRatio() * renderer.getSize(size).y * 0.5;
        },
        anchor: () => pts.position.clone(),
        dispose() { geo.dispose(); mat.dispose(); },
      };
    },
  };
}

/** Flames or smoke as cards that face the camera (turning about the vertical only), one instanced draw call. */
function flameCards({ scene, entities }, p) {
  const n = Math.min(80, Math.max(1, p.count | 0)), billow = p.style === 'billow', smoke = p.style === 'smoke' || billow, base = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
  let s = p.seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) { base.set([(r() - 0.5) * p.area[0], (r() - 0.5) * p.area[1], (r() - 0.5) * p.area[2]], i * 3); rnd.set([r(), r(), r(), r()], i * 4); }
  const plane = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry(); geo.index = plane.index; geo.setAttribute('position', plane.attributes.position); geo.setAttribute('uv', plane.attributes.uv);
  geo.setAttribute('base', new THREE.InstancedBufferAttribute(base, 3)); geo.setAttribute('rnd', new THREE.InstancedBufferAttribute(rnd, 4)); geo.instanceCount = n;
  const u = { time: { value: 0 }, glow: { value: 1 }, scale: { value: 1 }, size: { value: p.size }, height: { value: p.height }, rise: { value: p.rise }, sway: { value: p.sway }, opacity: { value: p.opacity },
    cCore: { value: new THREE.Color(p.core) }, cBody: { value: new THREE.Color(p.body) }, cTip: { value: new THREE.Color(p.tip) },
    drift: { value: new THREE.Vector3(...(p.drift || [0, 0, 0])) }, life: { value: p.life ?? 1 }, light: { value: p.light ?? -0.5 }, floorY: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    defines: billow ? { BILLOW: 1 } : smoke ? { SMOKE: 1 } : {},
    vertexShader: `attribute vec3 base; attribute vec4 rnd; uniform float time, scale, size, height, sway, rise, life; uniform vec3 drift; varying vec2 vUv; varying vec3 vR; varying float vLife, vY;
      void main() {
        #ifdef BILLOW
        float span = life * (0.65 + 0.7 * rnd.x), k = time / span + rnd.y, id = floor(k); vLife = fract(k); vR = vec3(rnd.z, rnd.w, fract(id * 0.618));
        float age = vLife * span, w = size * (0.7 + 0.6 * rnd.w) * (0.3 + 0.7 * sqrt(vLife)) * scale;
        vec3 c = base * scale + drift * age; c.y += rise * age * (0.5 + rnd.z) + w * 0.3; c.xz += (vec2(fract(id * 0.754 + rnd.x), fract(id * 0.547 + rnd.w)) - 0.5) * sway * (1.0 + vLife * 2.0);
        vec4 o = modelMatrix * vec4(c, 1.0); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - o.xyz)), up = normalize(cross(cameraPosition - o.xyz, side));
        vUv = uv; o.xyz += (side * position.x + up * position.y) * w; vY = o.y;
        gl_Position = projectionMatrix * viewMatrix * o;
        #else
        #ifdef SMOKE
          float span = 7.0 + 4.0 * rnd.x;
        #else
          float span = 0.9 + 0.9 * rnd.x;      // seconds a tongue lives; then it starts again somewhere near
        #endif
        float k = time / span + rnd.y, id = floor(k); vLife = fract(k); vR = vec3(rnd.z, rnd.w, fract(id * 0.618));
        float w = size * (0.7 + 0.6 * rnd.w) * scale, h = height * (0.55 + 0.45 * fract(rnd.z * 7.3 + id * 0.37)) * scale;
        vec3 c = base * scale; c.x += (fract(id * 0.754 + rnd.x) - 0.5) * size * 0.8 + sin(time * 1.7 + rnd.z * 6.28) * sway * 0.3;
        vec4 o = modelMatrix * vec4(c, 1.0); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - o.xyz));
        vUv = uv; o.xyz += side * position.x * w; o.y += (uv.y - 0.06) * h;
        gl_Position = projectionMatrix * viewMatrix * o; vY = o.y;
        #endif
      }`,
    fragmentShader: `uniform float time, glow, rise, sway, height, size, opacity, light, floorY; uniform vec3 cCore, cBody, cTip; varying vec2 vUv; varying vec3 vR; varying float vLife, vY;
      float h2(vec2 q) { q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
      float vn(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 q) { return 0.5 * vn(q) + 0.27 * vn(q * 2.07 + 11.3) + 0.15 * vn(q * 4.3 + 5.1) + 0.08 * vn(q * 8.9 + 2.7); }
      void main() {
        float x = vUv.x * 2.0 - 1.0, y = vUv.y, fade = smoothstep(0.0, 0.25, vLife) * smoothstep(1.0, 0.6, vLife);
        vec2 q = vec2(vUv.x * size, y * height) + vR.xy * 37.0;
        #ifdef BILLOW
          vec2 u = vec2(x, y * 2.0 - 1.0), b = u * 1.9 + vR.xy * 37.0 + vR.z * 9.0 - vec2(0.0, vLife * 0.6), L = normalize(vec2(light, 1.0 - 0.6 * abs(light)));
          b += (vec2(vn(b * 1.9), vn(b * 1.9 + 7.7)) - 0.5) * 0.4;                       // curls
          float d = fbm(b), dl = fbm(b + L * 0.3), r2 = dot(u, u), v = d - 0.16 - 0.62 * r2;   // the noise eats the rim of a ball
          float soft = 0.2 + 0.35 * vLife, a = smoothstep(0.0, soft, v) * smoothstep(0.0, 0.08, vLife) * smoothstep(1.0, 0.35, vLife) * smoothstep(-0.05, 0.3, vY - floorY) * opacity;
          float lit = clamp(0.55 + 0.4 * dot(u, L) + 1.1 * (d - dl), 0.0, 1.0);           // the ball's shape plus the bumps on it
          vec3 c = (lit < 0.5 ? mix(cTip, cBody, lit * 2.0) : mix(cBody, cCore, lit * 2.0 - 1.0)) * glow;
          gl_FragColor = vec4(c * a, a);
        #elif defined(SMOKE)
          float d = fbm(q * 1.6 / size - vec2(time * 0.05, time * rise / height)), e = (1.0 - x * x) * smoothstep(0.0, 0.3, y) * smoothstep(1.0, 0.45, y);
          float a = smoothstep(0.25, 0.75, d) * e * e * fade * opacity; vec3 c = mix(cTip, cCore, d * 1.2 - 0.1) * glow;
          gl_FragColor = vec4(c * a, a);
        #else
          float unit = 3.6 / size;                                        // tongues about a quarter of a card wide, twice as tall
          float up = time * rise;
          float warp = fbm(vec2(q.x * unit * 0.7, q.y * unit * 0.45 - up * unit * 0.45)) - 0.5;
          x += warp * (0.4 + sway) * 1.6 * y;                             // the tips lean and curl
          float d = fbm(vec2(q.x * unit + warp * 1.8, q.y * unit * 0.5 - up * unit * 0.5));
          float body = 1.0 - pow(abs(x) / (1.0 - 0.72 * y * y), 1.8);     // wide at the foot, narrowing
          float v = d + 0.5 * body - 0.92 * y - 0.42 + 0.12 * fade;       // the noise eats it away towards the top: torn tips, loose licks
          float foot = 0.16 * x * x + 0.1 * vn(vec2(q.x * 3.0, time * 2.0));   // a ragged, rounded foot, not a straight cut
          float a = smoothstep(0.0, 0.1, v) * smoothstep(foot, foot + 0.12, y) * smoothstep(1.0, 0.8, y) * smoothstep(1.0, 0.8, abs(vUv.x * 2.0 - 1.0)) * fade;
          float heat = clamp(v * 2.6, 0.0, 1.0);
          vec3 c = heat < 0.45 ? mix(cTip, cBody, heat / 0.45) : mix(cBody, cCore, (heat - 0.45) / 0.55);
          gl_FragColor = vec4(c * a * glow * (0.55 + 0.9 * heat), a * opacity * (0.35 + 0.5 * heat));
        #endif
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = smoke ? 4 : 5; scene.add(mesh);
  const off = new THREE.Vector3(...p.position);
  return {
    object: mesh,
    update(props, dt, t) {
      const a = p.attach ? entities.get(p.attach)?.inst?.anchor?.('root') : null;
      mesh.position.copy(a || new THREE.Vector3()).add(off).add(new THREE.Vector3(props.x || 0, props.y || 0, props.z || 0));
      u.time.value = t || 0; u.glow.value = props.glow; u.scale.value = Math.max(0, props.scale); u.floorY.value = mesh.position.y; u.opacity.value = p.opacity * Math.max(0, props.cover ?? 1);
    },
    anchor: () => mesh.position.clone(),
    dispose() { geo.dispose(); plane.dispose(); mat.dispose(); },
  };
}
