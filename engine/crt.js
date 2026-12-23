// Ludo — "crt" prefab: an old television with an arcade game on it (bricks, ball, paddle). The picture is a shader driven by props, usually from a sheet;
// what happens in the game leaves the glass: broken bricks burst out of the screen in glowing pieces.
import * as THREE from 'three';

const clamp01 = (x) => Math.max(0, Math.min(1, +x || 0)), num = (x, d = 0) => (Number.isFinite(+x) ? +x : d), TRAIL = 7;

/** A box with softened edges: a rounded outline (r) and a thin bevel (b). */
function shell(w, h, d, r, b) {
  const x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape(); r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -(d - 2 * b) / 2);
}

const FRAG = `varying vec2 vUv; uniform vec4 ball, pad, st; uniform vec2 trail[${TRAIL}]; uniform float br[N], heart, intr, beam, t; uniform vec3 bg, fg, lim;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float heartD(vec2 p){ p.x = abs(p.x); p.y += .55; if (p.y + p.x > 1.) return length(p - vec2(.25, .75)) - .3535; vec2 a = p - vec2(0., 1.), b = p - .5 * max(p.x + p.y, 0.); return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }
float px;
// a lit shape: a hot core and its glow on the glass
vec3 lit(float d, vec3 c, float hot, float r){ float k = smoothstep(px, -px, d); return mix(c, vec3(1., .93, .8), hot) * k * 1.5 + c * .4 * exp(-max(d, 0.) / r) * (1. - k); }
void main(){
  vec2 v = vUv; float pw = st.x;   // st: power, flash, noise, hot core
  // switching off: the picture falls to a line, the line to a dot
  float open = smoothstep(.35, 1., pw), wide = smoothstep(0., .3, pw); vec2 w = (v - .5) / vec2(max(wide, .001), max(open, .004)) + .5;
  float inside = step(abs(w.x - .5), .5) * step(abs(w.y - .5), .5);
  vec2 c = w - .5; w += c * dot(c, c) * .05;   // the glass bulges
  vec2 q = vec2((w.x * 2. - 1.) * ASPECT * .5, w.y); px = max(fwidth(q.y), .0012);
  float vig = 1. - smoothstep(.15, .85, length(c * vec2(1.15, 1.25)));
  vec3 o = bg * (.25 + .95 * vig);
  float bw = ASPECT / COLS, R = (q.y - B0) / RH;
  for (int j = -1; j <= 1; j++) { float r = floor(R) + float(j); if (r < 0. || r >= ROWS) continue; float odd = mod(r, 2.) * .5, C = floor((q.x + ASPECT * .5) / bw + odd);
    for (int i = -1; i <= 1; i++) { float k = C + float(i); if (k < 0. || k >= COLS) continue; float a = br[int(r * COLS + k + .5)]; if (a < .01) continue;
      float x0 = max((k - odd) * bw, 0.), x1 = min((k - odd + 1.) * bw, ASPECT); vec2 m = vec2((x0 + x1) * .5 - ASPECT * .5, B0 + (r + .5) * RH);
      float d = box(q - m, vec2((x1 - x0) * .5 - .007, RH * .5 - .007) * (a > .999 ? 1. : 1. + .25 * (1. - a))); o += lit(d, fg, st.w, .02) * (a > .999 ? 1. : 2.2 * a); } }
  if (heart > .01) { float s = .036 * (1. + .12 * sin(t * 9.) * heart); o += lit(heartD((q - vec2(0., B0 + ROWS * RH + .085)) / s) * s, fg, st.w, .03) * heart; }
  for (int i = 0; i < ${TRAIL}; i++) { float f = 1. - float(i + 1) / ${TRAIL + 1}., d = length(q - vec2(trail[i].x * ASPECT * .5, trail[i].y)) - .019 * f; o += fg * .5 * f * f * smoothstep(.006, -.006, d) * ball.z; }
  o += lit(length(q - vec2(ball.x * ASPECT * .5, ball.y)) - .021 * (1. + .45 * pad.w), fg, max(st.w, .6), .035 + .05 * pad.w) * (1. + .6 * pad.w);
  o += lit(box(q - vec2(pad.x * ASPECT * .5, PY), vec2(pad.y * ASPECT * .5 * (1. - .22 * pad.z), .013 * (1. + 1.1 * pad.z))), fg, max(st.w, pad.z), .03);
  if (intr < 1.2) {   // the limousine pushing in from the right, its headlights on the paddle
    float x = intr * ASPECT * .5; vec2 l = q - vec2(x, PY); float d = box(l - vec2(.5, -.004), vec2(.5, .026)); d = min(d, box(l - vec2(.56, .034), vec2(.5, .018)));
    float win = step(0., box(vec2(mod(l.x - .085, .085) - .0425, l.y - .034), vec2(.03, .009))); if (l.x < .075) win = 1.;
    o = mix(o, lim * (.35 + .75 * win) * (1. - .4 * step(l.y, -.02)), smoothstep(px, -px, d)); o += lim * .16 * exp(-max(d, 0.) / .03) * step(0., d);
    float a = -l.x, cone = smoothstep(.02 + a * .16, a * .05, abs(l.y - .002)) * step(0., a) * exp(-a * 3.2); o += vec3(1., .9, .7) * cone * beam * .8; o += vec3(1., .95, .85) * 2. * beam * smoothstep(.013, .004, length(l - vec2(.004, .004))); }
  o += (h1(floor(vUv * vec2(240., 180.)) + floor(t * 30.)) - .4) * st.z * (fg * .5 + .03);
  o += fg * st.y * (.35 + .5 * vig); float line = .5 + .5 * sin(v.y * 6.2832 * 190.); o *= mix(1., .8 + .2 * line, smoothstep(.006, .002, fwidth(v.y)));
  o *= inside * smoothstep(0., .012, .5 - abs(w.x - .5)) * smoothstep(0., .012, .5 - abs(w.y - .5)); o += vec3(1., .9, .8) * (1. - open) * 2.5 * inside * step(.002, pw);
  o += vec3(.012) * smoothstep(.5, 0., abs(vUv.x + vUv.y * .6 - 1.25)) * vUv.y;   // the room on the glass
  gl_FragColor = vec4(max(o, 0.) * ball.w, 1.);
#include <colorspace_fragment>
}`;

