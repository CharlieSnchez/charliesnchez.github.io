// Ludo — Performance budget ("carga máxima")
//
// Each experience declares a target device tier in experiences/catalog.json:
//   "budget": { "tier": "mid", "maxMB": 8, "drawCalls": 120 }      (any field overrides the tier preset)
// At runtime the meter compares live usage against that budget, shows it to designers
// (?debug / ?studio) and drops resolution automatically when the device can't keep up.
// tools/build.py enforces the download weight (maxMB) before publishing.

// dprTouch: resolution cap on touch screens (phones are small and the post effects' cost grows with every pixel)
export const TIERS = {
  // Reference devices are a starting point — calibrate them with real phones.
  low:  { label: 'Low (≈ entry Android, 4 GB RAM)',  drawCalls: 60,  triangles: 80_000,    textures: 12, geometries: 80,  frameMs: 33.3, dprMax: 1.25, dprTouch: 1.25, maxMB: 5 },
  mid:  { label: 'Mid (≈ 3-year-old mid-range phone)', drawCalls: 150, triangles: 300_000,   textures: 32, geometries: 250, frameMs: 16.7, dprMax: 2,    dprTouch: 1.5,  maxMB: 12 },
  high: { label: 'High (≈ recent flagship / laptop)', drawCalls: 400, triangles: 1_500_000, textures: 64, geometries: 600, frameMs: 16.7, dprMax: 2,    dprTouch: 2,    maxMB: 25 },
};

/** Resolve a budget object: tier preset + per-experience overrides. */
export function resolveBudget(budget = {}) {
  const tier = TIERS[budget.tier] ? budget.tier : 'mid';
  return { tier, ...TIERS[tier], ...budget, tier };
}

/** Fetch the budget declared for `slug` in the catalog (falls back to the mid tier). */
export async function loadBudget(slug) {
  try {
    const cat = await (await fetch('/experiences/catalog.json', { cache: 'no-cache' })).json();
    return resolveBudget(cat.experiences.find((x) => x.slug === slug)?.budget);
  } catch (e) { return resolveBudget(); }
}

