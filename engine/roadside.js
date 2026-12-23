// Ludo — what stands along an elevated highway: parapets, a wire fence that leans in at the top, lamp posts, sign gantries,
// the slab and its pillars, and lane paint. It has no asphalt of its own: put it over a `road` or a `street` (alleys 1 = no buildings).

import * as THREE from 'three';

const UNIT = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), CHUNK = 120, STEP = 5;   // long pieces are cut every STEP metres, so they follow frame.bend / coil / twist with the road

/** Collects boxes and quads (position, normal, colour) and turns them into one geometry. */
function solids() {
  const pos = [], nor = [], col = [], v = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    box(x, y, z, w, h, d, c, rx = 0, rz = 0) {
      q.setFromEuler(e.set(rx, 0, rz)); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, h, d)); const P = UNIT.attributes.position, N = UNIT.attributes.normal;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); n.fromBufferAttribute(N, i).applyQuaternion(q); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); }
    },
    /** A long beam along z from z0 to z1 (no end caps), centred on x, y. */
    beam(x, y, z0, z1, w, h, c) {
      const N = Math.max(1, Math.round((z1 - z0) / STEP)), a = x - w / 2, b = x + w / 2, l = y - h / 2, u = y + h / 2;
      for (let i = 0; i < N; i++) { const p = z0 + ((z1 - z0) * i) / N, q2 = z0 + ((z1 - z0) * (i + 1)) / N;
        for (const [x0, y0, x1, y1, nx, ny] of [[a, u, b, u, 0, 1], [b, u, b, l, 1, 0], [b, l, a, l, 0, -1], [a, l, a, u, -1, 0]]) for (const [X, Y, Z] of [[x0, y0, p], [x0, y0, q2], [x1, y1, q2], [x0, y0, p], [x1, y1, q2], [x1, y1, p]]) { pos.push(X, Y, Z); nor.push(nx, ny, 0); col.push(c.r, c.g, c.b); } }
    },
    /** A bar between two points of the same z (or along any direction): thickness w. */
    bar(ax, ay, bx, by, z, w, c) { const l = Math.hypot(bx - ax, by - ay); this.box((ax + bx) / 2, (ay + by) / 2, z, w, l, w, c, 0, -Math.atan2(bx - ax, by - ay)); },
    paint(x, y, z0, z1, w, c) { const a = x - w / 2, b = x + w / 2; for (const [px, pz] of [[a, z0], [a, z1], [b, z1], [a, z0], [b, z1], [b, z0]]) { pos.push(px, y, pz); nor.push(0, 1, 0); col.push(c.r, c.g, c.b); } },
    get empty() { return !pos.length; },
    geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; },
  };
}

