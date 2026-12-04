// Beast Runtime — Prefab library (what a designer can place in a scene)
//
// Each prefab declares:
//   params  editable in the Studio inspector (changing one rebuilds the entity)
//   props   runtime values other parts of the piece drive through bindings (e.g. sky.dawn)
// Adding a new prefab type is engine work (code); using, combining and tuning them is design work.

import * as THREE from 'three';
import { Mannequin } from './mannequin.js';

const P = {
  num: (d, min, max, step = 0.01) => ({ type: 'number', default: d, min, max, step }),
  color: (d) => ({ type: 'color', default: d }),
  vec3: (d) => ({ type: 'vec3', default: d }),
  bool: (d) => ({ type: 'bool', default: d }),
  select: (d, options) => ({ type: 'select', default: d, options }),
  entity: (d = '', of = null) => ({ type: 'entity', default: d, of }),
};
const lerp = (a, b, k) => a + (b - a) * k;
const v3 = (a) => new THREE.Vector3(...(a || [0, 0, 0]));

export const PREFABS = {
  sky: {
    label: 'Sky (night ↔ dawn)', category: 'Environment',
    params: { nightTop: P.color('#010305'), nightHorizon: P.color('#05101a'), dawnTop: P.color('#1a1229'), dawnHorizon: P.color('#d95c38'),
      sunColor: P.color('#ffa066'), sunDirection: P.vec3([0, 0.02, -1]), sunRise: P.num(0.05, 0, 0.5) },
    props: { dawn: 0 },
    create({ scene }, p) {
      const u = { dawn: { value: 0 }, sunDir: { value: v3(p.sunDirection).normalize() }, nT: { value: new THREE.Color(p.nightTop) }, nH: { value: new THREE.Color(p.nightHorizon) },
        dT: { value: new THREE.Color(p.dawnTop) }, dH: { value: new THREE.Color(p.dawnHorizon) }, sun: { value: new THREE.Color(p.sunColor) } };
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform float dawn; uniform vec3 sunDir, nT, nH, dT, dH, sun; varying vec3 vDir;
          void main(){ float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(mix(nH, dH, dawn), mix(nT, dT, dawn), pow(h, 0.45));
            float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
            c += sun * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.5) * dawn;
            gl_FragColor = vec4(c, 1.0); }`,
      }));
      scene.add(mesh);
      const base = v3(p.sunDirection);
      return { object: mesh, update(props) { u.dawn.value = props.dawn; u.sunDir.value.set(base.x, base.y + p.sunRise * props.dawn, base.z).normalize(); } };
    },
  },

  sea: {
    label: 'Sea (turbulent shader)', category: 'Environment',
    params: { deep: P.color('#04121a'), crest: P.color('#175459'), vein: P.color('#730d14'), veinAmount: P.num(0.85, 0, 1),
      dawnTint: P.color('#4d1f0f'), scale: P.num(0.06, 0.005, 0.3, 0.005), speed: P.num(0.06, 0, 1), size: P.num(1600, 100, 4000, 50) },
    props: { dawn: 0, veinGlow: 1 },   // veinGlow: brightness of the red veins (pulse it with the music)
    create({ scene }, p) {
      const mat = new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, dawn: { value: 0 }, glow: { value: 1 }, deep: { value: new THREE.Color(p.deep) },
          crest: { value: new THREE.Color(p.crest) }, vein: { value: new THREE.Color(p.vein) }, veinAmt: { value: p.veinAmount }, tint: { value: new THREE.Color(p.dawnTint) },
          sc: { value: p.scale }, sp: { value: p.speed } }]),
        vertexShader: `varying vec3 vW;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
        fragmentShader: `uniform float time, dawn, veinAmt, sc, sp, glow; uniform vec3 deep, crest, vein, tint; varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i=0;i<5;i++){ v += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return v; }
void main(){ vec2 p = vW.xz * sc; float t = time*sp;
  float n = fbm(p + vec2(t, -t*0.7) + fbm(p*0.7 - t)*1.6);
  vec3 base = mix(deep, crest, smoothstep(0.35,0.85,n));
  float v = 1.0 - smoothstep(0.0, 0.035, abs(n - 0.52));
  base = mix(base, vein * glow, v*veinAmt);
  base += tint * dawn * smoothstep(0.4,0.9,n);
  gl_FragColor = vec4(base, 1.0);
#include <fog_fragment>
}`,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.size, p.size), mat);
      mesh.rotation.x = -Math.PI / 2; scene.add(mesh);
      return { object: mesh, update(props, dt, t) { mat.uniforms.dawn.value = props.dawn; mat.uniforms.time.value = t; mat.uniforms.glow.value = Math.max(0, props.veinGlow); } };
    },
  },

  fog: {
    label: 'Fog', category: 'Environment',
    params: { nightColor: P.color('#061015'), dawnColor: P.color('#3a2328'), nightDensity: P.num(0.0075, 0, 0.05, 0.0005), dawnDensity: P.num(0.0045, 0, 0.05, 0.0005) },
    props: { dawn: 0 },
    create({ scene }, p) {
      const fog = new THREE.FogExp2(p.nightColor, p.nightDensity); scene.fog = fog;
      const a = new THREE.Color(p.nightColor), b = new THREE.Color(p.dawnColor);
      return { object: null, update(props) { fog.color.copy(a).lerp(b, props.dawn); fog.density = lerp(p.nightDensity, p.dawnDensity, props.dawn); }, dispose() { if (scene.fog === fog) scene.fog = null; } };
    },
  },

  steppedTower: {
    label: 'Stepped tower (brutalist)', category: 'Architecture',
    params: { position: P.vec3([0, -4, -120]), levels: P.num(16, 1, 60, 1), baseWidth: P.num(34, 2, 200, 0.5), shrink: P.num(1.7, 0, 10, 0.1),
      levelHeight: P.num(6.5, 0.5, 30, 0.5), color: P.color('#6d0f1b'), windowColor: P.color('#ff8a7a'), windowsEvery: P.num(2, 0, 10, 1) },
    // glow: window brightness multiplier · emissive: the concrete itself glows (0..1)
    props: { glow: 1, emissive: 0 },
    create({ scene }, p) {
      const g = new THREE.Group(); g.position.copy(v3(p.position)); scene.add(g);
      const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.95, emissive: p.color, emissiveIntensity: 0 }), win = new THREE.MeshBasicMaterial({ color: p.windowColor });
      const winBase = new THREE.Color(p.windowColor);
      for (let i = 0; i < p.levels; i++) {
        const w = Math.max(1, p.baseWidth - i * p.shrink), d = w * (i % 2 ? 0.86 : 1);
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, p.levelHeight, d), mat);
        m.position.y = i * p.levelHeight + p.levelHeight / 2; m.rotation.y = (i % 3) * 0.06; g.add(m);
        if (p.windowsEvery && i % p.windowsEvery === 0) { const r = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.25, 0.2), win); r.position.set(0, m.position.y + 1.2, d / 2 + 0.11); g.add(r); }
      }
      return { object: g, update(props) { win.color.copy(winBase).multiplyScalar(Math.max(0, props.glow)); mat.emissiveIntensity = Math.max(0, props.emissive); } };
    },
  },

  causeway: {
    label: 'Stepped causeway', category: 'Architecture',
    params: { start: P.vec3([0, 0, -100]), slabs: P.num(70, 1, 400, 1), slabLength: P.num(3.2, 0.5, 20, 0.1), width: P.num(5.2, 1, 40, 0.1),
      stepWidth: P.num(1, 0, 10, 0.1), color: P.color('#7e5258'), height: P.num(0.5, 0.05, 5, 0.05) },
    props: { glow: 0 },   // glow: the stone lights up (0..1) — e.g. on the kick
    create({ scene }, p) {
      const cmat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.92, emissive: p.color, emissiveIntensity: 0 });
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cmat, p.slabs * 2);
      mesh.receiveShadow = true;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s0 = v3(p.start);
      for (let i = 0; i < p.slabs; i++) {
        const z = s0.z + i * p.slabLength, w = p.width + (i % 2) * p.stepWidth;
        m4.compose(new THREE.Vector3(s0.x, s0.y + p.height / 2, z), q, new THREE.Vector3(w, p.height, p.slabLength)); mesh.setMatrixAt(i * 2, m4);
        // Side step: its top sits 6 cm above sea level (y=0) — a top face exactly at 0 z-fights with the sea and "pops".
        m4.compose(new THREE.Vector3(s0.x, s0.y - 0.24, z), q, new THREE.Vector3(w + 3.3 - (i % 3) * 0.9, 0.6, p.slabLength * 0.94)); mesh.setMatrixAt(i * 2 + 1, m4);
      }
      scene.add(mesh);
      return { object: mesh, update(props) { cmat.emissiveIntensity = Math.max(0, props.glow); } };
    },
  },

  path: {
    label: 'Path (straight line)', category: 'Motion',
    params: { start: P.vec3([0, 0.5, -70]), direction: P.vec3([0, 0, 1]), show: P.bool(false) },
    props: {},
    create({ scene }, p) {
      const o = v3(p.start), d = v3(p.direction).normalize();
      let line = null;
      if (p.show) { line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([o, o.clone().addScaledVector(d, 200)]), new THREE.LineBasicMaterial({ color: 0x00ffaa })); scene.add(line); }
      return { object: line, at: (dist, out = new THREE.Vector3()) => out.copy(o).addScaledVector(d, dist), heading: Math.atan2(d.x, d.z) };
    },
  },

  character: {
    label: 'Character (humanoid placeholder)', category: 'Characters',
    params: { skin: P.color('#d9bfae'), scale: P.num(1, 0.3, 3), headwear: P.select('none', ['none', 'blindfold', 'mask']), headwearColor: P.color('#1a1a1a'),
      eyeColor: P.color('#ff2a2a'), path: P.entity('', 'path'), start: P.num(30, -1000, 1000, 0.5), leader: P.entity('', 'character') },
    // speed: m/s along the path (no leader) · offset: metres relative to the leader · run: -1 = automatic from speed
    props: { speed: 0, offset: 0, run: -1, turn: 0, caught: 0, reach: 0, lateral: 0, lift: 0 },   // lateral: metres to the right of the path · lift: metres up
    create({ scene, entities }, p) {
      const m = new Mannequin({ skin: new THREE.MeshStandardMaterial({ color: p.skin, roughness: 0.78 }), scale: p.scale,
        headwear: p.headwear === 'none' ? null : p.headwear, headwearMat: new THREE.MeshStandardMaterial({ color: p.headwearColor, roughness: 0.8 }), eyeColor: p.eyeColor });
      scene.add(m.root);
      const inst = {
        object: m.root, dist: p.start, vel: 0,
        reset() { inst.dist = p.start; inst.vel = 0; },
        step(props, dt) {                        // simulation (also during fast-forward)
          const before = inst.dist;
          const lead = p.leader && entities.get(p.leader)?.inst;
          if (lead) inst.dist = lead.dist + props.offset; else inst.dist += props.speed * dt;
          inst.vel = dt > 0 ? (inst.dist - before) / dt : inst.vel;
          m.stride(Math.abs(inst.dist - before), p.scale * 1.6);
          inst.place(props);
        },
        place(props) {                           // position on the path (needed by shots during simulation too)
          const path = entities.get(p.path)?.inst;
          if (path) {
            path.at(inst.dist, m.root.position); m.root.rotation.y = path.heading + Math.PI * props.turn;
            m.root.position.x += Math.cos(path.heading) * (props.lateral || 0); m.root.position.z -= Math.sin(path.heading) * (props.lateral || 0);
            m.root.position.y += props.lift || 0;
          }
        },
        update(props, dt, t) {                   // presentation
          inst.place(props);
          const run = props.run >= 0 ? props.run : Math.min(1, Math.abs(inst.vel) / 6);
          m.pose({ run, caught: props.caught, reach: props.reach, time: t });
        },
        anchor(part = 'root') {
          if (part === 'head') return m.head.getWorldPosition(new THREE.Vector3());
          if (part === 'chest') return m.neck.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.2, 0));
          return m.root.position.clone();
        },
      };
      return inst;
    },
  },

  hemiLight: {
    label: 'Ambient light (hemisphere)', category: 'Lights',
    params: { sky: P.color('#2b5561'), ground: P.color('#070707'), intensity: P.num(0.9, 0, 10) },
    props: { intensity: -1 },
    create({ scene }, p) { const l = new THREE.HemisphereLight(p.sky, p.ground, p.intensity); scene.add(l); return { object: l, update(props) { l.intensity = props.intensity >= 0 ? props.intensity : p.intensity; } }; },
  },

  moonLight: {
    label: 'Key light (follows a target, night ↔ dawn)', category: 'Lights',
    params: { target: P.entity('', 'character'), nightColor: P.color('#9cc3d6'), dawnColor: P.color('#ffa070'), nightIntensity: P.num(1.6, 0, 20), dawnIntensity: P.num(2.6, 0, 20),
      nightOffset: P.vec3([18, 26, 14]), dawnOffset: P.vec3([0, 10, -40]), shadows: P.bool(true) },
    props: { dawn: 0 },
    create({ scene, entities }, p) {
      const l = new THREE.DirectionalLight(p.nightColor, p.nightIntensity);
      if (p.shadows) {
        l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 80 });
        l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03;   // no shadow acne flicker on large flat surfaces
      }
      scene.add(l, l.target);
      const a = new THREE.Color(p.nightColor), b = new THREE.Color(p.dawnColor), on = v3(p.nightOffset), od = v3(p.dawnOffset);
      return { object: l, update(props) {
        const tgt = entities.get(p.target)?.inst?.anchor?.('root') || new THREE.Vector3();
        l.color.copy(a).lerp(b, props.dawn); l.intensity = lerp(p.nightIntensity, p.dawnIntensity, props.dawn);
        l.position.copy(tgt).add(on.clone().lerp(od, props.dawn)); l.target.position.copy(tgt);
      } };
    },
  },

  spotLight: {
    label: 'Spot light (from one entity onto another)', category: 'Lights',
    params: { from: P.entity(''), to: P.entity(''), offset: P.vec3([0, 4, -3]), color: P.color('#ff3040'), intensity: P.num(60, 0, 2000), distance: P.num(40, 0, 500), angle: P.num(0.6, 0.05, 1.5) },
    props: { intensity: -1 },
    create({ scene, entities }, p) {
      const l = new THREE.SpotLight(p.color, p.intensity, p.distance, p.angle, 0.6, 1.2); scene.add(l, l.target);
      return { object: l, update(props) {
        const f = entities.get(p.from)?.inst?.anchor?.('root'), t = entities.get(p.to)?.inst?.anchor?.('root');
        if (f) l.position.copy(f).add(v3(p.offset)); if (t) l.target.position.copy(t);
        l.intensity = props.intensity >= 0 ? props.intensity : p.intensity;
      } };
    },
  },

  pointLight: {
    label: 'Point light', category: 'Lights',
    params: { position: P.vec3([0, 18, -90]), color: P.color('#ff2030'), intensity: P.num(900, 0, 20000), distance: P.num(160, 0, 2000) },
    props: { intensity: -1 },
    create({ scene }, p) { const l = new THREE.PointLight(p.color, p.intensity, p.distance, 1.6); l.position.copy(v3(p.position)); scene.add(l); return { object: l, update(props) { l.intensity = props.intensity >= 0 ? props.intensity : p.intensity; } }; },
  },

  primitive: {
    label: 'Shape (box, sphere, cylinder…)', category: 'Props',
    params: { shape: P.select('box', ['box', 'sphere', 'cylinder', 'cone', 'torus', 'plane']), size: P.vec3([1, 1, 1]), position: P.vec3([0, 1, 0]),
      rotation: P.vec3([0, 0, 0]), color: P.color('#2a2a2e'), glowColor: P.color('#ff2a3a'), roughness: P.num(0.8, 0, 1), unlit: P.bool(false),
      shadows: P.bool(true), attach: P.entity('') },
    // x/y/z: offset (m) · rotY: turn (turns, 1 = 360°) · scale / scaleY multiply size · glow: glowColor intensity (0..)
    props: { x: 0, y: 0, z: 0, rotY: 0, scale: 1, scaleY: 1, glow: 0 },
    create({ scene, entities }, p) {
      const [w, h, d] = p.size;
      const geo = { box: () => new THREE.BoxGeometry(w, h, d), sphere: () => new THREE.SphereGeometry(w / 2, 24, 16), cylinder: () => new THREE.CylinderGeometry(w / 2, w / 2, h, 24),
        cone: () => new THREE.ConeGeometry(w / 2, h, 24), torus: () => new THREE.TorusGeometry(w / 2, Math.max(0.01, d / 2), 12, 32), plane: () => new THREE.PlaneGeometry(w, h) }[p.shape]();
      const mat = p.unlit ? new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({ color: p.color, roughness: p.roughness, emissive: p.glowColor, emissiveIntensity: 0, side: p.shape === 'plane' ? THREE.DoubleSide : THREE.FrontSide });
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = p.shadows; scene.add(mesh);
      const base = v3(p.position), rot = v3(p.rotation).multiplyScalar(Math.PI / 180), glowC = new THREE.Color(p.glowColor), baseC = new THREE.Color(p.color);
      const place = (props) => {
        const a = p.attach ? entities.get(p.attach)?.inst?.anchor?.('root') : null;
        mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); if (a) mesh.position.add(a);
        mesh.rotation.set(rot.x, rot.y + props.rotY * Math.PI * 2, rot.z);
        mesh.scale.set(props.scale, props.scale * props.scaleY, props.scale);
      };
      return { object: mesh, step: (props) => place(props), update(props) {
        place(props);
        if (p.unlit) mat.color.copy(baseC).lerp(glowC, Math.min(1, Math.max(0, props.glow))); else mat.emissiveIntensity = Math.max(0, props.glow);
      }, anchor: () => mesh.position.clone() };
    },
  },

  blockGrid: {
    label: 'Block grid (bricks, windows, tiles)', category: 'Props',
    params: { position: P.vec3([0, 1, 0]), rotation: P.vec3([0, 0, 0]), rows: P.num(5, 1, 60, 1), cols: P.num(8, 1, 60, 1), cell: P.vec3([0.5, 0.2, 0.1]),
      gap: P.num(0.04, 0, 2), color: P.color('#ff2a3a'), colorB: P.color('#7e1020'), unlit: P.bool(true), order: P.select('top', ['top', 'random', 'center']) },
    // fill: 0..1 how many blocks are visible (blocks vanish in "order") · glow: brightness · x/y/z offset
    props: { fill: 1, glow: 1, x: 0, y: 0, z: 0 },
    create({ scene }, p) {
      const n = p.rows * p.cols, [cw, ch, cd] = p.cell;
      const mat = p.unlit ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(cw, ch, cd), mat, n);
      const g = new THREE.Group(); g.add(mesh); scene.add(g);
      const base = v3(p.position); g.rotation.set(...v3(p.rotation).multiplyScalar(Math.PI / 180).toArray());
      const ca = new THREE.Color(p.color), cb = new THREE.Color(p.colorB), m4 = new THREE.Matrix4(), cells = [];
      for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
        const x = (c - (p.cols - 1) / 2) * (cw + p.gap), y = ((p.rows - 1) / 2 - r) * (ch + p.gap);
        const rank = p.order === 'random' ? Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1 : p.order === 'center' ? -Math.hypot(x, y) : -r + c * 0.001;
        cells.push({ x, y, rank, col: ca.clone().lerp(cb, (r + c) % 2 ? 0.6 : 0) });
      }
      const sorted = [...cells].sort((a, b) => a.rank - b.rank); sorted.forEach((cl, i) => { cl.k = i; });
      let lastFill = -1, lastGlow = -1;
      return { object: g, update(props) {
        g.position.set(base.x + props.x, base.y + props.y, base.z + props.z);
        const shown = Math.round(Math.max(0, Math.min(1, props.fill)) * n);
        if (shown === lastFill && props.glow === lastGlow) return; lastFill = shown; lastGlow = props.glow;
        cells.forEach((cl, i) => {
          m4.makeTranslation(cl.x, cl.y, 0); if (cl.k < n - shown) m4.scale(new THREE.Vector3(0, 0, 0));
          mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cl.col.clone().multiplyScalar(Math.max(0, props.glow)));
        });
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      } };
    },
  },
};