export class PerfMeter {
  /**
   * @param {import('three').WebGLRenderer} renderer
   * @param {object} budget  from resolveBudget()
   * @param {{adaptive?:boolean, minDpr?:number, key?:string}} [opts]  key: remembers the quality this device ended on, for its next visit
   */
  constructor(renderer, budget, { adaptive = true, minDpr = 1, key = '' } = {}) {
    // minDpr: never below one render pixel per CSS pixel (or the screen's own density, if lower): under that the frame turns visibly pixelated
    this.r = renderer; this.b = budget; this.adaptive = adaptive; this.minDpr = Math.min(minDpr, window.devicePixelRatio || 1);
    const touch = !!window.matchMedia?.('(pointer: coarse)').matches;
    this.cap = touch ? Math.min(budget.dprMax, budget.dprTouch ?? budget.dprMax) : budget.dprMax;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.cap);
    this.r.setPixelRatio(this.dpr);
    // Quality steps, best first. What shows least goes first: edge smoothing (4 → 2 samples), then motion blur / depth of field /
    // contact shadows (fx 2 → 1), then resolution. aa and fx are read by the player each frame (post.js applies them).
    this.steps = [{ aa: 4, fx: 2, dpr: this.dpr }, { aa: 2, fx: 2, dpr: this.dpr }, { aa: 2, fx: 1, dpr: this.dpr }];
    for (let d = this.dpr - 0.25; d > this.minDpr - 0.249; d -= 0.25) this.steps.push({ aa: 2, fx: 1, dpr: Math.max(this.minDpr, d) });
    this.level = 0; this.fx = 2; this.aa = 4; this.retry = 15; this.raisedAt = -1e9; this.clock = 0;
    this.hold = false;    // true while the picture must not change quality (a shot transition)
    this.key = key ? `ludo.quality:${key}` : ''; this.work = []; this.timer = this._gpuTimer();
    if (adaptive && this.key) try { const was = JSON.parse(localStorage.getItem(this.key) || 'null'); if (was && Date.now() - was.at < 14 * 864e5) this.setLevel(was.level); } catch (e) { /* storage blocked */ }
    this.reserved = 0;    // textures the engine itself owns (post-processing targets): not counted against the budget
    this.frames = []; this.slowFor = 0; this.fastFor = 0; this.peak = {};
    this.el = null;
  }

  /** Call once per frame, right after renderer.render(). dt in seconds. */
  sample(dt) {
    const i = this.r.info, at = performance.now(), gap = at - (this.sampledAt ?? at); this.sampledAt = at;
    if (gap > 200) { this.frames.length = 0; this.work.length = 0; this.slowFor = this.fastFor = 0; return; }   // the page was asleep (another tab, a covered window) or something was loading: that says nothing about the device
    const ms = dt * 1000;
    this.frames.push(ms); if (this.frames.length > 90) this.frames.shift();
    const sorted = [...this.frames].sort((a, b) => a - b);
    const p90 = sorted[Math.floor(sorted.length * 0.9)] || 0;
    const now = {
      drawCalls: i.render.calls, triangles: i.render.triangles,
      ...this.inUse(i), frameMs: p90,
    };
    for (const k in now) this.peak[k] = Math.max(this.peak[k] || 0, now[k]);
    this.now = now;

    // Adaptive quality: sustained slow frames → a step down; sustained headroom → a step back up.
    // A screen shows 60 frames a second at most, so frame times alone never tell how much room is left: what the frame really
    // took (CPU, and the GPU's own clock where the browser gives it) does. Without that clock: try again now and then, less often each time it fails.
    if (this.cpu !== undefined) { this.work.push(Math.max(this.cpu, this.gpu ?? 0)); if (this.work.length > 90) this.work.shift(); }
    this.clock += dt;
    if (this.adaptive && this.frames.length > 30 && !document.hidden && !this.hold) {
      const typical = sorted[Math.floor(sorted.length * 0.7)], w = [...this.work].sort((a, b) => a - b)[Math.floor(this.work.length * 0.8)] ?? 0, timed = this.gpu !== undefined;
      const slow = typical > this.b.frameMs * 1.2 && !(timed && w < this.b.frameMs * 0.6);   // slow for a reason of ours (a browser saving battery is not: lowering the picture would not help)
      const roomy = timed ? w < this.b.frameMs * 0.62 && !slow : typical < this.b.frameMs * 0.75 || (typical < this.b.frameMs * 1.1 && this.clock - this.raisedAt > this.retry);
      this.slowFor = slow ? this.slowFor + dt : 0; this.fastFor = roomy ? this.fastFor + dt : 0;
      if (this.slowFor > 1.5 && this.level < this.steps.length - 1) { if (this.clock - this.raisedAt < 12) this.retry = Math.min(240, this.retry * 2); this.setLevel(this.level + 1, true); }
      else if (this.fastFor > 5 && this.level > 0 && this.clock - this.raisedAt > (this.retry > 15 ? this.retry : 0)) { this.raisedAt = this.clock; this.setLevel(this.level - 1, true); }
    }
    if (this.el) this.draw();
  }

  /** Textures and geometries of what is on screen (everything is sent to the GPU while loading, so its own count is the whole piece). */
  inUse(info) {
    if (!this.scene) return { textures: Math.max(0, info.memory.textures - this.reserved), geometries: info.memory.geometries };
    if (this.el && (this.tick = (this.tick || 0) + 1) % 30 === 1) {
      const g = new Set(), t = new Set();
      this.scene.traverseVisible((o) => { if (!o.material) return; if (o.geometry) g.add(o.geometry); if (o.isLight) return;
        for (const m of [].concat(o.material)) { for (const v of Object.values(m)) if (v?.isTexture) t.add(v); for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) t.add(u.value); } });
      this.shown = { textures: t.size, geometries: g.size };
    }
    return this.shown || { textures: 0, geometries: 0 };
  }

  /** Go to a quality step (0 = the best). save: keep it for this device's next visit. */
  setLevel(n, save = false) {
    this.level = Math.max(0, Math.min(this.steps.length - 1, Math.round(n) || 0)); const s = this.steps[this.level];
    this.aa = s.aa; this.fx = s.fx; this.frames.length = 0; this.work.length = 0; this.slowFor = this.fastFor = 0;
    if (Math.abs(s.dpr - this.dpr) > 1e-3) this.setDpr(s.dpr);
    if (save && this.key) try { localStorage.setItem(this.key, JSON.stringify({ level: this.level, at: Date.now() })); } catch (e) { /* storage blocked */ }
  }

  /** The GPU's own clock (EXT_disjoint_timer_query): results arrive a few frames later. null where the browser does not offer it. */
  _gpuTimer() {
    const gl = this.r.getContext(), ext = gl.getExtension?.('EXT_disjoint_timer_query_webgl2'); if (!ext) return null;
    const waiting = [], free = []; let open = null;
    return {
      begin: () => {
        while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) { const q = waiting.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) this.gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; free.push(q); }
        if (waiting.length < 4) { open = free.pop() || gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, open); }
      },
      end: () => { if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); waiting.push(open); open = null; } },
    };
  }
  /** Around everything a frame does. */
  begin() { this.t0 = performance.now(); this.timer?.begin(); }
  end() { this.timer?.end(); this.cpu = performance.now() - this.t0; }

  setDpr(v) {
    this.dpr = Math.round(v * 100) / 100; this.slowFor = 0; this.fastFor = 0;
    this.r.setPixelRatio(this.dpr);
    const s = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; return this; } }; this.r.getSize(s);
    this.r.setSize(s.x, s.y, false);
  }

  /** Overall load = worst ratio of usage / budget (1.0 = at the limit). */
  get load() {
    if (!this.now) return 0;
    return Math.max(...['drawCalls', 'triangles', 'textures', 'geometries', 'frameMs'].map((k) => this.now[k] / this.b[k]));
  }

  /** Show a compact meter overlay (for designers). */
  mount(parent = document.body, { bottom = 8 } = {}) {
    this.el = document.createElement('div');
    this.el.style.cssText = `position:fixed;right:8px;bottom:${bottom}px;z-index:9999;width:230px;padding:8px 10px;border-radius:8px;background:rgba(0,0,0,.78);color:#fff;font:11px/1.35 ui-monospace,Consolas,monospace;pointer-events:none`;
    parent.append(this.el);
    return this;
  }

  draw() {
    if (!this.now || (this._t = (this._t || 0) + 1) % 10) return; // ~6 updates/s
    const row = (label, k, fmt = (v) => Math.round(v).toLocaleString('en')) => {
      const ratio = this.now[k] / this.b[k];
      const col = ratio > 1 ? '#ff4d4d' : ratio > 0.8 ? '#ffb800' : '#3ddc84';
      return `<div style="display:flex;justify-content:space-between"><span>${label}</span><span>${fmt(this.now[k])} / ${fmt(this.b[k])}</span></div>
        <div style="height:3px;background:#333;margin:2px 0 5px"><i style="display:block;height:100%;width:${Math.min(100, ratio * 100)}%;background:${col}"></i></div>`;
    };
    const load = this.load, lc = load > 1 ? '#ff4d4d' : load > 0.8 ? '#ffb800' : '#3ddc84';
    this.el.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:6px"><b>CARGA MÁX · ${this.b.tier.toUpperCase()}</b><b style="color:${lc}">${Math.round(load * 100)}%</b></div>
      ${row('Frame p90 (ms)', 'frameMs', (v) => v.toFixed(1))}${row('Draw calls', 'drawCalls')}${row('Triangles', 'triangles')}${row('Textures', 'textures')}${row('Geometries', 'geometries')}
      <div style="opacity:.7">DPR ${this.dpr}${this.adaptive ? ' (adaptive)' : ''}${this.aa < 4 ? ` · AA ${this.aa}×` : ''}${this.fx < 2 ? ' · FX reducidos' : ''} · CPU ${(this.cpu ?? 0).toFixed(0)}${this.gpu !== undefined ? ` GPU ${this.gpu.toFixed(0)}` : ''} ms</div>`;
  }
}