export function crtPrefab(P) {
  return {
    label: 'Old TV (CRT) with an arcade screen', category: 'Props',
    params: { position: P.vec3([0, 1, 0]), rotation: P.vec3([0, 0, 0]), size: P.num(1.6, 0.2, 50, 0.1), caseColor: P.color('#3b3936'), screen: P.select('breakout', ['breakout', 'glow']),
      rows: P.num(3, 1, 8, 1), cols: P.num(7, 1, 16, 1), bricksBottom: P.num(0.66, 0, 1, 0.01), rowHeight: P.num(0.05, 0.01, 0.2, 0.005), paddleY: P.num(0.1, 0, 0.5, 0.01),
      bg: P.color('#4a3418'), fg: P.color('#ffb040'), bgB: P.color('#120303'), fgB: P.color('#ff3418'), intruderColor: P.color('#f4efe8'),
      hot: P.num(0.4, 0, 1, 0.01), shards: P.num(6, 0, 12, 1), shardSpeed: P.num(1, 0, 5, 0.1), shardLife: P.num(1.5, 0.2, 6, 0.1), trail: P.num(0.35, 0, 2, 0.05) },
    // Breakout state, in screen units (x −1 left … 1 right, y 0 bottom … 1 top) — drive it from a sheet:
    //   ballX ballY · paddleX paddleW (half width) · bricks: bit mask, bit r·cols+c (row 0 = lowest; odd rows shifted half a brick; −1 = all)
    //   heart 0/1 (above the bricks) · intruderX: left end of a limousine pushing in from the right at paddle height (≥ 1.2 = hidden) · beam: its headlights
    //   charge 0..1: the ball burns, bigger and with a halo (about to go through a brick, say)
    // tint 0..1: palette fg/bg → fgB/bgB · glow: brightness · x/y/z offset · rotY / tilt / roll: extra turn / tilt / lean (turns)
    // squash 0..1: the paddle gives under a blow · flash 0..1: the whole screen lights up · noise 0..1: static · power 1..0: switched off, the picture falls to a line and a dot
    // hot: how white the lit shapes are inside · shards: glowing pieces that jump out of the glass when a brick breaks (its bit goes off), shardSpeed ×, shardLife (s) · trail: seconds of path behind the ball
    props: { ballX: 0, ballY: 0.3, charge: 0, paddleX: 0, paddleW: 0.16, bricks: -1, heart: 1, intruderX: 2, beam: 1, tint: 0, glow: 1, squash: 0, flash: 0, noise: 0, power: 1, x: 0, y: 0, z: 0, rotY: 0, tilt: 0, roll: 0 },
    create({ scene }, p) {
      const W = p.size, H = W * 0.7, D = W * 0.62, g = new THREE.Group(); scene.add(g);
      const own = [], keep = (x) => (own.push(x), x), std = (color, roughness) => keep(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05 }));
      const mCase = std(p.caseColor, 0.6), mDark = std('#0c0b0a', 0.5), mPanel = std(new THREE.Color(p.caseColor).multiplyScalar(0.55), 0.75);
      const add = (geo, m, x, y, z) => { const b = new THREE.Mesh(keep(geo), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
      const F = D / 2, sw = W * 0.68, sh = sw * 0.75, sx = -W * 0.125, px = W * 0.375, pw = W * 0.2;
      add(shell(W, H, D, W * 0.012, W * 0.012), mCase, 0, 0, 0); add(shell(W * 0.74, H * 0.74, D * 0.5, W * 0.08, W * 0.03), mCase, 0, 0, -D * 0.6);
      add(shell(W * 0.92, H * 0.1, D * 0.86, W * 0.01, W * 0.008), mDark, 0, -H * 0.54, 0);
      add(shell(sw * 1.05, sh * 1.06, W * 0.02, W * 0.03, W * 0.006), mDark, sx, H * 0.03, F);                                     // round the glass
      for (const [y, h] of [[0.33, 0.2], [0.11, 0.2]]) { add(shell(pw, H * h, W * 0.012, W * 0.006, W * 0.003), mDark, px, H * y, F);
        add(new THREE.CylinderGeometry(W * 0.028, W * 0.032, W * 0.03, 20).rotateX(Math.PI / 2), mPanel, px, H * y, F + W * 0.02); add(new THREE.BoxGeometry(W * 0.006, W * 0.04, W * 0.006), mCase, px, H * y, F + W * 0.037); }
      add(shell(pw, H * 0.42, W * 0.012, W * 0.006, W * 0.003), mPanel, px, -H * 0.22, F); add(new THREE.TorusGeometry(W * 0.075, W * 0.004, 6, 32), mDark, px, -H * 0.2, F + W * 0.008);
      add(new THREE.BoxGeometry(W * 0.045, H * 0.02, W * 0.01), mDark, W * 0.27, -H * 0.455, F + W * 0.002);
      const rows = p.rows | 0, cols = p.cols | 0, n = rows * cols, asp = sw / sh, col = () => ({ value: new THREE.Color() }), f = (x) => (+x).toFixed(4);
      const u = { ball: { value: new THREE.Vector4() }, pad: { value: new THREE.Vector4() }, st: { value: new THREE.Vector4() }, trail: { value: Array.from({ length: TRAIL }, () => new THREE.Vector2()) }, br: { value: new Array(n).fill(1) },
        heart: { value: 1 }, intr: { value: 2 }, beam: { value: 1 }, t: { value: 0 }, bg: col(), fg: col(), lim: { value: new THREE.Color(p.intruderColor) } };
      const game = p.screen === 'breakout';
      const screen = add(new THREE.PlaneGeometry(sw, sh), keep(new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `#define N ${n}\n#define ROWS ${f(rows)}\n#define COLS ${f(cols)}\n#define B0 ${f(p.bricksBottom)}\n#define RH ${f(p.rowHeight)}\n#define PY ${f(p.paddleY)}\n#define ASPECT ${f(asp)}\n` + (game ? FRAG : 'varying vec2 vUv; uniform vec4 ball; uniform vec3 fg; void main(){ gl_FragColor = vec4(fg * ball.w * (1. - .8 * length(vUv - .5)), 1.);\n#include <colorspace_fragment>\n}') })), sx, H * 0.03, F + W * 0.0105);
      screen.castShadow = screen.receiveShadow = false;
      // the pieces: k per brick, only drawn while they fly
      const k = game ? p.shards | 0 : 0, hot = new THREE.Color(), shard = k ? new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), n * k) : null;
      if (shard) { shard.frustumCulled = false; shard.count = 0; for (let i = 0; i < n * k; i++) shard.setColorAt(i, hot); g.add(shard); }
      const h = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
      const cut = new Array(n).fill(null), path = [], base = new THREE.Vector3(...p.position), rot = p.rotation.map((x) => (x * Math.PI) / 180), T = Math.PI * 2;
      const cA = [new THREE.Color(p.bg), new THREE.Color(p.fg)], cB = [new THREE.Color(p.bgB), new THREE.Color(p.fgB)], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), down = new THREE.Vector3();
      return { object: g, dispose() { own.forEach((x) => x.dispose()); shard?.dispose(); },
        anchor() { g.updateWorldMatrix(true, true); return screen.getWorldPosition(new THREE.Vector3()); },
        update(props, dt, t = 0) {
          g.position.set(base.x + props.x, base.y + props.y, base.z + props.z); g.rotation.set(rot[0] + props.tilt * T, rot[1] + props.rotY * T, rot[2] + props.roll * T, 'YXZ');
          const tint = clamp01(props.tint); u.bg.value.copy(cA[0]).lerp(cB[0], tint); u.fg.value.copy(cA[1]).lerp(cB[1], tint); u.t.value = t % 1000;
          u.ball.value.set(num(props.ballX), num(props.ballY), p.trail > 0 ? 1 : 0, Math.max(0, num(props.glow, 1))); u.pad.value.set(num(props.paddleX), num(props.paddleW), clamp01(props.squash), clamp01(props.charge));
          u.st.value.set(clamp01(num(props.power, 1)), Math.max(0, num(props.flash)), Math.max(0, num(props.noise)), p.hot); u.heart.value = clamp01(props.heart); u.intr.value = num(props.intruderX, 2); u.beam.value = Math.max(0, num(props.beam, 1));
          // the ball's path (forgotten when time jumps)
          if (path.length && (t < path[0][0] - 1e-4 || t - path[0][0] > 0.5)) path.length = 0;
          if (!path.length || t > path[0][0]) path.unshift([t, props.ballX, props.ballY]); while (path.length > 2 && t - path[path.length - 1][0] > p.trail + 0.1) path.pop();
          for (let i = 0; i < TRAIL; i++) { const at = t - (p.trail * (i + 1)) / TRAIL; let j = 0; while (j < path.length - 1 && path[j][0] > at) j++; u.trail.value[i].set(path[j]?.[1] ?? 0, path[j]?.[2] ?? 0); }
          // bricks: when each one broke
          const mask = num(props.bricks, -1); let live = 0; down.set(0, -1, 0).applyQuaternion(q.copy(g.quaternion).invert());
          for (let i = 0; i < n; i++) {
            const on = mask < 0 || Math.floor(mask / 2 ** i) % 2 === 1; if (on) cut[i] = null; else if (cut[i] === null || t < cut[i]) cut[i] = dt > 0 && dt < 0.5 ? t : t - 100;
            const a = on ? 0 : t - cut[i]; u.br.value[i] = on ? 1 : a < 0.35 ? 0.95 * Math.exp(-9 * a) : 0;
            if (on || !shard || a > p.shardLife) continue;
            const r = Math.floor(i / cols), c = i - r * cols, bw = sw / cols, bh = p.rowHeight * sh, left = 1 - a / p.shardLife;
            for (let j = 0; j < k; j++) { const s = i * 31 + j, v = p.shardSpeed * W * 0.5;
              pos.set(sx - sw / 2 + (c - (r % 2) * 0.5 + (j + 0.5) / k) * bw + (h(s, 1) - 0.5) * v * 1.5 * a, H * 0.03 - sh / 2 + p.bricksBottom * sh + (r + 0.5) * bh + (0.35 + h(s, 2)) * v * 0.8 * a, F + W * 0.02 + (0.5 + h(s, 3)) * v * 1.1 * a).addScaledVector(down, 1.1 * W * a * a * 0.5);
              q.setFromEuler(e.set(h(s, 4) * 9 * a, h(s, 5) * 9 * a, h(s, 6) * 12 * a)); scl.set((bw / k) * (0.8 + 1.6 * h(s, 7)), bh * (0.3 + 0.35 * h(s, 8)), bh * 0.25).multiplyScalar(Math.min(1, left * 2.5));
              shard.setMatrixAt(live, m4.compose(pos, q, scl)); shard.setColorAt(live++, hot.copy(u.fg.value).multiplyScalar(0.35 + 2.4 * left * left)); }
          }
          if (shard && (live || shard.count)) { shard.count = live; shard.instanceMatrix.needsUpdate = true; shard.instanceColor.needsUpdate = true; }
        } };
    },
  };
}