function wireTexture() {   // one square of woven wire
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

function signTexture(texts, back, ink) {   // one row per sign: white border, big letters
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H * texts.length; const x = c.getContext('2d');
  texts.forEach((t, i) => { const y = i * H; x.fillStyle = back; x.fillRect(0, y, W, H); x.strokeStyle = ink; x.lineWidth = 8; x.strokeRect(12, y + 12, W - 24, H - 24); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    const [big, small] = t.split('|'); let s = 120; do { x.font = `700 ${s}px "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif`; s -= 6; } while (x.measureText(big).width > W - 70 && s > 30); x.fillText(big, W / 2, y + (small ? 104 : 132)); if (small) { x.font = '600 48px sans-serif'; x.fillText(small, W / 2, y + 202); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function roadsidePrefab(P) {
  const SIDES = ['none', 'left', 'right', 'both'];
  return {
    label: 'Roadside (highway parapets, fence, lamps, sign gantries, pillars)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), length: P.num(400, 5, 5000, 1), width: P.num(12, 2, 60, 0.1),
      wall: P.num(1, 0, 6, 0.05), wallColor: P.color('#bdb6b2'), capColor: P.color('#d8d2cc'), handrail: P.select('left', SIDES),
      fence: P.select('right', SIDES), fenceHeight: P.num(2.6, 0.3, 12, 0.1), fenceLean: P.num(0.9, -3, 3, 0.05), fencePitch: P.num(3, 0.5, 20, 0.1), fenceColor: P.color('#6d6478'), wire: P.num(0.35, 0, 1, 0.01),
      lamps: P.num(36, 0, 500, 1), lampSide: P.select('left', SIDES), lampHeight: P.num(8.5, 2, 30, 0.1), lampArm: P.num(2.6, 0, 10, 0.1), lampColor: P.color('#8d8c96'), lampLight: P.color('#ffe2b0'),
      gantries: P.num(0, 0, 3000, 5), gantryStart: P.num(120, 0, 5000, 1), gantryHeight: P.num(7, 3, 20, 0.1), signText: P.text('出口|EXIT 2 km,渋谷|Shibuya,新宿|Shinjuku'), signColor: P.color('#1f6a4c'), signInk: P.color('#f4f6f2'),
      lanes: P.num(2, 0, 8, 1), dash: P.num(6, 0.5, 40, 0.5), dashGap: P.num(9, 0, 60, 0.5), laneColor: P.color('#e9e4d6'),
      deck: P.num(1.6, 0, 20, 0.1), piers: P.num(40, 0, 500, 1), pierDepth: P.num(24, 0.5, 300, 0.5) },
    // It runs along +z from position; left / right as seen driving along it (left = +x) · width: between the two parapets' inner faces
    // handrail: a steel rail on top of the parapet · fenceLean: how far the fence's top leans over the road (m) · wire: how visible its mesh is
    // lamps, gantries, piers: one every so many metres (0 = none) · signText: signs in turn, "big|small", separated by commas · lanes: dashed lines between that many lanes
    // deck: depth of the slab under the road · props glow: brightness of the lamps · x/y/z offset
    props: { glow: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const group = new THREE.Group(), base = new THREE.Vector3(...p.position); scene.add(group);
      const C = (h) => new THREE.Color(h), hw = p.width / 2, on = (v, s) => v === 'both' || v === (s > 0 ? 'left' : 'right'), T = 0.32;
      const cW = C(p.wallColor), cC = C(p.capColor), cJ = cW.clone().multiplyScalar(0.62), cF = C(p.fenceColor), cL = C(p.lampColor), cD = cW.clone().multiplyScalar(0.8), cLane = C(p.laneColor);
      const mSolid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, userData: { noRim: true } }), mPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, userData: { noRim: true } });
      const mLamp = new THREE.MeshBasicMaterial({ vertexColors: true }), cGlow = C(p.lampLight);
      const wire = p.wire > 0 && p.fence !== 'none' ? wireTexture() : null, mWire = wire && new THREE.MeshBasicMaterial({ map: wire, color: cF.clone().multiplyScalar(0.8), transparent: true, opacity: p.wire, depthWrite: false, side: THREE.DoubleSide });
      const every = (step, z0, z1, first, fn) => { if (!(step > 0)) return; for (let k = Math.max(0, Math.ceil((z0 - first) / step)), z = first + k * step; z < z1; z = first + ++k * step) fn(z, k); };
      const texts = String(p.signText || '').split(',').map((s) => s.trim()).filter(Boolean), signTex = p.gantries > 0 && texts.length ? signTexture(texts, p.signColor, p.signInk) : null, mSign = signTex && new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 });
      const add = (g, m, shadow) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = shadow; group.add(o); return o; };
      const lamp = solids(), paint = solids(), sp = [], su = [];   // a few triangles each: one mesh for the whole road (cut in stretches they would only be more draw calls)
      for (let z0 = 0; z0 < p.length; z0 += CHUNK) {
        const z1 = Math.min(p.length, z0 + CHUNK), b = solids(), wp = [], wu = [];
        for (const s of [1, -1]) {
          const x = s * (hw + T / 2);
          if (p.wall > 0) {
            b.beam(x, p.wall / 2, z0, z1, T, p.wall, cW); b.beam(x, p.wall + 0.05, z0, z1, T + 0.12, 0.1, cC); b.beam(s * (hw - 0.03), 0.16, z0, z1, 0.1, 0.32, cD);
            every(10, z0, z1, 5, (z) => b.box(s * (hw - 0.005), p.wall / 2, z, 0.02, p.wall, 0.05, cJ));
          }
          const y0 = p.wall + (p.wall > 0 ? 0.1 : 0);
          if (on(p.handrail, s)) { b.beam(x, y0 + 0.42, z0, z1, 0.09, 0.09, cF); b.beam(x, y0 + 0.2, z0, z1, 0.05, 0.05, cF); every(2.5, z0, z1, 1, (z) => b.box(x, y0 + 0.21, z, 0.07, 0.42, 0.07, cF)); }
          if (on(p.fence, s)) {
            const h = p.fenceHeight, yb = y0 + h * 0.7, xt = x - s * p.fenceLean, yt = y0 + h;
            every(p.fencePitch, z0, z1, 0, (z) => { b.box(x, y0 + h * 0.35, z, 0.09, h * 0.7, 0.09, cF); b.bar(x, yb, xt, yt, z, 0.08, cF); });
            for (const f of [0.02, 0.24, 0.47, 0.7]) b.beam(x, y0 + h * f, z0, z1, 0.045, 0.045, cF);
            b.beam((x + xt) / 2, (yb + yt) / 2, z0, z1, 0.035, 0.035, cF); b.beam(xt, yt, z0, z1, 0.05, 0.05, cF);
            if (mWire) { let u = 0; for (const [ax, ay, bx, by] of [[x, y0, x, yb], [x, yb, xt, yt]]) { const l = Math.hypot(bx - ax, by - ay) / 0.3; for (let za = z0; za < z1 - 1e-6; za += STEP) { const zb = Math.min(z1, za + STEP), A = za / 0.3, L = zb / 0.3; for (const [X, Y, Z, U, V] of [[ax, ay, za, A, u], [ax, ay, zb, L, u], [bx, by, zb, L, u + l], [ax, ay, za, A, u], [bx, by, zb, L, u + l], [bx, by, za, A, u + l]]) { wp.push(X, Y, Z); wu.push(U, V); } } u += l; } }
          }
          if (on(p.lampSide, s)) every(p.lamps, z0, z1, p.lamps / 2, (z) => {   // a pole that bends over the road
            const X = s * (hw + T + 0.18), H = p.lampHeight, A = p.lampArm; b.box(X, H * 0.44 - 0.4, z, 0.17, H * 0.88 + 0.8, 0.17, cL); b.box(X, p.wall * 0.5, z, 0.34, p.wall + 0.5, 0.34, cL);
            const pts = [[0, 0.88], [0.1, 0.95], [0.36, 0.99], [0.8, 1]]; for (let i = 0; i < 3; i++) b.bar(X - s * A * pts[i][0], H * pts[i][1], X - s * A * pts[i + 1][0], H * pts[i + 1][1], z, 0.12, cL);
            b.box(X - s * A * 0.95, H + 0.03, z, A * 0.34, 0.14, 0.34, cL); lamp.box(X - s * A * 0.95, H - 0.06, z, A * 0.28, 0.06, 0.26, cGlow); });
        }
        if (p.deck > 0) { b.beam(0, -p.deck / 2 - 0.12, z0, z1, p.width + 2 * T + 0.3, p.deck, cD);
          every(p.piers, z0, z1, p.piers / 2, (z) => { b.box(0, -p.deck - 0.7, z, p.width * 0.86, 1.2, 2, cD); b.box(0, -p.deck - 1.2 - p.pierDepth / 2, z, 2.6, p.pierDepth, 1.8, cD); }); }
        if (p.lanes > 1) every(p.dash + p.dashGap, z0, z1, 0, (z) => { for (let i = 1; i < p.lanes; i++) paint.paint(-hw + (p.width * i) / p.lanes, 0.012, z, Math.min(p.length, z + p.dash), 0.15, cLane); });
        if (signTex) every(p.gantries, z0, z1, p.gantryStart, (z, k) => {
          const H = p.gantryHeight, X = hw + T + 0.3; for (const s of [1, -1]) b.box(s * X, H / 2, z, 0.4, H, 0.4, cL);
          for (const y of [H, H - 0.9]) b.box(0, y, z, 2 * X, 0.2, 0.2, cL); for (let x = -X + 1; x < X; x += 1.4) b.box(x, H - 0.45, z, 0.08, 0.9, 0.08, cL);
          const w = Math.min(4.6, hw * 0.72), h = w / 2; for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(w, h), i = (k * 2 + (s > 0 ? 0 : 1)) % texts.length, uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / texts.length);
            const f = g.rotateY(Math.PI).translate(s * hw * 0.46, H - 0.45, z - 0.2).toNonIndexed(); sp.push(...f.attributes.position.array); su.push(...f.attributes.uv.array); g.dispose(); f.dispose(); b.box(s * hw * 0.46, H - 0.45, z - 0.13, w + 0.1, h + 0.1, 0.08, cL); }
        });
        if (!b.empty) add(b.geometry(), mSolid, true);
        if (wp.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2)); add(g, mWire, false); }
      }
      if (!lamp.empty) add(lamp.geometry(), mLamp, false); if (!paint.empty) add(paint.geometry(), mPaint, false).receiveShadow = true;
      if (sp.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sp.map((v, i) => i % 3 === 2 ? -1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); add(g, mSign, false); }
      return { object: group, update(props) { group.position.set(base.x + props.x, base.y + props.y, base.z + props.z); mLamp.color.setScalar(Math.max(0, props.glow)); }, anchor: () => group.position.clone(),
        dispose() { group.traverse((o) => o.geometry?.dispose()); for (const m of [mSolid, mPaint, mLamp, mWire, mSign]) m?.dispose(); wire?.dispose(); signTex?.dispose(); } };
    },
  };
}