/** Default values for a prefab's params/props. */
export function defaultsOf(type) {
  const def = PREFABS[type];
  return { params: Object.fromEntries(Object.entries(def.params).map(([k, v]) => [k, structuredClone(v.default)])), props: { ...def.props } };
}

/** The live scene built from piece.json → scene.entities. */
export class SceneKit {
  constructor(scene, renderer) { this.scene = scene; this.renderer = renderer; this.entities = new Map(); }

  build(list = []) {
    for (const e of this.entities.values()) this._dispose(e);
    this.entities.clear();
    // Two passes so entities can reference each other regardless of order.
    for (const d of list) this.entities.set(d.id, { id: d.id, type: d.type, def: d, inst: null, props: {} });
    for (const d of list) this._create(this.entities.get(d.id));
  }

  _create(e) {
    const proto = PREFABS[e.type];
    if (!proto) { console.warn(`Unknown prefab "${e.type}"`); return; }
    const params = { ...defaultsOf(e.type).params, ...(e.def.params || {}) };
    e.params = params;
    e.defaults = { visible: 1, ...proto.props };   // every entity can be shown/hidden by a binding
    e.props = { ...e.defaults };
    e.inst = proto.create({ scene: this.scene, entities: this.entities, renderer: this.renderer }, params);
    if (e.inst?.object && e.def.visible === false) e.inst.object.visible = false;
  }

