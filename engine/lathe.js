// Ludo — "lathe" prefab: a block that turns on a wheel, and the shape that waits inside it.
//
// What is left to take off is a list (see list / shape / carve in expr.js): one number per height, from the foot to the top; 0 = the
// final shape reached, 1 = `bulk` metres of stone still on it. A sheet carves the list; this draws it: rough, hewn stone where nothing
// has touched it, turned clay with the marks of the tool where it has. The final shape shines through (colorCore, with its outline
// drawn), so the player sees how much is too much. The tool is the HUD's ◇, always on the right of the picture, resting on the surface.
// Band by band (carved, a bit mask) the last shell cracks off and shows what is inside.

import * as THREE from 'three';
import { NOISE } from './body.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x || 0));
const rows = (s) => String(s || '').split(';').map((r) => r.trim().split(/[\s,]+/).map(Number)).filter((r) => r.length >= 2 && r.every(Number.isFinite));
const listAt = (l, u) => { if (!Array.isArray(l) || !l.length) return 0; const x = clamp01(u) * (l.length - 1), i = Math.min(l.length - 1, Math.floor(x)), j = Math.min(l.length - 1, i + 1); return l[i] + (l[j] - l[i]) * (x - i); };

export function lathePrefab(P) {
  return {
    label: 'Lathe (a turning block, carved down to the shape inside)', category: 'Effects',
    params: { position: P.vec3([0, 0, 0]), height: P.num(10, 0.1, 200, 0.1), profile: P.text('0 1; 0.5 1.6; 1 0.6'), bulk: P.num(1.5, 0.01, 50, 0.01), bands: P.num(7, 1, 40, 1),
      color: P.color('#7a5a48'), colorB: P.color('#2a1814'), colorCore: P.color('#ff5a3c'), colorReady: P.color('#c8fbff'), roughness: P.num(0.75, 0, 1), rough: P.num(0.5, 0, 2, 0.01),
      toolColor: P.color('#6ff4ff'), warnColor: P.color('#ff2a2a'), toolShade: P.num(0, 0, 1, 0.01), toolSize: P.num(1.4, 0.05, 40, 0.05), chips: P.num(70, 0, 400, 1), seed: P.num(1, 0, 999, 1) },
    // warnColor: the tool's colour while it digs into the figure (make it differ from toolColor) · toolShade: a dark edge round the tool, to read it over its own hue
    // profile: the final shape, "height radius; …" (height 0..1, radius in m) · bulk: metres of stone over it where the list says 1 · bands: into how many it cracks (the bits of carved)
    // rough: how hewn the untouched stone is · chips: pieces in the air
    // cut: the list · carved: bit mask of the bands already open · tool 0..1: the ◇ comes in (0 = not there) · toolY 0..1: its height · press 0..1: 0 = waiting beside the stone, 1 = touching it ·
    // cutting 0..1: it is taking stone off (chips, heat) · gouge 0..1: it digs into the figure · spin: turns · collapse 0..1: the block falls apart · glow: of the shape inside
    props: { cut: [1], carved: 0, tool: 0, toolY: 0.5, press: 0, cutting: 0, gouge: 0, spin: 0, collapse: 0, glow: 1, x: 0, y: 0, z: 0, scale: 1 },
    create({ scene }, p) {
      const R = 84, S = 72, H = p.height, prof = rows(p.profile).sort((a, b) => a[0] - b[0]), base = new THREE.Vector3(...p.position), bands = p.bands | 0;
      const target = (u) => { if (!prof.length) return 1; if (u <= prof[0][0]) return prof[0][1]; for (let i = 0; i < prof.length - 1; i++) { const [a, ra] = prof[i], [b, rb] = prof[i + 1]; if (u <= b) { let k = (u - a) / (b - a || 1); k = k * k * (3 - 2 * k); return ra + (rb - ra) * k; } } return prof[prof.length - 1][1]; };
      let sd = (p.seed * 9301 + 49297) % 233280; const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
      // the hewn stone: slabs of a few heights, each a rough polygon turned its own way
      const slabs = []; for (let u = 0; u < 1;) { const h = 0.05 + rnd() * 0.09, n = 5 + Math.floor(rnd() * 4); slabs.push({ a: u, b: u + h, n, turn: rnd() * 6.28, k: 0.88 + rnd() * 0.3, side: Array.from({ length: n }, () => 0.8 + rnd() * 0.32) }); u += h; }
      const hewn = (u, a) => { const s = slabs.find((q) => u <= q.b) || slabs[slabs.length - 1], w = 6.28318 / s.n, x = ((a + s.turn) % 6.28318 + 6.28318) % 6.28318, i = Math.floor(x / w), mid = (i + 0.5) * w; return s.k * s.side[i % s.n] / Math.cos(x - mid); };
      const N = (R + 1) * (S + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), info = new Float32Array(N * 3), rough = new Float32Array(N), ix = [];
      for (let i = 0; i <= R; i++) for (let j = 0; j <= S; j++) { rough[i * (S + 1) + j] = hewn(i / R, (j / S) * Math.PI * 2); if (i < R && j < S) { const a = i * (S + 1) + j, b = a + S + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('info', new THREE.BufferAttribute(info, 3)); g.setIndex(ix);
      const u = { cA: { value: new THREE.Color(p.color) }, cB: { value: new THREE.Color(p.colorB) }, cCore: { value: new THREE.Color(p.colorCore) }, cReady: { value: new THREE.Color(p.colorReady) }, glow: { value: 1 }, axis: { value: new THREE.Vector3() }, scl: { value: 1 }, bulk: { value: p.bulk }, toolY: { value: 0 }, heat: { value: 0 } };
      const mat = new THREE.MeshStandardMaterial({ roughness: p.roughness, side: THREE.DoubleSide });
      mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { cA: u.cA, cB: u.cB, cCore: u.cCore, cReady: u.cReady, lGlow: u.glow, axis: u.axis, scl: u.scl, bulk: u.bulk, toolY: u.toolY, heat: u.heat });
        sh.vertexShader = 'attribute vec3 info; varying vec3 vInfo, vL, vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vInfo = info; vL = position; vW = (modelMatrix * vec4(position, 1.0)).xyz;');
        sh.fragmentShader = `varying vec3 vInfo, vL, vW; uniform vec3 cA, cB, cCore, cReady, axis; uniform float lGlow, scl, bulk, toolY, heat;\n${NOISE}\n` + sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            if (vInfo.z > 0.5) discard;
            float left = vInfo.x, turned = 1.0 - smoothstep(0.55, 0.95, left / max(0.01, vInfo.y)), nz = f3(vL * 1.6);
            vec3 raw = mix(cB, cA, smoothstep(0.25, 0.7, nz)), clay = mix(cA, cReady * 0.4, 0.5 * (1.0 - smoothstep(0.1, 0.4, left))) * (1.0 + 0.16 * sin(vL.y * 42.0 + 2.0 * nz));
            diffuseColor.rgb = mix(raw, clay, turned);`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            { vec3 fl = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(fl, normal) < 0.0) fl = -fl; normal = normalize(mix(fl, normal, turned)); normal = normalize(normal + 0.16 * turned * cos(vL.y * 42.0) * (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); }`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            { vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float lat = abs(dot(vW - axis, side)) / scl, edge = vInfo.w0;
              float px = fwidth(lat) + 0.02, in1 = smoothstep(edge + px, edge - px * 3.0, lat), over = clamp(left, 0.0, 1.0), ready = 1.0 - smoothstep(0.12, 0.4, left);
              vec3 core = mix(cCore, cReady, ready);
              float body = in1 * (0.10 + 0.34 * (1.0 - over) * (1.0 - 0.55 * ready)) * (0.55 + 0.45 * lat / max(0.01, edge)), ln = (1.0 - smoothstep(0.035, 0.035 + px, abs(lat - edge))) * smoothstep(0.02, 0.1, left);
              float at = exp(-pow((vL.y - toolY) / 0.35, 2.0)) * heat;
              if (gl_FrontFacing) totalEmissiveRadiance += (core * (body + 1.5 * ln) + cReady * ready * 0.06 + vec3(1.0, 0.5, 0.2) * at * 0.7) * lGlow; else diffuseColor.rgb *= 0.35; }`)
          .replaceAll('vInfo.w0', 'vTarget');
        sh.vertexShader = 'attribute float target; varying float vTarget;\n' + sh.vertexShader.replace('vInfo = info;', 'vInfo = info; vTarget = target;'); sh.fragmentShader = 'varying float vTarget;\n' + sh.fragmentShader;
      };
      mat.customProgramCacheKey = () => 'lathe';
      const tgt = new Float32Array(N); for (let i = 0; i <= R; i++) tgt.fill(target(i / R), i * (S + 1), (i + 1) * (S + 1)); g.setAttribute('target', new THREE.BufferAttribute(tgt, 1));
      const stone = new THREE.Mesh(g, mat); stone.castShadow = stone.receiveShadow = true; stone.frustumCulled = false; const all = new THREE.Group(); all.add(stone); scene.add(all);
      // the tool: the ◇→ of the HUD in the world, pointing in, with the line of its height
      const tm = new THREE.MeshBasicMaterial({ color: p.toolColor, fog: false, transparent: true, depthTest: false, depthWrite: false }), tool = new THREE.Group(), s = p.toolSize / 36, bar = p.toolSize * 0.07;
      for (const line of [[[23, 5], [41, 23], [23, 41], [5, 23], [23, 5]], [[41, 23], [15, 23]], [[21, 17], [15, 23], [21, 29]]]) for (let i = 0; i < line.length - 1; i++) {
        const a = new THREE.Vector3((line[i][0] - 5) * s, (23 - line[i][1]) * s, 0), b = new THREE.Vector3((line[i + 1][0] - 5) * s, (23 - line[i + 1][1]) * s, 0), m = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b) + bar, bar, bar), tm);
        m.position.copy(a).add(b).multiplyScalar(0.5); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); m.renderOrder = 20; tool.add(m);   // never hidden by the stone: the player must always see it
      }
      const shadeM = p.toolShade > 0 ? new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, transparent: true, opacity: p.toolShade, depthTest: false, depthWrite: false }) : null;
      if (shadeM) for (const m of [...tool.children]) { const b = new THREE.Mesh(m.geometry, shadeM); b.position.copy(m.position); b.rotation.copy(m.rotation); b.scale.set(1 + bar * 1.4 / m.geometry.parameters.width, 2.6, 1); b.renderOrder = 19; tool.add(b); }
      const beamM = new THREE.MeshBasicMaterial({ color: p.toolColor, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), beam = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05), beamM); tool.add(beam); all.add(tool);
      const cam = { side: new THREE.Vector3(1, 0, 0), q: new THREE.Quaternion() };   // of the last frame drawn: the tool stays on the right of the picture
      stone.onBeforeRender = (r, sc, c) => { if (!c.isPerspectiveCamera) return; cam.side.setFromMatrixColumn(c.matrixWorld, 0).setY(0).normalize(); cam.q.setFromRotationMatrix(c.matrixWorld); placeTool(); tool.updateMatrixWorld(true); };
      // chips (from the tool) and plates (a band's last shell)
      const nC = p.chips | 0, nP = bands * 16, box = new THREE.TetrahedronGeometry(1), bits = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: 0.8 }), Math.max(1, nC + nP)); bits.frustumCulled = false; bits.castShadow = true; all.add(bits);
      const fly = Array.from({ length: nC }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, s: 0, r: rnd() * 6 })), ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), hot = new THREE.Color(p.colorReady), c0 = new THREE.Color();
      const plates = Array.from({ length: nP }, (_, i) => ({ a: rnd() * 6.283, u: (Math.floor(i / 16) + rnd()) / bands, v: 3 + rnd() * 5, up: 1 + rnd() * 5, s: 0.25 + rnd() * 0.5, r: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(9) }));
      for (let i = 0; i < nC + nP; i++) bits.setColorAt(i, c0.copy(ca).lerp(cb, rnd()));
      const openT = new Array(bands).fill(null), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc3 = new THREE.Vector3();
      let cur = { props: null, surf: 1, y: 0 }, next = 0, acc = 0, lastT = null;
      const placeTool = () => { const pr = cur.props; if (!pr) return; const gap = 2.4 * (1 - clamp01(pr.press)); tool.position.copy(cam.side).multiplyScalar(cur.surf + gap - 0.5 * clamp01(pr.gouge)); tool.position.y = cur.y; tool.quaternion.copy(cam.q); beam.scale.x = Math.max(0.01, gap); beam.position.x = -gap / 2; };
      return {
        object: all,
        update(props, dt, t = 0) {
          if (!(props.visible > 0.5) && cur.full) { cur.props = props; lastT = t; for (const f of fly) f.life = 0; return; }   // out of sight: nothing to work out
          cur.props = props; all.position.set(base.x + props.x, base.y + props.y, base.z + props.z); all.scale.setScalar(Math.max(0.001, props.scale)); u.axis.value.copy(all.position); u.scl.value = all.scale.x;
          stone.rotation.y = props.spin * Math.PI * 2; u.glow.value = Math.max(0, props.glow); const cv = Math.max(0, Math.floor(props.carved || 0)), co = clamp01(props.collapse), open = (b) => Math.floor(cv / 2 ** b) % 2 === 1;
          for (let b = 0; b < bands; b++) { if (!open(b)) openT[b] = null; else if (openT[b] === null || t < openT[b]) openT[b] = t; }
          const rad = (i) => { const h = i / R, k = listAt(props.cut, h); return [tgt[i * (S + 1)] + Math.max(0, k) * p.bulk, k]; };
          for (let i = 0; i <= R; i++) {
            const h = i / R, [r, k] = rad(i), r1 = rad(Math.min(R, i + 1))[0], r0 = rad(Math.max(0, i - 1))[0], sl = (r1 - r0) / (H * (i && i < R ? 2 : 1) / R), nl = 1 / Math.hypot(1, sl), full = Math.max(0.6, listAt(cur.full, h) || k || 1), raw = p.rough * clamp01((k / full - 0.55) / 0.4), b = Math.min(bands - 1, Math.floor(h * bands)), out = openT[b] !== null || co > 0.02 ? 1 : 0;
            for (let j = 0; j <= S; j++) { const n = i * (S + 1) + j, a = (j / S) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), rr = i === 0 || i === R ? 0 : r * (1 + raw * (rough[n] - 1)), o = n * 3; pos[o] = x * rr; pos[o + 1] = (i === 0 ? 1 / R : i === R ? 1 - 1 / R : h) * H; pos[o + 2] = z * rr; nor[o] = x * nl; nor[o + 1] = i === R ? 1 : i === 0 ? -1 : -sl * nl; nor[o + 2] = z * nl; info[o] = k; info[o + 1] = full; info[o + 2] = out; }
          }
          g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.info.needsUpdate = true;
          const ty = clamp01(props.toolY); cur.y = ty * H; const inOpen = openT[Math.min(bands - 1, Math.floor(ty * bands))] !== null; cur.surf = target(ty) + (inOpen ? 0 : Math.max(0, listAt(props.cut, ty)) * p.bulk);
          tool.visible = props.tool > 0.01; tm.opacity = beamM.opacity = clamp01(props.tool); beamM.opacity *= 0.55; if (shadeM) shadeM.opacity = p.toolShade * clamp01(props.tool); tool.scale.setScalar((0.6 + 0.4 * clamp01(props.tool)) * (1 + 0.12 * clamp01(props.press)));
          tm.color.set(p.toolColor).multiplyScalar(1 + 1.2 * clamp01(props.cutting)); if (props.gouge > 0.02) tm.color.lerp(c0.set(p.warnColor), clamp01(props.gouge * 2)); u.toolY.value = cur.y; u.heat.value += (clamp01(props.cutting) - u.heat.value) * Math.min(1, dt * 14);
          placeTool(); if (props.cutting > 0 || props.gouge > 0) { tool.position.y += 0.05 * Math.sin(t * 95); tool.position.addScaledVector(cam.side, 0.04 * Math.sin(t * 71)); }
          // chips
          if (lastT !== null && Math.abs(t - lastT) > 0.5) for (const f of fly) f.life = 0; lastT = t; acc += dt * 62 * clamp01(Math.max(props.cutting, props.gouge));
          while (acc >= 1 && nC) { acc--; const f = fly[next++ % nC]; f.p.copy(cam.side).multiplyScalar(cur.surf); f.p.y = cur.y; f.v.copy(cam.side).multiplyScalar(1.5 + Math.random() * 4); f.v.x += (Math.random() - 0.5) * 5; f.v.z += (Math.random() - 0.5) * 5; f.v.y = 1.5 + Math.random() * 5; f.life = 1.1; f.s = 0.07 + Math.random() * 0.17; }
          fly.forEach((f, i) => { if (f.life > 0) { f.life -= dt; f.v.y -= 16 * dt; f.p.addScaledVector(f.v, dt); } e.set(f.r + f.life * 9, f.r * 2 + f.life * 7, 0); m4.compose(f.p, q.setFromEuler(e), sc3.setScalar(f.life > 0 ? f.s * Math.min(1, f.life * 3) : 0)); bits.setMatrixAt(i, m4); });
          plates.forEach((w, i) => { const b = Math.floor(i / 16), k = co > 0.02 ? co * 1.6 : openT[b] === null ? -1 : t - openT[b], on = k >= 0 && k < 2.2, r = target(w.u) + 0.15; if (on) { v.set(Math.cos(w.a), 0, Math.sin(w.a)).multiplyScalar(r + w.v * k); v.y = w.u * H + w.up * k - 5 * k * k; e.set(w.r.x * k, w.a + w.r.y * k, w.r.z * k); q.setFromEuler(e); } else v.set(0, 0, 0); m4.compose(v, q, sc3.set(w.s, w.s * 1.3, w.s * 0.3).multiplyScalar(on ? Math.min(1, (2.2 - k) * 1.5) : 0)); bits.setMatrixAt(nC + i, m4); });
          bits.instanceMatrix.needsUpdate = true;
          if (!cur.full || (Array.isArray(props.cut) && props.cut.some((x, i) => x > (cur.full[i] ?? 0) + 1e-6))) cur.full = Array.isArray(props.cut) ? [...props.cut] : [1];   // how it was before the first touch
        },
        reset() { cur.full = null; acc = 0; for (const f of fly) f.life = 0; openT.fill(null); },
        anchor(part) { return part === 'head' ? tool.getWorldPosition(new THREE.Vector3()) : all.position.clone().add(new THREE.Vector3(0, H * all.scale.y * 0.5, 0)); },
      };
    },
  };
}