export function scaffoldPrefab(P) {
  return {
    label: 'Scaffolding (tubes, braces and planks)', category: 'Architecture',
    params: { position: P.vec3([0, 0, 0]), turn: P.num(0, -180, 180, 1), size: P.vec3([12, 10, 3]), bay: P.num(2, 0.5, 10, 0.1), level: P.num(1.9, 0.5, 10, 0.1), tube: P.num(0.07, 0.01, 1, 0.01), planks: P.num(0.4, 0, 1, 0.01), braces: P.num(0.4, 0, 1, 0.01),
      ragged: P.num(0.3, 0, 1, 0.01), color: P.color('#9a6a4a'), plankColor: P.color('#a88a64'), seed: P.num(1, 0, 999, 1) },
    // position: the middle of its foot · size: width, height, depth (m) · bay / level: distance between uprights and between floors · planks, braces: share of bays with them · ragged: how uneven its top is
    props: { x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const [W, H, D] = p.size, b = solids(), c = new THREE.Color(p.color), cp = new THREE.Color(p.plankColor), nx = Math.max(1, Math.round(W / p.bay)), ny = Math.max(1, Math.round(H / p.level)), t = p.tube, bw = W / nx, bh = H / ny;
      let s = p.seed * 7919 + 17; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280), top = Array.from({ length: nx + 1 }, () => ny - Math.floor(r() * p.ragged * ny * 0.7));
      for (let i = 0; i <= nx; i++) for (const z of [-D / 2, D / 2]) { const h = top[i] * bh + 0.9; b.box(-W / 2 + i * bw, h / 2, z, t, h, t, c); }
      for (let i = 0; i <= nx; i++) for (let j = 1; j <= top[i]; j++) b.box(-W / 2 + i * bw, j * bh, 0, t, t, D, c);
      for (let i = 0; i < nx; i++) for (let j = 1; j <= Math.min(top[i], top[i + 1]); j++) { const x = -W / 2 + (i + 0.5) * bw;
        for (const z of [-D / 2, D / 2]) { b.box(x, j * bh, z, bw, t, t, c); b.box(x, j * bh + 0.9 * Math.min(1, bh / 1.9), z, bw, t * 0.8, t * 0.8, c); }
        if (r() < p.planks) b.box(x, j * bh + t, 0, bw * 0.98, 0.05, D * 0.9, cp);
        if (r() < p.braces) { const f = r() < 0.5 ? 1 : -1; b.bar(x - (f * bw) / 2, (j - 1) * bh, x + (f * bw) / 2, j * bh, D / 2 + t, t * 0.8, c); } }
      const mesh = new THREE.Mesh(b.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2, userData: { noRim: true } })), base = new THREE.Vector3(...p.position); mesh.castShadow = true; mesh.rotation.y = (p.turn * Math.PI) / 180; scene.add(mesh);
      return { object: mesh, update(props) { mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); }, anchor: () => mesh.position.clone() };
    },
  };
}