  _dispose(e) {
    e.inst?.dispose?.();
    const o = e.inst?.object; if (!o) return;
    o.parent?.remove(o); if (o.target) o.target.parent?.remove(o.target);
    o.traverse?.((n) => { n.geometry?.dispose?.(); if (n.material) [].concat(n.material).forEach((m) => m.dispose?.()); });
  }

  /** Rebuild one entity after its params changed in the Studio. */
  rebuild(def) {
    const e = this.entities.get(def.id);
    if (e) this._dispose(e);
    const n = { id: def.id, type: def.type, def, inst: null, props: {} };
    this.entities.set(def.id, n); this._create(n);
  }
  remove(id) { const e = this.entities.get(id); if (e) { this._dispose(e); this.entities.delete(id); } }

  resetState() { for (const e of this.entities.values()) { e.props = { ...e.defaults }; e.inst?.reset?.(); } }

  /** "entity.prop" ← value (from bindings). Unknown targets are ignored. */
  set(target, value) {
    const dot = target.indexOf('.'); if (dot < 0) return false;
    const e = this.entities.get(target.slice(0, dot)), k = target.slice(dot + 1);
    if (!e || !(k in e.props)) return false;
    e.props[k] = value; return true;
  }
  get(target) { const dot = target.indexOf('.'); const e = this.entities.get(target.slice(0, dot)); return e?.props[target.slice(dot + 1)]; }

  step(dt) { for (const e of this.entities.values()) e.inst?.step?.(e.props, dt); }
  update(dt, t) {
    for (const e of this.entities.values()) {
      const o = e.inst?.object; if (o) o.visible = e.def.visible !== false && e.props.visible > 0.5;
      e.inst?.update?.(e.props, dt, t);
    }
  }
  anchor(id, part) { return this.entities.get(id)?.inst?.anchor?.(part) || null; }

  /** Every bindable "entity.prop", for the Studio's target picker. */
  targets() { const out = []; for (const e of this.entities.values()) for (const k of Object.keys(e.props)) out.push(`${e.id}.${k}`); return out; }
}
