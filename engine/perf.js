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
   * @param {{adaptive?:boolean, minDpr?:number}} [opts]
   */
  constructor(renderer, budget, { adaptive = true, minDpr = 1 } = {}) {
    // minDpr: never below one render pixel per CSS pixel (or the screen's own density, if lower): under that the frame turns visibly pixelated
    this.r = renderer; this.b = budget; this.adaptive = adaptive; this.minDpr = Math.min(minDpr, window.devicePixelRatio || 1);
    const touch = !!window.matchMedia?.('(pointer: coarse)').matches;
    this.cap = touch ? Math.min(budget.dprMax, budget.dprTouch ?? budget.dprMax) : budget.dprMax;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.cap);
    this.r.setPixelRatio(this.dpr);
    this.fx = 2;          // effects level: 2 = all · 1 = without motion blur and depth of field (dropped before resolution)
    this.reserved = 0;    // textures the engine itself owns (post-processing targets): not counted against the budget
    this.frames = []; this.slowFor = 0; this.fastFor = 0; this.peak = {};
    this.el = null;
  }

  /** Call once per frame, right after renderer.render(). dt in seconds. */
  sample(dt) {
    const i = this.r.info;
    const ms = dt * 1000;
    this.frames.push(ms); if (this.frames.length > 90) this.frames.shift();
    const sorted = [...this.frames].sort((a, b) => a - b);
    const p90 = sorted[Math.floor(sorted.length * 0.9)] || 0;
    const now = {
      drawCalls: i.render.calls, triangles: i.render.triangles,
      textures: Math.max(0, i.memory.textures - this.reserved), geometries: i.memory.geometries, frameMs: p90,
    };
    for (const k in now) this.peak[k] = Math.max(this.peak[k] || 0, now[k]);
    this.now = now;

    // Adaptive resolution: sustained slow frames → lower DPR; sustained headroom → raise it back.
    if (this.adaptive && this.frames.length > 30 && !document.hidden) {
      if (p90 > this.b.frameMs * 1.2) { this.slowFor += dt; this.fastFor = 0; }
      else if (p90 < this.b.frameMs * 0.75) { this.fastFor += dt; this.slowFor = 0; }
      else { this.slowFor = 0; this.fastFor = 0; }
      // too slow: first the costly effects go, then resolution · headroom: resolution comes back first, then the effects
      const maxDpr = Math.min(window.devicePixelRatio || 1, this.cap);
      if (this.slowFor > 1.5 && this.fx > 1) { this.fx = 1; this.slowFor = 0; }
      else if (this.slowFor > 1.5 && this.dpr > this.minDpr) this.setDpr(this.dpr - 0.25);
      else if (this.fastFor > 4 && this.dpr < maxDpr) this.setDpr(Math.min(maxDpr, this.dpr + 0.25));
      else if (this.fastFor > 6 && this.fx < 2) { this.fx = 2; this.fastFor = 0; }
    }
    if (this.el) this.draw();
  }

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
      <div style="opacity:.7">DPR ${this.dpr}${this.adaptive ? ' (adaptive)' : ''}${this.fx < 2 ? ' · FX reducidos' : ''}</div>`;
  }
}
