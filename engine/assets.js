// Beast Runtime — 3D assets (glTF models referenced from piece.json params)
//
// A prefab param of type "model" holds a .glb path relative to the piece ("assets/models/martyr.glb").
// The player preloads every model the scene uses before building it, so prefabs stay synchronous:
// they call ctx.model(file) and get their own copy (skinned meshes keep their own skeleton).
// The loaders are fetched only when a piece actually uses a model.

import * as THREE from 'three';

const ADDONS = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
const VRM_LIB = 'https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.6.1/lib/three-vrm.module.js';
let libs = null, vrmLib = null;
const lib = () => (libs ||= Promise.all([import(ADDONS + 'loaders/GLTFLoader.js'), import(ADDONS + 'utils/SkeletonUtils.js')])
  .then(([g, s]) => ({ loader: new g.GLTFLoader(), clone: s.clone, GLTFLoader: g.GLTFLoader })));
/** A loader for .vrm files (VRoid…): three-vrm reads the humanoid, expressions, look-at, spring bones and MToon materials. */
const vrmLoader = () => (vrmLib ||= Promise.all([lib(), import(VRM_LIB)]).then(([{ GLTFLoader }, V]) => {
  const loader = new GLTFLoader(); loader.register((parser) => new V.VRMLoaderPlugin(parser)); return { loader, V };
}));

export class Assets {
  /** @param {(f: string) => string} url  resolves a piece-relative path */
  constructor(url = (f) => f) { this.url = url; this.cache = new Map(); this.pending = new Map(); this.cloneFn = null; }

  /** Every model file referenced by these entity definitions (params whose prefab type is "model"). */
  static filesOf(defs, PREFABS) {
    const out = new Set();
    for (const d of defs || []) {
      const proto = PREFABS[d.type]; if (!proto) continue;
      for (const [k, spec] of Object.entries(proto.params)) {
        if (spec.type === 'model' && d.params?.[k]) out.add(d.params[k]);
        if (spec.type === 'models' && d.params?.[k]) for (const x of String(d.params[k]).split(/[,\n]/)) { const f = x.slice(x.indexOf('=') + 1).trim(); if (f) out.add(f); }
      }
    }
    return [...out];
  }

  has(file) { return this.cache.has(file); }

  /** Load (once) and keep the parsed glTF. Failures are remembered as null (the prefab falls back). */
  load(file) {
    if (this.cache.has(file)) return Promise.resolve(this.cache.get(file));
    if (this.pending.has(file)) return this.pending.get(file);
    const p = (/\.vrm$/i.test(file)
      ? vrmLoader().then(({ loader, V }) => loader.loadAsync(this.url(file)).then((g) => {
        const vrm = g.userData.vrm;
        if (vrm) { V.VRMUtils.removeUnnecessaryVertices(g.scene); V.VRMUtils.combineSkeletons?.(g.scene); V.VRMUtils.rotateVRM0(vrm); vrm.scene.traverse((o) => { o.frustumCulled = false; }); }
        return g;
      }))
      : lib().then(({ loader, clone }) => { this.cloneFn = clone; return loader.loadAsync(this.url(file)); }))
      .then((g) => g, (e) => { console.warn(`Model "${file}" could not be loaded:`, e.message || e); return null; })
      .then((g) => { this.cache.set(file, g); this.pending.delete(file); return g; });
    this.pending.set(file, p); return p;
  }
  preload(files) { return Promise.all(files.map((f) => this.load(f))); }

  /** A picture as a texture (shared, loads in the background; onLoad gets it once its size is known). */
  texture(file, onLoad) {
    if (!file) return null;
    this.textures ||= new Map();
    let e = this.textures.get(file);
    if (!e) {
      e = { tex: null, ready: false, waiting: [] };
      e.tex = new THREE.TextureLoader().load(this.url(file), () => { e.ready = true; e.waiting.splice(0).forEach((f) => f(e.tex)); }, undefined, () => console.warn(`Picture "${file}" could not be loaded`));
      e.tex.colorSpace = THREE.SRGBColorSpace; e.tex.anisotropy = 4;
      this.textures.set(file, e);
    }
    if (onLoad) { if (e.ready) onLoad(e.tex); else e.waiting.push(onLoad); }
    return e.tex;
  }

  /** A fresh copy of a loaded model's scene (null if not loaded / failed). */
  instance(file) {
    const g = file && this.cache.get(file); if (!g) return null;
    // a VRM is not cloned (its expressions, look-at and spring bones are bound to its own nodes): one avatar per .vrm file
    if (g.userData?.vrm) return { scene: g.scene, animations: g.animations, vrm: g.userData.vrm };
    return { scene: this.cloneFn ? this.cloneFn(g.scene) : g.scene.clone(true), animations: g.animations };
  }
}
